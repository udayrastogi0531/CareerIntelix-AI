import { Analysis } from "../models/Analysis.js";
import { CareerReadinessAssessment } from "../models/CareerReadinessAssessment.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";
import { explainReadinessWithAI } from "./aiService.js";
import { computeAtsScore } from "./atsEngine.js";
import { getUnifiedIntelligence } from "./intelligenceService.js";
import { computeJobMatch } from "./jobMatchEngine.js";

export const READINESS_CONFIG_VERSION = "readiness-v1.0.0";

export const DEFAULT_READINESS_WEIGHTS = {
  resume_quality: 0.2,
  job_compatibility: 0.25,
  technical_skill_coverage: 0.2,
  project_evidence: 0.15,
  professional_profile_completeness: 0.1,
  interview_performance: 0.1
};

export const computeDeterministicReadiness = ({
  latestResume,
  latestResumeAnalysis,
  latestJobMatch,
  latestJd,
  intelligence,
  evaluatedInterviews = [],
  userProfile,
  activeRoadmap,
  weights = DEFAULT_READINESS_WEIGHTS
}) => {
  const dimensions = [];
  const excludedDimensions = [];

  // 1. Resume Quality (0..100 or null)
  let resumeScore = null;
  let resumeEvidenceDetail = "";
  if (latestResumeAnalysis?.result?.score != null) {
    resumeScore = Math.max(0, Math.min(100, Math.round(Number(latestResumeAnalysis.result.score))));
    resumeEvidenceDetail = `Latest persisted ATS analysis (${resumeScore}%) on "${latestResume?.title || "Resume"}".`;
  } else if (latestResume) {
    const resumeObj = typeof latestResume.toObject === "function" ? latestResume.toObject() : latestResume;
    const computed = computeAtsScore({ resume: resumeObj, parsedJob: latestJd?.parsed || null });
    resumeScore = Math.max(0, Math.min(100, Math.round(computed.score)));
    resumeEvidenceDetail = `Deterministic ATS evaluation (${resumeScore}%) on "${latestResume.title || "Resume"}".`;
  }

  if (resumeScore != null) {
    dimensions.push({ key: "resume_quality", label: "Resume Quality", score: resumeScore, weight: weights.resume_quality, detail: resumeEvidenceDetail });
  } else {
    excludedDimensions.push({ key: "resume_quality", label: "Resume Quality", reason: "No resume uploaded or created yet." });
  }

  // 2. Job Compatibility (0..100 or null)
  let jobScore = null;
  let jobDetail = "";
  if (latestJobMatch?.result?.match_percentage != null) {
    jobScore = Math.max(0, Math.min(100, Math.round(Number(latestJobMatch.result.match_percentage))));
    jobDetail = `Latest job match score (${jobScore}%).`;
  } else if (latestResume && latestJd) {
    const match = computeJobMatch({ resume: latestResume.toObject(), jobDescription: latestJd.rawText, parsedJob: latestJd.parsed });
    jobScore = Math.max(0, Math.min(100, Math.round(match.match_percentage)));
    jobDetail = `Computed job compatibility (${jobScore}%) against saved JD "${latestJd.title || "Target Role"}".`;
  }

  if (jobScore != null) {
    dimensions.push({ key: "job_compatibility", label: "Target-Job Compatibility", score: jobScore, weight: weights.job_compatibility, detail: jobDetail });
  } else {
    excludedDimensions.push({ key: "job_compatibility", label: "Target-Job Compatibility", reason: "No target job description analyzed yet." });
  }

  // 3. Technical Skill Coverage (0..100 or null)
  const targetCoverage = intelligence?.targetAlignment?.coveragePercent;
  const totalUnifiedSkills = intelligence?.summary?.totalUniqueSkills || 0;
  if (targetCoverage != null) {
    dimensions.push({
      key: "technical_skill_coverage",
      label: "Technical Skill Coverage",
      score: targetCoverage,
      weight: weights.technical_skill_coverage,
      detail: `Covers ${intelligence.targetAlignment.requiredSkillsMatched.length} of ${
        intelligence.targetAlignment.requiredSkillsMatched.length + intelligence.targetAlignment.requiredSkillsMissing.length
      } required/focus skills across unified sources.`
    });
  } else if (totalUnifiedSkills > 0) {
    const fallbackCoverage = Math.min(100, Math.round((totalUnifiedSkills / 12) * 100));
    dimensions.push({
      key: "technical_skill_coverage",
      label: "Technical Skill Coverage",
      score: fallbackCoverage,
      weight: weights.technical_skill_coverage,
      detail: `${totalUnifiedSkills} canonical technical skills evidenced across profile sources (add a Target Role/JD for targeted ratio).`
    });
  } else {
    excludedDimensions.push({ key: "technical_skill_coverage", label: "Technical Skill Coverage", reason: "No skill evidence available across resume, GitHub, LinkedIn, or profile." });
  }

  // 4. Project Evidence (0..100 or null)
  const resumeProjectsCount = latestResume?.projects?.length || 0;
  const githubSummary = intelligence?.sourcesDetail?.github;
  if (resumeProjectsCount > 0 || githubSummary) {
    const resumeProjScore = resumeProjectsCount ? Math.min(100, resumeProjectsCount * 30 + 25) : 0;
    const githubScore = githubSummary ? Number(githubSummary.engineeringActivityScore || 0) : 0;
    const score = githubSummary && resumeProjectsCount
      ? Math.round(resumeProjScore * 0.45 + githubScore * 0.55)
      : githubSummary
        ? githubScore
        : resumeProjScore;
    dimensions.push({
      key: "project_evidence",
      label: "Project & Repository Evidence",
      score: Math.max(0, Math.min(100, score)),
      weight: weights.project_evidence,
      detail: `${resumeProjectsCount} resume project(s)${githubSummary ? ` + ${githubSummary.analyzedReposCount} public GitHub repo(s)` : ""}.`
    });
  } else {
    excludedDimensions.push({ key: "project_evidence", label: "Project & Repository Evidence", reason: "No resume projects or GitHub repositories linked." });
  }

  // 5. Professional Profile Completeness (0..100 or null)
  const linkedInCompleteness = intelligence?.sourcesDetail?.linkedin?.internalCompletenessScore;
  const profileChecks = [
    Boolean(userProfile?.profile?.headline),
    Boolean(userProfile?.profile?.bio),
    Boolean((userProfile?.personalization?.targetRoles || []).length),
    Boolean((userProfile?.personalization?.focusSkills || []).length),
    Boolean(githubSummary),
    linkedInCompleteness != null
  ];
  const hasAnyProfileInfo = profileChecks.some(Boolean);
  if (hasAnyProfileInfo) {
    const baseProfileScore = Math.round((profileChecks.filter(Boolean).length / profileChecks.length) * 100);
    const score = linkedInCompleteness != null
      ? Math.round(baseProfileScore * 0.5 + linkedInCompleteness * 0.5)
      : baseProfileScore;
    dimensions.push({
      key: "professional_profile_completeness",
      label: "Profile Completeness",
      score,
      weight: weights.professional_profile_completeness,
      detail: `Connected ${intelligence?.connectedProfileCount || 0}/3 primary platforms plus career personalization.`
    });
  } else {
    excludedDimensions.push({ key: "professional_profile_completeness", label: "Profile Completeness", reason: "Profile personalization, LinkedIn, and GitHub not yet populated." });
  }

  // 6. Interview Performance (0..100 or null) — strictly derived from evaluated sessions
  const evalScores = (evaluatedInterviews || [])
    .map((s) => Number(s?.evaluation?.overallScore))
    .filter((n) => Number.isFinite(n));

  if (evalScores.length > 0) {
    const avg10 = evalScores.reduce((sum, s) => sum + s, 0) / evalScores.length;
    const roadmapBonus = activeRoadmap?.completionPercent ? Math.min(5, Math.round(activeRoadmap.completionPercent * 0.05)) : 0;
    const score = Math.min(100, Math.round(avg10 * 10 + roadmapBonus));
    dimensions.push({
      key: "interview_performance",
      label: "Interview Readiness Performance",
      score,
      weight: weights.interview_performance,
      detail: `Average ${avg10.toFixed(1)}/10 across ${evalScores.length} evaluated mock interview(s).`
    });
  } else {
    excludedDimensions.push({ key: "interview_performance", label: "Interview Readiness Performance", reason: "No evaluated mock interview sessions recorded yet (excluded rather than defaulted)." });
  }

  const totalDimensions = 6;
  const evidenceCoveragePercent = Math.round((dimensions.length / totalDimensions) * 100);

  if (dimensions.length < 2) {
    return {
      scoringConfigVersion: READINESS_CONFIG_VERSION,
      overallScore: null,
      insufficientEvidence: true,
      insufficientEvidenceReason: "Insufficient evidence to compute a reliable Career Readiness score. Add at least two evidence signals (e.g., upload/build a resume, analyze a job description, link GitHub, import LinkedIn, or complete a mock interview).",
      evidenceCoveragePercent,
      dimensions,
      excludedDimensions,
      weightsConfigured: weights,
      weightsApplied: {},
      disclaimer: "Preparation indicator only — not a hiring probability or guarantee. Weights reflect engineering assumptions, not empirically calibrated recruitment probabilities."
    };
  }

  const activeWeightSum = dimensions.reduce((sum, d) => sum + d.weight, 0);
  const weightsApplied = {};
  let weightedSum = 0;

  for (const dim of dimensions) {
    const normalizedW = dim.weight / (activeWeightSum || 1);
    dim.normalizedWeight = Number(normalizedW.toFixed(4));
    weightsApplied[dim.key] = dim.normalizedWeight;
    weightedSum += dim.score * normalizedW;
  }

  return {
    scoringConfigVersion: READINESS_CONFIG_VERSION,
    overallScore: Math.max(0, Math.min(100, Math.round(weightedSum))),
    insufficientEvidence: false,
    insufficientEvidenceReason: "",
    evidenceCoveragePercent,
    dimensions,
    excludedDimensions,
    weightsConfigured: weights,
    weightsApplied,
    disclaimer: "Preparation indicator only — not a hiring probability or guarantee. Weights reflect transparent engineering assumptions; excluded dimensions are renormalized cleanly."
  };
};

export const assessCareerReadiness = async (userId, { useAI = true } = {}) => {
  const [user, latestResume, latestResumeAnalysis, latestJobMatch, latestJd, interviews, activeRoadmap, intelligence] =
    await Promise.all([
      User.findById(userId).select("personalization profile"),
      Resume.findOne({ userId }).sort({ updatedAt: -1 }),
      Analysis.findOne({ userId, analysisType: "resume" }).sort({ createdAt: -1 }),
      Analysis.findOne({ userId, analysisType: "job-match" }).sort({ createdAt: -1 }),
      JobDescription.findOne({ userId }).sort({ createdAt: -1 }),
      InterviewSession.find({ userId, "evaluation.overallScore": { $ne: null } }).sort({ updatedAt: -1 }).limit(10),
      LearningRoadmap.findOne({ userId, isActive: true }).sort({ createdAt: -1 }),
      getUnifiedIntelligence(userId)
    ]);

  const targetRole = user?.personalization?.targetRoles?.[0] || latestJd?.parsed?.title || "General Software Engineering";
  const deterministic = computeDeterministicReadiness({
    latestResume,
    latestResumeAnalysis,
    latestJobMatch,
    latestJd,
    intelligence,
    evaluatedInterviews: interviews,
    userProfile: user,
    activeRoadmap
  });

  let aiExplanation = { available: false };
  if (useAI !== false && !deterministic.insufficientEvidence) {
    try {
      const explained = await explainReadinessWithAI({
        assessment: {
          targetRole,
          overallScore: deterministic.overallScore,
          evidenceCoveragePercent: deterministic.evidenceCoveragePercent,
          dimensions: deterministic.dimensions,
          excludedDimensions: deterministic.excludedDimensions
        }
      });
      aiExplanation = { available: true, ...explained };
    } catch (error) {
      aiExplanation = {
        available: false,
        code: error?.code || "AI_PROVIDER_FAILED",
        message: error?.message || "AI explanation unavailable."
      };
    }
  }

  const record = await CareerReadinessAssessment.create({
    userId,
    targetRole,
    ...deterministic,
    inputProvenance: {
      resumeId: latestResume?._id ? String(latestResume._id) : null,
      jobDescriptionId: latestJd?._id ? String(latestJd._id) : null,
      evaluatedInterviewsCount: interviews.length,
      availableSources: intelligence.availableSources
    },
    aiExplanation
  });

  return record;
};

export const getReadinessSummary = async (userId) => {
  const history = await CareerReadinessAssessment.find({ userId }).sort({ createdAt: -1 }).limit(12);
  let latest = history[0] || null;
  if (!latest) {
    // Compute initial deterministic readiness without incurring external LLM cost on plain GET
    latest = await assessCareerReadiness(userId, { useAI: false });
  }
  return { latest, history: history.length ? history : [latest] };
};
