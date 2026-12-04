import mongoose from "mongoose";

const codingSubmissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    problemId: { type: String, required: true, trim: true },
    problemTitle: { type: String, default: "", trim: true },
    mode: {
      type: String,
      enum: ["dsa", "project_mentor"],
      default: "dsa"
    },
    language: { type: String, default: "javascript", trim: true },
    code: { type: String, required: true, maxlength: 25000 },
    notes: { type: String, default: "", maxlength: 4000 },
    status: {
      type: String,
      enum: ["draft", "reviewed", "sandbox_unavailable"],
      default: "draft"
    },
    aiReview: {
      type: mongoose.Schema.Types.Mixed,
      default: { available: false }
    },
    hints: [{ type: String }]
  },
  { timestamps: true }
);

codingSubmissionSchema.index({ userId: 1, createdAt: -1 });

export const CodingSubmission = mongoose.model("CodingSubmission", codingSubmissionSchema);
