import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  GitBranch,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import SectionHeader from "../components/SectionHeader";

export default function GitHubIntelligencePage() {
  const [usernameInput, setUsernameInput] = useState("");
  const [forceRefresh, setForceRefresh] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/github/profile").catch(() => ({ data: { snapshot: null } })),
      api.get("/profile").catch(() => ({ data: { profile: null } }))
    ])
      .then(([ghRes, profRes]) => {
        if (!active) return;
        const snap = ghRes.data?.snapshot || null;
        setSnapshot(snap);
        const savedHandle = snap?.username || profRes.data?.profile?.profile?.github || "";
        if (savedHandle) setUsernameInput(savedHandle);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runAnalysis = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!usernameInput.trim()) {
      setError("Enter a GitHub username or https://github.com/<username> profile URL.");
      return;
    }

    setAnalyzing(true);
    setError("");
    try {
      const { data } = await api.post("/github/analyze", {
        usernameOrUrl: usernameInput.trim(),
        forceRefresh,
        useAI: true
      });
      setSnapshot(data.snapshot);
      toast.success(data.snapshot?.cached ? "Loaded 1-hour cached GitHub snapshot" : "GitHub public repository intelligence updated");
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to analyze GitHub profile";
      setError(msg);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const removeSnapshot = async () => {
    setDeleting(true);
    setError("");
    try {
      await api.delete("/github/profile");
      setSnapshot(null);
      toast.success("GitHub snapshot removed");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete snapshot");
    } finally {
      setDeleting(false);
    }
  };

  const profileData = snapshot?.profileData || {};
  const summary = snapshot?.intelligenceSummary || {};
  const languages = snapshot?.languageDistribution || [];
  const skills = snapshot?.skillEvidence || [];
  const repos = snapshot?.repositories || [];
  const ai = snapshot?.aiInsights || { available: false };

  return (
    <section className="min-h-[calc(100vh-130px)] text-white max-w-6xl mx-auto py-4 space-y-6">
      <SectionHeader
        eyebrow="Multiplatform Intelligence"
        title="GitHub Repository Analyzer"
        subtitle="Inspect public repositories, language signals, documentation quality, CI/testing indicators, and evidence-backed technical skills."
        className="mb-2"
      />

      <ErrorBanner message={error} />

      <form onSubmit={runAnalysis} className="premium-card p-6 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label htmlFor="github-input" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
              GitHub Username or Profile URL
            </label>
            <input
              id="github-input"
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="e.g. octocat or https://github.com/octocat"
              className="w-full"
            />
          </div>
          <button
            type="submit"
            disabled={analyzing}
            className="btn-glow inline-flex items-center justify-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${analyzing ? "animate-spin" : ""}`} />
            {analyzing ? "Analyzing Public Repos..." : snapshot ? "Refresh Snapshot" : "Analyze Profile"}
          </button>
          {snapshot && (
            <button
              type="button"
              onClick={removeSnapshot}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Removing..." : "Delete Snapshot"}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Public GitHub REST API only. 1-hour response cache preserves API quota automatically unless Force Refresh is checked.
          </span>
          <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={forceRefresh}
              onChange={(e) => setForceRefresh(e.target.checked)}
              className="h-3.5 w-3.5 accent-cyan-400"
            />
            Force Fresh API Fetch
          </label>
        </div>
      </form>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && !snapshot && (
        <EmptyState
          icon={GitBranch}
          title="No GitHub snapshot analyzed yet"
          description="Enter your GitHub handle above to extract verifiable language distributions, documentation coverage, CI/test indicators, and repository skill evidence."
        />
      )}

      {!loading && snapshot && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Profile Overview */}
          <article className="premium-card p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              {profileData.avatarUrl ? (
                <img
                  src={profileData.avatarUrl}
                  alt={profileData.login || snapshot.username}
                  className="h-16 w-16 rounded-2xl border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                  <GitBranch className="h-7 w-7 text-cyan-300" />
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-white">{profileData.name || profileData.login || snapshot.username}</h2>
                  <span className="text-xs text-cyan-300 font-mono">@{profileData.login || snapshot.username}</span>
                  {snapshot.cached && (
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 uppercase">
                      Cached (1h TTL)
                    </span>
                  )}
                  {snapshot.isStale && (
                    <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 uppercase">
                      Stale (&gt;24h)
                    </span>
                  )}
                </div>
                {profileData.bio && <p className="mt-1 text-sm text-slate-300">{profileData.bio}</p>}
                <p className="mt-1 text-xs text-slate-400">
                  Last refreshed: {snapshot.lastRefreshedAt ? new Date(snapshot.lastRefreshedAt).toLocaleString() : "Unknown"}
                  {snapshot.provenance?.apiAuthenticated ? " • Authenticated API" : " • Public Unauthenticated API"}
                  {snapshot.provenance?.rateLimit?.remaining !== null && snapshot.provenance?.rateLimit?.remaining !== undefined
                    ? ` • API Remaining: ${snapshot.provenance.rateLimit.remaining}/${snapshot.provenance.rateLimit.limit || "?"}`
                    : ""}
                </p>
              </div>
            </div>
            {snapshot.profileUrl && (
              <a
                href={snapshot.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
              >
                Open GitHub <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </article>

          {/* Metrics Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Public Repos Analyzed</p>
              <p className="mt-2 text-3xl font-black text-cyan-200">{summary.analyzedReposCount ?? 0}</p>
              <p className="mt-1 text-xs text-slate-400">
                {summary.originalReposCount ?? 0} original • {summary.archivedReposCount ?? 0} archived
              </p>
            </article>
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">README Coverage</p>
              <p className="mt-2 text-3xl font-black text-emerald-200">{summary.readmeCoveragePercent ?? 0}%</p>
              <p className="mt-1 text-xs text-slate-400">Across top {summary.inspectedTopReposCount ?? 0} active repos</p>
            </article>
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Testing / CI Signals</p>
              <p className="mt-2 text-3xl font-black text-violet-200">{summary.ciOrTestingCoveragePercent ?? 0}%</p>
              <p className="mt-1 text-xs text-slate-400">Detected `.github`, tests, or Docker manifests</p>
            </article>
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Activity Index (Internal)</p>
              <p className="mt-2 text-3xl font-black text-amber-200">{summary.engineeringActivityScore ?? 0}%</p>
              <p className="mt-1 text-xs text-slate-400">Excludes vanity stars/follower counts</p>
            </article>
          </div>

          {/* Language Distribution & Skill Evidence */}
          <div className="grid gap-6 lg:grid-cols-2">
            <article className="premium-card p-6 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Code2 className="h-5 w-5 text-cyan-300" /> Language Distribution
              </h3>
              {languages.length ? (
                <div className="space-y-4">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height={176} minWidth={240}>
                      <BarChart data={languages.slice(0, 6)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <XAxis dataKey="language" stroke="#94a3b8" fontSize={10} />
                        <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={10} />
                        <Tooltip
                          contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "10px", fontSize: "11px" }}
                        />
                        <Bar dataKey="sharePercent" name="Share (%)" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2.5">
                    {languages.map((lang) => (
                      <div key={lang.language} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-200">{lang.language}</span>
                          <span className="text-slate-400">{lang.sharePercent}% ({lang.reposCount} repos)</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400" style={{ width: `${Math.max(4, lang.sharePercent)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400">No programming language metadata observed across public repositories.</p>
              )}
            </article>

            <article className="premium-card p-6 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-300" /> Extracted Skill Evidence ({skills.length})
              </h3>
              {skills.length ? (
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {skills.slice(0, 30).map((item, idx) => (
                    <div key={`${item.skill}-${item.repository}-${idx}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-cyan-200">{item.skill}</span>
                        <span className="text-slate-400 ml-2">via {item.evidenceType} in {item.repository}</span>
                      </div>
                      <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                        {item.confidence}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No canonical technical skills matched in repository metadata.</p>
              )}
            </article>
          </div>

          {/* Repositories List */}
          <article className="premium-card p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-cyan-300" /> Public Repositories ({repos.length})
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {repos.map((repo) => (
                <div key={repo.fullName} className="rounded-xl border border-white/10 bg-slate-900/50 p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-cyan-200 hover:underline inline-flex items-center gap-1"
                      >
                        {repo.name} <ExternalLink className="h-3 w-3" />
                      </a>
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">
                        {repo.category} {repo.language ? `• ${repo.language}` : ""} {repo.fork ? "• Fork" : ""} {repo.archived ? "• Archived" : ""}
                      </p>
                    </div>
                    <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                      Role Fit: {repo.relevanceToTargetRole ?? 0}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{repo.description || "No repository description provided."}</p>
                  <div className="flex flex-wrap gap-2 text-[10px] pt-1">
                    <span className={`rounded px-2 py-0.5 border ${repo.hasReadme ? "border-emerald-400/30 text-emerald-200 bg-emerald-500/10" : "border-white/10 text-slate-400"}`}>
                      {repo.hasReadme ? "README Present" : "README Missing/Not Inspected"}
                    </span>
                    <span className={`rounded px-2 py-0.5 border ${repo.hasTestsOrCi ? "border-emerald-400/30 text-emerald-200 bg-emerald-500/10" : "border-white/10 text-slate-400"}`}>
                      {repo.hasTestsOrCi ? "CI / Tests Detected" : "No Root CI/Tests"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* AI Commentary */}
          <article className="premium-card p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-300" /> Generative AI Portfolio Review
            </h3>
            {ai.available ? (
              <div className="space-y-4 text-sm text-slate-200">
                {!!ai.project_summaries?.length && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {ai.project_summaries.map((item) => (
                      <div key={item.repository} className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <p className="font-bold text-cyan-200">{item.repository}</p>
                        <p className="mt-1 text-xs text-slate-300">{item.summary}</p>
                        {item.relevance && <p className="mt-1 text-[11px] text-slate-400">Relevance: {item.relevance}</p>}
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-emerald-300 mb-2">Documentation & Portfolio Suggestions</p>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {[...(ai.documentation_suggestions || []), ...(ai.portfolio_recommendations || [])].map((rec, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300 mt-0.5 flex-shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-cyan-300 mb-2">Observed Gaps</p>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {(ai.strengths_and_gaps?.gaps || []).map((gap, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <AlertCircle className="h-3.5 w-3.5 text-amber-300 mt-0.5 flex-shrink-0" />
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-200">
                Deterministic metrics above are complete. Generative commentary is currently unavailable ({ai.code || "UNAVAILABLE"}: {ai.message || "Provide a valid Gemini key to enrich portfolio review."}).
              </p>
            )}
          </article>

          {/* Explicit Limitations */}
          <article className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">Methodology & Limitations</p>
            {(summary.limitations || []).map((line, i) => (
              <p key={i}>• {line}</p>
            ))}
          </article>
        </motion.div>
      )}
    </section>
  );
}
