import { GitHubProfileSnapshot } from "../models/GitHubProfileSnapshot.js";
import { Portfolio } from "../models/Portfolio.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";
import { sanitizeExternalUrl } from "../utils/urlValidator.js";

const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{2,47}$/;

const serviceError = (message, statusCode = 400, code) =>
  Object.assign(new Error(message), { statusCode, ...(code ? { code } : {}) });

export const normalizeSlug = (raw, fallbackSeed = "") => {
  const base = String(raw || fallbackSeed || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base;
};

const safeHexColor = (value) => (/^#[0-9a-f]{6}$/i.test(String(value || "").trim()) ? String(value).trim() : "#22d3ee");

const sanitizeLinks = (links = []) => {
  if (!Array.isArray(links)) return [];
  const out = [];
  for (const item of links.slice(0, 15)) {
    const label = String(item?.label || "").trim().slice(0, 80);
    const url = sanitizeExternalUrl(item?.url, { fieldName: "link URL", maxLength: 500 });
    if (!url) continue;
    out.push({ label: label || "Link", url });
  }
  return out;
};

const sanitizeProjects = (projects = []) => {
  if (!Array.isArray(projects)) return [];
  return projects.slice(0, 20).map((proj) => ({
    title: String(proj?.title || proj?.name || "").trim().slice(0, 120),
    summary: String(proj?.summary || proj?.description || "").trim().slice(0, 800),
    techStack: Array.isArray(proj?.techStack || proj?.technologies)
      ? (proj.techStack || proj.technologies).map((t) => String(t || "").trim()).filter(Boolean).slice(0, 15)
      : [],
    url: sanitizeExternalUrl(proj?.url, { fieldName: "project URL", maxLength: 500 })
  }));
};

const defaultSlugForUser = (user, userId) => {
  const prefix = normalizeSlug(user?.name || "candidate") || "candidate";
  return `${prefix.slice(0, 34)}-${String(userId).slice(-6)}`.toLowerCase();
};

export const getMyPortfolio = async (userId) => {
  const existing = await Portfolio.findOne({ userId });
  if (existing) return existing;

  const user = await User.findById(userId).select("name profile");
  const slug = defaultSlugForUser(user, userId);
  return {
    userId,
    slug,
    published: false,
    displayName: user?.name || "",
    headline: user?.profile?.headline || "",
    bio: user?.profile?.bio || "",
    location: user?.profile?.location || "",
    theme: "cyber",
    accentColor: "#22d3ee",
    showEmail: false,
    showPhone: false,
    publicEmail: "",
    publicPhone: "",
    showProjects: true,
    showSkills: true,
    showExperience: true,
    showEducation: true,
    showLinks: true,
    showGithub: true,
    skills: user?.profile?.skills || [],
    projects: [],
    experience: [],
    education: [],
    links: [],
    githubSummary: { username: "", publicRepos: 0, topLanguages: [] },
    unsaved: true
  };
};

export const saveMyPortfolio = async (userId, payload = {}) => {
  const user = await User.findById(userId).select("name");
  const existing = await Portfolio.findOne({ userId });

  const requestedSlug = payload.slug !== undefined
    ? normalizeSlug(payload.slug)
    : existing?.slug || defaultSlugForUser(user, userId);

  if (!SLUG_REGEX.test(requestedSlug)) {
    throw serviceError(
      "Slug must be 3–48 characters of lowercase letters, numbers, or hyphens.",
      400,
      "INVALID_SLUG"
    );
  }

  const slugOwner = await Portfolio.findOne({ slug: requestedSlug }).select("_id userId").lean();
  if (slugOwner && String(slugOwner.userId) !== String(userId)) {
    throw serviceError("That portfolio URL slug is already claimed.", 409, "SLUG_TAKEN");
  }

  const safeTheme = ["cyber", "minimal", "emerald", "indigo"].includes(payload.theme)
    ? payload.theme
    : existing?.theme || "cyber";

  const update = {
    slug: requestedSlug,
    displayName: String(payload.displayName ?? existing?.displayName ?? user?.name ?? "").trim().slice(0, 120),
    headline: String(payload.headline ?? existing?.headline ?? "").trim().slice(0, 200),
    bio: String(payload.bio ?? existing?.bio ?? "").trim().slice(0, 2500),
    location: String(payload.location ?? existing?.location ?? "").trim().slice(0, 120),
    theme: safeTheme,
    accentColor: safeHexColor(payload.accentColor ?? existing?.accentColor),
    showEmail: payload.showEmail !== undefined ? Boolean(payload.showEmail) : Boolean(existing?.showEmail),
    showPhone: payload.showPhone !== undefined ? Boolean(payload.showPhone) : Boolean(existing?.showPhone),
    publicEmail: String(payload.publicEmail ?? existing?.publicEmail ?? "").trim().slice(0, 160),
    publicPhone: String(payload.publicPhone ?? existing?.publicPhone ?? "").trim().slice(0, 40),
    showProjects: payload.showProjects !== undefined ? Boolean(payload.showProjects) : existing?.showProjects ?? true,
    showSkills: payload.showSkills !== undefined ? Boolean(payload.showSkills) : existing?.showSkills ?? true,
    showExperience: payload.showExperience !== undefined ? Boolean(payload.showExperience) : existing?.showExperience ?? true,
    showEducation: payload.showEducation !== undefined ? Boolean(payload.showEducation) : existing?.showEducation ?? true,
    showLinks: payload.showLinks !== undefined ? Boolean(payload.showLinks) : existing?.showLinks ?? true,
    showGithub: payload.showGithub !== undefined ? Boolean(payload.showGithub) : existing?.showGithub ?? true,
    skills: Array.isArray(payload.skills)
      ? payload.skills.map((s) => String(s || "").trim()).filter(Boolean).slice(0, 50)
      : existing?.skills || [],
    projects: payload.projects !== undefined ? sanitizeProjects(payload.projects) : existing?.projects || [],
    experience: Array.isArray(payload.experience)
      ? payload.experience.slice(0, 15).map((e) => ({
          role: String(e?.role || "").trim().slice(0, 120),
          company: String(e?.company || "").trim().slice(0, 120),
          period: String(e?.period || "").trim().slice(0, 80),
          highlight: String(e?.highlight || "").trim().slice(0, 800)
        }))
      : existing?.experience || [],
    education: Array.isArray(payload.education)
      ? payload.education.slice(0, 10).map((e) => ({
          degree: String(e?.degree || "").trim().slice(0, 120),
          institution: String(e?.institution || "").trim().slice(0, 140),
          year: String(e?.year || "").trim().slice(0, 30)
        }))
      : existing?.education || [],
    links: payload.links !== undefined ? sanitizeLinks(payload.links) : existing?.links || []
  };

  if (existing) {
    Object.assign(existing, update);
    await existing.save();
    return existing;
  }

  return Portfolio.create({ userId, published: false, ...update });
};

export const syncPortfolioFromWorkspace = async (userId, { resumeId } = {}) => {
  let resume;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, userId });
    if (!resume) throw serviceError("Resume not found", 404);
  } else {
    resume = await Resume.findOne({ userId }).sort({ updatedAt: -1 });
  }

  const [user, github] = await Promise.all([
    User.findById(userId).select("name profile"),
    GitHubProfileSnapshot.findOne({ userId }).sort({ fetchedAt: -1, createdAt: -1 }).lean()
  ]);

  const portfolio = await saveMyPortfolio(userId, {
    displayName: resume?.fullName || user?.name || "",
    headline: user?.profile?.headline || resume?.title || "",
    bio: resume?.summary || user?.profile?.bio || "",
    location: user?.profile?.location || "",
    skills: resume?.skills?.length ? resume.skills : user?.profile?.skills || [],
    projects: (resume?.projects || []).map((p) => ({
      title: p.name,
      summary: p.description,
      techStack: p.technologies || [],
      url: ""
    })),
    experience: (resume?.experience || []).map((e) => ({
      role: e.role,
      company: e.company,
      period: [e.startDate, e.endDate].filter(Boolean).join(" – "),
      highlight: e.description
    })),
    education: (resume?.education || []).map((e) => ({
      degree: [e.degree, e.fieldOfStudy].filter(Boolean).join(" in "),
      institution: e.institution,
      year: e.graduationYear
    })),
    links: (resume?.links || []).filter((l) => l?.url)
  });

  if (resume?._id) portfolio.sourceResumeId = resume._id;
  if (github) {
    portfolio.githubSummary = {
      username: github.username || "",
      publicRepos: github.publicRepos ?? 0,
      topLanguages: (github.topLanguages || []).slice(0, 6).map((l) => l.name || l).filter(Boolean)
    };
  }

  await portfolio.save();
  return portfolio;
};

export const setPortfolioPublished = async (userId, published) => {
  let portfolio = await Portfolio.findOne({ userId });
  if (!portfolio) {
    portfolio = await saveMyPortfolio(userId, {});
  }
  portfolio.published = Boolean(published);
  if (portfolio.published) {
    portfolio.lastPublishedAt = new Date();
  }
  await portfolio.save();
  return portfolio;
};

export const getPublicPortfolioBySlug = async (rawSlug) => {
  const slug = normalizeSlug(rawSlug);
  if (!SLUG_REGEX.test(slug)) {
    throw serviceError("Portfolio not found", 404);
  }

  const portfolio = await Portfolio.findOne({ slug, published: true }).lean();
  if (!portfolio) {
    throw serviceError("Portfolio not found", 404);
  }

  // Strictly omit email, phone, userId, and unpublished sections unless user opted in.
  return {
    slug: portfolio.slug,
    displayName: portfolio.displayName || "CareerIntelix Candidate",
    headline: portfolio.headline || "",
    bio: portfolio.bio || "",
    location: portfolio.location || "",
    theme: portfolio.theme || "cyber",
    accentColor: portfolio.accentColor || "#22d3ee",
    ...(portfolio.showEmail && portfolio.publicEmail ? { publicEmail: portfolio.publicEmail } : {}),
    ...(portfolio.showPhone && portfolio.publicPhone ? { publicPhone: portfolio.publicPhone } : {}),
    skills: portfolio.showSkills ? portfolio.skills || [] : [],
    projects: portfolio.showProjects ? portfolio.projects || [] : [],
    experience: portfolio.showExperience ? portfolio.experience || [] : [],
    education: portfolio.showEducation ? portfolio.education || [] : [],
    links: portfolio.showLinks ? portfolio.links || [] : [],
    githubSummary: portfolio.showGithub ? portfolio.githubSummary || null : null,
    lastPublishedAt: portfolio.lastPublishedAt || portfolio.updatedAt
  };
};
