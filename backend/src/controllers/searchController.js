import { asyncHandler } from "../utils/asyncHandler.js";
import { searchUserWorkspace } from "../services/searchService.js";

export const searchWorkspaceController = asyncHandler(async (req, res) => {
  const { q = "", limit } = req.query || {};
  const payload = await searchUserWorkspace(req.user.id, q, {
    limit: limit ? Math.min(30, Math.max(1, Number(limit))) : 20
  });

  res.json({
    success: true,
    ...payload
  });
});
