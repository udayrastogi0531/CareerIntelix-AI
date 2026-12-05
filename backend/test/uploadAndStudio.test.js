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
process.env.JWT_SECRET = "upload-studio-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "test-resend-key";

let mongod;
let app;
let authHeader;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_upload_studio_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appModule, envModule, dbModule, userModule] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js")
  ]);

  app = appModule.app;
  await dbModule.connectDB();
  const password = await bcrypt.hash("Sup3rSecret!", 8);
  const user = await userModule.User.create({
    name: "Studio Tester",
    email: "studio@example.com",
    password,
    isVerified: true
  });
  authHeader = `Bearer ${jwt.sign({ userId: user._id }, envModule.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("direct resume uploads never silently overwrite existing resumes and support explicit replace/merge with snapshots", async () => {
  const original = await request(app)
    .post("/api/resumes")
    .set("Authorization", authHeader)
    .send({
      title: "Original Master CV",
      summary: "Senior distributed systems engineer",
      skills: ["Go", "Docker"]
    });
  assert.equal(original.status, 201);
  const originalId = original.body.resume._id;

  const createUpload = await request(app)
    .post("/api/resumes/upload")
    .set("Authorization", authHeader)
    .attach("resume", buildPdf({ text: "Jane Doe React TypeScript Developer Skills: React, TypeScript" }), {
      filename: "jane-frontend.pdf",
      contentType: "application/pdf"
    });
  assert.equal(createUpload.status, 201);
  assert.notEqual(createUpload.body.resume._id, originalId);
  assert.equal(createUpload.body.mode, "create");

  const originalAfterCreate = await request(app).get(`/api/resumes/${originalId}`).set("Authorization", authHeader);
  assert.equal(originalAfterCreate.status, 200);
  assert.equal(originalAfterCreate.body.resume.summary, "Senior distributed systems engineer");

  const missingTarget = await request(app)
    .post("/api/resumes/upload")
    .set("Authorization", authHeader)
    .field("mode", "merge")
    .attach("resume", buildPdf({ text: "Python FastAPI" }), { filename: "bad.pdf", contentType: "application/pdf" });
  assert.equal(missingTarget.status, 400);

  const mergeUpload = await request(app)
    .post("/api/resumes/upload")
    .set("Authorization", authHeader)
    .field("mode", "merge")
    .field("resumeId", originalId)
    .attach("resume", buildPdf({ text: "Experience with Python and Kubernetes in cloud systems" }), {
      filename: "merged.pdf",
      contentType: "application/pdf"
    });
  assert.equal(mergeUpload.status, 200);
  assert.equal(mergeUpload.body.resume._id, originalId);
  assert.equal(mergeUpload.body.resume.summary, "Senior distributed systems engineer");
  assert.ok(mergeUpload.body.resume.skills.includes("Go"));
  assert.ok(mergeUpload.body.resume.skills.includes("Python"));

  const replaceUpload = await request(app)
    .post("/api/resumes/upload")
    .set("Authorization", authHeader)
    .field("mode", "replace")
    .field("resumeId", originalId)
    .attach("resume", buildPdf({ text: "Fresh Product Lead summary text exceeding forty characters length. Skills: React" }), {
      filename: "replaced.pdf",
      contentType: "application/pdf"
    });
  assert.equal(replaceUpload.status, 200);
  assert.equal(replaceUpload.body.mode, "replace");
  assert.match(replaceUpload.body.resume.summary, /Fresh Product Lead/);

  const versions = await request(app).get(`/api/resumes/${originalId}/versions`).set("Authorization", authHeader);
  assert.equal(versions.status, 200);
  assert.ok(versions.body.versions.some((v) => v.reason === "import"));
});

test("latex templates honor safe designSettings overrides and health route reports compiler readiness", async () => {
  const { buildLatexFromResume } = await import("../src/services/latexTemplates.js");
  const tex = buildLatexFromResume(
    {
      fullName: "Ada Lovelace",
      summary: "Mathematician",
      skills: ["Analytical Engine"],
      sectionOrder: ["education", "summary"],
      designSettings: {
        paperSize: "a4paper",
        fontSize: "10pt",
        margin: "0.5in",
        lineSpacing: "relaxed",
        accentColor: "#2563EB"
      }
    },
    "ats-classic"
  );
  assert.match(tex, /\\documentclass\[10pt,a4paper\]\{article\}/);
  assert.match(tex, /margin=0\.5in/);
  assert.match(tex, /\\linespread\{1\.14\}/);
  assert.match(tex, /\{HTML\}\{2563EB\}/);

  const health = await request(app).get("/api/latex/health").set("Authorization", authHeader);
  assert.equal(health.status, 200);
  assert.equal(health.body.success, true);
  assert.ok(["remote-isolated-latex", "remote-isolated-service", "local-sandboxed", "unavailable"].includes(health.body.mode));
});
