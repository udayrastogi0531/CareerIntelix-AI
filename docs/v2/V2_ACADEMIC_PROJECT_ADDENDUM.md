# CareerIntelix AI — V2 Academic Project Addendum

## 1. Academic Contribution Summary
**Title:** *CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development.*

V2 extends the V1 baseline into a full career lifecycle system while preserving strict academic reproducibility and research honesty:
1. **Versioned Vector Retrieval:** Safe migration to `gemini-embedding-001` enforcing embedding model/dimension compatibility metadata (`embeddingModel`, `embeddingDim`) to prevent vector space corruption.
2. **Human-in-the-Loop Agentic Safety:** Explicit tool-mode partitioning (`read` vs `write`) and approval gating (`AgentWorkflowRun`) preventing silent mutating AI actions.
3. **Deterministic + Generative Hybrid Evaluation:** Separates measurable deterministic scoring (`atsEngine`, `readinessService`, WPM/filler calculation, offline quiz grading) from bounded generative explanations (`@google/genai`).

## 2. Offline Deterministic Evaluation Results (`npm run evaluate:academic`)
Executed via `backend/scripts/evaluate-academic.js` (`node v24.15.0`, offline synthetic benchmark dataset):
- **JD Skill Extraction:** Precision `0.88`, Recall `1.00`, F1 `0.9362` (`22 TP`, `3 FP`, `0 FN` across `3` synthetic benchmark roles)
- **Deterministic ATS Reproducibility:** `3/3 (100%)` identical scores & `inputHash` across repeated executions
- **Monotonic Discrimination:** `3/3` strong-vs-weak resume margin verification (`+60`, `+71`, `+70` points)
- **Career Readiness Renormalization:** Sparse signals rejected cleanly; full composite score `73` with `renormalizedWeightSum = 1`, latency `4.07 ms`
- **Curated RAG Lexical Retrieval:** Top-3 Hit Rate `6/6 (100%)`, MRR@5 `1.0`
- **Execution Latencies:** JD Parse mean `45.29 ms` (`p95: 120.01 ms`), ATS Score mean `18.69 ms` (`p95: 41.75 ms`), RAG Lexical mean `0.72 ms` (`p95: 1.68 ms`)
