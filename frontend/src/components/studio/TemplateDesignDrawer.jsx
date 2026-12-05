import { Palette, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import SortableSectionList from "./SortableSectionList";

const ACCENT_PRESETS = [
  { label: "Slate Charcoal", value: "#111827" },
  { label: "Modern Teal", value: "#0f766e" },
  { label: "Cobalt Blue", value: "#1e3a8a" },
  { label: "Ocean Blue", value: "#2563eb" },
  { label: "Emerald", value: "#047857" }
];

export default function TemplateDesignDrawer({
  open,
  onClose,
  template,
  onTemplateChange,
  templates = [],
  designSettings,
  onDesignChange,
  sectionOrder,
  onSectionOrderChange,
  onResetDefaults
}) {
  if (!open) return null;

  const current = designSettings || {};

  const update = (key, value) => {
    onDesignChange?.({
      ...current,
      [key]: value
    });
  };

  return (
    <aside
      aria-label="Template and Typography Settings"
      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-slate-800 bg-[#0B1120] text-slate-100 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">Document Design &amp; Layout</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {onResetDefaults && (
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/5"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close design drawer"
            className="rounded-lg border border-slate-700 p-1 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
        {/* Template family */}
        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Template Engine
          </label>
          <div className="space-y-2">
            {(templates.length
              ? templates
              : [
                  { id: "ats-classic", name: "ATS Classic", description: "Serif, crisp single-column layout" },
                  { id: "modern-teal", name: "Modern Teal", description: "Clean sans-serif with refined accent" },
                  { id: "compact-one-page", name: "Compact One Page", description: "Tighter spacing for dense CVs" }
                ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onTemplateChange?.(item.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  template === item.id
                    ? "border-cyan-400/60 bg-blue-600/15 text-white"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                <p className="font-semibold">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{item.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Paper & Type */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Paper Size
            </label>
            <select
              value={current.paperSize || "letterpaper"}
              onChange={(e) => update("paperSize", e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="letterpaper">US Letter</option>
              <option value="a4paper">A4 (International)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Font Size
            </label>
            <select
              value={current.fontSize || "11pt"}
              onChange={(e) => update("fontSize", e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="10pt">10 pt (Compact)</option>
              <option value="11pt">11 pt (Standard)</option>
              <option value="12pt">12 pt (Readable)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Page Margins
            </label>
            <select
              value={current.margin || "0.7in"}
              onChange={(e) => update("margin", e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="0.5in">Narrow (0.5 in)</option>
              <option value="0.65in">Balanced (0.65 in)</option>
              <option value="0.7in">Standard (0.7 in)</option>
              <option value="0.85in">Generous (0.85 in)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Line Height
            </label>
            <select
              value={current.lineSpacing || "normal"}
              onChange={(e) => update("lineSpacing", e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="compact">Compact (1.0)</option>
              <option value="normal">Standard</option>
              <option value="relaxed">Relaxed (1.14)</option>
            </select>
          </div>
        </div>

        {/* Section spacing */}
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Section Spacing
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: "2pt", label: "Tight" },
              { id: "3pt", label: "Standard" },
              { id: "4pt", label: "Roomy" },
              { id: "6pt", label: "Airy" }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update("sectionSpacing", opt.id)}
                className={`rounded-lg border py-1.5 font-medium transition ${
                  (current.sectionSpacing || "3pt") === opt.id
                    ? "border-cyan-400/60 bg-blue-600/20 text-cyan-200"
                    : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Accent Color */}
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Palette className="h-3.5 w-3.5 text-cyan-400" /> Heading Accent Color
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => update("accentColor", preset.value)}
                title={preset.label}
                aria-label={`Select accent ${preset.label}`}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  (current.accentColor || "").toLowerCase() === preset.value.toLowerCase()
                    ? "scale-110 border-cyan-300 ring-2 ring-cyan-400/40"
                    : "border-slate-700 hover:scale-105"
                }`}
                style={{ backgroundColor: preset.value }}
              />
            ))}
          </div>
        </div>

        {/* Section Order */}
        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Section Order
          </label>
          <SortableSectionList sectionOrder={sectionOrder} onChange={onSectionOrderChange} />
        </div>
      </div>

      <div className="border-t border-slate-800 px-5 py-3 text-[11px] text-slate-400">
        Changes apply immediately to Draft Preview and Compiled PDF typesetting.
      </div>
    </aside>
  );
}
