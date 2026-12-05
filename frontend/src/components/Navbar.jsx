import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Briefcase,
  CheckSquare,
  Clock,
  FileText,
  History,
  LogOut,
  Menu,
  Mic,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  UploadCloud,
  User,
  X
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useOptionalTheme } from "../context/ThemeContext";
import Breadcrumbs from "./Breadcrumbs";

export default function Navbar({ onOpenSidebar, onOpenSearch, sidebarOpen = false, fullWidth = false }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [fallbackDark, setFallbackDark] = useState(true);
  const themeCtx = useOptionalTheme();
  const { logout, user } = useAuth();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get("/dashboard/stats")
      .then(({ data }) => {
        if (!active) return;
        const serverItems = Array.isArray(data?.stats?.notifications) ? data.stats.notifications : [];
        setNotifications(
          serverItems.map((item) => ({
            ...item,
            time: item.timestamp ? new Date(item.timestamp).toLocaleDateString() : "Recent"
          }))
        );
      })
      .catch(() => {
        if (active) setNotifications([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const activeTheme = themeCtx ? themeCtx.theme : fallbackDark ? "dark" : "light";

  const handleCycleTheme = () => {
    if (themeCtx) {
      themeCtx.cycleTheme();
      return;
    }
    const next = !fallbackDark;
    setFallbackDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const toggleNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: !n.unread } : n)));
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "ats":
        return <FileText className="h-4 w-4 text-cyan-400" />;
      case "resume":
        return <UploadCloud className="h-4 w-4 text-emerald-400" />;
      case "interview":
        return <Mic className="h-4 w-4 text-violet-400" />;
      case "job":
        return <Briefcase className="h-4 w-4 text-amber-400" />;
      case "profile":
        return <User className="h-4 w-4 text-pink-400" />;
      default:
        return <Bell className="h-4 w-4 text-slate-400" />;
    }
  };

  const ThemeIcon = activeTheme === "light" ? Sun : activeTheme === "system" ? Monitor : Moon;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080D18]/85 px-3 py-2.5 text-white backdrop-blur-xl sm:px-4 md:px-6 md:py-3">
      <div className={`${fullWidth ? "w-full" : "mx-auto max-w-7xl"} flex min-w-0 items-center justify-between gap-2 sm:gap-3`}>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onOpenSidebar?.()}
            className="shrink-0 rounded-xl border border-cyan-500/30 p-2 text-cyan-200 transition hover:bg-white/5 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link to="/dashboard" className="flex min-w-0 items-center gap-1.5 md:hidden">
            <span className="truncate bg-gradient-to-r from-cyan-400 to-cyan-200 bg-clip-text font-heading text-xs font-extrabold tracking-wide text-transparent sm:text-base">
              CareerIntelix AI
            </span>
          </Link>

          <Breadcrumbs />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            to="/dashboard"
            className="hidden rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-200 xl:inline-flex"
          >
            Dashboard
          </Link>

          <button
            type="button"
            onClick={() => onOpenSearch?.()}
            aria-label="Search workspace (Ctrl+K)"
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/35 hover:text-white"
          >
            <Search className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded border border-white/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-400 sm:inline">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleCycleTheme}
            title={`Theme: ${activeTheme} (click to switch)`}
            aria-label={`Switch theme (current ${activeTheme})`}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400/35 hover:bg-white/10"
          >
            <ThemeIcon className="h-4 w-4 text-cyan-300" />
            <span className="hidden capitalize sm:inline">{activeTheme}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setDropdownOpen(false);
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-cyan-400/35 hover:bg-white/10"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notificationsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-xl sm:w-96 z-50"
                >
                  <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3">
                    <span className="text-sm font-semibold text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        className="flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 divide-y divide-white/5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-slate-400">No recent notifications yet.</div>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => toggleNotificationRead(item.id)}
                          className={`flex cursor-pointer gap-3 px-4 py-3 text-left transition hover:bg-white/5 ${
                            item.unread ? "bg-cyan-500/5" : ""
                          }`}
                        >
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                            {getNotificationIcon(item.type)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">{item.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{item.description}</p>
                            <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                              <Clock className="h-3 w-3" /> {item.time}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setDropdownOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 transition hover:border-cyan-400/35 hover:bg-white/10"
              aria-label="Account menu"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 text-xs font-bold text-slate-950">
                {user?.name?.[0]?.toUpperCase() || "U"}
              </div>
              <span className="hidden max-w-[110px] truncate text-xs font-medium text-slate-200 lg:inline">
                {user?.name || "Account"}
              </span>
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-white/15 bg-slate-950/95 p-2 shadow-2xl backdrop-blur-xl z-50"
                >
                  <div className="border-b border-white/10 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-white">{user?.name || "CareerIntelix User"}</p>
                    <p className="truncate text-[11px] text-slate-400">{user?.email || ""}</p>
                  </div>
                  <div className="space-y-0.5 py-1.5 text-xs">
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/5"
                    >
                      <User className="h-3.5 w-3.5 text-cyan-300" /> Profile & Privacy
                    </Link>
                    <Link
                      to="/history"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/5"
                    >
                      <History className="h-3.5 w-3.5 text-indigo-300" /> Activity History
                    </Link>
                    <Link
                      to="/onboarding"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/5"
                    >
                      <Settings className="h-3.5 w-3.5 text-emerald-300" /> Career Setup Wizard
                    </Link>
                  </div>
                  <div className="border-t border-white/10 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/15"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
