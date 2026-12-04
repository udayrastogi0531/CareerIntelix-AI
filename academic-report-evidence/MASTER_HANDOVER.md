# CareerIntelix AI — Master Academic Handover Document

**Prepared Date:** 2026-12-04  
**Project Title:** CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development  
**Target Artifact:** 80–100-page B.Tech CSE Major Project Report (`.docx` / `.pdf`) compilable directly from `academic-report-evidence/` without repository access.

---

## 1. Executive Project Overview
**CareerIntelix AI** (evolved from *SkillSync AI / AI Career Copilot*) is a security-hardened MERN + Generative AI career intelligence platform. It unites structured resume engineering (`13` sections + `Tectonic 0.17.0` LaTeX Studio), PDF/DOCX + Tesseract OCR parsing, reproducible deterministic scoring (`atsEngine`, `jobMatchEngine`, `readinessService`), ethical GitHub & LinkedIn synthesis (`UnifiedProfileSnapshot`), trackable learning roadmaps (`LearningRoadmap`), mock interview rubrics, and user-scoped hybrid RAG career coaching.

---

## 2. Verified Feature Matrix Summary
- **Implemented & Verified (`18` Core Feature Areas):** Auth/Reset/Verification (SHA-256 non-enumerating), 4-Tier Onboarding, Real Dashboard/Notifications/History Analytics, 13-Section Resume Builder + Version Snapshots, 3 Unified Templates, PDF/DOCX + OCR Parser, LaTeX Studio + Tectonic PDF Compilation, Human-Approved Resume Copilot (Numeric + Skill Fabrication Guard), Deterministic 9-Dimension ATS Analyzer, JD Parser + SSRF-Guarded URL Fetch + Job Match + Skill Gap Matrix, 5-Status Job Tracker, Verified Cover Letter Generator, Mock Interview Setup + 0–10 Evaluation Model, GitHub Intelligence, Consent-Enforced LinkedIn Importer, Unified Canonical Skill Graph, 6-Dimension Missing-Data-Neutral Career Readiness Engine, Persistent Learning Roadmap, Synced RAG Career Coach + Personal Knowledge Base UI.
- **Partial / API-Only Scope:** `/api/portfolio/generate` XSS-safe HTML endpoint (`app.js` `TODO`, no dedicated hosted UI); Web Speech dictation in interviews (transcribed text only, no acoustic/facial scoring).
- **Planned / Future (`v2`):** Hosted `/u/:slug` portfolios, PDF/DOCX RAG Knowledge upload, Chrome MV3 JD Clipper, Multi-Turn Adaptive Interview branching, MongoDB Atlas `$vectorSearch`, OAuth SSO, Faculty Mentor Portal. *(Autonomous LinkedIn scraping & Auto-Apply permanently excluded.)*

---

## 3. Architecture & Technology Stack
- **Frontend:** React `18.3.1`, Vite `5.4.21`, Tailwind CSS `3.4.13`, Framer Motion `12.38.0`, Recharts `3.8.0`, Lucide React `1.0.1`, Axios `1.7.7`, `jspdf`, `html2canvas` (`25` pages in `src/pages/`).
- **Backend:** Node.js `v24.15.0` (target `>=22.20.0`), Express `4.21.0`, Mongoose `8.7.1`, Helmet `8.0.0`, CORS strict origin allowlist, `express-rate-limit` (`4` zones), `bcryptjs`, `jsonwebtoken`, `multer`.
- **Database:** MongoDB with **`16` collections** (`User`, `Resume`, `ResumeVersion`, `JobDescription`, `JobApplication`, `Analysis`, `CoverLetter`, `InterviewSession`, `Activity`, `CoachMessage`, `KnowledgeChunk`, `GitHubProfileSnapshot`, `LinkedInProfileSnapshot`, `UnifiedProfileSnapshot`, `CareerReadinessAssessment`, `LearningRoadmap`), full `DELETE /api/profile` cascade.
- **AI / RAG & Compilers:** `@google/generative-ai@^0.21.0` (`gemini-2.5-flash` & `text-embedding-004`), `pdf-parse`, `pdfjs-dist`, `mammoth`, `@napi-rs/canvas`, Tesseract OCR, `Tectonic 0.17.0` (`latex-compiler/` Docker & `.tools/`).

---

## 4. AI Methodology & Exact Algorithms
- **Full Pseudocode & Formulas:** Contained in `04-algorithms/ALGORITHMS_AND_PSEUDOCODE.md` (`26` language-independent algorithms covering Auth, Validation, PDF/DOCX/OCR Parsing, Canonical Skill Extraction, 9-weight ATS `required_skills:0.28`, 5-weight Job Match `required_skills:0.55`, 6-weight Readiness `job_compatibility:0.25`, Hybrid RAG Cosine+Lexical `0.7/0.3` with lexical fallback, Copilot Numeric+Skill Anti-Fabrication, TeX Escaping, Roadmap Progress Persistence).
- **Prompt & Privacy Safety:** `untrusted(tag, value)` strips closing delimiters & redacts emails; `validateJsonSchema` prevents silent malformed outputs; `AI_RATE_LIMITED` (`429`) classified ahead of `AI_AUTH_FAILED` (`503`).

---

## 5. Verified Test Execution & Benchmark Summary
- **Backend Automated Tests:** **148 passed, 0 failed, 0 skipped** (`npm test`, `85.26s`, offline `MongoMemoryServer` & mocked external APIs; host Tesseract present).
- **Frontend Component Tests:** **9 passed, 0 failed** (`vitest run`, React Testing Library + `jsdom`).
- **ESLint:** Backend `0 errors` (`4` warnings); Frontend `0 errors` (`40` warnings).
- **Production Bundle:** `vite build` exited `0` (`37.84s`, `3337` modules).
- **Academic Benchmark (`evaluate:academic`):** JD Skill Precision `0.88`, Recall `1.0`, F1 `0.9362`; ATS Reproducibility `3/3 (100%)` with `+60`/`+71`/`+70` strong-vs-weak separation; Readiness sparse-signal guard `true`; Curated RAG Lexical Top-3 `6/6 (100%)` (`MRR@5 = 1.0`).
- **Artifacts in `05-testing-results/`:** `TEST_CASES.md` (`33` consolidated matrix rows covering `157` checks), `TEST_EXECUTION_RESULTS.md`, `TEST_RESULTS.csv`, `KNOWN_LIMITATIONS.md`, `SECURITY_AUDIT.md`, `4` PNG charts (`chart_01`..`chart_04`), and `2` genuine terminal summary images.

---

## 6. Visual & Literature Evidence Inventory
- **Screenshots (`02-screenshots/`):** **29 high-resolution PNG captures** (`01`..`29`) spanning Public pages, Dashboard, Notifications, Profile, Builder, Templates, Live OCR Upload (`201` extract), Live Compiled Tectonic PDF Studio (`24 KB` rendered PDF), Live ATS & Job Match runs, Tracker, Cover Letter, Interview Setup, History Trends, GitHub, LinkedIn, Unified Skill Graph, Readiness Engine, Roadmap, RAG Coach + Knowledge Base, Tablet (`768x1024`) & Mobile (`390x844`) responsive views — indexed in `02-screenshots/SCREENSHOT_INDEX.md`.
- **Technical Diagrams (`03-diagrams/`):** **32 editable `.mmd` sources + 32 vector `.svg` + 32 print-ready white-background `.png` diagrams** (`Fig 3.1`–`Fig 3.32`), including `2` labeled **Proposed Future Architecture** diagrams — cataloged in `03-diagrams/DIAGRAM_INDEX.md`.
- **Research References (`07-research-references/RESEARCH_LITERATURE_SURVEY.md`):** **15 verified references** (13 peer-reviewed IEEE/ACM/NeurIPS/EMNLP/NAACL/arXiv papers + NIST AI RMF 1.0 + OWASP LLM Top 10) formatted in IEEE style with verified DOIs/URLs.

---

## 7. Known Gaps / Missing Evidence & Recommended Report Assembly
- **Explicitly Uncaptured Screens (Do Not Fabricate):** Live Gemini-generated interactive mock interview Q&A/evaluation submission states (no paid/live Gemini key used in offline session; historical session evidence shown in History & Notifications), Chrome extension, AI Career Twin, Hosted Portfolio UI (unimplemented / v2 scope).
- **Docker Container Live Build:** Docker Desktop daemon inactive on host during capture session; `latex-compiler/` verified via `latexRemote.test.js` contracts and prior Docker log while live PDF rendering in screenshots used local `.tools/tectonic.exe`.
- **Recommended Compilation Flow for External Authoring Agent:** Use `09-report-content/ACADEMIC_REPORT_CONTENT.md` as the structural backbone for Chapters 1–11, expand Chapter 4/5/6/7 tables using `06-technical-documentation/ACADEMIC_TECHNICAL_DOCUMENTATION.md`, `04-algorithms/ALGORITHMS_AND_PSEUDOCODE.md`, `05-testing-results/`, and embed high-res PNGs directly from `02-screenshots/`, `03-diagrams/`, and `05-testing-results/`.
