# CareerIntelix AI — Research & Literature Survey (IEEE Format)

**Citation Integrity Notice:** Every academic paper, author list, venue, year, and DOI/arXiv/official URL below was directly retrieved and verified during this audit session. No citations or DOIs have been fabricated.

---

## 1. Thematic Literature Analysis & Peer-Reviewed References

### [1] Foundations of Transformer Attention
- **IEEE Citation:** A. Vaswani *et al.*, "Attention Is All You Need," in *Advances in Neural Information Processing Systems 30 (NeurIPS 2017)*, 2017, DOI: `10.48550/arXiv.1706.03762`, URL: https://arxiv.org/abs/1706.03762.
- **Key Findings:** Replaced recurrent and convolutional sequence models with parallel multi-head self-attention, enabling scalable deep contextual encoding across long text sequences.
- **Relevance to CareerIntelix AI:** Underlies both transformer-based embedding models (`text-embedding-004`) and generative instruction models (`gemini-2.5-flash`) used in CareerIntelix AI.

### [2] Bidirectional Context Encoders (BERT)
- **IEEE Citation:** J. Devlin, M.-W. Chang, K. Lee, and K. Toutanova, "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding," in *Proc. NAACL-HLT*, 2019, DOI: `10.18653/v1/N19-1423` (arXiv DOI: `10.48550/arXiv.1810.04805`).
- **Key Findings:** Demonstrated that masked bidirectional pre-training yields state-of-the-art semantic token representations for NLP classification, question answering, and entity understanding.
- **Relevance to CareerIntelix AI:** Established modern neural semantic matching paradigms compared against transparent alias-normalized keyword matching in `atsEngine.js` and `jdParser.js`.

### [3] Siamese Sentence Embeddings (Sentence-BERT)
- **IEEE Citation:** N. Reimers and I. Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks," in *Proc. EMNLP-IJCNLP*, 2019, DOI: `10.18653/v1/D19-1410` (arXiv DOI: `10.48550/arXiv.1908.10084`).
- **Key Findings:** Modified pre-trained BERT with siamese and triplet network pooling to derive fixed-size semantic sentence vectors amenable to efficient cosine similarity ranking, cutting similarity search latency from hours to milliseconds.
- **Relevance to CareerIntelix AI:** Motivates the vector-similarity + cosine retrieval formulation implemented in `knowledgeService.js` alongside explicit lexical term fallback.

### [4] Retrieval-Augmented Generation (RAG)
- **IEEE Citation:** P. Lewis *et al.*, "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," in *Advances in Neural Information Processing Systems 33 (NeurIPS 2020)*, 2020, DOI: `10.48550/arXiv.2005.11401`, URL: https://arxiv.org/abs/2005.11401.
- **Key Findings:** Combined parametric seq2seq language generation with non-parametric dense retrieval memory to improve factual provenance, reduce hallucinations, and allow dynamic knowledge updates without retraining.
- **Relevance to CareerIntelix AI:** Directly informs the user-scoped hybrid RAG Career Coach architecture (`KnowledgeChunk` + `retrieveKnowledge` + explicit citations in `coachController.js`).

### [5] Job Recommender Systems Literature Review
- **IEEE Citation:** C. de Ruijt and S. Bhulai, "Job Recommender Systems: A Review," *arXiv preprint*, 2021, DOI: `10.48550/arXiv.2111.13576`.
- **Key Findings:** Systematically surveys collaborative, content-based, knowledge-based, and hybrid job recommendation algorithms, highlighting explainability and cold-start mitigation gaps.
- **Relevance to CareerIntelix AI:** Motivates missing-data exclusion and weight renormalization in `jobMatchEngine.js` and `readinessService.js` when candidates lack historical activity.

### [6] E-Recruitment Challenges & Graph/Skill Signals
- **IEEE Citation:** Y. Mashayekhi *et al.*, "A challenge-based survey of e-recruitment recommendation systems," *arXiv preprint*, 2022/2023, DOI: `10.48550/arXiv.2209.05112`.
- **Key Findings:** Identifies bidirectional matching asymmetry, sparse/noisy candidate profiles, synonym normalization (`skillDictionary`), and transparency requirements as open challenges in talent platforms.
- **Relevance to CareerIntelix AI:** Supports unifying resume text, GitHub repository skills, and LinkedIn exports into provenance-labeled `UnifiedProfileSnapshot` graphs.

### [7] Algorithmic Bias & Mitigating Hiring Disparities
- **IEEE Citation:** M. Raghavan, S. Barocas, J. Kleinberg, and K. Levy, "Mitigating Bias in Algorithmic Hiring: Evaluating Claims and Practices," in *Proc. ACM Conference on Fairness, Accountability, and Transparency (FAccT '20)*, 2020, DOI: `10.1145/3351095.3372828`.
- **Key Findings:** Audited commercial algorithmic hiring vendors, exposing opaque scoring models, unverified proprietary psychometrics, and demographic disparate-impact risks.
- **Relevance to CareerIntelix AI:** Drives our strict disclaimer that Career Readiness (`readinessService.js`) and ATS (`atsEngine.js`) are transparent preparation indicators — never opaque hiring predictors — and excludes protected attributes.

### [8] Algorithmic Fairness & Legal Non-Discrimination Conflicts
- **IEEE Citation:** "The Conflict Between Algorithmic Fairness and Non-Discrimination: An Analysis of Fair Automated Hiring," in *Proc. ACM FAccT '24*, pp. 624–633, 2024, DOI: `10.1145/3630106.3659015`.
- **Key Findings:** Examines mathematical parity formulations versus anti-discrimination mandates in automated recruitment decisions.
- **Relevance to CareerIntelix AI:** Reinforces transparent dimension-level rubrics over unexplainable opaque ranking.

### [9] Bias in AI-as-a-Service Recruitment Platforms
- **IEEE Citation:** "Out of Context: Investigating the Bias and Fairness Concerns of 'Artificial Intelligence as a Service'," in *Proc. ACM CHI '23*, 2023, DOI: `10.1145/3544548.3581463`.
- **Key Findings:** Highlights how generic third-party AIaaS APIs overlook domain context and fairness when applied directly to recruitment tasks.
- **Relevance to CareerIntelix AI:** Validates isolating deterministic scoring locally while restricting third-party Gemini calls (`aiService.js`) to schema-constrained commentary.

### [10] Fairness-Aware Automated Video Interview Assessment
- **IEEE Citation:** "Fairness-Aware Multimodal Learning in Automatic Video Interview Assessment," *IEEE Access*, Vol. 11, pp. 122677–122693, 2023, DOI: `10.1109/ACCESS.2023.3325891`.
- **Key Findings:** Demonstrates demographic bias risks in multimodal audio/visual interview models unless explicit debiasing regularization is enforced.
- **Relevance to CareerIntelix AI:** Justifies restricting Interview evaluation (`aiService.js`) strictly to **answer text relevance, completeness, and structure** and explicitly forbidding claims about pronunciation, accent, or appearance.

### [11] GDPR-Aligned Debiased Interview Architectures (MAG-BERT-ARL)
- **IEEE Citation:** "MAG-BERT-ARL for Fair Automated Video Interview Assessment," *IEEE Access*, Vol. 12, pp. 145188–145205, 2024, DOI: `10.1109/ACCESS.2024.3473314`.
- **Key Findings:** Combines language models with adversarial debiasing and explicit privacy alignment to safeguard sensitive traits.
- **Relevance to CareerIntelix AI:** Aligns with PII redaction (`[redacted-email]` in `untrusted()`) and full user data erasure (`DELETE /api/profile`).

### [12] Career Guidance & Skill Gap Frameworks
- **IEEE Citation:** S. Nandi, M. Mohit, B. A. Nayak, and B. S. Babu, "Sankalp: AI-powered career guidance system," *IEEE Access*, 2025, DOI: `10.1109/ACCESS.2025.3638596`.
- **Key Findings:** Integrates job matching, structured resume parsing, and skill gap guidance pipelines.
- **Relevance to CareerIntelix AI:** Parallel academic work in AI-driven student career guidance; CareerIntelix AI extends this with Tectonic LaTeX compilation, GitHub/LinkedIn synthesis, and fabrication checks.

### [13] Indirect Prompt Injection Vulnerabilities in LLM Apps
- **IEEE Citation:** K. Greshake, S. Abdelnabi, S. Mishra, C. Endres, T. Holz, and M. Fritz, "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection," in *Proc. 16th ACM Workshop on Artificial Intelligence and Security (AISec@CCS '23)*, 2023, DOI: `10.1145/3605764.3623985` (arXiv:2302.12173).
- **Key Findings:** Proved that untrusted retrieved web text, documents, and profiles inside RAG prompts can hijack LLM instruction execution unless separated cleanly.
- **Relevance to CareerIntelix AI:** Directly motivates `untrusted(tag, value)` wrapping, closing-delimiter neutralization (`</untrusted_*>` -> `[redacted-delimiter]`), and non-instruction rules across all prompts.

---

## 2. Verified Standards & Official Technical Documentation

### [14] NIST AI Risk Management Framework (AI RMF 1.0)
- **Citation:** National Institute of Standards and Technology, *Artificial Intelligence Risk Management Framework (AI RMF 1.0)*, NIST AI 100-1, 2023, DOI: `10.6028/NIST.AI.100-1`, URL: https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.100-1.pdf.
- **Relevance:** Establishes governance pillars (Valid & Reliable, Explainable, Safe, Privacy-Enhanced) implemented via `inputHash` reproducibility, fail-closed `AI_*` codes, and transparent disclaimers.

### [15] OWASP Top 10 for LLM Applications
- **Citation:** OWASP GenAI Security Project, *OWASP Top 10 for Large Language Model Applications*, URL: https://genai.owasp.org/llm-top-10/.
- **Relevance:** Directly addresses Prompt Injection (`LLM01`), Sensitive Information Disclosure, and Excessive Agency (prevented via human-in-the-loop Copilot proposals).

---

## 3. Literature Comparison Matrix (Traditional vs. CareerIntelix AI)

| Dimension | Legacy Keyword ATS | Naive Pure-LLM Chatbot | CareerIntelix AI Framework |
| --- | --- | --- | --- |
| Scoring Reproducibility | Deterministic but brittle string match | Probabilistic variance across runs | **100% Reproducible** + SHA-256 `inputHash` |
| Synonym Normalization | Poor | Implicit | Canonical Skill Dictionary (`skillDictionary.js`) |
| Missing Data Neutrality | Often scores missing fields 0% | Invents/extrapolates ratings | Excludes absent dimensions & renormalizes weights |
| Hallucination Safeguards | N/A | Prone to fake stats/skills | Numeric + Canonical Skill fabrication flags (`normalizeProposals`) |
| External Profile Evidence | Ignored | Requires unsafe URL scraping | Public GitHub API + Consent LinkedIn PDF/Text |
| Security Controls | Minimal | Vulnerable to indirect prompt injection | `untrusted()` delimiters, SSRF IP pinning, XSS-free DOM |
