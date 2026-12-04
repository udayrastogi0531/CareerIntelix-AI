# CareerIntelix AI V2 — Portable Master Context Summary

**Project:** CareerIntelix AI — Your Intelligent Career Operating System  
**Stack:** React 18 (Vite, Tailwind, Framer Motion, `@dnd-kit`, `docx`, Recharts), Node.js ESM + Express 4 (`^4.21.0`) + MongoDB/Mongoose, `@google/genai@^3.7.0` (`gemini-2.5-flash` + `gemini-embedding-001`), Tectonic LaTeX, Chrome Manifest V3 (`extension/`).  

## Implemented End-to-End Subsystems
- **Core & Design System:** Light/Dark/System themes, collapsible Sidebar + Mobile Drawer, `Ctrl+K` Command Palette (`GET /api/search`), modular SaaS Landing Page (`/`), `/privacy`, `/terms`.
- **Command Center & Connected Pipeline:** `/dashboard` (date filters, weekly goals, streaks, freshness), `/workspace/:jobId` (unified ATS fit, 1-click resume fork, outreach, interviews, roadmap, calendar).
- **Document & Portfolio Suite:** 3-panel AI Resume Studio (`/builder` with DnD, live ATS heuristics, Version Compare, DOCX/PDF export), LaTeX Studio (`/latex`), Upload & OCR (`/resume-upload`), ATS Markdown Reports (`/ats`), Portfolio Studio (`/portfolio-studio`) + PII-safe public `/u/:slug`.
- **AI Twin, Coaching & Agentic Workflows:** Interactive Career Twin (`/twin`, What-If simulator, editable memory, JSON export/reset), Multi-Thread SSE Streaming Coach (`/coach` with `AbortController` + RAG PDF/DOCX uploads + `/knowledge/reindex`), Controlled Agentic Assistant (`/assistant` with mandatory human approval gates before writes).
- **Prep & Scheduling:** 9-mode Voice Interview Studio + Analytics (`/interview/:id/results`), English/Hindi/Hinglish Communication Coach (`/communication`), Coding Arena (`/coding` with honest `501` sandbox boundary), Adaptive Roadmaps + Concept Quizzes (`/roadmap`), GitHub 1h cache + LinkedIn cross-audit, Career Calendar + `.ics` export (`/calendar`).
- **Extension, Security & Ops:** Manifest V3 `extension/` (`activeTab` manual capture, scoped `ciext_` tokens, ZIP bundler), OAuth `501` disclosure, Password strength meter, `GET /api/profile/export`, full cascade delete, Admin RBAC console (`/admin`), API-excluding PWA static-shell SW (`public/sw.js`).
