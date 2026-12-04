import mongoose from "mongoose";

const agentStepSchema = new mongoose.Schema(
  {
    stepIndex: { type: Number, required: true },
    tool: { type: String, required: true, trim: true },
    mode: { type: String, enum: ["read", "write"], required: true },
    title: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "completed", "awaiting_approval", "rejected", "failed"],
      default: "pending"
    },
    inputSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    outputSummary: { type: mongoose.Schema.Types.Mixed, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null }
  },
  { _id: false }
);

const auditEntrySchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    actor: { type: String, enum: ["system", "user", "agent"], default: "agent" },
    action: { type: String, required: true, trim: true },
    detail: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const agentWorkflowRunSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    goal: { type: String, required: true, trim: true, maxlength: 500 },
    actionType: {
      type: String,
      enum: ["tailor_resume_for_job", "create_gap_roadmap", "prepare_application_pack", "audit_workspace"],
      default: "audit_workspace"
    },
    status: {
      type: String,
      enum: ["planned", "awaiting_approval", "completed", "cancelled", "failed"],
      default: "planned"
    },
    steps: { type: [agentStepSchema], default: [] },
    pendingApproval: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    checkpoints: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    auditLog: {
      type: [auditEntrySchema],
      default: []
    },
    contextRefs: {
      resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", default: null },
      jobDescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "JobDescription", default: null }
    },
    errorMessage: { type: String, default: "" }
  },
  { timestamps: true }
);

agentWorkflowRunSchema.index({ userId: 1, createdAt: -1 });

export const AgentWorkflowRun = mongoose.model("AgentWorkflowRun", agentWorkflowRunSchema);
