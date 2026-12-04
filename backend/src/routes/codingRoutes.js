import { Router } from "express";
import {
  executeCodingInSandboxController,
  listCodingProblemsController,
  listCodingSubmissionsController,
  requestCodingHintController,
  submitCodingForReviewController
} from "../controllers/codingController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.get("/problems", listCodingProblemsController);
router.get("/submissions", listCodingSubmissionsController);
router.post("/hints", enforceDailyAiQuota("coding_hints"), requestCodingHintController);
router.post("/review", enforceDailyAiQuota("coding_review"), submitCodingForReviewController);
router.post("/execute", executeCodingInSandboxController);

export default router;
