# CareerIntelix AI — Production Readiness Report

**Report Date:** 2026-12-04  
**Architecture:** MERN Monolith (`Express 4` + `MongoDB/Mongoose` + `React 18/Vite 5`) + Isolated `latex-compiler` Service (`Tectonic 0.17.0`)

---

## 1. Readiness Verdict

**Status:** **Condition-Ready (Staging & Academic Demo Ready; Production Requires External Secret Provisioning)**  
The core codebase, security controls, fail-closed AI boundaries, database cascade guarantees, CI pipeline, and documentation meet production engineering standards. Live cloud production rollout depends solely on supplying external managed credentials (`MONGODB_URI`, `JWT_SECRET`, paid/higher-quota `GEMINI_API_KEY`, verified `RESEND_FROM_EMAIL` domain, hosted `LATEX_COMPILE_URL`).

---

## 2. Verification Matrix

| Subsystem | Check Status | Evidence & Notes |
| --- | --- | --- |
| **Env Validation (`env.js`)** | `VERIFIED` | Refuses startup if `MONGODB_URI`, `JWT_SECRET`, or `GEMINI_API_KEY` are missing. |
| **Database Layer (`Mongoose`)** | `VERIFIED` | All 16 models verified; `deleteUserAccount` cascades across all 16 collections; `dbUri.test.js` covers SRV & standard URI handling. |
| **Security & Auth Controls** | `VERIFIED` | Helmet, strict origin allowlist CORS (no wildcards), per-group rate limiting (`general`, `auth`, `upload`, `ai`), SSRF IP-pinning (`ssrfGuard.js`), SHA-256 reset/verification tokens, generic non-enumerating auth responses, sanitized URLs (`http/https`), zero `dangerouslySetInnerHTML`. |
| **Build & CI Pipeline** | `VERIFIED` | Added `.github/workflows/ci.yml` running backend lint & tests plus frontend lint, Vitest smoke suite, and Vite production build. |
| **Local Tooling Detected** | `VERIFIED` | `backend/.tools/tectonic.exe` present; host `C:\Program Files\Tesseract-OCR\tesseract.exe` installed. |
| **Render / Vercel Blueprints** | `INSPECTED` | `render.yaml` (`healthCheckPath: /api/health/ready`, `OCR_ENABLED: "false"`, `LATEX_ALLOW_LOCAL: "false"`) and `frontend/vercel.json` SPA rewrites match current routes. |

---

## 3. External / Host Blockers (Unverified Live Services in Current Offline Session)

1. **Docker Desktop Daemon:** Not running on host during verification (`failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`); start Docker Desktop before running `cd latex-compiler; docker compose up -d --build`.
2. **MongoDB Atlas / Render / Vercel Live Deploy:** Not invoked in session per strict non-deployment rules. Must be triggered manually with production secrets via Render Blueprint & Vercel.
3. **Resend Domain Verification:** Without `RESEND_FROM_EMAIL` set on a verified custom domain, Resend's default `onboarding@resend.dev` sender only delivers to the Resend account owner.
4. **Gemini Quota:** Free-tier Gemini keys allow strict daily request caps; production multi-user traffic requires a billing-enabled Gemini API key.
