import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  CheckCircle2,
  Clock,
  FileWarning,
  Play,
  ShieldAlert,
  ShieldCheck,
  XCircle
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";

const WORKFLOW_MODES = [
  {
    id: "tailor_resume_for_job",
    label: "Tailor Resume Copy (Human Approval Required)",
    description: "Inspects your resume + JD via deterministic ATS, then pauses before creating a new forked resume copy."
  },
  {
    id: "create_gap_roadmap",
    label: "Draft Gap Learning Roadmap (Human Approval Required)",
    description: "Reads readiness gaps & missing JD skills, then pauses before creating an inactive draft roadmap."
  },
  {
    id: "prepare_application_pack",
    label: "Save Application Draft (Human Approval Required)",
    description: "Checks baseline ATS fit, then pauses before saving a 'saved' draft entry to Job Pipeline."
  },
  {
    id: "audit_workspace",
    label: "Read-Only Workspace Audit (No Mutations)",
    description: "Runs read-only tools across resumes, readiness scores, and ATS baseline with zero writes."
  }
];

const STATUS_BADGE = {
  completed: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  awaiting_approval: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  cancelled: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  failed: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  planned: "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
};

export default function AssistantPage() {
  const [runs, setRuns] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [actionType, setActionType] = useState("tailor_resume_for_job");
  const [goal, setGoal] = useState("Tailor a separate resume copy against my target JD");
  const [targetRole, setTargetRole] = useState("");
  const [company, setCompany] = useState("");
  const [activeRun, setActiveRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        const [runsRes, resumesRes, jobsRes] = await Promise.all([
          api.get("/assistant/runs"),
          api.get("/resumes").catch(() => ({ data: { resumes: [] } })),
          api.get("/job/descriptions").catch(() => ({ data: { jobs: [], descriptions: [] } }))
        ]);
        if (!active) return;
        const list = runsRes.data?.runs || [];
        setRuns(list);
        setActiveRun(list[0] || null);
        const rList = resumesRes.data?.resumes || [];
        const jList = jobsRes.data?.descriptions || jobsRes.data?.jobs || [];
        setResumes(rList);
        setJobs(jList);
        if (rList[0]?._id) setSelectedResumeId(rList[0]._id);
        if (jList[0]?._id) setSelectedJobId(jList[0]._id);
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Failed to load assistant runs");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const syncRun = (updated) => {
    setActiveRun(updated);
    setRuns((prev) => [updated, ...prev.filter((item) => item._id !== updated._id)]);
  };

  const handlePlanWorkflow = async (e) => {
    e.preventDefault();
    if (!goal.trim()) {
      toast.error("Describe a workflow goal first");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/assistant/plan", {
        goal: goal.trim(),
        actionType,
        resumeId: selectedResumeId || undefined,
        jobDescriptionId: selectedJobId || undefined,
        targetRole: targetRole.trim() || undefined,
        company: company.trim() || undefined
      });
      syncRun(data.run);
      if (data.run.status === "awaiting_approval") {
        toast.info("Read steps completed — paused at human approval gate");
      } else if (data.run.status === "completed") {
        toast.success("Read-only audit workflow completed");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to plan workflow");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (approve) => {
    if (!activeRun?._id) return;
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post(`/assistant/runs/${activeRun._id}/approve`, {
        approve,
        note: approve ? "Approved by user" : "Declined at approval gate"
      });
      syncRun(data.run);
      toast[approve ? "success" : "info"](
        approve ? "Write action executed cleanly" : "Workflow cancelled with zero mutations"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update approval gate");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 py-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-300">
            <Bot className="h-3.5 w-3.5" /> Controlled Career Agent
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Controlled Agentic Assistant</h1>
          <p className="mt-1 text-sm text-slate-400">
            Multi-step tool execution with strict read/write separation, human approval checkpoints, and full audit trail.
          </p>
        </div>
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Write actions always pause for explicit approval
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        {/* Workflow Planner */}
        <div className="space-y-5">
          <form onSubmit={handlePlanWorkflow} className="premium-card p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Launch Controlled Workflow</h2>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Workflow Mode</label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                aria-label="Workflow Mode"
                className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/50"
              >
                {WORKFLOW_MODES.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-400">
                {WORKFLOW_MODES.find((m) => m.id === actionType)?.description}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Goal Instruction</label>
              <textarea
                rows={2}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/50"
                placeholder="Describe what you want the assistant to inspect and prepare..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Source Resume</label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 text-xs text-white"
                >
                  <option value="">Latest Resume</option>
                  {resumes.map((r) => (
                    <option key={r._id} value={r._id}>{r.title || "Untitled Resume"}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Target Job Description</label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 text-xs text-white"
                >
                  <option value="">Latest Parsed JD (Optional)</option>
                  {jobs.map((j) => (
                    <option key={j._id} value={j._id}>{j.title} {j.company ? `@ ${j.company}` : ""}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Override Target Role (optional)"
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Override Company (optional)"
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2.5 text-sm font-bold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              <Play className="h-4 w-4" /> {submitting ? "Planning..." : "Run Controlled Plan"}
            </button>
          </form>

          {/* Past Workflow Runs */}
          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Recent Workflow Runs ({runs.length})</h2>
            {loading ? (
              <p className="text-xs text-slate-400">Loading workflow history...</p>
            ) : runs.length === 0 ? (
              <p className="text-xs text-slate-400">No assistant runs yet. Launch a workflow above to inspect checkpoints.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {runs.map((run) => (
                  <button
                    key={run._id}
                    type="button"
                    onClick={() => setActiveRun(run)}
                    className={`w-full text-left rounded-xl border p-3 transition ${
                      activeRun?._id === run._id
                        ? "border-cyan-400/40 bg-cyan-500/10"
                        : "border-white/5 bg-white/5 hover:border-white/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{run.goal}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${STATUS_BADGE[run.status] || STATUS_BADGE.planned}`}>
                        {run.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {run.steps?.length || 0} steps · {new Date(run.createdAt).toLocaleString()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Active Run Inspector & Approval Gate */}
        <div className="space-y-5">
          {!activeRun ? (
            <div className="premium-card p-8 text-center text-slate-400 text-sm">
              Select or launch a controlled workflow run to inspect steps, tool checkpoints, and approval gates.
            </div>
          ) : (
            <div className="premium-card p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400 font-bold">{activeRun.actionType}</p>
                  <h2 className="text-lg font-bold text-white">{activeRun.goal}</h2>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${STATUS_BADGE[activeRun.status] || STATUS_BADGE.planned}`}>
                  {activeRun.status.replace("_", " ")}
                </span>
              </div>

              {/* Human Approval Gate */}
              {activeRun.status === "awaiting_approval" && activeRun.pendingApproval && (
                <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-amber-200">
                    <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider">Human Approval Gate</p>
                      <p className="mt-1 text-sm text-slate-100">{activeRun.pendingApproval.description}</p>
                    </div>
                  </div>
                  <pre className="overflow-x-auto rounded-xl bg-slate-950/80 p-3 text-xs text-cyan-200 border border-white/10">
                    {JSON.stringify(activeRun.pendingApproval.previewPayload, null, 2)}
                  </pre>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDecision(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve & Execute Write Tool
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDecision(false)}
                      className="inline-flex items-center gap-2 rounded-xl bg-rose-500/20 border border-rose-400/40 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" /> Reject & Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Step Execution Timeline */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Tool Steps & Checkpoints</h3>
                {(activeRun.steps || []).map((step) => (
                  <div key={step.stepIndex} className="rounded-xl border border-white/10 bg-slate-950/50 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {step.stepIndex + 1}. {step.title}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                        {step.mode} · {step.status}
                      </span>
                    </div>
                    {step.outputSummary && (
                      <div className="text-xs text-slate-300 space-y-1">
                        <pre className="overflow-x-auto rounded-lg bg-slate-900/90 p-2 text-[11px] text-slate-300">
                          {JSON.stringify(step.outputSummary, null, 2)}
                        </pre>
                        {step.outputSummary?.link && (
                          <Link
                            to={step.outputSummary.link}
                            className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:underline"
                          >
                            Open created artifact →
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Immutable Audit Log */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Audit Log
                </h3>
                <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs text-slate-400">
                  {(activeRun.auditLog || []).map((entry, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3 rounded-lg bg-white/5 px-2.5 py-1.5">
                      <span>
                        <strong className="text-slate-200">{entry.actor}</strong> · {entry.action} — {entry.detail}
                      </span>
                      <span className="shrink-0 text-[10px]">
                        {entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString() : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {activeRun.errorMessage && (
                <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
                  <FileWarning className="h-4 w-4 shrink-0" />
                  {activeRun.errorMessage}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
