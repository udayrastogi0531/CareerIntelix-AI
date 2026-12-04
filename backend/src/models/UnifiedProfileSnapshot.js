import mongoose from "mongoose";

const unifiedProfileSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    confirmedSkills: [{ type: String, trim: true }],
    suppressedSkills: [{ type: String, trim: true }],
    memoryNotes: [
      {
        label: { type: String, trim: true },
        value: { type: String, trim: true },
        updatedAt: { type: Date, default: Date.now }
      }
    ],
    lastComputedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const UnifiedProfileSnapshot = mongoose.model("UnifiedProfileSnapshot", unifiedProfileSnapshotSchema);
