import { Router } from "express";
import {
  communicationPromptsController,
  deleteCommunicationController,
  listCommunicationController,
  practiceCommunicationController
} from "../controllers/communicationController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.get("/prompts", communicationPromptsController);
router.get("/", listCommunicationController);
router.post("/practice", enforceDailyAiQuota("communication_practice"), practiceCommunicationController);
router.delete("/:sessionId", deleteCommunicationController);

export default router;
