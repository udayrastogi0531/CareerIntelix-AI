# CareerIntelix AI — V2 Career Twin & Multi-Thread Streaming Coach Report

## 1. Persistent Interactive AI Career Twin (`/intelligence`, `/twin`)
- Synthesizes skills and provenance across resumes, GitHub snapshots, LinkedIn exports, assessments, and completed interviews into a canonical knowledge graph (`UnifiedProfileSnapshot`).
- **Interactive Controls:** Source filtering, confidence & staleness inspector, What-If Readiness Simulator (computes simulated readiness deltas without mutating stored metrics), Editable Twin Memory (`PUT /api/intelligence/memory` to suppress noisy skills & save mentor context notes), Selective Reset (`DELETE /api/intelligence/memory`), Career Activity Timeline, and JSON export (`GET /api/intelligence/export`).

## 2. Multi-Thread Streaming Coach (`/coach`)
- Persists named conversation threads on MongoDB (`CoachThread` + `CoachMessage.threadId`) with server-backed search, pin/unpin, archive/unarchive, JSON export, and copy actions.
- **SSE Token Streaming (`POST /api/coach/threads/:threadId/stream`):** Streams real tokens incrementally from `@google/genai` `generateContentStream`, grounds responses via hybrid vector + lexical RAG (`KnowledgeChunk`), returns structured `[n]` source citations cleanly, and honors client cancellation via `AbortController` (**Stop Generating**).
- Preserves full backward compatibility with V1 `/api/coach/chat` & `/api/coach/history` contracts.
