# Deployment & Production Readiness Report

---

## 1. Phase 12 — Deployment Infrastructure Inventory

| Component | Configured Platform / Mechanism | Config File(s) | Current Status |
| --- | --- | --- | --- |
| **Frontend Hosting** | **Vercel** (static Vite build -> `dist/`, SPA fallback rewrite) | `frontend/vercel.json`, `frontend/.env.example` | **CONFIGURED, NOT VERIFIED LIVE** (`npm run build` succeeds locally) |
| **Backend Hosting** | **Render** (`skillsync-api`, Node `22.20.0`, Frankfurt, free plan, rootDir `backend`, `npm ci --omit=dev`, `npm start`, `healthCheckPath: /api/health/ready`, `autoDeploy: false`) | `render.yaml`, `backend/.env.example` | **CONFIGURED, BLOCKED FOR DEPLOY** (Atlas URI stale, secrets `sync: false`) |
| **Database Hosting** | **MongoDB Atlas** (`MONGODB_URI` + optional `MONGODB_URI_STANDARD`) | `backend/src/config/db.js`, `render.yaml` | **BLOCKED** (`IMPLEMENTATION_REPORT.md` §15.1 & `README.md` §Deployment document `NXDOMAIN` on the shipped Atlas cluster hostname) |
| **LaTeX Compiler** | **Docker Container** (`debian:12-slim` -> `node:22-bookworm-slim` + Tectonic `0.17.0`, warmed `--only-cached` bundle) | `latex-compiler/Dockerfile`, `docker-compose.yml`, `server.mjs` | **LOCALLY FUNCTIONAL (`backend/.tools/tectonic.exe`), DOCKER DEFINED, NOT HOSTED IN CLOUD** |
| **OCR Engine** | **Tesseract OCR** (`tesseract` binary + `pdfjs-dist` + `@napi-rs/canvas`) | `backend/src/services/ocrService.js`, `render.yaml` | **LOCALLY FUNCTIONAL** (`tesseract.exe` installed locally); **EXPLICITLY DISABLED ON RENDER** (`OCR_ENABLED=false` in `render.yaml:64`) because Render native Node runtime lacks `tesseract-ocr` |
| **External AI Service** | **Google Gemini API** (`models/gemini-2.5-flash`, `text-embedding-004`) | `backend/src/services/aiService.js`, `env.js` | **CONFIGURED, UNVERIFIED IN AUDIT** (Free tier capped at `20` generate requests/day/model per docs; paid billing needed for production) |
| **Transactional Email** | **Resend HTTP API** (`https://api.resend.com/emails`) | `backend/src/utils/emailSender.js`, `env.js` | **SANDBOX-RESTRICTED** (`RESEND_FROM_EMAIL` unset -> falls back to `onboarding@resend.dev`, which delivers **only to the Resend account owner**) |
| **Google OAuth** | Removed | Removed in commit `1d0312b` | **REMOVED** (stale `GOOGLE_CLIENT_ID` remains in `.env.example` & `PRODUCTION_ENV_CHECKLIST.md`) |
| **CI/CD** | GitHub Actions / Pipelines | None | **NOT IMPLEMENTED** (`.github/` directory does not exist) |
| **Logging & Monitoring** | `morgan("dev")`, structured `console.error("[API_ERROR]" / "[AI_PROVIDER_ERROR]")` with key scrubbing | `app.js`, `errorMiddleware.js`, `aiService.js`, `emailSender.js` | **BASIC CONSOLE LOGGING ONLY** (no APM, Sentry, metrics, or log aggregation) |
| **Health Endpoints** | `GET /api/health` (liveness) & `GET /api/health/ready` (DB readiness `200`/`503`) | `backend/src/app.js:113–130` | **VERIFIED WORKING** (`npm test`) |
| **Backup Strategy** | None in repository | — | **NOT IMPLEMENTED** (relies entirely on MongoDB Atlas automated backups if configured on paid tier) |
| **Error Recovery** | `connectDB()` retries 3x + optional `MONGODB_URI_STANDARD` fallback; `aiService` retries once on malformed JSON & surfaces `AI_*` codes; `ocrService` / `documentParser` kill runaway workers/children cleanly | `db.js`, `aiService.js`, `documentParser.js`, `ocrService.js` | **GOOD APPLICATION-LEVEL RECOVERY**; process crashes rely on Render/Docker restart policy |

---

## 2. Environment Variable Requirements (`backend/.env.example` & `frontend/.env.example`)

### 2.1 Backend Required (Server refuses to boot if missing — `env.js:5–10`)
- `MONGODB_URI`
- `JWT_SECRET` (32+ random bytes recommended)
- `GEMINI_API_KEY`

### 2.2 Backend Optional / Production-Critical
- `PORT` (default `5000`; `.env.example` `5050`), `NODE_ENV` (`development` / `production`)
- `CLIENT_URL` (exact frontend origin, no trailing slash), `ALLOWED_ORIGINS` (comma-separated, wildcards rejected)
- `JWT_EXPIRES_IN` (`7d`), `MONGODB_URI_STANDARD`
- `GEMINI_MODEL` (`models/gemini-2.5-flash`), `GEMINI_EMBEDDING_MODEL` (`text-embedding-004`), `GEMINI_TIMEOUT_MS` (`45000`)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `REQUIRE_EMAIL_VERIFICATION` (`false`), `RESEND_TIMEOUT_MS` (`10000`)
- `LATEX_COMPILE_URL`, `LATEX_COMPILE_TOKEN`, `LATEX_BIN`, `LATEX_ALLOW_LOCAL` (`false`), `LATEX_TIMEOUT_MS` (`45000`), `LATEX_MAX_SOURCE_BYTES` (`200000`), `LATEX_MAX_OUTPUT_BYTES` (`5242880`)
- `OCR_ENABLED` (`true` locally, `false` in `render.yaml`), `TESSERACT_BIN`, `OCR_LANG` (`eng`), `OCR_MAX_PAGES` (`5`), `OCR_TIMEOUT_MS` (`30000`)
- `JOB_FETCH_TIMEOUT_MS` (`12000`), `DOCUMENT_PARSE_TIMEOUT_MS` (`10000`), `ATS_WEIGHTS_JSON`

### 2.3 Frontend Build-Time (`frontend/.env.example`)
- `VITE_API_BASE_URL` (`/api` locally via Vite proxy; must be `https://<api-host>/api` at Vercel build time)
- `VITE_BACKEND_URL` (`http://localhost:5050` for Vite dev proxy)

---

## 3. Faculty Mentor Demonstration Readiness (Today)

**Can the application be demonstrated successfully to a faculty mentor today?**

- **Cloud / Live Internet Demo:** **NO (BLOCKED).** The MongoDB Atlas cluster URI must be replaced with a live cluster, Render + Vercel services must be deployed and verified with `npm run verify:deploy`, and Gemini billing/quota must be confirmed.
- **Localhost Demo (`npm run dev:memory` + `frontend npm run dev`):** **YES — WITH CAVEATS:**
  1. **Database:** Local `cd backend && npm run dev:memory` boots the real Express server against an in-memory MongoDB (no Atlas required; data clears on exit unless `MEMORY_DB_PATH` is used, or use local MongoDB Community).
  2. **LaTeX & OCR:** Both `Tectonic 0.17.0` (`backend/.tools/tectonic.exe`) and `Tesseract-OCR` are installed on this Windows machine, so real PDF compilation and scanned-PDF OCR work locally right now.
  3. **AI Features:** Require a valid, non-exhausted `GEMINI_API_KEY` in `backend/.env` (unverified in this audit to avoid API cost). Deterministic ATS, JD parsing, job matching, LaTeX compilation, OCR, and Kanban tracking work even without Gemini.
  4. **Demo Pitfalls to Avoid Before Presenting:**
     - Do **not** click `"Entry"` or `"Lead"` in `OnboardingPage.jsx` (triggers HTTP `400` enum error).
     - Editing an existing resume in `ResumeBuilderPage.jsx` creates a duplicate resume instead of updating in place.
     - `ProfilePage.jsx` and `DashboardPage.jsx` display hardcoded activity strings if scrutinized.
     - LinkedIn/GitHub profile analysis and Career Twin **cannot** be demonstrated because they are not implemented.
