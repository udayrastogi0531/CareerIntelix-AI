# CareerIntelix AI — Phase 0 Baseline Report

**Generated:** 2026-12-04  
**Workspace:** `d:\Careeier Copilot GEN`  
**Git Branch:** `main` (`7921fbd` — `feat: harden resume ingestion and compiler security`)  
**Audit Reference Baseline:** December 3, 2026 audit (`docs/project-audit/*`)

---

## 1. Repository & Working Tree Inspection

### 1.1 Existing Uncommitted Work (Preserved Untouched in Phase 0)
`git status -s` shows **16 modified tracked files** and **6 untracked entries**:
- **Modified Tracked Files:** `IMPLEMENTATION_REPORT.md`, `PRODUCTION_ENV_CHECKLIST.md`, `README.md`, `backend/.env.example`, `backend/package-lock.json`, `backend/package.json`, `backend/src/config/env.js`, `backend/src/models/Resume.js`, `backend/src/services/documentParser.js`, `backend/src/services/resumeService.js`, `backend/src/utils/emailSender.js`, `backend/test/api.integration.test.js`, `backend/test/helpers/documents.js`, `latex-compiler/Dockerfile`, `latex-compiler/README.md`, `render.yaml`
- **Untracked Files/Directories:** `backend/src/services/ocrRasterWorker.js`, `backend/src/services/ocrService.js`, `backend/test/emailSender.test.js`, `backend/test/ocr.test.js`, `latex-compiler/.dockerignore`, `docs/` (contains the 11 audit reports under `docs/project-audit/`)

These uncommitted modifications represent the **Phase 19 & Phase 20** OCR ingestion pipeline (`ocrService.js`, `ocrRasterWorker.js`, `pdfjs-dist`, `@napi-rs/canvas`, `Resume.parsedTextSource`), Resend email PII redaction/timeout hardening (`emailSender.js`), and isolated LaTeX compiler Docker build improvements documented in `IMPLEMENTATION_REPORT.md`.

### 1.2 Architecture & Component Inventory (Verified on Disk)
- **Backend (`backend/src/`):**
  - `11` Mongoose models (`Activity`, `Analysis`, `CoachMessage`, `CoverLetter`, `InterviewSession`, `JobApplication`, `JobDescription`, `KnowledgeChunk`, `Resume`, `ResumeVersion`, `User`)
  - `12` Express route modules (`analysisRoutes`, `authRoutes`, `coachRoutes`, `copilotRoutes`, `dashboardRoutes`, `interviewRoutes`, `jobRoutes`, `knowledgeRoutes`, `latexRoutes`, `portfolioRoutes`, `profileRoutes`, `resumeRoutes`) + `/api/health` & `/api/health/ready`
  - `14` backend test suites in `backend/test/*.test.js`
- **Frontend (`frontend/src/`):**
  - `20` page modules in `frontend/src/pages/`
  - Vite `^5.4.8` (`5.4.21` installed), React `18.3.1`, Tailwind CSS `3.4.13`
  - No frontend test runner or ESLint/TypeScript config currently installed (`backend/package.json` `"lint"` is an echo stub).
- **LaTeX Microservice (`latex-compiler/`):**
  - Standalone HTTP server (`server.mjs`), `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `verify.mjs`.

---

## 2. Live Executed Verification Results (Phase 0 Baseline)

| Check | Command | Exit Code | Observed Result | Scope / Notes |
| --- | --- | --- | --- | --- |
| **Backend Test Suite** | `cd backend; npm test` | `0` | **126 passed, 0 failed, 0 skipped** (`27.05 s`) | Covers all 14 `test/*.test.js` files using `mongodb-memory-server`, local `Tectonic 0.17.0`, local `Tesseract`, and mocked AI/Resend/remote-compiler calls |
| **Frontend Production Build** | `cd frontend; npm run build` | `0` | **Built cleanly** (`vite build` v5.4.21, `3325` modules transformed, `34.73 s`) | Pre-existing chunk warning: `dist/assets/index-B8Itoq8D.js` (`502.80 kB`) |
| **Backend Dependency Audit** | `cd backend; npm audit --omit=dev --json` | `1` | **13 vulnerabilities** (`2` critical, `9` high, `2` moderate) across `189` prod deps | Critical: `mongoose`, `proxy-addr`; High: `axios`, `nodemailer` (unused in `src/`), `body-parser`, `path-to-regexp`, `undici`, `@xmldom/xmldom`, `follow-redirects`, `form-data`, `ip-address`; Moderate: `morgan`, `qs` |
| **Frontend Dependency Audit** | `cd frontend; npm audit --omit=dev --json` | `1` | **8 vulnerabilities** (`0` critical, `4` high, `4` moderate) | High: `axios`, `follow-redirects`, `form-data`, `react-router`; Moderate: `@remix-run/router`, `dompurify`, `fflate`, `react-router-dom` |
| **Unused Package Check** | Scan `backend/src/**/*.js` for `nodemailer` | `0` matches | Confirmed `nodemailer ^8.0.7` is never imported in `backend/src/` | Safe candidate for removal |
| **Live External Integrations** | Gemini API / MongoDB Atlas / Resend / Cloud Deploy | Not Executed | Historical notes only (Atlas URI DNS issue / Resend sandbox) | Not executed cleanly without live credentials/cost guard |

---

## 3. Audit Cross-Check Summary

All 11 audit documents in `docs/project-audit/` match the current repository state at commit `7921fbd` + uncommitted Phase 19–20 changes:
1. **Verified Critical/High Issues Queued Immediately (Phase 1):**
   - `forgotPassword` returns `resetUrl` directly in API response (`authController.js`) + account enumeration risk (`404` vs `200`).
   - Backend (`13` vulns) and frontend (`8` vulns) dependency vulnerabilities + unused `nodemailer`.
   - `portfolioController.js` HTML XSS interpolation risk & unvalidated profile/job URLs.
   - `authLimiter` missing on `/resend-verification` & `/reset-password`; plaintext `verificationToken`; incomplete cascade on resume delete.
2. **Verified Stabilization Bugs Queued Next (Phase 2):**
   - `OnboardingPage.jsx` `experienceLevel` `"entry"`/`"lead"` enum mismatch with `User.js`.
   - `ResumeBuilderPage.jsx` duplicate `POST` save bug, incomplete section hydration, fake AI regex rewrites, and disconnected template IDs.
   - Hardcoded mock timelines/notifications/heatmaps/badges in `DashboardPage.jsx`, `ProfilePage.jsx`, `Navbar.jsx`, `HistoryPage.jsx`, and marketing/compliance mocks in `LandingPage.jsx`.
   - `ResumeAnalyzerPage.jsx` field mismatches (`strengths`/`missing_skills`), `JobTrackerPage.jsx` 5-col grid / `jobService.js` status strings, `InterviewPage.jsx` `ScoreCircle` 0–10 vs 0–100% scale & dead recording toggle, plus `0` interview tests.
3. **Major Academic Feature Gaps Queued After Stabilization (Phases 3–15):**
   - CareerIntelix AI rebranding across app UI & docs.
   - GitHub REST Analyzer (Phase 4), Authorized LinkedIn PDF/Structured Analyzer (Phase 5), Unified Skill Graph & Cross-Platform Profile Hub (Phase 6), Backend Career Readiness Engine (Phase 7), Persistent Learning Roadmap Tracker (Phase 8), GenAI/RAG Schema & Memory hardening (Phase 9), Unified UX/API/DB, Frontend/E2E/Security Tests, Academic Evaluation & Final `docs/final/` deliverables.
