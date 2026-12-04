import { useState } from "react";
import { Edit3, Target, Check, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../api/client";

export default function WeeklyGoalsCard({ goals = {}, goalProgress = {}, onGoalsUpdated }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({
    weeklyApplicationsTarget: goals.weeklyApplicationsTarget ?? 5,
    weeklyInterviewsTarget: goals.weeklyInterviewsTarget ?? 2,
    targetReadinessScore: goals.targetReadinessScore ?? 80,
    targetRole: goals.targetRole || ""
  });

  const handleOpenEdit = () => {
    setDraft({
      weeklyApplicationsTarget: goals.weeklyApplicationsTarget ?? 5,
      weeklyInterviewsTarget: goals.weeklyInterviewsTarget ?? 2,
      targetReadinessScore: goals.targetReadinessScore ?? 80,
      targetRole: goals.targetRole || ""
    });
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch("/dashboard/goals", {
        weeklyApplicationsTarget: Number(draft.weeklyApplicationsTarget),
        weeklyInterviewsTarget: Number(draft.weeklyInterviewsTarget),
        targetReadinessScore: Number(draft.targetReadinessScore),
        targetRole: draft.targetRole
      });
      toast.success("Weekly career goals updated");
      onGoalsUpdated?.(data.goals);
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update goals");
    } finally {
      setSaving(false);
    }
  };

  const appsCount = goalProgress.weeklyApplicationsCount ?? 0;
  const appsTarget = goals.weeklyApplicationsTarget ?? 5;
  const appsPct = goalProgress.applicationsPercent ?? 0;

  const intCount = goalProgress.weeklyInterviewsCount ?? 0;
  const intTarget = goals.weeklyInterviewsTarget ?? 2;
  const intPct = goalProgress.interviewsPercent ?? 0;

  return (
    <div className="glass rounded-3xl border border-white/10 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-heading text-sm font-semibold text-white">Weekly Career Goals</h2>
            <p className="text-xs text-slate-400">
              {goals.targetRole ? `Focus Role: ${goals.targetRole}` : "Set target pace & focus role"}
            </p>
          </div>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={handleOpenEdit}
            aria-label="Edit weekly goals"
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-400/35 hover:text-white"
          >
            <Edit3 className="h-3.5 w-3.5" /> Edit
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-300">Target Role</label>
            <input
              type="text"
              value={draft.targetRole}
              onChange={(e) => setDraft((p) => ({ ...p, targetRole: e.target.value }))}
              placeholder="e.g., Backend Software Engineer"
              className="!rounded-xl !py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">Apps / wk</label>
              <input
                type="number"
                min={0}
                max={100}
                value={draft.weeklyApplicationsTarget}
                onChange={(e) => setDraft((p) => ({ ...p, weeklyApplicationsTarget: e.target.value }))}
                className="!rounded-xl !py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">Interviews / wk</label>
              <input
                type="number"
                min={0}
                max={50}
                value={draft.weeklyInterviewsTarget}
                onChange={(e) => setDraft((p) => ({ ...p, weeklyInterviewsTarget: e.target.value }))}
                className="!rounded-xl !py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">Readiness %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={draft.targetReadinessScore}
                onChange={(e) => setDraft((p) => ({ ...p, targetReadinessScore: e.target.value }))}
                className="!rounded-xl !py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/5"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save Goals"}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Applications logged (last 7 days)</span>
              <span className="font-semibold text-white">{appsCount} / {appsTarget}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-400" style={{ width: `${appsPct}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Mock interviews practiced (last 7 days)</span>
              <span className="font-semibold text-white">{intCount} / {intTarget}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-indigo-400" style={{ width: `${intPct}%` }} />
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            Target Readiness Benchmark: <span className="font-semibold text-cyan-200">{goals.targetReadinessScore ?? 80}%</span>
          </p>
        </div>
      )}
    </div>
  );
}
