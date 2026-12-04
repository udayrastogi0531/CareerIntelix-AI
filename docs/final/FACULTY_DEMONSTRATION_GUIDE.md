# CareerIntelix AI — Faculty Demonstration Guide (Live Walkthrough Script)

**Estimated Duration:** 10–12 Minutes  

---

## Pre-Demo Setup Checklist
1. Open terminal 1 (`backend/`): run `npm test` (`148/148` pass) and `npm run evaluate:academic` (show benchmark JSON live).
2. Start Backend: `npm run dev:memory` (or `npm run dev` with live Atlas URI & valid `GEMINI_API_KEY` if AI live features are demonstrated).
3. Start Frontend in terminal 2 (`frontend/`): `npm run dev` (opens `http://localhost:5180`).

---

## Live Walkthrough Flow (Recommended Sequence)

1. **Auth & Security Posture (`/auth`, `/forgot-password`):**
   - Register a demo candidate, show experience-level onboarding (`Student`, `Junior`, `Mid`, `Senior`).
   - Point out that Forgot Password never exposes reset URLs in API responses (`security.test.js`).
2. **Resume Builder & Versioned LaTeX Studio (`/builder`, `/studio`):**
   - Edit structured sections or upload a PDF (`/upload`), open LaTeX Studio (`/studio`), switch unified templates (`ats-classic`, `modern-teal`, `compact-one-page`), save a version snapshot, and show human-in-the-loop Copilot fabrication risk warnings.
3. **Deterministic ATS & Job Matcher (`/ats`, `/job-match`, `/job-tracker`):**
   - Run ATS twice on the same resume + JD to demonstrate identical reproducible scores & SHA-256 `inputHash`.
   - Show requirement-by-requirement coverage table and move a job across `JobTrackerPage` columns.
4. **GitHub & Compliant LinkedIn Intelligence (`/github`, `/linkedin`, `/intelligence`):**
   - Analyze a public GitHub username (e.g. `octocat` or candidate profile).
   - On LinkedIn Intelligence, highlight the explicit user-consent requirement and URL-only scraping refusal.
   - Open **Unified Profile (`/intelligence`)** to show how skills carry evidence provenance badges (`repository-supported`, `resume-reported`, etc.).
5. **Career Readiness & Persistent Roadmap (`/readiness`, `/roadmap`, `/dashboard`):**
   - Show transparent dimension weights, excluded-dimension explanations (when interviews/LinkedIn aren't added), and renormalized overall indicator.
   - Generate a **Learning Roadmap**, toggle a milestone to `Completed`, add an evidence note, and regenerate to prove progress persists.
6. **Grounded RAG Career Coach (`/coach`):**
   - Expand **Knowledge Base**, ingest a 200+ char study note, ask a targeted question, and highlight citations + `retrieval` mode (`vector+lexical` or `lexical`).
