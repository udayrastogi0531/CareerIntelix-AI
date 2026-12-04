# CareerIntelix AI — Known Limitations & Scope Boundaries

1. **Offline AI Provider Behavior in Tests:** Automated verification uses invalid/mocked API keys (`AI_AUTH_FAILED`) to guarantee deterministic offline repeatability without consuming paid/free Gemini quota. Live generative output quality depends on Gemini API availability and model tier.
2. **Gemini Free-Tier Quota Ceiling:** Free-tier Gemini keys enforce strict daily and per-minute rate limits; multi-user classroom or production traffic requires a billing-enabled API key.
3. **Engineering Heuristic Weights:** ATS (`atsEngine.js`) and Career Readiness (`readinessService.js`) weights reflect transparent domain engineering heuristics, **not** statistically calibrated employer hiring probabilities.
4. **Docker Desktop Dependency for Isolated LaTeX Container:** During this local session, Docker Desktop daemon was not started on the Windows host (`dockerDesktopLinuxEngine` unavailable), so local LaTeX compilation was verified directly via `backend/.tools/tectonic.exe` while remote container handling was verified via `latexRemote.test.js`.
5. **Deferred React Router v7 Upgrade:** `frontend` retains `react-router-dom@6.27.0` (`2` upstream advisories requiring major breaking v7 jump) to preserve v6 route stability.
6. **Transitive `qs` Advisory in Backend:** `npm audit --omit=dev` reports `1` moderate `qs` advisory inherited via Express with zero high/critical production advisories.
7. **Playwright Full Browser E2E Coverage:** End-to-end UI workflows were exercised both interactively during screenshot capture (`capture-evidence.mjs`) and via `api.integration.test.js` (`29` HTTP tests) + `smoke.test.jsx` (`9` RTL component tests), rather than a separate CI Playwright test suite.
8. **Pending UI Modules (`v2` Scope):** `/api/portfolio/generate` exists as an XSS-hardened API without a dedicated hosted `/u/:slug` frontend view yet; live speech analysis evaluates transcribed text rather than acoustic audio/prosody.
