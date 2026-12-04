import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true, trim: true },
    priority: { type: String, enum: ["critical", "high", "medium", "low"], default: "medium" },
    currentEvidence: { type: String, default: "Not yet evidenced" },
    objective: { type: String, default: "" },
    recommendedResource: { type: String, default: "" },
    resourceTitle: { type: String, default: "" },
    practicalExercise: { type: String, default: "" },
    miniProject: { type: String, default: "" },
    checklist: [{ type: String, trim: true }],
    estimatedHours: { type: Number, default: 12 },
    timeline: { type: String, default: "2-4 weeks" },
    completionCriteria: { type: String, default: "" },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "completed"],
      default: "not_started"
    },
    userConfirmed: { type: Boolean, default: false },
    evidenceNote: { type: String, default: "", trim: true },
    completedAt: { type: Date, default: null },
    linkedSource: { type: String, default: "jd_gap", trim: true },
    quizResults: [
      {
        scorePercent: { type: Number, min: 0, max: 100 },
        totalQuestions: { type: Number, default: 3 },
        passed: { type: Boolean, default: false },
        completedAt: { type: Date, default: Date.now }
      }
    ]
  },
  { _id: true }
);

const learningRoadmapSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    targetRole: { type: String, default: "", trim: true },
    jobDescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "JobDescription", default: null },
    version: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
    availableHoursPerWeek: { type: Number, default: 8 },
    experienceLevel: { type: String, default: "junior" },
    milestones: { type: [milestoneSchema], default: [] },
    completionPercent: { type: Number, min: 0, max: 100, default: 0 },
    sourceSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    aiEnrichment: { type: mongoose.Schema.Types.Mixed, default: { available: false } }
  },
  { timestamps: true }
);

learningRoadmapSchema.index({ userId: 1, isActive: 1, createdAt: -1 });

export const LearningRoadmap = mongoose.model("LearningRoadmap", learningRoadmapSchema);
