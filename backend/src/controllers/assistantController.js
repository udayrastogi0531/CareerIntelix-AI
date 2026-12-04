import { asyncHandler } from "../utils/asyncHandler.js";
import {
  approveAssistantStep,
  cancelAssistantRun,
  getAssistantRun,
  listAssistantRuns,
  planAssistantWorkflow
} from "../services/agentService.js";

export const listAssistantRunsController = asyncHandler(async (req, res) => {
  const runs = await listAssistantRuns(req.user.id);
  res.json({ success: true, runs });
});

export const getAssistantRunController = asyncHandler(async (req, res) => {
  const run = await getAssistantRun(req.user.id, req.params.runId);
  res.json({ success: true, run });
});

export const planAssistantWorkflowController = asyncHandler(async (req, res) => {
  const run = await planAssistantWorkflow(req.user.id, req.body || {});
  res.status(201).json({ success: true, run });
});

export const approveAssistantStepController = asyncHandler(async (req, res) => {
  const approve = req.body?.approve !== false;
  const run = await approveAssistantStep(req.user.id, req.params.runId, {
    approve,
    note: req.body?.note || ""
  });
  res.json({ success: true, run });
});

export const cancelAssistantRunController = asyncHandler(async (req, res) => {
  const run = await cancelAssistantRun(req.user.id, req.params.runId);
  res.json({ success: true, run });
});
