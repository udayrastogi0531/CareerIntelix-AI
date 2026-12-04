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
process.env.JWT_SECRET = "calendar-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let User;
let JobApplication;
let userA;
let authA;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_calendar_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, jobMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/models/JobApplication.js")
  ]);

  app = appMod.app;
  User = userMod.User;
  JobApplication = jobMod.JobApplication;
  await dbMod.connectDB();

  const passwordHash = await bcrypt.hash("CalendarPass123!", 10);
  userA = await User.create({
    name: "Calendar User",
    email: "calendar-user@careerintelix.test",
    password: passwordHash,
    isVerified: true
  });
  authA = `Bearer ${jwt.sign({ userId: String(userA._id) }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("Phase 17 Career Calendar syncs job deadlines, CRUD events, reminder preferences, and ICS export", async () => {
  await JobApplication.create({
    userId: userA._id,
    company: "Vercel",
    role: "Product Engineer",
    status: "interviewing",
    deadline: new Date("2026-12-20T18:00:00Z"),
    interviewDate: new Date("2026-12-22T15:00:00Z")
  });

  const created = await request(app)
    .post("/api/calendar/events")
    .set("Authorization", authA)
    .send({
      title: "Send Thank-You Note",
      category: "followup",
      startAt: "2026-12-23T10:00:00Z"
    })
    .expect(201);

  const eventId = created.body.event._id;
  const feed = await request(app).get("/api/calendar").set("Authorization", authA).expect(200);
  assert.equal(feed.body.events.length, 3);
  assert.equal(feed.body.emailDeliveryConfigured, false);

  const prefs = await request(app)
    .patch("/api/calendar/preferences")
    .set("Authorization", authA)
    .send({ notificationDigest: true, reminderLeadHours: 12 })
    .expect(200);
  assert.equal(prefs.body.preferences.reminderLeadHours, 12);

  const ics = await request(app).get("/api/calendar/export.ics").set("Authorization", authA).expect(200);
  assert.match(ics.text, /BEGIN:VCALENDAR/);
  assert.match(ics.text, /Send Thank-You Note/);
  assert.match(ics.text, /Vercel/);

  await request(app).delete(`/api/calendar/events/${eventId}`).set("Authorization", authA).expect(200);
});
