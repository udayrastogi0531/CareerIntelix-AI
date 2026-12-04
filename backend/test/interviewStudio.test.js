import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
process.env.MONGODB_URI_STANDARD = "";
process.env.JWT_SECRET = "interview-studio-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.GEMINI_LIVE_ENABLED = "false";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let Resume;
let InterviewSession;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_interview_studio_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, intMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/InterviewSession.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  Resume = resumeMod.Resume;
  InterviewSession = intMod.InterviewSession;
  await dbMod.connectDB();

  const password = await bcrypt.hash("InterviewPass123!", 8);
  userA = await User.create({ name: "Int User A", email: "int-a@example.com", password, isVerified: true });
  userB = await User.create({ name: "Int User B", email: "int-b@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("Voice capabilities expose WebSpeech default and disabled live-token returns 503", async () => {
  const caps = await request(app).get("/api/interviews/capabilities").set("Authorization", authA);
  assert.equal(caps.status, 200);
  assert.equal(caps.body.capabilities.defaultAdapter, "web_speech");
  assert.equal(caps.body.capabilities.adapters.find((a) => a.id === "gemini_live")?.enabled, false);

  const live = await request(app).post("/api/interviews/live-token").set("Authorization", authA);
  assert.equal(live.status, 503);
  assert.equal(live.body.code, "LIVE_VOICE_DISABLED");
});

test("Interview studio validates ownership, state machine transitions, and turn submission honestly", async () => {
  const resume = await Resume.create({ userId: userA._id, title: "SWE Resume", skills: ["Node.js"] });
  const session = await InterviewSession.create({
    userId: userA._id,
    resumeId: resume._id,
    role: "Backend Engineer",
    interviewMode: "system_design",
    difficulty: "hard",
    language: "English",
    state: "READY",
    questions: ["Design a rate limiter for multi-region API traffic."],
    answers: [""]
  });

  // Cross-user read & state change blocked with 404
  const crossGet = await request(app).get(`/api/interviews/${session._id}`).set("Authorization", authB);
  assert.equal(crossGet.status, 404);

  const ownedGet = await request(app).get(`/api/interviews/${session._id}`).set("Authorization", authA);
  assert.equal(ownedGet.status, 200);
  assert.equal(ownedGet.body.session.state, "READY");

  // Invalid state rejected 400; valid state persisted
  const badState = await request(app)
    .post(`/api/interviews/${session._id}/state`)
    .set("Authorization", authA)
    .send({ state: "UNKNOWN_BOGUS" });
  assert.equal(badState.status, 400);

  const paused = await request(app)
    .post(`/api/interviews/${session._id}/state`)
    .set("Authorization", authA)
    .send({ state: "PAUSED" });
  assert.equal(paused.status, 200);
  assert.equal(paused.body.session.state, "PAUSED");

  // Turn evaluation fails honestly 503 AI_AUTH_FAILED when test key is invalid instead of fabricating scores
  const turnFail = await request(app)
    .post(`/api/interviews/${session._id}/turn`)
    .set("Authorization", authA)
    .send({
      questionIndex: 0,
      transcript: "We would use Redis sliding window counters with atomic Lua scripts.",
      durationSec: 25
    });
  assert.equal(turnFail.status, 503);
  assert.equal(turnFail.body.code, "AI_AUTH_FAILED");
});
