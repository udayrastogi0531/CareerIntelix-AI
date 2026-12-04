import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ExternalLink, GitBranch, MapPin } from "lucide-react";
import { api } from "../api/client";
import BrandLogo from "../components/BrandLogo";

const THEME_BG = {
  cyber: "from-slate-950 via-slate-900 to-cyan-950 text-slate-100",
  emerald: "from-slate-950 via-emerald-950/75 to-slate-900 text-slate-100",
  indigo: "from-slate-950 via-indigo-950 to-slate-900 text-slate-100",
  minimal: "from-slate-50 via-white to-slate-100 text-slate-900"
};

const safeHref = (url) => (/^https?:\/\//i.test(String(url || "").trim()) ? url : null);

export default function PublicPortfolioPage() {
  const { slug } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    api
      .get(`/portfolio/public/${encodeURIComponent(slug || "")}`)
      .then(({ data }) => {
        if (active) setPortfolio(data?.portfolio || null);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Loading portfolio showcase...
      </main>
    );
  }

  if (notFound || !portfolio) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-white">
        <BrandLogo />
        <h1 className="mt-6 font-heading text-2xl font-bold">Portfolio Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          This CareerIntelix AI portfolio URL is unpublished or does not exist.
        </p>
        <Link to="/" className="btn-glow mt-6 px-5 py-2.5 text-xs font-semibold">
          Explore CareerIntelix AI
        </Link>
      </main>
    );
  }

  const isLight = portfolio.theme === "minimal";
  const bgClass = THEME_BG[portfolio.theme] || THEME_BG.cyber;

  return (
    <main className={`min-h-screen bg-gradient-to-br ${bgClass} px-6 py-12`}>
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="space-y-3 border-b border-current/15 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-heading text-4xl font-extrabold">{portfolio.displayName}</h1>
            <Link to="/" className="text-xs font-medium opacity-70 hover:opacity-100">
              Built with CareerIntelix AI
            </Link>
          </div>
          {portfolio.headline && <p className="text-lg opacity-85">{portfolio.headline}</p>}
          <div className="flex flex-wrap gap-4 text-xs opacity-75">
            {portfolio.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {portfolio.location}
              </span>
            )}
            {portfolio.publicEmail && <span>{portfolio.publicEmail}</span>}
          </div>
          {portfolio.bio && <p className="pt-2 text-sm leading-relaxed opacity-85">{portfolio.bio}</p>}
        </header>

        {portfolio.skills?.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest opacity-70">Core Skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {portfolio.skills.map((skill) => (
                <span
                  key={skill}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    isLight ? "border-slate-300 bg-white text-slate-800" : "border-white/15 bg-white/5 text-slate-100"
                  }`}
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {portfolio.projects?.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest opacity-70">Selected Projects</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {portfolio.projects.map((proj, idx) => {
                const href = safeHref(proj.url);
                return (
                  <div
                    key={`${proj.title}-${idx}`}
                    className={`rounded-2xl border p-5 ${
                      isLight ? "border-slate-200 bg-white shadow-sm" : "border-white/10 bg-white/5"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading text-base font-bold">{proj.title}</h3>
                      {href && (
                        <a href={href} target="_blank" rel="noreferrer" aria-label={proj.title}>
                          <ExternalLink className="h-4 w-4 opacity-70 hover:opacity-100" />
                        </a>
                      )}
                    </div>
                    {proj.summary && <p className="mt-2 text-sm opacity-80">{proj.summary}</p>}
                    {proj.techStack?.length > 0 && (
                      <p className="mt-3 text-xs opacity-65">{proj.techStack.join(" · ")}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {portfolio.githubSummary?.username && (
          <section className={`rounded-2xl border p-5 ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-white/5"}`}>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <GitBranch className="h-4 w-4" />
              GitHub @{portfolio.githubSummary.username} · {portfolio.githubSummary.publicRepos} public repositories
            </p>
            {portfolio.githubSummary.topLanguages?.length > 0 && (
              <p className="mt-1 text-xs opacity-75">
                Primary languages: {portfolio.githubSummary.topLanguages.join(", ")}
              </p>
            )}
          </section>
        )}

        {portfolio.links?.length > 0 && (
          <section className="flex flex-wrap gap-3 pt-2">
            {portfolio.links.map((link, idx) => {
              const href = safeHref(link.url);
              if (!href) return null;
              return (
                <a
                  key={`${link.label}-${idx}`}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                    isLight ? "border-slate-300 bg-white text-slate-800" : "border-white/15 bg-white/5 text-cyan-200"
                  }`}
                >
                  {link.label || "Link"} <ExternalLink className="h-3 w-3" />
                </a>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
