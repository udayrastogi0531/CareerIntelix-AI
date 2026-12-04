import { Router } from "express";
import {
  analyzeGitHubController,
  deleteGitHubProfileController,
  getGitHubProfileController
} from "../controllers/githubController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.get("/profile", getGitHubProfileController);
router.post("/analyze", enforceDailyAiQuota("github_analyze"), analyzeGitHubController);
router.delete("/profile", deleteGitHubProfileController);

export default router;
