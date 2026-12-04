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
process.env.JWT_SECRET = "coach-agent-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let Resume;
let JobDescription;
let LearningRoadmap;
let CoachThread;
let AgentWorkflowRun;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_coach_agent_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, jdMod, roadmapMod, threadMod, runMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/JobDescription.js"),
    import("../src/models/LearningRoadmap.js"),
    import("../src/models/CoachThread.js"),
    import("../src/models/AgentWorkflowRun.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  Resume = resumeMod.Resume;
  JobDescription = jdMod.JobDescription;
  LearningRoadmap = roadmapMod.LearningRoadmap;
  CoachThread = threadMod.CoachThread;
  AgentWorkflowRun = runMod.AgentWorkflowRun;
  await dbMod.connectDB();

  const passwordHash = await bcrypt.hash("CoachAgentPass123!", 10);
  userA = await User.create({
    name: "User Alpha",
    email: "alpha-coach@careerintelix.test",
    password: passwordHash,
    isVerified: true
  });
  userB = await User.create({
    name: "User Beta",
    email: "beta-coach@careerintelix.test",
    password: passwordHash,
    isVerified: true
  });

  const signToken = (user) =>
    jwt.sign({ userId: String(user._id), email: user.email }, envMod.env.jwtSecret, { expiresIn: "1h" });

  authA = `Bearer ${signToken(userA)}`;
  authB = `Bearer ${signToken(userB)}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("Phase 11 Multi-Thread Coach CRUD and isolation", async () => {
  const created = await request(app)
    .post("/api/coach/threads")
    .set("Authorization", authA)
    .send({ title: "Google Backend Prep", pinned: true })
    .expect(201);

  assert.equal(created.body.thread.title, "Google Backend Prep");
  assert.equal(created.body.thread.pinned, true);
  const threadId = created.body.thread._id;

  // User B cannot access or rename user A thread
  await request(app)
    .patch(`/api/coach/threads/${threadId}`)
    .set("Authorization", authB)
    .send({ title: "Hijack Attempt" })
    .expect(404);

  const list = await request(app)
    .get("/api/coach/threads?q=Google")
    .set("Authorization", authA)
    .expect(200);
  assert.equal(list.body.threads.length, 1);

  const updated = await request(app)
    .patch(`/api/coach/threads/${threadId}`)
    .set("Authorization", authA)
    .send({ title: "FAANG Backend Prep", archived: true })
    .expect(200);
  assert.equal(updated.body.thread.archived, true);

  const activeList = await request(app).get("/api/coach/threads").set("Authorization", authA).expect(200);
  assert.equal(activeList.body.threads.length, 0);

  const archivedList = await request(app)
    .get("/api/coach/threads?archived=true")
    .set("Authorization", authA)
    .expect(200);
  assert.equal(archivedList.body.threads.length, 1);

  // SSE stream returns truthful error event when Gemini key is invalid in test mode
  const sseRes = await request(app)
    .post(`/api/coach/threads/${threadId}/stream`)
    .set("Authorization", authA)
    .send({ message: "How should I prepare for system design?" })
    .expect(200);

  assert.match(String(sseRes.headers["content-type"] || ""), /text\/event-stream/);
  assert.match(sseRes.text, /event: meta/);
  assert.match(sseRes.text, /event: error/);

  await request(app).delete(`/api/coach/threads/${threadId}`).set("Authorization", authA).expect(200);
  const count = await CoachThread.countDocuments({ _id: threadId });
  assert.equal(count, 0);
});

test("Phase 12B Controlled Agentic Assistant enforces human approval gate before mutating", async () => {
  const resume = await Resume.create({
    userId: userA._id,
    title: "Master Platform Resume",
    fullName: "User Alpha",
    summary: "Node.js engineer building APIs.",
    skills: ["Node.js", "Express", "MongoDB"]
  });

  const jd = await JobDescription.create({
    userId: userA._id,
    title: "Staff Backend Engineer",
    company: "CloudScale",
    rawText: "Looking for Staff Backend Engineer with Node.js, Redis, Kubernetes, PostgreSQL.",
    parsed: { requiredSkills: ["Node.js", "Redis", "Kubernetes", "PostgreSQL"], role: "Staff Backend Engineer" }
  });

  // 1. Read-only audit completes immediately
  const auditRes = await request(app)
    .post("/api/assistant/plan")
    .set("Authorization", authA)
    .send({ goal: "Audit my workspace baseline", actionType: "audit_workspace", resumeId: resume._id, jobDescriptionId: jd._id })
    .expect(201);
  assert.equal(auditRes.body.run.status, "completed");
  assert.equal(auditRes.body.run.pendingApproval, null);

  // 2. Write workflow stops at awaiting_approval BEFORE creating forked resume
  const planRes = await request(app)
    .post("/api/assistant/plan")
    .set("Authorization", authA)
    .send({
      goal: "Tailor my resume for CloudScale Staff Backend Engineer",
      actionType: "tailor_resume_for_job",
      resumeId: resume._id,
      jobDescriptionId: jd._id
    })
    .expect(201);

  const run = planRes.body.run;
  assert.equal(run.status, "awaiting_approval");
  assert.equal(run.pendingApproval.tool, "propose_resume_tailor");
  assert.equal(await Resume.countDocuments({ userId: userA._id }), 1);

  // User B cannot approve user A's workflow
  await request(app)
    .post(`/api/assistant/runs/${run._id}/approve`)
    .set("Authorization", authB)
    .send({ approve: true })
    .expect(404);

  // 3. Explicit user approval executes fork without modifying original resume
  const approveRes = await request(app)
    .post(`/api/assistant/runs/${run._id}/approve`)
    .set("Authorization", authA)
    .send({ approve: true })
    .expect(200);

  assert.equal(approveRes.body.run.status, "completed");
  assert.equal(approveRes.body.run.pendingApproval, null);
  assert.equal(await Resume.countDocuments({ userId: userA._id }), 2);

  // 4. Rejection cancels workflow cleanly with zero mutation
  const roadmapPlan = await request(app)
    .post("/api/assistant/plan")
    .set("Authorization", authA)
    .send({
      goal: "Draft a gap roadmap",
      actionType: "create_gap_roadmap",
      resumeId: resume._id,
      jobDescriptionId: jd._id
    })
    .expect(201);
  assert.equal(roadmapPlan.body.run.status, "awaiting_approval");

  const rejectRes = await request(app)
    .post(`/api/assistant/runs/${roadmapPlan.body.run._id}/approve`)
    .set("Authorization", authA)
    .send({ approve: false, note: "Not now" })
    .expect(200);
  assert.equal(rejectRes.body.run.status, "cancelled");
  assert.equal(await LearningRoadmap.countDocuments({ userId: userA._id }), 0);

  const runsCount = await AgentWorkflowRun.countDocuments({ userId: userA._id });
  assert.equal(runsCount, 3);
});
