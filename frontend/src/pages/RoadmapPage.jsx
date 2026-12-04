import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, ExternalLink, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import SectionHeader from "../components/SectionHeader";

export default function RoadmapPage() {
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState(8);
  const [notesById, setNotesById] = useState({});
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizOutcome, setQuizOutcome] = useState(null);
  const [quizBusy, setQuizBusy] = useState(false);

  const loadRoadmaps = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/roadmaps");
      setActiveRoadmap(data.active || null);
      setHistory(data.history || []);
      if (data.active?.targetRole) {
        setTargetRole((prev) => prev || data.active.targetRole);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load learning roadmaps");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoadmaps();
  }, [loadRoadmaps]);

  const generateRoadmap = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setGenerating(true);
    setError("");
    try {
      const { data } = await api.post("/roadmaps/generate", {
        targetRole: targetRole.trim() || undefined,
        availableHoursPerWeek: hoursPerWeek,
        useAI: true
      });
      setActiveRoadmap(data.roadmap);
      setHistory((prev) => [data.roadmap, ...prev].slice(0, 10));
      toast.success("Personalized learning roadmap generated (existing progress preserved)");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to generate learning roadmap";
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const updateMilestone = async (milestoneId, patch) => {
    if (!activeRoadmap) return;
    try {
      const { data } = await api.patch(`/roadmaps/${activeRoadmap._id}/milestones/${milestoneId}`, patch);
      setActiveRoadmap(data.roadmap);
      toast.success("Milestone progress saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update milestone");
    }
  };

  const openQuiz = async (milestoneId) => {
    if (!activeRoadmap) return;
    setQuizBusy(true);
    setQuizOutcome(null);
    setQuizAnswers({});
    try {
      const { data } = await api.get(`/roadmaps/${activeRoadmap._id}/milestones/${milestoneId}/quiz`);
      setActiveQuiz(data.quiz);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to load milestone quiz");
    } finally {
      setQuizBusy(false);
    }
  };

  const submitQuiz = async () => {
    if (!activeRoadmap || !activeQuiz) return;
    setQuizBusy(true);
    try {
      const { data } = await api.post(
        `/roadmaps/${activeRoadmap._id}/milestones/${activeQuiz.milestoneId}/quiz`,
        { answers: quizAnswers }
      );
      if (data.roadmap) setActiveRoadmap(data.roadmap);
      setQuizOutcome(data.quizOutcome);
      toast.success(`Concept check scored ${data.quizOutcome?.scorePercent ?? 0}%`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to grade quiz");
    } finally {
      setQuizBusy(false);
    }
  };

  const milestones = activeRoadmap?.milestones || [];

  return (
    <section className="min-h-[calc(100vh-130px)] text-white max-w-6xl mx-auto py-4 space-y-6">
      <SectionHeader
        eyebrow="Personalized Skill Development"
        title="Adaptive Learning Roadmap"
        subtitle="Track skill-gap closure with curated free official documentation, scoped mini-projects, and preserved milestone completion history."
        className="mb-2"
      />

      <ErrorBanner message={error} />

      <form onSubmit={generateRoadmap} className="premium-card p-6 grid gap-4 md:grid-cols-[1fr_180px_auto] md:items-end">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
            Target Role Focus (Optional — Defaults to Active JD / Profile)
          </label>
          <input
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Backend Engineer, Full Stack Developer"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
            Hours / Week
          </label>
          <input
            type="number"
            min="2"
            max="40"
            value={hoursPerWeek}
            onChange={(e) => setHoursPerWeek(Number(e.target.value) || 8)}
          />
        </div>
        <button type="submit" disabled={generating} className="btn-glow inline-flex items-center justify-center gap-2 px-6 py-3 text-sm disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
          {generating ? "Generating..." : activeRoadmap ? "Adapt / Regenerate Plan" : "Generate Roadmap"}
        </button>
      </form>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && !activeRoadmap && (
        <EmptyState
          icon={Sparkles}
          title="No active learning roadmap yet"
          description="Generate a personalized roadmap based on your job-description skill gaps, unified profile graph, and weekly learning capacity."
        />
      )}

      {!loading && activeRoadmap && (
        <div className="space-y-6">
          <article className="premium-card p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-cyan-300 font-bold">
                Version {activeRoadmap.version} • {activeRoadmap.targetRole}
              </p>
              <p className="mt-1 text-sm text-slate-300">
                {milestones.filter((m) => m.status === "completed").length} of {milestones.length} milestones completed
              </p>
            </div>
            <div className="w-full sm:w-64 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Completion Progress</span>
                <span className="font-bold text-emerald-300">{activeRoadmap.completionPercent ?? 0}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                  style={{ width: `${activeRoadmap.completionPercent ?? 0}%` }}
                />
              </div>
            </div>
          </article>

          <div className="space-y-4">
            {milestones.map((m) => (
              <article key={m._id} className="premium-card p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-white">{m.skill}</h3>
                      <span className="rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-200">
                        {m.priority}
                      </span>
                      {m.linkedSource && (
                        <span className="rounded-full border border-indigo-400/35 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-200">
                          {m.linkedSource.replace("_", " ")}
                        </span>
                      )}
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {m.timeline} (~{m.estimatedHours}h)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{m.currentEvidence}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {["not_started", "in_progress", "completed"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateMilestone(m._id, { status: st })}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          m.status === st
                            ? st === "completed"
                              ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                              : "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                            : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10"
                        }`}
                      >
                        {st === "not_started" ? "Not Started" : st === "in_progress" ? "In Progress" : "Completed"}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-sm text-slate-200">{m.objective}</p>
                <div className="grid gap-3 md:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
                    <p className="font-bold text-cyan-200">Recommended Free Resource</p>
                    {m.recommendedResource ? (
                      <a
                        href={m.recommendedResource}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-300 hover:underline break-all"
                      >
                        {m.resourceTitle || m.recommendedResource} <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <p className="text-slate-400">{m.resourceTitle}</p>
                    )}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
                    <p className="font-bold text-emerald-200">Applied Mini-Project</p>
                    <p className="text-slate-300">{m.miniProject}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center pt-1">
                  <input
                    value={notesById[m._id] ?? m.evidenceNote ?? ""}
                    onChange={(e) => setNotesById((p) => ({ ...p, [m._id]: e.target.value }))}
                    placeholder="Add link or note proving completion (e.g. GitHub repo or demo note)"
                    className="flex-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateMilestone(m._id, {
                        evidenceNote: notesById[m._id] ?? m.evidenceNote ?? "",
                        userConfirmed: true
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Save Evidence & Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuiz(m._id)}
                    disabled={quizBusy}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-50"
                  >
                    Take Concept Quiz
                  </button>
                </div>

                {activeQuiz?.milestoneId === m._id && (
                  <div className="mt-3 rounded-2xl border border-indigo-400/30 bg-indigo-950/20 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                        Concept Verification Quiz — {activeQuiz.skill}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveQuiz(null)}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    {(activeQuiz.questions || []).map((q, qIdx) => (
                      <div key={q.id} className="space-y-1.5 border-t border-white/10 pt-2.5">
                        <p className="text-xs font-semibold text-white">{qIdx + 1}. {q.prompt}</p>
                        <div className="grid gap-1.5">
                          {(q.options || []).map((opt, optIdx) => (
                            <label key={optIdx} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="radio"
                                name={`quiz-${m._id}-${q.id}`}
                                checked={Number(quizAnswers[q.id]) === optIdx}
                                onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={submitQuiz}
                        disabled={quizBusy}
                        className="rounded-xl bg-indigo-500/25 border border-indigo-400/40 px-4 py-2 text-xs font-bold text-indigo-100 hover:bg-indigo-500/35 disabled:opacity-50"
                      >
                        Submit Quiz Answers
                      </button>
                      {quizOutcome && (
                        <span className={`text-xs font-bold ${quizOutcome.passed ? "text-emerald-300" : "text-amber-300"}`}>
                          Score: {quizOutcome.scorePercent}% ({quizOutcome.correctCount}/{quizOutcome.totalQuestions})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>

          {history.length > 1 && (
            <article className="premium-card p-5">
              <h3 className="text-sm font-bold text-slate-300 mb-2">Previous Roadmap Versions ({history.length - 1})</h3>
              <div className="space-y-1 text-xs text-slate-400">
                {history.slice(1).map((item) => (
                  <p key={item._id}>
                    • v{item.version} ({item.targetRole}) — {item.completionPercent}% completed on {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                ))}
              </div>
            </article>
          )}
        </div>
      )}
    </section>
  );
}
