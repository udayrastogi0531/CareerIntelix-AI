import { useEffect, useState } from "react";
import { ShieldCheck, Users, Cpu, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import ErrorBanner from "../components/ErrorBanner";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [quotaEdits, setQuotaEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdminData = async () => {
    setLoading(true);
    setError("");
    try {
      const [ovRes, usrRes, logRes] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/users"),
        api.get("/admin/audit-logs")
      ]);
      setOverview(ovRes.data.overview);
      setUsers(usrRes.data.users || []);
      setLogs(logRes.data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Administrator permissions required to view telemetry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  if (user && user.role && user.role !== "admin") {
    return (
      <section className="mx-auto max-w-3xl py-10 text-white">
        <div className="premium-card border border-rose-500/35 p-6 space-y-2">
          <h1 className="text-xl font-bold text-rose-200">403 — Administrator Access Required</h1>
          <p className="text-sm text-slate-300">
            This console is strictly restricted to accounts with the `admin` role.
          </p>
        </div>
      </section>
    );
  }

  const saveQuota = async (targetUserId) => {
    const val = Number(quotaEdits[targetUserId]);
    if (!val || val < 1 || val > 5000) {
      toast.error("Enter a daily AI quota between 1 and 5000");
      return;
    }
    try {
      await api.patch(`/admin/users/${targetUserId}/quota`, { dailyAiQuota: val });
      toast.success("Daily AI quota updated & logged");
      await loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update quota");
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 py-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Operations
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Platform Admin Console</h1>
          <p className="mt-1 text-sm text-slate-400">
            Aggregate usage telemetry, RBAC quota controls, and immutable admin audit logs. Private resumes & chats are never exposed.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <p className="text-sm text-slate-400">Loading admin telemetry...</p>
      ) : overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="premium-card p-4">
              <p className="text-xs text-slate-400 flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-cyan-300" /> Registered Accounts</p>
              <p className="mt-2 text-2xl font-extrabold text-white">{overview.usersCount}</p>
            </div>
            <div className="premium-card p-4">
              <p className="text-xs text-slate-400">Total Resumes Stored</p>
              <p className="mt-2 text-2xl font-extrabold text-cyan-200">{overview.resumesCount}</p>
            </div>
            <div className="premium-card p-4">
              <p className="text-xs text-slate-400">Mock Interviews</p>
              <p className="mt-2 text-2xl font-extrabold text-indigo-200">{overview.interviewsCount}</p>
            </div>
            <div className="premium-card p-4">
              <p className="text-xs text-slate-400 flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5 text-emerald-300" /> AI Calls (24h)</p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-200">{overview.aiUsageLast24h}</p>
            </div>
          </div>

          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Quotas ({users.length})</h2>
            <div className="space-y-2">
              {users.map((u) => (
                <div key={u._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-white">{u.name} <span className="text-cyan-300">({u.role})</span></p>
                    <p className="text-slate-400">{u.email} · Current Quota: {u.dailyAiQuota ?? 250}/day</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="5000"
                      value={quotaEdits[u._id] ?? u.dailyAiQuota ?? 250}
                      onChange={(e) => setQuotaEdits((p) => ({ ...p, [u._id]: e.target.value }))}
                      aria-label={`Daily AI Quota for ${u.email}`}
                      className="w-24 rounded-lg border border-white/15 bg-slate-950 px-2 py-1 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => saveQuota(u._id)}
                      className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-semibold text-cyan-200 hover:bg-cyan-500/25"
                    >
                      Save Quota
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ClipboardList className="h-3.5 w-3.5 text-cyan-300" /> Admin Audit Log ({logs.length})
            </h2>
            <div className="space-y-1.5 text-xs text-slate-300 max-h-56 overflow-y-auto">
              {logs.map((entry) => (
                <div key={entry._id} className="rounded-lg bg-white/5 px-3 py-2 flex items-center justify-between gap-2">
                  <span>
                    <strong className="text-cyan-200">{entry.action}</strong> — {entry.detail}
                  </span>
                  <span className="text-[10px] text-slate-400">{new Date(entry.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
