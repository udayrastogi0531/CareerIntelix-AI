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
process.env.JWT_SECRET = "portfolio-studio-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let Resume;
let Portfolio;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_portfolio_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod, portfolioMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js"),
    import("../src/models/Portfolio.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  Resume = resumeMod.Resume;
  Portfolio = portfolioMod.Portfolio;
  await dbMod.connectDB();

  const password = await bcrypt.hash("PortfolioPass123!", 8);
  userA = await User.create({ name: "Maya Patel", email: "maya-private@example.com", password, isVerified: true });
  userB = await User.create({ name: "Other User", email: "other-private@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("Portfolio studio syncs from owned resume, protects PII on public slug, and enforces publish/unpublish", async () => {
  const resume = await Resume.create({
    userId: userA._id,
    title: "Backend Portfolio Base",
    fullName: "Maya Patel",
    email: "maya-secret@example.com",
    phone: "+1-555-999-1234",
    summary: "Systems engineer building reliable distributed APIs.",
    skills: ["Go", "Node.js", "PostgreSQL"],
    projects: [{ name: "QueueFlow", description: "Durable job queue", technologies: ["Go", "Redis"] }]
  });

  // Sync from resume
  const syncRes = await request(app)
    .post("/api/portfolio/sync")
    .set("Authorization", authA)
    .send({ resumeId: String(resume._id) });
  assert.equal(syncRes.status, 200);
  const slug = syncRes.body.portfolio.slug;
  assert.ok(slug);
  assert.equal(syncRes.body.portfolio.published, false);

  // Unpublished public view MUST 404
  const unpubRes = await request(app).get(`/api/portfolio/public/${slug}`);
  assert.equal(unpubRes.status, 404);

  // Publish portfolio (with custom valid slug + safe link)
  const saveRes = await request(app)
    .put("/api/portfolio/me")
    .set("Authorization", authA)
    .send({
      slug: "maya-systems",
      theme: "emerald",
      headline: "Distributed Systems Engineer",
      publicEmail: "maya-secret@example.com",
      publicPhone: "+1-555-999-1234",
      showEmail: false,
      showPhone: false,
      links: [{ label: "GitHub", url: "https://github.com/maya-dev" }]
    });
  assert.equal(saveRes.status, 200);

  const pubRes = await request(app)
    .post("/api/portfolio/publish")
    .set("Authorization", authA)
    .send({ published: true });
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.body.portfolio.published, true);

  // Public unauthenticated fetch returns content WITHOUT private email/phone/userId
  const publicView = await request(app).get("/api/portfolio/public/maya-systems");
  assert.equal(publicView.status, 200);
  assert.equal(publicView.body.portfolio.displayName, "Maya Patel");
  assert.equal(publicView.body.portfolio.publicEmail, undefined);
  assert.equal(publicView.body.portfolio.publicPhone, undefined);
  assert.equal(publicView.body.portfolio.userId, undefined);
  assert.equal(publicView.body.portfolio.projects.length, 1);

  // Slug collision by userB returns 409; invalid javascript: link returns 400
  const collision = await request(app)
    .put("/api/portfolio/me")
    .set("Authorization", authB)
    .send({ slug: "maya-systems" });
  assert.equal(collision.status, 409);

  const badUrl = await request(app)
    .put("/api/portfolio/me")
    .set("Authorization", authA)
    .send({ links: [{ label: "XSS", url: "javascript:alert(1)" }] });
  assert.equal(badUrl.status, 400);

  // Unpublish hides public slug immediately
  await request(app).post("/api/portfolio/publish").set("Authorization", authA).send({ published: false });
  const hiddenAgain = await request(app).get("/api/portfolio/public/maya-systems");
  assert.equal(hiddenAgain.status, 404);

  // Account cascade delete cleans up Portfolio doc
  await request(app).delete("/api/profile").set("Authorization", authA);
  const deletedDoc = await Portfolio.findOne({ userId: userA._id });
  assert.equal(deletedDoc, null);
});
