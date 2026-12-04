# CareerIntelix AI — Complete Technical & Implementation Audit

**Audit Date:** 2026-12-04  
**Repository Root:** `d:\Careeier Copilot GEN`  
**Base Commit:** `7921fbd` (`main` + uncommitted Phases 19–20 and Phases 0–17 work)  

---

## 1. Current Project Identity
- **Current Brand / Product Name:** **CareerIntelix AI**
- **Academic Title:** *CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development*
- **Previous Project Names:** SkillSync AI / AI Career Copilot (internal compatibility IDs like `skillsync-api`, `skillsync-deterministic-ats`, and `skillsync-deterministic-job-match` preserved cleanly).

---

## 2. Repository Structure & Metrics
- `frontend/` — React `18.3.1` SPA (`25` pages in `src/pages/`, `src/components/`, `src/context/AuthContext.jsx`, `src/test/smoke.test.jsx`).
- `backend/` — Express `4.21.0` API (`17` route modules in `src/routes/`, `controllers/`, `services/`, `middlewares/`, `utils/`, `16` Mongoose models in `src/models/`, `19` test suites in `test/`).
- `latex-compiler/` — Hardened `Tectonic 0.17.0` container (`Dockerfile`, `docker-compose.yml`).
- `.github/workflows/ci.yml` — Automated lint, test, and build workflow.
- `docs/` — Pre-existing audits (`docs/project-audit/`), implementation logs (`docs/implementation/`), and final reports (`docs/final/`).

---

## 3. Verified Technology Stack (Actual Manifest Versions)
- **Runtime:** Node.js `v24.15.0` (target `>=22.20.0`), npm `11.12.1`
- **Backend Core (`backend/package.json`):** `express@^4.21.0`, `mongoose@^8.7.1`, `jsonwebtoken@^9.0.2`, `bcryptjs@^2.4.3`, `helmet@^8.0.0`, `express-rate-limit@^8.5.2`, `cors@^2.8.5`, `multer@^1.4.5-lts.1`, `axios@^1.15.0`, `cheerio@^1.2.0`
- **Document & AI Engines:** `@google/generative-ai@^0.21.0` (`gemini-2.5-flash`, `text-embedding-004`), `pdf-parse@^1.1.1`, `pdfjs-dist@^4.10.38`, `mammoth@^1.12.0`, `@napi-rs/canvas@^0.1.100`, host `Tesseract OCR`, `Tectonic 0.17.0`
- **Frontend Core (`frontend/package.json`):** `react@^18.3.1`, `react-router-dom@^6.27.0`, `vite@^5.4.8` (`5.4.21`), `tailwindcss@^3.4.13`, `framer-motion@^12.38.0`, `recharts@^3.8.0`, `lucide-react@^1.0.1`, `jspdf@^4.2.1`, `html2canvas@^1.4.1`
- **Testing & Lint Dev Tooling:** Node Test Runner + `supertest@^7.3.1` + `mongodb-memory-server@^11.3.0`; `vitest@^2.1.8` + `@testing-library/react@^16.1.0` + `jsdom@^25.0.1`; `eslint` + `@eslint/js`

---

## 4. Database Collections (16 Mongoose Models)
`User`, `Resume`, `ResumeVersion`, `JobDescription`, `JobApplication`, `Analysis`, `CoverLetter`, `InterviewSession`, `Activity`, `CoachMessage`, `KnowledgeChunk`, `GitHubProfileSnapshot`, `LinkedInProfileSnapshot`, `UnifiedProfileSnapshot`, `CareerReadinessAssessment`, `LearningRoadmap` (evidence: `backend/src/models/`).

---

## 5. Security Controls & Authentication Mechanisms
- JWT bearer authentication (`protect` in `authMiddleware.js`), bcrypt salted password hashing, SHA-256 verification & reset tokens (`hashToken`), non-enumerating auth responses (`authController.js`), Helmet headers, allowlist CORS (`app.js`), 4 tiered rate limiters (`general`, `auth`, `upload`, `ai`), SSRF IP pinning (`ssrfGuard.js`), magic-byte + zip-bomb upload validation (`pdfSecurityMiddleware.js`, `documentParser.js`), prompt injection `untrusted()` delimiters (`aiService.js`), HTML escaping + CSP (`portfolioController.js`), zero `dangerouslySetInnerHTML`, and 16-collection `DELETE /api/profile` cascade (`profileService.js`).

---

## 6. Feature Classification (Strict Audit Evidence)

### Implemented & Verified
- User Auth, SHA-256 Email Verification & Reset Flow, 4-Tier Onboarding (`student|junior|mid|senior`), Profile Settings & 16-Model Account Deletion
- Structured 13-Section Resume Builder (`PUT` vs Save as New Copy), 3 Unified Templates (`ats-classic`, `modern-teal`, `compact-one-page`), Immutable Version Snapshots
- PDF/DOCX Resume Parser, Zip-Bomb Defense, and Optional Tesseract OCR Fallback (`parsedTextSource = "ocr"`)
- LaTeX Resume Studio with Safe Highlighting (`highlightLatexTokens`), TeX Escaping, Forbidden-Command Filtering, and Local Tectonic / Isolated HTTP Compilation
- Human-Approved Resume Copilot (`normalizeProposals`) & Cover Letter (`analysisService.js`) with Numeric + Unverified Skill Fabrication Detection
- Reproducible 9-Dimension Deterministic ATS Engine (`atsEngine.js`, SHA-256 `inputHash`), Deterministic JD Parser (`jdParser.js`), SSRF-Guarded URL Job Fetcher, Deterministic Job Match & Skill Gap Matrix (`jobMatchEngine.js`), 5-Status Job Application Tracker
- GitHub Public Profile & Repository Analyzer (`githubService.js`), Consent-Enforced LinkedIn PDF/Text Analyzer (`linkedinService.js`), Unified Canonical Skill Graph (`intelligenceService.js`), 6-Dimension Career Readiness Engine (`readinessService.js`), Persistent Learning Roadmap (`roadmapService.js`)
- Mock Interview Setup, 5-Question Generation, 0–10 `ScoreCircle` & Improvement Loop, Synced Grounded RAG Career Coach + Personal Knowledge Base UI (`CareerCoachPage.jsx`)
- Real Database-Backed Dashboard Heatmap, Badges, Notifications & History Analytics

### Partially Implemented / Bounded Scope
- **Portfolio HTML Generator (`portfolioController.js`):** Backend `/api/portfolio/generate` API is hardened against XSS and tested (`security.test.js`), marked `TODO` in `app.js:152` with no dedicated public hosted `/u/:slug` frontend UI yet.
- **Voice Interview (`InterviewPage.jsx`):** Uses browser `SpeechRecognition` dictation -> text evaluation (`voice-evaluate`), NOT acoustic audio/prosody analysis.
- **Multi-Thread Server Coach Persistence:** Primary `/api/coach/history` syncs server turns cleanly while multiple sidebar threads remain client `localStorage` scoped.

### Missing / Deferred (Future v2 Scope)
- Chrome MV3 JD Clipper extension, MongoDB Atlas `$vectorSearch`, OAuth SSO (Google/GitHub), University Faculty Mentor Portal, Autonomous LinkedIn scraping / Auto-Apply (explicitly excluded on legal/ToS/security grounds).

---

## 7. Known Defects & Deployment Blockers
- **Dependencies:** `npm audit --omit=dev` shows `1` moderate transitive `qs` advisory in backend and `2` upstream `react-router` advisories in frontend (`react-router-dom@6.27.0` -> v7 breaking upgrade deferred).
- **Local Host Docker Daemon:** Stopped during audit (`dockerDesktopLinuxEngine` unavailable), preventing live Docker image rebuild verification in this session (pre-existing `latex-compiler` contract verified via `latexRemote.test.js`).
- **Cloud Production Blockers (Manual Secrets Required):** Requires MongoDB Atlas URI (`MONGODB_URI`), 32+ byte `JWT_SECRET`, billing-enabled `GEMINI_API_KEY` (free tier allows limited daily calls), verified `RESEND_FROM_EMAIL` domain for external verification mail, and hosted `LATEX_COMPILE_URL`.

---

## 8. Academic Title Alignment & Production Readiness
- **Title Alignment:** **High Alignment** — Unifies resume/LaTeX/ATS, GitHub, consent LinkedIn, Unified Skill Graph, explainable Career Readiness, Personalized Learning Roadmap, and RAG Career Coach under one cohesive framework.
- **Production Readiness:** **Staging & Academic Submission Ready**; cloud go-live gated cleanly on secret provisioning and container deployment.
