# CareerIntelix AI V2 — Deployment Readiness & Remaining Blockers

## 1. Classification Summary
Statuses follow strict evidence criteria: `VERIFIED` | `IMPLEMENTED BUT UNVERIFIED` | `BLOCKED` | `NOT IMPLEMENTED`.

| Subsystem / Integration | Classification | Evidence & Remaining Action Needed |
| --- | --- | --- |
| **Core MERN App + 36 Pages + Theme/Nav** | `VERIFIED` | Vite build clean, ESLint `0` warnings BE/FE, Playwright verified across desktop/tablet/mobile |
| **Deterministic ATS, Match, Readiness & Twin** | `VERIFIED` | `npm run evaluate:academic` (`F1=0.9362`, `100%` ATS reproducibility) + unit/integration suites |
| **Gemini AI Text, Streaming, Embeddings (`gemini-embedding-001`)** | `VERIFIED` | Live API verified (`ats`, `cover letter`, `coach`, `stream` 6 chunks, `embedText` 3072-dim, `comm`, `turn`, `proposals`) |
| **Daily AI Quota & Admin RBAC (`/admin`)** | `VERIFIED` | `enforceDailyAiQuota` (`429 AI_QUOTA_EXCEEDED`), `AiUsageLog`, `requireAdmin` (`403`) verified |
| **Voice Interview (Turn-Based Web Speech + Analytics)** | `VERIFIED` | Chromium `SpeechRecognition`, `SpeechSynthesis`, `mediaDevices` active; state machine & analytics verified |
| **Gemini Live Bidirectional Audio (`v1alpha` WS)** | `IMPLEMENTED BUT UNVERIFIED` | Token gate (`POST /api/interviews/live-token`) implemented behind `GEMINI_LIVE_ENABLED=false`; full-duplex live browser WS client unverified without live opt-in key |
| **Chrome MV3 Extension (`extension/`)** | `VERIFIED` (local) / `BLOCKED` (CWS) | Loaded unpacked in Chromium, tested resume list, match, save job, token revocation (`401`), ZIP built; Chrome Web Store publishing blocked on prod HTTPS `host_permissions` + developer listing assets |
| **MongoDB Atlas (`db.js`)** | `VERIFIED` (local) / `IMPLEMENTED BUT UNVERIFIED` (cloud) | Connected to configured Atlas `career_copilot` via standard URI fallback locally; cloud Render IP allowlist unchecked until Render deploy |
| **Vercel Frontend (`frontend/vercel.json`) & Render API (`render.yaml`)** | `IMPLEMENTED BUT UNVERIFIED` | Configs updated (`/sw.js` & `/icon.svg` excluded from SPA rewrites); pending live hosting deploy & `npm run verify:deploy` |
| **Resend Transactional Email** | `BLOCKED` (external users) | `RESEND_API_KEY` stubbed safely locally; verified Resend domain + `RESEND_FROM_EMAIL` required before enabling `REQUIRE_EMAIL_VERIFICATION=true` |
| **Google / GitHub OAuth SSO** | `IMPLEMENTED BUT UNVERIFIED` | `/api/auth/oauth/providers` + explicit `501 OAUTH_NOT_CONFIGURED` verified; full live SSO token exchange awaits `GOOGLE_CLIENT_ID/SECRET` & `GITHUB_OAUTH_CLIENT_ID/SECRET` |
| **Docker Tectonic LaTeX Compiler (`latex-compiler/`)** | `IMPLEMENTED BUT UNVERIFIED` | Remote compile contract & escaping tested via mocks cleanly; live Docker daemon compile not executed in this V2 audit |
| **Isolated Code Execution Runner (`/api/coding/execute`)** | `NOT IMPLEMENTED` (external) / `VERIFIED` (`501` boundary) | Deliberately enforces `501 CODE_EXECUTION_SANDBOX_UNCONFIGURED` when `CODE_SANDBOX_URL` is absent; external Judge0 worker adapter not wired |

## 2. Production Launch Checklist
1. **MongoDB Atlas:** Provision production cluster, configure IP allowlist/VPC access, copy SRV + optional `MONGODB_URI_STANDARD` secrets into Render.
2. **Gemini API:** Ensure `GEMINI_API_KEY` has billing enabled (free-tier RPD & transient `503` high-demand spikes are unsuitable for heavy public traffic).
3. **Render API (`render.yaml`):** Set `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_EMBEDDING_MODEL=gemini-embedding-001`, `CLIENT_URL`, `ALLOWED_ORIGINS`. Run `npm run verify:deploy` post-deploy.
4. **Vercel Frontend (`frontend/vercel.json`):** Deploy root `frontend/` with `VITE_API_BASE_URL=https://<api-host>/api` and verify `/sw.js` serves `application/javascript`.
5. **Resend Email:** Verify sending domain in Resend, configure `RESEND_API_KEY` & `RESEND_FROM_EMAIL`, then toggle `REQUIRE_EMAIL_VERIFICATION=true`.
6. **Optional Upgrades:** Deploy `latex-compiler/` container (`LATEX_COMPILE_URL` + `LATEX_COMPILE_TOKEN`), provision OAuth credentials, update `extension/manifest.json` `host_permissions` to HTTPS prod origin before Chrome Web Store submission.
