import { asyncHandler } from "../utils/asyncHandler.js";
import {
  SCENARIO_PROMPTS,
  deleteCommunicationSession,
  listCommunicationSessions,
  practiceCommunication
} from "../services/communicationService.js";

export const communicationPromptsController = asyncHandler(async (_req, res) => {
  res.json({ success: true, prompts: SCENARIO_PROMPTS });
});

export const listCommunicationController = asyncHandler(async (req, res) => {
  const sessions = await listCommunicationSessions(req.user.id);
  res.json({ success: true, sessions });
});

export const practiceCommunicationController = asyncHandler(async (req, res) => {
  const session = await practiceCommunication(req.user.id, req.body || {});
  res.status(201).json({ success: true, session });
});

export const deleteCommunicationController = asyncHandler(async (req, res) => {
  await deleteCommunicationSession(req.user.id, req.params.sessionId);
  res.json({ success: true, message: "Communication session deleted" });
});
