# API & Database Audit Report

---

## 1. Phase 8 — Complete API Endpoints Inventory

All routes are mounted in `backend/src/app.js` under `/api/*`. `Auth` = `protect` JWT middleware (`Authorization: Bearer <token>`).

### 1.1 Health & System Endpoints

| Method | Endpoint | Purpose | Auth | Request | Response | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Process liveness probe | Public | None | `200 { success: true, message }` | None | **VERIFIED WORKING** (`npm test`) |
| `GET` | `/api/health/ready` | MongoDB readiness check | Public | None | `200/503 { success, ready, database, databaseName, uptimeSeconds }` | Checks `mongoose.connection.readyState === 1` | **VERIFIED WORKING** (`npm test`) |

### 1.2 Authentication Endpoints (`/api/auth`)

| Method | Endpoint | Purpose | Auth | Request | Response | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Register user + dispatch verification email | Public (`authLimiter` 60/15m) | `{ name, email, password }` | `201 { success, emailDispatched, message, user, token }` | `name/email/password` required; `password.length >= 8`; duplicate -> `400 EMAIL_EXISTS` | **VERIFIED WORKING** (email sandbox restricted) |
| `POST` | `/api/auth/login` | Authenticate + return JWT | Public (`authLimiter`) | `{ email, password }` | `200 { success, user, token }` | `email/password` required; invalid -> `401 INVALID_CREDENTIALS`; unverified -> `403` if enabled | **VERIFIED WORKING** (`npm test`) |
| `POST` | `/api/auth/forgot-password` | Generate 1h reset token + send email | Public (`authLimiter`) | `{ email }` | `200 { success, message, resetUrl, email }` | `email` required; unknown -> `404 USER_NOT_FOUND` (**enum + leaks `resetUrl`!**) | **PARTIALLY IMPLEMENTED** *(security defect)* |
| `GET` | `/api/auth/reset-password/:token` | Validate reset token | Public | Param `:token` | `200 { success: true, valid: true }` | SHA-256 hash + expiry `> now`; invalid -> `400` | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/auth/reset-password` | Reset password + send confirmation | Public | `{ token, password }` | `200 { success, user, token }` | `token/password` required; `password >= 8` | **IMPLEMENTED BUT UNVERIFIED** |
| `GET` | `/api/auth/verify-email` | Mark `isVerified = true` | Public | Query `?token=` | `200 { success, message }` | Token required; invalid -> `400` | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/auth/resend-verification` | Re-issue verification token & email | Public | `{ email }` | `200 { success, message }` | `email` required; already verified -> `400` | **IMPLEMENTED BUT UNVERIFIED** |

### 1.3 Profile & Dashboard Endpoints (`/api/profile`, `/api/dashboard`)

| Method | Endpoint | Purpose | Auth | Request | Response | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/profile` | Fetch user profile, stats, personalization | JWT | None | `200 { success, profile }` | `req.user.id` | **IMPLEMENTED BUT UNVERIFIED** |
| `PATCH` | `/api/profile` | Update personalization & profile fields | JWT | `{ name?, personalization?, profile? }` | `200 { success, profile }` | Mongoose enum on `experienceLevel` (`student`/`junior`/`mid`/`senior`) | **PARTIALLY IMPLEMENTED** (`OnboardingPage` enum mismatch) |
| `GET` | `/api/dashboard/stats` | Aggregated counts, trends, suggestions, history | JWT | None | `200 { success, stats }` | `req.user.id` | **IMPLEMENTED BUT UNVERIFIED** |

### 1.4 Resume, Upload, LaTeX & Versioning Endpoints (`/api/resumes`, `/api/latex`, `/api/copilot`)

| Method | Endpoint | Purpose | Auth | Request | Response | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/resumes` | List user resumes | JWT | None | `200 { success, resumes }` | Scoped `userId` | **VERIFIED WORKING** |
| `POST` | `/api/resumes` | Create resume + auto-generate LaTeX | JWT | `{ title, ...editableFields }` | `201 { success, resume }` | `title` required; field allowlist + length/array caps | **VERIFIED WORKING** |
| `GET` | `/api/resumes/:resumeId` | Fetch single owned resume | JWT | Param `:resumeId` | `200 { success, resume }` | Ownership `findOne({ _id, userId })` -> 404 | **VERIFIED WORKING** |
| `PUT` | `/api/resumes/:resumeId` | Update resume fields (+ optional version) | JWT | Editable fields + `{ saveVersion?, versionLabel? }` | `200 { success, resume }` | Allowlist blocks `userId`/`parsedText`; empty -> 400 | **VERIFIED WORKING** |
| `DELETE` | `/api/resumes/:resumeId` | Delete resume + cascade `Analysis`/`InterviewSession` | JWT | Param `:resumeId` | `200 { success, message }` | Ownership check (Note: misses `ResumeVersion`/`CoverLetter` cascade) | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/resumes/upload` | Direct PDF/DOCX upload + parse/OCR | JWT (`uploadLimiter` 15/15m) | Multipart `resume` (+ optional `resumeId`) | `201 { success, resume }` | `fileSignatureMiddleware` + worker + OCR fallback | **VERIFIED WORKING** |
| `POST` | `/api/resumes/:resumeId/upload-pdf` | Attach PDF/DOCX to existing resume | JWT (`uploadLimiter`) | Multipart `resumePdf` | `200 { success, resume }` | Ownership + magic bytes + worker/OCR | **VERIFIED WORKING** |
| `PUT` | `/api/resumes/:resumeId/latex` | Save LaTeX source (+ optional version) | JWT | `{ latexSource, templateId?, latexMode?, createVersion?, label? }` | `200 { success, resume }` | `latexSource` string, `<=200,000` bytes | **VERIFIED WORKING** |
| `POST` | `/api/resumes/:resumeId/latex/regenerate` | Rebuild LaTeX from canonical resume | JWT | `{ templateId? }` | `200 { success, resume }` | Ownership check | **VERIFIED WORKING** |
| `GET` | `/api/resumes/:resumeId/versions` | List up to 50 snapshots | JWT | Query `?limit=` | `200 { success, versions }` | Ownership check | **VERIFIED WORKING** |
| `POST` | `/api/resumes/:resumeId/versions` | Create manual snapshot (max 40 kept) | JWT | `{ label? }` | `201 { success, version }` | Ownership check | **VERIFIED WORKING** |
| `GET` | `/api/resumes/:resumeId/versions/:versionId` | Read full version snapshot | JWT | Params | `200 { success, version }` | Ownership check | **VERIFIED WORKING** |
| `POST` | `/api/resumes/:resumeId/versions/:versionId/restore` | Snapshot current + restore version | JWT | Params | `200 { success, resume }` | Ownership check | **VERIFIED WORKING** |
| `GET` | `/api/latex/templates` | List 3 templates + compiler status | JWT | None | `200 { success, templates, compiler }` | None | **VERIFIED WORKING** |
| `POST` | `/api/latex/compile` | Compile LaTeX source to base64 PDF | JWT (`aiLimiter`) | `{ source?, resumeId?, templateId? }` | `200 { success, pdfBase64, pageCount, engine, durationMs, bytes }` | Command/package allowlist, `\csname` block, size/timeout caps | **VERIFIED WORKING** |
| `POST` | `/api/latex/build/:resumeId` | Generate LaTeX preview without saving | JWT | `{ templateId? }` | `200 { success, source, templateId }` | Ownership check | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/copilot/propose` | Generate AI diff proposals | JWT (`aiLimiter`) | `{ resumeId, action, selectedText?, jobDescription?, latexLog? }` | `200 { success, result }` | Valid `RESUME_ACTIONS`; JD/selection/log checks | **VERIFIED ERROR HONESTY** *(live AI unverified in audit)* |
| `POST` | `/api/copilot/apply` | Apply user-approved diff proposals + snapshot | JWT (`aiLimiter`) | `{ resumeId, proposals[] }` | `200 { success, result }` | `proposals.length <= 20`; `after <= 4000`; stale `before` skipped | **VERIFIED WORKING** |

### 1.5 Analysis, Cover Letter & Job Intelligence Endpoints (`/api/analysis`, `/api/job`, `/api/jobs`)

| Method | Endpoint | Purpose | Auth | Request | Response | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `POST` | `/api/analysis/resume/:resumeId` | Deterministic ATS + optional AI commentary | JWT (`aiLimiter`) | `{ jobDescription?, jobDescriptionId?, useAI? }` | `200 { success, result }` | `resumeId` + ownership | **VERIFIED WORKING** |
| `POST` | `/api/analysis/job-match` | Deterministic job match + optional AI narrative | JWT (`aiLimiter`) | `{ resumeId, jobDescription?, jobDescriptionId?, useAI? }` | `200 { success, result }` | `resumeId` + JD (`100–30,000` chars) | **VERIFIED WORKING** |
| `POST` | `/api/analysis/skill-gap` | Deterministic gap + roadmap report | JWT (`aiLimiter`) | `{ resumeId, jobDescription?, jobDescriptionId? }` | `200 { success, result }` | `resumeId` + JD | **VERIFIED WORKING** |
| `POST` | `/api/analysis/generate-cover-letter` | Generate & persist AI cover letter | JWT (`aiLimiter`) | `{ resumeId, jobDescription?, jobDescriptionId?, tone?, role?, company? }` | `200 { success, result }` | `resumeId` + JD; tone allowlist | **VERIFIED ERROR HONESTY** *(live AI unverified)* |
| `GET` | `/api/analysis/cover-letters` | List saved cover letters | JWT (`aiLimiter`) | Query `?limit=` | `200 { success, letters }` | Scoped `userId` | **IMPLEMENTED BUT UNVERIFIED** |
| `PATCH` | `/api/analysis/cover-letters/:coverLetterId` | Update saved cover letter content | JWT (`aiLimiter`) | `{ content }` | `200 { success, letter }` | Non-empty, `<=20,000` chars, ownership | **IMPLEMENTED BUT UNVERIFIED** |
| `GET` | `/api/analysis/history` | List saved analyses | JWT (`aiLimiter`) | Query `?limit=` | `200 { success, history }` | Scoped `userId` | **VERIFIED WORKING** |
| `POST` | `/api/job/fetch` | Fetch & parse public JD URL (SSRF-safe) | JWT (`aiLimiter`) | `{ url, resumeId? }` | `200 { success, job }` | `ssrfGuard` + DNS pinning + 2 MB + HTML check | **VERIFIED WORKING** (SSRF tested) |
| `POST` | `/api/job/parse` | Deterministically parse pasted JD | JWT | `{ text, resumeId?, save? }` | `200 { success, job, jobDescriptionId? }` | `text` 100–30,000 chars | **VERIFIED WORKING** |
| `POST` | `/api/job/upload` | Parse PDF/DOCX/TXT JD upload | JWT (`uploadLimiter`) | Multipart `jobDocument` | `201 { success, job, jobDescriptionId }` | Magic bytes + worker parse | **VERIFIED WORKING** |
| `GET` | `/api/job/descriptions` | List saved job descriptions | JWT | Query `?limit=` | `200 { success, descriptions }` | Scoped `userId` | **VERIFIED WORKING** |
| `DELETE` | `/api/job/descriptions/:jobDescriptionId` | Delete saved job description | JWT | Param | `200 { success, message }` | Ownership check | **IMPLEMENTED BUT UNVERIFIED** |
| `GET` | `/api/jobs` | List tracked job applications + insights | JWT | None | `200 { success, jobs, insights }` | Scoped `userId` | **VERIFIED WORKING** |
| `POST` | `/api/jobs` | Create tracked application | JWT | `{ company, role, status?, date?, jobUrl?, description?, notes? }` | `201 { success, job }` | `company` & `role` required | **VERIFIED WORKING** |
| `PATCH` | `/api/jobs/:jobId` | Update application status/fields | JWT | Partial fields | `200 { success, job }` | Mongoose `status` enum | **VERIFIED WORKING** |
| `DELETE` | `/api/jobs/:jobId` | Delete tracked application | JWT | Param | `200 { success, message }` | Ownership check | **VERIFIED WORKING** |

### 1.6 Interview, Coach, Knowledge RAG & Portfolio Endpoints

| Method | Endpoint | Purpose | Auth | Request | Response | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/interviews` | List interview sessions | JWT (`aiLimiter`) | None | `200 { success, sessions }` | Scoped `userId` | **IMPLEMENTED BUT UNVERIFIED** |
| `GET` | `/api/interviews/history` | List interview sessions (duplicate key `history`) | JWT (`aiLimiter`) | None | `200 { success, history }` | Scoped `userId` | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/interviews/generate` | Generate 5 AI interview questions | JWT (`aiLimiter`) | `{ resumeId, company?, role?, interviewMode? }` | `201 { success, session }` | `resumeId` + ownership | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/interviews/:sessionId/evaluate` | Score 5 answers (0–10) | JWT (`aiLimiter`) | `{ answers[] }` | `200 { success, session }` | `answers.length === questions.length` | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/interviews/:sessionId/improve` | Re-evaluate improved answers + delta | JWT (`aiLimiter`) | `{ improvedAnswers[] }` | `200 { success, session, improvementSummary }` | Requires prior evaluation; length match | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/interviews/voice-evaluate` | Evaluate transcript + WPM + fillers | JWT (`aiLimiter`) | `{ resumeId, question, transcript, durationSec? }` | `200 { success, result }` | `resumeId`, `question`, `transcript` required | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/coach/chat` | Grounded RAG coach chat | JWT (`aiLimiter`) | `{ message, resumeId?, jobDescriptionId? }` | `200 { success, result }` | `message` 1–4000 chars | **VERIFIED WORKING** *(RAG + isolation)* |
| `GET` | `/api/coach/history` | Fetch persisted coach messages | JWT (`aiLimiter`) | Query `?limit=` | `200 { success, messages }` | `userId` scoped (**unused by UI**) | **IMPLEMENTED BUT UNVERIFIED** |
| `DELETE` | `/api/coach/history` | Clear persisted coach messages | JWT (`aiLimiter`) | None | `200 { success, message }` | `userId` scoped (**unused by UI**) | **IMPLEMENTED BUT UNVERIFIED** |
| `GET` | `/api/knowledge/documents` | List user RAG documents | JWT | None | `200 { success, documents }` | `userId` scoped (**no UI**) | **VERIFIED WORKING** (`npm test`) |
| `POST` | `/api/knowledge/documents` | Ingest & chunk user RAG doc | JWT | `{ title, text, url? }` | `201 { success, document }` | `title` required, `text` 200–200k chars (**no UI**) | **VERIFIED WORKING** (`npm test`) |
| `DELETE` | `/api/knowledge/documents/:documentId` | Delete user RAG doc chunks | JWT | Param | `200 { success, message }` | `userId` scoped (**no UI**) | **VERIFIED WORKING** (`npm test`) |
| `POST` | `/api/knowledge/sync` | Sync curated knowledge chunks | JWT | None | `200 { success, result }` | Any auth user can trigger sync | **IMPLEMENTED BUT UNVERIFIED** |
| `POST` | `/api/portfolio/generate` | Generate basic HTML portfolio from resume | JWT | `{ resumeId }` | `200 { success, portfolio }` | `resumeId` + ownership (**unused by UI; unescaped XSS**) | **PARTIALLY IMPLEMENTED** *(unused + XSS)* |

### 1.7 API Design & Consistency Findings

- **Missing Endpoints:** GitHub profile analysis, LinkedIn profile import/analysis, Career Twin endpoints, persistent Career Readiness score endpoint, and Learning Roadmap progress tracking (`PATCH /api/roadmaps/...`).
- **Duplicate / Overlapping Endpoints:** `POST /api/resumes/upload` vs `POST /api/resumes/:resumeId/upload-pdf`; `GET /api/interviews` vs `GET /api/interviews/history`.
- **Inconsistent Error Envelopes:** `authMiddleware.js` and `pdfSecurityMiddleware.js` return `{ success: false, message }` without `code`, whereas newer services return `{ success: false, code, message }`.
- **Missing Validation:** `createJobController` does not validate `jobUrl` format or field max lengths; `generateInterviewController` does not bound `company`/`role` length at controller level; `profileService` does not validate `photoUrl`/`linkedin`/`github`/`portfolio` URLs (`javascript:` URLs could be stored!).
- **Unused / Orphaned Backend Features:** `portfolioRoutes` (`app.js:144` TODO), `GET/DELETE /api/coach/history` (ignored by `CareerCoachPage`), and all `knowledgeRoutes` (`/api/knowledge/*` have no frontend UI).

---

## 2. Database Audit (11 Mongoose Models)

| Collection (`Model`) | Key Fields & Types | Relationships (`ref`) | Indexes | Constraints & Validation | Security / Retention Concerns |
| --- | --- | --- | --- | --- | --- |
| `users` (`User`) | `name`, `email`, `password`, `resetPasswordToken`, `resetPasswordExpires`, `isVerified`, `verificationToken`, `stats`, `personalization`, `profile` | Root owner | `email` (`unique: true`) | `experienceLevel` enum `["student","junior","mid","senior"]`; `timestamps: true` | `password` & tokens returned unless `.select()` used (never leaked by `buildAuthResponse`); no account deletion endpoint (`DELETE /api/profile`); unvalidated `photoUrl`/social URLs |
| `resumes` (`Resume`) | `userId`, `title`, contact fields, `summary`, `skills[]`, 10 embedded sub-schemas, `parsedText`, `parsedTextSource`, `latexSource`, `templateId`, `latexMode`, `lastCompiledAt` | `userId -> User` | `userId` | `parsedTextSource` enum `["","text","ocr"]`; `latexMode` enum `["auto","manual"]` | `deleteResume()` cascades `Analysis` & `InterviewSession`, **but leaves orphaned `ResumeVersion` and `CoverLetter` docs!** |
| `resumeversions` (`ResumeVersion`) | `userId`, `resumeId`, `label`, `reason`, `snapshot` (Mixed), `latexSource`, `templateId` | `userId -> User`, `resumeId -> Resume` | `userId`, `resumeId`, `{userId, resumeId, createdAt:-1}` | `reason` enum `["manual","autosave","ai-apply","restore","import","template-change"]` | Auto-pruned to max `40` versions per resume |
| `analyses` (`Analysis`) | `userId`, `resumeId`, `analysisType`, `result` (Mixed), `jobDescription`, `jobDescriptionId`, `engineVersion`, `inputHash` | `userId -> User`, `resumeId -> Resume`, `jobDescriptionId -> JobDescription` | `userId`, `resumeId`, `inputHash`, `{userId, analysisType, createdAt:-1}` | `analysisType` enum `["resume","job-match","skill-gap","resume-improve","cover-letter","workflow"]` | Unbounded historical growth; stores full 30k-char JD per analysis |
| `jobdescriptions` (`JobDescription`) | `userId`, `resumeId`, `title`, `company`, `location`, `sourceType`, `sourceUrl`, `rawText`, `parsed` (Mixed), `parserVersion` | `userId -> User`, `resumeId -> Resume` | `userId`, `resumeId`, `{userId, createdAt:-1}` | `sourceType` enum `["pasted","upload","url"]` | Properly scoped by `userId` |
| `jobapplications` (`JobApplication`) | `userId`, `company`, `role`, `status`, `date`, `jobUrl`, `description`, `notes` | `userId -> User` | `userId`, `status` | `status` enum `["saved","applied","interviewing","interview","offered","offer","rejected"]` | `jobUrl` not scheme-validated |
| `interviewsessions` (`InterviewSession`) | `userId`, `resumeId`, `company`, `role`, `interviewMode`, `questions[]`, `questionMeta[]`, `answers[]`, `evaluation`, `improvementLoop[]` | `userId -> User`, `resumeId -> Resume` | `userId`, `resumeId` | Score bounds `min: 0, max: 10` | No delete session endpoint |
| `coachmessages` (`CoachMessage`) | `userId`, `role`, `content`, `actions[]`, `citations[]`, `retrieval` | `userId -> User` | `userId`, `{userId, createdAt:-1}` | `role` enum `["user","assistant"]` | Stored on server, yet UI keeps separate `localStorage` threads |
| `knowledgechunks` (`KnowledgeChunk`) | `userId` (`null` = curated), `documentId`, `sourceId`, `title`, `url`, `category`, `chunkIndex`, `content`, `embedding[]`, `embedded`, `embeddingModel`, `knowledgeVersion` | `userId -> User` (nullable) | `userId`, `documentId`, `{userId, documentId}`, `{userId, knowledgeVersion}` | `userId: null` shared read-only | Linear scan of up to `2000` chunks in Node memory (`retrieveKnowledge`); large `embedding[]` arrays (768 floats/chunk) |
| `coverletters` (`CoverLetter`) | `userId`, `resumeId`, `jobDescriptionId`, `tone`, `role`, `company`, `jobDescription`, `content`, `highlights[]`, `model` | `userId -> User`, `resumeId -> Resume`, `jobDescriptionId -> JobDescription` | `userId`, `resumeId`, `{userId, createdAt:-1}` | `tone` enum `["professional","concise","technical","enthusiastic"]` | Not deleted on `deleteResume` |
| `activities` (`Activity`) | `userId`, `type`, `data` (Mixed) | `userId -> User` | `userId`, `type` | `type` enum `["ATS","JOB_MATCH","INTERVIEW"]`; `createdAt` only | Unbounded log growth (no TTL index) |
