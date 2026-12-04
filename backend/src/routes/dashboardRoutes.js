import { Router } from "express";
import { dashboardStatsController, updateDashboardGoalsController } from "../controllers/dashboardController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/stats", dashboardStatsController);
router.patch("/goals", updateDashboardGoalsController);

export default router;
