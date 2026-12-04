import { Activity } from "../models/Activity.js";
import { Analysis } from "../models/Analysis.js";
import { CareerReadinessAssessment } from "../models/CareerReadinessAssessment.js";
import { GitHubProfileSnapshot } from "../models/GitHubProfileSnapshot.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobApplication } from "../models/JobApplication.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { LinkedInProfileSnapshot } from "../models/LinkedInProfileSnapshot.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";

const RANGE_DAYS = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  all: null
};

export const normalizeRange = (value) => {
  const key = String(value || "30d").toLowerCase();
  return Object.prototype.hasOwnProperty.call(RANGE_DAYS, key) ? key : "30d";
};

const computeStreakFromDates = (dates = []) => {
  if (!dates.length) return 0;
  const dayKeys = new Set(dates.map((d) => new Date(d).toISOString().slice(0, 10)));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const todayKey = today.toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  // Start streak from today if active today, otherwise from yesterday cleanly.
  let cursor = dayKeys.has(todayKey) ? today : dayKeys.has(yesterdayKey) ? yesterday : null;
  if (!cursor) return 0;

  let streak = 0;
  while (dayKeys.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
  }
  return streak;
};

const computeProfileCompleteness = (user, resumesCount) => {
  const profile = user?.profile || {};
  const personalization = user?.personalization || {};
  const checks = [
    Boolean(user?.name),
    Boolean(profile.headline),
    Boolean(profile.bio),
    Boolean(profile.location),
    Array.isArray(profile.skills) && profile.skills.length > 0,
    Boolean(profile.github),
    Boolean(profile.linkedin),
    Array.isArray(personalization.targetRoles) && personalization.targetRoles.length > 0,
    resumesCount > 0
  ];
  const completed = checks.filter(Boolean).length;
  return {
    percent: Math.round((completed / checks.length) * 100),
    completedFields: completed,
    totalFields: checks.length
  };
};

const daysAgo = (date) => {
  if (!date) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24)));
};

export const getDashboardStats = async (userId, { range = "30d" } = {}) => {
  const normalizedRange = normalizeRange(range);
  const daysLimit = RANGE_DAYS[normalizedRange];
  const rangeStart = daysLimit ? new Date(Date.now() - daysLimit * 24 * 60 * 60 * 1000) : null;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const twentyOneDaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000);
  twentyOneDaysAgo.setHours(0, 0, 0, 0);

  const rangeDateFilter = rangeStart ? { createdAt: { $gte: rangeStart } } : {};

  const [
    resumesCount,
    analysesCount,
    interviewsCount,
    latestResumeAnalysis,
    latestJobMatch,
    jobMatchesCount,
    coverLetterCount,
    resumeAnalyses,
    interviews,
    jobMatches,
    user,
    atsActivities,
    jobMatchActivities,
    interviewActivities,
    recentResumes,
    recentJobs,
    recentHeatmapActivities,
    allActivityDates,
    weeklyAppsCount,
    weeklyInterviewsCount,
    latestGitHub,
    latestLinkedIn,
    latestReadiness,
    activeRoadmap
  ] = await Promise.all([
    Resume.countDocuments({ userId }),
    Analysis.countDocuments({ userId }),
    InterviewSession.countDocuments({ userId }),
    Analysis.findOne({ userId, analysisType: "resume" }).sort({ createdAt: -1 }),
    Analysis.findOne({ userId, analysisType: "job-match" }).sort({ createdAt: -1 }),
    Analysis.countDocuments({ userId, analysisType: "job-match" }),
    Analysis.countDocuments({ userId, analysisType: "cover-letter" }),
    Analysis.find({ userId, analysisType: "resume", ...rangeDateFilter }).sort({ createdAt: -1 }).limit(30),
    InterviewSession.find({ userId, ...rangeDateFilter }).sort({ createdAt: -1 }).limit(30),
    Analysis.find({ userId, analysisType: "job-match", ...rangeDateFilter }).sort({ createdAt: -1 }).limit(30),
    User.findById(userId).select("name stats personalization profile goals"),
    Activity.find({ userId, type: "ATS", ...rangeDateFilter }).sort({ createdAt: -1 }).limit(20),
    Activity.find({ userId, type: "JOB_MATCH", ...rangeDateFilter }).sort({ createdAt: -1 }).limit(20),
    Activity.find({ userId, type: "INTERVIEW", ...rangeDateFilter }).sort({ createdAt: -1 }).limit(20),
    Resume.find({ userId }).sort({ updatedAt: -1 }).limit(5).select("title updatedAt createdAt"),
    JobApplication.find({ userId }).sort({ updatedAt: -1 }).limit(15).select("company role status date updatedAt createdAt"),
    Activity.find({ userId, createdAt: { $gte: twentyOneDaysAgo } }).select("createdAt"),
    Activity.find({ userId }).sort({ createdAt: -1 }).limit(365).select("createdAt").lean(),
    JobApplication.countDocuments({ userId, createdAt: { $gte: sevenDaysAgo } }),
    InterviewSession.countDocuments({ userId, createdAt: { $gte: sevenDaysAgo } }),
    GitHubProfileSnapshot.findOne({ userId }).sort({ fetchedAt: -1, createdAt: -1 }).select("username publicRepos fetchedAt createdAt").lean(),
    LinkedInProfileSnapshot.findOne({ userId }).sort({ createdAt: -1 }).select("completenessScore createdAt updatedAt").lean(),
    CareerReadinessAssessment.findOne({ userId }).sort({ createdAt: -1 }).select("overallScore insufficientEvidence evidenceCoveragePercent createdAt").lean(),
    LearningRoadmap.findOne({ userId, isActive: true }).sort({ updatedAt: -1 }).select("targetRole completionPercent updatedAt").lean()
  ]);

  const avgResumeScore = calculateAverage(
    resumeAnalyses
      .map((item) => Number(item?.result?.score))
      .filter((score) => Number.isFinite(score))
  );

  const resumeTrend = resumeAnalyses
    .map((item) => ({ date: item.createdAt, score: Number(item?.result?.score || 0) }))
    .reverse();

  const interviewTrend = interviews
    .map((session) => {
      const previousScore = Number(session.improvementLoop?.[0]?.previousScore ?? session.evaluation?.overallScore ?? 0);
      const currentScore = Number(session.evaluation?.overallScore ?? previousScore);
      return {
        sessionId: session._id,
        previousScore,
        currentScore,
        delta: Number((currentScore - previousScore).toFixed(1)),
        updatedAt: session.updatedAt
      };
    })
    .reverse();

  const averageImprovementDelta = calculateAverage(interviewTrend.map((item) => item.delta));
  const averageJobMatch = calculateAverage(
    jobMatches
      .map((item) => Number(item?.result?.match_percentage))
      .filter((score) => Number.isFinite(score))
  );

  const jobMatchTrend = jobMatches
    .map((item) => ({ date: item.createdAt, score: Number(item?.result?.match_percentage || 0) }))
    .reverse();

  const smartSuggestions = buildSmartSuggestions({
    avgResumeScore,
    averageJobMatch,
    interviewsCount,
    jobMatchActivities,
    personalization: user?.personalization || {}
  });

  const recentAnalyses = await Analysis.find({ userId, ...rangeDateFilter })
    .sort({ createdAt: -1 })
    .limit(10)
    .select("analysisType result createdAt");

  const recentInterviews = interviews.slice(0, 10).map((session) => ({
    sessionId: session._id,
    score: session.evaluation?.overallScore ?? null,
    role: session.role || "",
    mode: session.interviewMode || "behavioral",
    improvementCount: session.improvementLoop?.length || 0,
    updatedAt: session.updatedAt
  }));

  const activityHeatmap = buildActivityHeatmap(recentHeatmapActivities, twentyOneDaysAgo);
  const bestResumeScore = Math.max(0, ...resumeAnalyses.map((item) => Number(item?.result?.score || 0)));
  const badges = buildRealBadges({
    resumesCount,
    bestResumeScore,
    interviewsCount,
    jobMatchesCount,
    averageImprovementDelta,
    coverLetterCount
  });
  const recentActivityFeed = buildRecentActivityFeed({
    recentResumes,
    recentAnalyses,
    interviews,
    recentJobs
  });
  const notifications = buildRealNotifications({ recentActivityFeed, recentJobs });
  const streakDays = computeStreakFromDates(allActivityDates.map((a) => a.createdAt));
  const profileCompleteness = computeProfileCompleteness(user, resumesCount);

  const goals = {
    weeklyApplicationsTarget: user?.goals?.weeklyApplicationsTarget ?? 5,
    weeklyInterviewsTarget: user?.goals?.weeklyInterviewsTarget ?? 2,
    targetReadinessScore: user?.goals?.targetReadinessScore ?? 80,
    targetRole: user?.goals?.targetRole || user?.personalization?.targetRoles?.[0] || ""
  };

  const goalProgress = {
    weeklyApplicationsCount: weeklyAppsCount,
    weeklyInterviewsCount: weeklyInterviewsCount,
    applicationsPercent: goals.weeklyApplicationsTarget
      ? Math.min(100, Math.round((weeklyAppsCount / goals.weeklyApplicationsTarget) * 100))
      : 100,
    interviewsPercent: goals.weeklyInterviewsTarget
      ? Math.min(100, Math.round((weeklyInterviewsCount / goals.weeklyInterviewsTarget) * 100))
      : 100
  };

  const ecosystemFreshness = {
    github: latestGitHub
      ? {
          connected: true,
          username: latestGitHub.username,
          publicRepos: latestGitHub.publicRepos ?? 0,
          daysOld: daysAgo(latestGitHub.fetchedAt || latestGitHub.createdAt),
          stale: (daysAgo(latestGitHub.fetchedAt || latestGitHub.createdAt) ?? 0) >= 14
        }
      : { connected: false },
    linkedin: latestLinkedIn
      ? {
          connected: true,
          completenessScore: latestLinkedIn.completenessScore ?? null,
          daysOld: daysAgo(latestLinkedIn.updatedAt || latestLinkedIn.createdAt),
          stale: (daysAgo(latestLinkedIn.updatedAt || latestLinkedIn.createdAt) ?? 0) >= 30
        }
      : { connected: false },
    readiness: latestReadiness
      ? {
          available: true,
          overallScore: latestReadiness.overallScore ?? null,
          insufficientEvidence: Boolean(latestReadiness.insufficientEvidence),
          evidenceCoveragePercent: latestReadiness.evidenceCoveragePercent ?? 0,
          daysOld: daysAgo(latestReadiness.createdAt)
        }
      : { available: false },
    roadmap: activeRoadmap
      ? {
          active: true,
          targetRole: activeRoadmap.targetRole || "",
          completionPercent: activeRoadmap.completionPercent ?? 0
        }
      : { active: false }
  };

  const nextBestActions = buildNextBestActions({
    resumesCount,
    latestResumeScore: latestResumeAnalysis?.result?.score ?? null,
    jobMatchesCount,
    interviewsCount,
    ecosystemFreshness,
    profileCompleteness
  });

  const pipelineSummary = ["saved", "applied", "interview", "offer", "rejected"].reduce((acc, stage) => {
    acc[stage] = (recentJobs || []).filter((j) => j.status === stage).length;
    return acc;
  }, {});

  return {
    range: normalizedRange,
    resumesCount,
    analysesCount,
    jobMatchesCount,
    interviewsCount,
    streakDays,
    profileCompleteness,
    goals,
    goalProgress,
    ecosystemFreshness,
    pipelineSummary,
    nextBestActions,
    userStats: user?.stats || {
      totalResumes: resumesCount,
      avgATSScore: avgResumeScore,
      interviewsTaken: interviewsCount
    },
    latestResumeScore: latestResumeAnalysis?.result?.score ?? null,
    latestJobMatch: latestJobMatch?.result?.match_percentage ?? null,
    averageJobMatch,
    avgResumeScore,
    averageImprovementDelta,
    resumeTrend,
    jobMatchTrend,
    interviewTrend,
    smartSuggestions,
    recentActivityFeed,
    notifications,
    history: {
      recentAnalyses,
      recentInterviews,
      atsHistory: atsActivities,
      jobMatchHistory: jobMatchActivities,
      interviewHistory: interviewActivities,
      activityHeatmap,
      badges,
      coverLetterCount
    }
  };
};

export const updateDashboardGoals = async (userId, payload = {}) => {
  const nextGoals = {};
  if (payload.weeklyApplicationsTarget != null) {
    const val = Math.round(Number(payload.weeklyApplicationsTarget));
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      throw Object.assign(new Error("weeklyApplicationsTarget must be between 0 and 100"), { statusCode: 400 });
    }
    nextGoals["goals.weeklyApplicationsTarget"] = val;
  }
  if (payload.weeklyInterviewsTarget != null) {
    const val = Math.round(Number(payload.weeklyInterviewsTarget));
    if (!Number.isFinite(val) || val < 0 || val > 50) {
      throw Object.assign(new Error("weeklyInterviewsTarget must be between 0 and 50"), { statusCode: 400 });
    }
    nextGoals["goals.weeklyInterviewsTarget"] = val;
  }
  if (payload.targetReadinessScore != null) {
    const val = Math.round(Number(payload.targetReadinessScore));
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      throw Object.assign(new Error("targetReadinessScore must be between 0 and 100"), { statusCode: 400 });
    }
    nextGoals["goals.targetReadinessScore"] = val;
  }
  if (payload.targetRole !== undefined) {
    nextGoals["goals.targetRole"] = String(payload.targetRole || "").trim().slice(0, 120);
  }

  const user = await User.findByIdAndUpdate(userId, { $set: nextGoals }, { new: true }).select("goals personalization");
  if (!user) throw Object.assign(new Error("User not found"), { statusCode: 404 });

  return {
    weeklyApplicationsTarget: user.goals?.weeklyApplicationsTarget ?? 5,
    weeklyInterviewsTarget: user.goals?.weeklyInterviewsTarget ?? 2,
    targetReadinessScore: user.goals?.targetReadinessScore ?? 80,
    targetRole: user.goals?.targetRole || user.personalization?.targetRoles?.[0] || ""
  };
};

const buildNextBestActions = ({
  resumesCount,
  latestResumeScore,
  jobMatchesCount,
  interviewsCount,
  ecosystemFreshness,
  profileCompleteness
}) => {
  const actions = [];
  if (resumesCount === 0) {
    actions.push({
      id: "action-upload-resume",
      title: "Upload or build your base resume",
      detail: "Unlock ATS scanning, job match matrices, and tailored mock interviews.",
      to: "/resume-upload",
      priority: "critical"
    });
  } else if (latestResumeScore !== null && latestResumeScore < 75) {
    actions.push({
      id: "action-improve-ats",
      title: `Strengthen resume structure (${latestResumeScore}% ATS)`,
      detail: "Refine bullet impact metrics and fill critical sections in Resume Studio.",
      to: "/builder",
      priority: "high"
    });
  }

  if (jobMatchesCount === 0) {
    actions.push({
      id: "action-job-match",
      title: "Run a target Job Description match",
      detail: "Identify missing required skills and auto-build a focused learning roadmap.",
      to: "/job-match",
      priority: "high"
    });
  }

  if (!ecosystemFreshness.github?.connected || ecosystemFreshness.github?.stale) {
    actions.push({
      id: "action-github",
      title: ecosystemFreshness.github?.connected ? "Refresh GitHub snapshot" : "Sync public GitHub portfolio",
      detail: "Include public repository languages and documentation evidence in Career Twin.",
      to: "/github",
      priority: "medium"
    });
  }

  if (interviewsCount === 0) {
    actions.push({
      id: "action-interview",
      title: "Complete first mock interview session",
      detail: "Generate deterministic baseline communication & technical evaluation metrics.",
      to: "/interview",
      priority: "medium"
    });
  }

  if (!ecosystemFreshness.readiness?.available) {
    actions.push({
      id: "action-readiness",
      title: "Generate Career Readiness Assessment",
      detail: "Inspect cross-platform strength coverage and transparent missing signals.",
      to: "/readiness",
      priority: "medium"
    });
  }

  if (profileCompleteness.percent < 70) {
    actions.push({
      id: "action-profile",
      title: `Complete profile details (${profileCompleteness.percent}%)`,
      detail: "Add target roles, skills, and links so recommendations stay personalized.",
      to: "/profile",
      priority: "low"
    });
  }

  return actions.slice(0, 5);
};

const buildActivityHeatmap = (activities, startDate) => {
  const countsByDay = new Map();
  for (const item of activities || []) {
    const key = new Date(item.createdAt).toISOString().slice(0, 10);
    countsByDay.set(key, (countsByDay.get(key) || 0) + 1);
  }

  return Array.from({ length: 21 }).map((_, idx) => {
    const day = new Date(startDate.getTime() + idx * 24 * 60 * 60 * 1000);
    const key = day.toISOString().slice(0, 10);
    const count = countsByDay.get(key) || 0;
    return {
      id: key,
      date: key,
      count,
      intensity: Math.min(10, count * 2)
    };
  });
};

const buildRealBadges = ({ resumesCount, bestResumeScore, interviewsCount, jobMatchesCount, averageImprovementDelta, coverLetterCount }) => {
  const badges = [];
  if (resumesCount >= 1) {
    badges.push({ id: "first-resume", title: "Resume Indexed", detail: `${resumesCount} resume(s) saved in workspace` });
  }
  if (bestResumeScore >= 80) {
    badges.push({ id: "ats-80", title: "ATS Score >= 80%", detail: `Peak verified scan: ${bestResumeScore}%` });
  }
  if (jobMatchesCount >= 1) {
    badges.push({ id: "job-match", title: "Target Role Matched", detail: `${jobMatchesCount} job match evaluation(s) completed` });
  }
  if (interviewsCount >= 1) {
    badges.push({ id: "interview-active", title: "Mock Interview Practice", detail: `${interviewsCount} interview session(s) recorded` });
  }
  if (averageImprovementDelta > 0) {
    badges.push({ id: "interview-growth", title: "Score Improvement", detail: `Average +${averageImprovementDelta} pts on re-evaluation` });
  }
  if (coverLetterCount >= 1) {
    badges.push({ id: "cover-letter", title: "Tailored Outreach", detail: `${coverLetterCount} cover letter(s) generated` });
  }
  return badges;
};

const buildRecentActivityFeed = ({ recentResumes, recentAnalyses, interviews, recentJobs }) => {
  const events = [];

  for (const resume of recentResumes || []) {
    events.push({
      id: `resume-${resume._id}`,
      type: "resume",
      title: `Updated resume "${resume.title || "Untitled"}"`,
      detail: "Saved in Resume Studio",
      timestamp: resume.updatedAt || resume.createdAt
    });
  }

  for (const analysis of recentAnalyses || []) {
    if (analysis.analysisType === "resume") {
      events.push({
        id: `analysis-${analysis._id}`,
        type: "ats",
        title: `ATS analysis completed (${analysis.result?.score ?? "—"}%)`,
        detail: "Deterministic ATS diagnostic report",
        timestamp: analysis.createdAt
      });
    } else if (analysis.analysisType === "job-match") {
      events.push({
        id: `analysis-${analysis._id}`,
        type: "job",
        title: `Job match evaluation (${analysis.result?.match_percentage ?? "—"}%)`,
        detail: `${(analysis.result?.missing_skills || []).length} skill gap(s) highlighted`,
        timestamp: analysis.createdAt
      });
    }
  }

  for (const session of (interviews || []).slice(0, 5)) {
    events.push({
      id: `interview-${session._id}`,
      type: "interview",
      title: session.evaluation?.overallScore != null
        ? `Mock interview evaluated (${session.evaluation.overallScore}/10)`
        : "Mock interview session created",
      detail: session.role ? `${session.role}${session.company ? ` @ ${session.company}` : ""}` : "Interview practice",
      timestamp: session.updatedAt
    });
  }

  for (const job of recentJobs || []) {
    events.push({
      id: `job-${job._id}`,
      type: "job",
      title: `Job application: ${job.role}`,
      detail: `${job.company} · Status: ${job.status}`,
      timestamp: job.updatedAt || job.date
    });
  }

  return events
    .filter((item) => item.timestamp)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8);
};

const buildRealNotifications = ({ recentActivityFeed, recentJobs }) => {
  const notifications = [];

  for (const job of recentJobs || []) {
    const ageDays = Math.floor((Date.now() - new Date(job.date).getTime()) / (1000 * 60 * 60 * 24));
    if (job.status === "applied" && ageDays >= 7) {
      notifications.push({
        id: `followup-${job._id}`,
        title: `Follow-up due for ${job.role} at ${job.company}`,
        timestamp: job.updatedAt || job.date,
        type: "job",
        unread: true
      });
    }
  }

  for (const item of (recentActivityFeed || []).slice(0, 5)) {
    notifications.push({
      id: `notif-${item.id}`,
      title: item.title,
      timestamp: item.timestamp,
      type: item.type,
      unread: false
    });
  }

  return notifications.slice(0, 6);
};

const calculateAverage = (values) => {
  if (!values.length) {
    return 0;
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return Number((total / values.length).toFixed(1));
};

const buildSmartSuggestions = ({ avgResumeScore, averageJobMatch, interviewsCount, jobMatchActivities, personalization }) => {
  const suggestions = [];

  if (avgResumeScore < 70) {
    suggestions.push("Improve ATS score by strengthening summary and measurable impact bullets.");
  }

  if (averageJobMatch < 65) {
    suggestions.push("Focus on role-specific skill alignment before applying.");
  }

  if (interviewsCount < 3) {
    suggestions.push("Take at least 3 mock interviews this week to improve confidence.");
  }

  const missingSkillFrequency = new Map();
  for (const item of jobMatchActivities || []) {
    const missing = Array.isArray(item?.data?.missing_skills) ? item.data.missing_skills : [];
    for (const skill of missing) {
      const key = String(skill).trim();
      if (!key) continue;
      missingSkillFrequency.set(key, (missingSkillFrequency.get(key) || 0) + 1);
    }
  }

  const topMissingSkill = [...missingSkillFrequency.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (topMissingSkill) {
    suggestions.push(`You should learn ${topMissingSkill} next based on recent job matches.`);
  }

  const preferredRole = Array.isArray(personalization?.targetRoles) ? personalization.targetRoles[0] : "";
  if (preferredRole) {
    suggestions.push(`Tailor your next resume version for ${preferredRole} role keywords and impact statements.`);
  }

  return suggestions.slice(0, 5);
};
