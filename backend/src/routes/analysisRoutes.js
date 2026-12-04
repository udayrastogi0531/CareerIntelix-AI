import { Router } from "express";
import {
  analysisHistoryController,
  coverLetterController,
  coverLetterHistoryController,
  jobMatchController,
  resumeAnalysisController,
  skillGapController,
  updateCoverLetterController
} from "../controllers/analysisController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);

router.post("/resume/:resumeId", enforceDailyAiQuota("analysis_resume"), resumeAnalysisController);
router.post("/job-match", enforceDailyAiQuota("analysis_job_match"), jobMatchController);
router.post("/skill-gap", enforceDailyAiQuota("analysis_skill_gap"), skillGapController);
router.post("/generate-cover-letter", enforceDailyAiQuota("analysis_cover_letter"), coverLetterController);
router.get("/cover-letters", coverLetterHistoryController);
router.patch("/cover-letters/:coverLetterId", updateCoverLetterController);
router.get("/history", analysisHistoryController);

export default router;
