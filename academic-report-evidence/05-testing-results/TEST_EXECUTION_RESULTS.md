# CareerIntelix AI — Test Execution Results & Summary

**Execution Date:** 2026-12-04 (Executed Post-Final-Edit on Node `v24.15.0` & Windows 11)

---

## 1. Aggregate Test Execution Summary

| Verification Suite | Command | Passed | Failed | Skipped | Duration | Scope & Mock Boundaries |
| --- | --- | --- | --- | --- | --- | --- |
| **Backend Automated Suite** | `cd backend; npm test` | **148** | **0** | **0** | `85.26s` | 19 suites via `node --test --test-concurrency=2`; uses `MongoMemoryServer`, `supertest`, invalid AI keys & mocked HTTP; host Tesseract present (`C:\Program Files\Tesseract-OCR\tesseract.exe`) |
| **Frontend Vitest + RTL** | `cd frontend; npm test` | **9** | **0** | **0** | `22.16s` | `smoke.test.jsx` (`jsdom` + `@testing-library/react` with mocked API module) |
| **Backend ESLint** | `cd backend; npm run lint` | **0 errors** | **0** | — | `<5s` | 4 non-blocking unused-var warnings |
| **Frontend ESLint** | `cd frontend; npm run lint` | **0 errors** | **0** | — | `<5s` | 40 non-blocking unused-import / hooks-deps warnings |
| **Frontend Vite Production Build** | `cd frontend; npm run build` | **Exit 0** | **0** | — | `37.84s` | `3337` modules bundled cleanly (`dist/`) |
| **Academic Benchmark** | `cd backend; npm run evaluate:academic` | **100%** | **0** | — | `<8s` | JD Extraction P=`0.88`, R=`1.0`, F1=`0.9362`; ATS Reproducibility `3/3 (100%)`; Readiness sparse guard=`true`; Curated RAG Lexical Top-3=`6/6 (100%)` |

**Total Automated Tests Executed:** `148 (backend) + 9 (frontend) = 157 tests` (**157 Passed, 0 Failed, 0 Skipped**).

---

## 2. Benchmark & Suite Evidence Charts
See rendered high-resolution visualizations in `05-testing-results/`:
- `chart_01_test_suite_summary.png` — Executed Test & Quality Gate Pass Matrix (`157 / 157` pass).
- `chart_02_academic_benchmark_metrics.png` — Observed Precision, Recall, F1, ATS Reproducibility, and Curated RAG Lexical Top-3 Metrics.
- `chart_03_ats_discrimination_scores.png` — Strong vs. Weak Candidate ATS Score Separation Margin (`+60`, `+71`, `+70`).
- `chart_04_deterministic_latency_ms.png` — Measured Mean & p95 Operation Latency (`jdParse`, `atsScore`, `readiness`, `ragLexical`).
- `terminal_backend_tests_summary.png` & `terminal_frontend_eval_summary.png` — Captured real execution log summaries.
