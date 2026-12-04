# CareerIntelix AI — V2 AI Engine & RAG Report

## 1. Unified `@google/genai` Migration
- Migrated all LLM calls from deprecated `@google/generative-ai` to Google's official unified `@google/genai@^3.7.0` SDK in `backend/src/services/aiService.js`.
- Supports structured JSON generation (`callJsonModel`), token-level SSE streaming (`streamCoachReplyWithAI` via `generateContentStream` + `AbortController` `abortSignal`), and ephemeral Voice Live session tokens (`voiceAdapterService.js` -> `v1alpha` `authTokens.create` gated behind `GEMINI_LIVE_ENABLED`).

## 2. Versioned Vector Embeddings (`gemini-embedding-001`)
- Updated default embedding model from legacy `text-embedding-004` to `gemini-embedding-001` (`backend/src/config/env.js`).
- Added `embeddingModel` and `embeddingDim` metadata fields to `KnowledgeChunk` (`backend/src/models/KnowledgeChunk.js`).
- Enforced strict vector compatibility (`isVectorCompatible`) in `knowledgeService.js`: incompatible legacy vectors are never dot-producted against new query dimensions; lexical keyword scoring runs seamlessly alongside compatible cosine similarity.
- Provided `POST /api/knowledge/reindex` and UI controls inside `CareerCoachPage.jsx` to migrate stored user knowledge chunks safely.

## 3. Prompt Injection & Schema Defenses
- All candidate resumes, JDs, retrieved notes, transcripts, and code submissions are wrapped inside `<untrusted_*>` delimiters (`aiService.js`).
- Responses are strictly parsed and validated against field contracts (`validateJsonSchema`).
