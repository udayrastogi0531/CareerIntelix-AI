import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({ open, onClose, title, subtitle, children, footer, maxWidth = "max-w-2xl" }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || "Dialog"}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`glass w-full ${maxWidth} rounded-3xl border border-white/15 bg-slate-950/95 p-6 shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            {title ? <h2 className="font-heading text-lg font-semibold text-white">{title}</h2> : null}
            {subtitle ? <p className="mt-1 text-xs text-slate-400">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl border border-white/10 p-1.5 text-slate-400 hover:border-white/25 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 max-h-[72vh] overflow-y-auto pr-1">{children}</div>
        {footer ? <div className="mt-5 flex items-center justify-end gap-3 border-t border-white/10 pt-4">{footer}</div> : null}
      </div>
    </div>
  );
}
