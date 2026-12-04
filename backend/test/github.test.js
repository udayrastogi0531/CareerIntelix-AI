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
process.env.JWT_SECRET = "github-test-secret-0123456789abcdef";
process.env.GEMINI_API_KEY = "invalid-test-key";
process.env.RESEND_API_KEY = "";

let mongod;
let app;
let models;
let authHeader;
let githubService;

before(async () => {
  mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_github_test" } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_URI_STANDARD = "";

  const [appMod, envMod, dbMod, userMod, ghMod] = await Promise.all([
    import("../src/app.js"),
    import("../src/config/env.js"),
    import("../src/config/db.js"),
    import("../src/models/User.js"),
    import("../src/services/githubService.js")
  ]);

  app = appMod.app;
  githubService = ghMod;
  models = { User: userMod.User };

  await dbMod.connectDB();

  const password = await bcrypt.hash("GitHubPass123!", 8);
  const user = await models.User.create({
    name: "Octo Dev",
    email: "octo@example.com",
    password,
    isVerified: true,
    personalization: { targetRoles: ["Backend Engineer"] }
  });
  authHeader = `Bearer ${jwt.sign({ userId: user._id }, envMod.env.jwtSecret, { expiresIn: "1h" })}`;
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});

test("parseGitHubUsername normalizes handles and GitHub URLs while rejecting bad inputs", () => {
  assert.equal(githubService.parseGitHubUsername("@OctoCat"), "octocat");
  assert.equal(githubService.parseGitHubUsername("https://github.com/octocat"), "octocat");
  assert.equal(githubService.parseGitHubUsername("github.com/octocat/repo"), "octocat");
  assert.throws(() => githubService.parseGitHubUsername("https://evil.com/octocat"), /github\.com/i);
  assert.throws(() => githubService.parseGitHubUsername("bad--handle"), /INVALID_GITHUB_USERNAME|alphanumeric/i);
});

test("analyzeGitHubProfile extracts deterministic repository intelligence and persists snapshot via mocked HTTP client", async () => {
  const user = await models.User.findOne({ email: "octo@example.com" });

  const mockHttp = {
    get: async (url) => {
      if (url.endsWith("/users/octodev")) {
        return {
          data: {
            login: "octodev",
            name: "Octo Dev",
            bio: "Backend TypeScript & Node.js builder",
            public_repos: 2,
            followers: 42
          }
        };
      }
      if (url.endsWith("/users/octodev/repos")) {
        return {
          data: [
            {
              name: "api-service",
              full_name: "octodev/api-service",
              html_url: "https://github.com/octodev/api-service",
              description: "Production Node.js REST API with PostgreSQL and Docker",
              language: "TypeScript",
              topics: ["nodejs", "postgresql", "docker"],
              stargazers_count: 5,
              forks_count: 1,
              fork: false,
              archived: false,
              pushed_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            {
              name: "forked-lib",
              full_name: "octodev/forked-lib",
              html_url: "https://github.com/octodev/forked-lib",
              description: "Forked repo",
              language: "JavaScript",
              fork: true,
              archived: false
            }
          ]
        };
      }
      if (url.includes("/readme")) {
        return {
          data: {
            encoding: "base64",
            content: Buffer.from("# API Service\nBuilt with Express, Redis, and CI/CD via GitHub Actions.").toString("base64")
          }
        };
      }
      if (url.includes("/languages")) {
        return { data: { TypeScript: 25000, JavaScript: 5000 } };
      }
      if (url.includes("/contents")) {
        return { data: [{ name: ".github" }, { name: "Dockerfile" }, { name: "tests" }] };
      }
      throw Object.assign(new Error("Not Found"), { response: { status: 404 } });
    }
  };

  const snapshot = await githubService.analyzeGitHubProfile(user._id, {
    usernameOrUrl: "https://github.com/octodev",
    useAI: true,
    httpClient: mockHttp
  });

  assert.equal(snapshot.username, "octodev");
  assert.equal(snapshot.repositories.length, 2);
  assert.equal(snapshot.intelligenceSummary.analyzedReposCount, 2);
  assert.equal(snapshot.intelligenceSummary.readmeCoveragePercent, 100);
  assert.equal(snapshot.intelligenceSummary.ciOrTestingCoveragePercent, 100);

  const skillNames = snapshot.skillEvidence.map((s) => s.skill);
  assert.ok(skillNames.includes("TypeScript"));
  assert.ok(skillNames.includes("PostgreSQL"));
  assert.ok(skillNames.includes("Docker"));

  // AI key is invalid-test-key -> fails honestly without crashing or faking insights
  assert.equal(snapshot.aiInsights.available, false);
  assert.equal(snapshot.aiInsights.code, "AI_AUTH_FAILED");

  // Read & Delete through HTTP API
  const getRes = await request(app).get("/api/github/profile").set("Authorization", authHeader);
  assert.equal(getRes.status, 200);
  assert.equal(getRes.body.snapshot.username, "octodev");

  const delRes = await request(app).delete("/api/github/profile").set("Authorization", authHeader);
  assert.equal(delRes.status, 200);

  const getAfter = await request(app).get("/api/github/profile").set("Authorization", authHeader);
  assert.equal(getAfter.status, 200);
  assert.equal(getAfter.body.snapshot, null);
});

test("GitHub endpoints reject invalid usernames with 400 and handle 429 rate limits cleanly", async () => {
  const badRes = await request(app)
    .post("/api/github/analyze")
    .set("Authorization", authHeader)
    .send({ usernameOrUrl: "https://notgithub.example/user" });
  assert.equal(badRes.status, 400);

  await assert.rejects(
    githubService.fetchGitHubPublicPayload("someone", {
      httpClient: {
        get: async () => {
          throw Object.assign(new Error("Rate limit"), {
            response: { status: 403, headers: { "x-ratelimit-remaining": "0" } }
          });
        }
      }
    }),
    (err) => err.code === "GITHUB_RATE_LIMITED" && err.statusCode === 429
  );
});
