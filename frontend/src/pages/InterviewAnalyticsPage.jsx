import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Download, Mic, RotateCcw, Trophy } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";

export default function InterviewAnalyticsPage() {
  const { sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get(`/interviews/${sessionId}`)
      .then(({ data }) => {
        if (active) setSession(data?.session || null);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load interview analytics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  const handleDownloadReport = () => {
    if (!session) return;
    const perQuestion = session.evaluation?.perQuestion || session.turns || [];
    const md = [
      `# CareerIntelix AI — Mock Interview Report`,
      `Role: ${session.role || "General"} ${session.company ? `@ ${session.company}` : ""}`,
      `Mode: ${session.interviewMode} · Difficulty: ${session.difficulty || "adaptive"}`,
      `Overall Rubric Score: ${session.evaluation?.overallScore ?? "Pending"} / 10`,
      ``,
      `## Questions & Feedback`,
      ...perQuestion.map(
        (item, idx) =>
          `### Q${idx + 1}: ${item.question}\nScore: ${item.score ?? item.rubricScore ?? "—"}/10\nAnswer: ${item.answer || "—"}\nFeedback: ${item.feedback || "—"}\n`
      )
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interview-report-${session._id}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingSkeleton lines={6} />;

  const turns = session?.turns || [];
  const avgWpm = turns.length ? Math.round(turns.reduce((s, t) => s + Number(t.wpm || 0), 0) / turns.length) : 0;
  const totalFillers = turns.reduce((s, t) => s + Number(t.fillerCount || 0), 0);
  const questionRows = session?.evaluation?.perQuestion?.length ? session.evaluation.perQuestion : turns;

  return (
    <section className="mx-auto max-w-5xl space-y-6 pb-12 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/interview" className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300 hover:text-cyan-200">
          <ArrowLeft className="h-4 w-4" /> Back to Interview Studio
        </Link>
        {session && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Download className="h-3.5 w-3.5" /> Download Report (.md)
            </button>
            <Link
              to={`/interview?sessionId=${session._id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Practice / Retry
            </Link>
          </div>
        )}
      </div>

      <ErrorBanner message={error} />

      {session && (
        <>
          <div className="glass grid gap-4 rounded-3xl border border-cyan-400/20 p-6 sm:grid-cols-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Overall Score</p>
              <p className="mt-1 flex items-center gap-2 font-heading text-3xl font-bold text-cyan-200">
                <Trophy className="h-6 w-6 text-amber-300" />
                {session.evaluation?.overallScore ?? "—"} / 10
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Mode &amp; Difficulty</p>
              <p className="mt-1 text-sm font-semibold capitalize text-white">
                {session.interviewMode} · {session.difficulty || "adaptive"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Measured Pace</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white">
                <Mic className="h-4 w-4 text-cyan-300" /> {avgWpm} WPM avg
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Filler Count</p>
              <p className="mt-1 text-sm font-semibold text-white">{totalFillers} filler phrases</p>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Analytics evaluate transcript clarity, structure, completeness, speaking pace (WPM), and detected filler words. CareerIntelix AI never infers emotion, facial expressions, or accent quality.
          </p>

          {questionRows.length > 0 && (
            <div className="glass rounded-3xl border border-white/10 p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-white">Per-Question Evaluation Breakdown</h2>
                <span className="text-[11px] text-slate-400">Source: Recorded session evaluation &amp; turn telemetry</span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height={224} minWidth={240}>
                  <BarChart
                    data={questionRows.map((row, idx) => ({
                      label: `Q${idx + 1}`,
                      score: Number(row.score ?? row.rubricScore ?? 0),
                      wpm: Number(turns[idx]?.wpm || 0)
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 10]} stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "12px", fontSize: "12px" }}
                    />
                    <Bar dataKey="score" name="Rubric Score (/10)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {questionRows.map((row, idx) => (
              <div key={`${idx}-${row.question?.slice(0, 12)}`} className="glass rounded-3xl border border-white/10 p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-white">
                    Q{idx + 1}. {row.question}
                  </h2>
                  <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-bold text-cyan-200">
                    {row.score ?? row.rubricScore ?? "—"} / 10
                  </span>
                </div>
                <p className="rounded-xl border border-white/10 bg-slate-950/50 p-3 text-slate-300">
                  {row.answer || "No recorded answer."}
                </p>
                {row.feedback && <p className="text-slate-200">{row.feedback}</p>}
                {row.strengths?.length > 0 && (
                  <p className="flex items-start gap-1.5 text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>Strengths: {row.strengths.join("; ")}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
