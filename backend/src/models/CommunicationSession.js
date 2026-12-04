import mongoose from "mongoose";

const communicationSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    scenario: {
      type: String,
      enum: ["self_intro", "hr_practice", "star_story", "technical_explanation", "custom"],
      default: "self_intro"
    },
    languageMode: {
      type: String,
      enum: ["English", "Hindi", "Hinglish"],
      default: "English"
    },
    prompt: { type: String, trim: true, default: "" },
    transcript: { type: String, required: true, trim: true },
    durationSec: { type: Number, default: 0 },
    metrics: {
      wordCount: { type: Number, default: 0 },
      wpm: { type: Number, default: 0 },
      fillerCount: { type: Number, default: 0 },
      fillerBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} }
    },
    evaluation: {
      clarityScore: { type: Number, min: 0, max: 10 },
      structureScore: { type: Number, min: 0, max: 10 },
      grammarNotes: [{ type: String }],
      vocabularySuggestions: [{ type: String }],
      strengths: [{ type: String }],
      improvedRewrite: { type: String, default: "" },
      coachingSummary: { type: String, default: "" }
    }
  },
  { timestamps: true }
);

communicationSessionSchema.index({ userId: 1, createdAt: -1 });

export const CommunicationSession = mongoose.model("CommunicationSession", communicationSessionSchema);
