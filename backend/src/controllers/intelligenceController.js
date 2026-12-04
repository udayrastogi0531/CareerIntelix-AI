import { asyncHandler } from "../utils/asyncHandler.js";
import {
  confirmUnifiedSkill,
  getUnifiedIntelligence,
  resetCareerTwinMemory,
  updateCareerTwinMemory
} from "../services/intelligenceService.js";

export const getUnifiedIntelligenceController = asyncHandler(async (req, res) => {
  const intelligence = await getUnifiedIntelligence(req.user.id);
  res.json({ success: true, intelligence });
});

export const confirmUnifiedSkillController = asyncHandler(async (req, res) => {
  const { skill, confirmed = true } = req.body || {};
  const result = await confirmUnifiedSkill(req.user.id, { skill, confirmed });
  res.json({ success: true, ...result });
});

export const updateTwinMemoryController = asyncHandler(async (req, res) => {
  const result = await updateCareerTwinMemory(req.user.id, req.body || {});
  res.json({ success: true, ...result });
});

export const resetTwinMemoryController = asyncHandler(async (req, res) => {
  const result = await resetCareerTwinMemory(req.user.id, { scope: req.query?.scope || req.body?.scope || "all" });
  res.json({ success: true, ...result });
});

export const exportTwinSnapshotController = asyncHandler(async (req, res) => {
  const intelligence = await getUnifiedIntelligence(req.user.id);
  res.json({
    success: true,
    exportedAt: new Date().toISOString(),
    careerTwin: intelligence
  });
});
