import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const formatShortDate = (value) => {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
};

export default function CommandTrendsPanel({ stats }) {
  const resumeSeries = (stats?.resumeTrend || []).map((item, idx) => ({
    label: formatShortDate(item.date) || `#${idx + 1}`,
    score: Number(item.score || 0)
  }));

  const jobMatchSeries = (stats?.jobMatchTrend || []).map((item, idx) => ({
    label: formatShortDate(item.date) || `#${idx + 1}`,
    score: Number(item.score || 0)
  }));

  const interviewSeries = (stats?.interviewTrend || []).map((item, idx) => ({
    label: formatShortDate(item.updatedAt) || `S${idx + 1}`,
    currentScore: Number(item.currentScore || 0)
  }));

  const heatmap = stats?.history?.activityHeatmap || [];

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="glass min-w-0 rounded-3xl border border-white/10 p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-heading text-sm font-semibold text-white">ATS &amp; Job Match Trajectory</h3>
            <p className="text-xs text-slate-400">Filtered to selected date window ({stats?.range || "30d"})</p>
          </div>
        </div>

        {resumeSeries.length === 0 && jobMatchSeries.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-white/10 text-xs text-slate-400">
            No ATS or Job Match evaluations in this window yet.
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={resumeSeries.length ? resumeSeries : jobMatchSeries}>
                <defs>
                  <linearGradient id="atsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "rgba(34,211,238,0.3)",
                    borderRadius: "12px",
                    fontSize: "12px"
                  }}
                />
                <Area type="monotone" dataKey="score" stroke="#22d3ee" strokeWidth={2} fill="url(#atsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="glass min-w-0 space-y-4 rounded-3xl border border-white/10 p-5">
        <div>
          <h3 className="font-heading text-sm font-semibold text-white">Interview Score Progression</h3>
          <p className="text-xs text-slate-400">0–10 rubric scale across recorded sessions</p>
        </div>

        {interviewSeries.length === 0 ? (
          <div className="flex h-28 items-center justify-center rounded-2xl border border-dashed border-white/10 text-xs text-slate-400">
            Complete a mock interview to plot score progression.
          </div>
        ) : (
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={interviewSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 10]} stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "rgba(168,85,247,0.3)",
                    borderRadius: "12px",
                    fontSize: "12px"
                  }}
                />
                <Line type="monotone" dataKey="currentScore" stroke="#a855f7" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">21-Day Activity Cadence</span>
            <span className="text-slate-400">Real logged workspace events</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {heatmap.map((cell) => {
              const alpha = cell.count === 0 ? "bg-white/5" : cell.count === 1 ? "bg-cyan-500/30" : cell.count === 2 ? "bg-cyan-500/60" : "bg-cyan-400";
              return (
                <div
                  key={cell.id}
                  title={`${cell.date}: ${cell.count} activity event(s)`}
                  className={`h-6 rounded-md border border-white/5 ${alpha}`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
