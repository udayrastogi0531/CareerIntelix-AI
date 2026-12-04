# CareerIntelix AI — 12-Slide Academic Presentation Content

> Strictly evidence-based presentation deck. Current implemented functionality is clearly separated from **[PROPOSED]** extensions.

---

## Slide 1: Project Title and Abstract

**Slide Content:**
- **Title:** CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development
- **Current Codebase Baseline:** SkillSync AI / AI Career Copilot (MERN + Gemini 2.5 + Tectonic LaTeX + Tesseract OCR)
- **Domain:** Applied Generative AI, Natural Language Processing, Software Engineering
- **Abstract Summary:**
  - Addresses opaque ATS screening, hallucination-prone AI resume rewrites, and fragmented interview preparation.
  - Combines deterministic, reproducible scoring engines (`inputHash`) with structured Google Gemini 2.5 Flash reasoning and MongoDB RAG.
  - Extends toward multiplatform GitHub/LinkedIn synthesis and longitudinal Career Readiness tracking **[PROPOSED]**.

**Recommended Diagram / Visual:** Clean title banner with 3 core pillars: *Deterministic Scoring Core*, *Guarded Generative AI Layer*, and *Multiplatform Profile Intelligence [Proposed]*.

**Speaker Notes:** Introduce the project motivation, clarify that the current repository implements the SkillSync AI / Career Copilot core (resume, ATS, JD matching, LaTeX Studio, RAG coach, mock interviews) with 126 passing backend tests, and outline how CareerIntelix AI unifies multiplatform profile analysis and career readiness.

---

## Slide 2: Introduction and Problem Statement

**Slide Content:**
- **Context:** Technical hiring relies on ATS parsing, strict job-requirement matching, and structured behavioral/technical interviews.
- **Core Problems Identified:**
  1. **Black-Box & Non-Deterministic Scoring:** Pure LLM scorers give inconsistent scores for identical inputs.
  2. **AI Hallucination Risks:** Unconstrained AI tools invent metrics, employers, or skills without user verification.
  3. **Document & Security Hazards:** Untrusted PDF/DOCX uploads, scanned resumes, LaTeX macros, and job URLs create DoS, file-read, and SSRF risks.
  4. **Fragmented Career Signals:** Resume, GitHub, LinkedIn, skill roadmaps, and interview prep operate in silos.

**Recommended Diagram / Visual:** Four-quadrant problem diagram contrasting *Opaque LLM Guessing* vs. *Verifiable Career Intelligence*.

**Speaker Notes:** Explain why pure LLM wrappers fail in high-stakes career workflows—specifically highlighting score reproducibility and numeric claim fabrication—and why security isolation is critical when parsing user-uploaded documents and URLs.

---

## Slide 3: Objectives and Proposed Solution

**Slide Content:**
- **Primary Objectives:**
  - **O1 (Implemented):** Secure MERN platform with JWT auth, per-user isolation, and structured + LaTeX resume authoring.
  - **O2 (Implemented):** Worker-isolated PDF/DOCX parsing, Tesseract OCR for scanned PDFs, and sandboxed Tectonic compilation.
  - **O3 (Implemented):** Deterministic, explainable ATS & Job Match engines (`sha256` `inputHash`) with alias-aware skill extraction.
  - **O4 (Implemented):** Guarded Gemini 2.5 AI copilot (diff approval + fabrication flagging), RAG coach, cover letters, and mock interviews.
  - **O5 [PROPOSED]:** GitHub API & LinkedIn PDF profile analyzers feeding a backend Career Readiness Engine & trackable Skill Roadmap.

**Recommended Diagram / Visual:** Layered solution badge matrix showing *Implemented Core (O1–O4)* and *Proposed Extensions (O5)*.

**Speaker Notes:** Walk faculty reviewers clearly through what is already built and verified versus the proposed extensions needed to satisfy every phrase of the academic title.

---

## Slide 4: Existing Systems, Literature Review and Research Gap

**Slide Content:**
- **Existing Tools Comparison:**
  - *Traditional Builders (Canva/Overleaf):* Good layout, zero ATS/JD intelligence.
  - *Keyword Checkers (Jobscan-style):* Lexical matching without diff-reviewed rewriting or interview prep.
  - *Generic LLM Chatbots:* Fluent prose, but non-reproducible scores, no persistent versioning, and high fabrication risk.
- **Research Gaps Identified:**
  - **Gap 1:** Decoupling deterministic scoring from LLM commentary for reproducibility and honest failure handling (`AI_*` codes).
  - **Gap 2:** Post-generation numeric fabrication detection + human approval diffs before document mutation.
  - **Gap 3 [PROPOSED]:** Cross-platform evidence fusion (Resume + GitHub + LinkedIn) into a unified Career Readiness Index.

**Recommended Diagram / Visual:** Comparison table across *Layout/Typesetting*, *Reproducible ATS*, *Hallucination Guard*, *RAG Grounding*, and *Multiplatform Analysis*.

**Speaker Notes:** Emphasize that literature survey citations are being finalized around ATS parsing, RAG grounding, and LLM hallucination mitigation, and highlight the architectural gap our hybrid deterministic-generative design fills.

---

## Slide 5: Technology Stack

**Slide Content:**
- **Frontend:** React `18.3`, Vite `5.4`, Tailwind CSS `3.4`, Framer Motion, Recharts, Radix UI, `jsPDF` / `html2canvas`
- **Backend:** Node.js (`v22/v24`), Express `4.21`, Mongoose `8.7`, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`
- **Database & Vector Store:** MongoDB (`11` collections; `KnowledgeChunk` stores `Number[]` embeddings)
- **Generative AI:** `@google/generative-ai` — `models/gemini-2.5-flash` (JSON mode) + `text-embedding-004`
- **Document & Typesetting:** `pdf-parse`, `mammoth`, `pdfjs-dist` + `@napi-rs/canvas` + **Tesseract OCR**, **Tectonic `0.17.0`** (local + Docker `node:22-bookworm-slim`)
- **External Services & Infra:** Resend Email API, `cheerio` + `ssrfGuard`, Render (`render.yaml`), Vercel (`vercel.json`)

**Recommended Diagram / Visual:** 4-tier Tech Stack architecture grid (Presentation / API & Engines / Document & AI / Persistence & Infra).

**Speaker Notes:** Note verified stack corrections: Resend is used via Axios (installed `nodemailer` is unused), Google OAuth was removed in favor of hardened email/password JWT auth, and MongoDB serves both transactional and RAG chunk storage.

---

## Slide 6: System Architecture

**Slide Content:**
- **Client Layer:** React SPA with `AuthContext`, Axios JWT interceptor, and 20 lazy-loaded pages.
- **Security Perimeter:** `trust proxy`, strict CORS allowlist, 4 rate-limiter zones, JWT `protect`, magic-byte signature validation.
- **Core Services:**
  - *Deterministic Engines:* `atsEngine`, `jdParser`, `jobMatchEngine`, `skillDictionary`
  - *Isolated Execution:* `worker_threads` (`192 MB` heap) for PDF/DOCX/rasterization, `tesseract` child process, Dockerized `latex-compiler`
  - *AI & RAG Layer:* `aiService` (`45 s` timeout, explicit errors) + `knowledgeService` (hybrid cosine + lexical retrieval)

**Recommended Diagram / Visual:** Use the **Overall System Architecture** Mermaid diagram from `SYSTEM_ARCHITECTURE.md` §2.1.

**Speaker Notes:** Trace a request from the React browser client through Express middleware into either deterministic engines, isolated worker threads, or Gemini API calls, highlighting how failures never crash the event loop or fabricate data.

---

## Slide 7: DFD, Use Cases and Database Design

**Slide Content:**
- **Data Flow (Level 0 & Level 1):** Candidate inputs (Resumes, JDs, Chat, Answers) flow through 9 modular processes across 7 logical MongoDB stores, exchanging bounded payloads with Gemini, Resend, Job Boards, and LaTeX Compiler.
- **Use Cases:** Auth, Structured/LaTeX Resume Authoring & Versioning, PDF/OCR Upload, JD Parse/Fetch, ATS & Job Match, AI Copilot Diffs, Cover Letter, RAG Coach, Mock Interviews, Kanban Tracker.
- **Database Design (`11` Collections):**
  - Core: `User`, `Resume`, `ResumeVersion` (max 40), `JobDescription`, `Analysis`, `CoverLetter`
  - Intelligence & Tracking: `InterviewSession`, `CoachMessage`, `KnowledgeChunk`, `JobApplication`, `Activity`
  - All user records indexed and scoped by `userId`.

**Recommended Diagram / Visual:** Embed **ER Diagram** (`SYSTEM_ARCHITECTURE.md` §2.5) alongside a compact **DFD Level 0** summary (`§2.2`).

**Speaker Notes:** Highlight `ResumeVersion` snapshotting (including automatic pre-AI-apply and pre-restore snapshots) and `KnowledgeChunk` isolation (`userId: null` curated base + per-user private documents).

---

## Slide 8: Generative AI Methodology and Algorithms

**Slide Content:**
- **Deterministic ATS Formula (`atsEngine` v2.0.0):**
  - 9 dimensions: `required_skills` (0.28), `keyword_coverage` (0.20), `experience` (0.15), `preferred_skills` (0.08), `role` (0.08), `section_completeness` (0.06), `formatting` (0.06), `achievement_evidence` (0.05), `education` (0.04).
  - Non-applicable dimensions excluded & weights renormalized; outputs SHA-256 `inputHash`.
- **Job Match (`jobMatchEngine` v1.0.0):** 55% required skills, 20% keywords, 10% preferred, 10% experience, 5% role + frequency-ranked gaps.
- **RAG Retrieval (`knowledgeService`):** `0.75 * cosine(q, c) + 0.25 * lexical` (threshold `0.18`), explicit `lexical` fallback.
- **Gemini 2.5 Flash Guardrails:** `<untrusted_*>` delimiters, JSON `responseMimeType`, `collectKnownNumbers` `fabricationRisk` flags, `45 s` timeout, explicit `AiProviderError`.

**Recommended Diagram / Visual:** Use the **ATS Analysis Workflow** (`§2.8`) and **AI Copilot Diff Gate** pipeline flow.

**Speaker Notes:** Emphasize that scores are mathematically reproducible in code (`atsEngine.test.js` proves identical score & hash), while Gemini only enriches commentary, cover letters, diffs, coaching, and interview evaluation.

---

## Slide 9: Implemented Features and User Workflow

**Slide Content:**
- **End-to-End Implemented Workflow:**
  1. **Onboard & Build/Upload:** `/auth` -> `/builder` or `/upload` (PDF, DOCX, or scanned PDF via Tesseract OCR).
  2. **LaTeX Studio (`/studio`):** Split-pane syntax-highlighted editor, 3 templates, real Tectonic PDF preview, 40-version history, AI diff modal.
  3. **ATS & Job Match (`/ats`, `/job-match`):** Paste/upload/SSRF-fetch JD -> review parsed requirements -> deterministic score, evidence table, skill-gap roadmap.
  4. **Cover Letter & Coach (`/cover-letter`, `/coach`):** Tone-aware letters with numeric warnings + cited RAG coaching.
  5. **Mock Interview & Tracker (`/interview`, `/job-tracker`):** 5 progressive Qs, text + WPM/filler transcript evaluation, improvement loop, Kanban board.

**Recommended Diagram / Visual:** Horizontal user-journey flow across the 5 active application modules (with screenshots during live demo).

**Speaker Notes:** Mention honestly that `ProfilePage` social URLs (`linkedin`, `github`) are currently stored only as links and not yet parsed into analytics, and note the active UI fixes queued in P0.

---

## Slide 10: Testing, Evaluation, Security and Results

**Slide Content:**
- **Automated Verification Executed (Dec 3, 2026):**
  - **Backend Test Suite (`npm test`):** **126 / 126 passed** (0 failed, 0 skipped, 48.3 s) across 14 files (`atsEngine`, `jdParser`, `jobMatchEngine`, `documentParser`, `ocr` with real Tesseract, `latex` with real Tectonic, `ssrfGuard`, `api.integration` on `mongodb-memory-server`).
  - **Frontend Build (`vite build`):** **Passed** (`3,325` modules, 28.98 s).
  - **Not Run in Audit:** Live Gemini (`verify:ai` — cost guard), Docker container (`verify.mjs`), frontend unit tests (none yet).
- **Security Hardening Verified:**
  - Magic-byte checks, ZIP-bomb pre-flight, worker heap/time limits, DNS-pinned SSRF guard, `\csname` & package-allowlist LaTeX sandbox.
  - **Audit Findings Fixed/Queued:** `forgotPassword` `resetUrl` leak (P0), `npm audit` dependency updates (`13` BE / `8` FE advisories), `portfolioController` HTML escaping.

**Recommended Diagram / Visual:** Test Breakdown Bar Chart (Unit `80` / API Integration `29` / OCR `17` = `126` Passed) + Security Layers summary.

**Speaker Notes:** Clearly distinguish between mocked-AI integration tests (which verify honest `503 AI_AUTH_FAILED` error handling) and live Gemini API tests (`verify:ai`), and transparently report the P0 security findings discovered during the audit.

---

## Slide 11: Current Status, Limitations and Future Scope

**Slide Content:**
- **Completion Assessment (Evidence-Based):**
  - Core Implemented Product: **~71%** | Original Copilot Spec: **~86%** | Full CareerIntelix AI Title: **~52%**
- **Key Limitations:**
  - Multiplatform GitHub/LinkedIn analyzers and Career Twin are **not implemented**.
  - Career Readiness Index is currently a simple 3-term frontend average.
  - Several UI defects (`OnboardingPage` enum, `ResumeBuilderPage` POST-only save, `InterviewPage` ring scale, hardcoded mock activity) and cloud deployment blockers (stale Atlas URI, Resend sandbox, `OCR_ENABLED=false` on Render).
- **Future Scope (Roadmap):**
  - **P0:** Fix auth reset leak, UI bugs, mock leaks, dependency CVEs.
  - **P1:** GitHub REST analyzer, LinkedIn PDF analyzer, backend Readiness Engine, trackable Skill Roadmap.
  - **P2–P3:** Cloud Docker deployment, CI/CD, Career Twin simulator, empirical benchmark study.

**Recommended Diagram / Visual:** Stacked progress bar by domain (ATS `92%`, Job Match `90%`, Resume/LaTeX `88%`, GenAI `80%`, Readiness `25%`, Multiplatform `5%`).

**Speaker Notes:** Present an objective engineering assessment: strong technical depth in the implemented core, clear visibility of P0/P1 remaining work before final defense.

---

## Slide 12: Conclusion and References

**Slide Content:**
- **Conclusion:**
  - Successfully architected and verified a security-hardened MERN + Generative AI career intelligence platform with reproducible deterministic ATS/JD scoring, worker-isolated OCR, sandboxed LaTeX typesetting, and human-approved AI edits (`126/126` tests passing).
  - Clear, prioritized P0/P1 roadmap bridges remaining UI fixes and the multiplatform GitHub/LinkedIn + Career Readiness modules required by the **CareerIntelix AI** framework.
- **Verified Technical & Documentation References (Repository & Tooling):**
  - Express.js, React 18, Vite, MongoDB / Mongoose Documentation
  - Google Gemini API (`@google/generative-ai` — `gemini-2.5-flash`, `text-embedding-004`)
  - Tectonic Typesetting Engine (`0.17.0`) & Tesseract OCR Documentation
  - OWASP Server-Side Request Forgery (SSRF) & Input Validation Guidelines
  - *(Peer-reviewed academic literature citations to be inserted from final thesis bibliography)*

**Recommended Diagram / Visual:** Clean closing summary card with repository verification badge (`126/126 Backend Tests Passing | Vite Build Verified`) and Q&A prompt.

**Speaker Notes:** Conclude with a concise recap of verified engineering achievements, thank the panel, and invite questions on architecture, security isolation, or the P1 multiplatform roadmap.
