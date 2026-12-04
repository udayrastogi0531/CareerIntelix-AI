export default function Tabs({ tabs = [], activeTab, onChange, className = "" }) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-slate-950/60 p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const selected = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              selected
                ? "bg-gradient-to-r from-cyan-400/20 to-indigo-400/20 text-cyan-200 ring-1 ring-cyan-400/35"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            <span>{tab.label}</span>
            {tab.count != null ? (
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-200">{tab.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
