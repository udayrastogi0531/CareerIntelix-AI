export default function Tooltip({ label, children, position = "top" }) {
  const posClass =
    position === "right"
      ? "left-full top-1/2 ml-2 -translate-y-1/2"
      : position === "bottom"
        ? "left-1/2 top-full mt-2 -translate-x-1/2"
        : "bottom-full left-1/2 mb-2 -translate-x-1/2";

  return (
    <span className="group/tip relative inline-flex">
      {children}
      {label ? (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-lg border border-white/15 bg-slate-900/95 px-2.5 py-1 text-[11px] font-medium text-slate-100 opacity-0 shadow-lg transition-opacity duration-150 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100 ${posClass}`}
        >
          {label}
        </span>
      ) : null}
    </span>
  );
}
