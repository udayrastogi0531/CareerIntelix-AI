# Reverse-Engineered System Architecture & Diagrams

This document reflects the **actual implemented architecture** observed in source code, followed by a clearly separated **Proposed Architecture** section for unimplemented CareerIntelix AI modules.

---

## 1. Architectural Overview (Actual Implementation)

- **Frontend Architecture:** Single-Page Application (React 18 + Vite 5 + React Router v6) with lazy-loaded protected feature pages, `AuthContext` (`localStorage` JWT + user), Axios interceptor (`Authorization: Bearer` injection + 401 auto-logout), Recharts data visualizations, Framer Motion animations, and client-side `jsPDF`/`html2canvas` export.
- **Backend Architecture:** Modular Express.js (`4.21.0`, ESM) layered as `Routes -> Middlewares -> Controllers -> Services -> Mongoose Models / Deterministic Engines / External Providers`. Uses `trust proxy = 1`, `helmet`, strict origin-allowlist `cors` (no wildcards in production), 4 tiered `express-rate-limit` limiters, and centralized `notFound`/`errorHandler` mapping (`CastError` -> 400, `ValidationError` -> 400, `11000` -> 409, `LIMIT_FILE_SIZE` -> 413).
- **Database Architecture:** MongoDB (`mongoose ^8.7.1`) hosting 11 collections (`users`, `resumes`, `resumeversions`, `analyses`, `jobdescriptions`, `jobapplications`, `interviewsessions`, `coachmessages`, `knowledgechunks`, `coverletters`, `activities`). Every user-owned document is indexed and queried by `userId`.
- **Authentication Architecture:** Email/password registration (`bcryptjs` 10 rounds) + JWT (`HS256`, default `7d`). Email verification tokens and SHA-256 hashed 1-hour password reset tokens are stored on `User`. Verification enforcement is gated by `REQUIRE_EMAIL_VERIFICATION` (`false` by default). Google OAuth is removed.
- **AI Integration Architecture:** Centralized in `backend/src/services/aiService.js` using `@google/generative-ai` (`models/gemini-2.5-flash` with JSON `responseMimeType` + `text-embedding-004`). Enforces `45s` `withTimeout`, 1 retry on malformed JSON, explicit `AiProviderError` classification (`AI_RATE_LIMITED`, `AI_AUTH_FAILED`, `AI_TIMEOUT`, `AI_INVALID_RESPONSE`, `AI_PROVIDER_FAILED`), and zero fabricated fallbacks.
- **Document-Processing & OCR Architecture:** Uploads enter `multer.memoryStorage()` (8 MB resume / 5 MB JD), pass magic-byte signature validation (`pdfSecurityMiddleware.js`), acquire a FIFO concurrency=1 parse slot, and parse in a heap-capped (`192 MB`) `worker_threads` worker (`documentParseWorker.js`). Image-only PDFs (<8 meaningful chars) trigger `ocrService.js`: `ocrRasterWorker.js` renders <=5 pages via `pdfjs-dist` + `@napi-rs/canvas` (max 6 Mpx/page) and pipes PNG buffers over `stdin`/`stdout` to `tesseract` (`shell: false`, allowlisted env, 30s total budget).
- **LaTeX Compilation Architecture:** Local development uses sandboxed `tectonic.exe --untrusted` (or `pdflatex -no-shell-escape`) in a temp dir after regex/package-allowlist validation; production routes via `LATEX_COMPILE_URL` to `latex-compiler/server.mjs` (Docker container with read-only rootfs, `cap_drop: ALL`, no egress, no published port).
- **Deployment Architecture:** Vercel (static React SPA) + Render (`skillsync-api` Node web service, `OCR_ENABLED=false`, `LATEX_ALLOW_LOCAL=false`) + MongoDB Atlas + Resend API + Google Gemini API + optional private `latex-compiler` container.

---

## 2. Mermaid Diagrams (Actual Implementation)

### 2.1 Overall System Architecture

```mermaid
flowchart TD
    User["User Browser (React 18 + Vite SPA)"]
    Axios["Axios Client (Bearer JWT + 401 Interceptor)"]
    RL["Express Rate Limiters (General/Auth/Upload/AI)"]
    AuthM["JWT Auth Middleware (protect)"]
    SigM["File Signature Middleware (Magic Bytes)"]

    subgraph Express["Backend Express API (Node.js ESM)"]
        Routes["12 API Route Modules + Health Endpoints"]
        DetEngines["Deterministic Engines (atsEngine, jdParser, jobMatchEngine, skillDictionary)"]
        DocWorker["Worker Threads (documentParseWorker, ocrRasterWorker)"]
        Tesseract["Tesseract CLI Child Process (stdin/stdout)"]
        LatexSvc["latexService (Validator + Local Sandbox / Remote Client)"]
        AISvc["aiService (Gemini JSON Prompts + Embeddings)"]
        RagSvc["knowledgeService (MongoDB Cosine + Lexical RAG)"]
        JobFetch["jobFetchService + ssrfGuard (DNS Pinning)"]
    end

    Mongo[("MongoDB (11 Collections)")]
    Gemini["Google Gemini API (2.5-flash & text-embedding-004)"]
    Resend["Resend HTTP Email API"]
    LatexDocker["Isolated latex-compiler Container (Tectonic 0.17.0)"]
    PublicWeb["Public Job Posting URLs"]

    User --> Axios --> RL --> AuthM --> SigM --> Routes
    Routes --> DetEngines
    Routes --> DocWorker
    DocWorker --> Tesseract
    Routes --> LatexSvc
    Routes --> AISvc
    Routes --> RagSvc
    Routes --> JobFetch

    Routes --> Mongo
    RagSvc --> Mongo
    AISvc --> Gemini
    RagSvc --> AISvc
    Routes --> Resend
    LatexSvc --> LatexDocker
    JobFetch --> PublicWeb
```

### 2.2 Data Flow Diagram — Level 0 (Context Diagram)

> *Mermaid Limitation Note:* Mermaid lacks formal Yourdon/Gane-Sarson DFD shapes (rounded process bubbles and open-ended data stores); `flowchart LR` with standard labelled shapes represents the exact Level-0 context boundaries.

```mermaid
flowchart LR
    Candidate(["Candidate / User"])
    GeminiExt["Google Gemini API"]
    ResendExt["Resend Email Service"]
    JobSites["Public Job Boards"]
    CompilerExt["Isolated LaTeX Compiler"]

    System(("0.0 SkillSync AI / Career Copilot Platform"))

    Candidate -- "Credentials, Profile, Resumes (PDF/DOCX/LaTeX), JDs, Interview Answers, Chat" --> System
    System -- "JWT, ATS/Match Reports, Skill Roadmaps, PDFs, Cover Letters, Coach Replies, Scores" --> Candidate
    System -- "Sanitized Prompts & Embedding Requests" --> GeminiExt
    GeminiExt -- "Structured JSON & Embedding Vectors" --> System
    System -- "Verification & Password Reset Payloads" --> ResendExt
    System -- "SSRF-Validated HTTP GET" --> JobSites
    JobSites -- "HTML / JSON-LD Job Postings" --> System
    System -- "Validated LaTeX Source + Bearer Token" --> CompilerExt
    CompilerExt -- "Compiled PDF Binary / TeX Error Logs" --> System
```

### 2.3 Data Flow Diagram — Level 1

> *Mermaid Limitation Note:* Represented as `flowchart TD` because Mermaid does not provide native Gane-Sarson DFD split-rectangle data store symbols; cylindrical `[(...)]` nodes denote MongoDB collections.

```mermaid
flowchart TD
    User(["User"])
    User --> P1(("1.0 Auth & Profile"))
    User --> P2(("2.0 Resume Ingestion & OCR"))
    User --> P3(("3.0 LaTeX Studio & Versioning"))
    User --> P4(("4.0 JD Parsing & SSRF Fetch"))
    User --> P5(("5.0 Deterministic ATS & Job Match"))
    User --> P6(("6.0 AI Copilot & Cover Letter"))
    User --> P7(("7.0 RAG Career Coach"))
    User --> P8(("8.0 Mock Interview & Voice Eval"))
    User --> P9(("9.0 Job Tracker & Analytics"))

    DS_User[("D1: Users")]
    DS_Resume[("D2: Resumes & ResumeVersions")]
    DS_JD[("D3: JobDescriptions")]
    DS_Analysis[("D4: Analyses & CoverLetters")]
    DS_Knowledge[("D5: KnowledgeChunks & CoachMessages")]
    DS_Interview[("D6: InterviewSessions")]
    DS_Jobs[("D7: JobApplications & Activities")]

    P1 <--> DS_User
    P2 --> DS_Resume
    P3 <--> DS_Resume
    P4 --> DS_JD
    DS_Resume --> P5
    DS_JD --> P5
    P5 --> DS_Analysis
    P5 --> DS_Jobs
    DS_Resume --> P6
    DS_JD --> P6
    P6 --> DS_Analysis
    P6 --> DS_Resume
    P7 <--> DS_Knowledge
    DS_Resume --> P7
    P8 <--> DS_Interview
    P8 --> DS_Jobs
    P9 <--> DS_Jobs
    DS_Analysis --> P9
    DS_Interview --> P9
```

### 2.4 Use Case Diagram

> *Mermaid Limitation Note:* Mermaid does not support formal UML Use Case stick-figure/oval syntax natively; `flowchart LR` models actors and system boundary use cases.

```mermaid
flowchart LR
    Candidate["Actor: Job Seeker / Candidate"]
    GeminiSys["External Actor: Google Gemini"]
    ResendSys["External Actor: Resend"]

    subgraph Boundary["System Boundary: SkillSync AI"]
        UC1(["Register / Login / Verify / Reset Password"])
        UC2(["Build & Edit Structured Resume"])
        UC3(["Upload PDF / DOCX / Scanned PDF (OCR)"])
        UC4(["Edit LaTeX, Manage Versions & Compile PDF"])
        UC5(["Parse / Upload / Fetch Job Description"])
        UC6(["Run Deterministic ATS & Job Match + Roadmap"])
        UC7(["Review & Apply AI Copilot Diff Proposals"])
        UC8(["Generate & Export Tailored Cover Letter"])
        UC9(["Chat with RAG Career Coach"])
        UC10(["Practice Text / Voice Mock Interview"])
        UC11(["Track Applications on Kanban & View Analytics"])
    end

    Candidate --> UC1
    Candidate --> UC2
    Candidate --> UC3
    Candidate --> UC4
    Candidate --> UC5
    Candidate --> UC6
    Candidate --> UC7
    Candidate --> UC8
    Candidate --> UC9
    Candidate --> UC10
    Candidate --> UC11

    UC1 --> ResendSys
    UC6 --> GeminiSys
    UC7 --> GeminiSys
    UC8 --> GeminiSys
    UC9 --> GeminiSys
    UC10 --> GeminiSys
```

### 2.5 Database Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o{ Resume : owns
    User ||--o{ ResumeVersion : owns
    User ||--o{ Analysis : owns
    User ||--o{ JobDescription : owns
    User ||--o{ JobApplication : tracks
    User ||--o{ InterviewSession : takes
    User ||--o{ CoachMessage : sends
    User ||--o{ CoverLetter : owns
    User ||--o{ KnowledgeChunk : uploads
    User ||--o{ Activity : logs

    Resume ||--o{ ResumeVersion : snapshots
    Resume ||--o{ Analysis : evaluated_in
    Resume ||--o{ CoverLetter : basis_for
    Resume ||--o{ InterviewSession : context_for
    Resume ||--o{ JobDescription : optionally_linked

    JobDescription ||--o{ Analysis : targets
    JobDescription ||--o{ CoverLetter : targets

    User {
        ObjectId _id PK
        string name
        string email UK
        string password
        boolean isVerified
        string verificationToken
        string resetPasswordToken
        date resetPasswordExpires
        object stats
        object personalization
        object profile
    }
    Resume {
        ObjectId _id PK
        ObjectId userId FK
        string title
        string fullName
        string email
        string phone
        string summary
        array skills
        array experience
        array education
        array projects
        string parsedText
        string parsedTextSource
        string latexSource
        string templateId
        string latexMode
        date lastCompiledAt
    }
    ResumeVersion {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId resumeId FK
        string label
        string reason
        mixed snapshot
        string latexSource
        string templateId
    }
    JobDescription {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId resumeId FK
        string title
        string company
        string sourceType
        string rawText
        mixed parsed
        string parserVersion
    }
    Analysis {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId resumeId FK
        ObjectId jobDescriptionId FK
        string analysisType
        mixed result
        string engineVersion
        string inputHash
    }
    CoverLetter {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId resumeId FK
        ObjectId jobDescriptionId FK
        string tone
        string content
        array highlights
        string model
    }
    JobApplication {
        ObjectId _id PK
        ObjectId userId FK
        string company
        string role
        string status
        date date
        string notes
    }
    InterviewSession {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId resumeId FK
        string interviewMode
        array questions
        array answers
        object evaluation
        array improvementLoop
    }
    CoachMessage {
        ObjectId _id PK
        ObjectId userId FK
        string role
        string content
        array actions
        array citations
        string retrieval
    }
    KnowledgeChunk {
        ObjectId _id PK
        ObjectId userId FK
        string documentId
        string title
        number chunkIndex
        string content
        array embedding
        boolean embedded
        string knowledgeVersion
    }
    Activity {
        ObjectId _id PK
        ObjectId userId FK
        string type
        mixed data
    }
```

### 2.6 Authentication Sequence Diagram

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React AuthPage / AuthContext
    participant API as Express AuthController
    participant SVC as authService
    participant DB as MongoDB (User)
    participant Mail as Resend API

    U->>FE: Submit Signup (name, email, password)
    FE->>API: POST /api/auth/signup
    API->>SVC: registerUser()
    SVC->>DB: findOne(normalizedEmail)
    alt Email exists
        SVC-->>API: 400 EMAIL_EXISTS
        API-->>FE: Error JSON
    else New user
        SVC->>SVC: bcrypt.hash(password, 10) + crypto random token
        SVC->>DB: User.create({ isVerified: false })
        API->>Mail: POST api.resend.com/emails (10s timeout)
        Mail-->>API: Accepted or 403/422 Sandbox error
        API->>SVC: buildAuthResponse(user) -> jwt.sign(userId, 7d)
        API-->>FE: 201 { user, token, emailDispatched }
        FE->>FE: Store token & user in localStorage
    end

    U->>FE: Submit Login (email, password)
    FE->>API: POST /api/auth/login
    API->>SVC: loginUser()
    SVC->>DB: User.findOne(email)
    SVC->>SVC: bcrypt.compare(password, user.password)
    alt Invalid
        API-->>FE: 401 INVALID_CREDENTIALS
    else REQUIRE_EMAIL_VERIFICATION=true & !isVerified
        API-->>FE: 403 EMAIL_UNVERIFIED
    else Valid
        API-->>FE: 200 { user, token }
    end
```

### 2.7 Resume Analysis Sequence Diagram

```mermaid
sequenceDiagram
    actor U as User
    participant FE as ResumeAnalyzerPage
    participant API as Express (/api/analysis/resume/:id)
    participant ATS as atsEngine (v2.0.0)
    participant AI as aiService (Gemini 2.5 Flash)
    participant DB as MongoDB (Resume/Analysis/Activity/User)

    U->>FE: Select Resume (+ optional JD) & Trigger Scan
    FE->>API: POST /api/analysis/resume/:resumeId
    API->>DB: Find owned Resume (+ optional JobDescription)
    API->>ATS: computeAtsScore({ resume, parsedJob, weights })
    ATS-->>API: Deterministic score, breakdown, warnings, inputHash
    opt useAI !== false
        API->>AI: generateAtsNarrative({ resume, deterministic })
        alt Gemini succeeds
            AI-->>API: recruiter_feedback, ai_strengths, ai_improvements, rewrites
        else Gemini fails/timeout/429
            AI-->>API: AiProviderError -> ai: { available: false, code, message }
        end
    end
    API->>DB: Analysis.create + Activity.create + recomputeUserStats()
    API-->>FE: 200 { success: true, result }
```

### 2.8 ATS Analysis Workflow

```mermaid
flowchart TD
    Start["Input: Canonical Resume + Optional JD + ATS_WEIGHTS_JSON"] --> Flatten["Flatten resume fields + parsedText"]
    Flatten --> Skills["collectResumeSkills() via skillDictionary"]
    Skills --> CheckJD{"JD Provided?"}
    CheckJD -- Yes --> ModeTargeted["mode = job-targeted; parse JD via jdParser"]
    ModeTargeted --> ScoreJD["Compute required_skills, keyword_coverage, preferred_skills, role_alignment, education_alignment, requirementMatrix"]
    CheckJD -- No --> ModeResume["mode = resume-only; job-dependent dims = null"]
    ScoreJD --> CoreDims["Compute experience_alignment, section_completeness, formatting (warnings), achievement_evidence"]
    ModeResume --> CoreDims
    CoreDims --> Renorm["Filter applicable (non-null) dimensions & renormalise weights to sum=1"]
    Renorm --> Weighted["Compute weighted score (0-100) + SHA-256 inputHash"]
    Weighted --> Narrative{"useAI !== false?"}
    Narrative -- Yes --> Gemini["Call Gemini for narrative commentary (never alters score)"]
    Narrative -- No --> Persist
    Gemini --> Persist["Persist Analysis + Activity + Update User.stats"]
```

### 2.9 Job Matching Workflow

```mermaid
flowchart TD
    Input["Input Source"] --> Paste["Paste Text -> POST /api/job/parse"]
    Input --> Upload["Upload PDF/DOCX/TXT -> POST /api/job/upload"]
    Input --> Url["Public URL -> POST /api/job/fetch (ssrfGuard + DNS pinning)"]
    Paste --> Review["jdParser.parseJobDescription() -> Display Extracted JD for Review"]
    Upload --> Review
    Url --> Review
    Review --> MatchAPI["POST /api/analysis/job-match + /api/analysis/skill-gap"]
    MatchAPI --> Engine["computeJobMatch(): 55% required + 20% keywords + 10% preferred + 10% exp + 5% role"]
    Engine --> Outputs["Critical Gaps (by JD frequency), Evidence Snippets, Requirement Matrix, Curated Roadmap"]
    Outputs --> Narrative["generateJobMatchNarrative() via Gemini (explicit error on failure)"]
    Narrative --> Save["Save Analysis (job-match & skill-gap) + Activity"]
```

### 2.10 AI Mock Interview Workflow

```mermaid
flowchart TD
    Setup["Setup: Select Resume, Company, Role, Mode"] --> Gen["POST /api/interviews/generate"]
    Gen --> GeminiQ["Gemini generates 5 progressive questions (Easy->Medium->Hard)"]
    GeminiQ --> SaveSess["Save InterviewSession in MongoDB"]
    SaveSess --> Answer["User types answers OR uses Web Speech API (Use Mic)"]
    Answer -- Voice Mic --> VoiceAPI["POST /api/interviews/voice-evaluate"]
    VoiceAPI --> VoiceCalc["Gemini transcript score + WPM + filler word count + confidence score"]
    Answer -- Submit All --> EvalAPI["POST /api/interviews/:id/evaluate"]
    EvalAPI --> GeminiEval["Gemini scores overall (0-10) & per-question + strengths/improvements"]
    GeminiEval --> Loop{"User submits improved answers?"}
    Loop -- Yes --> ImproveAPI["POST /api/interviews/:id/improve"]
    ImproveAPI --> Delta["Gemini compares old vs new -> updates score & improvementLoop[]"]
    Loop -- No --> End["Persist session & Activity"]
```

### 2.11 Document Processing & OCR Workflow

```mermaid
flowchart TD
    Upload["Multipart Upload (PDF <=8MB, DOCX <=8MB, JD <=5MB)"] --> Magic["fileSignatureMiddleware: Inspect Magic Bytes (%PDF / PK / Text)"]
    Magic --> Precheck{"Encrypted PDF or ZIP Bomb?"}
    Precheck -- Yes --> Reject["Reject 422 DOCUMENT_ENCRYPTED / DOCUMENT_TOO_COMPLEX"]
    Precheck -- No --> Slot["Acquire FIFO Parse Limiter Slot (concurrency=1)"]
    Slot --> Worker["Worker Thread (192MB heap, 10s timeout): pdf-parse or mammoth"]
    Worker --> CheckText{"PDF & meaningful chars < 8?"}
    CheckText -- No --> Norm["normalizeExtractedText() (cap 200k chars) -> parsedTextSource='text'"]
    CheckText -- Yes --> OcrGate{"OCR_ENABLED & Tesseract installed?"}
    OcrGate -- No --> Err503["503 OCR_DISABLED / OCR_UNAVAILABLE"]
    OcrGate -- Yes --> Raster["ocrRasterWorker (pdfjs-dist + @napi-rs/canvas, <=5 pages, <=6Mpx)"]
    Raster --> Tess["spawn('tesseract', ['stdin','stdout'], shell:false, 30s budget)"]
    Tess --> MinChars{">= 12 meaningful chars?"}
    MinChars -- No --> Err422["422 DOCUMENT_NO_TEXT"]
    MinChars -- Yes --> NormOcr["parsedTextSource='ocr' -> Save Resume"]
```

### 2.12 Deployment Architecture (Configured)

```mermaid
flowchart TD
    Browser["End User Browser"]
    Vercel["Vercel Edge / CDN (React SPA dist/)"]
    Render["Render Web Service (skillsync-api, Node 22.20, OCR_ENABLED=false, LATEX_ALLOW_LOCAL=false)"]
    Atlas[("MongoDB Atlas (MONGODB_URI)")]
    Gemini["Google Gemini API"]
    Resend["Resend Email API"]
    PrivateNet["Private Network / Internal Docker"]
    Compiler["latex-compiler Container (Tectonic 0.17.0, read-only rootfs, no egress)"]

    Browser -- HTTPS --> Vercel
    Browser -- "HTTPS REST + CORS Allowlist" --> Render
    Render -- TLS --> Atlas
    Render -- HTTPS --> Gemini
    Render -- HTTPS --> Resend
    Render -. "Optional LATEX_COMPILE_URL + Bearer Token" .-> PrivateNet --> Compiler
```

---

## 3. Proposed Architecture (To Fulfill "CareerIntelix AI" Academic Title)

The following components **do not currently exist in code** and represent the proposed extensions required to justify the full academic title:

```mermaid
flowchart LR
    subgraph Existing["Existing Implemented Core"]
        ResumeCore["Resume + LaTeX + OCR"]
        ATSMatch["Deterministic ATS & Job Match"]
        CoachInt["RAG Coach + Mock Interview"]
    end

    subgraph Proposed["Proposed CareerIntelix AI Modules (Not Yet Implemented)"]
        GH["GitHub Profile & Repo Analyzer (GitHub REST API)"]
        LI["LinkedIn Profile Importer (LinkedIn PDF / Export Parser)"]
        ProfAgg["Unified Multiplatform Profile Synthesizer"]
        Readiness["Backend Career Readiness Engine (Weighted Multi-Source Index)"]
        SkillDev["Persistent Personalized Learning Plan & Progress Tracker"]
    end

    GH --> ProfAgg
    LI --> ProfAgg
    ResumeCore --> ProfAgg
    ProfAgg --> Readiness
    ATSMatch --> Readiness
    CoachInt --> Readiness
    Readiness --> SkillDev
```
