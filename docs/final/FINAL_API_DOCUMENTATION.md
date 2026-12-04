# CareerIntelix AI — Final API Documentation

**Base URL:** `/api` (express JSON, `Authorization: Bearer <JWT>` for all protected routes)

---

## 1. Health & Auth

- `GET /api/health` — Liveness probe (`CareerIntelix AI API is running`).
- `GET /api/health/ready` — Readiness probe reflecting MongoDB connection state (`200` / `503`).
- `POST /api/auth/signup`, `POST /api/auth/login` — Register & authenticate (rate-limited via `authLimiter`).
- `GET /api/auth/verify-email?token=...`, `POST /api/auth/resend-verification` — SHA-256 single-use email verification; generic non-enumerating resend response.
- `POST /api/auth/forgot-password`, `GET /api/auth/reset-password/:token`, `POST /api/auth/reset-password` — Non-enumerating generic reset request & hashed single-use token consumption.

## 2. Profile & Dashboard

- `GET /api/profile`, `PATCH /api/profile`, `PUT /api/profile/personalization` — Manage career goals, experience level (`student|junior|mid|senior`), and HTTP/HTTPS-validated links.
- `DELETE /api/profile` — Permanently cascade-deletes user account and all records across all 16 collections.
- `GET /api/dashboard/stats` — Real stats, 21-day activity heatmap, badges, activity feed, and notifications.

## 3. Resumes, Parsing, Templates, LaTeX & Copilot

- `GET/POST /api/resumes`, `GET/PUT/DELETE /api/resumes/:id` — Resume CRUD + cascade cleanup (`ResumeVersion`, `CoverLetter`, `JobDescription` unlink).
- `POST /api/resumes/upload`, `POST /api/resumes/:resumeId/upload-pdf` — PDF/DOCX parsing with magic-byte validation, zip-bomb defense, and optional Tesseract OCR.
- `GET/POST /api/resumes/:id/versions`, `POST /api/resumes/:id/versions/:versionId/restore` — Immutable version snapshots.
- `PUT /api/resumes/:id/latex`, `POST /api/resumes/:id/latex/regenerate`, `POST /api/latex/compile` — LaTeX editing, escaping, and compilation via local Tectonic (`LATEX_ALLOW_LOCAL=true`) or isolated `LATEX_COMPILE_URL`.
- `POST /api/copilot/propose`, `POST /api/copilot/apply` — 8 structured resume copilot actions returning fabrication-checked proposals and applying only human-approved edits.
- `POST /api/portfolio/generate` — Generates CSP-hardened, HTML-escaped portfolio HTML from a resume (`API only`).

## 4. Job Matching, ATS, Cover Letters & Applications

- `POST /api/job/parse`, `POST /api/job/fetch` (SSRF IP-pinned URL fetch), `POST /api/job/upload`, `GET /api/job/descriptions`
- `POST /api/analysis/resume/:id`, `POST /api/analysis/job-match`, `POST /api/analysis/skill-gap`, `POST /api/analysis/generate-cover-letter`, `GET /api/analysis/cover-letters`, `PATCH /api/analysis/cover-letters/:coverLetterId`, `GET /api/analysis/history`
- `GET/POST /api/jobs`, `PATCH/DELETE /api/jobs/:id` — Job application pipeline tracker (`saved|applied|interviewing|offered|rejected`).

## 5. Multiplatform Intelligence, Readiness, Roadmap, Interview & Coach

- **GitHub (`/api/github`):** `GET /profile`, `POST /analyze`, `DELETE /profile`
- **LinkedIn (`/api/linkedin`):** `GET /profile`, `POST /import-pdf` (`profilePdf`), `POST /analyze` (consent enforced, URL-only rejected `400 LINKEDIN_URL_ONLY_UNSUPPORTED`), `PUT /profile`, `DELETE /profile`
- **Unified Profile (`/api/intelligence`):** `GET /profile`, `POST /confirm-skill`
- **Readiness (`/api/readiness`):** `GET /`, `POST /assess`
- **Roadmaps (`/api/roadmaps`):** `GET /`, `POST /generate`, `PATCH /:roadmapId/milestones/:milestoneId`
- **Interviews (`/api/interviews`):** `GET /`, `POST /generate`, `POST /:id/evaluate`, `POST /:id/improve`, `POST /voice-evaluate`
- **Coach & RAG Knowledge (`/api/coach`, `/api/knowledge`):** `POST /api/coach/chat`, `GET /api/coach/history`, `DELETE /api/coach/history`, `GET /api/knowledge/documents`, `POST /api/knowledge/documents`, `DELETE /api/knowledge/documents/:documentId`, `POST /api/knowledge/sync`
