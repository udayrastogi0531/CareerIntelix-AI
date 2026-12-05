import { asyncHandler } from "../utils/asyncHandler.js";
import { DOCX_MIME, PDF_MIME } from "../services/documentParser.js";
import {
  createResume,
  deleteResume,
  forkResumeForJob,
  getResumeById,
  listResumesByUser,
  parseAndStoreResumeFile,
  updateResume
} from "../services/resumeService.js";

const allowedResumeMimeTypes = new Set([PDF_MIME, DOCX_MIME]);

export const createResumeController = asyncHandler(async (req, res) => {
  const { title } = req.body;
  if (!title) {
    res.status(400);
    throw new Error("Resume title is required");
  }

  const resume = await createResume(req.user.id, req.body);
  res.status(201).json({ success: true, resume });
});

export const updateResumeController = asyncHandler(async (req, res) => {
  const resume = await updateResume(req.user.id, req.params.resumeId, req.body);
  res.json({ success: true, resume });
});

export const listResumesController = asyncHandler(async (req, res) => {
  const resumes = await listResumesByUser(req.user.id);
  res.json({ success: true, resumes });
});

export const getResumeController = asyncHandler(async (req, res) => {
  const resume = await getResumeById(req.user.id, req.params.resumeId);
  res.json({ success: true, resume });
});

export const uploadResumePdfController = async (req, res, next) => {
  try {
    if (!req.file || !allowedResumeMimeTypes.has(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Only PDF or DOCX files are allowed"
      });
    }

    const rawMode = String(req.body?.mode || "").trim().toLowerCase();
    const mode = rawMode === "replace" ? "replace" : "merge";
    const resume = await parseAndStoreResumeFile(req.user.id, req.params.resumeId, req.file, {
      mode,
      title: req.body?.title
    });
    return res.json({ success: true, mode, resume });
  } catch (error) {
    return next(error);
  }
};

export const uploadResumePdfDirectController = async (req, res, next) => {
  try {
    if (!req.file || !allowedResumeMimeTypes.has(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Only PDF or DOCX files are allowed"
      });
    }

    const rawMode = String(req.body?.mode || "").trim().toLowerCase();
    const targetResumeId = req.body?.resumeId ? String(req.body.resumeId).trim() : "";
    const mode = ["create", "replace", "merge"].includes(rawMode)
      ? rawMode
      : targetResumeId
        ? "merge"
        : "create";

    if ((mode === "replace" || mode === "merge") && !targetResumeId) {
      return res.status(400).json({
        success: false,
        message: "Select an existing resume when replacing or merging"
      });
    }

    // With no target or explicit mode === "create", a brand-new resume record is
    // created only after parsing succeeds so existing resumes are never overwritten.
    const resume = await parseAndStoreResumeFile(
      req.user.id,
      mode === "create" ? null : targetResumeId,
      req.file,
      { mode, title: req.body?.title }
    );
    return res.status(mode === "create" ? 201 : 200).json({
      success: true,
      mode,
      resume
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteResumeController = asyncHandler(async (req, res) => {
  await deleteResume(req.user.id, req.params.resumeId);
  res.json({ success: true, message: "Resume deleted" });
});

export const forkResumeController = asyncHandler(async (req, res) => {
  const resume = await forkResumeForJob(req.user.id, req.params.resumeId, req.body || {});
  res.status(201).json({ success: true, resume });
});
