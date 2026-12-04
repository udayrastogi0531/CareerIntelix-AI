import axios from "axios";
import { env } from "../config/env.js";
import { GitHubProfileSnapshot } from "../models/GitHubProfileSnapshot.js";
import { User } from "../models/User.js";
import { extractSkills, normalizeSkill } from "../utils/skillDictionary.js";
import { analyzeGitHubProfileWithAI } from "./aiService.js";

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
const STALE_AFTER_MS = 24 * 60 * 60 * 1000;
const CACHE_TTL_MS = 60 * 60 * 1000;

export class GitHubServiceError extends Error {
  constructor(message, code = "GITHUB_API_FAILED", statusCode = 502) {
    super(message);
    this.name = "GitHubServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export const parseGitHubUsername = (input) => {
  const raw = String(input || "").trim();
  if (!raw) {
    throw new GitHubServiceError("GitHub username or profile URL is required.", "INVALID_GITHUB_USERNAME", 400);
  }

  let candidate = raw.replace(/^@/, "");
  if (/^github\.com\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  if (/^https?:\/\//i.test(candidate)) {
    let parsed;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new GitHubServiceError("Invalid GitHub URL provided.", "INVALID_GITHUB_USERNAME", 400);
    }

    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") {
      throw new GitHubServiceError("URL must point to github.com.", "INVALID_GITHUB_USERNAME", 400);
    }

    const segments = parsed.pathname.split("/").filter(Boolean);
    if (!segments.length) {
      throw new GitHubServiceError("GitHub profile URL must include a username.", "INVALID_GITHUB_USERNAME", 400);
    }
    candidate = segments[0];
  } else if (candidate.includes("/") || candidate.includes(":")) {
    throw new GitHubServiceError("Enter a valid GitHub username or https://github.com/<username> URL.", "INVALID_GITHUB_USERNAME", 400);
  }

  if (!GITHUB_USERNAME_REGEX.test(candidate)) {
    throw new GitHubServiceError(
      "GitHub usernames may only contain alphanumeric characters or single hyphens (1-39 chars).",
      "INVALID_GITHUB_USERNAME",
      400
    );
  }

  return candidate.toLowerCase();
};

const classifyGitHubHttpError = (error) => {
  if (error instanceof GitHubServiceError) return error;

  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return new GitHubServiceError("GitHub API request timed out. Please try again.", "GITHUB_TIMEOUT", 504);
  }

  const status = error?.response?.status;
  const remaining = error?.response?.headers?.["x-ratelimit-remaining"];
  const resetEpoch = Number(error?.response?.headers?.["x-ratelimit-reset"] || 0);

  if (status === 404) {
    return new GitHubServiceError("GitHub user profile was not found.", "GITHUB_USER_NOT_FOUND", 404);
  }

  if (status === 429 || (status === 403 && remaining === "0")) {
    const resetHint = resetEpoch
      ? ` Rate limit resets at ${new Date(resetEpoch * 1000).toISOString()}.`
      : "";
    return new GitHubServiceError(
      `GitHub public API rate limit exceeded.${resetHint} Configure GITHUB_TOKEN for higher limits.`,
      "GITHUB_RATE_LIMITED",
      429
    );
  }

  if (status === 401 || status === 403) {
    return new GitHubServiceError("GitHub API access was rejected.", "GITHUB_API_FORBIDDEN", 502);
  }

  return new GitHubServiceError("Unable to retrieve public data from GitHub right now.", "GITHUB_API_FAILED", 502);
};

const buildGitHubHeaders = () => {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "CareerIntelix-AI/1.0"
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
};

const categorizeRepository = (repo) => {
  const text = `${repo.name || ""} ${repo.description || ""} ${(repo.topics || []).join(" ")} ${repo.language || ""} ${Object.keys(repo.languages || {}).join(" ")}`.toLowerCase();

  if (/(pytorch|tensorflow|scikit|machine[- ]learning|deep[- ]learning|llm|nlp|langchain|transformer|jupyter)/.test(text)) {
    return "ml-ai";
  }
  if (/(docker|kubernetes|terraform|helm|ci\/cd|github-actions|ansible|prometheus|grafana)/.test(text)) {
    return "devops-cloud";
  }
  if (/(react|vue|angular|svelte|next\.js|tailwind|frontend|ui)/.test(text) && /(express|node|django|fastapi|flask|postgres|mongodb|api|backend)/.test(text)) {
    return "fullstack";
  }
  if (/(react|vue|angular|svelte|next\.js|tailwind|css|html|frontend)/.test(text)) {
    return "frontend";
  }
  if (/(express|node|django|fastapi|flask|spring|nest|postgres|mongodb|redis|graphql|grpc|backend|server|api)/.test(text)) {
    return "backend";
  }
  if (/(cli|sdk|library|package|toolkit|npm|pypi)/.test(text)) {
    return "library-cli";
  }
  return "other";
};

const detectCiAndTestingFromContents = (contents) => {
  if (!Array.isArray(contents)) return false;
  return contents.some((entry) => {
    const name = String(entry?.name || "").toLowerCase();
    return (
      name === ".github" ||
      name === "tests" ||
      name === "test" ||
      name === "__tests__" ||
      name === "jest.config.js" ||
      name === "jest.config.ts" ||
      name === "vitest.config.js" ||
      name === "vitest.config.ts" ||
      name === "pytest.ini" ||
      name === "dockerfile" ||
      name === "docker-compose.yml"
    );
  });
};

const decodeReadmeContent = (readmeData) => {
  if (!readmeData) return "";
  if (readmeData.encoding === "base64" && readmeData.content) {
    try {
      return Buffer.from(String(readmeData.content), "base64")
        .toString("utf8")
        .replace(/\r/g, "")
        .slice(0, 3000);
    } catch {
      return "";
    }
  }
  if (typeof readmeData.content === "string") {
    return readmeData.content.slice(0, 3000);
  }
  return "";
};

const computeRepoRelevance = (repo, targetRoles = []) => {
  const roleTokens = new Set(
    (targetRoles || [])
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((t) => t.length > 2)
  );
  if (!roleTokens.size) {
    return repo.fork || repo.archived ? 30 : 65;
  }

  const corpus = `${repo.name} ${repo.description} ${(repo.topics || []).join(" ")} ${repo.language} ${repo.category}`.toLowerCase();
  let hits = 0;
  for (const token of roleTokens) {
    if (corpus.includes(token)) hits += 1;
  }

  const base = repo.fork || repo.archived ? 20 : 40;
  return Math.min(100, Math.round(base + (hits / roleTokens.size) * 60));
};

export const extractSkillEvidenceFromRepositories = (repositories = []) => {
  const evidence = [];
  const seenKey = new Set();

  const addEvidence = (rawSkill, repo, evidenceType, confidence) => {
    const canonical = normalizeSkill(rawSkill) || "";
    if (!canonical) return;
    const dedupe = `${canonical}::${repo.fullName}::${evidenceType}`;
    if (seenKey.has(dedupe)) return;
    seenKey.add(dedupe);

    evidence.push({
      skill: canonical,
      evidenceSource: "github",
      repository: repo.fullName,
      evidenceType,
      observedAt: repo.pushedAt || repo.updatedAt || null,
      confidence,
      limitations: "Derived from public repository metadata/README; does not verify production code depth or authorship share."
    });
  };

  for (const repo of repositories) {
    if (repo.language) {
      addEvidence(repo.language, repo, "language", repo.fork ? "low" : "high");
    }

    for (const lang of Object.keys(repo.languages || {})) {
      addEvidence(lang, repo, "language", repo.fork ? "low" : "high");
    }

    for (const topic of repo.topics || []) {
      const normalized = normalizeSkill(topic);
      if (normalized) {
        addEvidence(normalized, repo, "topic", "medium");
      }
    }

    for (const skill of extractSkills(repo.description || "")) {
      addEvidence(skill, repo, "description", "medium");
    }

    if (repo.readmeSnippet) {
      for (const skill of extractSkills(repo.readmeSnippet)) {
        addEvidence(skill, repo, "readme", "low");
      }
    }
  }

  return evidence;
};

export const analyzeGitHubDataPayload = ({ username, userData, reposData, repoDetails = {}, targetRoles = [] }) => {
  const boundedRepos = Array.isArray(reposData) ? reposData.slice(0, 30) : [];
  const languageTotals = new Map();

  const repositories = boundedRepos.map((repo) => {
    const details = repoDetails[repo.name] || {};
    const languagesMap = details.languages && typeof details.languages === "object" ? details.languages : {};
    const readmeSnippet = decodeReadmeContent(details.readme);
    const hasReadme = Boolean(readmeSnippet.trim().length > 0);
    const hasTestsOrCi = detectCiAndTestingFromContents(details.contents);

    if (Object.keys(languagesMap).length) {
      for (const [lang, bytes] of Object.entries(languagesMap)) {
        const entry = languageTotals.get(lang) || { language: lang, bytes: 0, reposCount: 0 };
        entry.bytes += Number(bytes || 0);
        entry.reposCount += 1;
        languageTotals.set(lang, entry);
      }
    } else if (repo.language) {
      const entry = languageTotals.get(repo.language) || { language: repo.language, bytes: 0, reposCount: 0 };
      entry.reposCount += 1;
      languageTotals.set(repo.language, entry);
    }

    const normalized = {
      name: String(repo.name || ""),
      fullName: String(repo.full_name || `${username}/${repo.name}`),
      htmlUrl: String(repo.html_url || ""),
      description: String(repo.description || ""),
      language: String(repo.language || ""),
      languages: languagesMap,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 15) : [],
      stars: Number(repo.stargazers_count || 0),
      forks: Number(repo.forks_count || 0),
      openIssues: Number(repo.open_issues_count || 0),
      fork: Boolean(repo.fork),
      archived: Boolean(repo.archived),
      hasReadme,
      readmeSnippet,
      hasTestsOrCi,
      pushedAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
      updatedAt: repo.updated_at ? new Date(repo.updated_at) : null
    };
    normalized.category = categorizeRepository(normalized);
    normalized.relevanceToTargetRole = computeRepoRelevance(normalized, targetRoles);
    return normalized;
  });

  const totalBytes = [...languageTotals.values()].reduce((sum, item) => sum + item.bytes, 0);
  const totalRepoMentions = [...languageTotals.values()].reduce((sum, item) => sum + item.reposCount, 0);
  const languageDistribution = [...languageTotals.values()]
    .map((item) => ({
      language: item.language,
      bytes: item.bytes,
      reposCount: item.reposCount,
      sharePercent: totalBytes > 0
        ? Math.round((item.bytes / totalBytes) * 100)
        : totalRepoMentions > 0
          ? Math.round((item.reposCount / totalRepoMentions) * 100)
          : 0
    }))
    .sort((a, b) => (b.bytes - a.bytes) || (b.reposCount - a.reposCount))
    .slice(0, 12);

  const originalRepos = repositories.filter((r) => !r.fork);
  const archivedRepos = repositories.filter((r) => r.archived);
  const inspectedRepos = originalRepos.filter((r) => !r.archived).slice(0, 6);

  const describedCount = originalRepos.filter((r) => r.description.trim().length > 10).length;
  const readmeCount = inspectedRepos.filter((r) => r.hasReadme).length;
  const ciOrTestingCount = inspectedRepos.filter((r) => r.hasTestsOrCi).length;

  const readmeCoveragePercent = inspectedRepos.length ? Math.round((readmeCount / inspectedRepos.length) * 100) : 0;
  const ciOrTestingCoveragePercent = inspectedRepos.length ? Math.round((ciOrTestingCount / inspectedRepos.length) * 100) : 0;
  const descriptionCoverage = originalRepos.length ? Math.round((describedCount / originalRepos.length) * 100) : 0;
  const documentationScore = inspectedRepos.length
    ? Math.round(readmeCoveragePercent * 0.65 + descriptionCoverage * 0.35)
    : descriptionCoverage;

  const cutoff180d = Date.now() - 180 * 24 * 60 * 60 * 1000;
  const recentOriginalCount = originalRepos.filter((r) => r.pushedAt && r.pushedAt.getTime() >= cutoff180d).length;
  const originalRatioScore = repositories.length ? Math.round((originalRepos.length / repositories.length) * 100) : 0;
  const recencyScore = originalRepos.length ? Math.min(100, Math.round((recentOriginalCount / Math.min(6, originalRepos.length)) * 100)) : 0;

  // Deliberately excludes stars, followers, and account age from engineering score.
  const engineeringActivityScore = repositories.length
    ? Math.round(
        originalRatioScore * 0.3 +
        documentationScore * 0.3 +
        ciOrTestingCoveragePercent * 0.2 +
        recencyScore * 0.2
      )
    : 0;

  const categoriesCount = {};
  for (const repo of repositories) {
    categoriesCount[repo.category] = (categoriesCount[repo.category] || 0) + 1;
  }

  const skillEvidence = extractSkillEvidenceFromRepositories(repositories);

  return {
    profileData: {
      login: String(userData.login || username),
      name: String(userData.name || ""),
      bio: String(userData.bio || ""),
      company: String(userData.company || ""),
      location: String(userData.location || ""),
      blog: String(userData.blog || ""),
      avatarUrl: String(userData.avatar_url || ""),
      publicReposCount: Number(userData.public_repos || repositories.length),
      followers: Number(userData.followers || 0),
      following: Number(userData.following || 0),
      accountCreatedAt: userData.created_at ? new Date(userData.created_at) : null,
      updatedAt: userData.updated_at ? new Date(userData.updated_at) : null
    },
    repositories,
    languageDistribution,
    skillEvidence,
    intelligenceSummary: {
      analyzedReposCount: repositories.length,
      originalReposCount: originalRepos.length,
      archivedReposCount: archivedRepos.length,
      inspectedTopReposCount: inspectedRepos.length,
      hasLicenseCount: repositories.filter((r) => Boolean(r.license)).length,
      hasHomepageCount: repositories.filter((r) => Boolean(r.homepage)).length,
      readmeCoveragePercent,
      ciOrTestingCoveragePercent,
      documentationScore,
      engineeringActivityScore,
      projectCategories: categoriesCount,
      limitations: [
        "Only public owner repositories (up to 30 most recently updated) are analyzed; private repositories and organization contributions are excluded.",
        "README, language byte breakdown, and root CI/test indicators are inspected on the top 6 non-fork, non-archived repositories.",
        "Repository metadata, stars, followers, and account age are not treated as proof of engineering mastery."
      ]
    }
  };
};

export const fetchGitHubPublicPayload = async (username, { httpClient = axios } = {}) => {
  const headers = buildGitHubHeaders();
  const baseUrl = "https://api.github.com";

  try {
    const [userRes, reposRes] = await Promise.all([
      httpClient.get(`${baseUrl}/users/${encodeURIComponent(username)}`, {
        headers,
        timeout: env.githubTimeoutMs
      }),
      httpClient.get(`${baseUrl}/users/${encodeURIComponent(username)}/repos`, {
        headers,
        timeout: env.githubTimeoutMs,
        params: {
          sort: "updated",
          per_page: 30,
          page: 1,
          type: "owner"
        }
      })
    ]);

    const userData = userRes.data || {};
    const reposData = Array.isArray(reposRes.data) ? reposRes.data : [];
    const rateHeaders = reposRes.headers || userRes.headers || {};
    const rateLimit = {
      limit: Number(rateHeaders["x-ratelimit-limit"] || 0) || null,
      remaining:
        rateHeaders["x-ratelimit-remaining"] !== undefined
          ? Number(rateHeaders["x-ratelimit-remaining"])
          : null,
      resetAt: rateHeaders["x-ratelimit-reset"]
        ? new Date(Number(rateHeaders["x-ratelimit-reset"]) * 1000).toISOString()
        : null
    };
    const topOriginal = reposData.filter((repo) => !repo.fork && !repo.archived).slice(0, 6);

    const repoDetails = {};
    await Promise.all(
      topOriginal.map(async (repo) => {
        const entry = { readme: null, languages: {}, contents: [] };
        const owner = encodeURIComponent(userData.login || username);
        const name = encodeURIComponent(repo.name);

        await Promise.all([
          httpClient
            .get(`${baseUrl}/repos/${owner}/${name}/readme`, { headers, timeout: env.githubTimeoutMs })
            .then((res) => {
              entry.readme = res.data;
            })
            .catch(() => {}),
          httpClient
            .get(`${baseUrl}/repos/${owner}/${name}/languages`, { headers, timeout: env.githubTimeoutMs })
            .then((res) => {
              entry.languages = res.data || {};
            })
            .catch(() => {}),
          httpClient
            .get(`${baseUrl}/repos/${owner}/${name}/contents`, { headers, timeout: env.githubTimeoutMs })
            .then((res) => {
              entry.contents = Array.isArray(res.data) ? res.data : [];
            })
            .catch(() => {})
        ]);

        repoDetails[repo.name] = entry;
      })
    );

    return { userData, reposData, repoDetails, rateLimit };
  } catch (error) {
    throw classifyGitHubHttpError(error);
  }
};

export const analyzeGitHubProfile = async (
  userId,
  { usernameOrUrl, useAI = true, forceRefresh = false, httpClient = axios } = {}
) => {
  const user = await User.findById(userId).select("personalization profile");
  const rawInput = usernameOrUrl || user?.profile?.github || "";
  const username = parseGitHubUsername(rawInput);

  if (!forceRefresh) {
    const existing = await GitHubProfileSnapshot.findOne({ userId, username });
    const refreshedAt = existing?.lastRefreshedAt ? new Date(existing.lastRefreshedAt).getTime() : 0;
    if (existing && refreshedAt && Date.now() - refreshedAt < CACHE_TTL_MS) {
      return {
        ...decorateStaleFlag(existing),
        cached: true
      };
    }
  }

  const { userData, reposData, repoDetails, rateLimit } = await fetchGitHubPublicPayload(username, { httpClient });
  const targetRoles = user?.personalization?.targetRoles || [];

  const computed = analyzeGitHubDataPayload({
    username,
    userData,
    reposData,
    repoDetails,
    targetRoles
  });

  let aiInsights = { available: false };
  if (useAI !== false) {
    try {
      const aiResult = await analyzeGitHubProfileWithAI({
        username,
        profileData: computed.profileData,
        repositories: computed.repositories,
        targetRoles
      });
      aiInsights = {
        available: true,
        ...aiResult
      };
    } catch (error) {
      aiInsights = {
        available: false,
        code: error?.code || "AI_PROVIDER_FAILED",
        message: error?.message || "AI repository insights unavailable."
      };
    }
  }

  const profileUrl = `https://github.com/${computed.profileData.login}`;
  const now = new Date();

  const snapshot = await GitHubProfileSnapshot.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        username,
        profileUrl,
        profileData: computed.profileData,
        repositories: computed.repositories,
        languageDistribution: computed.languageDistribution,
        skillEvidence: computed.skillEvidence,
        intelligenceSummary: computed.intelligenceSummary,
        aiInsights,
        provenance: {
          source: "github-rest-api",
          apiAuthenticated: Boolean(env.githubToken),
          repoLimitFetched: 30,
          rateLimit: rateLimit || null,
          fetchedAt: now
        },
        status: "fresh",
        lastRefreshedAt: now
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Sync verified GitHub URL on user profile if unset or updated
  if (user && !user.profile?.github) {
    user.profile.github = profileUrl;
    await user.save();
  }

  return decorateStaleFlag(snapshot);
};

export const getGitHubProfile = async (userId) => {
  const snapshot = await GitHubProfileSnapshot.findOne({ userId });
  if (!snapshot) return null;
  return decorateStaleFlag(snapshot);
};

export const deleteGitHubProfile = async (userId) => {
  const deleted = await GitHubProfileSnapshot.findOneAndDelete({ userId });
  if (!deleted) {
    throw new GitHubServiceError("No GitHub snapshot found for this account.", "GITHUB_SNAPSHOT_NOT_FOUND", 404);
  }
  return { deleted: true };
};

const decorateStaleFlag = (snapshotDoc) => {
  const obj = snapshotDoc.toObject ? snapshotDoc.toObject() : { ...snapshotDoc };
  const refreshedAt = obj.lastRefreshedAt ? new Date(obj.lastRefreshedAt).getTime() : 0;
  const isStale = refreshedAt ? Date.now() - refreshedAt > STALE_AFTER_MS : false;
  return {
    ...obj,
    isStale,
    status: isStale ? "stale" : obj.status || "fresh"
  };
};
