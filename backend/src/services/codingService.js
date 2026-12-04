import { env } from "../config/env.js";
import { CodingSubmission } from "../models/CodingSubmission.js";
import { generateCodingHintWithAI, reviewCodingSubmissionWithAI } from "./aiService.js";

const CURATED_PROBLEMS = [
  {
    id: "two-sum-hashmap",
    mode: "dsa",
    title: "Two Sum Indices",
    difficulty: "Easy",
    category: "Arrays & HashMaps",
    prompt: "Given an integer array nums and an integer target, return indices of the two numbers such that they add up to target.",
    constraints: ["2 <= nums.length <= 10^4", "Target O(n) time complexity without sorting mutation."],
    starterCode: {
      javascript: "function twoSum(nums, target) {\n  const seen = new Map();\n  // Complete O(n) lookup\n}\n",
      python: "def two_sum(nums, target):\n    seen = {}\n    pass\n"
    }
  },
  {
    id: "valid-parentheses-stack",
    mode: "dsa",
    title: "Valid Bracket Balance",
    difficulty: "Easy",
    category: "Stacks & Parsing",
    prompt: "Determine if an input string containing (), {}, and [] brackets opens and closes in valid nested order.",
    constraints: ["1 <= s.length <= 10^4", "Linear O(n) single pass."],
    starterCode: {
      javascript: "function isValid(s) {\n  const stack = [];\n  // Push opening, match closing\n}\n",
      python: "def is_valid(s):\n    stack = []\n    pass\n"
    }
  },
  {
    id: "sliding-window-rate-limiter",
    mode: "dsa",
    title: "Sliding Window Rate Limiter",
    difficulty: "Medium",
    category: "API Systems & Queues",
    prompt: "Design allowRequest(clientId, timestampMs) permitting at most K requests in any rolling W-millisecond window.",
    constraints: ["Bounded memory per client", "O(1) amortized cleanup of expired timestamps."],
    starterCode: {
      javascript: "class RateLimiter {\n  constructor(limit, windowMs) {\n    this.limit = limit;\n    this.windowMs = windowMs;\n    this.buckets = new Map();\n  }\n  allowRequest(clientId, nowMs) {\n    // Implement sliding window check\n  }\n}\n",
      python: "class RateLimiter:\n    def __init__(self, limit, window_ms):\n        self.limit = limit\n        self.window_ms = window_ms\n        self.buckets = {}\n"
    }
  },
  {
    id: "url-shortener-architecture",
    mode: "project_mentor",
    title: "URL Shortener & Analytics Design",
    difficulty: "Medium",
    category: "System Design",
    prompt: "Architect a resilient URL shortener supporting custom aliases, Base62 key generation, Redis read caching, and abusive redirect prevention.",
    constraints: ["Read-heavy 100:1 read/write ratio", "Prevent SSRF / open-redirect malware links."],
    starterCode: {
      javascript: "// Architecture Sketch & API Contract\n// Endpoints: POST /shorten, GET /:code\n// Storage: MongoDB + Redis cache-aside\n",
      python: "# Architecture Notes\n# Write path -> collision-free ID + URL validation\n# Read path -> cache lookup -> DB fallback\n"
    }
  },
  {
    id: "async-doc-parser-pipeline",
    mode: "project_mentor",
    title: "Async Document Parsing Worker Queue",
    difficulty: "Hard",
    category: "Backend Architecture",
    prompt: "Design a non-blocking PDF/DOCX ingestion pipeline with file-signature validation, worker-thread timeouts, idempotent retries, and dead-letter tracking.",
    constraints: ["Strict memory cap per worker", "Never trust client MIME headers alone."],
    starterCode: {
      javascript: "// Worker Pipeline Design\n// 1. Verify magic bytes\n// 2. Enqueue bounded job\n// 3. Track status + retry budget\n",
      python: "# Worker Pipeline Sketch\n"
    }
  }
];

export const listCodingProblems = (mode = "") => {
  const problems = mode ? CURATED_PROBLEMS.filter((p) => p.mode === mode) : CURATED_PROBLEMS;
  return {
    problems,
    sandboxConfigured: Boolean(env.codeSandboxUrl)
  };
};

export const listCodingSubmissions = async (userId) =>
  CodingSubmission.find({ userId }).sort({ createdAt: -1 }).limit(25);

export const requestCodingHint = async (userId, { problemId, language = "javascript", code = "", hintLevel = 1 }) => {
  const problem = CURATED_PROBLEMS.find((p) => p.id === problemId);
  if (!problem) {
    throw Object.assign(new Error("Coding problem not found"), { statusCode: 404 });
  }
  const level = Math.max(1, Math.min(3, Number(hintLevel) || 1));
  const hint = await generateCodingHintWithAI({ problem, language, code, hintLevel: level });
  return { problemId, hintLevel: level, ...hint };
};

export const submitCodingForReview = async (userId, { problemId, language = "javascript", code = "", notes = "" }) => {
  const problem = CURATED_PROBLEMS.find((p) => p.id === problemId);
  if (!problem) {
    throw Object.assign(new Error("Coding problem not found"), { statusCode: 404 });
  }
  if (!String(code || "").trim()) {
    throw Object.assign(new Error("code or architecture notes are required"), { statusCode: 400 });
  }

  let aiReview;
  let status = "draft";

  try {
    aiReview = await reviewCodingSubmissionWithAI({
      problem,
      mode: problem.mode,
      language,
      code,
      notes
    });
    status = "reviewed";
  } catch (error) {
    aiReview = {
      available: false,
      code: error?.code || "AI_PROVIDER_FAILED",
      message: error?.message || "AI code review unavailable."
    };
  }

  const submission = await CodingSubmission.create({
    userId,
    problemId: problem.id,
    problemTitle: problem.title,
    mode: problem.mode,
    language: String(language || "javascript").slice(0, 32),
    code: String(code).slice(0, 25000),
    notes: String(notes || "").slice(0, 4000),
    status,
    aiReview
  });

  return submission;
};

export const executeCodingInSandbox = async (userId, { problemId, language = "javascript", code = "" }) => {
  const problem = CURATED_PROBLEMS.find((p) => p.id === problemId);
  if (!problem) {
    throw Object.assign(new Error("Coding problem not found"), { statusCode: 404 });
  }
  if (!String(code || "").trim()) {
    throw Object.assign(new Error("code is required"), { statusCode: 400 });
  }

  // Strictly block arbitrary host execution when an isolated sandbox URL is absent.
  if (!env.codeSandboxUrl) {
    throw Object.assign(
      new Error(
        "Isolated code execution sandbox is not configured on this deployment. Request an AI Complexity Review or Hint instead; arbitrary code is never executed directly in the API server."
      ),
      { statusCode: 501, code: "CODE_EXECUTION_SANDBOX_UNCONFIGURED" }
    );
  }

  throw Object.assign(
    new Error(`External sandbox runner (${language}) adapter requires sandbox provisioning.`),
    { statusCode: 501, code: "CODE_EXECUTION_SANDBOX_UNCONFIGURED" }
  );
};
