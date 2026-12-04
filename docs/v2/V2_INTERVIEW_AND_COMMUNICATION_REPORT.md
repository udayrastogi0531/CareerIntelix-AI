# CareerIntelix AI — V2 Voice Interview & Communication Coach Report

## 1. Real-Time Adaptive Interview Studio (`/interview` & `/interview/:sessionId/results`)
- Supports **9 structured modes** (`Behavioral`, `Technical Coding`, `System Design`, `HR Screen`, `Startup Engineering`, `FAANG Loop`, `Internship Readiness`, `Leadership & Ownership`, `Adaptive Hybrid`) across configurable difficulty (`easy`, `medium`, `hard`, `adaptive`), target duration, and language.
- **Explicit State Machine:** `INITIALIZING -> READY -> AI_SPEAKING -> LISTENING -> TRANSCRIBING -> EVALUATING -> GENERATING_FOLLOWUP -> COMPLETED` (`InterviewSession.state`), persisted turn-by-turn via `POST /api/interviews/:sessionId/turn` and `POST /api/interviews/:sessionId/state`.
- **Voice Adapter Architecture (`voiceAdapterService.js`, `voiceSpeech.js`):** Queries `GET /api/interviews/capabilities`; uses browser `WebSpeechAdapter` (SpeechRecognition / SpeechSynthesis) with full typed-answer fallback cleanly, plus gated `POST /api/interviews/live-token` (`v1alpha` ephemeral auth tokens only when `GEMINI_LIVE_ENABLED=true`).
- **Analytics Breakdown (`InterviewAnalyticsPage.jsx`):** Tracks measured speaking pace (`WPM`), filler-word telemetry, rubric scores, strengths, improvements, and preparation disclaimer.

## 2. AI Communication Coach (`/communication`)
- Added `CommunicationSession` model, `/api/communication/practice` & `/history` endpoints, and `CommunicationCoachPage.jsx`.
- Supports English, Hindi, and Hinglish practice scenarios (`Self-Intro`, `HR Answer`, `Project Walkthrough`, `Salary Negotiation`, `Behavioral Story`) with measured word-count, WPM, filler count, grammar clarity, and rewrite suggestions.
