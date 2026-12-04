import { Router } from "express";
import {
  confirmUnifiedSkillController,
  exportTwinSnapshotController,
  getUnifiedIntelligenceController,
  resetTwinMemoryController,
  updateTwinMemoryController
} from "../controllers/intelligenceController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/profile", getUnifiedIntelligenceController);
router.get("/export", exportTwinSnapshotController);
router.post("/confirm-skill", confirmUnifiedSkillController);
router.put("/memory", updateTwinMemoryController);
router.delete("/memory", resetTwinMemoryController);

export default router;
