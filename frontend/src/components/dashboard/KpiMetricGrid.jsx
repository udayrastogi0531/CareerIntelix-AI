import { BriefcaseBusiness, FileText, Flame, Gauge, MessagesSquare, ShieldCheck } from "lucide-react";

export default function KpiMetricGrid({ stats, readiness }) {
  const readinessScore = readiness?.insufficientEvidence
    ? "Sparse"
    : readiness?.overallScore != null
      ? `${readiness.overallScore}%`
      : stats?.ecosystemFreshness?.readiness?.overallScore != null
        ? `${stats.ecosystemFreshness.readiness.overallScore}%`
        : "—";

  const cards = [
    {
      title: "Resumes Saved",
      value: stats?.resumesCount ?? stats?.userStats?.totalResumes ?? 0,
      hint: "Active structured resumes",
      icon: FileText,
      tone: "text-cyan-300"
    },
    {
      title: "Avg ATS Score",
      value: `${Math.round(Number(stats?.avgResumeScore ?? stats?.userStats?.avgATSScore ?? 0))}%`,
      hint: stats?.latestResumeScore != null ? `Latest scan: ${stats.latestResumeScore}%` : "No ATS scan in range",
      icon: Gauge,
      tone: "text-violet-300"
    },
    {
      title: "Avg Job Match",
      value: `${Math.round(Number(stats?.averageJobMatch ?? 0))}%`,
      hint: `${stats?.jobMatchesCount ?? 0} total evaluations`,
      icon: BriefcaseBusiness,
      tone: "text-amber-300"
    },
    {
      title: "Mock Interviews",
      value: stats?.interviewsCount ?? stats?.userStats?.interviewsTaken ?? 0,
      hint: `Avg delta: ${Number(stats?.averageImprovementDelta || 0) >= 0 ? "+" : ""}${stats?.averageImprovementDelta ?? 0} pts`,
      icon: MessagesSquare,
      tone: "text-emerald-300"
    },
    {
      title: "Career Readiness",
      value: readinessScore,
      hint: readiness?.evidenceCoveragePercent != null
        ? `${readiness.evidenceCoveragePercent}% signal coverage`
        : "Run readiness assessment",
      icon: ShieldCheck,
      tone: "text-sky-300"
    },
    {
      title: "Active Streak",
      value: `${stats?.streakDays ?? 0}d`,
      hint: stats?.streakDays ? "Consecutive active UTC days" : "Complete any scan to start",
      icon: Flame,
      tone: "text-rose-300"
    }
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="glass rounded-2xl border border-white/10 p-4 transition hover:border-cyan-400/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-400">{card.title}</span>
              <Icon className={`h-4 w-4 ${card.tone}`} />
            </div>
            <p className="mt-2 font-heading text-2xl font-bold text-white">{card.value}</p>
            <p className="mt-1 truncate text-[11px] text-slate-400">{card.hint}</p>
          </div>
        );
      })}
    </div>
  );
}
