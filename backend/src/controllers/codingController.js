import { asyncHandler } from "../utils/asyncHandler.js";
import {
  executeCodingInSandbox,
  listCodingProblems,
  listCodingSubmissions,
  requestCodingHint,
  submitCodingForReview
} from "../services/codingService.js";

export const listCodingProblemsController = asyncHandler(async (req, res) => {
  const result = listCodingProblems(req.query.mode || "");
  res.json({ success: true, ...result });
});

export const listCodingSubmissionsController = asyncHandler(async (req, res) => {
  const submissions = await listCodingSubmissions(req.user.id);
  res.json({ success: true, submissions });
});

export const requestCodingHintController = asyncHandler(async (req, res) => {
  const result = await requestCodingHint(req.user.id, req.body || {});
  res.json({ success: true, ...result });
});

export const submitCodingForReviewController = asyncHandler(async (req, res) => {
  const submission = await submitCodingForReview(req.user.id, req.body || {});
  res.status(201).json({ success: true, submission });
});

export const executeCodingInSandboxController = asyncHandler(async (req, res) => {
  const result = await executeCodingInSandbox(req.user.id, req.body || {});
  res.json({ success: true, ...result });
});
