import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, Search, ShieldCheck, X } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { NAV_GROUPS } from "../config/navigation";
import { useOptionalAuth } from "../context/AuthContext";

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile, onOpenSearch }) {
  const { user } = useOptionalAuth();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const saved = localStorage.getItem("careerintelix_nav_groups");
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage errors cleanly
    }
    return Object.fromEntries(NAV_GROUPS.map((g) => [g.id, true]));
  });

  useEffect(() => {
    const activeGroup = NAV_GROUPS.find((g) => g.items.some((item) => location.pathname.startsWith(item.to)));
    if (activeGroup && openGroups[activeGroup.id] === false) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
    }
  }, [location.pathname, openGroups]);

  const toggleGroup = (groupId) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [groupId]: prev[groupId] === false };
      try {
        localStorage.setItem("careerintelix_nav_groups", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const renderNavLinks = (isCollapsed = false, onNavigate = null) => (
    <div className="space-y-3 px-2.5 py-4">
      {NAV_GROUPS.map((group) => {
        const isGroupOpen = isCollapsed || openGroups[group.id] !== false;
        return (
          <div key={group.id}>
            {!isCollapsed && (
              <button
                type="button"
                aria-expanded={isGroupOpen}
                onClick={() => toggleGroup(group.id)}
                className="mb-1 flex w-full items-center justify-between rounded-lg px-2.5 py-1 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
              >
                <span>{group.label}</span>
                {isGroupOpen ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
              </button>
            )}
            {isGroupOpen && (
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => onNavigate?.()}
                      title={isCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium transition-all ${
                          isActive
                            ? "bg-gradient-to-r from-cyan-400/20 to-indigo-400/15 text-cyan-200 ring-1 ring-cyan-400/30"
                            : "text-slate-300 hover:bg-white/5 hover:text-white"
                        } ${isCollapsed ? "justify-center px-2" : ""}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!isCollapsed && item.badge ? (
                        <span className="rounded-md bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-semibold text-cyan-300">
                          {item.badge}
                        </span>
                      ) : null}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {user?.role === "admin" && (
        <div>
          {!isCollapsed && (
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
              Operations
            </p>
          )}
          <NavLink
            to="/admin"
            onClick={() => onNavigate?.()}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium transition-all ${
                isActive ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/35" : "text-slate-300 hover:bg-white/5 hover:text-white"
              } ${isCollapsed ? "justify-center px-2" : ""}`
            }
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-300" />
            {!isCollapsed && <span>Admin Console</span>}
          </NavLink>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Workspace Sidebar"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-slate-950/75 backdrop-blur-xl transition-[width] duration-200 md:flex ${
          collapsed ? "w-[74px]" : "w-[248px]"
        }`}
      >
        <div className={`flex h-16 items-center border-b border-white/10 px-3 ${collapsed ? "justify-center" : "justify-between"}`}>
          <NavLink to="/dashboard" className="min-w-0">
            <BrandLogo collapsed={collapsed} />
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="px-2.5 pt-3">
          <button
            type="button"
            onClick={onOpenSearch}
            className={`flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition hover:border-cyan-400/35 hover:text-white ${
              collapsed ? "justify-center px-2" : "justify-between"
            }`}
            title="Search workspace (Ctrl+K)"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-cyan-300" />
              {!collapsed && <span>Quick search...</span>}
            </span>
            {!collapsed && (
              <kbd className="rounded border border-white/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-400">
                Ctrl K
              </kbd>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks(collapsed)}</div>

        {collapsed && (
          <div className="border-t border-white/10 p-2.5 text-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="inline-flex w-full items-center justify-center rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-sm md:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile?.();
          }}
        >
          <aside className="flex h-full w-72 flex-col border-r border-white/10 bg-slate-950">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <BrandLogo />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavLinks(false, onCloseMobile)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
