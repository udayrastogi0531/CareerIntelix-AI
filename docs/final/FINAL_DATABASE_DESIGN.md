# CareerIntelix AI — Final Database Design (16 Collections)

**Database Engine:** MongoDB via Mongoose `8.7.1`  
**Model Directory:** `backend/src/models/`  

---

## 1. Entity Inventory (All 16 Verified Models)

| # | Model File | Collection Scope & Purpose | Ownership / Deletion Rule |
| --- | --- | --- | --- |
| 1 | `User.js` | Credentials, SHA-256 verification/reset tokens + expirations, personalization, profile URLs | Deleted via `DELETE /api/profile` |
| 2 | `Resume.js` | Canonical 13-section resumes, `templateId`, `parsedTextSource`, `latexSource`, `latexMode` | `userId` indexed; `deleteResume` cascades versions & cover letters |
| 3 | `ResumeVersion.js` | Point-in-time resume & LaTeX snapshots | `userId`, `resumeId` cascade |
| 4 | `JobDescription.js` | Parsed job descriptions (`requiredSkills`, `preferredSkills`, requirements) | `userId` scoped; unlinked or deleted on cascade |
| 5 | `JobApplication.js` | Tracked external job pipeline (`saved`, `applied`, `interviewing`, `offered`, `rejected`) | `userId` scoped |
| 6 | `Analysis.js` | Persisted ATS, job-match, skill-gap, cover-letter reports + `inputHash` | `userId` scoped |
| 7 | `CoverLetter.js` | Generated tailored cover letters + tone & highlights | `userId` & `resumeId` cascaded |
| 8 | `InterviewSession.js` | Mock interview question sets, answers, `0–10` rubric evaluation, improvement delta | `userId` scoped |
| 9 | `Activity.js` | User action audit events backing dashboard streaks, badges & activity feed | `userId` scoped |
| 10 | `CoachMessage.js` | Persisted user & assistant Career Coach conversation turns + citations + `retrieval` mode | `userId` scoped; cleared via `DELETE /api/coach/history` |
| 11 | `KnowledgeChunk.js` | Chunked RAG knowledge documents (`userId: null` curated or `userId` private) + optional embeddings | `userId` scoped; per-document delete supported |
| 12 | `GitHubProfileSnapshot.js` | Analyzed public GitHub account, repo metadata, extracted skills & AI project summaries | `userId` scoped |
| 13 | `LinkedInProfileSnapshot.js` | Consent-verified LinkedIn PDF/text snapshot, internal completeness & AI optimization tips | `userId` scoped |
| 14 | `UnifiedProfileSnapshot.js` | Synthesized canonical skill graph, evidence strength & platform gap notes | `userId` scoped |
| 15 | `CareerReadinessAssessment.js` | Versioned 6-dimension readiness scores, excluded dimensions, applied weights & AI summary | `userId` scoped |
| 16 | `LearningRoadmap.js` | Target-role personalized roadmap with per-milestone completion status, `userConfirmed` & notes | `userId` scoped; preserves progress on regeneration |

---

## 2. Cascade & Ownership Guarantees

- **Strict Multi-Tenant Ownership:** All protected reads/mutations filter by `{ _id, userId: req.user.id }`. Unauthorized cross-user lookups return `404` to prevent resource enumeration.
- **Full Erasure Cascade (`profileService.js deleteUserAccount`):** Executes `deleteMany({ userId })` across all 15 child collections plus `User.deleteOne({ _id: userId })`, verified by `security.test.js`.
