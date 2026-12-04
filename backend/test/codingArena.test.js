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
process.env.JWT_SECRET = "coding-arena-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let CodingSubmission;
let authA;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_coding_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, subMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/CodingSubmission.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  CodingSubmission = subMod.CodingSubmission;
  await dbMod.connectDB();

  const passwordHash = await bcrypt.hash("CodingPass123!", 10);
  const userA = await User.create({
    name: "Coding User",
    email: "coding-user@careerintelix.test",
    password: passwordHash,
    isVerified: true
  });
  authA = `Bearer ${jwt.sign({ userId: String(userA._id) }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("Phase 15 Coding Arena enforces honest 501 sandbox contract and persists review drafts cleanly", async () => {
  const problems = await request(app).get("/api/coding/problems").set("Authorization", authA).expect(200);
  assert.ok(problems.body.problems.length >= 4);
  assert.equal(problems.body.sandboxConfigured, false);

  // Never execute arbitrary user code in Node when no external sandbox exists
  const execRes = await request(app)
    .post("/api/coding/execute")
    .set("Authorization", authA)
    .send({ problemId: "two-sum-hashmap", language: "javascript", code: "function twoSum() {}" })
    .expect(501);
  assert.equal(execRes.body.code, "CODE_EXECUTION_SANDBOX_UNCONFIGURED");

  // Saves honest draft cleanly when AI review key fails
  const reviewRes = await request(app)
    .post("/api/coding/review")
    .set("Authorization", authA)
    .send({ problemId: "two-sum-hashmap", language: "javascript", code: "function twoSum(a, t) { return []; }" })
    .expect(201);
  assert.equal(reviewRes.body.submission.status, "draft");
  assert.equal(reviewRes.body.submission.aiReview.available, false);
  assert.equal(await CodingSubmission.countDocuments(), 1);
});
