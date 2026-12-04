import mongoose from "mongoose";

const aiUsageLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, trim: true },
    model: { type: String, default: "", trim: true },
    status: { type: String, enum: ["ok", "error"], default: "ok" },
    latencyMs: { type: Number, default: 0 }
  },
  { timestamps: true }
);

aiUsageLogSchema.index({ userId: 1, createdAt: -1 });

export const AiUsageLog = mongoose.model("AiUsageLog", aiUsageLogSchema);
