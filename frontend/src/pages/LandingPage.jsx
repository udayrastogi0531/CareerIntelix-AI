import { Link } from "react-router-dom";
import { Monitor, Moon, Sun } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import HeroSection from "../components/landing/HeroSection";
import WorkflowStepper from "../components/landing/WorkflowStepper";
import PlatformModulesBento from "../components/landing/PlatformModulesBento";
import TruthfulFAQAndFooter from "../components/landing/TruthfulFAQAndFooter";
import { useAuth } from "../context/AuthContext";
import { useOptionalTheme } from "../context/ThemeContext";

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const themeCtx = useOptionalTheme();
  const activeTheme = themeCtx?.theme || "dark";

  const ThemeIcon = activeTheme === "light" ? Sun : activeTheme === "system" ? Monitor : Moon;

  return (
    <main className="landing-page relative min-h-screen overflow-hidden text-white">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.14),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(168,85,247,0.16),transparent_42%)]" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-5 sm:px-6 md:py-7">
        <Link to="/" aria-label="CareerIntelix AI Home" className="min-w-0 shrink">
          <BrandLogo subtitle="" />
        </Link>

        <nav aria-label="Landing Navigation" className="hidden items-center gap-6 text-xs font-medium text-slate-300 md:flex">
          <a href="#pipeline" className="transition hover:text-cyan-300">Pipeline</a>
          <a href="#modules" className="transition hover:text-cyan-300">Modules</a>
          <a href="#faq" className="transition hover:text-cyan-300">FAQ</a>
          <Link to="/privacy" className="transition hover:text-cyan-300">Privacy</Link>
          <Link to="/terms" className="transition hover:text-cyan-300">Terms</Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {themeCtx && (
            <button
              type="button"
              onClick={themeCtx.cycleTheme}
              aria-label={`Switch theme (current ${activeTheme})`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs text-slate-200 transition hover:border-cyan-400/35 hover:bg-white/10"
            >
              <ThemeIcon className="h-4 w-4 text-cyan-300" />
              <span className="hidden capitalize sm:inline">{activeTheme}</span>
            </button>
          )}
          <Link
            to="/auth"
            className="hidden rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/35 hover:text-cyan-200 sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            to={isAuthenticated ? "/dashboard" : "/auth?mode=signup"}
            className="btn-glow shrink-0 whitespace-nowrap px-4 py-2 text-xs font-semibold sm:px-5 sm:py-2.5"
          >
            {isAuthenticated ? "Dashboard" : "Get started"}
          </Link>
        </div>
      </header>

      <HeroSection isAuthenticated={isAuthenticated} />
      <WorkflowStepper />
      <PlatformModulesBento />
      <TruthfulFAQAndFooter isAuthenticated={isAuthenticated} />
    </main>
  );
}
