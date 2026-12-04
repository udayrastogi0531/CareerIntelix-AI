import { Router } from "express";
import { assessReadinessController, getReadinessController } from "../controllers/readinessController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { enforceDailyAiQuota } from "../middlewares/aiQuotaMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", getReadinessController);
router.post("/assess", enforceDailyAiQuota("readiness_assess"), assessReadinessController);

export default router;
