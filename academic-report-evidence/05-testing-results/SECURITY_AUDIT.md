# CareerIntelix AI — Security Audit & Compliance Report

**Audit Date:** 2026-12-04  

---

## 1. Remediated Critical & High Vulnerabilities

| Finding | Risk Before Fix | Implemented Fix & Verification |
| --- | --- | --- |
| Password reset URL exposed in API JSON & console logs | Critical | Removed `resetUrl`/`email` from JSON & logs in `authController.js` and `ForgotPasswordPage.jsx`; SHA-256 token hashing in `User.js`/`authService.js`; verified in `security.test.js` |
| User enumeration via forgot-password & resend endpoints | Medium | Identical generic HTTP `200` responses regardless of account existence |
| Stored/Reflected DOM XSS risk in Coach markdown & LaTeX editor | High | Eliminated all `dangerouslySetInnerHTML`; tokenized pure JSX in `CareerCoachPage.jsx` & `latexHighlight.js` |
| Stored XSS & JS URI risk in portfolio HTML generation | High | Added `escapeHtml`, `sanitizeExternalUrl` (`http`/`https` only), CSP `default-src 'none'`, `X-Content-Type-Options: nosniff`; verified in `security.test.js` |
| Unsafe URI links in Profile, Job Tracker & Coach Citations | Medium | Enforced HTTP/HTTPS URI validation on backend (`profileService.js`, `jobService.js`) and UI rendering (`CareerCoachPage.jsx`) |
| Incomplete account & resume deletion cascades | Medium | Implemented `DELETE /api/profile` across all 16 Mongoose collections + resume child cascades |
| Prompt injection & AI skill fabrication | High | Added `untrusted()` delimiter escaping & email masking (`aiService.js`), `validateJsonSchema`, and numeric + canonical skill fabrication detection (`normalizeProposals`, `analysisService.js`) |

---

## 2. Production Dependency Audit (`npm audit --omit=dev`)

- **Backend Production Dependencies:** `1` moderate (`qs` transitive DoS inside Express query parser), `0` high, `0` critical (down from `13` baseline vulnerabilities after removing unused `nodemailer` and running `npm audit fix`).
- **Frontend Production Dependencies:** `2` vulnerabilities (`react-router` / `react-router-dom`: `1` moderate, `1` high) requiring breaking upgrade to `react-router-dom@7.18.7`; deferred cleanly to preserve React Router v6 API stability and tracked in `KNOWN_LIMITATIONS.md`.
