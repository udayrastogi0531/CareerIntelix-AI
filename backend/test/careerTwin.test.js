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
process.env.JWT_SECRET = "career-twin-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let Resume;
let userA;
let userB;
let authA;
let authB;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_career_twin_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, resumeMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/Resume.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  Resume = resumeMod.Resume;
  await dbMod.connectDB();

  const password = await bcrypt.hash("TwinPass123!", 8);
  userA = await User.create({ name: "Twin User A", email: "twin-a@example.com", password, isVerified: true });
  userB = await User.create({ name: "Twin User B", email: "twin-b@example.com", password, isVerified: true });

  authA = `Bearer ${jwt.sign({ userId: userA._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
  authB = `Bearer ${jwt.sign({ userId: userB._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;

  await Resume.create({
    userId: userA._id,
    title: "Systems Resume",
    skills: ["Node.js", "Docker", "PostgreSQL"]
  });
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("Career Twin persists memory notes, supports skill suppression/reset, exports JSON, and isolates users", async () => {
  const memPut = await request(app)
    .put("/api/intelligence/memory")
    .set("Authorization", authA)
    .send({
      memoryNotes: [{ label: "Target Cities", value: "Bengaluru / Remote" }],
      suppressSkill: "Docker"
    });
  assert.equal(memPut.status, 200);
  assert.equal(memPut.body.memoryNotes.length, 1);

  const profileA = await request(app).get("/api/intelligence/profile").set("Authorization", authA);
  assert.equal(profileA.status, 200);
  const skillNames = profileA.body.intelligence.canonicalSkillGraph.map((s) => s.skill);
  assert.ok(!skillNames.includes("Docker"));
  assert.ok(skillNames.includes("Node.js"));
  assert.equal(profileA.body.intelligence.memoryNotes[0].label, "Target Cities");
  assert.ok(Array.isArray(profileA.body.intelligence.timeline));

  const exp = await request(app).get("/api/intelligence/export").set("Authorization", authA);
  assert.equal(exp.status, 200);
  assert.ok(exp.body.careerTwin);

  // User B must never see User A's memory notes or resume skills
  const profileB = await request(app).get("/api/intelligence/profile").set("Authorization", authB);
  assert.equal(profileB.status, 200);
  assert.equal(profileB.body.intelligence.memoryNotes.length, 0);
  assert.equal(profileB.body.intelligence.canonicalSkillGraph.length, 0);

  // Selective reset clears Twin memory cleanly
  const reset = await request(app).delete("/api/intelligence/memory?scope=all").set("Authorization", authA);
  assert.equal(reset.status, 200);
  const afterReset = await request(app).get("/api/intelligence/profile").set("Authorization", authA);
  assert.equal(afterReset.body.intelligence.memoryNotes.length, 0);
  assert.ok(afterReset.body.intelligence.canonicalSkillGraph.some((s) => s.skill === "Docker"));
});
