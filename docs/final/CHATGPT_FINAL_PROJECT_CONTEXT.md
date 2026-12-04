# CareerIntelix AI — Complete Master Project Context (For LLM / Mentor Continuation)

**Project Name:** CareerIntelix AI (formerly SkillSync AI / AI Career Copilot)  
**Title:** An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development  
**Repository Root:** `d:\Careeier Copilot GEN`  

---

## 1. Architecture Summary
- **Backend (`backend/`):** Node `>=22.20` (tested `v24.15.0`), Express `4.21`, Mongoose `8.7.1`, `16` Mongoose collections (`User`, `Resume`, `ResumeVersion`, `JobDescription`, `JobApplication`, `Analysis`, `CoverLetter`, `InterviewSession`, `Activity`, `CoachMessage`, `KnowledgeChunk`, `GitHubProfileSnapshot`, `LinkedInProfileSnapshot`, `UnifiedProfileSnapshot`, `CareerReadinessAssessment`, `LearningRoadmap`).
- **Frontend (`frontend/`):** React `18.3.1`, Vite `5.4.21`, Tailwind `3.4.13`, `25` pages in `frontend/src/pages/`.
- **AI / RAG (`aiService.js`, `knowledgeService.js`):** `@google/generative-ai` (`gemini-2.5-flash` + `text-embedding-004`). Structured outputs enforced by `validateJsonSchema`. Prompt boundaries sanitized via `untrusted()`. Fabrication risk checks cover BOTH new numeric claims and unverified technical skills in Copilot/Cover Letter. Coach syncs bounded 6-turn history + Unified Profile/Readiness/Roadmap summary + user-scoped hybrid RAG (`vector+lexical` -> `lexical` fallback).
- **LaTeX Compiler (`latex-compiler/`):** Isolated `Tectonic 0.17.0` container (non-root, read-only rootfs, zero egress) + local `backend/.tools/tectonic.exe` option.

---

## 2. Verified Implementation State (2026-12-04)
- **Backend Automated Suite:** `148 / 148 passed` (`npm test` using `node --test --test-concurrency=2 "test/**/*.test.js"`).
- **Frontend Component Suite:** `9 / 9 passed` (`npm test` using `vitest run` + RTL + `jsdom`).
- **ESLint:** Backend **0 errors** (4 warnings); Frontend **0 errors** (40 warnings).
- **Production Build:** `vite build` passes cleanly.
- **Academic Benchmark (`npm run evaluate:academic`):** JD skill extraction F1 = `0.9362` (Precision `0.88`, Recall `1.0`), ATS Reproducibility = `100%` (`3/3`), Readiness missing-data guard verified, Curated RAG Lexical Top-3 Hit Rate = `100%` (`6/6`, `MRR@5 = 1.0`).
- **Security Posture:** Reset & verification tokens SHA-256 hashed, non-enumerating auth routes, zero `dangerouslySetInnerHTML`, XSS-escaped portfolio HTML, SSRF DNS/IP pinning, upload bomb defense, 16-collection delete cascade.
- **Next Planning Artifacts (`docs/final/`):** `ADVANCED_PRODUCT_READINESS.md`, `PAGE_BY_PAGE_UI_UX_AUDIT.md`, `CAREERINTELIX_V2_FEATURE_ROADMAP.md`.
