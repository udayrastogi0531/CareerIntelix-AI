# CareerIntelix AI — Final Academic Project Report (B.Tech CSE)

**Project Title:** CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development  
**Author / Workspace:** B.Tech CSE Major Project (`d:\Careeier Copilot GEN`)  
**Completion Date:** 2026-12-04  

---

## Chapter 1 — Introduction & Problem Statement

Students and early-career engineers rely on disconnected tools: static resume builders, opaque "ATS checkers", public coding profiles on GitHub, networking exports on LinkedIn, and generic LLM chatbots that frequently hallucinate metrics, invented technologies, or ungrounded career scores.  
**CareerIntelix AI** solves three structural problems in existing career tooling:
1. **Fragmented Professional Identity:** Resume text, GitHub codebases, LinkedIn profiles, interview logs, and study progress live in silos with no cross-verification.
2. **Opaque & Non-Reproducible AI Scoring:** Feeding raw resumes into an LLM for an "ATS score" produces irreproducible numbers (`±15%` variance) without rubric traceability.
3. **Prompt-Vulnerable & Hallucinating AI Advice:** Unbounded chatbots invent unverified numbers, invent technical skills the user never claimed, or lose user context across sessions.

---

## Chapter 2 — System Architecture & Engineering Contributions

Built on the **MERN stack** (`MongoDB`, `Express 4.21`, `React 18.3`, `Node.js 24`) integrated with **Google Gemini (`gemini-2.5-flash` & `text-embedding-004`)** and an isolated **Tectonic `0.17.0` LaTeX compilation engine**, the system contributes six tightly integrated modules:
1. **Canonical Skill Dictionary & Deterministic JD/ATS/Match Engine:** Alias normalization (`skillDictionary.js`), structured JD section parsing (`jdParser.js`), 9-dimension normalized ATS scoring (`atsEngine.js`) with SHA-256 `inputHash`, and evidence-linked gap analysis (`jobMatchEngine.js`).
2. **Multiplatform Intelligence Adapters:** Live GitHub repository analyzer (`githubService.js`) and consent-enforced, scraping-free LinkedIn PDF/text importer (`linkedinService.js`).
3. **Unified Canonical Skill Graph (`intelligenceService.js`):** Synthesizes multi-source skill observations tagged by evidence provenance (`repository-supported`, `interview-assessed`, `learning-milestone`, `resume-reported`, `profile-reported`, `self-declared`).
4. **Explainable 6-Dimension Readiness Engine (`readinessService.js`):** Enforces missing-data neutrality (rejects `<2` evidence dimensions with `insufficientEvidence: true`; renormalizes active dimension weights cleanly rather than penalizing absent signals as zero).
5. **Persistent Learning Roadmap Engine (`roadmapService.js`):** Converts readiness and JD gaps into weekly trackable milestones while preserving historical completion progress and evidence notes across regenerations.
6. **Hardened GenAI & User-Scoped Hybrid RAG Layer (`aiService.js`, `knowledgeService.js`, `coachController.js`):** Structured schema validation, untrusted-tag delimiter defense, non-numeric + numeric fabrication alerts in Resume Copilot/Cover Letter, and user-isolated hybrid RAG (`vector+lexical` with automatic `lexical` fallback).

---

## Chapter 3 — Security, Verification & Research Validation

- **Security:** Remediated password-reset leaks, XSS surfaces, SSRF vectors (`ssrfGuard.js`), archive-bomb uploads, and cross-user isolation across all 16 Mongoose collections.
- **Verification:** `148/148` backend automated tests pass; `9/9` React Vitest smoke tests pass; `0` ESLint errors across backend and frontend; clean Vite production build.
- **Empirical Deterministic Evaluation (`scripts/evaluate-academic.js`):** Measured Precision = `0.88`, Recall = `1.0`, F1 = `0.9362` on labeled JD skill extraction, `100%` (3/3) ATS reproducibility and monotonic discrimination, missing-data neutrality verified (`sparseSignalsRejectedCleanly: true`), and `100%` (6/6, `MRR@5 = 1.0`) curated RAG lexical Top-3 retrieval accuracy.

---

## Chapter 4 — Limitations & Future Scope

- Free-tier Gemini keys impose strict daily request limits (`~20/day`), requiring billing-enabled keys for concurrent multi-user traffic.
- Career Readiness weights are transparent engineering heuristics (`DEFAULT_READINESS_WEIGHTS`), not empirically fitted against historical employer hiring outcomes.
- Future waves (`CAREERINTELIX_V2_FEATURE_ROADMAP.md`) prioritize public portfolio hosting (`/u/:slug`), PDF ingestion into user RAG notes, multi-turn adaptive interviews, and faculty mentor review workflows.
