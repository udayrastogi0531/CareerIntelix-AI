import { AdminAuditLog } from "../models/AdminAuditLog.js";
import { AiUsageLog } from "../models/AiUsageLog.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobApplication } from "../models/JobApplication.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";

export const getAdminOverview = async () => {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [usersCount, adminsCount, resumesCount, interviewsCount, applicationsCount, roadmapsCount, aiUsageLast24h] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "admin" }),
      Resume.countDocuments(),
      InterviewSession.countDocuments(),
      JobApplication.countDocuments(),
      LearningRoadmap.countDocuments(),
      AiUsageLog.countDocuments({ createdAt: { $gte: since24h } })
    ]);

  return {
    usersCount,
    adminsCount,
    resumesCount,
    interviewsCount,
    applicationsCount,
    roadmapsCount,
    aiUsageLast24h,
    privacyBoundary: "Aggregate metrics only — private resumes, messages, and snapshots are never listed."
  };
};

export const listAdminUsers = async ({ page = 1, limit = 25 } = {}) => {
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 25));
  const safePage = Math.max(1, Number(page) || 1);
  const skip = (safePage - 1) * safeLimit;

  const [users, total] = await Promise.all([
    User.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("name email role isVerified dailyAiQuota stats createdAt")
      .lean(),
    User.countDocuments()
  ]);

  return { users, total, page: safePage, limit: safeLimit };
};

export const updateUserQuota = async (adminUserId, targetUserId, { dailyAiQuota }) => {
  const numericQuota = Number(dailyAiQuota);
  if (!Number.isFinite(numericQuota) || numericQuota < 1 || numericQuota > 5000) {
    throw Object.assign(new Error("dailyAiQuota must be between 1 and 5000"), { statusCode: 400 });
  }

  const target = await User.findById(targetUserId).select("name email role dailyAiQuota");
  if (!target) {
    throw Object.assign(new Error("Target user not found"), { statusCode: 404 });
  }

  const previousQuota = target.dailyAiQuota;
  target.dailyAiQuota = Math.round(numericQuota);
  await target.save();

  await AdminAuditLog.create({
    adminUserId,
    action: "update_daily_ai_quota",
    targetType: "user",
    targetId: String(target._id),
    detail: `Changed dailyAiQuota from ${previousQuota} to ${target.dailyAiQuota}`
  });

  return target;
};

export const listAdminAuditLogs = async () =>
  AdminAuditLog.find({})
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("adminUserId", "name email")
    .lean();
