# CareerIntelix AI — Project Planning & Engineering Management

**Basis:** Recorded Git Commit Dates (`git log`) paired with Estimated Academic Phases (clearly distinguished below).

---

## 1. Software Process Model & Methodology

**Process Model:** Iterative & Incremental Agile SDLC Combined with Security-First Regression Verification.  
- Each module evolved in self-contained vertical slices (Schema -> Service -> Controller -> Routes -> React UI -> Automated Tests).
- Observed Git commit history anchors actual historical engineering checkpoints (`2026-05-29` through `2026-10-24`), followed by Phases 0–17 Stabilization, Intelligence Integration, QA, and Evidence Compilation completed on **`2026-12-04`**.

---

## 2. Work Breakdown Structure (WBS)

- **1.0 Foundation & Core Auth (`backend/src/routes/authRoutes.js`, `frontend/src/pages/AuthPage.jsx`):** JWT authentication, SHA-256 token verification, password reset flow, onboarding.
- **2.0 Resume Authoring & Document Pipeline:** 13-section builder, PDF/DOCX extraction, zip-bomb checks, Tesseract OCR fallback, Tectonic LaTeX Studio & version history.
- **3.0 Deterministic Analytics Core:** `skillDictionary.js`, `jdParser.js`, `atsEngine.js`, `jobMatchEngine.js`, SSRF-guarded JD fetch, Job Tracker.
- **4.0 Multiplatform Intelligence & Readiness:** GitHub REST analyzer, Consent LinkedIn importer, Unified Skill Graph, 6-Dimension Readiness Engine, Persistent Learning Roadmap.
- **5.0 Generative AI & RAG:** Mock interview rubric evaluation, Cover letter drafting, Resume Copilot with anti-fabrication checks, User-scoped hybrid RAG Career Coach + Knowledge Base UI.
- **6.0 Security, QA & Academic Evaluation:** SSRF/XSS/auth hardening, 148 backend tests, 9 Vitest RTL tests, ESLint (`0` errors), CI workflow, academic benchmark (`evaluate-academic.js`), 32 diagrams, 29 screenshots, and final report packaging.

---

## 3. Observed Milestones & Estimated Effort Schedule

| Milestone | Actual Observed Date / Period | Estimated Effort (Person-Hours)* | Key Verified Deliverable |
| --- | --- | --- | --- |
| **M1 — Initial MERN Copilot & Auth** | `2026-05-29` – `2026-05-31` *(Git history)* | ~60 hrs *(estimate)* | Base auth, email reset, dark SaaS UI |
| **M2 — Auth Proxy, CORS & Stabilization** | `2026-08-05` *(Git history)* | ~25 hrs *(estimate)* | Proxy trust, CORS hardening, explicit 401/400 status codes |
| **M3 — Deterministic ATS, Compiler & OCR Security** | `2026-10-24` *(Git commit `7921fbd` + uncommitted Phase 19-20)* | ~90 hrs *(estimate)* | Deterministic ATS/Match engines, Isolated Tectonic Docker, OCR raster worker |
| **M4 — Security Remediation & Core Stabilization** | `2026-12-03` – `2026-12-04` *(Phases 0–3)* | ~28 hrs *(estimate)* | Reset leak fix, zero `dangerouslySetInnerHTML`, real dashboard stats, CareerIntelix rebrand |
| **M5 — Multiplatform Intelligence, Readiness, Roadmap & RAG** | `2026-12-04` *(Phases 4–11)* | ~32 hrs *(estimate)* | GitHub, LinkedIn, Skill Graph, Readiness, Roadmap, Synced Coach + Knowledge UI |
| **M6 — Complete QA, Benchmark, Diagrams & Report Package** | `2026-12-04` *(Phases 12–17 + Evidence)* | ~24 hrs *(estimate)* | 148 BE + 9 FE tests, F1=0.9362 benchmark, 32 diagrams, 29 screenshots, ZIP bundle |

*\*Effort hours marked `(estimate)` are engineering estimates reconstructed from codebase scope rather than automated timesheet logs.*

---

## 4. Resource & Cost Estimation *(Estimates)*

- **Compute & Hosting (Academic Demo / Staging Tier):** MongoDB Atlas Free M0 (`$0/mo`), Render Web Service Free/Starter (`$0–$7/mo`), Vercel Hobby Frontend (`$0/mo`), Isolated LaTeX Compiler Container (`$5–$7/mo` RAM-capped micro instance when deployed off Render).
- **External APIs:** Google Gemini API (`gemini-2.5-flash` free developer tier for small testing, or pay-as-you-go billing tier required for multi-user concurrent demos); GitHub Public REST API (`$0` unauthenticated 60 req/hr or free PAT 5,000 req/hr); Resend Free Tier (`$0` up to 3,000 emails/mo once domain DNS is verified).

---

## 5. Risk Assessment Matrix

| Risk ID | Risk Description | Impact | Likelihood | Implemented Mitigation |
| --- | --- | --- | --- | --- |
| **R1** | AI LLM hallucinates fake resume metrics or skills | High | Medium | Numeric regex + `extractSkills()` check flagging `fabricationRisk: true` |
| **R2** | Free-tier Gemini quota exhaustion breaks scoring | High | High | ATS, Match, Skill Graph, Readiness computed deterministically; explicit `AI_RATE_LIMITED` error |
| **R3** | Malicious LaTeX or SSRF / Zip-bomb uploads | Critical | Medium | Forbidden macro block, isolated Tectonic Docker, SSRF IP pinning, ZIP ratio checks |
| **R4** | LinkedIn anti-bot CAPTCHA / ToS violation | High | High | Rejected URL scraping cleanly (`400`); accepts user-exported PDF/text with consent |
| **R5** | Cross-user leak in RAG notes or resumes | Critical | Low | Mandatory `{ userId }` ownership filter across all 16 collections + regression tests |

---

## 6. Gantt Schedule Chart (`03-diagrams/` Visual Compatible)

| Task / Phase | May–Jul 2026 | Aug–Oct 2026 | Nov 2026 | Dec 2026 (W1) |
| --- | --- | --- | --- | --- |
| Requirements, Core Auth & UI Foundation | ████████████ | | | |
| Deterministic Engines, LaTeX & OCR Security | | ██████████████ | | |
| Security Audit & UI Mock Removal | | | ██████ | |
| Multiplatform Intelligence, Readiness & Roadmap | | | | ████████ |
| GenAI Schema, RAG UI, QA, Benchmarks & Academic Report | | | | ████████ |
