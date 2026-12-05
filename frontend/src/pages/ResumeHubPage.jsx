import { Link } from "react-router-dom";

const cards = [
  {
    title: "AI Resume Studio",
    description: "Overleaf-style split editor with live Tectonic PDF preview, design controls, and ATS diagnostics.",
    to: "/builder",
    cta: "Open Studio"
  },
  {
    title: "Upload & OCR Resume",
    description: "Safely upload a PDF or DOCX, inspect the original PDF and extracted fields, then Create, Merge, or Replace.",
    to: "/resume-upload",
    cta: "Upload Resume"
  },
  {
    title: "LaTeX Source Studio",
    description: "Edit raw LaTeX source with syntax highlighting, live compiled PDF preview, versions, and AI diffs.",
    to: "/latex",
    cta: "Open LaTeX Studio"
  },
  {
    title: "Templates",
    description: "Preview real Tectonic PDF templates and launch directly into the Studio.",
    to: "/templates",
    cta: "Browse Templates"
  },
  {
    title: "ATS Analysis",
    description: "Run deterministic ATS checks and inspect score breakdown, evidence, and keyword gaps.",
    to: "/ats",
    cta: "Analyze Resume"
  }
];

export default function ResumeHubPage() {
  return (
    <section className="min-h-[calc(100vh-130px)] text-white">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Resume Module</p>
        <h1 className="mt-2 text-4xl font-extrabold">Resume Workspace</h1>
        <p className="mt-2 text-slate-300">Create, upload, style, and analyze your resume from one place.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {cards.map((card) => (
          <article key={card.title} className="premium-card">
            <h2 className="text-2xl font-bold text-cyan-100">{card.title}</h2>
            <p className="mt-3 text-slate-300">{card.description}</p>
            <Link to={card.to} className="btn-glow mt-5 inline-block">
              {card.cta}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
