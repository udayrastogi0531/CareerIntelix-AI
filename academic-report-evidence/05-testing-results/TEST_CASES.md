# CareerIntelix AI — Verification Test Case Matrix

| Test ID | Module | Category | Objective | Input Summary | Expected Result | Actual Observed Result | Status | Evidence Path |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-01` | Health | Integration | Liveness probe | `GET /api/health` | `200` API running | `200` returned | PASSED | `backend/test/api.integration.test.js` |
| `TC-02` | Health | Integration | DB readiness | `GET /api/health/ready` | `200` `ready: true` | `200` connected | PASSED | `backend/test/api.integration.test.js` |
| `TC-03` | Auth | Security | Reset non-enumeration | Known vs unknown email | Identical `200`, no `resetUrl` | Identical `200`, no leak | PASSED | `backend/test/security.test.js` |
| `TC-04` | Auth | Security | Single-use reset token | Consume token twice | `200` then `400 INVALID_TOKEN` | Verified single use | PASSED | `backend/test/security.test.js` |
| `TC-05` | Auth | Security | Hashed verify token | Replay verification link | Verify once, `400` replay | Verified & replay rejected | PASSED | `backend/test/security.test.js` |
| `TC-06` | Auth | Authorization | JWT enforcement | Missing/invalid bearer token | `401 Unauthorized` | `401` rejected | PASSED | `backend/test/api.integration.test.js` |
| `TC-07` | Resume | Functional | Ownership & LaTeX gen | `POST/PUT /api/resumes` | Saved, `userId` tamper ignored | Persisted cleanly | PASSED | `backend/test/api.integration.test.js` |
| `TC-08` | Resume | Functional | Immutable versions | Create & restore snapshot | Restore previous state | Snapshot restored | PASSED | `backend/test/api.integration.test.js` |
| `TC-09` | Upload | Security | Spoof & cut PDFs | HTML spoof, cut PDF, blank scan | `400`/`422`, 0 orphan temp files | Rejected, 0 temp files | PASSED | `backend/test/api.integration.test.js` |
| `TC-10` | Upload | Security | Archive bomb & size | 9MB PDF & DOCX bomb | `413` & `422 DOCUMENT_TOO_COMPLEX` | Safely blocked | PASSED | `backend/test/api.integration.test.js` |
| `TC-11` | Upload | Security | Filename path traversal | `../../../../tmp/pwn-skillsync.pdf` | No host path write | Ignored safely | PASSED | `backend/test/api.integration.test.js` |
| `TC-12` | OCR | Functional | Scanned PDF OCR | Image-only PDF upload | `parsedTextSource = "ocr"` | OCR extracted cleanly | PASSED | `backend/test/api.integration.test.js` |
| `TC-13` | LaTeX | Security | TeX escape defense | PDF with `\input{/etc/passwd}` | Converted to `\textbackslash{}input` | Escaped & validated | PASSED | `backend/test/api.integration.test.js` |
| `TC-14` | LaTeX | Integration | Remote compile contract | Mock 200/4xx/504/bad MIME | Preserve errors & validate PDF | 5/5 passed | PASSED | `backend/test/latexRemote.test.js` |
| `TC-15` | SSRF | Security | Internal URL block | `localhost` & metadata `169.254.169.254` | `400 PRIVATE_ADDRESS / BLOCKED_HOST` | Blocked prior to socket | PASSED | `backend/test/ssrfGuard.test.js` |
| `TC-16` | SkillDict | Unit | Canonical boundary match | Aliases + substrings in words | Normalized canonicals | 6/6 assertions pass | PASSED | `backend/test/skillDictionary.test.js` |
| `TC-17` | JDParser | Unit | Structured JD sections | Multi-heading posting | Extracted skills, years, edu | Deterministic pass | PASSED | `backend/test/jdParser.test.js` |
| `TC-18` | ATS | Reproducibility | Re-run stability | Identical resume + JD x2 | Equal score & `inputHash` | 100% match | PASSED | `backend/test/atsEngine.test.js` |
| `TC-19` | JobMatch | Functional | Gap & resource map | Resume vs JD + history | Missing skills + persistence | Match & history pass | PASSED | `backend/test/jobMatchEngine.test.js` |
| `TC-20` | AuthZ | Security | Multi-tenant isolation | Cross-user analysis/JD fetch | Empty list / `404` on ID | Zero cross-user leak | PASSED | `backend/test/api.integration.test.js` |
| `TC-21` | Portfolio | Security | XSS & URI check | `<script>` + `javascript:` link | Escaped HTML, CSP, stripped link | XSS blocked | PASSED | `backend/test/security.test.js` |
| `TC-22` | Account | Integration | 16-model delete cascade | `DELETE /api/profile` | Clean cascade across collections | Zero orphan records | PASSED | `backend/test/security.test.js` |
| `TC-23` | GitHub | Functional | Public repo sync | Public & invalid usernames | Repos parsed / invalid rejected | 3/3 passed | PASSED | `backend/test/github.test.js` |
| `TC-24` | LinkedIn | Compliance | Consent & anti-scraping | Bare URL vs consent PDF | `400 LINKEDIN_URL_ONLY_UNSUPPORTED` | 3/3 passed | PASSED | `backend/test/linkedin.test.js` |
| `TC-25` | Readiness | Functional | Missing-data guard | `<2` signals vs full multi-source | `insufficientEvidence = true` | Neutral guard passed | PASSED | `backend/test/intelligenceReadinessRoadmap.test.js` |
| `TC-26` | Roadmap | Functional | Progress preservation | Regenerate with done milestone | Preserved status & note | Preserved cleanly | PASSED | `backend/test/intelligenceReadinessRoadmap.test.js` |
| `TC-27` | GenAI | Unit | Schema & skill fabrication | Invalid JSON & fake Kubernetes+40% | `502` schema fail & `fabricationRisk=true` | Both caught cleanly | PASSED | `backend/test/phase9_ai_rag.test.js` |
| `TC-28` | RAG | Security | Cross-user RAG privacy | Secret User B chunk vs User A query | 0 User B hits, `404` delete | Strict isolation pass | PASSED | `backend/test/phase9_ai_rag.test.js` |
| `TC-29` | AIError | Unit | Provider failure mapping | Simulated `429` vs `403`/bad key | `AI_RATE_LIMITED` before `AI_AUTH_FAILED` | 5/5 passed | PASSED | `backend/test/aiErrors.test.js` |
| `TC-30` | Interview | Integration | Auth, validation & AI fail | Unauth, empty body, bad AI key | `401`, `400`, `503 AI_AUTH_FAILED` | 3/3 passed | PASSED | `backend/test/interview.test.js` |
| `TC-31` | Frontend | Component | Vitest + RTL UI checks | 9 core views/routes (`jsdom`) | All render & interact cleanly | 9/9 passed | PASSED | `frontend/src/test/smoke.test.jsx` |
| `TC-32` | QA Gate | Static/Build | ESLint + Vite prod bundle | `eslint src` & `vite build` | `0` lint errors, clean `dist/` | BE 0 err, FE 0 err, built | PASSED | `.github/workflows/ci.yml` |
| `TC-33` | Benchmark | Evaluation | Academic synthetic dataset | `npm run evaluate:academic` | Offline P/R/F1/Repro metrics | F1 `0.9362`, ATS `100%` | PASSED | `backend/scripts/evaluate-academic.js` |
