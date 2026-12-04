# Academic Major Project Report Draft (B.Tech CSE)

> **Evidence Integrity Notice:** Every technical claim in this document is grounded in the audited repository (`d:\Careeier Copilot GEN`). Proposed/unimplemented extensions are explicitly marked as **[PROPOSED]** and no fabricated accuracy metrics or invented literature citations are included.

---

## 1. Recommended Final Project Title

- **If submitted with only current implementation + P0 fixes:**  
  *"SkillSync AI / CareerIntelix AI: A Deterministic-Generative Hybrid Framework for Resume Intelligence, Explainable ATS Evaluation, and Adaptive Interview Preparation"*
- **If P1-1 through P1-4 (GitHub/LinkedIn + Readiness Engine + Trackable Roadmap) are implemented:**  
  *"CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development"*

---

## 2. Abstract

Job applicants in software and technical domains frequently face opaque Applicant Tracking System (ATS) rejections, fragmented resume authoring tools, generic AI-generated feedback that risks factual fabrication, and disconnected interview preparation workflows. **CareerIntelix AI** (implemented in the current codebase as **SkillSync AI / AI Career Copilot**) addresses these challenges through a security-hardened MERN (MongoDB, Express.js, React 18, Node.js) web framework combining deterministic NLP/rule engines with structured Generative AI (Google Gemini 2.5 Flash and `text-embedding-004`). Unlike black-box LLM scorers, the system computes reproducible, weight-configurable ATS compatibility scores (`v2.0.0`, SHA-256 `inputHash`), deterministic job-description parsing (`v1.0.0`), and alias-aware skill-gap matrices (`SKILL_CATALOG`) in code, while restricting the LLM to grounded narrative commentary, diff-based resume rewriting with numeric fabrication flags and human approval gates, tone-aware cover letters, Retrieval-Augmented Generation (RAG) career coaching, and adaptive mock interview evaluation. Supporting infrastructure includes worker-isolated PDF/DOCX parsing, Tesseract OCR for scanned PDFs, SSRF-hardened job-URL fetching with DNS pinning, and sandboxed Tectonic LaTeX PDF compilation with version snapshots. Of `126` automated backend tests executed locally, `126` pass (`100%`), alongside a clean Vite production build. Multiplatform GitHub/LinkedIn ingestion, a dedicated backend Career Readiness Engine, and persistent learning progress tracking remain **[PROPOSED]** extensions required to fulfill the full multiplatform title.

---

## 3. Introduction & Problem Statement

### 3.1 Introduction
Modern technical recruitment relies heavily on automated resume screening (ATS), structured job descriptions, multi-round behavioral/technical interviews, and public engineering portfolios. Existing consumer tools typically split these tasks across isolated websites and either rely on brittle keyword-density counters or delegate scoring wholesale to Large Language Models (LLMs), producing non-deterministic numbers and hallucinated resume metrics.

### 3.2 Problem Statement
Current career preparation platforms suffer from four technical limitations:
1. **Non-Deterministic & Unexplainable Scoring:** Pure LLM-based ATS evaluators produce fluctuating scores for identical inputs and fail to separate missing skills from formatting defects.
2. **Hallucination & Silent Mutation Risks:** Generative resume tools frequently invent unverified metrics (e.g., percentages or revenue figures) or overwrite user documents without diff review.
3. **Hostile Document & URL Exposure:** Accepting untrusted PDFs, DOCX files, LaTeX source, and arbitrary job-posting URLs introduces DoS (ZIP bombs, PDF operator bombs), arbitrary file-read (`\input`/`\csname`), and Server-Side Request Forgery (SSRF) risks.
4. **Fragmented Career Data:** Resume authoring, job-gap analysis, learning roadmaps, coaching, and interview practice lack unified persistence and cross-platform profile synthesis **[PROPOSED]**.

---

## 4. Objectives

1. Build a unified full-stack MERN platform with JWT authentication, email workflows, and strict per-user (`userId`) data isolation.
2. Implement worker-isolated PDF/DOCX ingestion with scanned-PDF OCR fallback (`Tesseract`) and sandboxed `Tectonic` LaTeX PDF compilation with version history.
3. Design deterministic, reproducible (`sha256` `inputHash`) ATS and job-matching engines with canonical skill-alias normalization and requirement-by-requirement evidence.
4. Integrate Google Gemini in JSON-structured mode for grounded narrative feedback, human-approved diff-based resume improvements (`fabricationRisk` detection), cover letters, mock interviews, and MongoDB-backed RAG career coaching—with explicit error reporting rather than fabricated fallbacks.
5. **[PROPOSED]** Extend profile intelligence to synthesize GitHub and LinkedIn data into a unified backend Career Readiness Index and trackable Personalized Skill Development plan.

---

## 5. Existing System vs. Proposed System

| Aspect | Existing Commercial / Baseline Systems | Implemented System (`SkillSync AI` Core) | Proposed Full Framework (`CareerIntelix AI`) |
| --- | --- | --- | --- |
| **ATS Scoring** | Opaque proprietary scores or non-reproducible LLM guesses | Deterministic 9-dimension weighted scoring + `inputHash` + labelled AI commentary | Same + empirical benchmark calibration |
| **Resume Authoring** | HTML/WYSIWYG forms with limited typesetting | Structured 13-section builder + split-pane Tectonic LaTeX Studio + 40-snapshot versioning | Unified Builder–LaTeX template sync |
| **AI Editing** | Auto-rewrites with risk of fabricated claims | Diff modal (`propose` -> human review -> `apply`) + new-number fabrication flagging | Same + multi-turn editing memory |
| **Scanned Resumes** | Often fail silently with blank text | Worker-isolated rasterization + `tesseract` OCR (`parsedTextSource: "ocr"`) | Dockerized API deployment with OCR enabled |
| **Job Description Input** | Manual copy-paste only | Paste, PDF/DOCX/TXT upload, or SSRF-pinned URL fetch (`JSON-LD` + HTML) | Same |
| **Profile Intelligence** | Single resume only | Resume + manual profile fields (`linkedin`/`github` URLs unparsed) | **[PROPOSED]** Automated GitHub API + LinkedIn PDF cross-platform synthesis |
| **Career Readiness & Learning** | Static tips | Client-side 3-metric readiness average; stateless JD gap roadmap | **[PROPOSED]** Persisted backend Readiness Engine + trackable skill development plan |

---

## 6. Research Gap Requiring Validation

> *Note: No external literature references are fabricated here; the gaps below are derived from architectural analysis of the current problem domain and must be populated with real peer-reviewed citations during the final thesis literature survey.*

1. **Deterministic–Generative Hybrid Separation:** Investigating whether separating deterministic requirement scoring from LLM narrative generation improves score reproducibility and user trust compared to end-to-end LLM scoring (requires empirical comparison against human recruiter ratings).
2. **Hallucination Containment via Numeric Claim Diffing:** Evaluating how effectively post-generation numeric set-differencing (`collectKnownNumbers`) and diff-approval gates prevent resume fabrication in practice.
3. **Multiplatform Signal Fusion [PROPOSED]:** Measuring whether combining resume claims with verifiable public GitHub activity and structured LinkedIn exports yields better career-readiness prediction than resume-only analysis.

---

## 7. Methodology, Technical Contribution & Potential Novelty

### 7.1 Methodology
1. **Document Ingestion Pipeline:** Magic-byte validation (`fileSignatureMiddleware`) -> DOCX ZIP-directory expansion check (`readZipDirectory`) / encrypted-PDF check -> FIFO concurrency-1 worker thread (`documentParseWorker`, 192 MB heap, 10 s timeout) -> conditional `ocrRasterWorker` + `tesseract` child process.
2. **Deterministic Parsing & Scoring:** Canonical longest-first alias matching (`skillDictionary.js`) -> heading-aware JD parsing with banner-identity exclusion (`jdParser.js`) -> renormalized weighted scoring across applicable dimensions (`atsEngine.js`, `jobMatchEngine.js`).
3. **Controlled Generative Layer:** Strict JSON-mode Gemini 2.5 Flash prompts with `<untrusted_*>` delimiters, timeout/retry guards, `AiProviderError` mapping, numeric claim verification, and hybrid cosine+lexical RAG over MongoDB `KnowledgeChunk` (`knowledgeService.js`).
4. **Sandboxed Typesetting:** Allowlist-validated LaTeX compiled via `tectonic --untrusted` locally or via a rootless, network-isolated Docker microservice (`latex-compiler/`).

### 7.2 Technical Contributions & Potential Novelty
- **Reproducible Deterministic ATS Core (`inputHash`) Coupled with Honest AI Failover:** Guarantees identical inputs yield identical scores even when the external LLM quota is exhausted.
- **Defense-in-Depth Untrusted Input Isolation in Node.js:** Demonstrates practical worker-thread heap bounding, DNS-pinned SSRF prevention, `\csname`-aware LaTeX filtering, and stdin/stdout OCR containment in a MERN stack.
- **Human-in-the-Loop Diff Proposals with Numeric Fabrication Flagging:** Enforces explicit review before mutating canonical resume records or LaTeX source.

---

## 8. System Architecture, Requirements & Feasibility Analysis

*(Detailed diagrams are provided in [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md).)*

### 8.1 Functional Requirements (FR)
- **FR1:** User authentication (signup, login, password reset, email verification).
- **FR2:** Resume creation, structured editing, PDF/DOCX/OCR upload, LaTeX editing/compilation, and version snapshots/restore.
- **FR3:** JD parsing via text, file upload, or SSRF-safe URL fetch.
- **FR4:** Reproducible ATS scoring, job matching, skill-gap roadmaps, and cover letter generation/history.
- **FR5:** Grounded RAG Career Coach with citations and per-user knowledge ingestion.
- **FR6:** Text and voice-transcript mock interviews with evaluation and improvement re-evaluation loop.
- **FR7:** Job application Kanban tracking and analytics history.
- **FR8 [PROPOSED]:** GitHub/LinkedIn profile analysis, backend Career Readiness Engine, and persistent Skill Development tracking.

### 8.2 Non-Functional Requirements (NFR)
- **Security:** Password hashing (`bcryptjs`), JWT authorization, per-owner DB queries, tiered rate limiting, SSRF DNS pinning, magic-byte/ZIP-bomb checks, sandboxed TeX/OCR.
- **Reliability & Honesty:** Explicit `AI_*` / `OCR_*` / `LATEX_*` error codes; hard timeouts (`10s–45s`); zero fabricated AI fallbacks.
- **Performance:** Worker-thread document parsing keeps the Express event loop responsive; Vite lazy-loads route chunks.
- **Usability:** Dark-theme responsive React UI with loading skeletons, error banners, and diff modals.

### 8.3 Feasibility Analysis
- **Technical Feasibility:** Proven—core MERN + Gemini + Tectonic + Tesseract stack already runs and passes 126 backend tests locally; GitHub REST API and LinkedIn PDF parsing **[PROPOSED]** require only standard HTTP/PDF tooling already present.
- **Operational Feasibility:** Local execution is zero-cost (`dev:memory` + local Tectonic/Tesseract + Gemini free tier); production requires MongoDB Atlas, paid Gemini quota (>20 req/day), a verified Resend domain, and Docker hosting for `latex-compiler`/OCR.
- **Economic Feasibility:** Built entirely on open-source Node/React/Tectonic/Tesseract tooling with low-cost serverless/PaaS tiers (Vercel/Render/Atlas).

---

## 9. Evaluation Methodology, Expected vs. Actual Verified Outcomes

### 9.1 Evaluation Methodology
- **Automated Software Verification:** Unit & HTTP integration tests (`node --test` + `supertest` + `mongodb-memory-server`), production bundling (`vite build`), and dependency vulnerability auditing (`npm audit`).
- **Academic Empirical Evaluation [PROPOSED / NOT YET EXECUTED]:** Evaluate ATS/Job-Match rank correlation against human recruiter annotations on 30+ anonymized resumes, measure OCR character accuracy on scanned resumes, and benchmark RAG citation precision.

### 9.2 Actual Verified Outcomes (Observed December 3, 2026)
- **126 / 126** backend unit, OCR, and API integration tests passed (`0` failed, `0` skipped, `48.33 s`).
- **Frontend production build (`vite build`):** Passed cleanly (`3,325` modules, `28.98 s`).
- **Real binary integration verified locally:** `Tectonic 0.17.0` PDF compilation and `Tesseract` scanned-PDF OCR tests both executed and passed.
- **Unverified in Audit:** Live Gemini generation (`verify:ai`), live cloud deployment (`verify:deploy`), Docker container (`latex-compiler/verify.mjs`), and empirical accuracy benchmarks.

---

## 10. Limitations, Future Scope, Suitability for Research Paper & Conclusion

### 10.1 Current Limitations
1. Multiplatform profile analysis (GitHub/LinkedIn) and Career Twin are not implemented.
2. Career Readiness Index is currently a simplistic 3-term client-side average.
3. No automated frontend/E2E browser test suite, ESLint, or CI/CD pipeline exists.
4. Critical/high `npm audit` advisories exist in current dependency versions (`mongoose`, `proxy-addr`, `axios`, unused `nodemailer`).
5. Several UI bugs/mocks exist (`forgotPassword` response exposing `resetUrl`, `OnboardingPage` enum mismatch, `ResumeBuilderPage` always creating new records, `InterviewPage` `ScoreCircle` scale bug, hardcoded activity/notifications).

### 10.2 Future Scope
- Implement GitHub REST + LinkedIn PDF multiplatform profile analyzer (`P1-1`, `P1-2`).
- Build backend Career Readiness Engine & persistent Skill Development tracker (`P1-3`, `P1-4`).
- Add resumable SSE agentic workflows (`WorkflowRun`) and Career Twin simulation (`P3-1`, `P3-2`).
- Execute empirical user study and benchmark evaluation (`P3-3`).

### 10.3 Suitability for a Research Paper
- **Current State:** **Not yet publication-ready as an empirical paper**, because there are no benchmark datasets, baseline comparisons, or human evaluation metrics—and the title's multiplatform modules are not implemented yet.
- **Path to Publishability (IEEE/Springer Conference):** Complete `P0` + `P1` multiplatform/readiness modules, curate an anonymized benchmark set (30–50 resume–JD–GitHub tuples), run quantitative ablation studies (deterministic vs. LLM-only vs. hybrid scoring; lexical vs. hybrid RAG; hallucination rate with/without `fabricationRisk` flagging), and document latency/security bounds.

### 10.4 Conclusion
The project already possesses a strong, well-tested engineering core for deterministic ATS analysis, job matching, OCR-capable resume ingestion, sandboxed LaTeX compilation, and guarded Generative AI workflows. Resolving the identified `P0` defects and building the `P1` multiplatform profile and readiness modules will align the codebase with the proposed **CareerIntelix AI** academic title and make it ready for final-year evaluation.
