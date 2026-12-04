import { asyncHandler } from "../utils/asyncHandler.js";
import { assessCareerReadiness, getReadinessSummary } from "../services/readinessService.js";

export const getReadinessController = asyncHandler(async (req, res) => {
  const summary = await getReadinessSummary(req.user.id);
  res.json({ success: true, ...summary });
});

export const assessReadinessController = asyncHandler(async (req, res) => {
  const assessment = await assessCareerReadiness(req.user.id, {
    useAI: req.body?.useAI !== false
  });
  res.status(201).json({ success: true, assessment });
});
