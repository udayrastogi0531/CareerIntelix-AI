import { useEffect, useState } from "react";
import { RefreshCw, ShieldAlert, Sparkles, Target } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import SectionHeader from "../components/SectionHeader";

export default function CareerReadinessPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reassessing, setReassessing] = useState(false);
  const [error, setError] = useState("");

  const loadReadiness = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/readiness");
      setSummary(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load career readiness assessment");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReadiness();
  }, []);

  const runAssessment = async () => {
    setReassessing(true);
    setError("");
    try {
      const { data } = await api.post("/readiness/assess", { useAI: true });
      setSummary((prev) => ({
        latest: data.assessment,
        history: [data.assessment, ...(prev?.history || [])].slice(0, 12)
      }));
      toast.success("Career Readiness re-assessed");
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to run assessment";
      setError(msg);
      toast.error(msg);
    } finally {
      setReassessing(false);
    }
  };

  const latest = summary?.latest;
  const history = summary?.history || [];
  const ai = latest?.aiExplanation || { available: false };

  return (
    <section className="min-h-[calc(100vh-130px)] text-white max-w-6xl mx-auto py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionHeader
          eyebrow="Explainable Assessment"
          title="Career Readiness Engine"
          subtitle="Weighted multi-source preparation indicator computed deterministically in the backend with explicit missing-data handling."
          className="mb-0"
        />
        <button
          type="button"
          onClick={runAssessment}
          disabled={reassessing}
          className="btn-glow inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${reassessing ? "animate-spin" : ""}`} />
          {reassessing ? "Assessing..." : "Recalculate With AI Review"}
        </button>
      </div>

      <ErrorBanner message={error} />

      {loading && <LoadingSkeleton rows={5} />}

      {!loading && latest && (
        <>
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-300 mt-0.5 flex-shrink-0" />
            <span>{latest.disclaimer}</span>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <article className="premium-card p-6 text-center flex flex-col justify-center">
              <p className="text-xs uppercase tracking-wider text-slate-400">Overall Readiness Indicator</p>
              {latest.insufficientEvidence ? (
                <div className="mt-3 space-y-2">
                  <p className="text-2xl font-black text-amber-300">Insufficient Evidence</p>
                  <p className="text-xs text-slate-300">{latest.insufficientEvidenceReason}</p>
                </div>
              ) : (
                <>
                  <p className="mt-3 text-5xl font-black text-cyan-200">{latest.overallScore}%</p>
                  <p className="mt-2 text-xs text-slate-400">Target Role: {latest.targetRole}</p>
                </>
              )}
              <p className="mt-3 text-[11px] text-slate-400">
                Evidence Coverage: {latest.evidenceCoveragePercent ?? 0}% • Config {latest.scoringConfigVersion}
              </p>
            </article>

            <article className="premium-card p-6 lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Target className="h-5 w-5 text-cyan-300" /> Active Dimension Breakdown
                </h2>
                <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                  Provenance: {(latest.dimensions || []).length} active source(s)
                </span>
              </div>
              {!!(latest.dimensions || []).length && (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height={176} minWidth={240}>
                    <BarChart
                      data={(latest.dimensions || []).map((dim) => ({
                        name: dim.label,
                        score: Number(dim.score || 0),
                        weight: Math.round((dim.normalizedWeight ?? dim.weight ?? 0) * 100)
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={10} />
                      <Tooltip
                        contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "10px", fontSize: "11px" }}
                      />
                      <Bar dataKey="score" name="Dimension Score (%)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="space-y-3">
                {(latest.dimensions || []).map((dim) => (
                  <div key={dim.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-100">
                        {dim.label}{" "}
                        <span className="text-slate-400 font-normal">
                          (Weight: {Math.round((dim.normalizedWeight ?? dim.weight) * 100)}%)
                        </span>
                      </span>
                      <span className="font-bold text-cyan-200">{dim.score}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{ width: `${dim.score}%` }} />
                    </div>
                    <p className="text-[11px] text-slate-400">{dim.detail}</p>
                  </div>
                ))}
              </div>
              {!!(latest.excludedDimensions || []).length && (
                <div className="border-t border-white/10 pt-3">
                  <p className="text-xs font-semibold text-amber-200 mb-1.5">
                    Excluded Dimensions (weights renormalized across available evidence):
                  </p>
                  <ul className="space-y-1 text-xs text-slate-400">
                    {latest.excludedDimensions.map((ex) => (
                      <li key={ex.key}>
                        • <strong className="text-slate-300">{ex.label}:</strong> {ex.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          </div>

          {/* AI Explanation */}
          <article className="premium-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-300" /> AI Readiness Narrative & Action Plan
            </h2>
            {ai.available ? (
              <div className="space-y-3 text-sm text-slate-200">
                <p>{ai.executive_summary}</p>
                <div className="grid gap-4 md:grid-cols-2 text-xs">
                  <div>
                    <p className="font-bold uppercase text-emerald-300 mb-1">Key Strengths</p>
                    <ul className="space-y-1 text-slate-300">
                      {(ai.key_strengths || []).map((s, i) => <li key={i}>• {s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="font-bold uppercase text-cyan-300 mb-1">Recommended Next Actions</p>
                    <ul className="space-y-1 text-slate-300">
                      {(ai.next_actions || []).map((s, i) => <li key={i}>• {s}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Click "Recalculate With AI Review" to generate narrative guidance over your deterministic dimension scores.
                {ai.code ? ` (${ai.code}: ${ai.message})` : ""}
              </p>
            )}
          </article>

          {/* Historical Snapshots */}
          <article className="premium-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-white">Assessment History</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {history.map((snap) => (
                <div key={snap._id} className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-white">{snap.targetRole || "General"}</p>
                    <p className="text-slate-400">{new Date(snap.createdAt).toLocaleString()}</p>
                  </div>
                  <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 font-bold text-cyan-200">
                    {snap.insufficientEvidence ? "Insufficient" : `${snap.overallScore}%`}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </>
      )}
    </section>
  );
}
