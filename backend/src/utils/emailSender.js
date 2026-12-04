import axios from "axios";
import { env } from "../config/env.js";

/**
 * Sends a transactional email via Resend HTTP API.
 *
 * ⚠️  IMPORTANT — RESEND SENDER DOMAIN RESTRICTION:
 *    When using `onboarding@resend.dev` (the Resend shared default sender),
 *    Resend ONLY delivers emails to the single email address that owns
 *    the Resend account (sandbox restriction). All other recipients are silently
 *    rejected or bounced with a 403 Validation Error.
 *
 *    To send to ANY user, you MUST verify a custom domain in the Resend dashboard
 *    and set RESEND_FROM_EMAIL in your .env to an address on that domain.
 *    e.g.  RESEND_FROM_EMAIL=noreply@yourdomain.com
 *
 * @param {Object} options - Sending parameters.
 * @param {string} options.to - Recipient email address.
 * @param {string} options.subject - Email subject line.
 * @param {string} options.html - HTML formatted email body.
 */
/**
 * Logs are operational evidence, not a copy of the mail queue. Recipient
 * addresses are personal data, so only the domain and a one-character hint are
 * ever written out.
 */
export const redactEmail = (value) => {
  const text = String(value ?? "");
  const at = text.lastIndexOf("@");
  if (at <= 0) return text ? "***" : "";
  const local = text.slice(0, at);
  const domain = text.slice(at + 1);
  return `${local.slice(0, 1)}***@${domain}`;
};

const scrub = (value) => String(value ?? "").replace(/[^\s@]+@[^\s@]+/g, (match) => redactEmail(match));

export const sendEmail = async ({ to, subject, html }) => {
  const apiKey = env.resendApiKey;
  const fromEmail = env.resendFromEmail;

  console.log(
    `[Email] sending${apiKey ? "" : " (RESEND_API_KEY missing — emails are not sent)"}; ` +
      `to=${redactEmail(to)}; from=${fromEmail ? redactEmail(fromEmail) : "onboarding@resend.dev (restricted)"}`
  );

  if (!apiKey) {
    console.log("[Email] MOCK MODE: no API key, the message was not dispatched.");
    return { success: true, mock: true };
  }

  // Warn loudly if using the restricted default sender
  if (!fromEmail || fromEmail.includes("resend.dev")) {
    console.warn("[Resend] Using onboarding@resend.dev: delivery is limited to the Resend account owner.");
    console.warn("[Resend] Verify a domain at https://resend.com/domains and set RESEND_FROM_EMAIL to send to anyone.");
  }

  const senderAddress = fromEmail && !fromEmail.includes("resend.dev")
    ? fromEmail
    : "onboarding@resend.dev";

  try {
    const { data } = await axios.post(
      "https://api.resend.com/emails",
      {
        from: `CareerIntelix AI <${senderAddress}>`,
        to: [to],
        subject,
        html
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        // Without a deadline a stalled provider call holds the signup or
        // password-reset request open indefinitely.
        timeout: env.resendTimeoutMs
      }
    );

    console.log(`[Resend] accepted; id=${data?.id || "unknown"}; to=${redactEmail(to)}`);
    return { success: true, data };

  } catch (error) {
    const errorDetails = error.response?.data;
    const statusCode = error.response?.status;
    const timedOut = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";

    console.error(`[Resend] delivery failed; status=${statusCode ?? "none"}; to=${redactEmail(to)}`);
    if (errorDetails) console.error(`[Resend] detail: ${scrub(JSON.stringify(errorDetails)).slice(0, 500)}`);

    // Provide a specific, actionable message for the domain sandbox restriction
    if (statusCode === 403 || JSON.stringify(errorDetails || {}).includes("testing emails")) {
      console.error("[Resend] Sandbox sender: only the account owner can receive mail. Verify a domain and set RESEND_FROM_EMAIL.");
    }

    if (timedOut) {
      throw new Error("Email delivery timed out. Try again in a moment.");
    }

    // Provider text is forwarded as the reason, never the recipient or the body.
    throw new Error(scrub(errorDetails?.message || "Email delivery failed via Resend").slice(0, 300));
  }
};
