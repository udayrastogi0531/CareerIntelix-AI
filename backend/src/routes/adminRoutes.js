import { Router } from "express";
import {
  getAdminOverviewController,
  listAdminAuditLogsController,
  listAdminUsersController,
  updateUserQuotaController
} from "../controllers/adminController.js";
import { protect, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect, requireAdmin);
router.get("/overview", getAdminOverviewController);
router.get("/users", listAdminUsersController);
router.patch("/users/:targetUserId/quota", updateUserQuotaController);
router.get("/audit-logs", listAdminAuditLogsController);

export default router;
