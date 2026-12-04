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
process.env.JWT_SECRET = "releasec-b1-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let GitHubProfileSnapshot;
let InterviewSession;
let Resume;
let analyzeGitHubProfile;
let generateLearningRoadmap;
let userA;
let authA;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_releasec_b1" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, ghMod, intMod, resMod, ghSvc, rmSvc] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/GitHubProfileSnapshot.js"),
    import("../src/models/InterviewSession.js"),
    import("../src/models/Resume.js"),
    import("../src/services/githubService.js"),
    import("../src/services/roadmapService.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  GitHubProfileSnapshot = ghMod.GitHubProfileSnapshot;
  InterviewSession = intMod.InterviewSession;
  Resume = resMod.Resume;
  analyzeGitHubProfile = ghSvc.analyzeGitHubProfile;
  generateLearningRoadmap = rmSvc.generateLearningRoadmap;
  await dbMod.connectDB();

  const passwordHash = await bcrypt.hash("ReleaseC1Pass!", 10);
  userA = await User.create({
    name: "ReleaseC Learner",
    email: "releasec-b1@careerintelix.test",
    password: passwordHash,
    isVerified: true
  });

  const token = jwt.sign({ userId: String(userA._id), email: userA.email }, envMod.env.jwtSecret, {
    expiresIn: "1h"
  });
  authA = `Bearer ${token}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("Phase 13 GitHub 1-hour cache avoids redundant API hits unless forceRefresh is true", async () => {
  let apiCalls = 0;
  const mockHttp = {
    async get(url) {
      apiCalls += 1;
      const headers = { "x-ratelimit-limit": "60", "x-ratelimit-remaining": "58", "x-ratelimit-reset": "1800000000" };
      if (url.endsWith("/repos")) {
        return {
          headers,
          data: [{ name: "api-service", full_name: "octodev/api-service", language: "JavaScript", topics: ["node"], fork: false, archived: false }]
        };
      }
      if (url.endsWith("/languages")) return { headers, data: { JavaScript: 12000 } };
      if (url.endsWith("/contents")) return { headers, data: [{ name: "tests" }] };
      if (url.endsWith("/readme")) return { headers, data: { content: "Express REST service" } };
      return { headers, data: { login: "octodev", name: "Octo Dev", public_repos: 1 } };
    }
  };

  const first = await analyzeGitHubProfile(userA._id, {
    usernameOrUrl: "octodev",
    useAI: false,
    httpClient: mockHttp
  });
  assert.equal(first.cached, undefined);
  assert.equal(first.provenance.rateLimit.remaining, 58);
  const firstCalls = apiCalls;

  const cached = await analyzeGitHubProfile(userA._id, {
    usernameOrUrl: "octodev",
    useAI: false,
    httpClient: mockHttp
  });
  assert.equal(cached.cached, true);
  assert.equal(apiCalls, firstCalls);

  const forced = await analyzeGitHubProfile(userA._id, {
    usernameOrUrl: "octodev",
    useAI: false,
    forceRefresh: true,
    httpClient: mockHttp
  });
  assert.equal(forced.cached, undefined);
  assert.ok(apiCalls > firstCalls);
  assert.equal(await GitHubProfileSnapshot.countDocuments({ userId: userA._id }), 1);
});

test("Phase 14 Roadmap adapts from interview gaps and grades milestone concept quiz", async () => {
  const resume = await Resume.create({
    userId: userA._id,
    title: "Baseline Resume",
    fullName: "ReleaseC Learner",
    skills: ["JavaScript"]
  });

  await InterviewSession.create({
    userId: userA._id,
    resumeId: resume._id,
    state: "COMPLETED",
    questions: ["Explain Docker networking and Redis caching"],
    answers: ["I am unsure"],
    evaluation: {
      overallScore: 3,
      improvements: ["Review Docker bridge networks and Redis eviction policies"],
      perQuestion: [
        {
          question: "Explain Docker networking and Redis caching",
          answer: "I am unsure",
          score: 3,
          improvements: ["Review Docker bridge networks and Redis eviction policies"]
        }
      ]
    }
  });

  const roadmap = await generateLearningRoadmap(userA._id, {
    targetRole: "Backend Engineer",
    useAI: false
  });
  const interviewLinked = roadmap.milestones.filter((m) => m.linkedSource === "interview_gap");
  assert.ok(interviewLinked.length >= 1);

  const targetMilestone = roadmap.milestones[0];
  const quizGet = await request(app)
    .get(`/api/roadmaps/${roadmap._id}/milestones/${targetMilestone._id}/quiz`)
    .set("Authorization", authA)
    .expect(200);
  assert.equal(quizGet.body.quiz.questions.length, 3);

  const quizSubmit = await request(app)
    .post(`/api/roadmaps/${roadmap._id}/milestones/${targetMilestone._id}/quiz`)
    .set("Authorization", authA)
    .send({ answers: { q1: 1, q2: 0, q3: 2 } })
    .expect(200);

  assert.equal(quizSubmit.body.quizOutcome.scorePercent, 100);
  assert.equal(quizSubmit.body.quizOutcome.passed, true);
});
