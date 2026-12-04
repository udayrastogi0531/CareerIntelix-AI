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
process.env.JWT_SECRET = "phase9-test-secret-0123456789abcdef";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let models;
let services;
let userA;
let userB;
let authHeaderA;
let authHeaderB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_phase9_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, coachMod, knowledgeChunkMod, knowledgeSvc, aiSvc] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/CoachMessage.js"),
    import("../src/models/KnowledgeChunk.js"),
    import("../src/services/knowledgeService.js"),
    import("../src/services/aiService.js")
  ]);

  app = appMod.app;
  models = {
    User: userMod.User,
    CoachMessage: coachMod.CoachMessage,
    KnowledgeChunk: knowledgeChunkMod.KnowledgeChunk
  };
  services = {
    retrieveKnowledge: knowledgeSvc.retrieveKnowledge,
    isVectorCompatible: knowledgeSvc.isVectorCompatible,
    embeddingModelId: aiSvc.embeddingModelId,
    validateJsonSchema: aiSvc.validateJsonSchema,
    normalizeProposals: aiSvc.normalizeProposals
  };

  await dbMod.connectDB();

  const password = await bcrypt.hash("PhaseNine123!", 8);
  userA = await models.User.create({ name: "RAG User A", email: "raga@example.com", password, isVerified: true });
  userB = await models.User.create({ name: "RAG User B", email: "ragb@example.com", password, isVerified: true });

  authHeaderA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authHeaderB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("validateJsonSchema accepts conforming payloads and rejects invalid shapes", () => {
  const valid = services.validateJsonSchema(
    { answer: "Use concrete verbs.", actions: ["Audit bullets"] },
    { answer: { type: "string", nonEmpty: true }, actions: "array" },
    "coach reply"
  );
  assert.equal(valid.answer, "Use concrete verbs.");

  assert.throws(
    () => services.validateJsonSchema({ answer: "   " }, { answer: { type: "string", nonEmpty: true } }, "coach reply"),
    (err) => err.code === "AI_INVALID_RESPONSE" && err.statusCode === 502
  );

  assert.throws(
    () => services.validateJsonSchema({ proposals: "not-an-array" }, { proposals: "array" }, "proposals"),
    (err) => err.code === "AI_INVALID_RESPONSE" && err.statusCode === 502
  );
});

test("normalizeProposals flags unverified numbers and newly introduced technical skills", () => {
  const resume = {
    summary: "Backend developer building REST APIs with Node.js and Express.",
    skills: ["Node.js", "Express", "MongoDB"],
    experience: [{ title: "Engineer", bullets: ["Built REST endpoints serving 500 daily users"] }]
  };

  const result = services.normalizeProposals(
    {
      proposals: [
        {
          section: "experience",
          index: 0,
          before: "Built REST endpoints serving 500 daily users",
          after: "Architected Kubernetes and GraphQL microservices serving 500 daily users with 40% lower latency",
          rationale: "Stronger technical detail",
          confidence: "high"
        },
        {
          section: "summary",
          index: 0,
          before: "Backend developer building REST APIs with Node.js and Express.",
          after: "Backend engineer designing reliable Node.js and Express APIs backed by MongoDB.",
          rationale: "Tighter wording",
          confidence: "high"
        },
        {
          section: "note",
          index: 0,
          before: "",
          after: "Consider mentioning Terraform if you have infrastructure experience.",
          rationale: "Advisory note",
          confidence: "medium"
        }
      ]
    },
    { resume }
  );

  assert.equal(result.proposals.length, 3);
  assert.equal(result.proposals[0].fabricationRisk, true);
  assert.equal(result.proposals[1].fabricationRisk, false);
  assert.equal(result.proposals[2].fabricationRisk, false);
  assert.ok(result.warnings.some((w) => w.includes("numeric claim")));
  assert.ok(result.warnings.some((w) => w.includes("unverified skill")));
});

test("knowledge documents enforce strict per-user ownership and isolated RAG retrieval", async () => {
  const createA = await request(app)
    .post("/api/knowledge/documents")
    .set("Authorization", authHeaderA)
    .send({
      title: "Private Interview Prep Notes",
      text: "Focus on distributed cache invalidation strategies, consistent hashing rings, write-through versus write-back policies, bounded queue backpressure, and read-through caching patterns across multi-region backend architectures."
    });
  assert.equal(createA.status, 201);
  assert.equal(createA.body.document.title, "Private Interview Prep Notes");
  assert.ok(createA.body.document.documentId);

  const createB = await request(app)
    .post("/api/knowledge/documents")
    .set("Authorization", authHeaderB)
    .send({
      title: "Secret Compensation Offer",
      text: "User B confidential negotiation memo about zephyrmesh internal equity bands, refresher schedules, sign-on bonus bands, performance multipliers, and executive compensation committee approval workflows."
    });
  assert.equal(createB.status, 201);

  const listA = await request(app).get("/api/knowledge/documents").set("Authorization", authHeaderA);
  assert.equal(listA.status, 200);
  assert.equal(listA.body.documents.length, 1);
  assert.equal(listA.body.documents[0].title, "Private Interview Prep Notes");

  // Cross-user delete must return 404
  const forbiddenDel = await request(app)
    .delete(`/api/knowledge/documents/${createA.body.document.documentId}`)
    .set("Authorization", authHeaderB);
  assert.equal(forbiddenDel.status, 404);

  // User A retrieval should find User A's note and never User B's secret note
  const retrievedForA = await services.retrieveKnowledge(userA._id, "consistent hashing cache invalidation zephyrmesh");
  const titlesForA = retrievedForA.sources.map((s) => s.title);
  assert.ok(titlesForA.includes("Private Interview Prep Notes"));
  assert.ok(!titlesForA.includes("Secret Compensation Offer"));
});

test("coach history is per-user scoped and coach chat fails honestly when Gemini key is invalid", async () => {
  await models.CoachMessage.create([
    { userId: userA._id, role: "user", content: "How should I structure my distributed systems project?" },
    { userId: userA._id, role: "assistant", content: "Lead with architecture constraints and measured bottlenecks.", actions: ["Add architecture bullets"] },
    { userId: userB._id, role: "user", content: "Private User B question" }
  ]);

  const histA = await request(app).get("/api/coach/history").set("Authorization", authHeaderA);
  assert.equal(histA.status, 200);
  assert.equal(histA.body.messages.length, 2);
  assert.ok(!histA.body.messages.some((m) => m.content.includes("Private User B")));

  const chatFail = await request(app)
    .post("/api/coach/chat")
    .set("Authorization", authHeaderA)
    .send({ message: "Review my readiness gaps" });
  assert.equal(chatFail.status, 503);
  assert.equal(chatFail.body.code, "AI_AUTH_FAILED");

  const clearA = await request(app).delete("/api/coach/history").set("Authorization", authHeaderA);
  assert.equal(clearA.status, 200);

  const histAfterClear = await request(app).get("/api/coach/history").set("Authorization", authHeaderA);
  assert.equal(histAfterClear.body.messages.length, 0);

  // User B history remains intact
  const histB = await request(app).get("/api/coach/history").set("Authorization", authHeaderB);
  assert.equal(histB.body.messages.length, 1);
});

test("versioned embeddings isolate incompatible models/dimensions and reindex only touches user-owned chunks", async () => {
  assert.equal(services.embeddingModelId, "models/gemini-embedding-001");

  const queryVec = [0.1, 0.2, 0.3];
  assert.equal(
    services.isVectorCompatible(
      { embedded: true, embeddingModel: "models/gemini-embedding-001", embedding: [0.1, 0.2, 0.3] },
      queryVec
    ),
    true
  );
  // Same dimension but legacy model must be rejected
  assert.equal(
    services.isVectorCompatible(
      { embedded: true, embeddingModel: "models/text-embedding-004", embedding: [0.1, 0.2, 0.3] },
      queryVec
    ),
    false
  );
  // Same model but mismatched dimension must be rejected
  assert.equal(
    services.isVectorCompatible(
      { embedded: true, embeddingModel: "models/gemini-embedding-001", embedding: [0.1, 0.2] },
      queryVec
    ),
    false
  );

  // Seed legacy chunk for userA cleanly without corrupting retrieval
  await models.KnowledgeChunk.create({
    userId: userA._id,
    documentId: "legacy:doc-1",
    sourceId: "legacy",
    title: "Legacy Vector Note",
    chunkIndex: 0,
    content: "Consistent hashing guide with older text-embedding-004 vector.",
    embedding: [0.5, 0.5],
    embedded: true,
    embeddingModel: "models/text-embedding-004",
    embeddingDim: 2
  });

  const reindex = await request(app).post("/api/knowledge/reindex").set("Authorization", authHeaderA);
  assert.equal(reindex.status, 200);
  assert.equal(reindex.body.result.embeddingModel, "models/gemini-embedding-001");
  assert.ok(reindex.body.result.scanned >= 1);
  // With invalid test key, failed increments safely rather than fabricating zero vectors
  assert.equal(reindex.body.result.failed, reindex.body.result.scanned);
  assert.equal(reindex.body.result.updated, 0);

  await models.KnowledgeChunk.deleteMany({ userId: userA._id, documentId: "legacy:doc-1" });
});

test("POST /api/knowledge/documents/upload ingests valid TXT files and rejects spoofed PDF headers", async () => {
  const validTxt = Buffer.from(
    "Distributed tracing uses context propagation headers across microservice hops alongside OpenTelemetry spans, tail-based sampling, latency histograms, and span attributes to diagnose cascading retry storms cleanly.",
    "utf8"
  );
  const uploadOk = await request(app)
    .post("/api/knowledge/documents/upload")
    .set("Authorization", authHeaderA)
    .attach("document", validTxt, { filename: "tracing-notes.txt", contentType: "text/plain" });
  assert.equal(uploadOk.status, 201);
  assert.equal(uploadOk.body.document.title, "tracing-notes");
  assert.ok(uploadOk.body.document.chunks >= 1);

  const spoofedPdf = Buffer.from("NOT_A_REAL_PDF_HEADER_DATA", "utf8");
  const uploadBad = await request(app)
    .post("/api/knowledge/documents/upload")
    .set("Authorization", authHeaderA)
    .attach("document", spoofedPdf, { filename: "fake.pdf", contentType: "application/pdf" });
  assert.equal(uploadBad.status, 400);
});
