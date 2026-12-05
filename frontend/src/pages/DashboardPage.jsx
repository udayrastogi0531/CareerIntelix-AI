import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, CheckCircle2, Circle, RefreshCw, Sparkles, UploadCloud } from "lucide-react";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import CommandTrendsPanel from "../components/dashboard/CommandTrendsPanel";
import EcosystemFreshnessPanel from "../components/dashboard/EcosystemFreshnessPanel";
import KpiMetricGrid from "../components/dashboard/KpiMetricGrid";
import PipelineAndActionsPanel from "../components/dashboard/PipelineAndActionsPanel";
import WeeklyGoalsCard from "../components/dashboard/WeeklyGoalsCard";

const RANGES = [
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "all", label: "All Time" }
];

export default function DashboardPage() {
  const [range, setRange] = useState("30d");
  const [stats, setStats] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const loadCommandCenter = useCallback(async (selectedRange) => {
    try {
      setLoading(true);
      const [statsRes, readinessRes] = await Promise.all([
        api.get(`/dashboard/stats?range=${encodeURIComponent(selectedRange)}`),
        api.get("/readiness").catch(() => ({ data: { latest: null } }))
      ]);
      setStats(statsRes.data?.stats || null);
      setReadiness(readinessRes.data?.latest || null);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load Career Command Center");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCommandCenter(range);
  }, [range, loadCommandCenter]);

  useEffect(() => {
    try {
      const done = localStorage.getItem("career_copilot_onboarding_complete");
      if (!done) setShowOnboarding(true);
    } catch {
      // Ignore storage read issues cleanly
    }
  }, []);

  const handleDismissOnboarding = () => {
    try {
      localStorage.setItem("career_copilot_onboarding_complete", "1");
    } catch {
      // Ignore
    }
    setShowOnboarding(false);
  };

  const hasAnyWorkspaceData =
    (stats?.resumesCount ?? 0) > 0 ||
    (stats?.analysesCount ?? 0) > 0 ||
    (stats?.interviewsCount ?? 0) > 0;

  return (
    <div className="space-y-6 pb-8">
      <section className="glass flex flex-col justify-between gap-4 rounded-3xl border border-cyan-400/20 p-6 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Career Command Center</p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-white sm:text-3xl">
            Continuous Career Operating System
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Live metrics, goal velocity, ecosystem freshness, and deterministic next actions scoped to your workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/resume-upload"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Upload PDF
          </Link>
          <Link
            to="/builder"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/35 hover:text-white"
          >
            Resume Studio
          </Link>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-slate-950/60 p-1">
            <Calendar className="ml-2 h-3.5 w-3.5 text-cyan-300" />
            {RANGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  range === item.id
                    ? "bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/35"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadCommandCenter(range)}
            aria-label="Refresh dashboard"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/35 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </section>

      <ErrorBanner message={error} />

      {showOnboarding && (
        <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 px-5 py-3.5 text-xs">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-cyan-300" />
            <span className="text-slate-200">
              Personalize your target role, skill focus, and career stage in the Guided Setup Wizard.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/onboarding"
              className="rounded-xl bg-cyan-400 px-3 py-1.5 font-semibold text-slate-950 hover:bg-cyan-300"
            >
              Launch Setup
            </Link>
            <button
              type="button"
              onClick={handleDismissOnboarding}
              className="rounded-xl border border-white/15 px-2.5 py-1.5 text-slate-300 hover:bg-white/5"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {loading && !stats ? (
        <LoadingSkeleton lines={6} />
      ) : (
        <>
          <KpiMetricGrid stats={stats} readiness={readiness} />

          {/* Guided First-User Career Journey */}
          {(() => {
            const steps = [
              {
                id: "upload",
                title: "1. Upload or Build Resume",
                done: (stats?.resumesCount ?? 0) > 0,
                detail: (stats?.resumesCount ?? 0) > 0 ? `${stats.resumesCount} resume(s) saved` : "Import PDF/DOCX or craft in Studio",
                to: (stats?.resumesCount ?? 0) > 0 ? "/builder" : "/resume-upload"
              },
              {
                id: "match",
                title: "2. Run ATS & Job Match",
                done: (stats?.analysesCount ?? 0) > 0 || (stats?.jobMatchesCount ?? 0) > 0,
                detail: (stats?.jobMatchesCount ?? 0) > 0 ? `${stats.jobMatchesCount} JD match audit(s)` : "Score against target roles",
                to: "/job-match"
              },
              {
                id: "interview",
                title: "3. Practice Mock Interview",
                done: (stats?.interviewsCount ?? 0) > 0,
                detail: (stats?.interviewsCount ?? 0) > 0 ? `${stats.interviewsCount} round(s) logged` : "Voice or typed STAR round",
                to: "/interview"
              },
              {
                id: "recommendations",
                title: "4. Review Readiness & Roadmap",
                done: Boolean(readiness?.overallScore || stats?.ecosystemFreshness?.roadmap?.active),
                detail: readiness?.overallScore ? `Readiness ${readiness.overallScore}%` : "Unlock personalized milestones",
                to: "/intelligence"
              }
            ];
            const completedCount = steps.filter((s) => s.done).length;
            const nextStep = steps.find((s) => !s.done) || steps[steps.length - 1];
            return (
              <section aria-label="Guided First-User Journey" className="glass rounded-2xl border border-white/10 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                      Guided Career Journey · {completedCount}/{steps.length} Complete
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-bold text-white">
                      From Resume Upload to Job-Specific Preparation
                    </h2>
                  </div>
                  <Link
                    to={nextStep.to}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                  >
                    <span>Next: {nextStep.title.replace(/^\d+\.\s*/, "")}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {steps.map((step) => (
                    <Link
                      key={step.id}
                      to={step.to}
                      className={`rounded-xl border p-3.5 transition ${
                        step.done
                          ? "border-emerald-400/25 bg-emerald-500/10 hover:border-emerald-400/45"
                          : "border-white/10 bg-white/5 hover:border-cyan-400/35"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{step.title}</span>
                        {step.done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{step.detail}</p>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })()}

          {!hasAnyWorkspaceData && (
            <EmptyState
              icon={UploadCloud}
              title="Start by uploading a resume or analyzing a target role"
              description="Once you save a resume, scan ATS compatibility, or log a mock interview, your real trends and readiness breakdown populate automatically."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/resume-upload" className="btn-glow px-5 py-2.5 text-xs font-semibold">
                    Upload Resume PDF / DOCX
                  </Link>
                  <Link
                    to="/job-match"
                    className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Analyze Job Description
                  </Link>
                </div>
              }
            />
          )}

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <WeeklyGoalsCard
                goals={stats?.goals}
                goalProgress={stats?.goalProgress}
                onGoalsUpdated={() => loadCommandCenter(range)}
              />
            </div>
            <div className="min-w-0 lg:col-span-7">
              <EcosystemFreshnessPanel stats={stats} />
            </div>
          </div>

          <CommandTrendsPanel stats={stats} />

          <PipelineAndActionsPanel stats={stats} />
        </>
      )}
    </div>
  );
}
