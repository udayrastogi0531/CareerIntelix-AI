# CareerIntelix AI — AI & Generative Methodology Report

**Updated:** 2026-12-04  

---

## 1. Hybrid Deterministic + Generative Design Philosophy

Pure LLM career scoring exhibits non-deterministic variance across runs, hallucinated skill gaps, and unexplainable composite percentages. **CareerIntelix AI** splits responsibility strictly:

1. **Deterministic Computation First (`backend/src/services/`):**
   - `atsEngine.js` computes 9 normalized weighted dimensions (`required_skills` 0.28, `keyword_coverage` 0.20, `experience_alignment` 0.15, `preferred_skills` 0.08, `role_alignment` 0.08, `section_completeness` 0.06, `formatting` 0.06, `achievement_evidence` 0.05, `education_alignment` 0.04) with inapplicable dimensions omitted and weights renormalized to `1.0`.
   - `readinessService.js` aggregates 6 evidence dimensions (`job_compatibility` 0.25, `resume_quality` 0.20, `technical_skill_coverage` 0.20, `project_evidence` 0.15, `professional_profile_completeness` 0.10, `interview_performance` 0.10). When fewer than 2 dimensions have concrete evidence, readiness returns `insufficientEvidence: true, overallScore: null` rather than inventing a low score.
   - `intelligenceService.js` builds a canonical skill graph tagging every skill with provenance (`repository-supported`, `interview-assessed`, `learning-milestone`, `resume-reported`, `profile-reported`, `self-declared`).
2. **Constrained Generative Explanation & Synthesis (`aiService.js`):**
   - `gemini-2.5-flash` (`temperature: 0.2`, `responseMimeType: "application/json"`) only summarizes observed evidence, proposes human-approved edits, drafts cover letters, generates/evaluates mock interview responses, and provides grounded Coach mentoring.
   - `validateJsonSchema(payload, schema, label)` validates required object properties and types on every structured AI call, raising `AI_INVALID_RESPONSE` (`502`) rather than propagating corrupt shapes.

---

## 2. Prompt Injection Defense & Fabrication Detection

- **Untrusted Data Tagging:** All user resumes, JDs, GitHub READMEs, LinkedIn text, interview transcripts, retrieved knowledge chunks, and prior Coach conversation turns (`history.slice(-6)`) are wrapped via `untrusted(tag, value)`, which neutralizes embedded `</untrusted_*>` closing tags and masks email addresses.
- **Fail-Closed Error Classification (`classifyProviderFailure`):** Rate limits (`429`) are checked before billing/key errors (`401`/`403`) so quota exhaustion is accurately surfaced instead of misreporting auth failures or fabricating fallback scores.
- **Copilot & Cover Letter Hallucination Guards:**
  - `normalizeProposals` extracts both unverified numeric tokens (`collectKnownNumbers`) AND newly introduced technical skills (`extractSkills(after)` absent from resume + selection), setting `fabricationRisk = true` and attaching actionable review warnings.
  - `analysisService.js` `generateCoverLetter` flags both unverified numbers and resume-absent technical skills before storing/returning the draft.

---

## 3. User-Scoped Hybrid RAG Pipeline

- **Data Isolation (`knowledgeService.js`):** Database queries strictly filter `{ $or: [{ userId: null }, { userId }] }`. Users can upload personal notes (`>=200` chars), view chunks, and delete only their own documents (`userId` ownership check returns `404` across tenants).
- **Grounded Retrieval:** Attempts `text-embedding-004` cosine ranking (`vector+lexical`); if embeddings are unavailable (`AI_EMBEDDING_FAILED`), seamlessly switches to lexical coverage ranking (`lexical`) and surfaces the active `retrieval` mode cleanly in API responses and UI citations.
