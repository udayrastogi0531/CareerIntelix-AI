import { useEffect, useState } from "react";
import {
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  Download,
  Plus,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";

const CATEGORY_BADGE = {
  deadline: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  interview: "border-cyan-400/40 bg-cyan-500/15 text-cyan-200",
  milestone: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  followup: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  custom: "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
};

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [pendingMilestones, setPendingMilestones] = useState([]);
  const [preferences, setPreferences] = useState({
    notificationDigest: true,
    reminderLeadHours: 24,
    emailRemindersEnabled: false
  });
  const [emailDeliveryConfigured, setEmailDeliveryConfigured] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("deadline");
  const [startAt, setStartAt] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadFeed = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/calendar");
      setEvents(data.events || []);
      setPendingMilestones(data.pendingMilestones || []);
      if (data.preferences) setPreferences(data.preferences);
      setEmailDeliveryConfigured(Boolean(data.emailDeliveryConfigured));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load Career Calendar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!title.trim() || !startAt) {
      toast.error("Event title and date/time are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/calendar/events", {
        title: title.trim(),
        category,
        startAt,
        notes: notes.trim()
      });
      setTitle("");
      setStartAt("");
      setNotes("");
      toast.success("Career event added");
      await loadFeed();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add event");
    } finally {
      setSaving(false);
    }
  };

  const toggleCompleted = async (ev) => {
    if (ev.readOnlySynced) return;
    try {
      await api.patch(`/calendar/events/${ev._id}`, { completed: !ev.completed });
      await loadFeed();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update event");
    }
  };

  const deleteEvent = async (ev) => {
    if (ev.readOnlySynced) return;
    try {
      await api.delete(`/calendar/events/${ev._id}`);
      toast.info("Event removed");
      await loadFeed();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete event");
    }
  };

  const savePreferences = async () => {
    try {
      const { data } = await api.patch("/calendar/preferences", preferences);
      setPreferences(data.preferences);
      toast.success("Reminder preferences updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save preferences");
    }
  };

  const downloadIcs = async () => {
    try {
      const { data } = await api.get("/calendar/export.ics", { responseType: "blob" });
      const blob = new Blob([data], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "careerintelix-calendar.ics";
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("ICS calendar file downloaded");
    } catch {
      toast.error("Failed to download .ics export");
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 py-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-300">
            <CalendarIcon className="h-3.5 w-3.5" /> Deadlines & Milestones
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Career Calendar & Reminders</h1>
          <p className="mt-1 text-sm text-slate-400">
            Unified timeline syncing Job Pipeline deadlines, mock/live interviews, custom follow-ups, and ICS calendar export.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadIcs}
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
        >
          <Download className="h-4 w-4" /> Export .ICS Calendar
        </button>
      </div>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-5">
          <form onSubmit={handleCreateEvent} className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Add Career Event</h2>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title (e.g. Stripe OA Deadline)"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Category"
                className="rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-2 text-xs text-white"
              >
                <option value="deadline">Deadline</option>
                <option value="interview">Interview</option>
                <option value="followup">Follow-up</option>
                <option value="milestone">Milestone</option>
                <option value="custom">Custom</option>
              </select>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                aria-label="Event Date and Time"
                className="rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional checklist or recruiter note..."
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> {saving ? "Saving..." : "Schedule Event"}
            </button>
          </form>

          {/* Reminder Preferences */}
          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5 text-cyan-300" /> Reminder Preferences
            </h2>
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Show upcoming digest in Command Center</span>
              <input
                type="checkbox"
                checked={Boolean(preferences.notificationDigest)}
                onChange={(e) => setPreferences((p) => ({ ...p, notificationDigest: e.target.checked }))}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Email reminder opt-in</span>
              <input
                type="checkbox"
                checked={Boolean(preferences.emailRemindersEnabled)}
                onChange={(e) => setPreferences((p) => ({ ...p, emailRemindersEnabled: e.target.checked }))}
              />
            </label>
            <p className="text-[11px] text-slate-400">
              {emailDeliveryConfigured
                ? "Transactional email provider configured."
                : "Email transport unconfigured in this environment — download .ICS above for external calendar alerts."}
            </p>
            <button
              type="button"
              onClick={savePreferences}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Save Preferences
            </button>
          </div>
        </div>

        {/* Agenda Feed */}
        <div className="space-y-4">
          <div className="premium-card p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Scheduled Agenda ({events.length})
            </h2>
            {loading ? (
              <p className="text-xs text-slate-400">Loading calendar...</p>
            ) : events.length === 0 ? (
              <p className="text-sm text-slate-400">
                No scheduled events yet. Add deadlines manually or set deadline/interview dates inside Job Pipeline.
              </p>
            ) : (
              <div className="space-y-2.5">
                {events.map((ev) => (
                  <div
                    key={ev._id}
                    className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                      ev.completed ? "border-white/5 bg-white/[0.02] opacity-65" : "border-white/10 bg-white/5"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${CATEGORY_BADGE[ev.category] || CATEGORY_BADGE.custom}`}>
                          {ev.category}
                        </span>
                        <span className="text-sm font-bold text-white">{ev.title}</span>
                        {ev.readOnlySynced && (
                          <span className="text-[10px] text-cyan-300 font-semibold">(Synced from Job Pipeline)</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {new Date(ev.startAt).toLocaleString()} {ev.notes ? `· ${ev.notes}` : ""}
                      </p>
                    </div>

                    {!ev.readOnlySynced && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCompleted(ev)}
                          aria-label={`Toggle complete ${ev.title}`}
                          className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-1.5 text-emerald-200 hover:bg-emerald-500/20"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEvent(ev)}
                          aria-label={`Delete ${ev.title}`}
                          className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-1.5 text-rose-200 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {pendingMilestones.length > 0 && (
            <div className="premium-card p-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active Roadmap Targets ({pendingMilestones.length})
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {pendingMilestones.map((m) => (
                  <div key={m.milestoneId} className="rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs">
                    <p className="font-bold text-cyan-200">{m.skill}</p>
                    <p className="text-slate-400">{m.timeline} · Priority: {m.priority}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
