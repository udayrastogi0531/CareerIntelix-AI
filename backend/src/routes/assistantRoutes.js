import { Router } from "express";
import {
  approveAssistantStepController,
  cancelAssistantRunController,
  getAssistantRunController,
  listAssistantRunsController,
  planAssistantWorkflowController
} from "../controllers/assistantController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.get("/runs", listAssistantRunsController);
router.get("/runs/:runId", getAssistantRunController);
router.post("/plan", enforceDailyAiQuota("assistant_plan"), planAssistantWorkflowController);
router.post("/runs/:runId/approve", approveAssistantStepController);
router.post("/runs/:runId/cancel", cancelAssistantRunController);

export default router;
