# CareerIntelix AI — V2 API & Database Report

## 1. New & Upgraded V2 API Modules
| Domain | Mount Path | Key Endpoints |
| --- | --- | --- |
| Unified Search | `/api/search` | `GET /?q=` across resumes, JDs, applications, roadmaps, coach threads, knowledge |
| Dashboard Goals | `/api/dashboard` | `GET /stats?range=7d\|30d\|90d\|all`, `PATCH /goals` |
| Resume Fork & Compare | `/api/resumes` | `POST /:resumeId/fork`, `GET /:resumeId/versions` |
| Portfolio Studio | `/api/portfolio` | `GET /me`, `PUT /me`, `POST /sync`, `POST /publish`, public `GET /public/:slug` |
| Voice Interview Studio | `/api/interviews` | `GET /capabilities`, `POST /live-token`, `GET /:id`, `POST /:id/turn`, `POST /:id/state` |
| Communication Coach | `/api/communication` | `POST /practice`, `GET /history` |
| AI Career Twin | `/api/intelligence` | `GET /unified`, `POST /unified/refresh`, `GET /export`, `PUT /memory`, `DELETE /memory` |
| Multi-Thread Streaming Coach | `/api/coach` | `GET/POST /threads`, `PATCH/DELETE /threads/:id`, `GET /threads/:id/messages`, `POST /threads/:id/stream` (SSE) |
| Controlled Agentic Assistant | `/api/assistant` | `GET /runs`, `GET /runs/:id`, `POST /plan`, `POST /runs/:id/approve`, `POST /runs/:id/cancel` |
| Coding Arena | `/api/coding` | `GET /problems`, `GET /submissions`, `POST /hints`, `POST /review`, `POST /execute` (`501`) |
| Career Calendar | `/api/calendar` | `GET /`, `GET /export.ics`, `POST/PATCH/DELETE /events`, `PATCH /preferences` |
| Roadmap Concept Quizzes | `/api/roadmaps` | `GET /:id/milestones/:mid/quiz`, `POST /:id/milestones/:mid/quiz` |
| Job-to-Offer Cockpit | `/api/jobs` | `GET /:jobId/workspace`, `POST /:jobId/link-fork` |
| Extension Auth & OAuth SSO | `/api/auth` | `GET/POST/DELETE /extension-tokens`, `GET /oauth/providers`, `GET /oauth/:provider` |
| Data Export & Cascade | `/api/profile` | `GET /export`, `DELETE /` |
| Admin RBAC Operations | `/api/admin` | `GET /overview`, `GET /users`, `PATCH /users/:id/quota`, `GET /audit-logs` |

## 2. Database Schema & Performance Additions
- **New Collections:** `Portfolio`, `CommunicationSession`, `CoachThread`, `AgentWorkflowRun`, `CodingSubmission`, `CalendarEvent`, `ExtensionToken`, `AiUsageLog`, `AdminAuditLog`.
- **Extended Schemas:** `User` (`role`, `dailyAiQuota`, `goals`, `preferences`), `KnowledgeChunk` (`embeddingModel`, `embeddingDim`), `Resume` (`parentResumeId`, `sectionOrder`, compound index `{ userId: 1, updatedAt: -1 }`), `JobApplication` (`deadline`, `interviewDate`, `jobDescriptionId`, `forkedResumeId`, compound indexes `{ userId: 1, updatedAt: -1 }`, `{ userId: 1, deadline: 1 }`), `UnifiedProfileSnapshot` (`suppressedSkills`, `memoryNotes`).
- **Cascade Erasure Audit:** `profileService.js` (`deleteUserAccount`) deletes every V1 and V2 user-owned collection cleanly.
