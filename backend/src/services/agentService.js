import { AgentWorkflowRun } from "../models/AgentWorkflowRun.js";
import { CareerReadinessAssessment } from "../models/CareerReadinessAssessment.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { Resume } from "../models/Resume.js";
import { computeAtsScore } from "./atsEngine.js";
import { createJobApplication } from "./jobService.js";
import { forkResumeForJob } from "./resumeService.js";

const VALID_ACTIONS = new Set([
  "tailor_resume_for_job",
  "create_gap_roadmap",
  "prepare_application_pack",
  "audit_workspace"
]);

const inferActionType = (goal = "", explicitAction = "") => {
  if (explicitAction && VALID_ACTIONS.has(explicitAction)) {
    return explicitAction;
  }
  const lower = String(goal || "").toLowerCase();
  if (/roadmap|learn|milestone|study/.test(lower)) return "create_gap_roadmap";
  if (/apply|application|job draft|tracker/.test(lower)) return "prepare_application_pack";
  if (/tailor|fork|resume/.test(lower)) return "tailor_resume_for_job";
  return "audit_workspace";
};

const buildStepPlan = (actionType) => {
  switch (actionType) {
    case "tailor_resume_for_job":
      return [
        { tool: "read_resumes", mode: "read", title: "Inspect latest saved resume and skills" },
        { tool: "run_deterministic_ats", mode: "read", title: "Run deterministic ATS alignment against target JD" },
        { tool: "propose_resume_tailor", mode: "write", title: "Fork tailored resume copy (requires human approval)" }
      ];
    case "create_gap_roadmap":
      return [
        { tool: "inspect_readiness", mode: "read", title: "Load latest readiness assessment and gap evidence" },
        { tool: "run_deterministic_ats", mode: "read", title: "Identify missing skills against active JD" },
        { tool: "create_roadmap_draft", mode: "write", title: "Create draft learning roadmap milestones (requires human approval)" }
      ];
    case "prepare_application_pack":
      return [
        { tool: "read_resumes", mode: "read", title: "Verify source resume availability" },
        { tool: "run_deterministic_ats", mode: "read", title: "Evaluate deterministic role and keyword fit" },
        { tool: "create_job_draft", mode: "write", title: "Save application draft to Job Pipeline (requires human approval)" }
      ];
    default:
      return [
        { tool: "read_resumes", mode: "read", title: "Audit workspace resumes" },
        { tool: "inspect_readiness", mode: "read", title: "Inspect readiness & evidence completeness" },
        { tool: "run_deterministic_ats", mode: "read", title: "Compute deterministic ATS baseline" }
      ];
  }
};

const loadWorkspaceRefs = async (userId, { resumeId, jobDescriptionId } = {}) => {
  const [resume, job] = await Promise.all([
    resumeId
      ? Resume.findOne({ _id: resumeId, userId })
      : Resume.findOne({ userId }).sort({ updatedAt: -1 }),
    jobDescriptionId
      ? JobDescription.findOne({ _id: jobDescriptionId, userId })
      : JobDescription.findOne({ userId }).sort({ createdAt: -1 })
  ]);
  const readiness = await CareerReadinessAssessment.findOne({ userId }).sort({ createdAt: -1 });
  return { resume, job, readiness };
};

const executeReadTool = async ({ tool, userId, workspace, targetRole, company }) => {
  if (tool === "read_resumes") {
    const count = await Resume.countDocuments({ userId });
    return {
      resumeCount: count,
      selectedResumeId: workspace.resume?._id ? String(workspace.resume._id) : null,
      selectedTitle: workspace.resume?.title || "No resume uploaded yet",
      skillsCount: Array.isArray(workspace.resume?.skills) ? workspace.resume.skills.length : 0
    };
  }

  if (tool === "inspect_readiness") {
    if (!workspace.readiness) {
      return {
        hasAssessment: false,
        message: "No Career Readiness Assessment saved yet."
      };
    }
    const weakDimensions = (workspace.readiness.dimensions || [])
      .filter((d) => d.score < 70)
      .map((d) => ({ label: d.label, score: d.score }));
    return {
      hasAssessment: true,
      targetRole: workspace.readiness.targetRole,
      overallScore: workspace.readiness.overallScore,
      weakDimensions
    };
  }

  if (tool === "run_deterministic_ats") {
    if (!workspace.resume) {
      return {
        evaluated: false,
        reason: "No resume available to evaluate."
      };
    }
    const jdText =
      workspace.job?.rawText ||
      [targetRole || workspace.job?.title, ...(workspace.job?.parsed?.requiredSkills || [])]
        .filter(Boolean)
        .join(" ");
    const rawParsed = workspace.job?.parsed;
    const normalizedParsed =
      rawParsed && Array.isArray(rawParsed.requiredSkills) && Array.isArray(rawParsed.keywords)
        ? {
            preferredSkills: [],
            requiredQualifications: [],
            responsibilities: [],
            ...rawParsed
          }
        : null;
    const ats = computeAtsScore({
      resume: workspace.resume.toObject ? workspace.resume.toObject() : workspace.resume,
      jobDescription: jdText,
      parsedJob: normalizedParsed
    });
    return {
      evaluated: true,
      atsScore: ats.score,
      matchedSkills: (ats.matchedSkills || []).slice(0, 12),
      missingSkills: (ats.missingSkills || []).slice(0, 10),
      targetJobTitle: workspace.job?.title || targetRole || "",
      targetCompany: workspace.job?.company || company || ""
    };
  }

  return {};
};

const buildApprovalPreview = ({ tool, workspace, readResults, targetRole, company }) => {
  const ats = readResults.run_deterministic_ats || {};
  const roleLabel = targetRole || workspace.job?.title || workspace.readiness?.targetRole || "Target Engineering Role";
  const companyLabel = company || workspace.job?.company || "Target Company";

  if (tool === "propose_resume_tailor") {
    if (!workspace.resume) {
      return {
        canExecute: false,
        description: "Cannot fork a tailored resume copy until at least one base resume exists.",
        previewPayload: null
      };
    }
    return {
      canExecute: true,
      description: `Creates a NEW forked resume copy from "${workspace.resume.title || "Resume"}" for ${roleLabel} @ ${companyLabel}. Original resume remains untouched.`,
      previewPayload: {
        sourceResumeId: String(workspace.resume._id),
        sourceTitle: workspace.resume.title || "Resume",
        targetRole: roleLabel,
        company: companyLabel,
        atsBaselineScore: ats.atsScore ?? null,
        gapKeywordsHighlighted: (ats.missingSkills || []).slice(0, 8)
      }
    };
  }

  if (tool === "create_roadmap_draft") {
    const gapSkills = (ats.missingSkills || []).slice(0, 6);
    const readinessWeak = (readResults.inspect_readiness?.weakDimensions || []).map((d) => d.label);
    const skills = gapSkills.length ? gapSkills : readinessWeak.length ? readinessWeak : ["System Design", "Testing & Reliability"];
    return {
      canExecute: true,
      description: `Creates an inactive draft learning roadmap for "${roleLabel}" with ${skills.length} gap-driven milestone(s). Active roadmap is preserved until you activate it.`,
      previewPayload: {
        targetRole: roleLabel,
        isActive: false,
        milestones: skills.map((skill) => ({
          skill,
          priority: "high",
          estimatedHours: 12
        }))
      }
    };
  }

  if (tool === "create_job_draft") {
    return {
      canExecute: true,
      description: `Saves a new "${companyLabel}" — "${roleLabel}" draft entry (status: saved) to your Application Pipeline.`,
      previewPayload: {
        company: companyLabel,
        role: roleLabel,
        status: "saved",
        jobDescriptionId: workspace.job?._id ? String(workspace.job._id) : null,
        atsBaselineScore: ats.atsScore ?? null
      }
    };
  }

  return { canExecute: false, description: "Unknown write tool", previewPayload: null };
};

const executeApprovedWriteTool = async ({ tool, userId, previewPayload }) => {
  if (!previewPayload) {
    throw Object.assign(new Error("Action cannot execute because required workspace prerequisites are missing."), {
      statusCode: 400
    });
  }

  if (tool === "propose_resume_tailor") {
    const forked = await forkResumeForJob(userId, previewPayload.sourceResumeId, {
      targetRole: previewPayload.targetRole,
      company: previewPayload.company
    });
    return {
      entityType: "resume",
      entityId: String(forked._id),
      title: forked.title,
      link: `/builder?resumeId=${forked._id}`
    };
  }

  if (tool === "create_roadmap_draft") {
    const milestones = (previewPayload.milestones || []).map((item) => ({
      skill: item.skill,
      priority: item.priority || "high",
      objective: `Close verified gap in ${item.skill} for ${previewPayload.targetRole}`,
      estimatedHours: Number(item.estimatedHours) || 12,
      status: "not_started"
    }));
    const latestVersion = await LearningRoadmap.findOne({ userId }).sort({ version: -1 }).select("version");
    const roadmap = await LearningRoadmap.create({
      userId,
      targetRole: previewPayload.targetRole,
      isActive: false,
      version: (latestVersion?.version || 0) + 1,
      milestones,
      sourceSummary: { createdBy: "controlled_agent_assistant" }
    });
    return {
      entityType: "roadmap",
      entityId: String(roadmap._id),
      targetRole: roadmap.targetRole,
      milestoneCount: roadmap.milestones.length,
      link: "/roadmap"
    };
  }

  if (tool === "create_job_draft") {
    const created = await createJobApplication(userId, {
      company: previewPayload.company,
      role: previewPayload.role,
      status: "saved",
      jobDescriptionId: previewPayload.jobDescriptionId || null,
      notes:
        previewPayload.atsBaselineScore !== null
          ? `Drafted via CareerIntelix Controlled Assistant (baseline ATS ${previewPayload.atsBaselineScore}%).`
          : "Drafted via CareerIntelix Controlled Assistant."
    });
    const createdApp = created?.application || created;
    return {
      entityType: "job_application",
      entityId: String(createdApp._id),
      company: createdApp.company,
      role: createdApp.role,
      link: `/workspace/${createdApp._id}`
    };
  }

  throw Object.assign(new Error("Unsupported write tool"), { statusCode: 400 });
};

export const planAssistantWorkflow = async (userId, payload = {}) => {
  const goal = String(payload.goal || "").trim().slice(0, 500);
  if (!goal) {
    throw Object.assign(new Error("goal is required"), { statusCode: 400 });
  }

  const actionType = inferActionType(goal, payload.actionType);
  const templateSteps = buildStepPlan(actionType);
  const workspace = await loadWorkspaceRefs(userId, {
    resumeId: payload.resumeId,
    jobDescriptionId: payload.jobDescriptionId
  });

  const steps = [];
  const readResults = {};
  const checkpoints = [];
  const auditLog = [
    {
      actor: "user",
      action: "workflow_planned",
      detail: `Planned "${actionType}" workflow for goal: ${goal}`
    }
  ];

  let pendingApproval = null;
  let finalStatus = "completed";

  for (let i = 0; i < templateSteps.length; i += 1) {
    const stepDef = templateSteps[i];
    if (stepDef.mode === "read") {
      const startedAt = new Date();
      const output = await executeReadTool({
        tool: stepDef.tool,
        userId,
        workspace,
        targetRole: payload.targetRole,
        company: payload.company
      });
      readResults[stepDef.tool] = output;
      steps.push({
        stepIndex: i,
        tool: stepDef.tool,
        mode: "read",
        title: stepDef.title,
        status: "completed",
        inputSummary: { resumeId: workspace.resume?._id ? String(workspace.resume._id) : null },
        outputSummary: output,
        startedAt,
        completedAt: new Date()
      });
      checkpoints.push({ label: stepDef.tool, data: output });
      auditLog.push({
        actor: "agent",
        action: `executed_read:${stepDef.tool}`,
        detail: `Completed read step ${i + 1}`
      });
    } else {
      const preview = buildApprovalPreview({
        tool: stepDef.tool,
        workspace,
        readResults,
        targetRole: payload.targetRole,
        company: payload.company
      });
      if (!preview.canExecute) {
        steps.push({
          stepIndex: i,
          tool: stepDef.tool,
          mode: "write",
          title: stepDef.title,
          status: "failed",
          outputSummary: { error: preview.description }
        });
        finalStatus = "failed";
        auditLog.push({
          actor: "system",
          action: "prerequisite_missing",
          detail: preview.description
        });
        break;
      }

      steps.push({
        stepIndex: i,
        tool: stepDef.tool,
        mode: "write",
        title: stepDef.title,
        status: "awaiting_approval",
        inputSummary: preview.previewPayload
      });
      pendingApproval = {
        stepIndex: i,
        tool: stepDef.tool,
        description: preview.description,
        previewPayload: preview.previewPayload
      };
      finalStatus = "awaiting_approval";
      auditLog.push({
        actor: "system",
        action: `approval_gate:${stepDef.tool}`,
        detail: "Paused execution pending explicit human approval"
      });
      break;
    }
  }

  const run = await AgentWorkflowRun.create({
    userId,
    goal,
    actionType,
    status: finalStatus,
    steps,
    pendingApproval,
    checkpoints,
    auditLog,
    contextRefs: {
      resumeId: workspace.resume?._id || null,
      jobDescriptionId: workspace.job?._id || null
    },
    errorMessage: finalStatus === "failed" ? "Missing prerequisite workspace artifact." : ""
  });

  return run;
};

export const approveAssistantStep = async (userId, runId, { approve = true, note = "" } = {}) => {
  const run = await AgentWorkflowRun.findOne({ _id: runId, userId });
  if (!run) {
    throw Object.assign(new Error("Assistant workflow run not found"), { statusCode: 404 });
  }
  if (run.status !== "awaiting_approval" || !run.pendingApproval) {
    throw Object.assign(new Error("Workflow run is not awaiting approval"), { statusCode: 400 });
  }

  const { stepIndex, tool, previewPayload } = run.pendingApproval;
  const targetStep = run.steps.find((s) => s.stepIndex === stepIndex);

  if (!approve) {
    if (targetStep) {
      targetStep.status = "rejected";
      targetStep.completedAt = new Date();
    }
    run.status = "cancelled";
    run.pendingApproval = null;
    run.auditLog.push({
      actor: "user",
      action: `rejected:${tool}`,
      detail: String(note || "Rejected by user").slice(0, 240)
    });
    await run.save();
    return run;
  }

  const startedAt = new Date();
  const writeOutput = await executeApprovedWriteTool({
    tool,
    userId,
    previewPayload
  });

  if (targetStep) {
    targetStep.status = "completed";
    targetStep.outputSummary = writeOutput;
    targetStep.startedAt = startedAt;
    targetStep.completedAt = new Date();
  }
  run.checkpoints.push({ label: tool, data: writeOutput });
  run.pendingApproval = null;
  run.status = "completed";
  run.auditLog.push({
    actor: "user",
    action: `approved_and_executed:${tool}`,
    detail: `Created ${writeOutput.entityType} (${writeOutput.entityId})`
  });

  await run.save();
  return run;
};

export const cancelAssistantRun = async (userId, runId) => {
  const run = await AgentWorkflowRun.findOne({ _id: runId, userId });
  if (!run) {
    throw Object.assign(new Error("Assistant workflow run not found"), { statusCode: 404 });
  }
  if (run.status === "completed") {
    throw Object.assign(new Error("Completed workflow run cannot be cancelled"), { statusCode: 400 });
  }

  run.status = "cancelled";
  run.pendingApproval = null;
  run.auditLog.push({
    actor: "user",
    action: "workflow_cancelled",
    detail: "Cancelled by user"
  });
  await run.save();
  return run;
};

export const listAssistantRuns = async (userId) =>
  AgentWorkflowRun.find({ userId }).sort({ createdAt: -1 }).limit(30);

export const getAssistantRun = async (userId, runId) => {
  const run = await AgentWorkflowRun.findOne({ _id: runId, userId });
  if (!run) {
    throw Object.assign(new Error("Assistant workflow run not found"), { statusCode: 404 });
  }
  return run;
};
