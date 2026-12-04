# CareerIntelix AI — V2 Coding Arena, GitHub/LinkedIn & Adaptive Roadmap Report

## 1. GitHub & LinkedIn Deep Intelligence
- **GitHub 1-Hour Cache & Quota Respect (`githubService.js`):** Skips redundant REST requests inside a 1-hour TTL unless `forceRefresh: true` is checked; persists `x-ratelimit-*` header counts inside `provenance.rateLimit` alongside license/homepage repository metadata audit (`analyzedReposCount`, `hasLicenseCount`, `hasHomepageCount`).
- **LinkedIn Cross-Audit (`LinkedInIntelligencePage.jsx`):** Preserves strict anti-scraping compliance (PDF/text/structured entry with consent) and exports structured JSON audits (`resumeConsistency` comparison against active resume).

## 2. Adaptive Roadmap & Milestone Concept Quizzes (`/roadmap`)
- Integrates weak interview skills from `InterviewSession` alongside JD gaps (`linkedSource: "interview_gap" | "jd_gap" | "profile_gap"`) without overwriting completed milestones.
- Added interactive 3-question concept verification quizzes (`GET/POST /api/roadmaps/:id/milestones/:mid/quiz`) that grade understanding deterministically and log attempts in `milestone.quizResults`.

## 3. Coding Arena & Project Mentor (`/coding`, `/api/coding/*`)
- Curates DSA & System Design Project Mentor challenges with starter templates (`JavaScript`, `Python`), progressive 3-level Gemini hints (`/api/coding/hints`), and static complexity/edge-case review (`/api/coding/review`).
- Enforces honest execution boundaries: `POST /api/coding/execute` returns HTTP `501 CODE_EXECUTION_SANDBOX_UNCONFIGURED` when no external isolated runner is configured — untrusted code is never `eval()`'d in Node.
