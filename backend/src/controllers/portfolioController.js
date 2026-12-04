import { asyncHandler } from "../utils/asyncHandler.js";
import { Resume } from "../models/Resume.js";
import { escapeHtml, sanitizeExternalUrl } from "../utils/urlValidator.js";
import {
  getMyPortfolio,
  getPublicPortfolioBySlug,
  saveMyPortfolio,
  setPortfolioPublished,
  syncPortfolioFromWorkspace
} from "../services/portfolioService.js";

export const getMyPortfolioController = asyncHandler(async (req, res) => {
  const portfolio = await getMyPortfolio(req.user.id);
  res.json({ success: true, portfolio });
});

export const saveMyPortfolioController = asyncHandler(async (req, res) => {
  const portfolio = await saveMyPortfolio(req.user.id, req.body || {});
  res.json({ success: true, portfolio });
});

export const syncPortfolioController = asyncHandler(async (req, res) => {
  const portfolio = await syncPortfolioFromWorkspace(req.user.id, req.body || {});
  res.json({ success: true, portfolio });
});

export const publishPortfolioController = asyncHandler(async (req, res) => {
  const published = req.body?.published !== undefined ? Boolean(req.body.published) : true;
  const portfolio = await setPortfolioPublished(req.user.id, published);
  res.json({ success: true, portfolio });
});

export const getPublicPortfolioController = asyncHandler(async (req, res) => {
  const portfolio = await getPublicPortfolioBySlug(req.params.slug);
  res.json({ success: true, portfolio });
});

export const generatePortfolioController = asyncHandler(async (req, res) => {
  const { resumeId } = req.body || {};
  if (!resumeId) {
    res.status(400);
    throw new Error("resumeId is required");
  }

  const resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
  if (!resume) {
    res.status(404);
    throw new Error("Resume not found");
  }

  const fullName = escapeHtml(resume.fullName || "Your Name");
  const email = escapeHtml(resume.email || "");
  const phone = escapeHtml(resume.phone || "");
  const summary = escapeHtml(resume.summary || "");
  const skillsHtml = (resume.skills || []).map((skill) => `<li>${escapeHtml(skill)}</li>`).join("");

  const linksHtml = (resume.links || [])
    .map((link) => {
      const label = escapeHtml(link?.label || "Link");
      let safeHref;
      try {
        safeHref = sanitizeExternalUrl(link?.url, { fieldName: "link" });
      } catch {
        safeHref = "";
      }
      if (!safeHref) return "";
      return `<li><a href="${escapeHtml(safeHref)}" rel="noopener noreferrer" target="_blank">${label}</a></li>`;
    })
    .filter(Boolean)
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8" /><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" /><title>${fullName}</title></head><body style="font-family:Arial,sans-serif;max-width:900px;margin:20px auto;color:#0f172a"><h1>${fullName}</h1><p>${email}${phone ? ` | ${phone}` : ""}</p><h2>Summary</h2><p>${summary}</p><h2>Skills</h2><ul>${skillsHtml}</ul>${linksHtml ? `<h2>Links</h2><ul>${linksHtml}</ul>` : ""}</body></html>`;

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.json({
    success: true,
    portfolio: {
      title: `${resume.fullName || "Portfolio"} Portfolio`,
      html
    }
  });
});
