export default function BrandLogo({ collapsed = false, subtitle = "Intelligent Career OS", className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 shadow-lg shadow-cyan-500/25 ring-1 ring-white/20">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="h-5 w-5 text-white"
        >
          <path
            d="M8 22L14 14L18 18L24 9"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 9H24V13"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="22" r="2" fill="currentColor" />
          <circle cx="14" cy="14" r="1.8" fill="currentColor" />
          <circle cx="18" cy="18" r="1.8" fill="currentColor" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5 font-heading text-sm font-bold tracking-tight text-slate-100">
            <span className="truncate">CareerIntelix</span>
            <span className="rounded-md bg-cyan-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 ring-1 ring-cyan-400/30">
              AI
            </span>
          </div>
          {subtitle ? (
            <p className="truncate text-[10px] font-medium tracking-wide text-slate-400">{subtitle}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
