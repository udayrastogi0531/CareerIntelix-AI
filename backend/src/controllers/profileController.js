import { asyncHandler } from "../utils/asyncHandler.js";
import { deleteUserAccount, exportUserData, getProfile, updateProfile } from "../services/profileService.js";

export const getProfileController = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user.id);
  res.json({ success: true, profile });
});

export const updateProfileController = asyncHandler(async (req, res) => {
  const profile = await updateProfile(req.user.id, req.body || {});
  res.json({ success: true, profile });
});

export const exportProfileController = asyncHandler(async (req, res) => {
  const bundle = await exportUserData(req.user.id);
  res.setHeader("Content-Disposition", 'attachment; filename="careerintelix-data-export.json"');
  res.json({ success: true, exportBundle: bundle });
});

export const deleteProfileController = asyncHandler(async (req, res) => {
  await deleteUserAccount(req.user.id);
  res.json({ success: true, message: "Account and all associated records deleted" });
});
