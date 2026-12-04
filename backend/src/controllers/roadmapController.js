import { asyncHandler } from "../utils/asyncHandler.js";
import {
  generateLearningRoadmap,
  getMilestoneQuiz,
  listLearningRoadmaps,
  submitMilestoneQuiz,
  updateMilestoneProgress
} from "../services/roadmapService.js";

export const listRoadmapsController = asyncHandler(async (req, res) => {
  const result = await listLearningRoadmaps(req.user.id);
  res.json({ success: true, ...result });
});

export const generateRoadmapController = asyncHandler(async (req, res) => {
  const roadmap = await generateLearningRoadmap(req.user.id, req.body || {});
  res.status(201).json({ success: true, roadmap });
});

export const updateMilestoneController = asyncHandler(async (req, res) => {
  const roadmap = await updateMilestoneProgress(
    req.user.id,
    req.params.roadmapId,
    req.params.milestoneId,
    req.body || {}
  );
  res.json({ success: true, roadmap });
});

export const getMilestoneQuizController = asyncHandler(async (req, res) => {
  const quiz = await getMilestoneQuiz(req.user.id, req.params.roadmapId, req.params.milestoneId);
  res.json({ success: true, quiz });
});

export const submitMilestoneQuizController = asyncHandler(async (req, res) => {
  const result = await submitMilestoneQuiz(
    req.user.id,
    req.params.roadmapId,
    req.params.milestoneId,
    req.body?.answers || {}
  );
  res.json({ success: true, ...result });
});
