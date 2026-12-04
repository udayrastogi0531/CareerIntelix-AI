import mongoose from "mongoose";

const linkedinProfileSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    profileUrl: {
      type: String,
      default: "",
      trim: true
    },
    consentAccepted: {
      type: Boolean,
      required: true,
      default: false
    },
    sourceType: {
      type: String,
      enum: ["pdf", "text", "structured"],
      default: "structured"
    },
    headline: { type: String, default: "", trim: true },
    about: { type: String, default: "", trim: true },
    experience: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    education: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    skills: [{ type: String, trim: true }],
    certifications: [{ type: String, trim: true }],
    projects: [{ type: String, trim: true }],
    achievements: [{ type: String, trim: true }],
    rawExcerpt: { type: String, default: "" },
    extractedEvidence: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    assessment: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    aiRecommendations: {
      type: mongoose.Schema.Types.Mixed,
      default: { available: false }
    },
    provenance: {
      sourceType: { type: String, default: "structured" },
      filename: { type: String, default: "" },
      ocrUsed: { type: Boolean, default: false },
      analyzedAt: { type: Date, default: Date.now }
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

export const LinkedInProfileSnapshot = mongoose.model("LinkedInProfileSnapshot", linkedinProfileSnapshotSchema);
