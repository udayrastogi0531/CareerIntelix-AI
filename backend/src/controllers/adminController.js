import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getAdminOverview,
  listAdminAuditLogs,
  listAdminUsers,
  updateUserQuota
} from "../services/adminService.js";

export const getAdminOverviewController = asyncHandler(async (_req, res) => {
  const overview = await getAdminOverview();
  res.json({ success: true, overview });
});

export const listAdminUsersController = asyncHandler(async (req, res) => {
  const result = await listAdminUsers({
    page: req.query.page,
    limit: req.query.limit
  });
  res.json({ success: true, ...result });
});

export const updateUserQuotaController = asyncHandler(async (req, res) => {
  const user = await updateUserQuota(req.user.id, req.params.targetUserId, req.body || {});
  res.json({ success: true, user });
});

export const listAdminAuditLogsController = asyncHandler(async (_req, res) => {
  const logs = await listAdminAuditLogs();
  res.json({ success: true, logs });
});
