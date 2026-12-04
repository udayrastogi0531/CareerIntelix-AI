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
process.env.JWT_SECRET = "interview-test-secret-0123456789abcdef";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let models;
let authHeaderA;
let authHeaderB;
let resumeAId;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_interview_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, sessionMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/InterviewSession.js")
  ]);

  app = appMod.app;
  models = {
    User: userMod.User,
    Resume: resumeMod.Resume,
    InterviewSession: sessionMod.InterviewSession
  };

  await dbMod.connectDB();

  const password = await bcrypt.hash("Interview123!", 8);
  const userA = await models.User.create({
    name: "Interview Candidate A",
    email: "candA@example.com",
    password,
    isVerified: true
  });
  const userB = await models.User.create({
    name: "Interview Candidate B",
    email: "candB@example.com",
    password,
    isVerified: true
  });

  authHeaderA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authHeaderB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;

  const resume = await models.Resume.create({
    userId: userA._id,
    title: "Backend Developer Resume",
    fullName: "Candidate A",
    skills: ["Node.js", "PostgreSQL", "Express"]
  });
  resumeAId = String(resume._id);
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("interview endpoints reject unauthenticated requests and missing resumeId", async () => {
  const unauth = await request(app).get("/api/interviews");
  assert.equal(unauth.status, 401);

  const badGen = await request(app)
    .post("/api/interviews/generate")
    .set("Authorization", authHeaderA)
    .send({});
  assert.equal(badGen.status, 400);
});

test("interview generation fails honestly with AI_AUTH_FAILED when API key is invalid", async () => {
  const res = await request(app)
    .post("/api/interviews/generate")
    .set("Authorization", authHeaderA)
    .send({
      resumeId: resumeAId,
      company: "Acme Corp",
      role: "Backend Engineer",
      interviewMode: "technical"
    });

  assert.equal(res.status, 503);
  assert.equal(res.body.code, "AI_AUTH_FAILED");
});

test("interview evaluation validates answer count, enforces ownership, and lists history", async () => {
  const resumeDoc = await models.Resume.findById(resumeAId);
  const session = await models.InterviewSession.create({
    userId: resumeDoc.userId,
    resumeId: resumeDoc._id,
    company: "Acme Corp",
    role: "Backend Engineer",
    interviewMode: "technical",
    questions: ["Q1: Event loop?", "Q2: SQL indexing?", "Q3: Caching?", "Q4: Auth?", "Q5: Retries?"],
    answers: ["", "", "", "", ""],
    evaluation: {
      overallScore: 8,
      strengths: ["Clear Node.js fundamentals"],
      improvements: ["Add concrete latency benchmarks"]
    },
    improvementLoop: [
      { previousScore: 6, newScore: 8, summary: "Added caching details" }
    ]
  });

  // User A can list both /api/interviews and /api/interviews/history
  const listA = await request(app).get("/api/interviews").set("Authorization", authHeaderA);
  assert.equal(listA.status, 200);
  assert.equal(listA.body.sessions.length, 1);

  const histA = await request(app).get("/api/interviews/history").set("Authorization", authHeaderA);
  assert.equal(histA.status, 200);
  assert.equal(histA.body.history.length, 1);

  // User B gets 404 when trying to evaluate User A's session (ownership protection)
  const crossUser = await request(app)
    .post(`/api/interviews/${session._id}/evaluate`)
    .set("Authorization", authHeaderB)
    .send({ answers: ["a", "b", "c", "d", "e"] });
  assert.equal(crossUser.status, 404);

  // Wrong answer array length returns 400
  const badLen = await request(app)
    .post(`/api/interviews/${session._id}/evaluate`)
    .set("Authorization", authHeaderA)
    .send({ answers: ["only-one"] });
  assert.equal(badLen.status, 400);

  // Missing voice transcript returns 400
  const badVoice = await request(app)
    .post("/api/interviews/voice-evaluate")
    .set("Authorization", authHeaderA)
    .send({ resumeId: resumeAId });
  assert.equal(badVoice.status, 400);
});
