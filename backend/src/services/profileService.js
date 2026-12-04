import { Activity } from "../models/Activity.js";
import { AgentWorkflowRun } from "../models/AgentWorkflowRun.js";
import { AiUsageLog } from "../models/AiUsageLog.js";
import { Analysis } from "../models/Analysis.js";
import { CalendarEvent } from "../models/CalendarEvent.js";
import { CareerReadinessAssessment } from "../models/CareerReadinessAssessment.js";
import { CodingSubmission } from "../models/CodingSubmission.js";
import { CoachMessage } from "../models/CoachMessage.js";
import { CoachThread } from "../models/CoachThread.js";
import { CommunicationSession } from "../models/CommunicationSession.js";
import { CoverLetter } from "../models/CoverLetter.js";
import { ExtensionToken } from "../models/ExtensionToken.js";
import { GitHubProfileSnapshot } from "../models/GitHubProfileSnapshot.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobApplication } from "../models/JobApplication.js";
import { JobDescription } from "../models/JobDescription.js";
import { KnowledgeChunk } from "../models/KnowledgeChunk.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { LinkedInProfileSnapshot } from "../models/LinkedInProfileSnapshot.js";
import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import { ResumeVersion } from "../models/ResumeVersion.js";
import { UnifiedProfileSnapshot } from "../models/UnifiedProfileSnapshot.js";
import { User } from "../models/User.js";
import { sanitizeExternalUrl } from "../utils/urlValidator.js";

export const getProfile = async (userId) => {
  const user = await User.findById(userId).select("name email role dailyAiQuota isVerified stats personalization profile goals preferences createdAt updatedAt");
  if (!user) {
    throw Object.assign(new Error("User not found"), { statusCode: 404 });
  }

  return user;
};

export const updateProfile = async (userId, payload) => {
  const user = await User.findById(userId);
  if (!user) {
    throw Object.assign(new Error("User not found"), { statusCode: 404 });
  }

  if (payload.name !== undefined) {
    user.name = String(payload.name || "").trim().slice(0, 120) || user.name;
  }

  const personalization = payload.personalization || {};

  if (personalization.experienceLevel !== undefined) {
    user.personalization.experienceLevel = personalization.experienceLevel;
  }
  if (personalization.targetRoles !== undefined) {
    user.personalization.targetRoles = normalizeStringArray(personalization.targetRoles);
  }
  if (personalization.targetIndustries !== undefined) {
    user.personalization.targetIndustries = normalizeStringArray(personalization.targetIndustries);
  }
  if (personalization.focusSkills !== undefined) {
    user.personalization.focusSkills = normalizeStringArray(personalization.focusSkills);
  }

  const profile = payload.profile || {};

  if (profile.photoUrl !== undefined) {
    user.profile.photoUrl = sanitizeExternalUrl(profile.photoUrl, { fieldName: "photoUrl" });
  }
  if (profile.headline !== undefined) {
    user.profile.headline = String(profile.headline || "").trim().slice(0, 200);
  }
  if (profile.bio !== undefined) {
    user.profile.bio = String(profile.bio || "").trim().slice(0, 2000);
  }
  if (profile.location !== undefined) {
    user.profile.location = String(profile.location || "").trim().slice(0, 120);
  }
  if (profile.phone !== undefined) {
    user.profile.phone = String(profile.phone || "").trim().slice(0, 40);
  }
  if (profile.linkedin !== undefined) {
    user.profile.linkedin = sanitizeExternalUrl(profile.linkedin, { fieldName: "linkedin" });
  }
  if (profile.github !== undefined) {
    user.profile.github = sanitizeExternalUrl(profile.github, { fieldName: "github", allowBareHandle: true });
  }
  if (profile.portfolio !== undefined) {
    user.profile.portfolio = sanitizeExternalUrl(profile.portfolio, { fieldName: "portfolio" });
  }
  if (profile.skills !== undefined) {
    user.profile.skills = normalizeStringArray(profile.skills);
  }
  if (profile.education !== undefined) {
    user.profile.education = normalizeStringArray(profile.education);
  }
  if (profile.experience !== undefined) {
    user.profile.experience = normalizeStringArray(profile.experience);
  }
  if (profile.careerGoal !== undefined) {
    user.profile.careerGoal = String(profile.careerGoal || "").trim().slice(0, 400);
  }

  const preferences = payload.preferences || {};
  if (preferences.notificationDigest !== undefined) {
    user.preferences.notificationDigest = Boolean(preferences.notificationDigest);
  }
  if (preferences.reminderLeadHours !== undefined) {
    const hours = Number(preferences.reminderLeadHours);
    if (Number.isFinite(hours) && hours >= 1 && hours <= 168) {
      user.preferences.reminderLeadHours = Math.round(hours);
    }
  }
  if (preferences.emailRemindersEnabled !== undefined) {
    user.preferences.emailRemindersEnabled = Boolean(preferences.emailRemindersEnabled);
  }
  if (preferences.aiDataConsent !== undefined) {
    user.preferences.aiDataConsent = Boolean(preferences.aiDataConsent);
    user.preferences.aiDataConsentAt = preferences.aiDataConsent ? new Date() : null;
  }

  await user.save();
  return User.findById(userId).select("name email role dailyAiQuota isVerified stats personalization profile goals preferences createdAt updatedAt");
};

export const deleteUserAccount = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw Object.assign(new Error("User not found"), { statusCode: 404 });
  }

  await Promise.all([
    Resume.deleteMany({ userId }),
    ResumeVersion.deleteMany({ userId }),
    Analysis.deleteMany({ userId }),
    InterviewSession.deleteMany({ userId }),
    JobApplication.deleteMany({ userId }),
    JobDescription.deleteMany({ userId }),
    CoverLetter.deleteMany({ userId }),
    CoachMessage.deleteMany({ userId }),
    CoachThread.deleteMany({ userId }),
    AgentWorkflowRun.deleteMany({ userId }),
    CalendarEvent.deleteMany({ userId }),
    CodingSubmission.deleteMany({ userId }),
    CommunicationSession.deleteMany({ userId }),
    KnowledgeChunk.deleteMany({ userId }),
    GitHubProfileSnapshot.deleteMany({ userId }),
    LinkedInProfileSnapshot.deleteMany({ userId }),
    UnifiedProfileSnapshot.deleteMany({ userId }),
    CareerReadinessAssessment.deleteMany({ userId }),
    LearningRoadmap.deleteMany({ userId }),
    Portfolio.deleteMany({ userId }),
    ExtensionToken.deleteMany({ userId }),
    AiUsageLog.deleteMany({ userId }),
    Activity.deleteMany({ userId }),
    User.deleteOne({ _id: userId })
  ]);

  return { deleted: true };
};

export const exportUserData = async (userId) => {
  const user = await User.findById(userId)
    .select("name email isVerified stats personalization profile goals preferences createdAt updatedAt")
    .lean();
  if (!user) {
    throw Object.assign(new Error("User not found"), { statusCode: 404 });
  }

  const [
    resumes,
    resumeVersions,
    analyses,
    interviews,
    applications,
    jobDescriptions,
    coverLetters,
    coachThreads,
    coachMessages,
    communicationSessions,
    assistantRuns,
    codingSubmissions,
    calendarEvents,
    roadmaps,
    readinessAssessments,
    portfolios,
    githubSnapshot,
    linkedinSnapshot,
    unifiedTwinSnapshot,
    activities
  ] = await Promise.all([
    Resume.find({ userId }).lean(),
    ResumeVersion.find({ userId }).lean(),
    Analysis.find({ userId }).lean(),
    InterviewSession.find({ userId }).lean(),
    JobApplication.find({ userId }).lean(),
    JobDescription.find({ userId }).lean(),
    CoverLetter.find({ userId }).lean(),
    CoachThread.find({ userId }).lean(),
    CoachMessage.find({ userId }).lean(),
    CommunicationSession.find({ userId }).lean(),
    AgentWorkflowRun.find({ userId }).lean(),
    CodingSubmission.find({ userId }).lean(),
    CalendarEvent.find({ userId }).lean(),
    LearningRoadmap.find({ userId }).lean(),
    CareerReadinessAssessment.find({ userId }).lean(),
    Portfolio.find({ userId }).lean(),
    GitHubProfileSnapshot.findOne({ userId }).lean(),
    LinkedInProfileSnapshot.findOne({ userId }).lean(),
    UnifiedProfileSnapshot.findOne({ userId }).lean(),
    Activity.find({ userId }).sort({ createdAt: -1 }).limit(100).lean()
  ]);

  return {
    exportedAt: new Date().toISOString(),
    product: "CareerIntelix AI",
    account: user,
    resumes,
    resumeVersions,
    analyses,
    interviews,
    applications,
    jobDescriptions,
    coverLetters,
    coachThreads,
    coachMessages,
    communicationSessions,
    assistantRuns,
    codingSubmissions,
    calendarEvents,
    roadmaps,
    readinessAssessments,
    portfolios,
    githubSnapshot,
    linkedinSnapshot,
    unifiedTwinSnapshot,
    activities
  };
};

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 100);
  }

  return String(value || "")
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 100);
};
