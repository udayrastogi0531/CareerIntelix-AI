import { Link } from "react-router-dom";
import { ArrowRight, Award, Briefcase, Clock, Compass } from "lucide-react";

const PRIORITY_TONE = {
  critical: "border-rose-400/35 bg-rose-500/10 text-rose-200",
  high: "border-amber-400/35 bg-amber-500/10 text-amber-200",
  medium: "border-cyan-400/35 bg-cyan-500/10 text-cyan-200",
  low: "border-white/15 bg-white/5 text-slate-300"
};

export default function PipelineAndActionsPanel({ stats }) {
  const actions = stats?.nextBestActions || [];
  const feed = stats?.recentActivityFeed || [];
  const badges = stats?.history?.badges || [];
  const pipeline = stats?.pipelineSummary || {};

  const stages = [
    { key: "saved", label: "Saved", count: pipeline.saved || 0 },
    { key: "applied", label: "Applied", count: pipeline.applied || 0 },
    { key: "interview", label: "Interview", count: pipeline.interview || 0 },
    { key: "offer", label: "Offer", count: pipeline.offer || 0 }
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="glass min-w-0 rounded-3xl border border-white/10 p-5 lg:col-span-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-300" />
            <h2 className="font-heading text-sm font-semibold text-white">Next-Best Actions</h2>
          </div>
          <span className="text-[11px] text-slate-400">Deterministic guidance</span>
        </div>

        <div className="mt-4 space-y-2.5">
          {actions.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
              All core Career Twin signals look fresh. Tailor your next resume or check Job Match for target roles.
            </p>
          ) : (
            actions.map((action) => (
              <Link
                key={action.id}
                to={action.to}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:border-cyan-400/40 hover:bg-white/10"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_TONE[action.priority] || PRIORITY_TONE.low}`}>
                      {action.priority}
                    </span>
                    <p className="truncate text-xs font-semibold text-white">{action.title}</p>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-slate-400">{action.detail}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-cyan-300" />
              </Link>
            ))
          )}
        </div>
      </div>

      <div className="glass min-w-0 space-y-4 rounded-3xl border border-white/10 p-5 lg:col-span-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-amber-300" />
            <h2 className="font-heading text-sm font-semibold text-white">Job Pipeline Snapshot</h2>
          </div>
          <Link to="/job-tracker" className="text-xs font-medium text-cyan-300 hover:text-cyan-200">
            Open Tracker →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stages.map((st) => (
            <div key={st.key} className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
              <p className="font-heading text-lg font-bold text-white">{st.count}</p>
              <p className="text-[11px] text-slate-400">{st.label}</p>
            </div>
          ))}
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Workspace Feed</h3>
          {feed.length === 0 ? (
            <p className="text-xs text-slate-400">No logged activity yet.</p>
          ) : (
            <div className="space-y-2">
              {feed.slice(0, 4).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-100">{item.title}</p>
                    <p className="truncate text-[11px] text-slate-400">{item.detail}</p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-[10px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    {new Date(item.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {badges.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {badges.map((badge) => (
              <span
                key={badge.id}
                title={badge.detail}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
              >
                <Award className="h-3 w-3" />
                {badge.title}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
