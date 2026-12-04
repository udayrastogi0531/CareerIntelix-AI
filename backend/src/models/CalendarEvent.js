import mongoose from "mongoose";

const calendarEventSchema = new mongoose.Schema(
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
      maxlength: 160
    },
    category: {
      type: String,
      enum: ["deadline", "interview", "milestone", "followup", "custom"],
      default: "custom"
    },
    startAt: {
      type: Date,
      required: true
    },
    endAt: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: "",
      maxlength: 1000
    },
    completed: {
      type: Boolean,
      default: false
    },
    sourceRef: {
      type: String,
      enum: ["manual", "job_application", "roadmap"],
      default: "manual"
    }
  },
  { timestamps: true }
);

calendarEventSchema.index({ userId: 1, startAt: 1 });

export const CalendarEvent = mongoose.model("CalendarEvent", calendarEventSchema);
