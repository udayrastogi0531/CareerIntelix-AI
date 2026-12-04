import { env } from "../config/env.js";
import { CalendarEvent } from "../models/CalendarEvent.js";
import { JobApplication } from "../models/JobApplication.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { User } from "../models/User.js";

const formatIcsDate = (dateVal) => {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
};

const escapeIcsText = (text = "") =>
  String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

export const listCalendarFeed = async (userId) => {
  const [customEvents, applications, roadmap, user] = await Promise.all([
    CalendarEvent.find({ userId }).sort({ startAt: 1 }).limit(150).lean(),
    JobApplication.find({ userId, $or: [{ deadline: { $ne: null } }, { interviewDate: { $ne: null } }] })
      .sort({ updatedAt: -1 })
      .limit(60)
      .lean(),
    LearningRoadmap.findOne({ userId, isActive: true }).sort({ createdAt: -1 }).lean(),
    User.findById(userId).select("preferences")
  ]);

  const syncedEvents = [];

  for (const app of applications) {
    if (app.deadline) {
      syncedEvents.push({
        _id: `job-deadline-${app._id}`,
        title: `Application Deadline: ${app.company} (${app.role})`,
        category: "deadline",
        startAt: app.deadline,
        endAt: null,
        notes: app.notes || "Synced from Application Pipeline",
        completed: ["applied", "interviewing", "offered", "offer", "rejected"].includes(app.status),
        sourceRef: "job_application",
        readOnlySynced: true
      });
    }
    if (app.interviewDate) {
      syncedEvents.push({
        _id: `job-interview-${app._id}`,
        title: `Interview: ${app.company} — ${app.role}`,
        category: "interview",
        startAt: app.interviewDate,
        endAt: null,
        notes: app.notes || "Synced from Application Pipeline",
        completed: ["offered", "offer", "rejected"].includes(app.status),
        sourceRef: "job_application",
        readOnlySynced: true
      });
    }
  }

  const events = [
    ...customEvents.map((ev) => ({ ...ev, readOnlySynced: false })),
    ...syncedEvents
  ].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  const pendingMilestones = (roadmap?.milestones || [])
    .filter((m) => m.status !== "completed")
    .slice(0, 6)
    .map((m) => ({
      milestoneId: String(m._id),
      skill: m.skill,
      timeline: m.timeline,
      priority: m.priority
    }));

  return {
    events,
    pendingMilestones,
    preferences: user?.preferences || {
      notificationDigest: true,
      reminderLeadHours: 24,
      emailRemindersEnabled: false
    },
    emailDeliveryConfigured: Boolean(env.resendApiKey)
  };
};

export const createCalendarEvent = async (userId, payload = {}) => {
  const title = String(payload.title || "").trim().slice(0, 160);
  if (!title) {
    throw Object.assign(new Error("title is required"), { statusCode: 400 });
  }
  const startDate = new Date(payload.startAt);
  if (!payload.startAt || Number.isNaN(startDate.getTime())) {
    throw Object.assign(new Error("Valid startAt ISO date is required"), { statusCode: 400 });
  }
  const allowedCategories = new Set(["deadline", "interview", "milestone", "followup", "custom"]);
  const category = allowedCategories.has(payload.category) ? payload.category : "custom";

  const endAt = payload.endAt ? new Date(payload.endAt) : null;
  if (endAt && Number.isNaN(endAt.getTime())) {
    throw Object.assign(new Error("Invalid endAt date"), { statusCode: 400 });
  }

  return CalendarEvent.create({
    userId,
    title,
    category,
    startAt: startDate,
    endAt,
    notes: String(payload.notes || "").trim().slice(0, 1000),
    completed: Boolean(payload.completed),
    sourceRef: "manual"
  });
};

export const updateCalendarEvent = async (userId, eventId, payload = {}) => {
  const event = await CalendarEvent.findOne({ _id: eventId, userId });
  if (!event) {
    throw Object.assign(new Error("Calendar event not found"), { statusCode: 404 });
  }
  if (payload.title !== undefined) {
    const t = String(payload.title || "").trim().slice(0, 160);
    if (!t) throw Object.assign(new Error("title cannot be empty"), { statusCode: 400 });
    event.title = t;
  }
  if (payload.category !== undefined) {
    const allowedCategories = new Set(["deadline", "interview", "milestone", "followup", "custom"]);
    if (allowedCategories.has(payload.category)) event.category = payload.category;
  }
  if (payload.startAt !== undefined) {
    const d = new Date(payload.startAt);
    if (Number.isNaN(d.getTime())) throw Object.assign(new Error("Invalid startAt date"), { statusCode: 400 });
    event.startAt = d;
  }
  if (payload.notes !== undefined) {
    event.notes = String(payload.notes || "").trim().slice(0, 1000);
  }
  if (payload.completed !== undefined) {
    event.completed = Boolean(payload.completed);
  }
  await event.save();
  return event;
};

export const deleteCalendarEvent = async (userId, eventId) => {
  const deleted = await CalendarEvent.findOneAndDelete({ _id: eventId, userId });
  if (!deleted) {
    throw Object.assign(new Error("Calendar event not found"), { statusCode: 404 });
  }
  return { deleted: true };
};

export const updateReminderPreferences = async (userId, payload = {}) => {
  const user = await User.findById(userId);
  if (!user) {
    throw Object.assign(new Error("User not found"), { statusCode: 404 });
  }
  user.preferences = {
    notificationDigest:
      payload.notificationDigest !== undefined
        ? Boolean(payload.notificationDigest)
        : Boolean(user.preferences?.notificationDigest ?? true),
    reminderLeadHours:
      payload.reminderLeadHours !== undefined
        ? Math.max(1, Math.min(168, Number(payload.reminderLeadHours) || 24))
        : Number(user.preferences?.reminderLeadHours || 24),
    emailRemindersEnabled:
      payload.emailRemindersEnabled !== undefined
        ? Boolean(payload.emailRemindersEnabled)
        : Boolean(user.preferences?.emailRemindersEnabled ?? false)
  };
  await user.save();
  return {
    preferences: user.preferences,
    emailDeliveryConfigured: Boolean(env.resendApiKey)
  };
};

export const buildCalendarIcsFeed = async (userId) => {
  const { events } = await listCalendarFeed(userId);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CareerIntelix AI//Career Calendar//EN",
    "CALSCALE:GREGORIAN"
  ];

  for (const ev of events) {
    const startStr = formatIcsDate(ev.startAt);
    if (!startStr) continue;
    const endDate = ev.endAt ? new Date(ev.endAt) : new Date(new Date(ev.startAt).getTime() + 60 * 60 * 1000);
    const endStr = formatIcsDate(endDate);
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev._id}@careerintelix.ai`);
    lines.push(`DTSTAMP:${formatIcsDate(new Date())}`);
    lines.push(`DTSTART:${startStr}`);
    if (endStr) lines.push(`DTEND:${endStr}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
    if (ev.notes) lines.push(`DESCRIPTION:${escapeIcsText(ev.notes)}`);
    lines.push(`CATEGORIES:${escapeIcsText(String(ev.category || "custom").toUpperCase())}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
};
