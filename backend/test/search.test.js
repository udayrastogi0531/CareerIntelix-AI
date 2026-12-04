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
process.env.JWT_SECRET = "search-test-secret-0123456789abcdef";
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
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_search_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, jdMod, jobMod, roadmapMod, knowledgeMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/JobDescription.js"),
    import("../src/models/JobApplication.js"),
    import("../src/models/LearningRoadmap.js"),
    import("../src/models/KnowledgeChunk.js")
  ]);

  app = appMod.app;
  models = {
    User: userMod.User,
    Resume: resumeMod.Resume,
    JobDescription: jdMod.JobDescription,
    JobApplication: jobMod.JobApplication,
    LearningRoadmap: roadmapMod.LearningRoadmap,
    KnowledgeChunk: knowledgeMod.KnowledgeChunk
  };

  await dbMod.connectDB();

  const password = await bcrypt.hash("SearchPass123!", 8);
  userA = await models.User.create({ name: "Search User A", email: "search-a@example.com", password, isVerified: true });
  userB = await models.User.create({ name: "Search User B", email: "search-b@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;

  await models.Resume.create({
    userId: userA._id,
    title: "Distributed Systems Backend Resume",
    fullName: "Aarav Sharma",
    skills: ["Go", "Kubernetes", "C++"]
  });
  await models.JobDescription.create({
    userId: userA._id,
    title: "Staff Platform Engineer",
    company: "CloudScale",
    rawText: "Design Kubernetes control planes in Go and C++.",
    parsed: { requiredSkills: ["Go", "Kubernetes"] }
  });
  await models.JobApplication.create({
    userId: userA._id,
    company: "CloudScale",
    role: "Staff Platform Engineer",
    status: "interview"
  });
  await models.LearningRoadmap.create({
    userId: userA._id,
    targetRole: "Staff Platform Engineer",
    completionPercent: 40,
    milestones: [{ skill: "Kubernetes", priority: "critical" }]
  });
  await models.KnowledgeChunk.create({
    userId: userA._id,
    documentId: "user:doc-k8s",
    sourceId: "k8s-notes",
    title: "Kubernetes Control Plane Notes",
    chunkIndex: 0,
    content: "etcd raft consensus and kube-scheduler predicates."
  });

  await models.Resume.create({
    userId: userB._id,
    title: "Confidential User B Design Portfolio",
    fullName: "Private Candidate B",
    skills: ["Figma"]
  });
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("GET /api/search requires authentication and ignores queries under 2 characters", async () => {
  const unauth = await request(app).get("/api/search?q=Kubernetes");
  assert.equal(unauth.status, 401);

  const shortQuery = await request(app).get("/api/search?q=k").set("Authorization", authA);
  assert.equal(shortQuery.status, 200);
  assert.equal(shortQuery.body.total, 0);
  assert.deepEqual(shortQuery.body.results, []);
});

test("GET /api/search returns strictly user-scoped entities and handles regex characters safely", async () => {
  const matchA = await request(app).get("/api/search?q=Kubernetes").set("Authorization", authA);
  assert.equal(matchA.status, 200);
  assert.ok(matchA.body.total >= 4);
  const types = new Set(matchA.body.results.map((r) => r.type));
  assert.ok(types.has("resume"));
  assert.ok(types.has("job-description"));
  assert.ok(types.has("roadmap"));
  assert.ok(types.has("document"));

  // Cross-user isolation: User B searching User A's keywords receives 0 results
  const crossB = await request(app).get("/api/search?q=CloudScale").set("Authorization", authB);
  assert.equal(crossB.status, 200);
  assert.equal(crossB.body.total, 0);

  // User A searching User B's title receives 0 results
  const crossA = await request(app).get("/api/search?q=Confidential").set("Authorization", authA);
  assert.equal(crossA.status, 200);
  assert.equal(crossA.body.total, 0);

  // Special regex characters must be safely escaped without throwing
  const cppSearch = await request(app).get("/api/search?q=" + encodeURIComponent("C++")).set("Authorization", authA);
  assert.equal(cppSearch.status, 200);
  assert.ok(cppSearch.body.results.some((r) => r.type === "resume"));
});
