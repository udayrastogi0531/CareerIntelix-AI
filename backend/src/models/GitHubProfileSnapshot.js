import mongoose from "mongoose";

const repositorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    htmlUrl: { type: String, default: "" },
    description: { type: String, default: "" },
    language: { type: String, default: "" },
    languages: { type: mongoose.Schema.Types.Mixed, default: {} },
    topics: [{ type: String, trim: true }],
    stars: { type: Number, default: 0 },
    forks: { type: Number, default: 0 },
    openIssues: { type: Number, default: 0 },
    fork: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    hasReadme: { type: Boolean, default: false },
    readmeSnippet: { type: String, default: "" },
    hasTestsOrCi: { type: Boolean, default: false },
    category: { type: String, default: "other" },
    relevanceToTargetRole: { type: Number, default: 0 },
    pushedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: null }
  },
  { _id: false }
);

const skillEvidenceSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true, trim: true },
    evidenceSource: { type: String, default: "github" },
    repository: { type: String, default: "" },
    evidenceType: {
      type: String,
      enum: ["language", "topic", "description", "readme", "stack"],
      default: "language"
    },
    observedAt: { type: Date, default: null },
    confidence: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium"
    },
    limitations: { type: String, default: "" }
  },
  { _id: false }
);

const githubProfileSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    profileUrl: {
      type: String,
      default: ""
    },
    profileData: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    repositories: {
      type: [repositorySchema],
      default: []
    },
    languageDistribution: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    skillEvidence: {
      type: [skillEvidenceSchema],
      default: []
    },
    intelligenceSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    aiInsights: {
      type: mongoose.Schema.Types.Mixed,
      default: { available: false }
    },
    provenance: {
      source: { type: String, default: "github-rest-api" },
      apiAuthenticated: { type: Boolean, default: false },
      repoLimitFetched: { type: Number, default: 30 },
      rateLimit: { type: mongoose.Schema.Types.Mixed, default: null },
      fetchedAt: { type: Date, default: Date.now }
    },
    status: {
      type: String,
      enum: ["fresh", "stale", "error"],
      default: "fresh"
    },
    lastRefreshedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

export const GitHubProfileSnapshot = mongoose.model("GitHubProfileSnapshot", githubProfileSnapshotSchema);
