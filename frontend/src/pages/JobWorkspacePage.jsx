import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  FileText,
  GitBranch,
  MailCheck,
  Map,
  Mic
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";

export default function JobWorkspacePage() {
  const { jobId } = useParams();
  const [workspace, setWorkspace] = useState(null);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [forking, setForking] = useState(false);
  const [error, setError] = useState("");

  const loadWorkspace = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/jobs/${jobId}/workspace`);
      setWorkspace(data.workspace);
      if (data.workspace?.resumes?.[0]?._id) {
        setSelectedResumeId(data.workspace.resumes[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load Job Pipeline Cockpit");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (jobId) loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const handleForkLinkedResume = async () => {
    setForking(true);
    try {
      await api.post(`/jobs/${jobId}/link-fork`, { resumeId: selectedResumeId || undefined });
      toast.success("Tailored resume copy created & linked to this job");
      await loadWorkspace();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to fork tailored resume");
    } finally {
      setForking(false);
    }
  };

  const updateStage = async (nextStatus) => {
    try {
      await api.patch(`/jobs/${jobId}`, { status: nextStatus });
      toast.success(`Moved stage to ${nextStatus}`);
      await loadWorkspace();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update stage");
    }
  };

  const app = workspace?.application;
  const ats = workspace?.atsBaseline;

  return (
    <section className="mx-auto max-w-6xl space-y-6 py-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <Link to="/job-tracker" className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Application Pipeline
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Briefcase className="h-7 w-7 text-cyan-300" />
            {app ? `${app.role} @ ${app.company}` : "Job-to-Offer Pipeline Cockpit"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Unified command view connecting target JD, deterministic ATS fit, forked resume copy, cover letter, interviews, and roadmap gaps.
          </p>
        </div>

        {app && (
          <select
            value={app.status}
            onChange={(e) => updateStage(e.target.value)}
            aria-label="Pipeline Stage"
            className="rounded-xl border border-cyan-400/40 bg-slate-950 px-3 py-2 text-xs font-bold uppercase text-cyan-200"
          >
            {["saved", "applied", "interviewing", "offered", "rejected"].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        )}
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <p className="text-sm text-slate-400">Loading connected pipeline modules...</p>
      ) : app && (
        <div className="grid gap-5 md:grid-cols-2">
          {/* 1. Deterministic ATS Fit */}
          <article className="premium-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200">Deterministic ATS Fit</h2>
              <span className="text-2xl font-black text-emerald-300">
                {ats ? `${ats.score}%` : "No JD Text"}
              </span>
            </div>
            {ats ? (
              <div className="space-y-2 text-xs">
                <p className="text-emerald-200">Matched Skills: {ats.matchedSkills.join(", ") || "None matched"}</p>
                <p className="text-amber-200">Missing Gaps: {ats.missingSkills.join(", ") || "None missing"}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Attach parsed job description text in Job Match or edit application notes to inspect live ATS fit.
              </p>
            )}
          </article>

          {/* 2. Tailored Resume Fork */}
          <article className="premium-card p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200 flex items-center gap-1.5">
              <FileText className="h-4 w-4" /> Tailored Resume Version
            </h2>
            {workspace.forkedResume ? (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-100 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> {workspace.forkedResume.title}
                </span>
                <Link to={`/builder?resumeId=${workspace.forkedResume._id}`} className="text-cyan-300 font-bold hover:underline">
                  Open in Studio →
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  {(workspace.resumes || []).map((r) => (
                    <option key={r._id} value={r._id}>{r.title}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={forking || !workspace.resumes?.length}
                  onClick={handleForkLinkedResume}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  {forking ? "Forking..." : "Create Job-Tailored Resume Fork"}
                </button>
              </div>
            )}
          </article>

          {/* 3. Cover Letter & Interview Practice */}
          <article className="premium-card p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200">Application Outreach & Interview Prep</h2>
            <div className="flex flex-wrap gap-2">
              <Link to="/cover-letter" className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">
                <MailCheck className="h-3.5 w-3.5 text-cyan-300" /> Draft Cover Letter ({workspace.relatedCoverLetters?.length || 0})
              </Link>
              <Link to="/interview" className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">
                <Mic className="h-3.5 w-3.5 text-indigo-300" /> Mock Interviews ({workspace.relatedInterviews?.length || 0})
              </Link>
            </div>
          </article>

          {/* 4. Roadmap & Deadlines */}
          <article className="premium-card p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200 flex items-center gap-1.5">
              <Map className="h-4 w-4" /> Skill Roadmap & Deadlines
            </h2>
            <p className="text-xs text-slate-300">
              {workspace.activeRoadmap
                ? `Active Roadmap (${workspace.activeRoadmap.targetRole}): ${workspace.activeRoadmap.completionPercent}% done (${workspace.activeRoadmap.pendingCount} pending)`
                : "No active roadmap yet."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/roadmap" className="text-xs font-bold text-cyan-300 hover:underline">Open Roadmap →</Link>
              <Link to="/calendar" className="text-xs font-bold text-indigo-300 hover:underline">Open Career Calendar →</Link>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
