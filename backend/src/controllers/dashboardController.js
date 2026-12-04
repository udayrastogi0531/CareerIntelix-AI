import { asyncHandler } from "../utils/asyncHandler.js";
import { getDashboardStats, updateDashboardGoals } from "../services/dashboardService.js";

export const dashboardStatsController = asyncHandler(async (req, res) => {
  const { range = "30d" } = req.query || {};
  const stats = await getDashboardStats(req.user.id, { range });
  res.json({ success: true, stats });
});

export const updateDashboardGoalsController = asyncHandler(async (req, res) => {
  const goals = await updateDashboardGoals(req.user.id, req.body || {});
  res.json({ success: true, goals });
});
