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
process.env.JWT_SECRET = "communication-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let CommunicationSession;
let analyzeTranscriptDelivery;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_communication_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, commMod, svcMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/CommunicationSession.js"),
    import("../src/services/communicationService.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  CommunicationSession = commMod.CommunicationSession;
  analyzeTranscriptDelivery = svcMod.analyzeTranscriptDelivery;
  await dbMod.connectDB();

  const password = await bcrypt.hash("CommPass123!", 8);
  userA = await User.create({ name: "Comm User A", email: "comm-a@example.com", password, isVerified: true });
  userB = await User.create({ name: "Comm User B", email: "comm-b@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("analyzeTranscriptDelivery computes accurate word count, WPM, and filler breakdown", () => {
  const res = analyzeTranscriptDelivery("Um I basically built the API using Node.js and um Redis for caching.", 30);
  assert.equal(res.wordCount, 13);
  assert.equal(res.fillerCount, 3);
  assert.equal(res.fillerBreakdown.um, 2);
  assert.equal(res.fillerBreakdown.basically, 1);
  assert.equal(res.wpm, 26);
});

test("Communication Coach enforces auth, isolates sessions, fails honestly on invalid key, and cascades delete", async () => {
  const unauth = await request(app).get("/api/communication/prompts");
  assert.equal(unauth.status, 401);

  const prompts = await request(app).get("/api/communication/prompts").set("Authorization", authA);
  assert.equal(prompts.status, 200);
  assert.ok(prompts.body.prompts.some((p) => p.id === "self_intro"));

  // Too short transcript -> 400
  const shortRes = await request(app)
    .post("/api/communication/practice")
    .set("Authorization", authA)
    .send({ scenario: "self_intro", transcript: "Hi" });
  assert.equal(shortRes.status, 400);

  // Invalid Gemini key fails 503 honestly instead of fabricating coaching feedback
  const aiFail = await request(app)
    .post("/api/communication/practice")
    .set("Authorization", authA)
    .send({
      scenario: "self_intro",
      languageMode: "Hinglish",
      transcript: "Hello, I am a backend developer building APIs in Node.js and Express with MongoDB."
    });
  assert.equal(aiFail.status, 503);
  assert.equal(aiFail.body.code, "AI_AUTH_FAILED");

  // Seed session for userA and confirm userB isolation + cascade delete
  const seeded = await CommunicationSession.create({
    userId: userA._id,
    scenario: "star_story",
    languageMode: "English",
    transcript: "Reduced latency by optimizing database indexes.",
    evaluation: { clarityScore: 8, structureScore: 8, coachingSummary: "Strong concise summary." }
  });

  const crossDelete = await request(app).delete(`/api/communication/${seeded._id}`).set("Authorization", authB);
  assert.equal(crossDelete.status, 404);

  const listA = await request(app).get("/api/communication").set("Authorization", authA);
  assert.equal(listA.status, 200);
  assert.equal(listA.body.sessions.length, 1);

  await request(app).delete("/api/profile").set("Authorization", authA);
  const afterCascade = await CommunicationSession.findOne({ userId: userA._id });
  assert.equal(afterCascade, null);
});
