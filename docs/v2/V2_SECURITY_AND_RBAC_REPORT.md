# CareerIntelix AI — V2 Security & RBAC Report

## 1. Authentication, Scoped Tokens & RBAC
- **Primary Web Auth:** Bearer JWT signed with `JWT_SECRET` (`userId` payload).
- **Chrome Extension Tokens:** Revocable `ciext_...` tokens created via `POST /api/auth/extension-tokens`, stored hashed via SHA-256 (`ExtensionToken.tokenHash`), verified with revocation and 90-day expiry checks in `authMiddleware.js`.
- **Admin RBAC (`requireAdmin`):** Verifies `User.findById(req.user.id).select("role")` on every request to `/api/admin/*`, returning HTTP `403` `ADMIN_ACCESS_REQUIRED` for standard users. Operations console exposes aggregate statistics only, never user resumes, chats, or private knowledge notes.

## 2. Sandbox, Upload, SSRF & PII Controls
- **Coding Execution Boundary:** `POST /api/coding/execute` refuses arbitrary host evaluation (`eval`/`vm`) and explicitly returns HTTP `501 CODE_EXECUTION_SANDBOX_UNCONFIGURED` when `CODE_SANDBOX_URL` is absent.
- **Knowledge & Resume Uploads:** Magic-byte signature verification (`fileSignatureMiddleware`), non-blocking worker parsing timeouts, and sanitized text normalization.
- **Public Portfolios (`/u/:slug`):** Sensitive contact PII (`showEmail`, `showPhone`) defaults strictly to `false`; external social links validated via `sanitizeExternalUrl`.
- **PII-Safe Data Export:** `GET /api/profile/export` strips `password` hashes, reset/verification tokens, and hashes cleanly.
- **Dependency Security:** Zero runtime `npm audit --omit=dev` vulnerabilities across both backend and frontend (`qs` override `^6.16.2`, `react-router-dom@^7.18.7`, `@google/genai@^3.7.0`).
