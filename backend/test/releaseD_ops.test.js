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
process.env.JWT_SECRET = "released-ops-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let Resume;
let JobDescription;
let JobApplication;
let AdminAuditLog;
let regularUser;
let adminUser;
let authRegular;
let authAdmin;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_released_ops" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resMod, jdMod, appModelMod, auditMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/JobDescription.js"),
    import("../src/models/JobApplication.js"),
    import("../src/models/AdminAuditLog.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  Resume = resMod.Resume;
  JobDescription = jdMod.JobDescription;
  JobApplication = appModelMod.JobApplication;
  AdminAuditLog = auditMod.AdminAuditLog;
  await dbMod.connectDB();

  const passwordHash = await bcrypt.hash("ReleaseDPass123!", 10);
  regularUser = await User.create({
    name: "Regular Candidate",
    email: "candidate@careerintelix.test",
    password: passwordHash,
    role: "user",
    isVerified: true
  });
  adminUser = await User.create({
    name: "Platform Admin",
    email: "admin@careerintelix.test",
    password: passwordHash,
    role: "admin",
    isVerified: true
  });

  authRegular = `Bearer ${jwt.sign({ userId: String(regularUser._id) }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authAdmin = `Bearer ${jwt.sign({ userId: String(adminUser._id) }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("Phase 20 Admin RBAC strictly blocks regular users and logs admin quota updates", async () => {
  const denied = await request(app).get("/api/admin/overview").set("Authorization", authRegular).expect(403);
  assert.equal(denied.body.code, "ADMIN_ACCESS_REQUIRED");

  const overview = await request(app).get("/api/admin/overview").set("Authorization", authAdmin).expect(200);
  assert.equal(overview.body.overview.usersCount, 2);
  assert.equal(overview.body.overview.adminsCount, 1);

  const updated = await request(app)
    .patch(`/api/admin/users/${regularUser._id}/quota`)
    .set("Authorization", authAdmin)
    .send({ dailyAiQuota: 400 })
    .expect(200);
  assert.equal(updated.body.user.dailyAiQuota, 400);

  const logs = await request(app).get("/api/admin/audit-logs").set("Authorization", authAdmin).expect(200);
  assert.equal(logs.body.logs.length, 1);
  assert.equal(await AdminAuditLog.countDocuments(), 1);

  // Enforce per-user dailyAiQuota across AI endpoints
  await request(app)
    .patch(`/api/admin/users/${regularUser._id}/quota`)
    .set("Authorization", authAdmin)
    .send({ dailyAiQuota: 1 })
    .expect(200);

  await request(app)
    .post("/api/coding/review")
    .set("Authorization", authRegular)
    .send({ problemId: "two-sum-hashmap", language: "javascript", code: "function f(){}" })
    .expect(201);

  const quotaBlocked = await request(app)
    .post("/api/coding/review")
    .set("Authorization", authRegular)
    .send({ problemId: "two-sum-hashmap", language: "javascript", code: "function f(){}" })
    .expect(429);
  assert.equal(quotaBlocked.body.code, "AI_QUOTA_EXCEEDED");

  // Atomic concurrent quota enforcement: quota=3 with 1 already used -> at most 2 concurrent requests may pass
  await request(app)
    .patch(`/api/admin/users/${regularUser._id}/quota`)
    .set("Authorization", authAdmin)
    .send({ dailyAiQuota: 3 })
    .expect(200);

  const burst = await Promise.all(
    Array.from({ length: 4 }).map(() =>
      request(app)
        .post("/api/coding/review")
        .set("Authorization", authRegular)
        .send({ problemId: "two-sum-hashmap", language: "javascript", code: "function f(){}" })
    )
  );
  const okCount = burst.filter((r) => r.status === 201).length;
  const limitedCount = burst.filter((r) => r.status === 429 && r.body.code === "AI_QUOTA_EXCEEDED").length;
  assert.equal(okCount, 2);
  assert.equal(limitedCount, 2);

  // Restore quota for subsequent tests in this file
  await request(app)
    .patch(`/api/admin/users/${regularUser._id}/quota`)
    .set("Authorization", authAdmin)
    .send({ dailyAiQuota: 250 })
    .expect(200);
});

test("Phase 22 Connected Job-to-Offer Cockpit loads linked artifacts and forks resume", async () => {
  const baseResume = await Resume.create({
    userId: regularUser._id,
    title: "Master Engineer Resume",
    fullName: "Regular Candidate",
    skills: ["React", "Node.js", "MongoDB"]
  });

  const jd = await JobDescription.create({
    userId: regularUser._id,
    title: "Senior Full-Stack Engineer",
    company: "Linear",
    rawText: "Seeking Full-Stack Engineer skilled in React, Node.js, TypeScript, and Redis.",
    parsed: { requiredSkills: ["React", "Node.js", "TypeScript", "Redis"], keywords: ["react", "node", "redis"], title: "Senior Full-Stack Engineer" }
  });

  const jobApp = await JobApplication.create({
    userId: regularUser._id,
    company: "Linear",
    role: "Senior Full-Stack Engineer",
    status: "saved",
    jobDescriptionId: jd._id
  });

  const wsRes = await request(app)
    .get(`/api/jobs/${jobApp._id}/workspace`)
    .set("Authorization", authRegular)
    .expect(200);

  assert.equal(wsRes.body.workspace.application.company, "Linear");
  assert.ok(typeof wsRes.body.workspace.atsBaseline.score === "number");

  const forkRes = await request(app)
    .post(`/api/jobs/${jobApp._id}/link-fork`)
    .set("Authorization", authRegular)
    .send({ resumeId: baseResume._id })
    .expect(201);

  assert.ok(forkRes.body.forkedResume._id);
  assert.equal(String(forkRes.body.application.forkedResumeId), String(forkRes.body.forkedResume._id));
});
