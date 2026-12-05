import { Analysis } from "../models/Analysis.js";
import { CoverLetter } from "../models/CoverLetter.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { JobDescription } from "../models/JobDescription.js";
import { Resume } from "../models/Resume.js";
import { ResumeVersion } from "../models/ResumeVersion.js";
import { normalizeSkill } from "../utils/skillDictionary.js";
import { recomputeUserStats } from "./activityService.js";
import { buildLatexFromResume, sanitizeDesignSettings } from "./latexTemplates.js";
import { createResumeVersion } from "./resumeVersionService.js";
import { DOCX_MIME, PDF_MIME, extractDocumentText } from "./documentParser.js";

// Fields a client may edit. Ownership, ids, timestamps, parsed text, and LaTeX
// storage are deliberately excluded and handled by dedicated services.
const EDITABLE_FIELDS = [
  "title",
  "fullName",
  "email",
  "phone",
  "summary",
  "skills",
  "experience",
  "education",
  "projects",
  "certifications",
  "links",
  "achievements",
  "publications",
  "volunteer",
  "hackathons",
  "languages",
  "awards",
  "sectionOrder",
  "targetRole",
  "targetCompany",
  "designSettings"
];

const TEXT_LIMITS = {
  title: 140,
  fullName: 120,
  email: 160,
  phone: 40,
  summary: 5000,
  targetRole: 140,
  targetCompany: 140
};

const pickResumeFields = (payload = {}) => {
  const result = {};
  for (const field of EDITABLE_FIELDS) {
    if (payload[field] === undefined) continue;

    if (field in TEXT_LIMITS) {
      const value = String(payload[field] ?? "").trim();
      result[field] = value.slice(0, TEXT_LIMITS[field]);
      continue;
    }

    if (field === "designSettings") {
      const cleaned = sanitizeDesignSettings(payload.designSettings);
      if (cleaned && Object.keys(cleaned).length) {
        result.designSettings = cleaned;
      }
      continue;
    }

    if (field === "skills") {
      result.skills = normalizeSkills(payload.skills);
      continue;
    }

    if (!Array.isArray(payload[field])) {
      throw Object.assign(new Error(`${field} must be an array`), { statusCode: 400 });
    }
    if (payload[field].length > 60) {
      throw Object.assign(new Error(`${field} has too many entries`), { statusCode: 400 });
    }
    result[field] = payload[field];
  }
  return result;
};

export const createResume = async (userId, payload = {}) => {
  const sanitized = pickResumeFields(payload);
  if (!sanitized.title) {
    throw Object.assign(new Error("Resume title is required"), { statusCode: 400 });
  }

  const resume = await Resume.create({
    ...sanitized,
    userId,
    skills: sanitized.skills || [],
    latexSource: buildLatexFromResume(sanitized, sanitized.templateId || "ats-classic"),
    templateId: "ats-classic",
    latexMode: "auto"
  });

  await recomputeUserStats(userId);

  return resume;
};

export const updateResume = async (userId, resumeId, payload = {}) => {
  const resume = await Resume.findOne({ _id: resumeId, userId });
  if (!resume) {
    throw Object.assign(new Error("Resume not found"), { statusCode: 404 });
  }

  const sanitized = pickResumeFields(payload);
  if (!Object.keys(sanitized).length) {
    throw Object.assign(new Error("No editable resume fields were supplied"), { statusCode: 400 });
  }

  Object.assign(resume, sanitized);

  // Canonical resume data is the source of truth in auto mode. Manual LaTeX
  // is preserved until the user explicitly regenerates it.
  if (resume.latexMode !== "manual" || !resume.latexSource) {
    resume.latexSource = buildLatexFromResume(resume.toObject(), resume.templateId || "ats-classic");
    resume.latexMode = "auto";
  }

  await resume.save();

  if (payload.saveVersion) {
    await createResumeVersion(userId, resume, {
      label: String(payload.versionLabel || "Manual save").slice(0, 120),
      reason: "manual"
    });
  }

  return resume;
};

export const listResumesByUser = async (userId) => {
  return Resume.find({ userId }).sort({ updatedAt: -1 });
};

export const getResumeById = async (userId, resumeId) => {
  const resume = await Resume.findOne({ _id: resumeId, userId });
  if (!resume) {
    throw Object.assign(new Error("Resume not found"), { statusCode: 404 });
  }
  return resume;
};

export const forkResumeForJob = async (userId, resumeId, { targetRole = "", company = "", title = "" } = {}) => {
  const source = await Resume.findOne({ _id: resumeId, userId });
  if (!source) {
    throw Object.assign(new Error("Resume not found"), { statusCode: 404 });
  }

  const safeRole = String(targetRole || "").trim().slice(0, 140);
  const safeCompany = String(company || "").trim().slice(0, 140);
  const labelSuffix = [safeRole, safeCompany].filter(Boolean).join(" @ ");
  const forkTitle = String(
    title || (labelSuffix ? `${source.title || "Resume"} · ${labelSuffix}` : `${source.title || "Resume"} (Tailored Copy)`)
  )
    .trim()
    .slice(0, 140);

  const plain = source.toObject();
  delete plain._id;
  delete plain.createdAt;
  delete plain.updatedAt;
  delete plain.__v;

  const forked = await Resume.create({
    ...plain,
    userId,
    title: forkTitle,
    parentResumeId: source._id,
    targetRole: safeRole || source.targetRole || "",
    targetCompany: safeCompany || source.targetCompany || "",
    latexMode: "auto",
    latexSource: buildLatexFromResume(plain, source.templateId || "ats-classic")
  });

  await createResumeVersion(userId, forked, {
    label: labelSuffix ? `Forked for ${labelSuffix}` : `Forked from ${source.title || "base resume"}`,
    reason: "fork"
  });

  await recomputeUserStats(userId);
  return forked;
};

const VALID_IMPORT_MODES = new Set(["create", "replace", "merge"]);

const deriveSafeResumeTitle = (explicitTitle, originalFilename) => {
  const custom = String(explicitTitle || "").trim();
  if (custom) return custom.slice(0, 140);
  const base = String(originalFilename || "")
    .split(/[\\/]/)
    .pop()
    ?.replace(/\.(pdf|docx)$/i, "")
    .replace(/[^a-zA-Z0-9\s._-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return base ? base.slice(0, 100) : "Imported Resume";
};

const mergeUniqueSkills = (existingSkills = [], incomingSkills = []) => {
  const seen = new Set();
  const merged = [];
  for (const raw of [...existingSkills, ...incomingSkills]) {
    const val = String(raw || "").trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(val);
    if (merged.length >= 100) break;
  }
  return merged;
};

export const parseAndStoreResumeFile = async (userId, resumeId, file, options = {}) => {
  const fileBuffer = file?.buffer;
  const mimeType = String(file?.mimetype || "").toLowerCase();
  const requestedMode = String(options.mode || "").trim().toLowerCase();
  const mode = VALID_IMPORT_MODES.has(requestedMode)
    ? requestedMode
    : resumeId
      ? "merge"
      : "create";

  if (!fileBuffer || !mimeType) {
    const err = new Error("Resume file is required");
    err.statusCode = 400;
    throw err;
  }
  if (![PDF_MIME, DOCX_MIME].includes(mimeType)) {
    const err = new Error("Only PDF or DOCX files are allowed");
    err.statusCode = 400;
    throw err;
  }
  if ((mode === "replace" || mode === "merge") && !resumeId) {
    const err = new Error("Select an existing resume when replacing or merging");
    err.statusCode = 400;
    throw err;
  }

  // Ownership is checked before any parsing work is spent on the file. When no
  // resume id is supplied (or mode === "create") the record is only created after
  // a successful parse, so a rejected upload never leaves an empty resume behind.
  const existing = mode !== "create" && resumeId ? await getResumeById(userId, resumeId) : null;

  const parsed = await extractDocumentText({
    buffer: fileBuffer,
    mimeType,
    filename: file.originalname,
    maxBytes: 8 * 1024 * 1024
  });
  const parsedText = parsed.text;
  const extracted = extractStructuredResumeData(parsedText);

  if (existing) {
    const hasContent = Boolean(
      existing.parsedText ||
        existing.summary ||
        existing.fullName ||
        existing.skills?.length ||
        existing.experience?.length ||
        existing.education?.length ||
        existing.projects?.length ||
        existing.latexSource
    );
    if (hasContent) {
      await createResumeVersion(userId, existing, {
        label: mode === "replace" ? "Before PDF replace" : "Before PDF merge",
        reason: "import"
      });
    }
  }

  const resume =
    existing ||
    new Resume({
      userId,
      title: deriveSafeResumeTitle(options.title, file.originalname),
      templateId: "ats-classic"
    });

  resume.parsedText = parsedText;
  resume.parsedTextSource = parsed.ocr ? "ocr" : "text";

  const nextSummary = extracted.summary || (parsedText ? parsedText.slice(0, 1000).trim() : "");
  const nextExperience = extracted.experience.map((line) => ({
    company: "",
    role: "",
    startDate: "",
    endDate: "",
    description: line
  }));
  const nextEducation = extracted.education.map((line) => ({
    institution: line,
    degree: "",
    fieldOfStudy: "",
    graduationYear: ""
  }));
  const nextProjects = extracted.projects.map((line) => ({
    name: line,
    description: "",
    technologies: []
  }));

  if (mode === "replace") {
    if (options.title) resume.title = deriveSafeResumeTitle(options.title, file.originalname);
    if (extracted.fullName) resume.fullName = extracted.fullName;
    resume.summary = nextSummary;
    resume.email = extracted.email || "";
    resume.phone = extracted.phone || "";
    resume.skills = extracted.skills;
    resume.experience = nextExperience;
    resume.education = nextEducation;
    resume.projects = nextProjects;
    resume.latexMode = "auto";
  } else {
    if (!resume.fullName && extracted.fullName) {
      resume.fullName = extracted.fullName;
    }
    if (!resume.summary && nextSummary) {
      resume.summary = nextSummary;
    }
    if (!resume.email && extracted.email) {
      resume.email = extracted.email;
    }
    if (!resume.phone && extracted.phone) {
      resume.phone = extracted.phone;
    }
    if (mode === "merge") {
      resume.skills = mergeUniqueSkills(resume.skills, extracted.skills);
    } else if ((!resume.skills || !resume.skills.length) && extracted.skills.length) {
      resume.skills = extracted.skills;
    }
    if ((!resume.experience || !resume.experience.length) && nextExperience.length) {
      resume.experience = nextExperience;
    }
    if ((!resume.education || !resume.education.length) && nextEducation.length) {
      resume.education = nextEducation;
    }
    if ((!resume.projects || !resume.projects.length) && nextProjects.length) {
      resume.projects = nextProjects;
    }
  }

  if (resume.latexMode !== "manual" || !resume.latexSource) {
    resume.latexSource = buildLatexFromResume(resume.toObject(), resume.templateId || "ats-classic");
    resume.latexMode = "auto";
  }

  await resume.save();
  if (!existing) {
    await recomputeUserStats(userId);
  }
  return resume;
};

export const parseAndStoreResumePdf = async (userId, resumeId, fileBuffer) => {
  return parseAndStoreResumeFile(userId, resumeId, {
    buffer: fileBuffer,
    mimetype: "application/pdf"
  });
};

export const deleteResume = async (userId, resumeId) => {
  const resume = await Resume.findOneAndDelete({ _id: resumeId, userId });
  if (!resume) {
    throw Object.assign(new Error("Resume not found"), { statusCode: 404 });
  }

  await Promise.all([
    Analysis.deleteMany({ userId, resumeId }),
    InterviewSession.deleteMany({ userId, resumeId }),
    ResumeVersion.deleteMany({ userId, resumeId }),
    CoverLetter.deleteMany({ userId, resumeId }),
    JobDescription.updateMany({ userId, resumeId }, { $set: { resumeId: null } })
  ]);

  await recomputeUserStats(userId);

  return { deleted: true };
};

const normalizeSkills = (skills) => {
  if (!skills) return [];

  const list = Array.isArray(skills)
    ? skills
    : String(skills)
        .split(",")
        .map((skill) => skill.trim());

  const seen = new Set();
  const result = [];
  for (const raw of list.slice(0, 100)) {
    const value = String(raw ?? "").trim();
    if (!value) continue;
    const canonical = normalizeSkill(value) || value;
    const key = canonical.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(canonical);
  }
  return result;
};

const extractStructuredResumeData = (text) => {
  const plainText = String(text || "").replace(/\r/g, "").trim();
  const lowerText = plainText.toLowerCase();

  const emailMatch = plainText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi);
  const phoneMatch = plainText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/);

  const knownSkills = [
    "javascript",
    "typescript",
    "react",
    "node",
    "node.js",
    "express",
    "mongodb",
    "sql",
    "python",
    "java",
    "aws",
    "docker",
    "kubernetes",
    "git",
    "redis",
    "graphql",
    "rest",
    "next.js",
    "html",
    "css",
    "tailwind"
  ];

  const skills = knownSkills
    .filter((skill) => lowerText.includes(skill))
    .map((skill) => (skill === "node.js" ? "Node.js" : skill === "next.js" ? "Next.js" : skill))
    .map((skill) => {
      const normalized = String(skill);
      return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    });

  const lines = plainText.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const fullName = lines.find(
    (line) =>
      line.length >= 4 &&
      line.length <= 50 &&
      line.split(/\s+/).length >= 2 &&
      line.split(/\s+/).length <= 4 &&
      !/[@\d:/\\|]/.test(line) &&
      !/^(resume|curriculum vitae|summary|experience|education|skills|projects)$/i.test(line)
  );

  const summary = lines.find((line) => line.length > 40 && line.length < 320 && !line.includes("@"));

  const experience = extractSectionLines(plainText, "experience");
  const education = extractSectionLines(plainText, "education");
  const projects = extractSectionLines(plainText, "projects");

  return {
    fullName: fullName || "",
    email: emailMatch?.[0] || "",
    phone: phoneMatch?.[0] || "",
    summary: summary || "",
    skills: [...new Set(skills)],
    experience,
    education,
    projects
  };
};

const extractSectionLines = (text, sectionName) => {
  const lower = text.toLowerCase();
  const sections = ["summary", "experience", "education", "projects", "skills", "certifications"];
  const sectionIndex = lower.indexOf(sectionName);
  if (sectionIndex === -1) {
    return [];
  }

  const following = sections
    .filter((name) => name !== sectionName)
    .map((name) => ({ name, idx: lower.indexOf(name, sectionIndex + sectionName.length) }))
    .filter((item) => item.idx !== -1)
    .sort((a, b) => a.idx - b.idx);

  const endIndex = following[0]?.idx || text.length;
  const chunk = text.slice(sectionIndex + sectionName.length, endIndex);

  return chunk
    .split(/\n|•|\u2022|-\s+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 6)
    .slice(0, 6);
};
