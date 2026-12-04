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
process.env.JWT_SECRET = "dashboard-test-secret-0123456789abcdef";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let models;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_dashboard_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, analysisMod, activityMod, jobMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/Analysis.js"),
    import("../src/models/Activity.js"),
    import("../src/models/JobApplication.js")
  ]);

  app = appMod.app;
  models = {
    User: userMod.User,
    Resume: resumeMod.Resume,
    Analysis: analysisMod.Analysis,
    Activity: activityMod.Activity,
    JobApplication: jobMod.JobApplication
  };

  await dbMod.connectDB();

  const password = await bcrypt.hash("DashPass123!", 8);
  userA = await models.User.create({ name: "Dash User A", email: "dash-a@example.com", password, isVerified: true });
  userB = await models.User.create({ name: "Dash User B", email: "dash-b@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;

  const seedResume = await models.Resume.create({
    userId: userA._id,
    title: "Dashboard Test Resume",
    fullName: "Dash User A",
    skills: ["Node.js"]
  });

  const oldDate = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
  const recentDate = new Date();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

  await models.Analysis.create([
    { userId: userA._id, resumeId: seedResume._id, analysisType: "resume", result: { score: 62 }, createdAt: oldDate },
    { userId: userA._id, resumeId: seedResume._id, analysisType: "resume", result: { score: 88 }, createdAt: recentDate }
  ]);

  await models.Activity.create([
    { userId: userA._id, type: "ATS", createdAt: yesterday },
    { userId: userA._id, type: "JOB_MATCH", createdAt: recentDate }
  ]);

  await models.JobApplication.create({
    userId: userA._id,
    company: "Vercel",
    role: "Full-Stack Engineer",
    status: "applied"
  });
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("dashboard stats filters date ranges accurately and computes real streaks", async () => {
  const unauth = await request(app).get("/api/dashboard/stats");
  assert.equal(unauth.status, 401);

  const range7d = await request(app).get("/api/dashboard/stats?range=7d").set("Authorization", authA);
  assert.equal(range7d.status, 200);
  assert.equal(range7d.body.stats.range, "7d");
  assert.equal(range7d.body.stats.resumeTrend.length, 1);
  assert.equal(range7d.body.stats.resumeTrend[0].score, 88);
  assert.equal(range7d.body.stats.streakDays, 2);
  assert.equal(range7d.body.stats.goalProgress.weeklyApplicationsCount, 1);

  const rangeAll = await request(app).get("/api/dashboard/stats?range=all").set("Authorization", authA);
  assert.equal(rangeAll.status, 200);
  assert.equal(rangeAll.body.stats.range, "all");
  assert.equal(rangeAll.body.stats.resumeTrend.length, 2);
  assert.equal(rangeAll.body.stats.avgResumeScore, 75);

  // User B must have empty stats and zero streak
  const userBStats = await request(app).get("/api/dashboard/stats").set("Authorization", authB);
  assert.equal(userBStats.status, 200);
  assert.equal(userBStats.body.stats.streakDays, 0);
  assert.equal(userBStats.body.stats.resumesCount, 0);
  assert.equal(userBStats.body.stats.goalProgress.weeklyApplicationsCount, 0);
});

test("PATCH /api/dashboard/goals validates bounds and persists user targets", async () => {
  const invalid = await request(app)
    .patch("/api/dashboard/goals")
    .set("Authorization", authA)
    .send({ weeklyApplicationsTarget: 999 });
  assert.equal(invalid.status, 400);

  const valid = await request(app)
    .patch("/api/dashboard/goals")
    .set("Authorization", authA)
    .send({
      weeklyApplicationsTarget: 10,
      weeklyInterviewsTarget: 4,
      targetReadinessScore: 85,
      targetRole: "Backend Engineer"
    });
  assert.equal(valid.status, 200);
  assert.equal(valid.body.goals.weeklyApplicationsTarget, 10);
  assert.equal(valid.body.goals.weeklyInterviewsTarget, 4);
  assert.equal(valid.body.goals.targetRole, "Backend Engineer");

  const statsAfter = await request(app).get("/api/dashboard/stats").set("Authorization", authA);
  assert.equal(statsAfter.body.stats.goals.weeklyApplicationsTarget, 10);
  assert.equal(statsAfter.body.stats.goalProgress.applicationsPercent, 10);
});
