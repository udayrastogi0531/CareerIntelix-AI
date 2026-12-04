# CareerIntelix AI — Page-by-Page UI/UX Audit

**Audit Date:** 2026-12-04  
**Scope:** All 25 React Pages in `frontend/src/pages/` + Core Navigation & Shared Components  
**Framework:** React 18.3.1, Tailwind CSS 3.4.13, Framer Motion 12.38.0, Recharts 3.8.0, Lucide React

---

## 1. Navigation & Global Shell

- **`Navbar.jsx` (`548` lines):** Desktop top bar groups Dashboard, Resume Hub, Career Readiness, Learning Roadmap, and Tools dropdown (`Unified Profile`, `GitHub Analyzer`, `LinkedIn Analyzer`, `Job Matcher`, `Job Tracker`, `Interview Prep`, `Career Coach`, `History Log`). Mobile menu renders full link list. Notifications hydrate cleanly from `/api/dashboard/stats` (zero hardcoded unread items).
- **`MobileBottomNav.jsx`:** Updated to 5 clean tabs (`Home` `/dashboard`, `Resume` `/resume`, `Readiness` `/readiness`, `Coach` `/coach`, `Profile` `/profile`).
- **`FloatingCoach.jsx`:** Quick drawer connected directly to `POST /api/coach/chat` branded **CareerIntelix Coach**.
- **`ProtectedRoute.jsx`:** Redirects unauthenticated visitors to `/` while preserving attempted path in router state.

---

## 2. Page-by-Page Audit Table (All 25 Pages Verified)

| Page File | Route | Primary Purpose | Data Source & State Integrity | UX Polish / v2 Recommendations |
| --- | --- | --- | --- | --- |
| `LandingPage.jsx` | `/` | Public marketing landing & simulator | Rebranded to CareerIntelix AI; removed fabricated SOC2/company-logo/counter mocks | Interactive Coach simulator still uses static sample prompt preview (`mockCoachPrompts`) clearly isolated as landing demo; keep lightweight |
| `AuthPage.jsx` | `/auth` | Login & signup flows | Real `/api/auth/*`; fixed conditional Hook ordering bug | Add password strength meter & OAuth SSO buttons in v2 |
| `ForgotPasswordPage.jsx` | `/forgot-password` | Request password reset email | Generic confirmation message (`resetUrl` dev leak removed) | Complete and secure |
| `ResetPasswordPage.jsx` | `/reset-password` | Validate token & set password | Verifies SHA-256 token via `GET /api/auth/reset-password/:token` | Complete |
| `VerifyEmailPage.jsx` | `/verify-email` | Verify signup email token | Single-use hashed verification token | Complete |
| `OnboardingPage.jsx` | `/onboarding` | Career personalization setup | Fixed `experienceLevel` enum (`student`, `junior`, `mid`, `senior`) matching `User.js` | Add "Quick Skip to Resume Upload" cue |
| `DashboardPage.jsx` | `/dashboard` | Central career command center | Real `/api/dashboard/stats` + `/api/readiness`, real 21-day heatmap, real badges | Add quick-launch wizard banner for users with 0 signals |
| `ResumeHubPage.jsx` | `/resume` | Resume workspace entry cards | Links to `/builder`, `/upload`, `/studio`, `/templates`, `/ats` | Could add `/intelligence` cross-check link card |
| `ResumeBuilderPage.jsx` | `/builder` | Structured 13-section editor | Full hydration, in-place `PUT`, `Save as New Copy`, normalized `/ats?resumeId=` links | Long `1524`-line component; refactor section tabs into subcomponents in v2 |
| `ResumeUploadPage.jsx` | `/upload` | Drag-and-drop PDF/DOCX import | Multi-layer validation + optional OCR metadata surfacing | Show clear parsed-text preview accordion after upload |
| `ResumeTemplatesPage.jsx` | `/templates` | Template gallery | Unified IDs (`ats-classic`, `modern-teal`, `compact-one-page`) wired to `/studio` & `/builder` | Add thumbnail PDF previews in v2 |
| `LatexStudioPage.jsx` | `/studio` | Split LaTeX editor + PDF + AI Copilot | Tokenized safe syntax highlighting (`highlightLatexTokens`), `503` honest compiler states | Add side-by-side word diff view for Copilot proposals |
| `ResumeAnalyzerPage.jsx` | `/ats` | Deterministic ATS report + AI feedback | Fixed camelCase mapping (`ai_strengths`, `missingSkills`, `missingKeywords`), reproducible breakdown | Heavy Tailwind page; split requirement matrix into standalone table component |
| `JobMatchPage.jsx` | `/job-match` | JD parser, URL fetch, Skill Gap matcher | SSRF-protected URL fetch, deterministic requirement comparison, cover letter handoff | Support Chrome extension JD prefill param in v2 |
| `JobTrackerPage.jsx` | `/job-tracker` | Kanban / pipeline tracking | Real CRUD on `/api/jobs`, safe URL scheme, `lg:grid-cols-5` layout | Wire 1-click "Tailor Resume for This Job" action in v2 |
| `CoverLetterPage.jsx` | `/cover-letter` | AI tailored cover letters | Displays fabrication warnings for unverified numbers AND unverified resume skills | Add direct `.docx` / `.pdf` export button cleanly |
| `InterviewPage.jsx` | `/interview` | 5-question AI mock interview | Fixed `ScoreCircle` 0–10 ring scaling (`percentage`), fixed undefined `recordingState` reference, SpeechRecognition status | Add multi-turn adaptive follow-up questions in v2 |
| `CareerCoachPage.jsx` | `/coach` | Grounded RAG Coach & Knowledge UI | Syncs server thread via `/api/coach/history`, **Knowledge Base Manager** for `/api/knowledge/documents`, safe link sanitization | Add named multi-thread server persistence + file upload into Knowledge Base in v2 |
| `GitHubIntelligencePage.jsx` | `/github` | Public GitHub repo analyzer | Analyzes real GitHub REST metadata, shows repo categories & AI project summaries | Add commit cadence charts & repo language breakdown in v2 |
| `LinkedInIntelligencePage.jsx` | `/linkedin` | Authorized LinkedIn PDF/text analyzer | Explicit user consent checkbox, rejects URL-only scraping, completeness scoring | Keep compliant import flow; optionally add LinkedIn OAuth basic profile in v2 |
| `ProfessionalIntelligencePage.jsx` | `/intelligence` | Cross-platform Canonical Skill Graph | Evidence strength tiers, cross-platform gap detection, human skill confirmation | Add interactive Recharts network/radar visualization |
| `CareerReadinessPage.jsx` | `/readiness` | Explainable 6-dimension readiness score | Transparent insufficient-evidence guard (<2 signals), dynamic weight renormalization, AI summary | Add PDF Readiness Dossier export in v2 |
| `RoadmapPage.jsx` | `/roadmap` | Trackable learning milestone engine | Preserves milestone completion/notes on regeneration, curated free resources | Add inline quiz checkpoint validation in v2 |
| `HistoryPage.jsx` | `/history` | Chronological audit log of runs | Real database-backed analyses & interview records | Add CSV export / comparison diff between two ATS runs |
| `ProfilePage.jsx` | `/profile` | Personalization, links & GDPR erasure | Connected module links, HTTP/HTTPS URL checks, full `DELETE /api/profile` 16-model cascade | Surface `/api/portfolio` live slug preview toggle in v2 |
