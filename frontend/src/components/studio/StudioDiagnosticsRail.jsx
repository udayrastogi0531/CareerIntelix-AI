import { AlertTriangle, CheckCircle2, FileText, Gauge, GitCompare, Redo2, Sparkles, Undo2, Wand2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function StudioDiagnosticsRail({
  diagnostics,
  jobText,
  onJobTextChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenCompare,
  onExportDocx,
  onExportPdf,
  exportingPdf,
  resumeId,
  onHandoffToStudio
}) {
  return (
    <aside className="space-y-4">
      <div className="glass rounded-3xl border border-cyan-400/20 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">Local Heuristic Preview</p>
            <h2 className="font-heading text-base font-semibold text-white">Live Studio Diagnostics</h2>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/15 font-heading text-sm font-bold text-cyan-200">
            {diagnostics.heuristicScore}%
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
            <span className="text-[10px] uppercase text-slate-400">Word Density</span>
            <p className="mt-0.5 font-semibold text-white">{diagnostics.wordCount} words</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
            <span className="text-[10px] uppercase text-slate-400">Page Estimate</span>
            <p className={`mt-0.5 font-semibold ${diagnostics.overflowWarning ? "text-amber-300" : "text-emerald-300"}`}>
              ~{diagnostics.estimatedPages} pg
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
            <span className="text-[10px] uppercase text-slate-400">Action Verbs</span>
            <p className="mt-0.5 font-semibold text-white">
              {diagnostics.strongVerbBullets} / {diagnostics.bulletCount} bullets
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
            <span className="text-[10px] uppercase text-slate-400">Quantified Impact</span>
            <p className="mt-0.5 font-semibold text-white">{diagnostics.quantifiedBullets} metrics</p>
          </div>
        </div>

        {diagnostics.overflowWarning ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Exceeds ~520 words cleanly suited for a single-page resume. Consider tightening older bullets.</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Fits comfortably within single-page density target.</span>
          </div>
        )}

        <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
          Heuristic score rewards concise 350–520 word single-page density, quantified numbers, and strong action verbs.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" /> Redo
          </button>
          {resumeId && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-400/35 hover:text-white"
            >
              <GitCompare className="h-3.5 w-3.5 text-cyan-300" /> Versions
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5" />
            {exportingPdf ? "PDF..." : "Export PDF"}
          </button>
          <button
            type="button"
            onClick={onExportDocx}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
          >
            <FileText className="h-3.5 w-3.5" />
            Export DOCX
          </button>
        </div>
      </div>

      <div className="glass rounded-3xl border border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-cyan-300" /> Live JD Keyword Tailoring
          </h3>
          {diagnostics.jdMatchPreview != null && (
            <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-bold text-cyan-200">
              {diagnostics.jdMatchPreview}% overlap
            </span>
          )}
        </div>

        <textarea
          rows={4}
          value={jobText}
          onChange={(e) => onJobTextChange(e.target.value)}
          placeholder="Paste target job description here to surface missing JD keywords live as you edit..."
          className="!rounded-xl !p-3 text-xs"
        />

        {diagnostics.missingKeywords.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-slate-400">Missing JD Terms</p>
            <div className="flex flex-wrap gap-1.5">
              {diagnostics.missingKeywords.slice(0, 8).map((kw) => (
                <span
                  key={kw}
                  className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}

        {resumeId && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link
              to={`/studio?resumeId=${resumeId}`}
              onClick={onHandoffToStudio}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-2 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              <Wand2 className="h-3.5 w-3.5" /> AI Copilot Diff
            </Link>
            <Link
              to={`/ats?resumeId=${resumeId}`}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              <Gauge className="h-3.5 w-3.5" /> Full ATS Scan
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
