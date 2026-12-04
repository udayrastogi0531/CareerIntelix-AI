import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GitBranch,
  Layers,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Target,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import SectionHeader from "../components/SectionHeader";

export default function ProfessionalIntelligencePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingSkill, setTogglingSkill] = useState("");
  const [skillFilter, setSkillFilter] = useState("all");
  const [noteLabel, setNoteLabel] = useState("");
  const [noteValue, setNoteValue] = useState("");
  const [simAddGithub, setSimAddGithub] = useState(false);
  const [simAddInterview, setSimAddInterview] = useState(false);
  const [simCloseSkillsCount, setSimCloseSkillsCount] = useState(0);

  const loadIntelligence = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/intelligence/profile");
      setData(res.data.intelligence || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load unified professional intelligence");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntelligence();
  }, []);

  const toggleConfirmSkill = async (skill, currentState) => {
    setTogglingSkill(skill);
    try {
      await api.post("/intelligence/confirm-skill", { skill, confirmed: !currentState });
      await loadIntelligence();
      toast.success(`${skill} confirmation updated`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update skill confirmation");
    } finally {
      setTogglingSkill("");
    }
  };

  const graph = useMemo(() => data?.canonicalSkillGraph || [], [data]);
  const summary = data?.summary || {};
  const alignment = data?.targetAlignment || {};
  const suggestions = data?.reviewSuggestions || [];
  const timeline = data?.timeline || [];
  const memoryNotes = data?.memoryNotes || [];

  const filteredGraph = useMemo(() => {
    if (skillFilter === "multi") return graph.filter((s) => s.evidenceStrength === "multi-source-evidenced");
    if (skillFilter === "backed") return graph.filter((s) => ["multi-source-evidenced", "project-or-practice-backed"].includes(s.evidenceStrength));
    if (skillFilter === "declared") return graph.filter((s) => s.evidenceStrength === "self-declared" || s.evidenceStrength === "single-source-reported");
    return graph;
  }, [graph, skillFilter]);

  const baseCoverage = Number(alignment.coveragePercent ?? 0);
  const simulatedBoost =
    (simAddGithub && !data?.sourcesDetail?.github ? 12 : 0) +
    (simAddInterview ? 10 : 0) +
    Number(simCloseSkillsCount || 0) * 6;
  const simulatedScore = Math.min(100, baseCoverage + simulatedBoost);

  const handleSaveMemoryNote = async (e) => {
    e.preventDefault();
    if (!noteLabel.trim() || !noteValue.trim()) return;
    try {
      const nextNotes = [...memoryNotes.map((n) => ({ label: n.label, value: n.value })), { label: noteLabel.trim(), value: noteValue.trim() }];
      await api.put("/intelligence/memory", { memoryNotes: nextNotes });
      setNoteLabel("");
      setNoteValue("");
      toast.success("Career Twin memory saved");
      await loadIntelligence();
    } catch {
      toast.error("Failed to save Career Twin note");
    }
  };

  const handleRemoveNote = async (idx) => {
    try {
      const nextNotes = memoryNotes.filter((_, i) => i !== idx).map((n) => ({ label: n.label, value: n.value }));
      await api.put("/intelligence/memory", { memoryNotes: nextNotes });
      await loadIntelligence();
    } catch {
      toast.error("Unable to delete note");
    }
  };

  const handleSuppressSkill = async (skill) => {
    try {
      await api.put("/intelligence/memory", { suppressSkill: skill });
      toast.info(`Hidden "${skill}" from Career Twin graph`);
      await loadIntelligence();
    } catch {
      toast.error("Unable to suppress skill");
    }
  };

  const handleResetMemory = async () => {
    try {
      await api.delete("/intelligence/memory?scope=all");
      toast.success("Career Twin custom memory & overrides reset");
      await loadIntelligence();
    } catch {
      toast.error("Failed to reset Career Twin memory");
    }
  };

  const handleExportTwin = async () => {
    try {
      const res = await api.get("/intelligence/export");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "careerintelix-career-twin.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Exported Career Twin JSON snapshot");
    } catch {
      toast.error("Unable to export Career Twin");
    }
  };

  return (
    <section className="min-h-[calc(100vh-130px)] text-white max-w-6xl mx-auto py-4 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          eyebrow="CareerIntelix Career Twin"
          title="Unified Professional Intelligence"
          subtitle="Synthesizes Resume, GitHub, LinkedIn, Interviews, and Learning progress into a traceable Canonical Skill Graph."
          className="mb-0"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportTwin}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <Download className="h-3.5 w-3.5" /> Export Twin JSON
          </button>
          <button
            type="button"
            onClick={handleResetMemory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Overrides
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading && <LoadingSkeleton rows={5} />}

      {!loading && data && (
        <>
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 px-4 py-3 text-xs text-cyan-100">
            {data.evidenceCoverageNote}
          </div>

          {/* Connected Source Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <article className="premium-card p-5 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-cyan-300" /> Resume Source
                </p>
                <p className="mt-2 text-lg font-bold text-white">
                  {data.sourcesDetail?.resume?.title || "Not uploaded yet"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {summary.primaryResumeSkillsCount || 0} extracted skill(s)
                </p>
              </div>
              <Link to="/builder" className="text-xs font-bold text-cyan-300 hover:underline">
                Manage Resume →
              </Link>
            </article>

            <article className="premium-card p-5 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <GitBranch className="h-4 w-4 text-emerald-300" /> GitHub Source
                </p>
                <p className="mt-2 text-lg font-bold text-white">
                  {data.sourcesDetail?.github ? `@${data.sourcesDetail.github.username}` : "Optional — Not linked"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {data.sourcesDetail?.github
                    ? `${data.sourcesDetail.github.analyzedReposCount} public repos analyzed • Docs ${data.sourcesDetail.github.documentationScore}%`
                    : "Link public repositories for code-backed skill evidence."}
                </p>
              </div>
              <Link to="/github" className="text-xs font-bold text-emerald-300 hover:underline">
                {data.sourcesDetail?.github ? "Open GitHub Analyzer →" : "Analyze GitHub →"}
              </Link>
            </article>

            <article className="premium-card p-5 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-violet-300" /> LinkedIn Source
                </p>
                <p className="mt-2 text-lg font-bold text-white">
                  {data.sourcesDetail?.linkedin ? "Authorized Import Active" : "Optional — Not imported"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {data.sourcesDetail?.linkedin
                    ? `Internal Completeness: ${data.sourcesDetail.linkedin.internalCompletenessScore}%`
                    : "Upload your LinkedIn PDF export or paste profile text."}
                </p>
              </div>
              <Link to="/linkedin" className="text-xs font-bold text-violet-300 hover:underline">
                {data.sourcesDetail?.linkedin ? "Open LinkedIn Analyzer →" : "Import LinkedIn PDF →"}
              </Link>
            </article>
          </div>

          {/* Summary & Alignment */}
          <div className="grid gap-6 lg:grid-cols-2">
            <article className="premium-card p-6 space-y-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Target className="h-5 w-5 text-cyan-300" /> Target Role Alignment
              </h2>
              {alignment.coveragePercent != null ? (
                <>
                  <p className="text-3xl font-black text-cyan-200">{alignment.coveragePercent}%</p>
                  <p className="text-xs text-slate-400">Target: {alignment.targetRole}</p>
                  <div className="space-y-2 pt-2 text-xs">
                    <p className="text-emerald-300 font-semibold">
                      Matched ({alignment.requiredSkillsMatched?.length || 0}):{" "}
                      {(alignment.requiredSkillsMatched || []).join(", ") || "None"}
                    </p>
                    <p className="text-amber-300 font-semibold">
                      Missing ({alignment.requiredSkillsMissing?.length || 0}):{" "}
                      {(alignment.requiredSkillsMissing || []).join(", ") || "None"}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">
                  Add target roles in Onboarding/Profile or save a Job Description to view unified role coverage.
                </p>
              )}
            </article>

            <article className="premium-card p-6 space-y-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-300" /> Cross-Platform Consistency Notes
              </h2>
              {suggestions.length ? (
                <ul className="space-y-2 text-xs text-slate-300">
                  {suggestions.map((s, idx) => (
                    <li key={idx} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      {s.message}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">
                  No inconsistencies flagged across your currently connected sources.
                </p>
              )}
            </article>
          </div>

          {/* Canonical Skill Graph */}
          <article className="premium-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-300" /> Canonical Skill Graph ({graph.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Every skill retains source provenance. Observed presence never auto-certifies production mastery.
                </p>
              </div>
              <span className="text-xs text-cyan-200 font-semibold">
                {summary.multiSourceCount || 0} multi-source skill(s)
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: "all", label: `All (${graph.length})` },
                { id: "multi", label: "Multi-Source" },
                { id: "backed", label: "Project/Practice Backed" },
                { id: "declared", label: "Declared / Single Source" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSkillFilter(tab.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    skillFilter === tab.id
                      ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {!filteredGraph.length ? (
              <EmptyState
                icon={ShieldCheck}
                title="No matching skills in this filter"
                description="Build or upload a resume, analyze GitHub repositories, or switch filter tabs to view skills."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredGraph.map((entry) => (
                  <div key={entry.skill} className="rounded-xl border border-white/10 bg-slate-900/50 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-white">{entry.skill}</span>
                        <span className="ml-2 text-[10px] uppercase text-slate-400">{entry.category}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={togglingSkill === entry.skill}
                          onClick={() => toggleConfirmSkill(entry.skill, entry.userConfirmed)}
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                            entry.userConfirmed
                              ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                              : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {entry.userConfirmed ? "✓ User Confirmed" : "Confirm Skill"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSuppressSkill(entry.skill)}
                          title={`Hide ${entry.skill} from Twin`}
                          aria-label={`Hide ${entry.skill}`}
                          className="rounded-full border border-white/10 p-1 text-slate-400 hover:border-rose-400/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(entry.sources || []).map((src) => (
                        <span key={src} className="rounded-md border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-200">
                          {src}
                        </span>
                      ))}
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                        {entry.evidenceStrength}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 space-y-0.5">
                      {(entry.evidenceReferences || []).slice(0, 3).map((ref, idx) => (
                        <p key={idx} className="flex items-center gap-1 truncate">
                          <CheckCircle2 className="h-3 w-3 text-emerald-300 flex-shrink-0" />
                          <span>{ref.reference}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

          <div className="grid gap-6 lg:grid-cols-12">
            <article className="premium-card p-6 space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-cyan-300" /> Readiness What-If Simulator
                </h2>
                <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-0.5 text-xs font-bold text-cyan-200">
                  Simulated: {simulatedScore}%
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Explore hypothetical alignment boosts (assumption: +12 pts for GitHub repo proof, +10 pts for mock interview benchmark, +6 pts per evidenced missing JD skill). Does not alter stored readiness scores.
              </p>
              <div className="space-y-2.5 text-xs">
                <label className="flex items-center gap-2 text-slate-200">
                  <input type="checkbox" checked={simAddGithub} onChange={(e) => setSimAddGithub(e.target.checked)} className="!w-auto" />
                  Connect / deepen GitHub project evidence (+12% estimate)
                </label>
                <label className="flex items-center gap-2 text-slate-200">
                  <input type="checkbox" checked={simAddInterview} onChange={(e) => setSimAddInterview(e.target.checked)} className="!w-auto" />
                  Record evaluated mock interview round (+10% estimate)
                </label>
                <div>
                  <label className="mb-1 block text-slate-300">Missing JD skills evidenced via projects ({simCloseSkillsCount})</label>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={simCloseSkillsCount}
                    onChange={(e) => setSimCloseSkillsCount(Number(e.target.value))}
                  />
                </div>
              </div>
            </article>

            <article className="premium-card p-6 space-y-4 lg:col-span-7">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-violet-300" /> Editable Career Twin Memory &amp; Timeline
              </h2>

              <form onSubmit={handleSaveMemoryNote} className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                <input
                  value={noteLabel}
                  onChange={(e) => setNoteLabel(e.target.value)}
                  placeholder="Preference label (e.g. Location)"
                  className="!rounded-xl !py-2 text-xs"
                />
                <input
                  value={noteValue}
                  onChange={(e) => setNoteValue(e.target.value)}
                  placeholder="Context note (e.g. Open to Bengaluru/Remote)"
                  className="!rounded-xl !py-2 text-xs"
                />
                <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300">
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              {memoryNotes.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  {memoryNotes.map((note, idx) => (
                    <div key={note.id || idx} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      <div>
                        <span className="font-semibold text-cyan-200">{note.label}: </span>
                        <span className="text-slate-200">{note.value}</span>
                      </div>
                      <button type="button" onClick={() => handleRemoveNote(idx)} aria-label="Remove memory note" className="text-rose-400 hover:text-rose-300">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {timeline.length > 0 && (
                <div className="border-t border-white/10 pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Progression Timeline</p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
                    {timeline.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between gap-2 text-slate-300">
                        <span className="truncate">{ev.title}</span>
                        <span className="flex shrink-0 items-center gap-1 text-[10px] text-slate-500">
                          <Clock className="h-3 w-3" /> {new Date(ev.date).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          </div>
        </>
      )}
    </section>
  );
}
