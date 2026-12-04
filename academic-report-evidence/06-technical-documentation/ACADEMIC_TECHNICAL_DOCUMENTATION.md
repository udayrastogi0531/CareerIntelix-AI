# CareerIntelix AI — Comprehensive Academic Technical Documentation

---

## 1. Problem Statement, Objectives & Scope

### 1.1 Problem Statement
Early-career engineers and university graduates lack an integrated, transparent system to assess and strengthen their readiness across fragmented career signals (authored resumes, public GitHub codebases, exported LinkedIn profiles, target job descriptions, and mock interview practice). Commercial resume checkers generate opaque numerical scores without criterion traceability, while unguarded generative AI tools fabricate unverified metrics, claim skills a candidate never practiced, and lose conversational context.

### 1.2 Project Objectives
1. Deliver a unified MERN platform (`CareerIntelix AI`) uniting resume authoring, LaTeX typesetting, deterministic scoring, multiplatform profile synthesis, readiness analytics, personalized roadmaps, mock interviews, and grounded career coaching.
2. Separate deterministic mathematical computation (`atsEngine`, `jobMatchEngine`, `readinessService`) from constrained generative narration (`aiService`) so numeric outputs are 100% reproducible (`inputHash` verified).
3. Enforce ethical platform boundaries: zero credentialed LinkedIn scraping, fail-closed external API error reporting, prompt-delimiter sanitization, numeric + skill fabrication checks, and multi-tenant data isolation.

### 1.3 Project Scope
- **In Scope:** Authenticated candidate accounts (`bcrypt` + JWT + SHA-256 tokens), 13-section Resume Builder & Version Snapshots, PDF/DOCX extraction + Tesseract OCR fallback, Tectonic LaTeX PDF studio, 9-dimension ATS & 5-dimension Job Match engines, Application Tracker, GitHub & consent LinkedIn analyzers, Unified Skill Graph, 6-dimension Career Readiness engine, trackable Learning Roadmaps, Mock Interview rubric system, and Hybrid RAG Career Coach with user-managed Knowledge Base.
- **Explicit Out-of-Scope Boundaries:** Live job-board web crawling, credentialed LinkedIn scraping, autonomous job auto-apply bots, acoustic voice/facial video bias scoring, and multi-role institutional advisor portals (proposed cleanly in v2 roadmap).

---

## 2. Limitations of Existing Systems vs. Proposed System

- **Existing Keyword-Only ATS:** Miss synonyms (`Postgres` vs `PostgreSQL`), drop multi-column PDF layouts, and provide no skill-gap learning pathways.
- **Pure Generative Chatbots:** Exhibit score drift across identical prompts, invent unverified workplace metrics/technologies, and lack persistent multi-source user context.
- **Proposed System (CareerIntelix AI):** Combines alias-normalized canonical dictionaries (`skillDictionary.js`) with explicit missing-dimension exclusion (`readinessService.js`, `atsEngine.js`) and schema-validated generative commentary (`aiService.js`), supported by isolated LaTeX rendering (`latex-compiler/`) and hybrid vector+lexical RAG (`knowledgeService.js`).

> **Critical Methodological Distinction:** CareerIntelix AI clearly distinguishes **heuristic ATS compatibility scores** (transparent alignment against structural formatting rules, required canonical skills, and extracted keywords) from **real-world recruiter selection probabilities**. Scores serve solely as reproducible preparation diagnostics, never as hiring guarantees.

---

## 3. Requirements & Feasibility Analysis

### 3.1 Functional Requirements
- **FR1:** Candidate authentication, onboarding (`student|junior|mid|senior`), SHA-256 verification/reset tokens, and 16-collection account erasure.
- **FR2:** Resume authoring (`PUT` in-place vs `Save as New`), template switching (`ats-classic`, `modern-teal`, `compact-one-page`), immutable versioning, and PDF compilation.
- **FR3:** Safe PDF/DOCX upload parsing with magic-byte checks, DOCX zip-bomb guards, and Tesseract OCR fallback (`parsedTextSource = "ocr"`).
- **FR4:** Reproducible ATS auditing, SSRF-guarded JD URL fetching, Job Match requirement coverage matrices, Cover Letter drafting, and 5-status Job Tracking.
- **FR5:** Public GitHub analysis, consent-enforced LinkedIn PDF/text import, Unified Skill Graph synthesis, 6-dimension Career Readiness scoring (`insufficientEvidence` when `<2` signals), and progress-preserving Learning Roadmaps.
- **FR6:** Mock interview lifecycle (`5` progression questions + `0–10` evaluation + improvement loop) and grounded RAG Career Coaching with Knowledge Base management.

### 3.2 Non-Functional Requirements
- **Determinism & Reproducibility:** Identical resume + JD + weight configs produce identical scores and SHA-256 `inputHash`.
- **Security & Privacy:** Helmet headers, strict CORS allowlists, 4 rate-limit zones (`200/min` general, `60/15m` auth/AI, `15/15m` uploads), zero `dangerouslySetInnerHTML`, SSRF IP pinning, `untrusted()` prompt wrapping, and tenant `userId` filtering across all 16 collections.
- **Resilience:** Explicit fail-closed `AI_RATE_LIMITED` / `AI_AUTH_FAILED` / `AI_INVALID_RESPONSE` codes without silent mock data substitution; explicit lexical RAG fallback when embeddings fail.

### 3.3 Feasibility Study
- **Technical Feasibility:** Proven via React 18, Node 24, Express 4.21, MongoDB 8.x (`MongoMemoryServer`), `@google/generative-ai`, `pdfjs-dist`/`Tesseract`, and `Tectonic 0.17.0` (`148/148` backend + `9/9` frontend tests passing).
- **Economic Feasibility:** Built entirely on open-source MERN stack and free-tier developer infrastructure (`MongoMemoryServer`/Atlas M0, Render, Vercel, Tectonic binary); pay-as-you-go Gemini billing needed only for high-concurrency multi-user production.
- **Operational Feasibility:** Clear visual progress gauges, non-intrusive error reporting, single-command dev scripts (`npm run dev`, `npm run dev:memory`), and automated CI checks (`.github/workflows/ci.yml`).
- **Innovativeness, Usefulness & Market Potential:** Bridges engineering artifacts (GitHub CI/READMEs) with HR resume structures and provenance-verified learning roadmaps for CS/IT university placement cohorts and early-career engineers.

---

## 4. Software Process Model, System Methodology & Architecture

- **Process Model:** Iterative & Incremental SDLC with continuous regression gates (`.github/workflows/ci.yml`).
- **Why Deterministic Engines + Generative AI Coexist:** Deterministic algorithms enforce mathematical invariance, explicit weight normalization, and objective missing-signal exclusion (`atsEngine.js`, `readinessService.js`), whereas Gemini focuses exclusively on natural-language explanation, interview evaluation, cover letter prose, and proposal rewriting inside `validateJsonSchema` guardrails.
- **Architecture Breakdown:** Refer to Figures `Fig 3.1`–`Fig 3.5` and `Fig 3.21`–`Fig 3.27` in `03-diagrams/`.

---

## 5. Database Design & Complete Data Dictionary (16 Collections)

| Collection / Model | Key Fields & Data Types | Relationships & Indexes |
| --- | --- | --- |
| `User` | `name: String`, `email: String (unique, lower)`, `password: String (bcrypt)`, `isVerified: Boolean`, `verificationToken: String (SHA-256)`, `resetPasswordToken: String (SHA-256)`, `personalization: {experienceLevel, targetRoles[], focusSkills[]}`, `profile: {headline, bio, linkedin, github, portfolio, skills[]}` | Root entity (`_id` referenced via `userId` across all 15 child collections) |
| `Resume` | `userId: ObjectId`, `title: String`, `fullName, email, phone, summary: String`, `skills: [String]`, `experience, education, projects, certifications, links, achievements, publications, volunteer, hackathons`, `templateId: String`, `latexSource: String`, `parsedTextSource: "text"\|"ocr"\|""` | Ref `User` (`userId` indexed); cascades to `ResumeVersion` & `CoverLetter` |
| `ResumeVersion` | `userId: ObjectId`, `resumeId: ObjectId`, `label: String`, `reason: String`, `snapshot: Mixed`, `latexSource: String`, `templateId: String` | Ref `User`, `Resume` |
| `JobDescription` | `userId: ObjectId`, `title: String`, `company: String`, `rawText: String`, `parsed: {requiredSkills[], preferredSkills[], experience, education, keywords[], requirements[]}` | Ref `User` |
| `JobApplication` | `userId: ObjectId`, `company: String`, `role: String`, `status: enum[saved,applied,interviewing,interview,offered,offer,rejected]`, `jobUrl: String`, `notes: String` | Ref `User` (`userId`, `status` indexed) |
| `Analysis` | `userId: ObjectId`, `resumeId: ObjectId`, `jobDescriptionId: ObjectId`, `analysisType: enum`, `result: Mixed`, `engineVersion: String`, `inputHash: String` | Ref `User`, `Resume`, `JobDescription` |
| `CoverLetter` | `userId: ObjectId`, `resumeId: ObjectId`, `jobDescriptionId: ObjectId`, `tone: String`, `role, company: String`, `content: String`, `highlights: [String]` | Ref `User`, `Resume` |
| `InterviewSession` | `userId: ObjectId`, `resumeId: ObjectId`, `company, role, interviewMode: String`, `questions: [String]`, `questionMeta: [{difficulty, question}]`, `answers: [String]`, `evaluation: {overallScore (0-10), strengths[], improvements[], perQuestion[]}`, `improvementLoop: []` | Ref `User`, `Resume` |
| `Activity` | `userId: ObjectId`, `type: enum[ATS,JOB_MATCH,INTERVIEW]`, `data: Mixed`, `createdAt: Date` | Ref `User` (`userId`, `type` indexed) |
| `CoachMessage` | `userId: ObjectId`, `role: "user"\|"assistant"`, `content: String`, `actions: [String]`, `citations: [{title, url, quote}]`, `retrieval: String` | Ref `User` |
| `KnowledgeChunk` | `userId: ObjectId\|null`, `documentId: String`, `title, url, category: String`, `chunkIndex: Number`, `content: String`, `embedding: [Number]`, `embedded: Boolean` | `userId: null` curated base; `userId` private notes |
| `GitHubProfileSnapshot` | `userId: ObjectId (unique)`, `username: String`, `profileData: Mixed`, `repositories: [repositorySchema]`, `languageDistribution: []`, `skillEvidence: []`, `intelligenceSummary: Mixed`, `status: enum` | 1:1 per `User` |
| `LinkedInProfileSnapshot` | `userId: ObjectId (unique)`, `consentAccepted: Boolean`, `sourceType: "pdf"\|"text"\|"structured"`, `headline, about, skills[]`, `assessment: Mixed`, `provenance: Mixed` | 1:1 per `User` |
| `UnifiedProfileSnapshot` | `userId: ObjectId`, `connectedProfileCount: Number`, `availableSources: Mixed`, `canonicalSkillGraph: []`, `multiSourceSkills: [String]`, `claimedWithoutProjectEvidence: [String]` | Ref `User` |
| `CareerReadinessAssessment` | `userId: ObjectId`, `targetRole: String`, `overallScore: Number\|null`, `insufficientEvidence: Boolean`, `dimensions: []`, `excludedDimensions: []`, `weightsApplied: Mixed` | Ref `User` |
| `LearningRoadmap` | `userId: ObjectId`, `title, targetRole: String`, `availableHoursPerWeek: Number`, `isActive: Boolean`, `completionPercent: Number`, `milestones: []` | Ref `User` |

---

## 6. Complete API Specifications Summary (17 Route Modules)
- **Auth (`/api/auth`):** `signup`, `login`, `verify-email`, `resend-verification`, `forgot-password`, `reset-password/:token`, `reset-password` (`authLimiter`)
- **Profile & Dashboard (`/api/profile`, `/api/dashboard`):** `GET/PATCH /profile`, `PUT /profile/personalization`, `DELETE /profile`, `GET /dashboard/stats`
- **Resumes, LaTeX & Copilot (`/api/resumes`, `/api/latex`, `/api/copilot`, `/api/portfolio`):** full CRUD, `upload`, `upload-pdf`, `versions`, `restore`, `latex/compile`, `copilot/propose`, `copilot/apply`, `portfolio/generate`
- **Analysis, Jobs & Applications (`/api/analysis`, `/api/job`, `/api/jobs`):** `resume/:id`, `job-match`, `skill-gap`, `generate-cover-letter`, `cover-letters`, `history`, `job/parse`, `job/fetch`, `job/upload`, `job/descriptions`, `jobs` CRUD
- **Intelligence, Readiness, Roadmap, Interview & Coach:** `/api/github/*`, `/api/linkedin/*`, `/api/intelligence/*`, `/api/readiness/*`, `/api/roadmaps/*`, `/api/interviews/*`, `/api/coach/*`, `/api/knowledge/*`

---

## 7. Hardware & Software Requirements

- **Minimum Server / Development Hardware:** Quad-core x64/ARM64 CPU, 8 GB RAM (`MongoMemoryServer` + `Vite` + `Tesseract`), 5 GB free disk space.
- **Software Requirements:** Node.js `>=22.20.0`, npm `>=10`, MongoDB `7.x/8.x` (local `MongoMemoryServer` or Atlas M0), Docker Desktop (optional, for isolated `latex-compiler`), Tectonic `0.17.0` (optional local TeX binary), Tesseract OCR (optional binary for scanned PDFs), modern Chromium/Firefox/Edge browser.

---

## 8. User Manual, Deployment Procedure, Limitations & Future Scope
Detailed procedural steps live cleanly alongside this specification in `docs/final/USER_MANUAL.md`, `docs/final/FINAL_DEPLOYMENT_GUIDE.md`, `05-testing-results/KNOWN_LIMITATIONS.md`, and `docs/final/CAREERINTELIX_V2_FEATURE_ROADMAP.md`.
