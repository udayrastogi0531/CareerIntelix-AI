import { Router } from "express";
import {
  evaluateInterviewController,
  generateInterviewController,
  getInterviewSessionController,
  interviewHistoryController,
  improveInterviewController,
  listInterviewSessionsController,
  liveTokenController,
  submitInterviewTurnController,
  updateInterviewStateController,
  voiceCapabilitiesController,
  voiceInterviewController
} from "../controllers/interviewController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);

router.get("/capabilities", voiceCapabilitiesController);
router.post("/live-token", enforceDailyAiQuota("interview_live_token"), liveTokenController);
router.get("/", listInterviewSessionsController);
router.get("/history", interviewHistoryController);
router.post("/generate", enforceDailyAiQuota("interview_generate"), generateInterviewController);
router.post("/voice-evaluate", enforceDailyAiQuota("interview_voice_evaluate"), voiceInterviewController);
router.get("/:sessionId", getInterviewSessionController);
router.post("/:sessionId/turn", enforceDailyAiQuota("interview_turn"), submitInterviewTurnController);
router.post("/:sessionId/state", updateInterviewStateController);
router.post("/:sessionId/evaluate", enforceDailyAiQuota("interview_evaluate"), evaluateInterviewController);
router.post("/:sessionId/improve", enforceDailyAiQuota("interview_improve"), improveInterviewController);

export default router;
