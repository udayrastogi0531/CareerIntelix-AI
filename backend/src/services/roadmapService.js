import { InterviewSession } from "../models/InterviewSession.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";
import { extractSkills, getSkillCategory } from "../utils/skillDictionary.js";
import { buildSkillGapRoadmapWithAI } from "./aiService.js";
import { getUnifiedIntelligence } from "./intelligenceService.js";
import { PROJECT_IDEAS, RESOURCE_LIBRARY, computeJobMatch } from "./jobMatchEngine.js";

const TIMELINES_BY_CATEGORY = {
  language: "4-6 weeks",
  frontend: "3-5 weeks",
  backend: "3-5 weeks",
  database: "2-4 weeks",
  cloud: "4-6 weeks",
  devops: "3-5 weeks",
  ai: "6-10 weeks",
  data: "4-6 weeks",
  testing: "2-3 weeks",
  design: "3-4 weeks",
  product: "3-4 weeks",
  other: "3-5 weeks"
};

const HOURS_BY_PRIORITY = {
  critical: 20,
  high: 16,
  medium: 12,
  low: 8
};

const isSafeCuratedUrl = (url) => {
  try {
    const parsed = new URL(String(url || "").trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

export const generateLearningRoadmap = async (
  userId,
  { targetRole: explicitRole, jobDescriptionId, availableHoursPerWeek = 8, useAI = true } = {}
) => {
  const [user, latestResume, requestedJd, latestJd, previousActive, intelligence, recentInterviews] = await Promise.all([
    User.findById(userId).select("personalization"),
    Resume.findOne({ userId }).sort({ updatedAt: -1 }),
    jobDescriptionId ? JobDescription.findOne({ _id: jobDescriptionId, userId }) : null,
    JobDescription.findOne({ userId }).sort({ createdAt: -1 }),
    LearningRoadmap.findOne({ userId, isActive: true }).sort({ version: -1 }),
    getUnifiedIntelligence(userId),
    InterviewSession.find({ userId, $or: [{ state: "COMPLETED" }, { "evaluation.overallScore": { $exists: true } }] })
      .sort({ createdAt: -1 })
      .limit(3)
  ]);

  const jd = requestedJd || latestJd || null;
  const targetRole =
    String(explicitRole || "").trim() ||
    jd?.parsed?.title ||
    user?.personalization?.targetRoles?.[0] ||
    "Software Engineering Readiness";
  const experienceLevel = user?.personalization?.experienceLevel || "junior";
  const safeHours = Math.max(2, Math.min(40, Number(availableHoursPerWeek) || 8));

  // Build map of previous progress keyed by canonical lowercase skill so regeneration never erases progress!
  const previousBySkill = new Map();
  if (previousActive) {
    for (const m of previousActive.milestones || []) {
      previousBySkill.set(String(m.skill || "").toLowerCase(), m);
    }
  }

  let candidateGaps = [];
  if (latestResume && jd) {
    const match = computeJobMatch({ resume: latestResume.toObject(), jobDescription: jd.rawText, parsedJob: jd.parsed });
    candidateGaps = [
      ...(match.missing_skills || []).map((skill) => ({ skill, priority: "critical", linkedSource: "jd_gap" })),
      ...(match.preferred_gaps || []).map((skill) => ({ skill, priority: "medium", linkedSource: "jd_gap" }))
    ];
  }

  for (const session of recentInterviews || []) {
    const weakEval = (session.evaluation?.perQuestion || [])
      .filter((a) => Number(a.score) < 6)
      .map((a) => `${a.question} ${(a.improvements || []).join(" ")}`);
    const weakTurns = (session.turns || [])
      .filter((t) => Number(t.rubricScore) < 6)
      .map((t) => `${t.question} ${(t.improvements || []).join(" ")}`);
    const weakText = [...weakEval, ...weakTurns, ...(session.evaluation?.improvements || [])].join(" ");
    for (const skill of extractSkills(weakText)) {
      if (!candidateGaps.some((g) => g.skill.toLowerCase() === skill.toLowerCase())) {
        candidateGaps.push({ skill, priority: "high", linkedSource: "interview_gap" });
      }
    }
  }

  // Also include missing skills from Unified Profile target alignment
  for (const skill of intelligence?.targetAlignment?.requiredSkillsMissing || []) {
    if (!candidateGaps.some((g) => g.skill.toLowerCase() === skill.toLowerCase())) {
      candidateGaps.push({ skill, priority: "high", linkedSource: "profile_gap" });
    }
  }

  // Fallback to focus skills if no JD gaps exist yet
  if (!candidateGaps.length) {
    const fallbackSkills = [
      ...(user?.personalization?.focusSkills || []),
      "Testing",
      "Docker",
      "System Design"
    ];
    for (const s of fallbackSkills) {
      if (!candidateGaps.some((g) => g.skill.toLowerCase() === s.toLowerCase())) {
        candidateGaps.push({ skill: s, priority: "medium", linkedSource: "focus_skill" });
      }
    }
  }

  const boundedGaps = candidateGaps.slice(0, 10);
  let aiEnrichment = { available: false };
  const aiAdviceBySkill = new Map();

  if (useAI !== false && boundedGaps.length) {
    try {
      const aiResult = await buildSkillGapRoadmapWithAI({
        missingSkills: boundedGaps.map((g) => g.skill),
        resume: latestResume ? latestResume.toObject() : { summary: `Target Role: ${targetRole}`, skills: [] }
      });
      aiEnrichment = {
        available: true,
        next_best_skill: aiResult.next_best_skill || boundedGaps[0]?.skill || ""
      };
      for (const item of aiResult.roadmap || []) {
        aiAdviceBySkill.set(item.skill.toLowerCase(), item);
      }
    } catch (error) {
      aiEnrichment = {
        available: false,
        code: error?.code || "AI_PROVIDER_FAILED",
        message: error?.message || "AI enrichment unavailable; deterministic curated roadmap preserved."
      };
    }
  }

  const evidenceLookup = new Map(
    (intelligence?.canonicalSkillGraph || []).map((entry) => [entry.skill.toLowerCase(), entry])
  );

  const milestones = boundedGaps.map(({ skill, priority, linkedSource = "jd_gap" }) => {
    const key = skill.toLowerCase();
    const prev = previousBySkill.get(key);
    const existingEvidence = evidenceLookup.get(key);
    const category = getSkillCategory(skill);
    const knownResources = RESOURCE_LIBRARY[skill] || [];
    const curatedUrl = knownResources[0] || "";
    const aiItem = aiAdviceBySkill.get(key);
    const safeAiResource = (aiItem?.resources || []).find((r) => isSafeCuratedUrl(r) && knownResources.includes(r)) || "";
    const resourceUrl = curatedUrl || safeAiResource;

    const estimatedHours = HOURS_BY_PRIORITY[priority] || 12;
    const weeksApprox = Math.max(1, Math.ceil(estimatedHours / safeHours));
    const timeline = aiItem?.timeline || TIMELINES_BY_CATEGORY[category] || `${weeksApprox} weeks`;

    return {
      skill,
      priority,
      currentEvidence: existingEvidence
        ? `Observed in: ${existingEvidence.sources.join(", ")}`
        : "Not yet evidenced in resume, GitHub, or LinkedIn",
      objective: `Build verified hands-on fluency in ${skill} aligned to ${targetRole}.`,
      recommendedResource: resourceUrl,
      resourceTitle: resourceUrl ? `Official ${skill} Documentation` : `No external URL verified — focus on guided project practice`,
      practicalExercise: `Complete a focused exercise demonstrating core ${skill} concepts in code or architecture notes.`,
      miniProject: PROJECT_IDEAS[skill] || `Build a scoped mini-project applying ${skill} with automated tests and a clear README.`,
      checklist: [
        `Review official documentation / core principles for ${skill}`,
        `Implement a focused exercise using ${skill}`,
        `Document work and link project evidence in Resume / GitHub`
      ],
      estimatedHours,
      timeline,
      completionCriteria: `Working repository, exercise, or documented proof confirming ${skill} application.`,
      status: prev?.status || "not_started",
      userConfirmed: Boolean(prev?.userConfirmed),
      evidenceNote: prev?.evidenceNote || "",
      completedAt: prev?.completedAt || null,
      linkedSource,
      quizResults: Array.isArray(prev?.quizResults) ? prev.quizResults : []
    };
  });

  if (previousActive) {
    await LearningRoadmap.updateMany({ userId, isActive: true }, { $set: { isActive: false } });
  }

  const completedCount = milestones.filter((m) => m.status === "completed").length;
  const completionPercent = milestones.length ? Math.round((completedCount / milestones.length) * 100) : 0;

  const roadmap = await LearningRoadmap.create({
    userId,
    targetRole,
    jobDescriptionId: jd?._id || null,
    version: (previousActive?.version || 0) + 1,
    isActive: true,
    availableHoursPerWeek: safeHours,
    experienceLevel,
    milestones,
    completionPercent,
    sourceSummary: {
      jdTitle: jd?.title || "",
      resumeTitle: latestResume?.title || "",
      preservedCompletedCount: completedCount
    },
    aiEnrichment
  });

  return roadmap;
};

export const listLearningRoadmaps = async (userId) => {
  const [active, history] = await Promise.all([
    LearningRoadmap.findOne({ userId, isActive: true }).sort({ createdAt: -1 }),
    LearningRoadmap.find({ userId }).sort({ createdAt: -1 }).limit(10)
  ]);
  return { active, history };
};

export const updateMilestoneProgress = async (
  userId,
  roadmapId,
  milestoneId,
  { status, userConfirmed, evidenceNote } = {}
) => {
  const roadmap = await LearningRoadmap.findOne({ _id: roadmapId, userId });
  if (!roadmap) {
    throw Object.assign(new Error("Learning roadmap not found"), { statusCode: 404 });
  }

  const milestone = roadmap.milestones.id(milestoneId);
  if (!milestone) {
    throw Object.assign(new Error("Milestone not found"), { statusCode: 404 });
  }

  if (status !== undefined) {
    if (!["not_started", "in_progress", "completed"].includes(status)) {
      throw Object.assign(new Error("Invalid milestone status"), { statusCode: 400 });
    }
    milestone.status = status;
    milestone.completedAt = status === "completed" ? milestone.completedAt || new Date() : null;
  }

  if (userConfirmed !== undefined) {
    milestone.userConfirmed = Boolean(userConfirmed);
  }
  if (evidenceNote !== undefined) {
    milestone.evidenceNote = String(evidenceNote || "").trim().slice(0, 1000);
  }

  const completedCount = roadmap.milestones.filter((m) => m.status === "completed").length;
  roadmap.completionPercent = roadmap.milestones.length
    ? Math.round((completedCount / roadmap.milestones.length) * 100)
    : 0;

  await roadmap.save();
  return roadmap;
};

const buildQuizQuestionsForSkill = (skill = "Engineering") => {
  const category = getSkillCategory(skill);
  return [
    {
      id: "q1",
      prompt: `What proves production-grade readiness in ${skill} (${category}) on an engineering portfolio?`,
      options: [
        "Listing the keyword alone in the resume header",
        `Shipping a tested implementation using ${skill} with clear architecture and error handling`,
        "Forking a public tutorial repository without edits",
        "Reading documentation without hands-on implementation"
      ],
      correctIndex: 1,
      explanation: `Real verification requires applied implementation, automated tests, and documented trade-offs using ${skill}.`
    },
    {
      id: "q2",
      prompt: `When preparing for interviews around ${skill}, how should you frame your project experience?`,
      options: [
        "Explain the problem, trade-offs evaluated, architecture choices, and observed outcome",
        "Recite library API syntax from memory without context",
        "Fabricate benchmark metrics to sound impressive",
        "Avoid discussing failure modes or constraints"
      ],
      correctIndex: 0,
      explanation: "Strong technical answers pair concrete design trade-offs with honest, measurable project outcomes."
    },
    {
      id: "q3",
      prompt: `Which habit prevents regressions when integrating ${skill} into team repositories?`,
      options: [
        "Skipping input validation and automated checks",
        "Committing credentials directly into source control",
        "Writing repeatable unit/integration tests and verifying edge cases cleanly",
        "Disabling error handling to hide warnings"
      ],
      correctIndex: 2,
      explanation: "Automated verification tests and strict secret/validation hygiene ensure reliable delivery."
    }
  ];
};

export const getMilestoneQuiz = async (userId, roadmapId, milestoneId) => {
  const roadmap = await LearningRoadmap.findOne({ _id: roadmapId, userId });
  if (!roadmap) {
    throw Object.assign(new Error("Learning roadmap not found"), { statusCode: 404 });
  }
  const milestone = roadmap.milestones.id(milestoneId);
  if (!milestone) {
    throw Object.assign(new Error("Milestone not found"), { statusCode: 404 });
  }
  const questions = buildQuizQuestionsForSkill(milestone.skill).map(({ id, prompt, options }) => ({
    id,
    prompt,
    options
  }));
  return {
    roadmapId: String(roadmap._id),
    milestoneId: String(milestone._id),
    skill: milestone.skill,
    questions
  };
};

export const submitMilestoneQuiz = async (userId, roadmapId, milestoneId, answers = {}) => {
  const roadmap = await LearningRoadmap.findOne({ _id: roadmapId, userId });
  if (!roadmap) {
    throw Object.assign(new Error("Learning roadmap not found"), { statusCode: 404 });
  }
  const milestone = roadmap.milestones.id(milestoneId);
  if (!milestone) {
    throw Object.assign(new Error("Milestone not found"), { statusCode: 404 });
  }

  const bank = buildQuizQuestionsForSkill(milestone.skill);
  const details = bank.map((q) => {
    const selected = Number(answers?.[q.id] ?? -1);
    const correct = selected === q.correctIndex;
    return {
      id: q.id,
      correct,
      selectedIndex: selected,
      correctIndex: q.correctIndex,
      explanation: q.explanation
    };
  });

  const correctCount = details.filter((d) => d.correct).length;
  const scorePercent = Math.round((correctCount / bank.length) * 100);
  const passed = scorePercent >= 66;

  milestone.quizResults.push({
    scorePercent,
    totalQuestions: bank.length,
    passed,
    completedAt: new Date()
  });

  if (milestone.status === "not_started") {
    milestone.status = "in_progress";
  }

  await roadmap.save();
  return {
    roadmap,
    quizOutcome: {
      skill: milestone.skill,
      scorePercent,
      passed,
      correctCount,
      totalQuestions: bank.length,
      details
    }
  };
};
