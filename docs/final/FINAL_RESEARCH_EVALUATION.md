# CareerIntelix AI — Quantitative Research & Benchmark Evaluation

**Script:** `backend/scripts/evaluate-academic.js` (`npm run evaluate:academic`)  
**Dataset:** `backend/test/fixtures/academicBenchmarkDataset.js` (Synthetic, anonymized, non-PII ground-truth cases + curated `CAREER_KNOWLEDGE` corpus)  
**Important Disclosure:** Metrics below were executed and observed live on Node `v24.15.0` using deterministic engines and `MongoMemoryServer` offline. No live LLM accuracy claims or human user study figures are fabricated.

---

## 1. Benchmark Methodology

1. **JD Canonical Skill Extraction:** Parses 3 distinct domain job descriptions (Backend Node.js, Full Stack React, Cloud/DevOps) using `parseJobDescription` and compares extracted `requiredSkills` against ground-truth canonical labels (`truePositives`, `falsePositives`, `falseNegatives`, Precision, Recall, F1).
2. **ATS Reproducibility & Discrimination:** Evaluates paired Strong vs Weak candidate resumes per JD twice (`strongFirst`, `strongSecond`, `weakReport`) checking identical score + identical SHA-256 `inputHash` and score separation margin.
3. **Career Readiness Missing-Data Handling:** Evaluates `computeDeterministicReadiness` under sparse (`<2` dimensions) vs multi-source evidence (`6` dimensions), verifying `insufficientEvidence: true` neutrality and weight renormalization sum (`1.0000`).
4. **Curated RAG Lexical Retrieval:** Seeds all 10 `CAREER_KNOWLEDGE` documents into `MongoMemoryServer` and runs 6 unseen natural-language career queries, measuring Top-3 hit rate and `MRR@5` under lexical term coverage (embedding-free fallback baseline).
5. **Component Latency:** Measures mean and p95 latency (`performance.now()`) across JD parsing, ATS scoring, and lexical RAG ranking.

---

## 2. Observed Results (Run Executed 2026-12-04T06:27:36Z)

### A. JD Required Skill Extraction
- **Benchmark Cases:** `3`
- **True Positives:** `22` | **False Positives:** `3` | **False Negatives:** `0`
- **Precision:** `0.8800` | **Recall:** `1.0000` | **F1-Score:** `0.9362`

### B. Deterministic ATS Reproducibility & Monotonic Separation
- **Reproducibility Rate (Score + SHA-256 `inputHash`):** `3 / 3 (100%)`
- **Monotonic Discrimination (`Strong > Weak`):** `3 / 3`

| Case ID | Strong Resume ATS Score | Weak Resume ATS Score | Separation Margin | Extracted vs Expected Req. Skills |
| --- | --- | --- | --- | --- |
| `backend-node-strong` | **72** | **12** | **+60** | `13` / `10` |
| `fullstack-react-mid` | **82** | **11** | **+71** | `6` / `6` |
| `cloud-devops-case` | **81** | **11** | **+70** | `6` / `6` |

### C. Career Readiness Engine Validation
- **Sparse Signal Rejection (`<2` dimensions):** `sparseSignalsRejectedCleanly = true` (`overallScore = null`, `insufficientEvidence = true`)
- **Multi-Source Score (6 dimensions):** `73%`
- **Renormalized Applied Weight Sum:** `1.0000` (`latency = 2.50 ms`)

### D. Curated Knowledge Base Lexical Retrieval Baseline
- **Queries Tested:** `6`
- **Top-3 Hit Rate:** `6 / 6 (100%)`
- **MRR@5:** `1.0000`

### E. Measured Deterministic Operation Latency
- `jdParse`: mean **`21.22 ms`**, p95 **`57.75 ms`**
- `atsScore`: mean **`7.57 ms`**, p95 **`18.05 ms`**
- `ragLexical`: mean **`0.62 ms`**, p95 **`1.30 ms`**
