import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { buildPdf } from "./helpers/documents.js";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
process.env.MONGODB_URI_STANDARD = "";
process.env.JWT_SECRET = "linkedin-test-secret-0123456789abcdef";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let models;
let authHeader;
let linkedinService;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_linkedin_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, liMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/services/linkedinService.js")
  ]);

  app = appMod.app;
  linkedinService = liMod;
  models = { User: userMod.User, Resume: resumeMod.Resume };
  await dbMod.connectDB();

  const password = await bcrypt.hash("LinkedInPass123!", 8);
  const user = await models.User.create({
    name: "Lin Tester",
    email: "lin@example.com",
    password,
    isVerified: true,
    personalization: { targetRoles: ["Backend Engineer"] }
  });
  await models.Resume.create({
    userId: user._id,
    title: "Backend Resume",
    skills: ["Node.js", "PostgreSQL", "Docker"]
  });

  authHeader = `Bearer ${jwt.sign({ userId: user._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("LinkedIn endpoints require explicit user consent and reject URL-only scraping requests", async () => {
  const noConsent = await request(app)
    .post("/api/linkedin/analyze")
    .set("Authorization", authHeader)
    .send({ rawText: "About\nExperienced Node.js engineer building scalable services." });
  assert.equal(noConsent.status, 400);
  assert.equal(noConsent.body.code, "CONSENT_REQUIRED");

  const urlOnly = await request(app)
    .post("/api/linkedin/analyze")
    .set("Authorization", authHeader)
    .send({ consentAccepted: true, profileUrl: "https://www.linkedin.com/in/lintester" });
  assert.equal(urlOnly.status, 400);
  assert.equal(urlOnly.body.code, "LINKEDIN_URL_ONLY_UNSUPPORTED");
});

test("LinkedIn pasted profile and PDF import extract structured data, compute consistency, and support editing/deletion", async () => {
  const sampleLinkedInText = `Ada Lovelace
Senior Backend Engineer specializing in Node.js and PostgreSQL
Summary
Architecting distributed backend APIs with Node.js, Express, and Redis over 5 years.
Experience
Backend Engineer
Northwind Cloud
2021 - Present
Education
State University
B.S. Computer Science 2019
Top Skills
Node.js, TypeScript, Redis, Docker`;

  const analyzeRes = await request(app)
    .post("/api/linkedin/analyze")
    .set("Authorization", authHeader)
    .send({
      consentAccepted: true,
      rawText: sampleLinkedInText,
      useAI: true
    });
  assert.equal(analyzeRes.status, 200);
  const snap = analyzeRes.body.snapshot;
  assert.ok(snap.skills.includes("Node.js"));
  assert.ok(snap.assessment.internalCompletenessScore > 50);
  assert.equal(snap.assessment.label, "Internal Profile Assessment (not an official LinkedIn score)");
  assert.equal(snap.assessment.resumeConsistency.available, true);
  assert.ok(snap.assessment.resumeConsistency.overlappingSkills.includes("Node.js"));
  assert.equal(snap.aiRecommendations.available, false);
  assert.equal(snap.aiRecommendations.code, "AI_AUTH_FAILED");

  // Edit reviewed structured fields
  const putRes = await request(app)
    .put("/api/linkedin/profile")
    .set("Authorization", authHeader)
    .send({
      headline: "Principal Backend Engineer | Node.js & Kubernetes",
      skills: "Node.js, PostgreSQL, Docker, Kubernetes, TypeScript"
    });
  assert.equal(putRes.status, 200);
  assert.ok(putRes.body.snapshot.skills.includes("Kubernetes"));

  // Import real PDF export
  const pdfBuffer = buildPdf({
    text: "Ada Lovelace - Backend Systems Engineer - Node.js PostgreSQL Docker Express TypeScript"
  });
  const pdfRes = await request(app)
    .post("/api/linkedin/import-pdf")
    .set("Authorization", authHeader)
    .field("consentAccepted", "true")
    .attach("profilePdf", pdfBuffer, "Profile.pdf");
  assert.equal(pdfRes.status, 201);
  assert.equal(pdfRes.body.snapshot.sourceType, "pdf");

  // Delete snapshot
  const delRes = await request(app).delete("/api/linkedin/profile").set("Authorization", authHeader);
  assert.equal(delRes.status, 200);
  const afterRes = await request(app).get("/api/linkedin/profile").set("Authorization", authHeader);
  assert.equal(afterRes.body.snapshot, null);
});

test("parseLinkedInRawText deterministically extracts skills from unstructured sections", () => {
  const parsed = linkedinService.parseLinkedInRawText("About\nBuilt React and GraphQL interfaces with TypeScript.");
  assert.ok(parsed.skills.includes("React"));
  assert.ok(parsed.skills.includes("GraphQL"));
  assert.ok(parsed.skills.includes("TypeScript"));
});
