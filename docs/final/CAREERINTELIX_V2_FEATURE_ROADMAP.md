# CareerIntelix AI — v2 Feature Roadmap & Prioritization

**Roadmap Date:** 2026-12-04  
**Planning Horizon:** 3 Incremental Releases Post-v1 (`v2.0` -> `v2.1` -> `v2.2`)  
**Guiding Principle:** Preserve deterministic transparency, strict data isolation, low cost, and zero fabricated signals.

---

## Wave 1 — `v2.0` High-ROI Extensions (Zero New External Paid Services)

| Priority | Feature | Target Modules | Effort | User Impact |
| --- | --- | --- | --- | --- |
| **P0** | **Hosted HTML Portfolio Publishing (`/u/:slug`)** | `portfolioController.js`, `User.js`, `ProfilePage.jsx` | Small | Activates already-hardened XSS-safe HTML generator for public sharing |
| **P0** | **PDF/DOCX File Upload into RAG Knowledge Base** | `knowledgeRoutes.js`, `documentParser.js`, `CareerCoachPage.jsx` | Small | Lets students upload course syllabi/notes directly alongside pasted notes |
| **P0** | **Visual Side-by-Side Diff for Resume Copilot** | `LatexStudioPage.jsx` | Small | Clarifies exact token additions/deletions before human approval |
| **P1** | **Job Tracker -> 1-Click Resume Fork & Tailoring** | `JobTrackerPage.jsx`, `resumeService.js`, `resumeCopilotService.js` | Small–Medium | Closes the job-discovery-to-application loop |
| **P1** | **Multi-Turn Adaptive Follow-Up Interview Mode** | `InterviewSession.js`, `interviewController.js`, `InterviewPage.jsx` | Medium | Generates targeted follow-up probes based on the candidate's previous answer |
| **P1** | **Exportable Readiness & Evidence Dossier PDF** | `CareerReadinessPage.jsx`, `latexService.js` / `jspdf` | Small | Produces downloadable academic/advisor-ready readiness report |

---

## Wave 2 — `v2.1` Auth, Vector Search & Analytics Upgrades

| Priority | Feature | Target Modules / Infrastructure | Dependencies / Notes |
| --- | --- | --- | --- |
| **P1** | **Multi-Thread Server-Persisted Coach Threads** | `CoachThread.js` (new), `CoachMessage.js`, `CareerCoachPage.jsx` | Eliminates `localStorage`-only split threads across devices |
| **P2** | **GitHub & Google OAuth SSO** | `authRoutes.js`, `User.js`, frontend `/auth` | Account linking with email verification |
| **P2** | **MongoDB Atlas `$vectorSearch` Indexing** | `KnowledgeChunk.js`, `knowledgeService.js` | Scales RAG vector retrieval beyond linear in-memory chunk scans cleanly |
| **P2** | **Weekly Readiness & Job Digest Emails** | `emailSender.js`, scheduler worker | Requires verified `RESEND_FROM_EMAIL` domain + opt-in/unsubscribe tokens |
| **P2** | **Chrome MV3 Job Description Clipper Extension** | External `extension/` + `ALLOWED_ORIGINS` | Extracts clean JD text in browser without server-side anti-bot scraping |

---

## Wave 3 — `v2.2` Multi-Role & Sandboxed Platform Capabilities

| Priority | Feature | Dependencies / Constraints |
| --- | --- | --- |
| **P3** | **University Placement / Faculty Mentor Portal** | RBAC roles, explicit candidate-to-mentor sharing tokens, audit trails |
| **P3** | **Sandboxed Technical Coding Runner in Interview** | Isolated container execution sandbox (e.g., Judge0 / Firecracker worker) |
| **P3** | **Async Job Queue (Redis / BullMQ) for Batch OCR/AI** | Redis infrastructure for offloading >10s background operations |
| **Excluded** | **Automated LinkedIn Credential Scraping / Auto-Apply Bots** | Permanently excluded on ethical, security, CAPTCHA, and ToS grounds |
