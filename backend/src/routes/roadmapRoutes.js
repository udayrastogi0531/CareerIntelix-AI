import { Router } from "express";
import {
  generateRoadmapController,
  getMilestoneQuizController,
  listRoadmapsController,
  submitMilestoneQuizController,
  updateMilestoneController
} from "../controllers/roadmapController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", listRoadmapsController);
router.post("/generate", enforceDailyAiQuota("roadmap_generate"), generateRoadmapController);
router.patch("/:roadmapId/milestones/:milestoneId", updateMilestoneController);
router.get("/:roadmapId/milestones/:milestoneId/quiz", getMilestoneQuizController);
router.post("/:roadmapId/milestones/:milestoneId/quiz", submitMilestoneQuizController);

export default router;
