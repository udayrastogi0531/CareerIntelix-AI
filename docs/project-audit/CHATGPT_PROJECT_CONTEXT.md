# ChatGPT / AI Assistant Project Handover Context (`CareerIntelix AI` / `SkillSync AI`)

> **Purpose:** Self-contained technical handover summarizing the exact, verified state of the repository at `d:\Careeier Copilot GEN` as of **December 3, 2026**, so an AI assistant without filesystem access can reason accurately about architecture, bugs, gaps, and next steps. All secrets/PII are excluded.

---

## 1. Project Identity & Current Repository State

- **Proposed Academic Title:** *CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development.*
- **Actual Naming in Codebase:** Codebase uses **SkillSync AI** (docs, `README.md`, `render.yaml`, `atsEngine.js`, `AuthPage.jsx`) and **AI Career Copilot** (`package.json`, `index.html`, `Navbar.jsx`, `LandingPage.jsx`, `emailSender.js`). **`CareerIntelix` does not appear anywhere in source code yet.**
- **Git Status:** Branch `main`, latest commit `7921fbd` (*"feat: harden resume ingestion and compiler security"*). Working tree has **16 modified + 5 untracked files** adding local Tesseract OCR (`ocrService.js`, `ocrRasterWorker.js`, `ocr.test.js`), Resend email PII redaction/timeouts (`emailSender.js`, `emailSender.test.js`), and `.dockerignore`.
- **Architecture Style:** MERN monolith (`backend/` Express ESM + `frontend/` React 18 Vite SPA) + optional isolated `latex-compiler/` Docker microservice. No Python/LangGraph sidecar.

---

## 2. Verified Technology Stack

- **Frontend (`frontend/`):** React `18.3.1`, Vite `5.4.8` (built `5.4.21`), React Router `6.27.0`, Tailwind CSS `3.4.13`, Framer Motion `12.38.0`, Recharts `3.8.0`, Axios `1.7.7`, Radix UI primitives, `lucide-react`, `sonner`, `html2canvas` `1.4.1`, `jspdf` `4.2.1`.
- **Backend (`backend/`):** Node.js (`v24.15.0` local / `22.20.0` in `render.yaml`), Express `4.21.0`, Mongoose `8.7.1`, `@google/generative-ai ^0.21.0` (`models/gemini-2.5-flash` + `text-embedding-004`), `jsonwebtoken 9.0.2`, `bcryptjs 2.4.3`, `helmet 8.0.0`, `express-rate-limit 8.5.2`, `cors 2.8.5`, `multer 1.4.5-lts.1`, `pdf-parse 1.1.1`, `mammoth 1.12.0`, `cheerio 1.2.0`, `pdfjs-dist 4.10.38`, `@napi-rs/canvas 0.1.100`, `axios 1.15.0`.
- **System / Container Binaries:** `Tectonic 0.17.0` (installed in `backend/.tools/tectonic.exe` + Docker `latex-compiler/Dockerfile`), `Tesseract OCR` (`tesseract.exe` installed locally; disabled on Render via `OCR_ENABLED=false`).
- **Removed / Unused Tech:** **Google OAuth was removed** in commit `1d0312b` (only stale `GOOGLE_CLIENT_ID` remains in `.env.example`). **`nodemailer ^8.0.7` is installed in `backend/package.json` but never imported** (emails use Resend HTTP API via `axios`).

---

## 3. Feature Status Summary

### Verified Working Features (Backend + Tests Passing)
- Email/password signup, login, bcrypt hashing, JWT auth (`protect` middleware), `userId`-scoped ownership checks.
- Resume CRUD + editable field allowlist (mass-assignment protected) + cascading delete of `Analysis`/`InterviewSession` (note: `ResumeVersion`/`CoverLetter` not cascaded).
- Worker-isolated PDF/DOCX upload (`192 MB` heap, `10 s` timeout, magic-byte validation, encrypted-PDF check, DOCX ZIP-bomb/ZIP64 pre-flight).
- Scanned-PDF OCR fallback (`ocrService.js` + `ocrRasterWorker.js` + `tesseract` `stdin`/`stdout`, <=5 pages, <=6 Mpx/page, `parsedTextSource: "ocr"`).
- LaTeX Resume Studio (`LatexStudioPage.jsx` + `latexService.js` + `latexTemplates.js`): 3 templates (`ats-classic`, `modern-teal`, `compact-one-page`), Tectonic compilation with command/package allowlist & `\csname` block, line-numbered errors, 40-snapshot `ResumeVersion` history & restore.
- Job Description Intelligence (`jdParser.js`, `jobFetchService.js`, `ssrfGuard.js`): paste, PDF/DOCX/TXT upload, SSRF-hardened URL fetch (DNS pinning, private/metadata IP block, JSON-LD extraction).
- Deterministic ATS Engine (`atsEngine.js` `v2.0.0`): 9 weighted dimensions, auto-renormalization for resume-only mode, `sha256` `inputHash`, configurable `ATS_WEIGHTS_JSON`.
- Deterministic Job Match & Skill-Gap Engine (`jobMatchEngine.js` `v1.0.0`) + canonical `SKILL_CATALOG` (`skillDictionary.js`): critical gaps sorted by JD frequency, requirement matrix with resume evidence snippets, static `RESOURCE_LIBRARY` + `PROJECT_IDEAS` roadmap.
- AI Resume Copilot (`/api/copilot/propose` & `/apply`): 8 actions, diff review modal, `fabricationRisk` numeric-claim detection, stale-`before` rejection, auto-snapshot before apply.
- RAG Knowledge Retrieval (`knowledgeService.js` + `KnowledgeChunk`): MongoDB `Number[]` embeddings + in-memory cosine similarity (`0.75 * vec + 0.25 * lex`), explicit `lexical` fallback, per-user isolation. (Curated 10-article base in `careerKnowledge.js`.)
- Explicit AI error honesty (`AiProviderError`: `AI_RATE_LIMITED`, `AI_AUTH_FAILED`, `AI_TIMEOUT`, `AI_INVALID_RESPONSE`, `AI_PROVIDER_FAILED`)—no fabricated fallbacks.

### Implemented But Unverified (in Live Execution) or Partially Implemented
- **Live Gemini AI Generation:** All 5 generative endpoints (`atsNarrative`, `jobMatchNarrative`, `copilot/propose`, `cover-letter`, `coach/chat`, `interviews/*`) were not called live in this audit to avoid API costs; `aiService.buildSkillGapRoadmapWithAI` exists but is unused dead code.
- **Mock Interviews (`/api/interviews/*`):** Full backend + frontend (`InterviewPage.jsx`) exist, including 5 Easy->Hard questions, evaluation (0–10), improvement loop, and Web Speech API voice transcript WPM/filler analysis—**but 0 automated tests cover `/api/interviews/*`**, and `ScoreCircle` has a 0–10 vs 0–100% scale bug.
- **Cover Letters:** Full backend (`CoverLetter` model, 4 tones, numeric warning check) & frontend (`CoverLetterPage.jsx`, `jsPDF` export), live AI unverified in audit.
- **RAG UI & Coach History:** `CareerCoachPage.jsx` uses `localStorage` threads and ignores `GET/DELETE /api/coach/history`; `/api/knowledge/documents` has **no frontend UI**.
- **Portfolio HTML API (`POST /api/portfolio/generate`):** Backend-only, unescaped HTML (XSS risk), no UI.
- **Email Delivery:** Resend API works in mocked tests, but `RESEND_FROM_EMAIL` is unset (`onboarding@resend.dev` only delivers to Resend account owner), so `REQUIRE_EMAIL_VERIFICATION` is `false`.
- **Docker LaTeX Container (`latex-compiler/`):** Complete `Dockerfile`/`docker-compose.yml`/`server.mjs`/`verify.mjs`; remote client tested via mocks in `latexRemote.test.js`, live container not run in this audit.

### Missing / Not Implemented Features (Critical Gaps vs. Academic Title)
- **GitHub Profile & Repo Analysis:** `NOT IMPLEMENTED` (only a plain URL string in `User.profile.github`).
- **LinkedIn Profile Analysis:** `NOT IMPLEMENTED` (only a plain URL string in `User.profile.linkedin`).
- **Multiplatform Profile Synthesizer:** `NOT IMPLEMENTED`.
- **Backend Career Readiness Assessment Engine:** `NOT IMPLEMENTED` (only a simple 3-term frontend average in `DashboardPage.jsx:134–143`).
- **Persistent Personalized Skill Development Tracker:** `PARTIALLY IMPLEMENTED` (only stateless JD-gap roadmap; no progress persistence).
- **Career Twin:** `NOT IMPLEMENTED` (0 references).
- **Resumable Agentic Workflows (`WorkflowRun` / SSE / Tool Calling):** `NOT IMPLEMENTED`.
- **Google OAuth:** `NOT IMPLEMENTED` (removed in `1d0312b`).

---

## 4. Database Models (11 Collections in `backend/src/models/`)

1. `User` (`stats`, `personalization`, `profile`, `verificationToken`, `resetPasswordToken`)
2. `Resume` (`userId`, 11 sub-schemas, `parsedText`, `parsedTextSource`, `latexSource`, `templateId`, `latexMode`, `lastCompiledAt`)
3. `ResumeVersion` (max 40 snapshots per resume)
4. `JobDescription` (`sourceType: pasted|upload|url`, `rawText`, `parsed`)
5. `Analysis` (`analysisType: resume|job-match|skill-gap|resume-improve|cover-letter|workflow`, `inputHash`, `engineVersion`)
6. `CoverLetter` (`tone`, `content`, `highlights`, `model`)
7. `JobApplication` (`status`: `saved|applied|interviewing|interview|offered|offer|rejected`)
8. `InterviewSession` (`questions`, `questionMeta`, `answers`, `evaluation`, `improvementLoop`)
9. `CoachMessage` (`role`, `content`, `actions`, `citations`, `retrieval`)
10. `KnowledgeChunk` (`userId` nullable for curated, `embedding: [Number]`, `embedded`, `knowledgeVersion`)
11. `Activity` (`type: ATS|JOB_MATCH|INTERVIEW`, `data`)

---

## 5. Known Bugs, Mocks & Security Findings (Observed in Code)

1. **[CRITICAL Security]** `authController.js:346` returns `resetUrl` (raw reset token) in `POST /api/auth/forgot-password` JSON response without a `NODE_ENV` guard!
2. **[CRITICAL Dependencies]** `npm audit --omit=dev` reports `13` backend vulns (`2 critical`: `mongoose`, `proxy-addr`; `9 high` incl. unused `nodemailer`, `axios`, `body-parser`, `path-to-regexp`, `undici`) and `8` frontend vulns (`4 high`, `4 moderate`).
3. **[HIGH XSS]** `portfolioController.js:17` interpolates resume fields into raw HTML unescaped.
4. **[BUG]** `OnboardingPage.jsx:332` sends `"entry"`/`"lead"` experience levels, failing `User.js:42` enum (`["student","junior","mid","senior"]`) with HTTP 400.
5. **[BUG]** `ResumeBuilderPage.jsx:473` always calls `POST /api/resumes` instead of `PUT /api/resumes/:id`, and `hydrateFormFromResume` drops 8 sections.
6. **[BUG]** `InterviewPage.jsx:22` `ScoreCircle` treats 0–10 score as 0–100%; top `recordingState` toggle is cosmetic.
7. **[BUG]** `ResumeAnalyzerPage.jsx:574,587` checks `result.strengths` / `result.missing_skills` instead of `ai_strengths` / `missingSkills`; `JobTrackerPage.jsx:198` puts 5 columns in `lg:grid-cols-4`; `jobService.js:62–65` checks `"interview"`/`"offer"` instead of `"interviewing"`/`"offered"`.
8. **[MOCK UI LEAKS]** `ProfilePage.jsx:30` hardcoded `recentActivity`; `Navbar.jsx:32` hardcoded `notifications`; `DashboardPage.jsx:200–238` fake `"AWS Engineer"` / `"Nimbus Labs"` timeline strings; `HistoryPage.jsx:84,257` fake `fallbackHeatmap` & hardcoded `badges`; `LandingPage.jsx` claims SOC2/GDPR/LinkedIn/Notion integrations and SaaS pricing.

---

## 6. Observed Test Results & Deployment Blockers

- **Backend `npm test`:** **126 / 126 passed** (`0` failed, `0` skipped, `48.33 s`) using `mongodb-memory-server`, local `Tectonic 0.17.0`, local `Tesseract-OCR`, and mocked AI/email/remote-compiler boundaries.
- **Frontend `npm run build`:** **Passed** (`vite build` `28.98 s`, `3,325` modules).
- **Missing Checks:** `0` frontend tests, `0` interview tests, `0` ESLint/TS checks, `0` CI/CD workflows.
- **Deployment Blockers:** Shipped `MONGODB_URI` Atlas hostname reported `NXDOMAIN`; Gemini free tier limited to `20 req/day/model`; Resend domain unverified; Render disables OCR (`OCR_ENABLED=false`) and lacks remote `LATEX_COMPILE_URL`.

---

## 7. Key Source File Map

- Backend entry & config: `backend/src/app.js`, `backend/src/server.js`, `backend/src/config/env.js`, `backend/src/config/db.js`
- AI & RAG: `backend/src/services/aiService.js`, `backend/src/services/knowledgeService.js`, `backend/src/data/careerKnowledge.js`, `backend/src/services/resumeCopilotService.js`
- Deterministic engines: `backend/src/services/atsEngine.js`, `backend/src/services/jobMatchEngine.js`, `backend/src/services/jdParser.js`, `backend/src/utils/skillDictionary.js`
- Security & Docs/OCR/LaTeX: `backend/src/utils/ssrfGuard.js`, `backend/src/services/jobFetchService.js`, `backend/src/services/documentParser.js`, `backend/src/services/ocrService.js`, `backend/src/services/latexService.js`, `latex-compiler/server.mjs`
- Frontend core: `frontend/src/App.jsx`, `frontend/src/api/client.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/*`
