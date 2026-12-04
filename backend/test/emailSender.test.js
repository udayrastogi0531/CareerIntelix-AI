/**
 * Transactional email: failure handling and what ends up in the logs.
 *
 * The provider is stubbed at the axios boundary, so these tests never send mail
 * and never need a real Resend key.
 */
import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import axios from "axios";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/email_test";
process.env.JWT_SECRET = "email-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";

const { sendEmail, redactEmail } = await import("../src/utils/emailSender.js");
const { env } = await import("../src/config/env.js");

const originalPost = axios.post;
let calls = [];
let lines = [];
const originalLog = console.log;
const originalWarn = console.warn;
const originalError = console.error;

beforeEach(() => {
  calls = [];
  lines = [];
  const capture = (...args) => lines.push(args.join(" "));
  console.log = capture;
  console.warn = capture;
  console.error = capture;
  env.resendApiKey = "test-key-not-a-real-credential";
  env.resendFromEmail = "noreply@skillsync.example";
  env.resendTimeoutMs = 10000;
});

afterEach(() => {
  axios.post = originalPost;
  console.log = originalLog;
  console.warn = originalWarn;
  console.error = originalError;
});

test("addresses are reduced before they can reach a log", () => {
  assert.equal(redactEmail("ada.lovelace@example.com"), "a***@example.com");
  assert.equal(redactEmail("not-an-address"), "***");
  assert.equal(redactEmail(""), "");
});

test("without an API key nothing is sent and the body is not logged", async () => {
  env.resendApiKey = "";
  axios.post = async (...args) => {
    calls.push(args);
    return { data: { id: "should-not-happen" } };
  };

  const result = await sendEmail({ to: "ada@example.com", subject: "Verify", html: "<p>secret body</p>" });

  assert.equal(result.mock, true);
  assert.equal(calls.length, 0, "no request may leave the process without a key");
  const log = lines.join("\n");
  assert.ok(!log.includes("ada@example.com"), "the full recipient must not be logged");
  assert.ok(!log.includes("secret body"), "the body must never be logged");
});

test("the request carries the key in a header and a deadline", async () => {
  axios.post = async (url, body, config) => {
    calls.push({ url, body, config });
    return { data: { id: "msg_1" } };
  };

  const result = await sendEmail({ to: "ada@example.com", subject: "Verify", html: "<p>hi</p>" });

  assert.equal(result.success, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.match(calls[0].config.headers.Authorization, /^Bearer /);
  assert.equal(calls[0].config.timeout, 10000, "a stalled provider must not hang a signup");
  assert.deepEqual(calls[0].body.to, ["ada@example.com"]);
  assert.ok(!lines.join("\n").includes("ada@example.com"));
});

test("a sandbox rejection is reported with a safe message", async () => {
  axios.post = async () => {
    const error = new Error("Request failed with status code 403");
    error.response = {
      status: 403,
      data: { message: "You can only send testing emails to your own email address (ada@example.com)", name: "validation_error" }
    };
    throw error;
  };

  await assert.rejects(sendEmail({ to: "ada@example.com", subject: "Verify", html: "<p>hi</p>" }), (error) => {
    assert.ok(!error.message.includes("ada@example.com"), "provider text must be redacted before it is surfaced");
    return true;
  });

  const log = lines.join("\n");
  assert.ok(log.includes("Sandbox sender"), "the operator still gets the actionable hint");
  assert.ok(!log.includes("ada@example.com"), "the recipient must not appear in logs");
});

test("a hung provider call fails fast instead of holding the request", async () => {
  axios.post = async () => {
    const error = new Error("timeout of 10000ms exceeded");
    error.code = "ECONNABORTED";
    throw error;
  };

  await assert.rejects(sendEmail({ to: "ada@example.com", subject: "Verify", html: "<p>hi</p>" }), /timed out/i);
});

test("an unexpected provider failure still yields an error, not a silent success", async () => {
  axios.post = async () => {
    throw new Error("socket hang up");
  };

  await assert.rejects(sendEmail({ to: "ada@example.com", subject: "Verify", html: "<p>hi</p>" }), /Email delivery failed/);
});
