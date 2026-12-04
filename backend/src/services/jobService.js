import { CoverLetter } from "../models/CoverLetter.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobApplication } from "../models/JobApplication.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { Resume } from "../models/Resume.js";
import { computeAtsScore } from "./atsEngine.js";
import { forkResumeForJob } from "./resumeService.js";
import { sanitizeExternalUrl } from "../utils/urlValidator.js";

const escapeRegex = (val) => String(val || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseOptionalDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const createJobApplication = async (userId, payload) => {
  const company = String(payload.company || "").trim().slice(0, 140);
  const role = String(payload.role || "").trim().slice(0, 140);
  const jobUrl = sanitizeExternalUrl(payload.jobUrl, { fieldName: "jobUrl", maxLength: 1000 });

  const existingDuplicate = await JobApplication.findOne({
    userId,
    company: new RegExp(`^${escapeRegex(company)}$`, "i"),
    role: new RegExp(`^${escapeRegex(role)}$`, "i")
  })
    .select("_id status createdAt")
    .lean();

  const record = await JobApplication.create({
    userId,
    company,
    role,
    status: payload.status || "applied",
    date: payload.date || new Date(),
    jobUrl,
    description: String(payload.description || "").trim().slice(0, 20000),
    notes: String(payload.notes || "").trim().slice(0, 5000),
    deadline: parseOptionalDate(payload.deadline),
    interviewDate: parseOptionalDate(payload.interviewDate),
    jobDescriptionId: payload.jobDescriptionId || null,
    forkedResumeId: payload.forkedResumeId || null
  });

  if (existingDuplicate) {
    const out = record.toObject();
    out.duplicateWarning = {
      message: `A similar application for ${role} at ${company} already exists in stage "${existingDuplicate.status}".`,
      existingId: String(existingDuplicate._id)
    };
    return out;
  }

  return record;
};

export const listJobApplications = async (userId) => {
  const jobs = await JobApplication.find({ userId }).sort({ updatedAt: -1 });
  return jobs.map((job) => {
    const ageDays = Math.floor((Date.now() - new Date(job.date).getTime()) / (1000 * 60 * 60 * 24));
    const reminderDue = job.status === "applied" && ageDays >= 7;

    return {
      ...job.toObject(),
      reminder_due: reminderDue,
      follow_up_suggestion: buildFollowUpSuggestion(job.status, ageDays)
    };
  });
};

export const updateJobApplication = async (userId, jobId, payload) => {
  const record = await JobApplication.findOne({ _id: jobId, userId });
  if (!record) {
    throw Object.assign(new Error("Job entry not found"), { statusCode: 404 });
  }

  if (payload.company !== undefined) record.company = String(payload.company || "").trim().slice(0, 140);
  if (payload.role !== undefined) record.role = String(payload.role || "").trim().slice(0, 140);
  if (payload.status !== undefined) record.status = payload.status;
  if (payload.date !== undefined) record.date = payload.date;
  if (payload.jobUrl !== undefined) {
    record.jobUrl = sanitizeExternalUrl(payload.jobUrl, { fieldName: "jobUrl", maxLength: 1000 });
  }
  if (payload.description !== undefined) record.description = String(payload.description || "").trim().slice(0, 20000);
  if (payload.notes !== undefined) record.notes = String(payload.notes || "").trim().slice(0, 5000);
  if (payload.deadline !== undefined) record.deadline = parseOptionalDate(payload.deadline);
  if (payload.interviewDate !== undefined) record.interviewDate = parseOptionalDate(payload.interviewDate);
  if (payload.jobDescriptionId !== undefined) record.jobDescriptionId = payload.jobDescriptionId || null;
  if (payload.forkedResumeId !== undefined) record.forkedResumeId = payload.forkedResumeId || null;

  await record.save();
  return record;
};

export const deleteJobApplication = async (userId, jobId) => {
  const deleted = await JobApplication.findOneAndDelete({ _id: jobId, userId });
  if (!deleted) {
    throw Object.assign(new Error("Job entry not found"), { statusCode: 404 });
  }
  return { deleted: true };
};

export const getJobWorkspace = async (userId, jobId) => {
  const application = await JobApplication.findOne({ _id: jobId, userId }).lean();
  if (!application) {
    throw Object.assign(new Error("Job application not found"), { statusCode: 404 });
  }

  const [jobDescription, forkedResume, resumes, activeRoadmap, interviews, coverLetters] = await Promise.all([
    application.jobDescriptionId
      ? JobDescription.findOne({ _id: application.jobDescriptionId, userId }).lean()
      : Promise.resolve(null),
    application.forkedResumeId
      ? Resume.findOne({ _id: application.forkedResumeId, userId }).lean()
      : Promise.resolve(null),
    Resume.find({ userId }).sort({ updatedAt: -1 }).limit(15).select("title targetRole targetCompany updatedAt skills summary").lean(),
    LearningRoadmap.findOne({ userId, isActive: true }).sort({ createdAt: -1 }).lean(),
    InterviewSession.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select("company role interviewMode state evaluation.overallScore createdAt")
      .lean(),
    CoverLetter.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select("company role tone createdAt")
      .lean()
  ]);

  const activeResume = forkedResume || (resumes[0] || null);
  let atsBaseline = null;
  if (activeResume && (jobDescription?.rawText || application.description)) {
    const rawParsed = jobDescription?.parsed;
    const normalizedParsed =
      rawParsed && Array.isArray(rawParsed.requiredSkills) && Array.isArray(rawParsed.keywords)
        ? { preferredSkills: [], requiredQualifications: [], responsibilities: [], ...rawParsed }
        : null;
    const result = computeAtsScore({
      resume: activeResume,
      jobDescription: jobDescription?.rawText || application.description,
      parsedJob: normalizedParsed
    });
    atsBaseline = {
      score: result.score,
      matchedSkills: (result.matchedSkills || []).slice(0, 15),
      missingSkills: (result.missingSkills || []).slice(0, 12)
    };
  }

  return {
    application,
    jobDescription,
    forkedResume,
    resumes,
    atsBaseline,
    activeRoadmap: activeRoadmap
      ? {
          _id: activeRoadmap._id,
          targetRole: activeRoadmap.targetRole,
          completionPercent: activeRoadmap.completionPercent,
          pendingCount: (activeRoadmap.milestones || []).filter((m) => m.status !== "completed").length
        }
      : null,
    relatedInterviews: interviews.filter(
      (i) =>
        !application.company ||
        String(i.company || "").toLowerCase().includes(application.company.toLowerCase()) ||
        String(i.role || "").toLowerCase().includes(application.role.toLowerCase())
    ),
    relatedCoverLetters: coverLetters.filter(
      (c) =>
        !application.company ||
        String(c.company || "").toLowerCase().includes(application.company.toLowerCase())
    )
  };
};

export const linkForkedResumeToJob = async (userId, jobId, { resumeId } = {}) => {
  const application = await JobApplication.findOne({ _id: jobId, userId });
  if (!application) {
    throw Object.assign(new Error("Job application not found"), { statusCode: 404 });
  }
  const source = resumeId
    ? await Resume.findOne({ _id: resumeId, userId })
    : await Resume.findOne({ userId }).sort({ updatedAt: -1 });
  if (!source) {
    throw Object.assign(new Error("No base resume available to fork"), { statusCode: 400 });
  }

  const forked = await forkResumeForJob(userId, source._id, {
    targetRole: application.role,
    company: application.company
  });
  application.forkedResumeId = forked._id;
  await application.save();

  return { application, forkedResume: forked };
};

const buildFollowUpSuggestion = (status, ageDays) => {
  if (status === "applied" && ageDays >= 7) {
    return "Send a polite follow-up email to recruiter and highlight role-fit achievements.";
  }
  if (status === "interview" || status === "interviewing") {
    return "Prepare company-specific stories and send thank-you note within 24 hours.";
  }
  if (status === "offer" || status === "offered") {
    return "Review compensation, growth path, and role scope before accepting.";
  }
  if (status === "rejected") {
    return "Ask for feedback and refine missing skills in your roadmap.";
  }
  return "Keep updating status and set next action for this application.";
};
