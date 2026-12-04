import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Copy, Check } from "lucide-react";
import BrandLogo from "../BrandLogo";

const FAQS = [
  {
    q: "Does CareerIntelix AI invent skills or numbers when rewriting my resume?",
    a: "No. Copilot suggestions pass through an anti-fabrication check that flags any newly introduced skill names or numeric metrics not present in your existing resume so you review every change before applying."
  },
  {
    q: "How are ATS and Career Readiness scores calculated?",
    a: "Core ATS scoring, requirement matrices, and Readiness dimensions use deterministic rule engines so identical inputs always yield the same breakdown. Gemini AI is layered on top for explanations and rewrite proposals."
  },
  {
    q: "Does the platform scrape LinkedIn or auto-apply to jobs?",
    a: "No. CareerIntelix AI never scrapes restricted pages or auto-submits applications. GitHub uses public APIs, and LinkedIn analysis processes only text or structured exports you authorize."
  },
  {
    q: "Can I export or permanently delete my workspace data?",
    a: "Yes. From Profile & Privacy Settings you can delete your account and trigger cascade cleanup across resumes, roadmaps, coach messages, knowledge chunks, interviews, and applications."
  }
];

export default function TruthfulFAQAndFooter({ isAuthenticated }) {
  const [openIdx, setOpenIdx] = useState(0);
  const [copiedNote, setCopiedNote] = useState(false);

  const handleCopyProjectTitle = async () => {
    try {
      await navigator.clipboard.writeText(
        "CareerIntelix AI: An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development."
      );
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 2000);
    } catch {
      // Clipboard unavailable in headless/non-HTTPS environments
    }
  };

  return (
    <>
      <section id="faq" className="relative z-10 mx-auto w-full max-w-5xl px-6 py-16">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Questions & Transparency</p>
          <h2 className="mt-2 font-heading text-3xl font-bold text-white">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="glass overflow-hidden rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-heading text-sm font-semibold text-white">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-cyan-300 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-white/10 bg-slate-950/40 px-5 py-4 text-sm leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 glass flex flex-col items-center justify-between gap-6 rounded-3xl border border-cyan-400/25 p-8 text-center md:flex-row md:text-left">
          <div>
            <h3 className="font-heading text-2xl font-bold text-white">Ready to build your Career Operating System?</h3>
            <p className="mt-1 text-sm text-slate-300">
              Start with your existing resume or paste a target job description in minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={isAuthenticated ? "/dashboard" : "/auth?mode=signup"} className="btn-glow px-6 py-3 text-sm font-semibold">
              {isAuthenticated ? "Go to Dashboard" : "Create Free Account"}
            </Link>
            <button
              type="button"
              onClick={handleCopyProjectTitle}
              className="inline-flex items-center gap-1.5 rounded-3xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              {copiedNote ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedNote ? "Academic Citation Copied" : "Copy Citation"}</span>
            </button>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 bg-slate-950/75 px-6 py-12">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-400">
              CareerIntelix AI — An Integrated Generative AI Framework for Multiplatform Professional Profile Analysis, Career Readiness Assessment, and Personalized Skill Development.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs sm:grid-cols-3 md:col-span-7">
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-slate-200">Platform</p>
              <a href="#pipeline" className="block text-slate-400 hover:text-cyan-300">Job-to-Offer Pipeline</a>
              <a href="#modules" className="block text-slate-400 hover:text-cyan-300">Core Capabilities</a>
              <a href="#faq" className="block text-slate-400 hover:text-cyan-300">Transparency FAQ</a>
            </div>
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-slate-200">Workspace</p>
              <Link to="/auth" className="block text-slate-400 hover:text-cyan-300">Sign In</Link>
              <Link to="/auth?mode=signup" className="block text-slate-400 hover:text-cyan-300">Create Account</Link>
              <Link to="/dashboard" className="block text-slate-400 hover:text-cyan-300">Command Center</Link>
            </div>
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-slate-200">Trust &amp; Legal</p>
              <Link to="/privacy" className="block text-slate-400 hover:text-cyan-300">Privacy Policy</Link>
              <Link to="/terms" className="block text-slate-400 hover:text-cyan-300">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
