import mongoose from "mongoose";

const coachThreadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Career Thread",
      maxlength: 120
    },
    archived: {
      type: Boolean,
      default: false
    },
    pinned: {
      type: Boolean,
      default: false
    },
    messageCount: {
      type: Number,
      default: 0
    },
    lastMessagePreview: {
      type: String,
      default: "",
      maxlength: 240
    },
    lastMessageAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

coachThreadSchema.index({ userId: 1, archived: 1, pinned: -1, lastMessageAt: -1 });

export const CoachThread = mongoose.model("CoachThread", coachThreadSchema);
