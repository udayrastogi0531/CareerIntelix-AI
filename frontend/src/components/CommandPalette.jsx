import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FileText, Loader2, Search, Sparkles, X } from "lucide-react";
import { api } from "../api/client";
import { NAV_GROUPS, QUICK_ACTIONS } from "../config/navigation";

const TYPE_LABELS = {
  resume: "Resume",
  "job-description": "Job Match",
  application: "Pipeline",
  interview: "Interview",
  roadmap: "Roadmap",
  document: "Knowledge Doc"
};

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const staticItems = useMemo(() => {
    const pages = NAV_GROUPS.flatMap((group) =>
      group.items.map((item) => ({
        id: `page-${item.to}`,
        type: "page",
        title: item.label,
        subtitle: group.label,
        to: item.to,
        keywords: item.keywords || [],
        icon: item.icon
      }))
    );
    const actions = QUICK_ACTIONS.map((action) => ({
      ...action,
      type: "action",
      keywords: []
    }));
    return [...actions, ...pages];
  }, []);

  const filteredStatic = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return staticItems.slice(0, 8);
    return staticItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.some((kw) => kw.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [query, staticItems]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
      return;
    }

    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/search?q=${encodeURIComponent(q)}&limit=10`);
        if (!cancelled) {
          setResults(Array.isArray(data?.results) ? data.results : []);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const combinedItems = useMemo(() => {
    return [
      ...results.map((item) => ({ ...item, icon: FileText })),
      ...filteredStatic
    ];
  }, [results, filteredStatic]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [combinedItems.length, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((prev) => (combinedItems.length ? (prev + 1) % combinedItems.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((prev) =>
          combinedItems.length ? (prev - 1 + combinedItems.length) % combinedItems.length : 0
        );
      } else if (event.key === "Enter" && combinedItems[selectedIndex]) {
        event.preventDefault();
        navigate(combinedItems[selectedIndex].to);
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, combinedItems, selectedIndex, navigate, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/75 px-4 pt-20 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="glass w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-slate-950/95 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-cyan-300" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resumes, jobs, interviews, roadmaps, or jump to a tool..."
            className="w-full border-0 bg-transparent p-0 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-0"
          />
          {searching ? <Loader2 className="h-4 w-4 animate-spin text-cyan-300" /> : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2.5">
          {combinedItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matching tools or records found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {combinedItems.map((item, idx) => {
                const Icon = item.icon || Sparkles;
                const active = idx === selectedIndex;
                return (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      navigate(item.to);
                      onClose?.();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition ${
                      active ? "bg-cyan-500/15 text-white ring-1 ring-cyan-400/35" : "text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-cyan-300">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="truncate text-xs text-slate-400">{item.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">
                        {TYPE_LABELS[item.type] || item.type}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-slate-900/60 px-4 py-2 text-[11px] text-slate-400">
          <span>Use ↑ ↓ arrows and Enter to navigate</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
