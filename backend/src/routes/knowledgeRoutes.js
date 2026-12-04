import { Router } from "express";
import {
  deleteDocumentController,
  ingestDocumentController,
  listDocumentsController,
  reindexKnowledgeController,
  syncCuratedController,
  uploadKnowledgeDocumentController
} from "../controllers/knowledgeController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";
import { uploadJobDoc } from "../middlewares/uploadMiddleware.js";
import { fileSignatureMiddleware } from "../middlewares/pdfSecurityMiddleware.js";

const router = Router();

router.use(protect);
router.get("/documents", listDocumentsController);
router.post("/documents", ingestDocumentController);
router.post(
  "/documents/upload",
  uploadJobDoc.single("document"),
  fileSignatureMiddleware,
  uploadKnowledgeDocumentController
);
router.delete("/documents/:documentId", deleteDocumentController);
router.post("/sync", syncCuratedController);
router.post("/reindex", enforceDailyAiQuota("knowledge_reindex"), reindexKnowledgeController);

export default router;
