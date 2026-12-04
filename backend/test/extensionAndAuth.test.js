import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
process.env.MONGODB_URI_STANDARD = "";
process.env.JWT_SECRET = "ext-auth-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";
process.env.GOOGLE_CLIENT_ID = "";
process.env.GOOGLE_CLIENT_SECRET = "";

let mongod;
let app;
let envRef;
let authService;
let User;
let CoachThread;
let CalendarEvent;
let CodingSubmission;
let ExtensionToken;
let userA;
let authA;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_ext_auth_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, authSvcMod, userMod, threadMod, calMod, codeMod, tokMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/services/authService.js"),
    import("../src/models/User.js"),
    import("../src/models/CoachThread.js"),
    import("../src/models/CalendarEvent.js"),
    import("../src/models/CodingSubmission.js"),
    import("../src/models/ExtensionToken.js")
  ]);

  app = appMod.app;
  envRef = envMod.env;
  authService = authSvcMod;
  User = userMod.User;
  CoachThread = threadMod.CoachThread;
  CalendarEvent = calMod.CalendarEvent;
  CodingSubmission = codeMod.CodingSubmission;
  ExtensionToken = tokMod.ExtensionToken;
  await dbMod.connectDB();

  const passwordHash = await bcrypt.hash("ExtAuthPass123!", 10);
  userA = await User.create({
    name: "Export Audit User",
    email: "export-audit@careerintelix.test",
    password: passwordHash,
    isVerified: true
  });
  authA = `Bearer ${jwt.sign({ userId: String(userA._id) }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test("Phase 18-19 Extension tokens authenticate & revoke, OAuth discloses unconfigured status, export bundles all V2 models, and delete cascades cleanly", async () => {
  // OAuth providers + explicit 501
  const provRes = await request(app).get("/api/auth/oauth/providers").expect(200);
  assert.equal(provRes.body.providers[0].configured, false);
  const startRes = await request(app).get("/api/auth/oauth/google").expect(501);
  assert.equal(startRes.body.code, "OAUTH_NOT_CONFIGURED");

  // Extension token mint + use + revoke
  const mintRes = await request(app)
    .post("/api/auth/extension-tokens")
    .set("Authorization", authA)
    .send({ label: "Dev Chrome" })
    .expect(201);
  const extToken = mintRes.body.token;
  const extId = mintRes.body.tokenRecord._id;
  assert.ok(extToken.startsWith("ciext_"));

  await request(app).get("/api/profile").set("Authorization", `Bearer ${extToken}`).expect(200);
  // Extension tokens must be blocked from high-privilege or token-minting endpoints
  const scopeBlockedAdmin = await request(app).get("/api/admin/overview").set("Authorization", `Bearer ${extToken}`).expect(403);
  assert.equal(scopeBlockedAdmin.body.code, "EXTENSION_SCOPE_DENIED");
  const scopeBlockedMint = await request(app)
    .post("/api/auth/extension-tokens")
    .set("Authorization", `Bearer ${extToken}`)
    .send({ label: "Nested" })
    .expect(403);
  assert.equal(scopeBlockedMint.body.code, "EXTENSION_SCOPE_DENIED");
  await request(app).delete(`/api/auth/extension-tokens/${extId}`).set("Authorization", authA).expect(200);
  await request(app).get("/api/profile").set("Authorization", `Bearer ${extToken}`).expect(401);

  // Populate multiple V2 records
  await Promise.all([
    CoachThread.create({ userId: userA._id, title: "Export Thread" }),
    CalendarEvent.create({ userId: userA._id, title: "Interview", startAt: new Date("2026-12-28T12:00:00Z") }),
    CodingSubmission.create({ userId: userA._id, problemId: "two-sum-hashmap", code: "function f(){}" })
  ]);

  const expRes = await request(app).get("/api/profile/export").set("Authorization", authA).expect(200);
  assert.equal(expRes.body.exportBundle.coachThreads.length, 1);
  assert.equal(expRes.body.exportBundle.calendarEvents.length, 1);
  assert.equal(expRes.body.exportBundle.codingSubmissions.length, 1);
  assert.equal(expRes.body.exportBundle.account.password, undefined);

  // Full cascade delete
  await request(app).delete("/api/profile").set("Authorization", authA).expect(200);
  assert.equal(await User.countDocuments({ _id: userA._id }), 0);
  assert.equal(await CoachThread.countDocuments({ userId: userA._id }), 0);
  assert.equal(await CalendarEvent.countDocuments({ userId: userA._id }), 0);
  assert.equal(await CodingSubmission.countDocuments({ userId: userA._id }), 0);
  assert.equal(await ExtensionToken.countDocuments({ userId: userA._id }), 0);
});

test("Google OAuth state signing, ID token RS256/audience verification, and account linking work securely", async () => {
  const prevId = envRef.googleClientId;
  const prevSecret = envRef.googleClientSecret;
  envRef.googleClientId = "test-google-client-id.apps.googleusercontent.com";
  envRef.googleClientSecret = "test-google-client-secret";

  try {
    const provRes = await request(app).get("/api/auth/oauth/providers").expect(200);
    assert.equal(provRes.body.providers[0].configured, true);

    const startRes = await request(app).get("/api/auth/oauth/google").expect(200);
    const url = new URL(startRes.body.authUrl);
    assert.equal(url.searchParams.get("client_id"), envRef.googleClientId);
    assert.equal(url.searchParams.get("redirect_uri"), `${envRef.clientUrl.replace(/\/+$/, "")}/auth`);
    assert.equal(url.searchParams.get("state"), startRes.body.state);

    // Invalid state is rejected
    const badStateRes = await request(app)
      .post("/api/auth/oauth/google/callback")
      .send({ code: "fake-code", state: "tampered.state.token" })
      .expect(400);
    assert.equal(badStateRes.body.message.includes("OAuth sign-in session expired"), true);

    // RS256 ID token verification (audience, expiry, signature)
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-kid-1", use: "sig", alg: "RS256" };
    const signIdToken = ({ aud, ...claims }, expiresIn = "10m") =>
      jwt.sign(claims, privateKey, {
        algorithm: "RS256",
        keyid: "test-kid-1",
        audience: aud || envRef.googleClientId,
        issuer: "https://accounts.google.com",
        expiresIn
      });

    const validClaims = await authService.verifyGoogleIdToken(
      signIdToken({
        sub: "google-sub-101",
        email: "oauth-new@careerintelix.test",
        email_verified: true,
        name: "Ada OAuth"
      }),
      { jwks: [jwk] }
    );
    assert.equal(validClaims.email, "oauth-new@careerintelix.test");

    await assert.rejects(
      () =>
        authService.verifyGoogleIdToken(
          signIdToken({
            sub: "google-sub-101",
            email: "oauth-new@careerintelix.test",
            email_verified: true,
            aud: "wrong-audience.apps.googleusercontent.com"
          }),
          { jwks: [jwk] }
        ),
      (err) => err.code === "OAUTH_AUDIENCE_MISMATCH"
    );

    await assert.rejects(
      () =>
        authService.verifyGoogleIdToken(
          signIdToken(
            {
              sub: "google-sub-101",
              email: "oauth-new@careerintelix.test",
              email_verified: true
            },
            "-5s"
          ),
          { jwks: [jwk] }
        ),
      (err) => err.code === "OAUTH_TOKEN_EXPIRED"
    );

    // New user creation via Google OAuth + JWT protected route access
    const regResult = await authService.findOrLinkOAuthUser({
      provider: "google",
      subjectId: "google-sub-101",
      email: "oauth-new@careerintelix.test",
      name: "Ada OAuth"
    });
    assert.equal(regResult.isNewUser, true);
    assert.ok(regResult.token);
    await request(app).get("/api/profile").set("Authorization", `Bearer ${regResult.token}`).expect(200);

    // Existing account linking by email
    const passwordHash = await bcrypt.hash("LocalPass123!", 10);
    await User.create({
      name: "Existing User",
      email: "linked@careerintelix.test",
      password: passwordHash,
      isVerified: false
    });
    const linkResult = await authService.findOrLinkOAuthUser({
      provider: "google",
      subjectId: "google-sub-202",
      email: "linked@careerintelix.test",
      name: "Existing User"
    });
    assert.equal(linkResult.isNewUser, false);
    assert.equal(linkResult.user.isVerified, true);

    await assert.rejects(
      () =>
        authService.findOrLinkOAuthUser({
          provider: "google",
          subjectId: "google-sub-attacker",
          email: "linked@careerintelix.test",
          name: "Attacker"
        }),
      (err) => err.code === "OAUTH_ACCOUNT_CONFLICT"
    );

    await User.deleteMany({ email: { $in: ["oauth-new@careerintelix.test", "linked@careerintelix.test"] } });
  } finally {
    envRef.googleClientId = prevId;
    envRef.googleClientSecret = prevSecret;
  }
});
