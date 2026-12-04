import { BookOpen, Code2, Cpu, FileCheck2, GitBranch, Layers, Mic, Puzzle, ShieldAlert, Sparkles } from "lucide-react";

const MODULES = [
  {
    icon: FileCheck2,
    title: "Deterministic ATS & Job Match Engine",
    tag: "Reproducible",
    body: "Canonical skill dictionary matching, requirement coverage matrices, and formatting diagnostics stay consistent across repeated runs."
  },
  {
    icon: Sparkles,
    title: "Resume Studio + LaTeX Compiler",
    tag: "Anti-Fabrication",
    body: "Edit 13 structured resume sections side by side, inspect AI rewrite diffs with metric/skill fabrication flags, or compile PDFs via Tectonic."
  },
  {
    icon: GitBranch,
    title: "GitHub & LinkedIn Intelligence",
    tag: "User-Authorized",
    body: "Inspect public GitHub language distributions, README coverage, and topic breadth alongside user-supplied LinkedIn completeness checks."
  },
  {
    icon: BookOpen,
    title: "Hybrid RAG Career Coach",
    tag: "Isolated Context",
    body: "Combines curated career guides with your private uploaded knowledge chunks, strictly isolated per user account with lexical fallback."
  },
  {
    icon: Layers,
    title: "Personalized Skill Roadmap",
    tag: "Gap-Driven",
    body: "Turns unmatched JD requirements and readiness gaps into priority milestones with hours, exercises, and completion evidence notes."
  },
  {
    icon: Code2,
    title: "Built for Security & Academic Rigor",
    tag: "Auditable",
    body: "SSRF DNS pinning on URL imports, worker-isolated PDF/OCR parsing, salted SHA-256 auth tokens, and honest provider failure reporting."
  }
];

export default function PlatformModulesBento() {
  return (
    <section id="modules" className="relative z-10 mx-auto w-full max-w-7xl px-6 py-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Architecture & Capabilities</p>
          <h2 className="mt-2 font-heading text-3xl font-bold text-white sm:text-4xl">
            Deterministic Reliability Paired with Grounded Gemini AI
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-cyan-300" />
          <span>No fabricated scores when AI keys or quotas are unavailable</span>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <div key={mod.title} className="glass rounded-3xl border border-white/10 p-6 transition hover:border-cyan-400/30">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                  {mod.tag}
                </span>
              </div>
              <h3 className="mt-4 font-heading text-lg font-semibold text-white">{mod.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{mod.body}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <div className="glass rounded-3xl border border-white/10 p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Puzzle className="h-4 w-4" /> Chrome MV3 Job Extension
            </span>
            <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
              Scoped Token Auth
            </span>
          </div>
          <h3 className="mt-3 font-heading text-lg font-semibold text-white">
            Analyze Job Postings Directly in Chrome Without Leaving the Tab
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Extract the active job description on demand, compare against your saved resume in one click, inspect missing skills, save to your pipeline, or launch tailored resume editing and mock interviews immediately.
          </p>
        </div>

        <div className="glass rounded-3xl border border-white/10 p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Mic className="h-4 w-4" /> Voice &amp; Adaptive Interview Room
            </span>
            <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200">
              9 Interview Modes
            </span>
          </div>
          <h3 className="mt-3 font-heading text-lg font-semibold text-white">
            Live Transcripts, Speaking Pace, and Turn-by-Turn Feedback
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Practice behavioral STAR, technical deep-dive, system design, resume grill, or campus rounds using browser Web Speech or typed answers with transparent WPM pace and filler telemetry.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-amber-400/20 bg-amber-500/5 p-5 text-xs text-slate-300">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            <strong className="text-white">Transparency Commitment:</strong> Every ATS check, job match breakdown, and readiness index
            states clearly whether optional profile signals were included or omitted, and never invents unverified work history or outcomes.
          </p>
        </div>
      </div>
    </section>
  );
}
