# CareerIntelix AI — V2 Baseline & Recovery Report

**Report Date:** 2026-12-04  
**Base Git Commit:** `7921fbd` (`main` + uncommitted V1 stabilization, intelligence modules, CI, ESLint, Vitest, academic benchmark, and academic evidence package)  

---

## 1. Verified Baseline Architecture Counts
Claim checks against actual workspace on disk:
- **Frontend Pages (`frontend/src/pages/`):** **25** React JSX pages verified.
- **Backend Models (`backend/src/models/`):** **16** Mongoose schemas verified (`User`, `Resume`, `ResumeVersion`, `JobDescription`, `JobApplication`, `Analysis`, `CoverLetter`, `InterviewSession`, `Activity`, `CoachMessage`, `KnowledgeChunk`, `GitHubProfileSnapshot`, `LinkedInProfileSnapshot`, `UnifiedProfileSnapshot`, `CareerReadinessAssessment`, `LearningRoadmap`).
- **Backend Route Modules (`backend/src/routes/`):** **17** modules mounting **18** routers (`jobRouter` + `jobsRouter`).
- **Automated Tests:** **148 / 148** backend tests pass (`85.26s`, offline `MongoMemoryServer` + mocked AI/HTTP); **9 / 9** frontend Vitest + RTL tests pass (`1.55s` test runtime, `22.16s` total); Vite build exits `0` (`37.84s`, `3337` modules).
- **Academic Benchmark (`npm run evaluate:academic`):** JD Skill Extraction Precision = `0.88`, Recall = `1.0`, F1 = `0.9362` (JD parse mean `23.58 ms`, p95 `64.16 ms`; ATS score mean `9.22 ms`, p95 `22.05 ms`; Readiness calc `2.93 ms`; RAG lexical mean `0.89 ms`, p95 `2.96 ms`).

---

## 2. Measurable Frontend Bundle & Lint Baseline
- **ESLint Warnings (`44` total across workspace):**
  - Backend: **0 errors, 4 warnings** (`errorMiddleware.js` unused `next`; `jobMatchEngine.js` unused `extractSkills` & `resume`; `ocrService.js` unused `error`).
  - Frontend: **0 errors, 40 warnings** (`react-hooks/exhaustive-deps` & unused Lucide/Framer imports across `App.jsx`, `ErrorBoundary.jsx`, `FloatingCoach.jsx`, `VerificationBanner.jsx`, `AuthContext.jsx`, `CareerCoachPage.jsx`, `DashboardPage.jsx`, `InterviewPage.jsx`, `LandingPage.jsx`, `LatexStudioPage.jsx`, `OnboardingPage.jsx`, `ResumeAnalyzerPage.jsx`, `ResumeBuilderPage.jsx`, `RoadmapPage.jsx`).
- **Largest Vite Build Chunks (`frontend/dist/assets/`):**
  - `index-*.js`: **`509.3 KB`** (triggers >500 KB Vite warning)
  - `jspdf.es.min-*.js`: **`381.2 KB`**
  - `CategoricalChart-*.js`: **`301.3 KB`**
  - `html2canvas.esm-*.js`: **`197.6 KB`**
  - `index-*.css`: **`74.8 KB`**

---

## 3. Dependency & Gemini API Verification Findings

### A. Dependency Advisories (`npm audit --omit=dev`)
- **Backend (`1` moderate):** `qs` (`2.2.5 - 6.16.0`) DoS advisories (`GHSA-q8mj-m7cp-5q26` etc.) transitive via `express@4.22.1`. Resolvable via Express/qs lockfile update without breaking Express 4 API if patched `qs` matches semver range (needs isolated lockfile inspection).
- **Frontend (`2` advisories: `1` moderate, `1` high):** `react-router` / `react-router-dom` (`6.30.6`) open redirect via backslash (`GHSA-wrjc-x8rr-h8h6` / CVE-2026-53669) and trailing-slash ReDoS (`GHSA-x8j4-g9rr-8j87`). Fix requires migrating `react-router-dom` to **`^7.18.7`** (Library-mode `<BrowserRouter>` / `<Routes>` / `useNavigate` retains API compatibility while upgrading securely).

### B. Gemini Models, Embeddings & SDK Status (Verified 2026-12-04)
- **Embedding Model Sunset:** `text-embedding-004` (currently defaulted in `backend/src/config/env.js:42` and `aiService.js:6`) reached sunset on **Jan 14, 2026**; active GA standard is **`gemini-embedding-001`** (default `3072` dims or MRL adjustable, free tier `100` RPM / `30,000` TPM / `1,000` RPD).
- **Generative Model Routing:** Google deprecated legacy `gemini-2.5-flash` / `gemini-2.5-pro` identifiers for new AI Studio selections, automatically routing `gemini-2.5-flash` -> `gemini-3.5-flash-lite` effective **Dec 1, 2026**; adapter strings should remain env-configurable and tested against updated Gemini identifiers.
- **SDK Modernization:** `@google/generative-ai` (`0.21.0`) is legacy compared to the unified **`@google/genai`** SDK, which also supports server-issued short-lived **Ephemeral Tokens** (`POST /v1beta/auth_tokens`) for optional Gemini Live WebSocket audio (`BidiGenerateContentConstrained`) without exposing master keys to browsers.

---

## 4. Unresolved V1 Deployment Blockers & Migration / Rollback Strategy
- **Unresolved Blockers:** Live `MONGODB_URI` Atlas cluster provisioning, verified custom `RESEND_FROM_EMAIL` DNS domain, billing-enabled `GEMINI_API_KEY` for multi-user quotas, hosted isolated `latex-compiler` deployment (`LATEX_COMPILE_URL`), and starting Docker Desktop locally when testing container builds.
- **Migration & Rollback Strategy for V2:**
  1. **Additive MongoDB Schemas:** Every new field/collection in V2 (`ThemePreference`, `CoachThread`, `PublishedPortfolio`, `CalendarEvent`, `AdminAuditLog`, `CodingSubmission`) uses nullable defaults (`default: null` / `default: []`) so existing V1 documents remain 100% readable without destructive migrations.
  2. **Backward-Compatible Routes & Collections:** Retain existing V1 routes (`/api/coach/history`, `/api/analysis/*`, `/api/readiness/*`, `/api/roadmaps/*`) alongside new V2 routes (`/api/coach/threads`, `/api/portfolios`, `/api/agent/*`, `/api/admin/*`).
  3. **Feature-Flagged Optional Infrastructure:** Gemini Live Audio, Google/GitHub OAuth, and Redis/BullMQ queues sit behind explicit provider adapters & env flags, falling back gracefully to browser Web Speech, email+JWT auth, and synchronous execution on free tiers.
  4. **Clean Checkpoints:** Work release-by-release (`Release A` -> `D`), tagging/verifying green test suites (`npm test`, `vitest run`, `eslint`, `vite build`) after every batch so any regression isolates immediately via `git checkout -- <file>`.
