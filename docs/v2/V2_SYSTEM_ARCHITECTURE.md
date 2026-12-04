# CareerIntelix AI — V2 System Architecture

## 1. Platform Overview
CareerIntelix AI is a continuous AI Career Operating System built on MERN (MongoDB, Express 4.21, React 18 + Vite, Node.js ESM), integrating deterministic analytics engines with `@google/genai@^3.7.0`, Tectonic LaTeX PDF compilation, static-shell PWA caching, and a Chrome Manifest V3 extension (`extension/`).

```mermaid
flowchart LR
  FE["React 18 + Vite PWA Shell\n(Design System, Sidebar, Ctrl+K Palette)"] --> API["Express 4 REST & SSE API\n(Helmet, Rate Limiters, Protect + Admin RBAC)"]
  EXT["Chrome MV3 Extension\n(activeTab + scripting + ciext_ Token)"] --> API
  API --> DET["Deterministic Engines\n(ATS, JD Parser, Readiness, Career Twin, Quota)"]
  API --> AI["@google/genai Layer\n(gemini-2.5-flash + gemini-embedding-001)"]
  API --> TEX["Tectonic Sandbox\n(Isolated TeX Compiler)"]
  API --> DB["MongoDB Collections\n(24 User + Ops Models)"]
```

## 2. Core Design Boundaries
- **Deterministic Computation First:** `atsEngine.js`, `jobMatchEngine.js`, `readinessService.js`, and `intelligenceService.js` generate reproducible scores (`inputHash`) completely independent of external LLM availability.
- **Explicit Failure Over Fabrication:** `aiService.js` classifies Gemini key/quota errors (`AI_AUTH_FAILED`, `AI_RATE_LIMITED`) explicitly; coding sandbox returns `501 CODE_EXECUTION_SANDBOX_UNCONFIGURED` when unconfigured; OAuth endpoints return `501 OAUTH_NOT_CONFIGURED` cleanly without client credentials.
- **User Isolation & Scoped Tokens:** Standard JWT (`userId`), revocable SHA-256 hashed Chrome extension tokens (`ciext_`), and DB-verified RBAC `requireAdmin` guard every protected boundary.
