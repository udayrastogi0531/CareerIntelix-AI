import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Code2,
  Cpu,
  Lightbulb,
  Play,
  Send,
  ShieldAlert
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";

export default function CodingArenaPage() {
  const [problems, setProblems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [sandboxConfigured, setSandboxConfigured] = useState(false);
  const [modeFilter, setModeFilter] = useState("all");
  const [selectedProblemId, setSelectedProblemId] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [notes, setNotes] = useState("");
  const [hintLevel, setHintLevel] = useState(1);
  const [hintResult, setHintResult] = useState(null);
  const [reviewResult, setReviewResult] = useState(null);
  const [sandboxNotice, setSandboxNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        const [probRes, subRes] = await Promise.all([
          api.get("/coding/problems"),
          api.get("/coding/submissions").catch(() => ({ data: { submissions: [] } }))
        ]);
        if (!active) return;
        const pList = probRes.data?.problems || [];
        setProblems(pList);
        setSandboxConfigured(Boolean(probRes.data?.sandboxConfigured));
        setSubmissions(subRes.data?.submissions || []);
        if (pList[0]) {
          setSelectedProblemId(pList[0].id);
          setCode(pList[0].starterCode?.javascript || "");
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || "Failed to load Coding Arena");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const filteredProblems = useMemo(
    () => (modeFilter === "all" ? problems : problems.filter((p) => p.mode === modeFilter)),
    [problems, modeFilter]
  );

  const selectedProblem = useMemo(
    () => problems.find((p) => p.id === selectedProblemId) || filteredProblems[0] || null,
    [problems, filteredProblems, selectedProblemId]
  );

  const selectProblem = (problem) => {
    setSelectedProblemId(problem.id);
    setCode(problem.starterCode?.[language] || problem.starterCode?.javascript || "");
    setHintResult(null);
    setReviewResult(null);
    setSandboxNotice("");
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (selectedProblem?.starterCode?.[nextLang]) {
      setCode(selectedProblem.starterCode[nextLang]);
    }
  };

  const requestHint = async () => {
    if (!selectedProblem) return;
    setBusyAction("hint");
    setError("");
    try {
      const { data } = await api.post("/coding/hints", {
        problemId: selectedProblem.id,
        language,
        code,
        hintLevel
      });
      setHintResult(data);
      setHintLevel((prev) => Math.min(3, prev + 1));
    } catch (err) {
      setError(err.response?.data?.message || "Hint generation unavailable");
    } finally {
      setBusyAction("");
    }
  };

  const submitForReview = async () => {
    if (!selectedProblem || !code.trim()) {
      toast.error("Write code or architecture notes first");
      return;
    }
    setBusyAction("review");
    setError("");
    try {
      const { data } = await api.post("/coding/review", {
        problemId: selectedProblem.id,
        language,
        code,
        notes
      });
      const sub = data.submission;
      setSubmissions((prev) => [sub, ...prev]);
      setReviewResult(sub.aiReview);
      if (sub.aiReview?.available) {
        toast.success("AI code & complexity review completed");
      } else {
        toast.info(sub.aiReview?.message || "Submission saved as draft (AI unavailable)");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to review submission");
    } finally {
      setBusyAction("");
    }
  };

  const runSandboxExecution = async () => {
    if (!selectedProblem || !code.trim()) return;
    setBusyAction("execute");
    setSandboxNotice("");
    try {
      await api.post("/coding/execute", {
        problemId: selectedProblem.id,
        language,
        code
      });
    } catch (err) {
      const msg = err.response?.data?.message || "Isolated execution sandbox unavailable.";
      setSandboxNotice(msg);
      toast.info("Execution sandbox unconfigured — use AI Code Review");
    } finally {
      setBusyAction("");
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 py-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-300">
            <Code2 className="h-3.5 w-3.5" /> Engineering Practice
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Coding Arena & Project Mentor</h1>
          <p className="mt-1 text-sm text-slate-400">
            Practice DSA patterns and backend system designs with progressive hints and honest complexity reviews.
          </p>
        </div>

        <div className={`rounded-xl border px-3 py-2 text-xs flex items-center gap-2 ${
          sandboxConfigured
            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
            : "border-amber-400/30 bg-amber-500/10 text-amber-200"
        }`}>
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {sandboxConfigured ? "Isolated Sandbox Connected" : "Review-Only Mode (No Unsandboxed Execution)"}
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
        {/* Problem List */}
        <aside className="space-y-4">
          <div className="flex gap-2">
            {[
              { id: "all", label: "All" },
              { id: "dsa", label: "DSA" },
              { id: "project_mentor", label: "System Design" }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModeFilter(tab.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  modeFilter === tab.id
                    ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                    : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="premium-card p-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-white/10">
              Practice Prompts ({filteredProblems.length})
            </p>
            {loading ? (
              <p className="text-xs text-slate-400">Loading challenges...</p>
            ) : (
              filteredProblems.map((prob) => (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => selectProblem(prob)}
                  className={`w-full text-left rounded-xl border p-3 transition ${
                    selectedProblem?.id === prob.id
                      ? "border-cyan-400/40 bg-cyan-500/10"
                      : "border-white/5 bg-white/5 hover:border-white/15"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{prob.title}</span>
                    <span className="text-[10px] font-semibold uppercase text-cyan-300">{prob.difficulty}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{prob.category}</p>
                </button>
              ))
            )}
          </div>

          <div className="premium-card p-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-white/10">
              Recent Submissions ({submissions.length})
            </p>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {submissions.slice(0, 8).map((sub) => (
                <div key={sub._id} className="rounded-lg bg-white/5 px-2.5 py-2 text-xs">
                  <p className="font-semibold text-slate-200 truncate">{sub.problemTitle || sub.problemId}</p>
                  <p className="text-[10px] text-slate-400">{sub.language} · {sub.status}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Workspace Editor & Feedback */}
        <div className="space-y-5">
          {selectedProblem && (
            <div className="premium-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    {selectedProblem.mode === "project_mentor" ? "Project Mentor Architecture" : "Algorithmic Challenge"} · {selectedProblem.difficulty}
                  </span>
                  <h2 className="text-xl font-bold text-white mt-0.5">{selectedProblem.title}</h2>
                </div>
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  aria-label="Language"
                  className="rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-xs text-white"
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                </select>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">{selectedProblem.prompt}</p>
              <div className="flex flex-wrap gap-2">
                {(selectedProblem.constraints || []).map((c, idx) => (
                  <span key={idx} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                    {c}
                  </span>
                ))}
              </div>

              <textarea
                rows={11}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                aria-label="Solution Code Editor"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/90 p-4 font-mono text-xs text-cyan-100 outline-none focus:border-cyan-400/50"
              />

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional complexity reasoning or trade-off explanation..."
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={submitForReview}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {busyAction === "review" ? "Reviewing..." : "Submit for AI Code Review"}
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={requestHint}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/20 border border-indigo-400/40 px-4 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/30 disabled:opacity-50"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {busyAction === "hint" ? "Loading..." : `Request Hint (${hintLevel}/3)`}
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={runSandboxExecution}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/10 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run in Sandbox
                </button>
              </div>

              {sandboxNotice && (
                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{sandboxNotice}</span>
                </div>
              )}

              {hintResult && (
                <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-indigo-300">
                    Hint {hintResult.hintLevel}/3 · {hintResult.focusArea}
                  </p>
                  <p className="text-sm text-slate-100">{hintResult.hint}</p>
                </div>
              )}

              {reviewResult && (
                <div className="rounded-2xl border border-cyan-400/30 bg-slate-950/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-cyan-300">
                      <Cpu className="h-4 w-4" /> Static Complexity & Design Review
                    </span>
                    {reviewResult.available && (
                      <span className="text-xs text-emerald-300 font-mono">
                        Time: {reviewResult.timeComplexity} · Space: {reviewResult.spaceComplexity}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-200">
                    {reviewResult.available ? reviewResult.summary : reviewResult.message}
                  </p>
                  {reviewResult.edgeCases?.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-amber-200 mb-1">Edge Cases to Handle</p>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {reviewResult.edgeCases.map((e, i) => <li key={i}>• {e}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
