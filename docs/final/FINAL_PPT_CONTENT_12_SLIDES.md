# CareerIntelix AI — Final Presentation Content (12 Slides)

---

### Slide 1 — Title Slide
- **Title:** CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development
- **Domain:** Generative AI, Software Engineering, Explainable Career Analytics (MERN Stack + Gemini + Tectonic)
- **Evolution:** Evolved from SkillSync AI / AI Career Copilot into a unified multiplatform career intelligence system.

### Slide 2 — Problem Statement
- Fragmented job preparation across resumes, GitHub, LinkedIn, mock interviews, and study trackers.
- Black-box LLM "ATS checkers" generate inconsistent, non-reproducible scores without evidence mapping.
- AI assistants frequently hallucinate fake metrics/skills and lack grounded, user-scoped citations.

### Slide 3 — Objectives & Design Principles
- **Determinism Before Narration:** Mathematical rubrics compute all scores; Gemini explains and synthesizes strictly within JSON schemas.
- **Honest Missing-Data Handling:** Exclude absent dimensions cleanly and renormalize weights instead of awarding fake zeros or defaults.
- **Ethical & Secure Engineering:** Zero credentialed LinkedIn scraping, fail-closed AI errors, SSRF/XSS/injection defenses.

### Slide 4 — System Architecture
- **Frontend:** React 18.3, Vite 5.4, Tailwind CSS, Recharts, Framer Motion (25 pages, lazy code-split).
- **Backend:** Express 4.21, MongoDB/Mongoose (16 collections), Helmet, CORS allowlist, 4 tiered rate limiters.
- **Services:** `Tectonic 0.17.0` LaTeX sandbox, optional `Tesseract` OCR, Google Gemini (`gemini-2.5-flash` + `text-embedding-004`).

### Slide 5 — Deterministic Core: JD Parser, ATS Engine & Job Matcher
- Canonical `skillDictionary.js` normalizes technology aliases (`Node.js`, `PostgreSQL`, `CI/CD`, etc.).
- `atsEngine.js` scores 9 weighted dimensions with SHA-256 `inputHash` guaranteeing exact reproducibility.
- `jobMatchEngine.js` computes critical/preferred gaps, evidence-per-requirement tables, and official free resources.

### Slide 6 — Multiplatform Profile Intelligence (GitHub + LinkedIn + Skill Graph)
- **GitHub Intelligence (`/github`):** Analyzes public repos, READMEs, tests/CI signals via GitHub REST API.
- **LinkedIn Import (`/linkedin`):** Explicit user consent + PDF export / pasted text / structured editor; URL-only scraping strictly rejected (`400 LINKEDIN_URL_ONLY_UNSUPPORTED`).
- **Unified Skill Graph (`/intelligence`):** Synthesizes provenance tiers (`repository-supported`, `interview-assessed`, `learning-milestone`, `resume-reported`, `self-declared`).

### Slide 7 — Explainable Career Readiness & Personalized Roadmap
- **Readiness (`/readiness`):** 6 weighted dimensions; refuses numeric scoring when `<2` signals exist (`insufficientEvidence: true`).
- **Learning Roadmap (`/roadmap`):** Converts readiness and skill gaps into actionable milestones with hour budgets, evidence notes, and progress preservation across regenerations.

### Slide 8 — Generative AI Guardrails & Hybrid User-Scoped RAG Coach
- `validateJsonSchema` enforces valid JSON outputs; `untrusted()` blocks prompt-delimiter breakouts and redacts emails.
- **Anti-Fabrication:** Copilot (`normalizeProposals`) & Cover Letter flag both new numeric claims AND unverified technical skills.
- **RAG Coach (`/coach`):** User-scoped Knowledge Base UI (`KnowledgeChunk`) + bounded 6-turn server conversation memory + lexical fallback.

### Slide 9 — Security & Production Engineering
- SHA-256 hashed verification/reset tokens & non-enumerating auth endpoints.
- Removed all `dangerouslySetInnerHTML`, added XSS-hardened portfolio export, SSRF IP-pinning (`ssrfGuard.js`), archive-bomb limits, and 16-collection account erasure.

### Slide 10 — Empirical Evaluation & Testing Metrics
- **Backend Tests:** `148 / 148` passing (`node --test`).
- **Frontend Tests:** `9 / 9` passing (`Vitest` + React Testing Library); **ESLint:** `0` errors BE & FE.
- **Academic Benchmark (`evaluate:academic`):** JD Skill Extraction F1 = **`0.9362`** (`P=0.88`, `R=1.0`), ATS Reproducibility = **`100%`**, RAG Lexical Top-3 Hit Rate = **`100%`** (`MRR@5=1.0`).

### Slide 11 — Limitations & Honest Boundaries
- Free-tier Gemini daily rate caps require billing for high multi-user concurrency.
- Career readiness weights represent transparent engineering heuristics, not empirical hiring probabilities.
- Automated tests run offline against invalid/mocked API keys; Docker Desktop needed to launch isolated TeX container locally.

### Slide 12 — Conclusion & v2 Roadmap
- Delivered a verified, transparent, extensible MERN + GenAI career platform.
- Next Wave (`v2`): Public `/u/:slug` portfolio hosting, PDF/DOCX RAG Knowledge upload, multi-turn adaptive mock interviews, and MongoDB Atlas Vector Search.
