import { CareerReadinessAssessment } from "../models/CareerReadinessAssessment.js";
import { GitHubProfileSnapshot } from "../models/GitHubProfileSnapshot.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { LinkedInProfileSnapshot } from "../models/LinkedInProfileSnapshot.js";
import { Resume } from "../models/Resume.js";
import { UnifiedProfileSnapshot } from "../models/UnifiedProfileSnapshot.js";
import { User } from "../models/User.js";
import { extractSkills, getSkillCategory, matchSkills, normalizeSkill } from "../utils/skillDictionary.js";
import { collectResumeSkills, flattenResumeText } from "./atsEngine.js";

const EVIDENCE_PRIORITY = {
  "repository-supported": 4,
  "interview-assessed": 4,
  "learning-milestone": 3,
  "resume-reported": 2,
  "profile-reported": 2,
  "self-declared": 1
};

const addSkillObservation = (graphMap, rawSkill, { sourceType, reference, observedAt }) => {
  const canonical = normalizeSkill(rawSkill) || "";
  if (!canonical) return;

  if (!graphMap.has(canonical)) {
    graphMap.set(canonical, {
      skill: canonical,
      category: getSkillCategory(canonical),
      sources: new Set(),
      evidenceReferences: [],
      lastObservedAt: null
    });
  }

  const entry = graphMap.get(canonical);
  entry.sources.add(sourceType);
  if (reference && !entry.evidenceReferences.some((r) => r.reference === reference && r.sourceType === sourceType)) {
    entry.evidenceReferences.push({
      sourceType,
      reference: String(reference).slice(0, 140)
    });
  }

  if (observedAt) {
    const dt = new Date(observedAt);
    if (!Number.isNaN(dt.getTime()) && (!entry.lastObservedAt || dt > entry.lastObservedAt)) {
      entry.lastObservedAt = dt;
    }
  }
};

const classifyEvidenceStrength = (sourcesSet, userConfirmed) => {
  const sources = [...sourcesSet];
  const hasIndependentProof =
    sources.includes("repository-supported") ||
    sources.includes("interview-assessed") ||
    sources.includes("learning-milestone");
  if (sources.length >= 2 && hasIndependentProof) return "multi-source-evidenced";
  if (hasIndependentProof) return "project-or-practice-backed";
  if (sources.length >= 2) return "cross-reported";
  if (sources.includes("resume-reported") || sources.includes("profile-reported")) return "single-source-reported";
  return userConfirmed ? "user-confirmed-declared" : "self-declared";
};

export const getUnifiedIntelligence = async (userId) => {
  const [user, resumes, githubSnap, linkedinSnap, jobDescriptions, interviews, activeRoadmap, readinessDocs, unifiedPrefs] =
    await Promise.all([
      User.findById(userId).select("name personalization profile updatedAt"),
      Resume.find({ userId }).sort({ updatedAt: -1 }),
      GitHubProfileSnapshot.findOne({ userId }),
      LinkedInProfileSnapshot.findOne({ userId }),
      JobDescription.find({ userId }).sort({ createdAt: -1 }).limit(3),
      InterviewSession.find({ userId }).sort({ updatedAt: -1 }).limit(10),
      LearningRoadmap.findOne({ userId, isActive: true }).sort({ createdAt: -1 }),
      CareerReadinessAssessment.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      UnifiedProfileSnapshot.findOne({ userId })
    ]);

  if (!user) {
    throw Object.assign(new Error("User not found"), { statusCode: 404 });
  }

  const confirmedSet = new Set((unifiedPrefs?.confirmedSkills || []).map((s) => s.toLowerCase()));
  const suppressedSet = new Set((unifiedPrefs?.suppressedSkills || []).map((s) => s.toLowerCase()));
  const graphMap = new Map();

  // 1. Self-declared profile & focus skills
  for (const s of [...(user.profile?.skills || []), ...(user.personalization?.focusSkills || [])]) {
    addSkillObservation(graphMap, s, {
      sourceType: "self-declared",
      reference: "User Profile / Focus Skills",
      observedAt: user.updatedAt
    });
  }

  // 2. Resume-reported skills
  const primaryResume = resumes[0] || null;
  for (const resume of resumes.slice(0, 5)) {
    const resumeObj = resume.toObject();
    const collected = collectResumeSkills(resumeObj);
    for (const s of collected) {
      addSkillObservation(graphMap, s, {
        sourceType: "resume-reported",
        reference: `Resume: ${resume.title || "Untitled"}`,
        observedAt: resume.updatedAt || resume.createdAt
      });
    }
  }

  // 3. GitHub repository-supported skills
  if (githubSnap) {
    for (const ev of githubSnap.skillEvidence || []) {
      addSkillObservation(graphMap, ev.skill, {
        sourceType: "repository-supported",
        reference: `GitHub: ${ev.repository} (${ev.evidenceType})`,
        observedAt: ev.observedAt || githubSnap.lastRefreshedAt
      });
    }
  }

  // 4. LinkedIn profile-reported skills
  if (linkedinSnap) {
    const liSkills = [
      ...(linkedinSnap.skills || []),
      ...extractSkills([linkedinSnap.headline, linkedinSnap.about].filter(Boolean).join("\n"))
    ];
    for (const s of liSkills) {
      addSkillObservation(graphMap, s, {
        sourceType: "profile-reported",
        reference: `LinkedIn (${linkedinSnap.sourceType})`,
        observedAt: linkedinSnap.lastUpdatedAt
      });
    }
  }

  // 5. Interview-assessed signals (questions from sessions scoring >= 6/10)
  for (const session of interviews) {
    if (session.evaluation?.overallScore != null && Number(session.evaluation.overallScore) >= 6) {
      const ivText = [...(session.questions || []), session.role || ""].join("\n");
      for (const s of extractSkills(ivText)) {
        addSkillObservation(graphMap, s, {
          sourceType: "interview-assessed",
          reference: `Interview (${session.role || "General"}, ${session.evaluation.overallScore}/10)`,
          observedAt: session.updatedAt
        });
      }
    }
  }

  // 6. Learning milestone completions
  if (activeRoadmap) {
    for (const m of activeRoadmap.milestones || []) {
      if (m.status === "completed") {
        addSkillObservation(graphMap, m.skill, {
          sourceType: "learning-milestone",
          reference: `Completed Roadmap Milestone (${activeRoadmap.targetRole || "Target Role"})`,
          observedAt: m.completedAt || activeRoadmap.updatedAt
        });
      }
    }
  }

  const canonicalSkillGraph = [...graphMap.values()]
    .map((item) => {
      const userConfirmed = confirmedSet.has(item.skill.toLowerCase());
      const strength = classifyEvidenceStrength(item.sources, userConfirmed);
      const maxWeight = Math.max(0, ...[...item.sources].map((src) => EVIDENCE_PRIORITY[src] || 1));
      return {
        skill: item.skill,
        category: item.category,
        sources: [...item.sources],
        evidenceReferences: item.evidenceReferences.slice(0, 6),
        evidenceStrength: strength,
        priorityScore: maxWeight * 10 + item.sources.size,
        lastObservedAt: item.lastObservedAt ? item.lastObservedAt.toISOString() : null,
        userConfirmed,
        verificationNote: "Observed evidence does not guarantee production mastery."
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || a.skill.localeCompare(b.skill));

  // Cross-Platform Consistency & Review Suggestions
  const multiSourceSkills = canonicalSkillGraph.filter((s) => s.sources.length >= 2).map((s) => s.skill);
  const claimedWithoutProjectEvidence = canonicalSkillGraph
    .filter(
      (s) =>
        (s.sources.includes("resume-reported") || s.sources.includes("profile-reported") || s.sources.includes("self-declared")) &&
        !s.sources.includes("repository-supported") &&
        !s.sources.includes("learning-milestone")
    )
    .map((s) => s.skill)
    .slice(0, 12);

  const reviewSuggestions = [];
  const availableSources = {
    resume: resumes.length > 0,
    github: Boolean(githubSnap),
    linkedin: Boolean(linkedinSnap),
    interviews: interviews.some((s) => s.evaluation?.overallScore != null),
    roadmap: Boolean(activeRoadmap)
  };
  const connectedProfileCount = [availableSources.resume, availableSources.github, availableSources.linkedin].filter(Boolean).length;

  if (githubSnap) {
    const emptyDescRepos = (githubSnap.repositories || []).filter((r) => !r.fork && !r.description?.trim());
    if (emptyDescRepos.length) {
      reviewSuggestions.push({
        type: "github_documentation",
        severity: "info",
        message: `${emptyDescRepos.length} original GitHub repository(ies) lack descriptions (e.g., ${emptyDescRepos.slice(0, 2).map((r) => r.name).join(", ")}). Adding clear summaries improves evidence extraction.`
      });
    }
    const ageMs = githubSnap.lastRefreshedAt ? Date.now() - new Date(githubSnap.lastRefreshedAt).getTime() : 0;
    if (ageMs > 7 * 24 * 60 * 60 * 1000) {
      reviewSuggestions.push({
        type: "stale_snapshot",
        severity: "info",
        message: "Your GitHub snapshot is more than 7 days old. Refresh it if you recently pushed new work."
      });
    }
  }

  if (linkedinSnap && primaryResume) {
    const overlap = linkedinSnap.assessment?.resumeConsistency;
    if (overlap?.available && overlap.missingOnLinkedIn?.length) {
      reviewSuggestions.push({
        type: "cross_platform_alignment",
        severity: "review",
        message: `Consider reviewing whether skills in your resume (${overlap.missingOnLinkedIn.slice(0, 5).join(", ")}) should also be listed on LinkedIn.`
      });
    }
    if (overlap?.available && overlap.missingOnResume?.length) {
      reviewSuggestions.push({
        type: "cross_platform_alignment",
        severity: "review",
        message: `Your LinkedIn profile highlights skills absent from your latest resume (${overlap.missingOnResume.slice(0, 5).join(", ")}).`
      });
    }
  }

  if (claimedWithoutProjectEvidence.length && availableSources.github) {
    reviewSuggestions.push({
      type: "evidence_opportunity",
      severity: "review",
      message: `Skills listed on your profile/resume without observed public GitHub repos: ${claimedWithoutProjectEvidence.slice(0, 5).join(", ")}. (Work may live in private repos or coursework.)`
    });
  }

  // Target Role Alignment check across unified skill graph
  const targetRole = user.personalization?.targetRoles?.[0] || jobDescriptions[0]?.parsed?.title || "";
  const latestJd = jobDescriptions[0] || null;
  let targetAlignment = {
    targetRole,
    requiredSkillsMatched: [],
    requiredSkillsMissing: [],
    coveragePercent: null
  };

  const allUnifiedSkills = canonicalSkillGraph.map((s) => s.skill);
  const targetReqSkills = latestJd?.parsed?.requiredSkills?.length
    ? latestJd.parsed.requiredSkills
    : user.personalization?.focusSkills || [];

  if (targetReqSkills.length) {
    const matchedRes = matchSkills(targetReqSkills, allUnifiedSkills);
    targetAlignment = {
      targetRole: targetRole || "Target Focus Stack",
      requiredSkillsMatched: matchedRes.matched,
      requiredSkillsMissing: matchedRes.missing,
      coveragePercent: Math.round((matchedRes.matched.length / targetReqSkills.length) * 100)
    };
  }

  const filteredGraph = canonicalSkillGraph.filter((entry) => !suppressedSet.has(entry.skill.toLowerCase()));

  const confidenceBreakdown = filteredGraph.reduce((acc, item) => {
    acc[item.evidenceStrength] = (acc[item.evidenceStrength] || 0) + 1;
    return acc;
  }, {});

  const timeline = [
    ...resumes.slice(0, 4).map((r) => ({
      id: `res-${r._id}`,
      type: "resume",
      title: `Resume updated: ${r.title || "Untitled"}`,
      date: r.updatedAt || r.createdAt
    })),
    ...(githubSnap
      ? [
          {
            id: `gh-${githubSnap._id}`,
            type: "github",
            title: `GitHub @${githubSnap.username} synced (${githubSnap.repositories?.length || 0} repos)`,
            date: githubSnap.lastRefreshedAt || githubSnap.createdAt
          }
        ]
      : []),
    ...(linkedinSnap
      ? [
          {
            id: `li-${linkedinSnap._id}`,
            type: "linkedin",
            title: `LinkedIn audit (${linkedinSnap.sourceType || "import"})`,
            date: linkedinSnap.lastUpdatedAt || linkedinSnap.createdAt
          }
        ]
      : []),
    ...interviews.slice(0, 4).map((i) => ({
      id: `int-${i._id}`,
      type: "interview",
      title: `Mock interview (${i.interviewMode || "behavioral"})${i.evaluation?.overallScore != null ? ` · ${i.evaluation.overallScore}/10` : ""}`,
      date: i.updatedAt || i.createdAt
    })),
    ...(readinessDocs || []).map((rd) => ({
      id: `rd-${rd._id}`,
      type: "readiness",
      title: rd.insufficientEvidence
        ? "Readiness evaluated (sparse signals)"
        : `Readiness benchmark: ${rd.overallScore ?? 0}%`,
      date: rd.createdAt
    }))
  ]
    .filter((item) => item.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 14);

  return {
    availableSources,
    connectedProfileCount,
    evidenceCoverageNote:
      connectedProfileCount < 3
        ? `Analyzing ${connectedProfileCount} of 3 primary profile sources (Resume, GitHub, LinkedIn). Unconnected optional platforms do not indicate weak ability.`
        : "All 3 primary profile sources (Resume, GitHub, LinkedIn) are connected.",
    canonicalSkillGraph: filteredGraph,
    confidenceBreakdown,
    timeline,
    memoryNotes: (unifiedPrefs?.memoryNotes || []).map((n) => ({
      id: String(n._id),
      label: n.label,
      value: n.value,
      updatedAt: n.updatedAt
    })),
    suppressedSkills: unifiedPrefs?.suppressedSkills || [],
    summary: {
      totalUniqueSkills: filteredGraph.length,
      multiSourceCount: multiSourceSkills.length,
      multiSourceSkills,
      claimedWithoutProjectEvidence,
      confirmedCount: filteredGraph.filter((s) => s.userConfirmed).length,
      primaryResumeTitle: primaryResume?.title || null,
      primaryResumeSkillsCount: primaryResume ? collectResumeSkills(primaryResume.toObject()).length : 0,
      githubReposCount: githubSnap?.repositories?.length || 0,
      linkedinCompleteness: linkedinSnap?.assessment?.internalCompletenessScore ?? null
    },
    targetAlignment,
    reviewSuggestions,
    sourcesDetail: {
      resume: primaryResume
        ? {
            id: primaryResume._id,
            title: primaryResume.title,
            wordCount: flattenResumeText(primaryResume.toObject()).split(/\s+/).filter(Boolean).length,
            updatedAt: primaryResume.updatedAt
          }
        : null,
      github: githubSnap
        ? {
            username: githubSnap.username,
            profileUrl: githubSnap.profileUrl,
            analyzedReposCount: githubSnap.intelligenceSummary?.analyzedReposCount ?? 0,
            documentationScore: githubSnap.intelligenceSummary?.documentationScore ?? 0,
            engineeringActivityScore: githubSnap.intelligenceSummary?.engineeringActivityScore ?? 0,
            lastRefreshedAt: githubSnap.lastRefreshedAt
          }
        : null,
      linkedin: linkedinSnap
        ? {
            headline: linkedinSnap.headline,
            sourceType: linkedinSnap.sourceType,
            internalCompletenessScore: linkedinSnap.assessment?.internalCompletenessScore ?? 0,
            lastUpdatedAt: linkedinSnap.lastUpdatedAt
          }
        : null
    }
  };
};

export const confirmUnifiedSkill = async (userId, { skill, confirmed = true }) => {
  const canonical = normalizeSkill(skill) || String(skill || "").trim();
  if (!canonical) {
    throw Object.assign(new Error("Valid skill name is required"), { statusCode: 400 });
  }

  const doc =
    (await UnifiedProfileSnapshot.findOne({ userId })) ||
    new UnifiedProfileSnapshot({ userId, confirmedSkills: [] });

  const next = new Set(doc.confirmedSkills || []);
  if (confirmed) {
    next.add(canonical);
  } else {
    for (const existing of [...next]) {
      if (existing.toLowerCase() === canonical.toLowerCase()) next.delete(existing);
    }
  }

  doc.confirmedSkills = [...next];
  doc.lastComputedAt = new Date();
  await doc.save();

  return { skill: canonical, confirmed: Boolean(confirmed), confirmedSkills: doc.confirmedSkills };
};

export const updateCareerTwinMemory = async (userId, { memoryNotes, suppressSkill, restoreSkill } = {}) => {
  const doc =
    (await UnifiedProfileSnapshot.findOne({ userId })) ||
    new UnifiedProfileSnapshot({ userId, confirmedSkills: [], suppressedSkills: [], memoryNotes: [] });

  if (Array.isArray(memoryNotes)) {
    doc.memoryNotes = memoryNotes
      .map((n) => ({
        label: String(n?.label || "").trim().slice(0, 80),
        value: String(n?.value || "").trim().slice(0, 500),
        updatedAt: new Date()
      }))
      .filter((n) => n.label && n.value)
      .slice(0, 30);
  }

  if (suppressSkill) {
    const target = normalizeSkill(suppressSkill) || String(suppressSkill).trim();
    if (target) {
      const set = new Set(doc.suppressedSkills || []);
      set.add(target);
      doc.suppressedSkills = [...set].slice(0, 60);
    }
  }

  if (restoreSkill) {
    const clean = String(restoreSkill).trim().toLowerCase();
    doc.suppressedSkills = (doc.suppressedSkills || []).filter((s) => s.toLowerCase() !== clean);
  }

  doc.lastComputedAt = new Date();
  await doc.save();

  return {
    memoryNotes: (doc.memoryNotes || []).map((n) => ({
      id: String(n._id),
      label: n.label,
      value: n.value,
      updatedAt: n.updatedAt
    })),
    suppressedSkills: doc.suppressedSkills || []
  };
};

export const resetCareerTwinMemory = async (userId, { scope = "all" } = {}) => {
  const doc = await UnifiedProfileSnapshot.findOne({ userId });
  if (!doc) return { reset: true, scope };

  if (scope === "memory" || scope === "all") doc.memoryNotes = [];
  if (scope === "confirmed" || scope === "all") doc.confirmedSkills = [];
  if (scope === "suppressed" || scope === "all") doc.suppressedSkills = [];
  doc.lastComputedAt = new Date();
  await doc.save();
  return { reset: true, scope };
};
