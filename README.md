# CareerIntelix AI (formerly SkillSync AI / AI Career Copilot)

<div align="center">
  
  [![Local Verification](https://img.shields.io/badge/Status-Locally--Verified-10b981?style=for-the-badge&logo=github)](IMPLEMENTATION_REPORT.md)
  [![Deploy Pending](https://img.shields.io/badge/Cloud-Deploy--Pending-f59e0b?style=for-the-badge&logo=cloud)](IMPLEMENTATION_REPORT.md)
  [![Security Vetted](https://img.shields.io/badge/Security-Thoroughly--Hardened-red?style=for-the-badge&logo=snyk)](https://github.com)
  [![AI Core](https://img.shields.io/badge/AI--Core-Gemini--2.5-f59e0b?style=for-the-badge&logo=google)](https://github.com)

  <p align="center">
    <strong>Advanced enterprise-grade MERN application for resume optimization, ATS score auditing, dynamic job matching, adaptive mock interviews, and automated conversational coaching powered by generative AI.</strong>
  </p>

</div>

---

## 🏛️ System Architecture

CareerIntelix AI is designed with an industry-grade, security-hardened MERN architecture. The system decouples client presentation from core orchestration, leveraging specialized middleware layers to filter traffic, assert binary validity, compute deterministic ATS/Readiness/Skill-Graph analytics, and orchestrate AI services with schema validation and dynamic failover capabilities.

```mermaid
graph TD
    classDef client fill:#0ea5e9,stroke:#0284c7,stroke-width:2px,color:#fff;
    classDef server fill:#0f172a,stroke:#334155,stroke-width:2px,color:#fff;
    classDef db fill:#10b981,stroke:#059669,stroke-width:2px,color:#fff;
    classDef third fill:#f59e0b,stroke:#d97706,stroke-width:2px,color:#fff;

    subgraph Frontend [Vite React Client]
        UI["Glassmorphic UI Pages"]:::client
        Axios["Axios Interceptor (401 Redirects)"]:::client
    end

    subgraph Backend [Express Node Server]
        RL["Express Rate Limit Guard"]:::server
        AuthM["JWT Authorization Shield"]:::server
        MagicCheck["Magic Bytes PDF Guard"]:::server
        EnvGuard["Production Startup Guards"]:::server
        
        subgraph CoreControllers [API Controllers]
            AuthController["Auth Controller"]:::server
            ResumeController["Resume Controller"]:::server
            AIController["AI Services Controller"]:::server
        end

        subgraph ResilienceEngine [AI Engine Wrapper]
            GeminiAPI["Google Gemini 2.5 API"]:::third
            ErrorMapping["Explicit AI_* error codes"]:::server
        end
    end

    subgraph Storage [Database]
        MongoCloud["MongoDB (Atlas in production)"]:::db
    end

    UI --> Axios
    Axios --> RL
    RL --> AuthM
    AuthM --> MagicCheck
    MagicCheck --> CoreControllers
    
    AuthController --> MongoCloud
    ResumeController --> MongoCloud
    
    AIController --> GeminiAPI
    GeminiAPI -- failure (never fabricated output) --> ErrorMapping
```

---

## 🛠️ The Tech Stack

| Layer | Technologies Used | Key Benefits |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite + Tailwind CSS + Framer Motion + Recharts | Fast HMR bundles, dark-glass aesthetics, GPU-accelerated responsive transitions |
| **Backend** | Node.js ESM + Express 4 (`^4.21.0`) + Multer + `pdf-parse` + Axios | Asynchronous I/O; uploaded PDF/DOCX files are parsed in timeout-bounded workers cleanly |
| **Database** | MongoDB Atlas / Mongoose | 24 collections across career lifecycle, vector RAG, coaching threads, assistant audit logs & full data export/cascade deletion |
| **AI Engine** | Google `@google/genai@^3.7.0` (`gemini-2.5-flash` & `gemini-embedding-001`) | Structured JSON schemas, SSE token streaming, versioned vector embeddings, explicit `AI_*` errors, zero fabricated fallbacks |
| **LaTeX** | Tectonic 0.17 / pdfLaTeX in a sandbox, or a remote isolated compiler | Real PDF output, command/package allowlists, line-numbered errors |
| **Deterministic engines** | `atsEngine`, `jobMatchEngine`, `jdParser`, `skillDictionary`, `intelligenceService`, `readinessService`, `roadmapService` | Explainable scores, dynamic missing-data renormalization, canonical skill graphs, input hashing for reproducibility |
| **Email Service** | Resend API Developer Suite | Automated verification tokens, custom onboardings, secure forgot-password loops |
| **Security** | Express Rate Limit + Helmet + Cryptographic Crypto + BcryptJS | Advanced hashing, sandbox DDoS defenses, Clickjacking & XSS mitigation |

---

## ✨ Core Features & Upgrades

### 🔒 Enterprise-Grade Security Hardening
*   **🛡️ Multi-Zone Rate Limiting**: Throttles suspicious traffic patterns with explicit HTTP `429 Too Many Requests` JSON replies, segregating limits into zones (general 200/min, auth 60/15 min, uploads 15/15 min, AI + compile 60/15 min).
*   **📄 Magic Bytes Binary Verification**: Inspects the first 4 bytes of uploaded documents in the memory buffer (`%PDF` / `25 50 44 46`). Malicious scripts spoofing `.pdf` MIME extensions are instantly terminated with HTTP `400 Invalid PDF`.
*   **🧾 Scanned-resume OCR**: an image-only PDF is rendered page by page in a capped worker thread and read by Tesseract in a child process (no shell, allow-listed environment, 30 s deadline, 5 pages, 6 Mpx per page, nothing written to disk). Recognised text is normalised, validated and stored with `parsedTextSource: "ocr"`; when no engine is installed the upload returns `503 OCR_UNAVAILABLE` instead of a blank resume. Requires the Tesseract binary — see [PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md) §5.
*   **🛡️ Startup Validation Guards**: Server halts immediately if core configuration strings (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`) are missing, while outputting high-contrast warnings for missing secondary options to guarantee flawless local failovers.

### ✉️ Verification & Transactional Email Workflows
*   **✉️ Email Verification (opt-in)**: Registers users as unverified and sends a crypto-token link via Resend. Login is blocked with `403 EMAIL_UNVERIFIED` only when `REQUIRE_EMAIL_VERIFICATION=true`, because the shared `onboarding@resend.dev` sandbox sender cannot deliver to other people until a domain is verified. See [PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md) §4.
*   **🎉 Premium Welcome Onboardings**: Success activations trigger automated welcome templates directing users through their Cockpit utilities.
*   **🔑 Password Recovery Recalls**: Sends reset links matching cryptographic tokens that safely expire in 1 hour.

### 🧪 LaTeX Resume Studio
*   **🧾 Source + live PDF**: split-view LaTeX editor with syntax highlighting, draggable panes, undo/redo, autosave, version history, restore, and PDF/.tex download.
*   **🔒 Sandboxed compilation**: Tectonic `--untrusted` (or pdfLaTeX `-no-shell-escape`) in a temp directory with timeouts, output limits, a package allowlist, and explicit rejection of `\write18`, `\input`, `\read`, `\csname` (dynamic command construction) and PDF-embedding primitives. Production forwards to an isolated compiler via `LATEX_COMPILE_URL` instead of running TeX on the API host. Note that Tectonic's `--untrusted` blocks shell escape but not file reads, so the command filter and the container's filesystem view are the real controls. The container is verified on Docker: non-root, read-only rootfs, zero capabilities, `no-new-privileges`, 512 MiB/no swap, 64 PIDs, 1 CPU, no egress, no published port, and `verify.mjs` 17/17 inside it.
*   **🧭 Line-level errors**: compilation failures return parsed errors with line numbers that jump the editor to the offending line.

### 🎯 Deterministic ATS Engine
*   **📐 Explainable and reproducible**: required/preferred skill match, keyword coverage, experience, role, education, section completeness, formatting warnings, and achievement evidence are computed in code with configurable weights (`ATS_WEIGHTS_JSON`), an engine version, and a SHA-256 input hash. Identical inputs always produce an identical score.
*   **🧮 Non-applicable dimensions are excluded and the remaining weights renormalised** rather than scored as zero, so a resume-only scan is not punished for the missing job description.
*   **🧠 Gemini adds commentary, never the score**, and it is always labelled as AI commentary. If the provider fails, the API returns an explicit error code instead of inventing a result.

### 🔍 Job Description Intelligence
*   **📥 Paste, upload, or fetch**: paste text, upload PDF/DOCX/TXT, or fetch a public posting URL (JSON-LD `JobPosting` first, then page containers).
*   **🛡️ SSRF-hardened fetching**: protocol/port/credential checks, private, loopback, link-local, CGNAT and cloud-metadata blocking, per-hop redirect validation, and DNS pinning so the validated address is the address used.
*   **🧾 Review before scoring**: extracted title, company, location, responsibilities, required/preferred skills, experience, education, and keywords are shown to you first; blocked or JS-only pages ask you to paste instead of guessing.

### ✍️ AI Resume Copilot with human approval
*   **🆚 Diff review**: tailor to a job, improve a summary or a selected bullet, improve projects, find missing keywords, fix ATS formatting, shorten to one page, and explain LaTeX errors — every change is proposed as a before/after diff.
*   **✅ Nothing is written without approval**: approved proposals are validated against the current document, a version is snapshotted first, and new numeric claims are flagged because they were not in your resume.

### 🔎 Honest AI behaviour
*   **⚠️ No fabricated fallback**: if the Gemini key is invalid, rate-limited, or times out, the affected feature returns a structured `AI_*` error. The old behaviour of returning invented scores, cover letters, and interview questions is gone.

### 💼 Career Cockpit Dashboard
*   **📊 Unified Mission Control**: Includes a Career Readiness Index aggregated gauge, active checklists progress widgets, recent activity feeds, and recent scores tracking.
*   **⚡ Kanban Job Tracker**: Move applications smoothly through customized pipelines with a dynamic drag-and-drop board.
*   **🎙️ Voice AI Mock Interview & Communication Coach**: Practice 9 interview modes with explicit turn state tracking, WPM/filler telemetry, live-token adapter support (`GEMINI_LIVE_ENABLED`), plus English/Hindi/Hinglish communication coaching (`/communication`).
*   **🧬 Persistent AI Career Twin (`/twin`) & Controlled Assistant (`/assistant`)**: Explore your unified canonical skill graph with What-If simulations & editable memory, stream multi-thread grounded RAG coaching (`/coach`), and launch read/write agentic workflows with mandatory human approval checkpoints.
*   **🧩 Chrome MV3 Extension (`extension/`) & Public Showcase (`/u/:slug`)**: Extract active job pages strictly on manual click via revocable `ciext_...` tokens, track deadlines in Career Calendar (`/calendar` + `.ics` export), practice coding hints/complexity review (`/coding` with `501` sandbox contract), and publish PII-safe portfolios (`/portfolio-studio`).

---

## ⚡ Quick Start (3 Minutes)

### Installation

1. **Clone & Open Project**
   ```bash
   git clone https://github.com/udayrastogi0531/CareerIntelix-AI.git
   cd CareerIntelix-AI
   ```

2. **Backend Configuration**
   ```bash
   cd backend
   npm install
   ```
   Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/career_copilot
   JWT_SECRET=your_super_strong_jwt_secret_key
   GEMINI_API_KEY=your_google_gemini_api_key
   CLIENT_URL=http://localhost:5180
   RESEND_API_KEY=your_resend_api_key
   ```

3. **Optional: OCR for scanned resumes**
   ```bash
   # Windows: winget install --id UB-Mannheim.TesseractOCR  (adds it to PATH)
   # macOS:  brew install tesseract
   # Debian/Ubuntu: sudo apt-get install tesseract-ocr
   tesseract --version   # must print a version
   ```
   Without it every other feature works; only image-only PDF uploads are refused with
   `503 OCR_UNAVAILABLE`. Set `TESSERACT_BIN` if the binary is not on `PATH` (for example
   `C:\\Program Files\\Tesseract-OCR\\tesseract.exe`), and `OCR_ENABLED=false` to turn the
   feature off deliberately. See [PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md) §5.

4. **Frontend Configuration**
   ```bash
   cd ../frontend
   npm install
   ```
   Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

5. **Chrome MV3 Extension Setup (Optional Local Load)**
   - Generate or load unpacked from [`extension/`](extension/manifest.json) (see [`extension/INSTALL_GUIDE.md`](extension/INSTALL_GUIDE.md)):
     1. Open `chrome://extensions` and enable **Developer mode**.
     2. Click **Load unpacked** and select the `extension/` folder.
     3. In the popup, click **Connect CareerIntelix Account →** to authorize a revocable scoped `ciext_...` token from `/profile?connectExtension=1`.

### Running Locally

**Terminal 1 - Backend Node Server:**
```bash
cd backend
npm run dev
```
*Expected: `MongoDB connected` + `Server running on port 5000`*

No MongoDB handy? `npm run dev:memory` boots the same API against a disposable in-memory
MongoDB (data is lost on exit — development only).

**Run the test suite** (deterministic engines, SSRF, LaTeX compile, remote-compiler contract, and API integration on an in-memory MongoDB):
```bash
cd backend && npm test
```

**Verify against live services** (each script is opt-in; none run during `npm test`):
```bash
cd backend
npm run verify:ai           # one real Gemini request per generative feature
npm run verify:persistence  # restart the API on the same data directory, read data back
BASE_URL=http://127.0.0.1:5000 npm run verify:e2e   # full workflow + cross-user isolation
BASE_URL=http://127.0.0.1:5000 npm run verify:deploy # health, CORS, error envelope, guards
```

The Gemini free tier allows **20 generate requests per day per model** (roughly four full
workflows). When it runs out every AI call returns `429 AI_RATE_LIMITED` with the provider's
quota reason — no results are invented. Enable billing on the key for production use.
`verify:ai` reads `GEMINI_API_KEY` from `backend/.env` and reports the provider's own error
code on failure; it never prints the key. Results of the last run are in
[IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md) §Phase 15.

**Enable PDF compilation locally** (optional, no admin rights needed): download the
Tectonic binary into `backend/.tools/` as described in
[PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md) §3, or point `LATEX_BIN` at an
existing `tectonic`/`pdflatex`. In production, set `LATEX_COMPILE_URL` to the isolated
compiler in [latex-compiler/](latex-compiler/README.md) (`docker compose up -d --build`);
without it the compile endpoint returns `503` instead of running untrusted TeX on the API
host.

**Terminal 2 - Frontend Vite Server:**
```bash
cd frontend
npm run dev
```
*Expected: `➜ Local: http://localhost:5180/`*

---

## 🔌 API Endpoints Reference

<details>
<summary>🔑 Authentication & Verification Endpoints</summary>

```
POST /api/auth/signup               # Create user, dispatch verification token
POST /api/auth/login                # Authenticate user, return JWT (verification enforced when enabled)
POST /api/auth/google               # Google OAuth callback (bypasses activation check)
GET  /api/auth/verify-email         # Verify email matching ?token=... (StrictMode safe)
POST /api/auth/resend-verification  # Resend email activation token
POST /api/auth/forgot-password      # Dispatch secure password-reset link
POST /api/auth/reset-password       # Modify credentials matching token
```
</details>

<details>
<summary>📄 Resume Management Endpoints</summary>

```
POST   /api/resumes                      # Save raw resume document
GET    /api/resumes                      # Fetch list of user's resumes
GET    /api/resumes/:resumeId            # Fetch one resume
PUT    /api/resumes/:resumeId            # Modify resume field sections
DELETE /api/resumes/:resumeId            # Remove resume
POST   /api/resumes/upload               # Direct PDF upload, extracts text (rate-limited)
POST   /api/resumes/:resumeId/upload-pdf # Attach PDF document to existing resume record
```
</details>

<details>
<summary>🧠 AI Analysis & Optimization Endpoints</summary>

```
POST /api/analysis/resume/:resumeId      # Deterministic ATS report (weights, evidence, warnings, hash)
POST /api/analysis/job-match             # Job match: gaps, critical gaps, requirement matrix, roadmap
POST /api/analysis/skill-gap             # Missing skills, evidence, prioritised roadmap
POST /api/analysis/generate-cover-letter # Tone-aware cover letter (persisted)
GET  /api/analysis/cover-letters         # Cover letter history
PATCH /api/analysis/cover-letters/:id    # Save edits to a generated letter
GET  /api/analysis/history               # Analysis snapshots
POST /api/coach/chat                     # Grounded coach with citations
GET  /api/coach/history                  # Server-side coach transcript
GET/POST /api/coach/threads              # Named multi-thread coach workspaces + SSE /threads/:id/stream
POST /api/assistant/plan                 # Controlled workflow planner (pauses at human approval gates)
POST /api/assistant/runs/:id/approve     # Explicit approval / rejection for mutating tools
POST /api/interviews/generate            # Create adaptive interview from 9 supported modes
POST /api/interviews/:id/turn,/state     # Persist live interview turn & explicit state transitions
POST /api/communication/practice         # English / Hindi / Hinglish communication evaluation
```
</details>

<details>
<summary>🧪 LaTeX Studio, job intelligence &amp; copilot endpoints</summary>

```
GET  /api/latex/templates                      # Templates + compiler status
POST /api/latex/compile                        # Compile source -> base64 PDF or line-numbered errors
POST /api/latex/build/:resumeId                # Generate LaTeX from canonical resume data
PUT  /api/resumes/:resumeId/latex              # Save source (optional version)
POST /api/resumes/:resumeId/latex/regenerate   # Regenerate from resume data
GET  /api/resumes/:resumeId/versions           # Version history
POST /api/resumes/:resumeId/versions           # Snapshot current state
GET  /api/resumes/:resumeId/versions/:versionId
POST /api/resumes/:resumeId/versions/:versionId/restore
POST /api/job/parse                            # Parse pasted JD (deterministic)
POST /api/job/upload                           # Parse PDF/DOCX/TXT JD
POST /api/job/fetch                            # Fetch public posting URL (SSRF-guarded)
GET  /api/job/descriptions                     # Saved job descriptions
POST /api/copilot/propose                      # AI proposals (never auto-applied)
POST /api/copilot/apply                        # Apply only approved proposals
GET/POST/DELETE /api/knowledge/documents       # Coach RAG documents (per user)
GET/POST/DELETE /api/github/profile,/analyze   # GitHub public intelligence analyzer
GET/POST/PUT/DELETE /api/linkedin/*            # Consent-enforced LinkedIn PDF/text importer
GET/POST /api/intelligence/*                   # Unified canonical skill graph & confirmations
GET/POST /api/readiness,/api/readiness/assess  # 6-dimension Career Readiness engine
GET/POST/PATCH /api/roadmaps/*                 # Trackable learning roadmap, interview gaps & milestone quizzes
GET/POST /api/coding/*                           # DSA & Project Mentor hints, complexity review, 501 sandbox gate
GET/POST/PATCH/DELETE /api/calendar/*            # Career deadlines, synced Job Pipeline events & .ics feed
GET/PUT /api/portfolio/*,/public/:slug           # Portfolio Studio & PII-stripped public showcase pages
GET/POST /api/jobs/:jobId/workspace,/link-fork   # Connected 6-stage Job-to-Offer Pipeline Cockpit
GET/POST/DELETE /api/auth/extension-tokens       # Scoped revocable Chrome MV3 extension tokens
GET/DELETE /api/profile,/api/profile/export      # Full portable JSON export & complete V1+V2 cascade erasure
GET/PATCH /api/admin/*                           # Admin RBAC aggregate telemetry, daily quotas & audit logs
```
</details>

<details>
<summary>📚 Complete V2 Reports (`docs/v2/`) & V1 Engineering Reports (`docs/final/`)</summary>

- **V2 Master Index & Status:** [`docs/v2/V2_PROJECT_MASTER_REPORT.md`](docs/v2/V2_PROJECT_MASTER_REPORT.md), [`docs/v2/V2_FEATURE_STATUS_MATRIX.md`](docs/v2/V2_FEATURE_STATUS_MATRIX.md), [`docs/v2/V2_IMPLEMENTATION_TRACKER.md`](docs/v2/V2_IMPLEMENTATION_TRACKER.md)
- **V2.1 Polish & V2 Architecture:** [`docs/v2/V2_1_FINAL_POLISH_REPORT.md`](docs/v2/V2_1_FINAL_POLISH_REPORT.md), [`docs/v2/V2_SYSTEM_ARCHITECTURE.md`](docs/v2/V2_SYSTEM_ARCHITECTURE.md), [`docs/v2/V2_AI_ENGINE_REPORT.md`](docs/v2/V2_AI_ENGINE_REPORT.md), [`docs/v2/V2_API_AND_DATABASE_REPORT.md`](docs/v2/V2_API_AND_DATABASE_REPORT.md), [`docs/v2/V2_SECURITY_AND_RBAC_REPORT.md`](docs/v2/V2_SECURITY_AND_RBAC_REPORT.md), [`docs/v2/V2_TESTING_AND_QA_REPORT.md`](docs/v2/V2_TESTING_AND_QA_REPORT.md), [`docs/v2/V2_LAUNCH_READINESS_AND_BLOCKERS.md`](docs/v2/V2_LAUNCH_READINESS_AND_BLOCKERS.md), [`docs/v2/V2_DEPLOYMENT_AND_PWA_GUIDE.md`](docs/v2/V2_DEPLOYMENT_AND_PWA_GUIDE.md)
- **V2 Product Modules & Chrome Extension:** [`docs/v2/V2_RESUME_AND_ATS_STUDIO_REPORT.md`](docs/v2/V2_RESUME_AND_ATS_STUDIO_REPORT.md), [`docs/v2/V2_INTERVIEW_AND_COMMUNICATION_REPORT.md`](docs/v2/V2_INTERVIEW_AND_COMMUNICATION_REPORT.md), [`docs/v2/V2_CAREER_TWIN_AND_COACH_REPORT.md`](docs/v2/V2_CAREER_TWIN_AND_COACH_REPORT.md), [`docs/v2/V2_AGENTIC_ASSISTANT_REPORT.md`](docs/v2/V2_AGENTIC_ASSISTANT_REPORT.md), [`docs/v2/V2_CODING_ARENA_AND_ROADMAP_REPORT.md`](docs/v2/V2_CODING_ARENA_AND_ROADMAP_REPORT.md), [`docs/v2/V2_CHROME_EXTENSION_REPORT.md`](docs/v2/V2_CHROME_EXTENSION_REPORT.md), [`docs/v2/V2_UI_UX_AND_RESPONSIVE_REPORT.md`](docs/v2/V2_UI_UX_AND_RESPONSIVE_REPORT.md)
- **V2 Academic & Context:** [`docs/v2/V2_ACADEMIC_PROJECT_ADDENDUM.md`](docs/v2/V2_ACADEMIC_PROJECT_ADDENDUM.md), [`docs/v2/V2_PPT_SLIDES_OUTLINE.md`](docs/v2/V2_PPT_SLIDES_OUTLINE.md), [`docs/v2/CHATGPT_V2_FINAL_CONTEXT.md`](docs/v2/CHATGPT_V2_FINAL_CONTEXT.md)
- **V1 Baseline Archive:** [`docs/final/FINAL_PROJECT_MASTER_REPORT.md`](docs/final/FINAL_PROJECT_MASTER_REPORT.md)
</details>

---

## 🖼️ Application Screenshots & Visual Evidence

Verified workspace screenshots and 32 architecture diagrams are archived under [`academic-report-evidence/`](academic-report-evidence/EVIDENCE_INDEX.md):

| Module | Screenshot | Module | Screenshot |
| --- | --- | --- | --- |
| Landing Page | [`01_landing_hero_desktop.png`](academic-report-evidence/02-screenshots/01_landing_hero_desktop.png) | Command Center | [`07_dashboard_main.png`](academic-report-evidence/02-screenshots/07_dashboard_main.png) |
| Resume Studio | [`11_resume_builder.png`](academic-report-evidence/02-screenshots/11_resume_builder.png) | LaTeX PDF Studio | [`15_latex_resume_studio_pdf.png`](academic-report-evidence/02-screenshots/15_latex_resume_studio_pdf.png) |
| ATS Analyzer | [`16_ats_analyzer_results.png`](academic-report-evidence/02-screenshots/16_ats_analyzer_results.png) | Job Match Matrix | [`17_job_match_skill_gap.png`](academic-report-evidence/02-screenshots/17_job_match_skill_gap.png) |
| Career Readiness | [`25_career_readiness_engine.png`](academic-report-evidence/02-screenshots/25_career_readiness_engine.png) | Learning Roadmap | [`26_personalized_learning_roadmap.png`](academic-report-evidence/02-screenshots/26_personalized_learning_roadmap.png) |

---

## ✅ Testing Results & Known Limitations

- **Latest Post-Edit Automated Checks:** `171 / 171` backend Node tests pass (`0` skipped), `36 / 36` frontend Vitest specs (`15` files) pass, `2 / 2` Chrome extension unit tests pass, `0` ESLint warnings/errors (BE & FE), `0` runtime `npm audit --omit=dev` vulnerabilities, Vite bundle built cleanly (`26.14s`), academic benchmark F1 `0.9362` & RAG Top-3 `6/6`, plus Chromium Playwright multi-theme responsive & consumer extension verification (`9/9` viewports `overflow: false`, `14` dark + `5` light populated routes `errors: []`). See [`docs/v2/V2_TESTING_AND_QA_REPORT.md`](docs/v2/V2_TESTING_AND_QA_REPORT.md).
- **Known External Limitations (Explicitly Disclosed):**
  - External code execution runner (`/api/coding/execute`) deliberately returns `501 CODE_EXECUTION_SANDBOX_UNCONFIGURED` when `CODE_SANDBOX_URL` is absent.
  - Google/GitHub OAuth SSO endpoints return `501 OAUTH_NOT_CONFIGURED` until client IDs/secrets are supplied.
  - Bidirectional Gemini Live WS (`GEMINI_LIVE_ENABLED=false`) is disabled by default; turn-based Web Speech (`SpeechRecognition` / `SpeechSynthesis`) is active and verified.
  - Transactional Resend email delivery to arbitrary user addresses requires a verified domain & `RESEND_FROM_EMAIL`.
  - Production LaTeX compilation requires provisioning the isolated container in [`latex-compiler/`](latex-compiler/README.md) (`LATEX_COMPILE_URL`). See [`docs/v2/V2_LAUNCH_READINESS_AND_BLOCKERS.md`](docs/v2/V2_LAUNCH_READINESS_AND_BLOCKERS.md).

---

## 🚢 Deployment (Render API + Vercel frontend)

The backend and frontend deploy independently. The API is a long-lived Node service
(Render), the frontend is a static Vite build (Vercel), and the compiler is a private
container that must never be exposed publicly.

| Piece | Where | Config file |
| --- | --- | --- |
| React app | Vercel | [`frontend/vercel.json`](frontend/vercel.json) |
| Express API | Render (web service, root `backend`) | [`render.yaml`](render.yaml) |
| Database | MongoDB Atlas | `MONGODB_URI` secret |
| Email | Resend | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` |
| LaTeX compiler | Private container (optional) | [`latex-compiler/docker-compose.yml`](latex-compiler/docker-compose.yml) |

**1. API (Render)** — create a Blueprint from this repo; `render.yaml` sets the build
command (`npm ci --omit=dev`), start command (`npm start`), and readiness health check.
Fill the `sync: false` secrets in the dashboard. Then set `CLIENT_URL` to the exact Vercel
origin (no trailing slash, no wildcard) and add preview origins to `ALLOWED_ORIGINS`.
`env.js` refuses to boot without `MONGODB_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`.

**2. Frontend (Vercel)** — set the project root to `frontend`, build `npm run build`, output
`dist`. Add the build-time variable `VITE_API_BASE_URL=https://<api-host>/api` (unset means
`/api`, which only works behind a proxy). SPA deep links are handled by the rewrite in
`vercel.json`.

**3. Verify the deployment** (no secrets needed):

```bash
cd backend
BASE_URL=https://<api-host> EXPECT_ORIGIN=https://<frontend-host> npm run verify:deploy
```

This checks health + readiness, the CORS allowlist, the error envelope, the auth guard,
and the LaTeX guard (10 checks). Repeat it after every config change.

**Email** needs a verified Resend domain before real users can confirm their address; the
full checklist is [PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md) §4. Until then
verification is opt-in and signups still work.

**Database**: configure `MONGODB_URI` (and optional `MONGODB_URI_STANDARD` fallback) in Render/backend env for a live MongoDB Atlas cluster before deploying. For local development without Atlas, `npm run dev:memory` runs against a disposable in-memory MongoDB instance whose data clears on exit.

---

## 🤝 Support & Contributions

*   Confirm all `.env` files are correctly mapped — see [backend/.env.example](backend/.env.example) and [PRODUCTION_ENV_CHECKLIST.md](PRODUCTION_ENV_CHECKLIST.md).
*   Consult the terminal logs if any backend calls show warnings.
*   Read [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md) for the audit findings, phase status, verification evidence, and known limitations.

**Status:** ✅ V2.1 Polished & Verified Locally (`171` backend tests, `36` frontend Vitest specs, `2` extension tests, `0` ESLint warnings BE & FE, `0` runtime `npm audit` vulnerabilities, desktop/tablet/mobile Dark & Light E2E verified, academic benchmark F1=`0.9362`) · ⏳ Live cloud container & optional third-party OAuth/Sandbox deployment pending — see [`docs/v2/V2_1_FINAL_POLISH_REPORT.md`](docs/v2/V2_1_FINAL_POLISH_REPORT.md) | **Version:** 2.1.0 | **Author:** CareerIntelix AI Engineering Team
