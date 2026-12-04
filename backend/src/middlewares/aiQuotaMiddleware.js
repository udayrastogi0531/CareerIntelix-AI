import { AiUsageLog } from "../models/AiUsageLog.js";
import { User } from "../models/User.js";

export const enforceDailyAiQuota = (endpointName = "ai") => async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    return next();
  }

  try {
    const now = new Date();
    const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Atomically roll over an expired or uninitialized 24h usage window.
    await User.updateOne(
      {
        _id: userId,
        $or: [{ aiUsageWindowStart: null }, { aiUsageWindowStart: { $lt: since24h } }]
      },
      {
        $set: { aiUsageWindowStart: now, aiUsageCount: 0 }
      }
    );

    // Atomically reserve 1 daily quota unit when aiUsageCount < dailyAiQuota.
    const claimed = await User.findOneAndUpdate(
      {
        _id: userId,
        $expr: { $lt: [{ $ifNull: ["$aiUsageCount", 0] }, { $ifNull: ["$dailyAiQuota", 250] }] }
      },
      {
        $inc: { aiUsageCount: 1 }
      },
      { new: true }
    )
      .select("dailyAiQuota aiUsageCount")
      .lean();

    if (!claimed) {
      const existing = await User.findById(userId).select("dailyAiQuota").lean();
      if (existing) {
        const quota = Number(existing.dailyAiQuota || 250);
        res.status(429);
        const err = new Error(`Daily AI usage quota (${quota}) exceeded. Try again later or contact an administrator.`);
        err.code = "AI_QUOTA_EXCEEDED";
        return next(err);
      }
    }

    const startedAt = Date.now();
    res.on("finish", () => {
      AiUsageLog.create({
        userId,
        endpoint: endpointName,
        model: String(res.locals?.aiModel || ""),
        status: res.statusCode < 400 ? "ok" : "error",
        latencyMs: Date.now() - startedAt
      }).catch(() => {});
    });

    return next();
  } catch (err) {
    return next(err);
  }
};
