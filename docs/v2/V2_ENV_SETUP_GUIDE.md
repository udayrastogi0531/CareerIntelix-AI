# CareerIntelix AI V2 — Environment Variable Setup Guide (No Secrets)

Never commit `.env` files, private API keys, JWT signing secrets, database passwords, or tokens into source control or handover archives.

## 1. Backend (`backend/.env`)
| Variable | Required | Purpose & Notes |
| --- | --- | --- |
| `PORT` | No (default `5000`) | HTTP listen port for Express API |
| `NODE_ENV` | Recommended (`production` / `development`) | Controls security & runtime behavior |
| `MONGODB_URI` | **Yes** | MongoDB Atlas SRV connection string |
| `MONGODB_URI_STANDARD` | Optional fallback | Direct replica-set host list if local DNS blocks SRV lookups |
| `JWT_SECRET` | **Yes** | High-entropy secret for session JWT signatures |
| `JWT_EXPIRES_IN` | No (`7d`) | JWT lifetime |
| `GEMINI_API_KEY` | **Yes** | Google Gemini Developer API key (`@google/genai`) |
| `GEMINI_MODEL` | No (`models/gemini-2.5-flash`) | Primary text/JSON Gemini model |
| `GEMINI_EMBEDDING_MODEL` | No (`gemini-embedding-001`) | RAG knowledge embedding model (`embeddingDim` isolated) |
| `GEMINI_LIVE_ENABLED` | No (`false`) | Set `true` only if Live Voice ephemeral `v1alpha` tokens are enabled |
| `GEMINI_LIVE_MODEL` | No (`gemini-2.0-flash-live-001`) | Model ID returned by `/api/interviews/live-token` |
| `CLIENT_URL` | Recommended | Exact frontend origin (no trailing slash) for CORS & email links |
| `ALLOWED_ORIGINS` | Optional CSV | Additional permitted CORS origins (e.g. preview deployments) |
| `RESEND_API_KEY` | Optional | Transactional verification & password-reset emails |
| `RESEND_FROM_EMAIL` | Optional (with Resend) | Verified Resend sender domain address |
| `REQUIRE_EMAIL_VERIFICATION` | No (`false`) | Enable `true` once a verified Resend domain is active |
| `GITHUB_TOKEN` | Optional | Increases GitHub REST API hourly quota |
| `LATEX_COMPILE_URL` | Optional (Prod recommended) | Private Tectonic sandbox container HTTP endpoint |
| `LATEX_COMPILE_TOKEN` | Optional (with compile URL) | Bearer token authenticating requests to LaTeX container |
| `LATEX_ALLOW_LOCAL` | No (`false`) | Local development `tectonic` binary execution toggle |
| `CODE_SANDBOX_URL` | Optional | Isolated container runner (omitting cleanly enforces `501` boundary) |
| `GOOGLE_CLIENT_ID` / `SECRET` | Optional | Enables Google OAuth SSO (`501` disclosed when omitted) |
| `GITHUB_OAUTH_CLIENT_ID` / `SECRET` | Optional | Enables GitHub OAuth SSO (`501` disclosed when omitted) |

## 2. Frontend (`frontend/.env`)
| Variable | Required | Purpose & Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Recommended in Prod | Exact backend API base URL (e.g. `https://api.example.com/api`; defaults to `/api` behind proxy) |
