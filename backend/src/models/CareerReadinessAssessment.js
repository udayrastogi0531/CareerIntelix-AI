import mongoose from "mongoose";

const readinessAssessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    targetRole: { type: String, default: "", trim: true },
    scoringConfigVersion: { type: String, default: "readiness-v1.0.0" },
    overallScore: { type: Number, min: 0, max: 100, default: null },
    insufficientEvidence: { type: Boolean, default: false },
    insufficientEvidenceReason: { type: String, default: "" },
    evidenceCoveragePercent: { type: Number, min: 0, max: 100, default: 0 },
    dimensions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    excludedDimensions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    weightsConfigured: { type: mongoose.Schema.Types.Mixed, default: {} },
    weightsApplied: { type: mongoose.Schema.Types.Mixed, default: {} },
    inputProvenance: { type: mongoose.Schema.Types.Mixed, default: {} },
    aiExplanation: { type: mongoose.Schema.Types.Mixed, default: { available: false } },
    disclaimer: {
      type: String,
      default: "Preparation indicator only — not a hiring probability or guarantee."
    }
  },
  { timestamps: true }
);

readinessAssessmentSchema.index({ userId: 1, createdAt: -1 });

export const CareerReadinessAssessment = mongoose.model("CareerReadinessAssessment", readinessAssessmentSchema);
