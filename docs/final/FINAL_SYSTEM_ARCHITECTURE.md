# CareerIntelix AI — Final System Architecture

**Updated:** 2026-12-04  

---

## 1. High-Level Layered Architecture

```mermaid
flowchart LR
  User["Browser Client\nReact 18 + Vite 5 + Tailwind"] -->|HTTPS + JWT| API["Express 4.21 API\nHelmet + CORS + Rate Limiters"]
  API -->|Mongoose ODM| DB["MongoDB\n(16 Collections)"]
  API -->|JSON Schema Prompts| Gemini["Google Gemini API\n(gemini-2.5-flash & text-embedding-004)"]
  API -->|Public REST| GitHub["GitHub REST API"]
  API -->|SSRF-Pinned Fetch| WebJD["Job Posting URLs\n(ssrfGuard.js)"]
  API -->|Bearer POST /compile| TeX["Isolated LaTeX Compiler\n(Tectonic 0.17.0 Container)"]
  API -->|SMTP/API| Resend["Resend Transactional Email"]
  API -->|Local Binary Optional| OCR["Tesseract OCR + PDF.js Canvas"]
```

---

## 2. Backend Layers (`backend/src/`)

- **Configuration & Boot (`config/`):** `env.js` fails fast on missing `MONGODB_URI`, `JWT_SECRET`, or `GEMINI_API_KEY`; `db.js` handles resilient MongoDB SRV/standard connection lifecycle.
- **Security & Middleware (`middlewares/`, `utils/`):**
  - `authMiddleware.js` (`protect`): verifies JWT Bearer token and binds `req.user.id`.
  - `app.js`: Helmet security headers, strict allowlist CORS (zero wildcards), `generalLimiter` (200/min), `authLimiter` (60/15m), `uploadLimiter` (15/15m), `aiLimiter` (60/15m).
  - `pdfSecurityMiddleware.js`: verifies file magic bytes before parser entry.
  - `ssrfGuard.js`: resolves DNS and pins socket connections against non-private IPs to stop SSRF and DNS rebinding.
  - `urlValidator.js`: HTML escaping, SHA-256 token hashing, `http/https` external scheme checks.
- **Deterministic Intelligence Core (`services/`, `utils/`):**
  - `skillDictionary.js` -> `jdParser.js` -> `atsEngine.js` & `jobMatchEngine.js`
  - `githubService.js` + `linkedinService.js` -> `intelligenceService.js` (`UnifiedProfileSnapshot`) -> `readinessService.js` (`CareerReadinessAssessment`) -> `roadmapService.js` (`LearningRoadmap`)
- **Generative AI & RAG Layer (`services/aiService.js`, `knowledgeService.js`):**
  - `callJsonModel`: temperature `0.2`, automatic JSON parse recovery & fallback model retry on 404/unsupported model errors, structured `validateJsonSchema` checks throwing explicit `AI_INVALID_RESPONSE` (`502`).
  - `untrusted()` & `sanitizeTagPayload()`: neutralizes delimiter breakouts and masks raw email strings in AI prompts.
  - `knowledgeService.js`: chunks documents into 900-char segments (150-char overlap), stores per-user (`userId`) or curated (`userId: null`) vectors, and switches seamlessly to lexical term coverage when embeddings fail.

---

## 3. Frontend Architecture (`frontend/src/`)

- **Router & Lazy Code Splitting (`App.jsx`):** Public auth/landing pages load eagerly; 20 authenticated workspace pages load via `React.lazy()` wrapped in `ProtectedRoute` + `AppLayout` (`Navbar`, `FloatingCoach`, `MobileBottomNav`).
- **API Client (`api/client.js`):** Axios client with JWT bearer header injection and `/api` Vite dev proxy (`vite.config.js`).
- **Safe Rendering:** Markdown (`CareerCoachPage.jsx`) and LaTeX syntax highlighting (`latexHighlight.js`) compile purely to JSX nodes without `dangerouslySetInnerHTML`.
