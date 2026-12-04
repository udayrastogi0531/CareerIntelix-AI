const STATUS_STYLES = {
  ready: { dot: "bg-emerald-400", pill: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" },
  active: { dot: "bg-cyan-400", pill: "border-cyan-400/30 bg-cyan-500/10 text-cyan-200" },
  warning: { dot: "bg-amber-400", pill: "border-amber-400/30 bg-amber-500/10 text-amber-200" },
  error: { dot: "bg-rose-400", pill: "border-rose-400/30 bg-rose-500/10 text-rose-200" },
  muted: { dot: "bg-slate-400", pill: "border-white/15 bg-white/5 text-slate-300" }
};

export default function StatusPill({ status = "muted", label, pulse = false, className = "" }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.muted;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${style.pill} ${className}`}
    >
      <span className="relative flex h-2 w-2">
        {pulse ? (
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${style.dot}`} />
        ) : null}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${style.dot}`} />
      </span>
      <span>{label}</span>
    </span>
  );
}
