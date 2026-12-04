import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileSearch,
  Gauge,
  Mic,
  Puzzle,
  ShieldCheck,
  Sparkles
} from "lucide-react";

const SAMPLE_TABS = [
  {
    id: "ats",
    label: "Deterministic ATS",
    icon: FileCheck2,
    badge: "Sample Preview · Reproducible Engine",
    heading: "Resume Section & Keyword Diagnostics",
    scoreLabel: "Sample Heuristic Compatibility",
    scoreValue: "84 / 100",
    metrics: [
      { label: "Impact Verbs", value: "Strong (9 / 11 bullets)" },
      { label: "Detected Skills", value: "React, Node.js, MongoDB, Docker" },
      { label: "Formatting Flags", value: "0 blocking tables detected" }
    ],
    note: "Scores are deterministic rule evaluations — identical resume text yields identical scoring."
  },
  {
    id: "job",
    label: "JD Match Matrix",
    icon: FileSearch,
    badge: "Sample Preview · Requirement Matrix",
    heading: "Target Role: Backend Software Engineer",
    scoreLabel: "Sample Requirement Match",
    scoreValue: "78%",
    metrics: [
      { label: "Met Requirements", value: "REST APIs, MongoDB indexing, JWT Auth" },
      { label: "Skill Gaps Highlighted", value: "Redis caching, Kubernetes deployment" },
      { label: "Anti-Fabrication Gate", value: "Warnings flag unverified additions" }
    ],
    note: "Tailoring proposals never invent employers, dates, or unsupported metrics."
  },
  {
    id: "readiness",
    label: "Career Twin",
    icon: Gauge,
    badge: "Sample Preview · Multi-Signal Index",
    heading: "Weighted Multi-Platform Readiness",
    scoreLabel: "Sample Evidence Coverage",
    scoreValue: "83% Signals Active",
    metrics: [
      { label: "Included Signals", value: "Resume ATS · GitHub API · Mock Interviews" },
      { label: "Excluded Disclosure", value: "Explicitly shows omitted optional sources" },
      { label: "Actionable Priority", value: "Close Redis gap + publish live demo" }
    ],
    note: "Preparation benchmark only — never presented as a hiring guarantee."
  },
  {
    id: "interview",
    label: "Voice Interview",
    icon: Mic,
    badge: "Sample Preview · Structured Evaluation",
    heading: "Adaptive Technical & Behavioral Round",
    scoreLabel: "Sample Rubric Score",
    scoreValue: "8.2 / 10",
    metrics: [
      { label: "Strengths Noted", value: "Clear architecture tradeoffs and latency reasoning" },
      { label: "Improvement Tip", value: "Quantify cache hit rate impact concisely" },
      { label: "Privacy Guarantee", value: "No facial, emotion, or accent scoring" }
    ],
    note: "Focuses strictly on content structure, clarity, technical depth, and relevance."
  },
  {
    id: "extension",
    label: "Chrome Extension",
    icon: Puzzle,
    badge: "Sample Preview · ActiveTab Copilot",
    heading: "One-Click Job Capture & Match Check",
    scoreLabel: "Sample Role Alignment",
    scoreValue: "76% Fit",
    metrics: [
      { label: "Detected Posting", value: "Senior Node.js Engineer · User-triggered only" },
      { label: "Missing Skills Flag", value: "Kubernetes, Terraform, GraphQL" },
      { label: "Quick Handoff", value: "Save Job · Tailor Resume · Practice Interview" }
    ],
    note: "Manifest V3 ActiveTab capture runs only on click and uses revocable scoped tokens."
  }
];

const SECURITY_PILLS = [
  "JWT Scoped Ownership",
  "Worker-Isolated OCR & LaTeX",
  "SSRF DNS Pinning",
  "Anti-Fabrication Resume Guard"
];

export default function HeroSection({ isAuthenticated }) {
  const [activeTabId, setActiveTabId] = useState("ats");
  const activeTab = SAMPLE_TABS.find((t) => t.id === activeTabId) || SAMPLE_TABS[0];

  return (
    <section className="relative z-10 mx-auto grid w-full max-w-7xl gap-12 px-6 pb-20 pt-6 lg:grid-cols-12 lg:items-center lg:pt-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="lg:col-span-6"
      >
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Your Intelligent Career Operating System</span>
        </div>

        <h1 className="font-heading text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.35rem]">
          Analyze, Tailor, and Practice with
          <span className="mt-1 block bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
            Evidence-First Career AI
          </span>
        </h1>

        <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
          CareerIntelix AI connects resume engineering, deterministic ATS &amp; job match diagnostics,
          GitHub/LinkedIn synthesis, adaptive interviews, and personalized skill roadmaps inside one unified workspace.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3.5">
          <Link
            to={isAuthenticated ? "/dashboard" : "/auth?mode=signup"}
            className="btn-glow inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
          >
            <span>{isAuthenticated ? "Open Command Center" : "Launch Free Workspace"}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#pipeline"
            className="inline-flex items-center gap-2 rounded-3xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10"
          >
            Explore Workflow
          </a>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {SECURITY_PILLS.map((pill) => (
            <span
              key={pill}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-300"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {pill}
            </span>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="lg:col-span-6"
      >
        <div className="glass rounded-3xl border border-cyan-400/20 p-5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              {activeTab.badge}
            </span>
            <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
              Illustrative Sample Output
            </span>
          </div>

          <div role="tablist" className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
            {SAMPLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTabId(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? "bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/40"
                      : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">{activeTab.scoreLabel}</p>
                <h2 className="mt-0.5 font-heading text-base font-semibold text-white">{activeTab.heading}</h2>
              </div>
              <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-right">
                <span className="font-heading text-lg font-bold text-cyan-200">{activeTab.scoreValue}</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {activeTab.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-1.5 font-medium text-slate-300">
                    <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
                    {metric.label}
                  </span>
                  <span className="text-slate-100">{metric.value}</span>
                </div>
              ))}
            </div>

            <p className="mt-3 text-[11px] text-slate-400">{activeTab.note}</p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
