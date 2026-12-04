import { useState } from "react";
import { Briefcase, Compass, FileCode2, GitBranch, Map, Mic } from "lucide-react";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Ingest Resume & Public Profiles",
    icon: GitBranch,
    detail: "Upload PDF/DOCX resumes with automatic OCR fallback, sync public GitHub repository metrics, and audit user-supplied LinkedIn sections cleanly.",
    output: "Structured Resume Schema + Multiplatform Snapshots"
  },
  {
    step: "02",
    title: "Synthesize Career Twin & Readiness",
    icon: Compass,
    detail: "Aggregate resume skills, GitHub engineering signals, LinkedIn completeness, and interview scores into an inspectable readiness baseline.",
    output: "Weighted Readiness Index + Disclosed Evidence Gaps"
  },
  {
    step: "03",
    title: "Analyze Job Descriptions & Match Gaps",
    icon: Briefcase,
    detail: "Paste a JD or import a safe public URL to compute deterministic requirement coverage, missing critical skills, and matching evidence.",
    output: "Deterministic Requirement Matrix + Priority Skills"
  },
  {
    step: "04",
    title: "Tailor Resume Safely (JSON & LaTeX)",
    icon: FileCode2,
    detail: "Review line-level AI rewrite diffs with anti-fabrication warnings before accepting changes, or compile clean PDFs in LaTeX Studio via Tectonic.",
    output: "Versioned Resume Snapshot + ATS-Clean Export"
  },
  {
    step: "05",
    title: "Practice Interviews & RAG Coaching",
    icon: Mic,
    detail: "Run technical, behavioral, resume, or JD-targeted mock interview rounds and query a grounded Career Coach over your saved documents.",
    output: "Question-by-Question Rubric + Grounded Coach Actions"
  },
  {
    step: "06",
    title: "Execute Roadmap & Track Pipeline",
    icon: Map,
    detail: "Follow milestone checklists built directly from job gaps and manage saved applications across Saved -> Applied -> Interview -> Offer stages.",
    output: "Auditable Skill Progress + Application Pipeline"
  }
];

export default function WorkflowStepper() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = PIPELINE_STEPS[selectedIdx];
  const CurrentIcon = current.icon;

  return (
    <section id="pipeline" className="relative z-10 mx-auto w-full max-w-7xl px-6 py-16">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Continuous Pipeline</p>
        <h2 className="mt-2 font-heading text-3xl font-bold text-white sm:text-4xl">
          From Scattered Documents to an End-to-End Job-to-Offer Loop
        </h2>
        <p className="mt-3 text-sm text-slate-300">
          Each module writes back into your persistent CareerIntelix AI workspace so scores, resumes, interviews, and roadmaps stay synchronized.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-7">
          {PIPELINE_STEPS.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === selectedIdx;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-cyan-400/50 bg-cyan-500/10 ring-1 ring-cyan-400/30"
                    : "border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wider text-cyan-300">STEP {item.step}</span>
                  <Icon className="h-4 w-4 text-cyan-300" />
                </div>
                <p className="mt-2 font-heading text-sm font-semibold text-white">{item.title}</p>
              </button>
            );
          })}
        </div>

        <div className="glass flex flex-col justify-between rounded-3xl border border-white/15 p-6 lg:col-span-5">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-200">
              <CurrentIcon className="h-5 w-5" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-cyan-300">Stage {current.step}</p>
            <h3 className="mt-1 font-heading text-xl font-bold text-white">{current.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{current.detail}</p>
          </div>
          <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-xs">
            <span className="block font-semibold uppercase tracking-wider text-emerald-300">Verified Output Artifact</span>
            <span className="mt-1 block text-slate-100">{current.output}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
