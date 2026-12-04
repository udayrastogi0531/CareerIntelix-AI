import { Router } from "express";
import {
  analyzeLinkedInController,
  deleteLinkedInProfileController,
  getLinkedInProfileController,
  importLinkedInPdfController,
  updateLinkedInProfileController
} from "../controllers/linkedinController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";
import { fileSignatureMiddleware } from "../middlewares/pdfSecurityMiddleware.js";
import { uploadPdf } from "../middlewares/uploadMiddleware.js";

const router = Router();

router.use(protect);
router.get("/profile", getLinkedInProfileController);
router.post("/import-pdf", uploadPdf.single("profilePdf"), fileSignatureMiddleware, importLinkedInPdfController);
router.post("/analyze", enforceDailyAiQuota("linkedin_analyze"), analyzeLinkedInController);
router.put("/profile", updateLinkedInProfileController);
router.delete("/profile", deleteLinkedInProfileController);

export default router;
