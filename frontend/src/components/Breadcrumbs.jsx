import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { ROUTE_META } from "../config/navigation";

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const meta = ROUTE_META[pathname] || { title: "Workspace", group: "Career OS" };

  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-xs text-slate-400 lg:flex">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-slate-400 transition hover:text-cyan-300"
      >
        <Home className="h-3.5 w-3.5" />
        <span>Workspace</span>
      </Link>
      {meta.group ? (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
          <span className="text-slate-400">{meta.group}</span>
        </>
      ) : null}
      <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
      <span className="font-semibold text-slate-100">{meta.title}</span>
    </nav>
  );
}
