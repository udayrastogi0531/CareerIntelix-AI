import { asyncHandler } from "../utils/asyncHandler.js";
import {
  evaluateVoiceInterview,
  evaluateInterview,
  generateInterview,
  getInterviewSession,
  improveInterview,
  listInterviewSessions,
  submitInterviewTurn,
  updateInterviewState
} from "../services/interviewService.js";
import { getVoiceProviderCapabilities, issueGeminiLiveEphemeralToken } from "../services/voiceAdapterService.js";

export const generateInterviewController = asyncHandler(async (req, res) => {
  const { resumeId, company, role, interviewMode, difficulty, durationMinutes, language, jobDescriptionId } =
    req.body || {};
  if (!resumeId) {
    res.status(400);
    throw new Error("resumeId is required");
  }

  const boundedCompany = String(company || "").trim().slice(0, 140);
  const boundedRole = String(role || "").trim().slice(0, 140);
  const boundedMode = String(interviewMode || "behavioral").trim().slice(0, 60);

  const session = await generateInterview(req.user.id, resumeId, {
    company: boundedCompany,
    role: boundedRole,
    interviewMode: boundedMode,
    difficulty,
    durationMinutes,
    language,
    jobDescriptionId
  });
  res.status(201).json({ success: true, session });
});

export const getInterviewSessionController = asyncHandler(async (req, res) => {
  const session = await getInterviewSession(req.user.id, req.params.sessionId);
  res.json({ success: true, session });
});

export const submitInterviewTurnController = asyncHandler(async (req, res) => {
  const result = await submitInterviewTurn(req.user.id, req.params.sessionId, req.body || {});
  res.json({ success: true, ...result });
});

export const updateInterviewStateController = asyncHandler(async (req, res) => {
  const session = await updateInterviewState(req.user.id, req.params.sessionId, req.body?.state);
  res.json({ success: true, session });
});

export const voiceCapabilitiesController = asyncHandler(async (_req, res) => {
  res.json({ success: true, capabilities: getVoiceProviderCapabilities() });
});

export const liveTokenController = asyncHandler(async (_req, res) => {
  const tokenPayload = await issueGeminiLiveEphemeralToken();
  res.json({ success: true, ...tokenPayload });
});

export const evaluateInterviewController = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  const session = await evaluateInterview(req.user.id, req.params.sessionId, answers);
  res.json({ success: true, session });
});

export const improveInterviewController = asyncHandler(async (req, res) => {
  const { improvedAnswers } = req.body;
  const result = await improveInterview(req.user.id, req.params.sessionId, improvedAnswers);
  res.json({ success: true, ...result });
});

export const listInterviewSessionsController = asyncHandler(async (req, res) => {
  const sessions = await listInterviewSessions(req.user.id);
  res.json({ success: true, sessions });
});

export const interviewHistoryController = asyncHandler(async (req, res) => {
  const sessions = await listInterviewSessions(req.user.id);
  res.json({ success: true, history: sessions });
});

export const voiceInterviewController = asyncHandler(async (req, res) => {
  const { resumeId, question, transcript, durationSec } = req.body;
  if (!resumeId || !question || !transcript) {
    res.status(400);
    throw new Error("resumeId, question and transcript are required");
  }

  const result = await evaluateVoiceInterview(req.user.id, { resumeId, question, transcript, durationSec });
  res.json({ success: true, result });
});
