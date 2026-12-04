import { asyncHandler } from "../utils/asyncHandler.js";
import {
  analyzeLinkedInInput,
  deleteLinkedInProfile,
  getLinkedInProfile,
  importLinkedInPdfProfile,
  updateLinkedInStructuredProfile
} from "../services/linkedinService.js";

export const getLinkedInProfileController = asyncHandler(async (req, res) => {
  const snapshot = await getLinkedInProfile(req.user.id);
  res.json({ success: true, snapshot });
});

export const importLinkedInPdfController = asyncHandler(async (req, res) => {
  const consentRaw = req.body?.consentAccepted;
  const consentAccepted = consentRaw === true || String(consentRaw).toLowerCase() === "true";
  const snapshot = await importLinkedInPdfProfile(req.user.id, req.file, {
    profileUrl: req.body?.profileUrl || "",
    consentAccepted,
    useAI: req.body?.useAI !== "false"
  });
  res.status(201).json({ success: true, snapshot });
});

export const analyzeLinkedInController = asyncHandler(async (req, res) => {
  const snapshot = await analyzeLinkedInInput(req.user.id, req.body || {});
  res.json({ success: true, snapshot });
});

export const updateLinkedInProfileController = asyncHandler(async (req, res) => {
  const snapshot = await updateLinkedInStructuredProfile(req.user.id, req.body || {});
  res.json({ success: true, snapshot });
});

export const deleteLinkedInProfileController = asyncHandler(async (req, res) => {
  const result = await deleteLinkedInProfile(req.user.id);
  res.json({ success: true, ...result });
});
