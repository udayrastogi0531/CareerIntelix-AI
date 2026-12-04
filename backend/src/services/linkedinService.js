import { LinkedInProfileSnapshot } from "../models/LinkedInProfileSnapshot.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";
import { extractSkills, matchSkills, normalizeSkill } from "../utils/skillDictionary.js";
import { sanitizeExternalUrl } from "../utils/urlValidator.js";
import { analyzeLinkedInProfileWithAI } from "./aiService.js";
import { extractDocumentText, PDF_MIME } from "./documentParser.js";

const LINKEDIN_SECTION_HEADERS = {
  summary: /^(about|summary|profile summary)$/i,
  experience: /^(experience|work experience|professional experience)$/i,
  education: /^(education|academic background)$/i,
  skills: /^(skills|top skills|technical skills)$/i,
  certifications: /^(certifications|licenses\s*&\s*certifications|licenses and certifications)$/i,
  projects: /^(projects|featured projects)$/i,
  achievements: /^(honors-awards|honors & awards|awards|achievements)$/i
};

const classifySectionHeading = (line) => {
  const clean = String(line || "").trim().replace(/:$/, "");
  for (const [key, pattern] of Object.entries(LINKEDIN_SECTION_HEADERS)) {
    if (pattern.test(clean)) return key;
  }
  return null;
};

export const parseLinkedInRawText = (rawText) => {
  const text = String(rawText || "").replace(/\r/g, "\n").trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  const sections = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    projects: [],
    achievements: []
  };

  let current = "header";
  for (const line of lines) {
    const detected = classifySectionHeading(line);
    if (detected) {
      current = detected;
      continue;
    }
    sections[current].push(line);
  }

  // Headline heuristic: look at header lines (skipping plain Contact/Page 1 of N metadata)
  const cleanHeader = sections.header.filter(
    (line) => !/^page\s+\d+\s+of\s+\d+$/i.test(line) && !/^contact$/i.test(line) && !/@/.test(line) && !/linkedin\.com/i.test(line)
  );
  const headline = cleanHeader.length >= 2 ? cleanHeader[1].slice(0, 220) : (cleanHeader[0] || "").slice(0, 220);

  const about = sections.summary.join(" ").slice(0, 3000);
  const extractedSkills = extractSkills(
    [sections.skills.join(", "), about, sections.experience.join("\n"), sections.projects.join("\n")].join("\n")
  );
  const explicitSkills = sections.skills
    .join(",")
    .split(/[,•|·]/)
    .map((item) => normalizeSkill(item) || item.trim())
    .filter((item) => item.length > 1 && item.length <= 50);

  const skills = [...new Set([...explicitSkills, ...extractedSkills])].slice(0, 60);

  const experience = chunkLinesToEntries(sections.experience, 12).map((block) => ({
    title: block[0] || "",
    company: block[1] || "",
    period: block.find((l) => /(19|20)\d{2}|present/i.test(l)) || "",
    description: block.slice(1).join(" ").slice(0, 600)
  }));

  const education = chunkLinesToEntries(sections.education, 8).map((block) => ({
    institution: block[0] || "",
    degree: block[1] || "",
    period: block.find((l) => /(19|20)\d{2}/.test(l)) || ""
  }));

  return {
    headline,
    about,
    experience,
    education,
    skills,
    certifications: sections.certifications.slice(0, 20),
    projects: sections.projects.slice(0, 15),
    achievements: sections.achievements.slice(0, 15),
    rawExcerpt: text.slice(0, 25000)
  };
};

const chunkLinesToEntries = (lines = [], maxEntries = 10) => {
  if (!lines.length) return [];
  const entries = [];
  let current = [];

  for (const line of lines) {
    const startsNew =
      current.length >= 4 ||
      (current.length >= 2 && /^(19|20)\d{2}\s*[-–]/.test(current[current.length - 1]));
    if (startsNew && current.length) {
      entries.push(current);
      current = [];
    }
    current.push(line);
  }
  if (current.length) entries.push(current);
  return entries.slice(0, maxEntries);
};

export const evaluateLinkedInProfile = ({ profile, latestResume, targetRoles = [] }) => {
  const checks = [
    { key: "headline", label: "Professional Headline", weight: 15, present: Boolean(String(profile.headline || "").trim().length >= 8) },
    { key: "about", label: "About / Summary", weight: 20, present: Boolean(String(profile.about || "").trim().length >= 40) },
    { key: "experience", label: "Work / Project Experience", weight: 25, present: Array.isArray(profile.experience) && profile.experience.length > 0 },
    { key: "education", label: "Education", weight: 10, present: Array.isArray(profile.education) && profile.education.length > 0 },
    { key: "skills", label: "Verified Technical Skills (5+)", weight: 15, present: Array.isArray(profile.skills) && profile.skills.length >= 5 },
    { key: "certifications", label: "Certifications", weight: 8, present: Array.isArray(profile.certifications) && profile.certifications.length > 0 },
    {
      key: "projects_or_achievements",
      label: "Projects or Achievements",
      weight: 7,
      present:
        (Array.isArray(profile.projects) && profile.projects.length > 0) ||
        (Array.isArray(profile.achievements) && profile.achievements.length > 0)
    }
  ];

  const internalCompletenessScore = checks.reduce((sum, item) => sum + (item.present ? item.weight : 0), 0);
  const missingSections = checks.filter((c) => !c.present).map((c) => c.label);

  // Target role alignment check
  const roleTokens = (targetRoles || [])
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((w) => w.length > 2);
  const corpus = `${profile.headline} ${profile.about} ${(profile.skills || []).join(" ")}`.toLowerCase();
  const roleHits = roleTokens.filter((token) => corpus.includes(token)).length;
  const targetRoleAlignment = roleTokens.length
    ? Math.min(100, Math.round((roleHits / roleTokens.length) * 100))
    : internalCompletenessScore;

  // Resume cross-platform consistency check
  let resumeConsistency = {
    available: false,
    score: null,
    overlappingSkills: [],
    missingOnLinkedIn: [],
    missingOnResume: [],
    notes: []
  };

  if (latestResume) {
    const resumeSkills = [
      ...(latestResume.skills || []),
      ...extractSkills([latestResume.summary, latestResume.parsedText].filter(Boolean).join("\n"))
    ];
    const linkedinSkills = profile.skills || [];

    const onBoth = matchSkills(resumeSkills, linkedinSkills);
    const reverse = matchSkills(linkedinSkills, resumeSkills);
    const unionCount = new Set([...resumeSkills, ...linkedinSkills].map((s) => s.toLowerCase())).size;
    const overlapScore = unionCount ? Math.round((onBoth.matched.length / unionCount) * 100) : 0;

    const notes = [];
    if (onBoth.missing.length) {
      notes.push(`Consider adding resume skill(s) to LinkedIn: ${onBoth.missing.slice(0, 6).join(", ")}.`);
    }
    if (reverse.missing.length) {
      notes.push(`LinkedIn lists skill(s) absent from your active resume: ${reverse.missing.slice(0, 6).join(", ")}.`);
    }
    if (!notes.length && onBoth.matched.length) {
      notes.push("Headline, About, and skills align closely with your active resume.");
    }

    resumeConsistency = {
      available: true,
      resumeTitle: latestResume.title,
      score: overlapScore,
      overlappingSkills: [...new Set(onBoth.matched)],
      missingOnLinkedIn: [...new Set(onBoth.missing)].slice(0, 12),
      missingOnResume: [...new Set(reverse.missing)].slice(0, 12),
      notes
    };
  }

  const suggestions = [];
  if (missingSections.length) {
    suggestions.push(`Populate missing profile sections: ${missingSections.join(", ")}.`);
  }
  if ((profile.skills || []).length < 5) {
    suggestions.push("Add at least 5 canonical domain skills across Headline, About, and Skills.");
  }
  if ((profile.about || "").length < 80) {
    suggestions.push("Expand your About section with domain focus, stack specialization, and measurable outcomes.");
  }

  return {
    internalCompletenessScore,
    label: "Internal Profile Assessment (not an official LinkedIn score)",
    targetRoleAlignment,
    missingSections,
    checks,
    resumeConsistency,
    suggestions
  };
};

const normalizeStructuredPayload = (payload = {}) => {
  const normalizeList = (val) =>
    Array.isArray(val)
      ? val.map((item) => String(item || "").trim()).filter(Boolean)
      : String(val || "")
          .split(/\n|,/)
          .map((item) => item.trim())
          .filter(Boolean);

  return {
    headline: String(payload.headline || "").trim().slice(0, 240),
    about: String(payload.about || "").trim().slice(0, 3000),
    experience: Array.isArray(payload.experience) ? payload.experience.slice(0, 20) : [],
    education: Array.isArray(payload.education) ? payload.education.slice(0, 10) : [],
    skills: normalizeList(payload.skills).slice(0, 60),
    certifications: normalizeList(payload.certifications).slice(0, 25),
    projects: normalizeList(payload.projects).slice(0, 20),
    achievements: normalizeList(payload.achievements).slice(0, 20),
    rawExcerpt: String(payload.rawText || "").slice(0, 25000)
  };
};

export const importLinkedInPdfProfile = async (
  userId,
  file,
  { profileUrl = "", consentAccepted = false, useAI = true } = {}
) => {
  if (!consentAccepted) {
    throw Object.assign(
      new Error("User consent acknowledgement is required to import and store LinkedIn profile data."),
      { statusCode: 400, code: "CONSENT_REQUIRED" }
    );
  }

  const parsedDoc = await extractDocumentText(file, { ocr: true });
  if (!parsedDoc?.text) {
    throw Object.assign(new Error("Could not extract readable text from uploaded LinkedIn PDF."), {
      statusCode: 422,
      code: "DOCUMENT_NO_TEXT"
    });
  }

  const structured = parseLinkedInRawText(parsedDoc.text);
  return persistAndAssessLinkedInProfile(userId, {
    structured,
    profileUrl,
    consentAccepted: true,
    sourceType: "pdf",
    filename: file.originalname || "linkedin-profile.pdf",
    ocrUsed: Boolean(parsedDoc.ocr),
    useAI
  });
};

export const analyzeLinkedInInput = async (userId, payload = {}) => {
  const { consentAccepted, profileUrl = "", rawText = "", structured: structuredInput, useAI = true } = payload;

  if (!consentAccepted) {
    throw Object.assign(
      new Error("Explicit authorization consent is required before saving or analyzing LinkedIn profile data."),
      { statusCode: 400, code: "CONSENT_REQUIRED" }
    );
  }

  const safeUrl = sanitizeExternalUrl(profileUrl, { fieldName: "profileUrl" });
  if (safeUrl && !rawText.trim() && !structuredInput) {
    throw Object.assign(
      new Error("A LinkedIn URL alone cannot be analyzed without unauthorized scraping. Upload your LinkedIn 'Save to PDF' export or paste/enter profile content."),
      { statusCode: 400, code: "LINKEDIN_URL_ONLY_UNSUPPORTED" }
    );
  }

  const hasRawText = Boolean(String(rawText || "").trim().length >= 30);
  const structured = hasRawText
    ? parseLinkedInRawText(rawText)
    : normalizeStructuredPayload(structuredInput || payload);

  const hasMeaningfulContent = Boolean(
    structured.headline ||
    structured.about ||
    structured.skills.length ||
    structured.experience.length
  );
  if (!hasMeaningfulContent) {
    throw Object.assign(
      new Error("Provide LinkedIn profile text, headline/about/skills fields, or upload a LinkedIn PDF export."),
      { statusCode: 400, code: "EMPTY_LINKEDIN_INPUT" }
    );
  }

  return persistAndAssessLinkedInProfile(userId, {
    structured,
    profileUrl: safeUrl,
    consentAccepted: true,
    sourceType: hasRawText ? "text" : "structured",
    filename: "",
    ocrUsed: false,
    useAI: useAI !== false
  });
};

export const updateLinkedInStructuredProfile = async (userId, payload = {}) => {
  const existing = await LinkedInProfileSnapshot.findOne({ userId });
  if (!existing) {
    throw Object.assign(new Error("No LinkedIn profile snapshot exists yet."), {
      statusCode: 404,
      code: "LINKEDIN_NOT_FOUND"
    });
  }

  const merged = {
    headline: payload.headline !== undefined ? String(payload.headline || "").trim() : existing.headline,
    about: payload.about !== undefined ? String(payload.about || "").trim() : existing.about,
    experience: payload.experience !== undefined ? payload.experience : existing.experience,
    education: payload.education !== undefined ? payload.education : existing.education,
    skills: payload.skills !== undefined ? normalizeStructuredPayload({ skills: payload.skills }).skills : existing.skills,
    certifications:
      payload.certifications !== undefined
        ? normalizeStructuredPayload({ certifications: payload.certifications }).certifications
        : existing.certifications,
    projects:
      payload.projects !== undefined
        ? normalizeStructuredPayload({ projects: payload.projects }).projects
        : existing.projects,
    achievements:
      payload.achievements !== undefined
        ? normalizeStructuredPayload({ achievements: payload.achievements }).achievements
        : existing.achievements,
    rawExcerpt: existing.rawExcerpt
  };

  const safeUrl =
    payload.profileUrl !== undefined
      ? sanitizeExternalUrl(payload.profileUrl, { fieldName: "profileUrl" })
      : existing.profileUrl;

  return persistAndAssessLinkedInProfile(userId, {
    structured: merged,
    profileUrl: safeUrl,
    consentAccepted: existing.consentAccepted,
    sourceType: "structured",
    filename: existing.provenance?.filename || "",
    ocrUsed: Boolean(existing.provenance?.ocrUsed),
    useAI: payload.useAI === true
  });
};

const persistAndAssessLinkedInProfile = async (
  userId,
  { structured, profileUrl, consentAccepted, sourceType, filename, ocrUsed, useAI }
) => {
  const safeUrl = sanitizeExternalUrl(profileUrl, { fieldName: "profileUrl" });
  const [user, latestResume] = await Promise.all([
    User.findById(userId).select("personalization profile"),
    Resume.findOne({ userId }).sort({ updatedAt: -1 })
  ]);

  const targetRoles = user?.personalization?.targetRoles || [];
  const assessment = evaluateLinkedInProfile({
    profile: structured,
    latestResume,
    targetRoles
  });

  let aiRecommendations = { available: false };
  if (useAI !== false) {
    try {
      const aiData = await analyzeLinkedInProfileWithAI({
        profile: structured,
        assessment,
        targetRoles
      });
      aiRecommendations = { available: true, ...aiData };
    } catch (error) {
      aiRecommendations = {
        available: false,
        code: error?.code || "AI_PROVIDER_FAILED",
        message: error?.message || "AI profile suggestions unavailable."
      };
    }
  }

  const now = new Date();
  const snapshot = await LinkedInProfileSnapshot.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        profileUrl: safeUrl,
        consentAccepted: Boolean(consentAccepted),
        sourceType,
        headline: structured.headline,
        about: structured.about,
        experience: structured.experience,
        education: structured.education,
        skills: structured.skills,
        certifications: structured.certifications,
        projects: structured.projects,
        achievements: structured.achievements,
        rawExcerpt: structured.rawExcerpt,
        extractedEvidence: {
          skillsCount: structured.skills.length,
          experienceCount: structured.experience.length,
          missingSections: assessment.missingSections
        },
        assessment,
        aiRecommendations,
        provenance: {
          sourceType,
          filename,
          ocrUsed,
          analyzedAt: now
        },
        lastUpdatedAt: now
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (user && safeUrl && !user.profile?.linkedin) {
    user.profile.linkedin = safeUrl;
    await user.save();
  }

  return snapshot;
};

export const getLinkedInProfile = async (userId) => {
  return LinkedInProfileSnapshot.findOne({ userId });
};

export const deleteLinkedInProfile = async (userId) => {
  const deleted = await LinkedInProfileSnapshot.findOneAndDelete({ userId });
  if (!deleted) {
    throw Object.assign(new Error("No LinkedIn snapshot found for this account."), {
      statusCode: 404,
      code: "LINKEDIN_NOT_FOUND"
    });
  }
  return { deleted: true };
};

export const LINKEDIN_PDF_MIME = PDF_MIME;
