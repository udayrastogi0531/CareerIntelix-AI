import { Router } from "express";
import {
  clearCoachHistoryController,
  coachChatController,
  coachHistoryController,
  createCoachThreadController,
  deleteCoachThreadController,
  listCoachThreadsController,
  listThreadMessagesController,
  streamThreadChatController,
  updateCoachThreadController
} from "../controllers/coachController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.post("/chat", enforceDailyAiQuota("coach_chat"), coachChatController);
router.get("/history", coachHistoryController);
router.delete("/history", clearCoachHistoryController);

router.get("/threads", listCoachThreadsController);
router.post("/threads", createCoachThreadController);
router.patch("/threads/:threadId", updateCoachThreadController);
router.delete("/threads/:threadId", deleteCoachThreadController);
router.get("/threads/:threadId/messages", listThreadMessagesController);
router.post("/threads/:threadId/chat", enforceDailyAiQuota("coach_thread_chat"), coachChatController);
router.post("/threads/:threadId/stream", enforceDailyAiQuota("coach_thread_stream"), streamThreadChatController);

export default router;
