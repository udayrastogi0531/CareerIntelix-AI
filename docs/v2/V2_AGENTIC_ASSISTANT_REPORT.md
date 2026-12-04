# CareerIntelix AI — V2 Controlled Agentic Assistant Report

## 1. Bounded Multi-Step Execution (`/assistant`, `/api/assistant/*`)
- Orchestrates structured career workflows in `AgentWorkflowRun` with explicit tool modes (`read` vs `write`), step checkpoints, and an immutable `auditLog`.
- **Allow-Listed Tools:**
  - Read Tools: `read_resumes`, `inspect_readiness`, `run_deterministic_ats` (powered by `atsEngine.js`).
  - Mutating Write Tools: `propose_resume_tailor` (creates a separate forked resume copy via `forkResumeForJob`, never overwriting base resumes), `create_roadmap_draft` (creates inactive draft roadmap `isActive: false`), `create_job_draft` (saves `status: "saved"` application entry).

## 2. Human Approval Gate Enforcement
- `POST /api/assistant/plan` executes read-only steps immediately and strictly **halts** before the first `write` step, setting `status: "awaiting_approval"` and populating `pendingApproval` with an inspectable `previewPayload`.
- No database write occurs until the authenticated owning user calls `POST /api/assistant/runs/:runId/approve` (`{ approve: true }`). Declining (`{ approve: false }`) marks the run `"cancelled"` cleanly with zero workspace mutations.
- Verified end-to-end by `backend/test/coachAgent.test.js` and `frontend/src/test/coachAgent.test.jsx`.
