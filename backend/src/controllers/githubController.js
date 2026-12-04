import { asyncHandler } from "../utils/asyncHandler.js";
import {
  analyzeGitHubProfile,
  deleteGitHubProfile,
  getGitHubProfile
} from "../services/githubService.js";

export const getGitHubProfileController = asyncHandler(async (req, res) => {
  const snapshot = await getGitHubProfile(req.user.id);
  res.json({ success: true, snapshot });
});

export const analyzeGitHubController = asyncHandler(async (req, res) => {
  const { usernameOrUrl, github, useAI = true, forceRefresh = false } = req.body || {};
  const input = usernameOrUrl ?? github ?? "";
  const snapshot = await analyzeGitHubProfile(req.user.id, {
    usernameOrUrl: input,
    useAI: useAI !== false,
    forceRefresh: Boolean(forceRefresh)
  });
  res.json({ success: true, snapshot });
});

export const deleteGitHubProfileController = asyncHandler(async (req, res) => {
  const result = await deleteGitHubProfile(req.user.id);
  res.json({ success: true, ...result });
});
