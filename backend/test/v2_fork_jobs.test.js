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
process.env.JWT_SECRET = "fork-jobs-test-secret-0123456789abcdef";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let Resume;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_v2_fork_jobs" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  Resume = resumeMod.Resume;
  await dbMod.connectDB();

  const password = await bcrypt.hash("ForkPass123!", 8);
  userA = await User.create({ name: "Fork User A", email: "fork-a@example.com", password, isVerified: true });
  userB = await User.create({ name: "Fork User B", email: "fork-b@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("POST /api/resumes/:resumeId/fork clones owned resume cleanly and blocks cross-user fork", async () => {
  const base = await Resume.create({
    userId: userA._id,
    title: "Master SWE Resume",
    fullName: "Aarav Sharma",
    summary: "Full-stack engineer focused on reliable APIs.",
    skills: ["Node.js", "React", "MongoDB"]
  });

  const forkRes = await request(app)
    .post(`/api/resumes/${base._id}/fork`)
    .set("Authorization", authA)
    .send({ targetRole: "Platform Engineer", company: "Stripe" });

  assert.equal(forkRes.status, 201);
  assert.equal(forkRes.body.resume.parentResumeId, String(base._id));
  assert.equal(forkRes.body.resume.targetRole, "Platform Engineer");
  assert.equal(forkRes.body.resume.targetCompany, "Stripe");
  assert.match(forkRes.body.resume.title, /Platform Engineer/);

  // Cross-user fork attempt must fail 404
  const forbidden = await request(app)
    .post(`/api/resumes/${base._id}/fork`)
    .set("Authorization", authB)
    .send({ targetRole: "Evil Fork" });
  assert.equal(forbidden.status, 404);
});

test("Job applications persist deadline/interviewDate and surface duplicate warnings", async () => {
  const first = await request(app)
    .post("/api/jobs")
    .set("Authorization", authA)
    .send({
      company: "Stripe",
      role: "Platform Engineer",
      status: "applied",
      deadline: "2026-12-20T00:00:00.000Z"
    });
  assert.equal(first.status, 201);
  assert.ok(first.body.job.deadline);
  assert.equal(first.body.duplicateWarning, undefined);

  const duplicate = await request(app)
    .post("/api/jobs")
    .set("Authorization", authA)
    .send({
      company: "stripe",
      role: "platform engineer",
      status: "saved"
    });
  assert.equal(duplicate.status, 201);
  assert.ok(duplicate.body.duplicateWarning);
  assert.equal(duplicate.body.duplicateWarning.existingId, first.body.job._id);
});
