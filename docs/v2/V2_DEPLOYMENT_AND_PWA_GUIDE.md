# CareerIntelix AI — V2 Deployment & PWA Operations Guide

## 1. Production Environment Configuration
- **Required Backend Env:** `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`.
- **Optional Integrations (Explicit Failover When Unset):** `GEMINI_EMBEDDING_MODEL` (`gemini-embedding-001`), `RESEND_API_KEY` + `RESEND_FROM_EMAIL`, `GITHUB_TOKEN`, `GEMINI_LIVE_ENABLED`, `CODE_SANDBOX_URL`, `GOOGLE_CLIENT_ID`/`SECRET`, `GITHUB_OAUTH_CLIENT_ID`/`SECRET`, `LATEX_COMPILE_URL` / `LATEX_ALLOW_LOCAL`.
- **Health Endpoints:** `/api/health` (process liveness) and `/api/health/ready` (MongoDB connectivity).

## 2. Progressive Web App (`frontend/public/sw.js` & `manifest.webmanifest`)
- Registers `/sw.js` cleanly in production builds (`frontend/src/main.jsx`).
- Caches static application shell assets (`/`, `/manifest.webmanifest`, `/icon.svg`) for installability and fast navigation reload.
- Strictly excludes `/api/*` endpoints, third-party origins, and requests carrying `Authorization` headers so private resumes, chats, and exports are never cached offline inside shared browser storage.

## 3. Code-Split Build Performance
- Configured `manualChunks` in `frontend/vite.config.js` separating `vendor-charts`, `vendor-jspdf`, `vendor-html2canvas`, `vendor-docx`, `vendor-dnd`, `vendor-react`, `vendor-motion`, and `vendor-ui` so every emitted production JS chunk stays under `500 kB`.
