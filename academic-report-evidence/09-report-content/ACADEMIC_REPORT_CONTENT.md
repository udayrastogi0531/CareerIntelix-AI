# CareerIntelix AI — Complete Academic Project Report Content (Chapters 1–11)

**Title:** CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development  
**Submission Context:** Final-Year B.Tech Computer Science and Engineering Major Project  
**Note:** All figures reference verified files in `02-screenshots/`, `03-diagrams/`, and `05-testing-results/`. No raw programming source code is included.

---

# CHAPTER 1: INTRODUCTION

## 1.1 Overview
Software engineering candidates and university graduates today face a fragmented preparation ecosystem. Resumes are drafted inside static editors, tested against opaque commercial keyword checkers, contrasted informally with public GitHub repositories and LinkedIn career histories, and supplemented with generic conversational chatbots. **CareerIntelix AI** consolidates these workflows inside a security-hardened MERN architecture anchored by deterministic evaluation algorithms and schema-constrained generative artificial intelligence (`Google Gemini 2.5 Flash`).

## 1.2 Motivation & Problem Definition
Existing candidate tools exhibit three recurring engineering weaknesses:
1. **Non-Reproducible Black-Box Scoring:** Feeding resumes directly to probabilistic LLMs produces shifting percentages across identical inputs without weight transparency.
2. **Evidence Silos & Unethical Scraping Risks:** GitHub repositories, resume documents, mock interviews, and LinkedIn career summaries are rarely fused into a single provenance-verified skill profile without violating platform scraping rules.
3. **Unchecked AI Hallucinations:** Generic AI career assistants frequently fabricate numerical metrics or assert technical skills absent from the candidate's true background.

## 1.3 Objectives & Contributions
CareerIntelix AI achieves four concrete contributions verified in the codebase:
- Deterministic weighted computation before AI commentary across ATS scoring (`9` dimensions), Job Matching (`5` dimensions), and Career Readiness (`6` dimensions with missing-data neutrality).
- Ethical multiplatform signal acquisition pairing live public GitHub metadata with consent-enforced LinkedIn PDF/text import (`400` rejection of bare URL scraping).
- Bidirectional skill-gap synthesis producing trackable weekly learning roadmaps that retain progress across iterations.
- Prompt-injection resistant hybrid RAG coaching (`vector+lexical` -> `lexical` fallback) and numeric + canonical-skill fabrication alerts.

---

# CHAPTER 2: BACKGROUND AND LITERATURE SURVEY

## 2.1 Transformer Foundations & Semantic Representations
Modern natural language understanding relies on multi-head self-attention architectures introduced by Vaswani *et al.* [1] and bidirectional contextual pre-training established by Devlin *et al.* (BERT) [2]. To scale semantic passage similarity comparisons, Reimers and Gurevych (Sentence-BERT) [3] introduced siamese pooling networks enabling sub-millisecond cosine similarity indexing across embeddings such as `text-embedding-004`.

## 2.2 Retrieval-Augmented Generation (RAG) & Security Boundaries
Lewis *et al.* [4] formalized Retrieval-Augmented Generation, pairing parametric LLM weights with dynamic non-parametric retrieval stores to elevate factual grounding. Simultaneously, Greshake *et al.* [13] demonstrated indirect prompt injection risks when retrieved web pages, notes, or user-submitted documents are concatenated inside system prompts—motivating the explicit `<untrusted_*>` sanitization boundaries formalized in CareerIntelix AI and aligned with OWASP Top 10 for LLM Applications [15].

## 2.3 Algorithmic Recruitment, Fairness & Career Guidance
Literature reviews by de Ruijt and Bhulai [5] and Mashayekhi *et al.* [6] identify cold-start sparsity, alias vocabulary drift, and lack of rubric transparency as central recruitment recommender bottlenecks. Raghavan *et al.* [7] exposed disparate-impact hazards in opaque hiring vendors, while `IEEE Access` studies on interview evaluation [10, 11] documented multimodal audio/video demographic biases. Accordingly, CareerIntelix AI aligns with NIST AI RMF 1.0 [14] by restricting evaluation to candidate-authored text, keeping weights auditable, and labeling all readiness metrics strictly as *preparation indicators* rather than hiring predictions.

*(See `07-research-references/RESEARCH_LITERATURE_SURVEY.md` for full IEEE reference metadata and comparison matrix.)*

---

# CHAPTER 3: PROPOSED MODEL

## 3.1 Conceptual Architecture
Unlike single-prompt wrappers, CareerIntelix AI enforces a **Deterministic Core + Constrained Generative Layer** model (`Fig 3.1`, `Fig 3.2`):
- **Deterministic Layer:** Extracts canonical skills via longest-alias boundary rules (`Algorithm 9`), parses job description sections (`Algorithm 11`), evaluates ATS & Job Match weights (`Algorithms 10, 12`), synthesizes provenance-tagged Unified Skill Graphs (`Algorithm 24`), and computes Career Readiness with dynamic active-weight renormalization (`Algorithm 25`).
- **Constrained Generative Layer:** Executes structured JSON-mode prompts (`temperature = 0.2`) inside `untrusted()` blocks, validates output types via schema rules, classifies provider quota/auth errors explicitly (`AI_RATE_LIMITED` / `AI_AUTH_FAILED`), and detects unverified numbers or unverified skills in rewritten resumes and cover letters (`Algorithms 14, 15`).

## 3.2 Heuristic ATS Score vs. Selection Probability
A central contribution of the proposed model is strict separation between **heuristic compatibility alignment** and **employer selection probability**. CareerIntelix AI scores evaluate structural resume quality, keyword coverage, and requirement satisfaction deterministically and report SHA-256 `inputHash` fingerprints for auditability.

---

# CHAPTER 4: DESIGN

## 4.1 System & UML Design
Architectural topologies and behavioral diagrams are provided in `03-diagrams/`:
- **Structural Architecture:** Overall (`Fig 3.1`), High-Level (`Fig 3.2`), Low-Level (`Fig 3.3`), Technology Stack (`Fig 3.4`), System Components (`Fig 3.5`).
- **UML Specifications:** Use Case (`Fig 3.6`), Domain Class Model (`Fig 3.7`), Authentication Sequence (`Fig 3.8`), ATS Analysis Sequence (`Fig 3.9`), Mock Interview Sequence (`Fig 3.10`), End-to-End Candidate Activity (`Fig 3.11`).
- **Data Flow & Database Models:** ER Diagram (`Fig 3.12`), 16-Collection MongoDB Cascade Map (`Fig 3.13`), DFD Level 0–2 (`Fig 3.14`–`Fig 3.16`).
- **Future Extensions:** Wave 1–3 Proposed Future Architecture diagrams (`Fig 3.31`, `Fig 3.32`).

## 4.2 Mathematical Formulations
### 4.2.1 Normalized Weighted ATS Compatibility Score
Let $A$ denote the set of applicable (non-null) dimensions with weights $w_i$ (`required_skills` $0.28$, `keyword_coverage` $0.20$, `experience_alignment` $0.15$, `preferred_skills` $0.08$, `role_alignment` $0.08$, `section_completeness` $0.06$, `formatting` $0.06$, `achievement_evidence` $0.05$, `education_alignment` $0.04$):
$$\text{ATS}_{\text{overall}} = \text{round}\left(\frac{\sum_{i \in A} s_i \cdot w_i}{\sum_{i \in A} w_i}\right)$$

### 4.2.2 Weighted Job Match Score
Active dimensions ($w_{\text{req}}=0.55$, $w_{\text{kw}}=0.20$, $w_{\text{pref}}=0.10$, $w_{\text{exp}}=0.10$, $w_{\text{role}}=0.05$) aggregate identically via weight renormalization over non-null criteria.

### 4.2.3 Missing-Data-Neutral Career Readiness Score
Across $6$ career evidence dimensions ($w_{\text{job}}=0.25$, $w_{\text{res}}=0.20$, $w_{\text{skill}}=0.20$, $w_{\text{proj}}=0.15$, $w_{\text{prof}}=0.10$, $w_{\text{int}}=0.10$):
$$\text{Readiness} = \begin{cases} \text{null} \; (\text{insufficientEvidence}=\text{true}), & |D_{\text{active}}| < 2 \\ \text{round}\left(\sum_{k \in D_{\text{active}}} s_k \cdot \frac{w_k}{\sum_{j \in D_{\text{active}}} w_j}\right), & |D_{\text{active}}| \ge 2 \end{cases}$$

### 4.2.4 Hybrid RAG Retrieval Score
For query embedding $q$ and document chunk embedding $c$:
$$\text{sim}_{\cos}(q, c) = \frac{q \cdot c}{\|q\|_2 \|c\|_2}, \quad \text{Score}(q,c) = 0.7 \cdot \max(0, \text{sim}_{\cos}(q,c)) + 0.3 \cdot \text{LexicalCov}(q,c)$$
When embedding generation is unavailable, retrieval degrades explicitly to $\text{LexicalCov}(q, c)$ while reporting `retrieval = "lexical"`.

---

# CHAPTER 5: TECHNICAL DETAILS

- **Frontend Stack:** React `18.3.1`, Vite `5.4.21`, Tailwind CSS `3.4.13`, Framer Motion `12.38.0`, Recharts `3.8.0`, `jspdf`, `html2canvas` across `25` route pages (`App.jsx`).
- **Backend Stack:** Node.js `v24.15.0`, Express `4.21.0`, Mongoose `8.7.1`, `16` MongoDB collections (`User`, `Resume`, `ResumeVersion`, `JobDescription`, `JobApplication`, `Analysis`, `CoverLetter`, `InterviewSession`, `Activity`, `CoachMessage`, `KnowledgeChunk`, `GitHubProfileSnapshot`, `LinkedInProfileSnapshot`, `UnifiedProfileSnapshot`, `CareerReadinessAssessment`, `LearningRoadmap`).
- **Document & AI Tooling:** `pdf-parse`, `pdfjs-dist`, `mammoth`, `@napi-rs/canvas`, `Tesseract OCR`, `Tectonic 0.17.0`, `@google/generative-ai` (`gemini-2.5-flash` & `text-embedding-004`).
- **Security Infrastructure:** Helmet, strict origin CORS, 4 tiered rate limiters, SSRF DNS IP pinning, ZIP bomb rejection, SHA-256 verification/reset tokens, HTML escaping, zero `dangerouslySetInnerHTML`, and CI automation (`.github/workflows/ci.yml`).

---

# CHAPTER 6: IMPLEMENTATION

*(Complete structured pseudocode across all 26 core algorithms is maintained cleanly without raw source code in `04-algorithms/ALGORITHMS_AND_PSEUDOCODE.md`, accompanied by workflow diagrams `Fig 3.17`–`Fig 3.30`.)*

Key workflow implementations include:
- **Ingestion & Security (`Algorithms 1–8`):** Salted authentication, magic-byte inspection (`%PDF-`, `PK`), DOCX inflation ratio limits, PDF digital extraction, bounded Tesseract OCR fallback, and section identification.
- **Analytics & Multiplatform Intelligence (`Algorithms 9–13, 24–26`):** Boundary-safe canonical skill matching, reproducible ATS scoring, JD gap mapping, GitHub + consent LinkedIn fusion into `UnifiedProfileSnapshot`, readiness aggregation, and progress-preserving roadmap updates.
- **GenAI, RAG & LaTeX (`Algorithms 14–23`):** Anti-fabrication resume copilot, cover letter skill/number guards, 5-question interview rubrics, user-scoped hybrid RAG coach, and TeX compilation with escaping.

---

# CHAPTER 7: TESTING AND RESULTS

## 7.1 Verification Scope & Executed Runs
All verification suites executed cleanly post-final-edit (`05-testing-results/TEST_EXECUTION_RESULTS.md`):
- **Backend Automated Suite (`npm test`):** **148 passed, 0 failed, 0 skipped** across 19 suites (`85.26s`, using `MongoMemoryServer` and invalid/mocked external AI keys; host Tesseract installed).
- **Frontend Component Suite (`vitest run`):** **9 passed, 0 failed** (`smoke.test.jsx` via React Testing Library + `jsdom`).
- **Static Analysis & Build:** ESLint **0 errors** (backend & frontend); Vite build **exited 0** (`37.84s`, `3337` modules).
- **Academic Synthetic Benchmark (`npm run evaluate:academic`):**
  - JD Required Skill Extraction (`3` benchmark domains, `TP=22`, `FP=3`, `FN=0`): **Precision = `0.8800`**, **Recall = `1.0000`**, **F1-Score = `0.9362`**.
  - ATS Reproducibility & Monotonic Separation: **3/3 (`100%`)** exact score & `inputHash` reproducibility; Strong vs. Weak margins **`+60`** (`72` vs `12`), **`+71`** (`82` vs `11`), and **`+70`** (`81` vs `11`).
  - Career Readiness Missing-Data Neutrality: Sparse `<2` signal set properly rejected (`insufficientEvidence = true`, `overallScore = null`); multi-source set scored `73%` with active weight sum `1.0000` (`2.93 ms`).
  - Curated Knowledge Base Lexical RAG: **6/6 (`100%`) Top-3 hit rate**, **`MRR@5 = 1.0000`** (`0.89 ms` mean latency).

See visual evidence in `05-testing-results/chart_01_test_suite_summary.png` through `chart_04_deterministic_latency_ms.png` and captured terminal summaries (`terminal_backend_tests_summary.png`, `terminal_frontend_eval_summary.png`).

---

# CHAPTER 8: SCREEN LAYOUTS

Genuine full-resolution (`1920x1080`) and responsive (`768x1024`, `390x844`) captures of the live application running on Express + MongoMemoryServer + Tectonic + Tesseract reside in `02-screenshots/` (`Fig 8.1`–`Fig 8.29`), cataloged cleanly with interactions and actual outputs in `02-screenshots/SCREENSHOT_INDEX.md`.

---

# CHAPTER 9: CONCLUSION AND FUTURE ENHANCEMENTS

## 9.1 Conclusion
CareerIntelix AI delivers an authentic, reproducible, and security-hardened MERN + Generative AI framework unifying resume engineering, deterministic ATS/job alignment, ethical GitHub/LinkedIn evidence fusion, explainable career readiness evaluation, trackable skill development roadmaps, mock interview rubrics, and user-scoped hybrid RAG mentoring.

## 9.2 Future Enhancements
Verified feasibility assessments (`docs/final/CAREERINTELIX_V2_FEATURE_ROADMAP.md`) prioritize: hosted `/u/:slug` HTML portfolios (`v2.0`), direct PDF/DOCX RAG Knowledge Base upload (`v2.0`), visual Copilot diffs (`v2.0`), multi-turn adaptive mock interviews (`v2.0`), Chrome MV3 JD Clipper (`v2.1`), MongoDB Atlas `$vectorSearch` (`v2.1`), OAuth SSO (`v2.1`), and University Advisor RBAC portals (`v2.2`), while permanently excluding unethical LinkedIn scraping and automated job-apply bots.

---

# CHAPTER 10: REFERENCES

[1] A. Vaswani *et al.*, "Attention Is All You Need," *NeurIPS*, 2017, DOI: `10.48550/arXiv.1706.03762`.  
[2] J. Devlin *et al.*, "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding," *NAACL-HLT*, 2019, DOI: `10.18653/v1/N19-1423`.  
[3] N. Reimers and I. Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks," *EMNLP-IJCNLP*, 2019, DOI: `10.18653/v1/D19-1410`.  
[4] P. Lewis *et al.*, "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," *NeurIPS*, 2020, DOI: `10.48550/arXiv.2005.11401`.  
[5] C. de Ruijt and S. Bhulai, "Job Recommender Systems: A Review," *arXiv preprint*, 2021, DOI: `10.48550/arXiv.2111.13576`.  
[6] Y. Mashayekhi *et al.*, "A challenge-based survey of e-recruitment recommendation systems," *arXiv preprint*, 2022/2023, DOI: `10.48550/arXiv.2209.05112`.  
[7] M. Raghavan *et al.*, "Mitigating Bias in Algorithmic Hiring: Evaluating Claims and Practices," *ACM FAccT*, 2020, DOI: `10.1145/3351095.3372828`.  
[8] "The Conflict Between Algorithmic Fairness and Non-Discrimination," *ACM FAccT*, 2024, DOI: `10.1145/3630106.3659015`.  
[9] "Out of Context: Investigating the Bias and Fairness Concerns of 'AIaaS'," *ACM CHI*, 2023, DOI: `10.1145/3544548.3581463`.  
[10] "Fairness-Aware Multimodal Learning in Automatic Video Interview Assessment," *IEEE Access*, vol. 11, pp. 122677–122693, 2023, DOI: `10.1109/ACCESS.2023.3325891`.  
[11] "MAG-BERT-ARL for Fair Automated Video Interview Assessment," *IEEE Access*, vol. 12, pp. 145188–145205, 2024, DOI: `10.1109/ACCESS.2024.3473314`.  
[12] S. Nandi *et al.*, "Sankalp: AI-powered career guidance system," *IEEE Access*, 2025, DOI: `10.1109/ACCESS.2025.3638596`.  
[13] K. Greshake *et al.*, "Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection," *ACM AISec@CCS*, 2023, DOI: `10.1145/3605764.3623985`.  
[14] NIST, *Artificial Intelligence Risk Management Framework (AI RMF 1.0)*, 2023, DOI: `10.6028/NIST.AI.100-1`.  
[15] OWASP GenAI Security Project, *OWASP Top 10 for LLM Applications*, https://genai.owasp.org/llm-top-10/.

---

# CHAPTER 11: APPENDICES

- **Appendix A — Algorithm Registry:** Complete language-independent pseudocode (`04-algorithms/ALGORITHMS_AND_PSEUDOCODE.md`).
- **Appendix B — Test Matrix & Metrics:** Case-by-case table, CSV & observed benchmark charts (`05-testing-results/`).
- **Appendix C — Data Dictionary & API Reference:** 16 collections and 17 API route groups (`06-technical-documentation/ACADEMIC_TECHNICAL_DOCUMENTATION.md`).
- **Appendix D — Evidence & Figure Catalogs:** `02-screenshots/SCREENSHOT_INDEX.md`, `03-diagrams/DIAGRAM_INDEX.md`, and `EVIDENCE_INDEX.md`.
