const VARIANTS = {
  neutral: "border-white/15 bg-white/5 text-slate-200",
  info: "border-cyan-400/30 bg-cyan-500/10 text-cyan-200",
  success: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  warning: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  danger: "border-rose-400/30 bg-rose-500/10 text-rose-200",
  accent: "border-indigo-400/30 bg-indigo-500/15 text-indigo-200"
};

export default function Badge({ children, variant = "neutral", className = "" }) {
  const tone = VARIANTS[variant] || VARIANTS.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight ${tone} ${className}`}
    >
      {children}
    </span>
  );
}
