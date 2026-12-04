import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Globe, Lock, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";

const THEMES = [
  { id: "cyber", label: "Cyber Navy", bg: "from-slate-950 via-slate-900 to-cyan-950", badge: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30" },
  { id: "emerald", label: "Emerald Slate", bg: "from-slate-950 via-emerald-950/70 to-slate-900", badge: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30" },
  { id: "indigo", label: "Indigo Pro", bg: "from-slate-950 via-indigo-950 to-slate-900", badge: "bg-indigo-500/15 text-indigo-200 border-indigo-400/30" },
  { id: "minimal", label: "Clean Paper", bg: "from-white to-slate-100 text-slate-900", badge: "bg-slate-200 text-slate-800 border-slate-300" }
];

export default function PortfolioStudioPage() {
  const [portfolio, setPortfolio] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/portfolio/me"),
      api.get("/resumes").catch(() => ({ data: { resumes: [] } }))
    ])
      .then(([portRes, resRes]) => {
        if (!active) return;
        setPortfolio(portRes.data?.portfolio || null);
        const resList = resRes.data?.resumes || [];
        setResumes(resList);
        if (resList[0]?._id) setSelectedResumeId(resList[0]._id);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load Portfolio Studio");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    if (!portfolio) return;
    setSaving(true);
    setError("");
    try {
      const { data } = await api.put("/portfolio/me", portfolio);
      setPortfolio(data.portfolio);
      toast.success("Portfolio settings saved");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save portfolio");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncFromResume = async () => {
    setSyncing(true);
    setError("");
    try {
      const { data } = await api.post("/portfolio/sync", {
        resumeId: selectedResumeId || undefined
      });
      setPortfolio(data.portfolio);
      toast.success("Synced projects, skills, and GitHub summary into portfolio");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to sync resume data");
    } finally {
      setSyncing(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!portfolio) return;
    const nextPublished = !portfolio.published;
    try {
      const { data } = await api.post("/portfolio/publish", { published: nextPublished });
      setPortfolio(data.portfolio);
      toast.success(nextPublished ? "Portfolio published publicly!" : "Portfolio unpublished");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update publish status");
    }
  };

  const publicUrl = portfolio?.slug ? `${window.location.origin}/u/${portfolio.slug}` : "";

  const handleCopyUrl = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.info(publicUrl);
    }
  };

  if (loading) return <LoadingSkeleton lines={6} />;

  const themeObj = THEMES.find((t) => t.id === portfolio?.theme) || THEMES[0];
  const isLightTheme = portfolio?.theme === "minimal";

  return (
    <div className="space-y-6 pb-10">
      <section className="glass flex flex-col justify-between gap-4 rounded-3xl border border-cyan-400/20 p-6 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Public Showcase Hosting</p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-white sm:text-3xl">Portfolio Studio</h1>
          <p className="mt-1 text-sm text-slate-300">
            Curate approved resume projects &amp; GitHub highlights into a hosted showcase at <code className="text-cyan-200">/u/{portfolio?.slug || "slug"}</code>. Email &amp; phone stay hidden unless explicitly enabled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleTogglePublish}
            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold transition ${
              portfolio?.published
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border-amber-400/40 bg-amber-500/15 text-amber-200"
            }`}
          >
            {portfolio?.published ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {portfolio?.published ? "Published (Click to Unpublish)" : "Draft (Click to Publish)"}
          </button>

          {portfolio?.published && (
            <a
              href={`/u/${portfolio.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View Live
            </a>
          )}
        </div>
      </section>

      <ErrorBanner message={error} />

      {portfolio && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="glass rounded-3xl border border-white/10 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-semibold text-white">Sync From Workspace</h2>
                <button
                  type="button"
                  onClick={handleSyncFromResume}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? "Syncing..." : "Sync Resume & GitHub"}
                </button>
              </div>
              {resumes.length > 0 && (
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="!rounded-xl !py-2 text-xs"
                >
                  {resumes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.title || "Untitled Resume"}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="glass rounded-3xl border border-white/10 p-5 space-y-4 text-xs">
              <h2 className="font-heading text-sm font-semibold text-white">Identity &amp; URL Slug</h2>
              <div>
                <label className="mb-1 block text-slate-300">Public Slug (/u/your-slug)</label>
                <div className="flex gap-2">
                  <input
                    value={portfolio.slug || ""}
                    onChange={(e) => setPortfolio((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="your-name"
                    className="!rounded-xl !py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    aria-label="Copy public link"
                    className="shrink-0 rounded-xl border border-white/15 bg-white/5 px-3 text-slate-200 hover:bg-white/10"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-slate-300">Display Name</label>
                <input
                  value={portfolio.displayName || ""}
                  onChange={(e) => setPortfolio((p) => ({ ...p, displayName: e.target.value }))}
                  className="!rounded-xl !py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-300">Headline</label>
                <input
                  value={portfolio.headline || ""}
                  onChange={(e) => setPortfolio((p) => ({ ...p, headline: e.target.value }))}
                  className="!rounded-xl !py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-300">Bio / Overview</label>
                <textarea
                  rows={3}
                  value={portfolio.bio || ""}
                  onChange={(e) => setPortfolio((p) => ({ ...p, bio: e.target.value }))}
                  className="!rounded-xl !py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-300">Portfolio Theme</label>
                <div className="grid grid-cols-2 gap-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPortfolio((p) => ({ ...p, theme: t.id }))}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                        portfolio.theme === t.id
                          ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-3">
                <p className="flex items-center gap-1.5 font-semibold text-emerald-200">
                  <ShieldCheck className="h-4 w-4" /> Public Privacy Controls
                </p>
                <label className="flex items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(portfolio.showProjects)}
                    onChange={(e) => setPortfolio((p) => ({ ...p, showProjects: e.target.checked }))}
                    className="!w-auto"
                  />
                  Show Projects
                </label>
                <label className="flex items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(portfolio.showSkills)}
                    onChange={(e) => setPortfolio((p) => ({ ...p, showSkills: e.target.checked }))}
                    className="!w-auto"
                  />
                  Show Skills
                </label>
                <label className="flex items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(portfolio.showEmail)}
                    onChange={(e) => setPortfolio((p) => ({ ...p, showEmail: e.target.checked }))}
                    className="!w-auto"
                  />
                  Opt-in: Display Contact Email Publicly
                </label>
                {portfolio.showEmail && (
                  <input
                    type="email"
                    placeholder="Optional public contact email"
                    value={portfolio.publicEmail || ""}
                    onChange={(e) => setPortfolio((p) => ({ ...p, publicEmail: e.target.value }))}
                    className="!rounded-xl !py-1.5 text-xs"
                  />
                )}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="btn-glow inline-flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving Portfolio..." : "Save Portfolio Configuration"}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className={`rounded-3xl border border-white/15 bg-gradient-to-br ${themeObj.bg} p-7 shadow-2xl`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-current/10 pb-4">
                <span className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${themeObj.badge}`}>
                  Live Portfolio Preview · /u/{portfolio.slug}
                </span>
                <span className="text-[11px] opacity-70">
                  {portfolio.published ? "Publicly Visible" : "Private Draft"}
                </span>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <h2 className="font-heading text-3xl font-extrabold">{portfolio.displayName || "Your Name"}</h2>
                  {portfolio.headline && <p className="mt-1 text-base opacity-85">{portfolio.headline}</p>}
                  {portfolio.bio && <p className="mt-3 text-sm leading-relaxed opacity-80">{portfolio.bio}</p>}
                  {portfolio.showEmail && portfolio.publicEmail && (
                    <p className="mt-2 text-xs font-medium opacity-90">{portfolio.publicEmail}</p>
                  )}
                </div>

                {portfolio.showSkills && portfolio.skills?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider opacity-70">Skills</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {portfolio.skills.slice(0, 18).map((skill) => (
                        <span
                          key={skill}
                          className={`rounded-full border px-3 py-1 text-xs font-medium ${
                            isLightTheme ? "border-slate-300 bg-white text-slate-800" : "border-white/15 bg-white/5 text-slate-100"
                          }`}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {portfolio.showProjects && portfolio.projects?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider opacity-70">Featured Projects</h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {portfolio.projects.map((proj, idx) => (
                        <div
                          key={`${proj.title}-${idx}`}
                          className={`rounded-2xl border p-4 ${
                            isLightTheme ? "border-slate-200 bg-white/90" : "border-white/10 bg-white/5"
                          }`}
                        >
                          <p className="font-heading text-sm font-bold">{proj.title || "Project"}</p>
                          {proj.summary && <p className="mt-1 text-xs opacity-80">{proj.summary}</p>}
                          {proj.techStack?.length > 0 && (
                            <p className="mt-2 text-[11px] opacity-65">{proj.techStack.join(" · ")}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
