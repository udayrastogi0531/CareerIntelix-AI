# CareerIntelix AI — Final Deployment & Operations Guide

**Updated:** 2026-12-04  

---

## 1. Local Development Setup

### Prerequisites
- Node.js `>=22.20` (tested on `v24.15.0`)
- MongoDB Atlas URI or local `mongod` (or use `npm run dev:memory` in `backend/` with `MongoMemoryServer` for zero-DB setup)
- Google Gemini API Key (`GEMINI_API_KEY`)
- Optional: `tectonic` binary in `backend/.tools/` (for `LATEX_ALLOW_LOCAL=true`) and `tesseract` binary (for `OCR_ENABLED=true`)

### Commands
```powershell
# Backend API (port 5050)
cd backend
npm install
# Configure .env from .env.example (MONGODB_URI, JWT_SECRET, GEMINI_API_KEY)
npm run dev          # or: npm run dev:memory

# Frontend SPA (port 5180, proxies /api -> http://localhost:5050)
cd frontend
npm install
npm run dev
```

---

## 2. Production Cloud Architecture (`render.yaml` + `frontend/vercel.json`)

1. **Frontend (Vercel):**
   - `framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`, SPA rewrite rule in `frontend/vercel.json`.
   - Set `VITE_API_URL` to your deployed backend `/api` origin (if different domain) and add the exact Vercel URL(s) to backend `CLIENT_URL` and `ALLOWED_ORIGINS`.
2. **Backend API (Render Blueprint `render.yaml`):**
   - `NODE_VERSION: 22.20.0`, `healthCheckPath: /api/health/ready` (ensures traffic only routes when MongoDB is connected).
   - Required secret env vars (`sync: false`): `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_URL`, `ALLOWED_ORIGINS`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (must be on a verified Resend domain before setting `REQUIRE_EMAIL_VERIFICATION=true`).
   - Keep `LATEX_ALLOW_LOCAL=false` and `OCR_ENABLED=false` on the free Render Node runtime; deploy `latex-compiler/` as an isolated private container and wire `LATEX_COMPILE_URL` + `LATEX_COMPILE_TOKEN`.
3. **Isolated LaTeX Compiler (`latex-compiler/docker-compose.yml`):**
   - Runs as non-root (`uid=1000`), `read_only: true`, zero network egress (`internal: true`), `cap_drop: ALL`, `no-new-privileges`, `512m` memory cap, `pids_limit: 64`.
   - Start Docker Desktop before running `docker compose up -d --build`.

---

## 3. Post-Deploy Verification

Run the provided verification smoke script after cloud deployment:
```bash
BASE_URL=https://<api-host>.onrender.com EXPECT_ORIGIN=https://<frontend>.vercel.app npm run verify:deploy
```
