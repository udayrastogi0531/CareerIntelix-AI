# CareerIntelix AI V2.1 — Baseline Full Application & UI/UX Audit

**Date:** 2026-12-05  
**Git Checkpoint:** `v2.1-pre-ui-upgrade` at `b947e53299188a198a8a08ba0bdf0321288faf1a` (`CareerIntelix-AI` `main`)  
**Live Deployment Endpoints Verified Before Upgrade:**
- Frontend: https://career-intelix-ai.vercel.app (`HTTP 200`, `2,356` B HTML shell)
- Backend API: https://careerintelix-api.onrender.com (`/api/health/ready`: `200`, `database: "connected"`, `databaseName: "careerintelix"`, after >25s Render Free cold start)
- LaTeX Compiler: https://careerintelix-latex.onrender.com (`/healthz`: `200`, `engine: "tectonic"`, `onlyCached: true`, `concurrency: 2`, `timeoutMs: 20000`, `maxSourceBytes: 200000`, `maxOutputBytes: 5242880`)

---

## 1. Baseline Test & Build Metrics (Before Changes)

| Area | Command | Baseline Result | Notes |
| --- | --- | --- | --- |
| Backend | `npm run lint && npm test` (`b947e53`) | **172 / 172 passed** (`0` failed, `0` skipped) | Academic eval PASS (`F1 = 0.9362`) |
| Frontend | `npm run lint && npm test` (`task-3471`) | **15 files / 37 / 37 passed** (`51.24s`) | Under simultaneous install contention 4 JSDOM tests exceeded default 5s timeout |
| Frontend Build | `npm run build` (`task-3471`) | **PASS (`32.29s`)** | `dist/` emitted `45` chunks; heavy `vendor-jspdf` (`391.22 kB`) + `vendor-html2canvas` (`201.42 kB`) + `ResumeBuilderPage` (`72.26 kB`) |
| Extension | `node --test tests/extractor.test.mjs` | **2 / 2 passed** | MV3 manifest & DOM extractor verified |
| Baseline Screenshots | Playwright + Chrome headless | **10 PNGs captured, `0` console/page errors** | Saved in [`docs/v2/screenshots/baseline/`](screenshots/baseline/) |

---

## 2. Critical Functional & Architectural Root Causes Discovered

1. **Broken Sidebar Navigation Routes (`App.jsx` vs `navigation.js` / `DashboardPage.jsx`):**
   - [`navigation.js`](../../frontend/src/config/navigation.js#L47-L49) links **Upload & OCR** to `/resume-upload` and **LaTeX Studio** to `/latex`, while [`App.jsx`](../../frontend/src/App.jsx#L192-L212) only mounts `/upload` and `/studio`. Clicking either sidebar link falls into `*` catch-all and silently redirects to `/dashboard` (observed directly in initial captures). Breadcrumbs on `/upload` and `/studio` also fall back to `Workspace > Career OS > Workspace` because [`ROUTE_META`](../../frontend/src/config/navigation.js#L100-L126) keys `/resume-upload` and `/latex`.
2. **Dead Search Buttons on 18 Protected Routes (`App.jsx`):**
   - [`AppLayout`](../../frontend/src/App.jsx#L88-L100) only receives `onOpenSearch={() => setPaletteOpen(true)}` on 8 routes (`/intelligence`, `/twin`, `/roadmap`, `/coding`, `/calendar`, `/workspace/:jobId`, `/admin`, `/interview/:sessionId/results`, `/communication`, `/portfolio-studio`, `/assistant`), leaving the **Quick search (`Ctrl K`)** buttons in `Sidebar` and `Navbar` non-functional (`undefined` click handler) on `/dashboard`, `/builder`, `/ats`, `/upload`, `/templates`, `/studio`, `/job-match`, `/job-tracker`, `/interview`, `/coach`, `/cover-letter`, `/history`, `/profile`, `/github`, `/linkedin`, `/readiness`, `/onboarding`, and `/resume`.
3. **`Live Score 18%` vs `Studio Diagnostics 0%` Contradiction (`ResumeBuilderPage.jsx`):**
   - [`ResumeBuilderPage.jsx`](../../frontend/src/pages/ResumeBuilderPage.jsx#L76-L94) initializes empty `form.experience`, `form.education`, and `form.projects` with `[initialExperience]`, `[initialEducation]`, and `[initialProject]` (length `1`). [`resumeScore`](../../frontend/src/pages/ResumeBuilderPage.jsx#L258-L272) checks `form.experience?.length`, `form.education?.length`, and `form.projects?.length` for truthiness, adding `3 × 6 = 18%` to a completely blank resume while [`estimateStudioDiagnostics`](../../frontend/src/utils/localAtsEstimator.js#L13-L90) returns `0%`.
4. **No Real PDF Preview (`ResumeBuilderPage.jsx` & `LatexStudioPage.jsx`):**
   - `ResumeBuilderPage` renders an HTML `<div>` card inside a narrow middle column and generates PDFs by screenshotting that DOM node via `html2canvas` + `jsPDF` (`~592 kB` total vendor payload), producing non-selectable raster PDFs that differ from Tectonic's LaTeX typography.
   - `LatexStudioPage` embeds `<iframe src={blobUrl#page=...}>`, failing cleanly on mobile browsers, lacking reliable multi-page counts when backend `parsePageCount` inspects compressed PDF streams (`? page(s)`), and bundling `page`/`zoom` changes via full iframe remount (`key={previewKey-page-zoom}`).
5. **Silent Overwrite & Missing Original PDF Review in Upload Flow (`resumeController.js` & `ResumeUploadPage.jsx`):**
   - [`uploadResumePdfDirectController`](../../backend/src/controllers/resumeController.js#L66-L74) defaults `targetResumeId` to `resumes[0]._id` whenever `resumeId` is omitted, silently mutating a user's existing resume instead of supporting explicit `mode: "create" | "replace" | "merge"`.
   - [`ResumeUploadPage.jsx`](../../frontend/src/pages/ResumeUploadPage.jsx#L33-L67) discards original PDF bytes immediately on upload, provides no `Original PDF` / `Edited Resume` / `Extracted Text` inspection tabs, and shows a disabled `<select>` below a "No resumes yet" card for new users (`07-resume-upload-baseline.png`).
6. **Render Cold-Start Fragility & Client Timeout (`latexService.js` & `api/client.js`):**
   - [`api/client.js`](../../frontend/src/api/client.js#L5-L7) configures no request timeout; [`latexService.js`](../../backend/src/services/latexService.js#L409) sets `env.latexTimeoutMs + 5000` (`50s`), risking cold-start failure when `careerintelix-latex` wakes from Render's 15-minute free-tier sleep (`~30-55s`) without an explicit compiler wake/preheat step or cold-start status stages in UI.
7. **Layout Cramping, Typography & Theme Override Debt (`index.css`, `App.jsx`, `ResumeBuilderPage.jsx`):**
   - `ResumeBuilderPage.jsx` (`1,702` lines, `72.26 kB` chunk) forces a 3-column grid capped by `<main className="... max-w-7xl ...">` inside [`App.jsx`](../../frontend/src/App.jsx#L105), starving the preview pane at `1280px`/`1366px`/`1440px` (`05-resume-studio-baseline.png`).
   - Section tabs use 13 decorative emojis (`📝`, `💼`, `🎓`, ...), while `JobTrackerPage` uses 5 status emojis (`🔖`, `📨`, `💬`, `🎉`, `❌`).
   - [`index.css`](../../frontend/src/index.css#L21-L125) relies on broad `!important` light-mode CSS overrides over hardcoded Tailwind dark classes and imports `Manrope`/`Sora` instead of an `Inter` + monospace design token hierarchy.
   - [`FloatingCoach.jsx`](../../frontend/src/components/FloatingCoach.jsx#L49-L61) floats at `bottom-6 right-6 z-50` directly over bottom-right workspace controls in Studio/Analyzer/Dashboard (`04-dashboard-empty-desktop.png`, `05-resume-studio-baseline.png`).
   - Empty `/studio` (`06-latex-studio-baseline.png`) shows a bare two-line dead-end message with zero CTAs.
8. **Service Worker Caching (`frontend/public/sw.js`):**
   - [`sw.js`](../../frontend/public/sw.js#L1-L45) caches `"/"` inside `SHELL_ASSETS` (`careerintelix-shell-v2`) and uses cache-first lookup when matching `SHELL_ASSETS`, risking stale HTML shells after Vercel redeployments if non-navigate fetches hit `/`.

---

## 3. Baseline Screenshot Inventory (`docs/v2/screenshots/baseline/`)

1. `01-landing-desktop.png` (`1440x900`) — Hero preview tabs truncated (`Determini...`, `JD Match ...`, `Career T...`, `Voice Inte...`, `Chrome E...`).
2. `02-landing-mobile.png` (`390x844`) — No horizontal overflow; interactive preview stacks vertically.
3. `03-auth-desktop.png` (`1440x900`) — Clean split auth card + OAuth section.
4. `04-dashboard-empty-desktop.png` (`1440x900`) — Verification banner + header + onboarding bar + empty KPI grid push actionable empty-state CTAs below the fold; floating coach button overlaps lower right corner.
5. `05-resume-studio-baseline.png` (`1440x900`) — `LIVE SCORE 18%` contradicts `Live Studio Diagnostics 0%`; 13 emoji section pills wrap heavily; narrow middle HTML preview; fixed diagnostics column crowds workspace.
6. `06-latex-studio-baseline.png` (`1440x900`) — Empty state on `/studio` offers zero buttons/links.
7. `07-resume-upload-baseline.png` (`1440x900`) — Disabled Target Resume dropdown + dropzone stacked beneath "No resumes yet" box without import review workflow.
8. `08-ats-analyzer-baseline.png` (`1440x900`) — Clean empty state when no resumes exist.
9. `09-job-match-baseline.png` (`1440x900`) — Form layout ready; comparison/evidence presentation can be tightened.
10. `10-interview-baseline.png` (`1440x900`) — Multi-mode setup panel cleanly visible; room for calmer progression cues and reduced clutter.
