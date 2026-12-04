import { Link } from "react-router-dom";
import { CheckCircle2, Clock, GitBranch, Map, RefreshCw, Share2, User } from "lucide-react";

export default function EcosystemFreshnessPanel({ stats }) {
  const completeness = stats?.profileCompleteness || { percent: 0, completedFields: 0, totalFields: 9 };
  const eco = stats?.ecosystemFreshness || {};

  const rows = [
    {
      label: "Profile Completeness",
      icon: User,
      value: `${completeness.percent}%`,
      meta: `${completeness.completedFields}/${completeness.totalFields} core signals filled`,
      to: "/profile",
      cta: completeness.percent < 100 ? "Complete" : "Edit"
    },
    {
      label: "GitHub Intelligence",
      icon: GitBranch,
      value: eco.github?.connected ? `@${eco.github.username}` : "Not Synced",
      meta: eco.github?.connected
        ? `${eco.github.publicRepos} public repos · ${eco.github.daysOld === 0 ? "today" : `${eco.github.daysOld}d ago`}${eco.github.stale ? " (refresh due)" : ""}`
        : "Sync public repositories",
      to: "/github",
      cta: eco.github?.connected ? "Refresh" : "Connect"
    },
    {
      label: "LinkedIn Profile Audit",
      icon: Share2,
      value: eco.linkedin?.connected
        ? eco.linkedin.completenessScore != null
          ? `${eco.linkedin.completenessScore}% audit`
          : "Synced"
        : "Not Audited",
      meta: eco.linkedin?.connected
        ? `Updated ${eco.linkedin.daysOld === 0 ? "today" : `${eco.linkedin.daysOld}d ago`}`
        : "Analyze exported headline & sections",
      to: "/linkedin",
      cta: eco.linkedin?.connected ? "Review" : "Audit"
    },
    {
      label: "Active Learning Roadmap",
      icon: Map,
      value: eco.roadmap?.active ? `${eco.roadmap.completionPercent}% done` : "None Active",
      meta: eco.roadmap?.active ? `Target: ${eco.roadmap.targetRole || "Custom role"}` : "Generate from job gaps",
      to: "/roadmap",
      cta: eco.roadmap?.active ? "Continue" : "Create"
    }
  ];

  return (
    <div className="glass rounded-3xl border border-white/10 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-sm font-semibold text-white">Profile &amp; Ecosystem Freshness</h2>
          <p className="text-xs text-slate-400">Real freshness across connected Career Twin sources</p>
        </div>
        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
      </div>

      <div className="mt-4 space-y-2.5">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900/70 text-cyan-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {row.label} · <span className="text-cyan-300">{row.value}</span>
                  </p>
                  <p className="flex items-center gap-1 truncate text-[11px] text-slate-400">
                    <Clock className="h-3 w-3 shrink-0" />
                    <span className="truncate">{row.meta}</span>
                  </p>
                </div>
              </div>
              <Link
                to={row.to}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200"
              >
                <RefreshCw className="h-3 w-3" />
                {row.cta}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
