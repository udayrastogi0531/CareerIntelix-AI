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
process.env.JWT_SECRET = "intel-readiness-roadmap-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let models;
let authHeader;
let sparseAuthHeader;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_core3_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, ghMod, liMod, jdMod, ivMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/GitHubProfileSnapshot.js"),
    import("../src/models/LinkedInProfileSnapshot.js"),
    import("../src/models/JobDescription.js"),
    import("../src/models/InterviewSession.js")
  ]);

  app = appMod.app;
  models = {
    User: userMod.User,
    Resume: resumeMod.Resume,
    GitHubProfileSnapshot: ghMod.GitHubProfileSnapshot,
    LinkedInProfileSnapshot: liMod.LinkedInProfileSnapshot,
    JobDescription: jdMod.JobDescription,
    InterviewSession: ivMod.InterviewSession
  };

  await dbMod.connectDB();

  const password = await bcrypt.hash("Intel12345!", 8);
  const fullUser = await models.User.create({
    name: "Multi Source User",
    email: "multi@example.com",
    password,
    isVerified: true,
    personalization: {
      experienceLevel: "mid",
      targetRoles: ["Backend Engineer"],
      focusSkills: ["Node.js", "PostgreSQL", "Docker", "Kubernetes"]
    },
    profile: {
      headline: "Backend Software Engineer",
      bio: "Building Node.js and PostgreSQL microservices",
      skills: ["Node.js", "Express", "GraphQL"]
    }
  });

  const sparseUser = await models.User.create({
    name: "Brand New User",
    email: "sparse@example.com",
    password,
    isVerified: true
  });

  authHeader = `Bearer ${jwt.sign({ userId: fullUser._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  sparseAuthHeader = `Bearer ${jwt.sign({ userId: sparseUser._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;

  const resume = await models.Resume.create({
    userId: fullUser._id,
    title: "Backend CV",
    summary: "5 years designing Node.js APIs and PostgreSQL schemas.",
    skills: ["Node.js", "PostgreSQL", "TypeScript"],
    projects: [{ name: "API Gateway", description: "High-throughput gateway in Node.js", technologies: ["Node.js", "Redis"] }]
  });

  await models.GitHubProfileSnapshot.create({
    userId: fullUser._id,
    username: "multidev",
    profileUrl: "https://github.com/multidev",
    skillEvidence: [
      { skill: "Node.js", repository: "multidev/gateway", evidenceType: "language", confidence: "high" },
      { skill: "Docker", repository: "multidev/gateway", evidenceType: "topic", confidence: "medium" }
    ],
    intelligenceSummary: {
      analyzedReposCount: 4,
      documentationScore: 80,
      engineeringActivityScore: 76
    },
    repositories: [{ name: "gateway", fullName: "multidev/gateway", fork: false, description: "" }]
  });

  await models.LinkedInProfileSnapshot.create({
    userId: fullUser._id,
    consentAccepted: true,
    sourceType: "text",
    headline: "Backend Engineer | Node.js",
    skills: ["Node.js", "PostgreSQL"],
    assessment: {
      internalCompletenessScore: 75,
      resumeConsistency: { available: true, missingOnLinkedIn: ["TypeScript"], missingOnResume: [] }
    }
  });

  await models.JobDescription.create({
    userId: fullUser._id,
    resumeId: resume._id,
    title: "Backend Engineer",
    sourceType: "pasted",
    rawText: "Backend Engineer requiring Node.js, PostgreSQL, Docker, Kubernetes, and Redis.",
    parsed: {
      title: "Backend Engineer",
      requiredSkills: ["Node.js", "PostgreSQL", "Docker", "Kubernetes", "Redis"],
      preferredSkills: ["Terraform"],
      keywords: ["backend", "api", "microservices"]
    }
  });

  await models.InterviewSession.create({
    userId: fullUser._id,
    resumeId: resume._id,
    role: "Backend Engineer",
    questions: ["Explain PostgreSQL indexing and connection pooling?"],
    answers: ["We use B-tree indexes and pgBouncer."],
    evaluation: { overallScore: 8 }
  });
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("unified intelligence synthesizes multi-source skill graph and supports user skill confirmation", async () => {
  const res = await request(app).get("/api/intelligence/profile").set("Authorization", authHeader);
  assert.equal(res.status, 200);

  const intel = res.body.intelligence;
  assert.equal(intel.connectedProfileCount, 3);
  const nodeSkill = intel.canonicalSkillGraph.find((s) => s.skill === "Node.js");
  assert.ok(nodeSkill);
  assert.ok(nodeSkill.sources.includes("resume-reported"));
  assert.ok(nodeSkill.sources.includes("repository-supported"));
  assert.ok(nodeSkill.sources.includes("profile-reported"));
  assert.equal(nodeSkill.evidenceStrength, "multi-source-evidenced");
  assert.ok(intel.reviewSuggestions.length >= 1);

  const confirmRes = await request(app)
    .post("/api/intelligence/confirm-skill")
    .set("Authorization", authHeader)
    .send({ skill: "PostgreSQL", confirmed: true });
  assert.equal(confirmRes.status, 200);
  assert.ok(confirmRes.body.confirmedSkills.includes("PostgreSQL"));
});

test("career readiness engine handles full multi-source scores vs insufficient evidence cleanly", async () => {
  // Brand-new sparse user with < 2 active evidence sources gets insufficientEvidence: true
  const sparseRes = await request(app).get("/api/readiness").set("Authorization", sparseAuthHeader);
  assert.equal(sparseRes.status, 200);
  assert.equal(sparseRes.body.latest.insufficientEvidence, true);
  assert.equal(sparseRes.body.latest.overallScore, null);

  // Full user gets deterministic readiness score + explicit honest AI failure when Gemini key invalid
  const assessRes = await request(app)
    .post("/api/readiness/assess")
    .set("Authorization", authHeader)
    .send({ useAI: true });
  assert.equal(assessRes.status, 201);
  const a = assessRes.body.assessment;
  assert.equal(a.insufficientEvidence, false);
  assert.ok(a.overallScore >= 0 && a.overallScore <= 100);
  assert.equal(a.dimensions.length, 6);
  assert.equal(a.evidenceCoveragePercent, 100);
  assert.equal(a.aiExplanation.available, false);
  assert.equal(a.aiExplanation.code, "AI_AUTH_FAILED");
});

test("personalized learning roadmap persists progress and preserves completed milestones on regeneration", async () => {
  const genRes = await request(app)
    .post("/api/roadmaps/generate")
    .set("Authorization", authHeader)
    .send({ targetRole: "Backend Engineer", availableHoursPerWeek: 10, useAI: true });
  assert.equal(genRes.status, 201);

  const roadmap = genRes.body.roadmap;
  assert.ok(roadmap.milestones.length >= 1);
  const firstMilestone = roadmap.milestones[0];

  // Mark milestone completed with evidence note
  const patchRes = await request(app)
    .patch(`/api/roadmaps/${roadmap._id}/milestones/${firstMilestone._id}`)
    .set("Authorization", authHeader)
    .send({
      status: "completed",
      userConfirmed: true,
      evidenceNote: "https://github.com/multidev/k8s-lab"
    });
  assert.equal(patchRes.status, 200);
  assert.ok(patchRes.body.roadmap.completionPercent > 0);

  // Regenerate roadmap -> version bumps to 2 and completed milestone status is preserved!
  const regenRes = await request(app)
    .post("/api/roadmaps/generate")
    .set("Authorization", authHeader)
    .send({ targetRole: "Backend Engineer", availableHoursPerWeek: 12, useAI: false });
  assert.equal(regenRes.status, 201);
  assert.equal(regenRes.body.roadmap.version, 2);
  const preserved = regenRes.body.roadmap.milestones.find((m) => m.skill === firstMilestone.skill);
  assert.ok(preserved);
  assert.equal(preserved.status, "completed");
  assert.equal(preserved.evidenceNote, "https://github.com/multidev/k8s-lab");
});
