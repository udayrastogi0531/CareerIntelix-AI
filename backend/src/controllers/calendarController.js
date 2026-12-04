import { asyncHandler } from "../utils/asyncHandler.js";
import {
  buildCalendarIcsFeed,
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarFeed,
  updateCalendarEvent,
  updateReminderPreferences
} from "../services/calendarService.js";

export const listCalendarFeedController = asyncHandler(async (req, res) => {
  const feed = await listCalendarFeed(req.user.id);
  res.json({ success: true, ...feed });
});

export const createCalendarEventController = asyncHandler(async (req, res) => {
  const event = await createCalendarEvent(req.user.id, req.body || {});
  res.status(201).json({ success: true, event });
});

export const updateCalendarEventController = asyncHandler(async (req, res) => {
  const event = await updateCalendarEvent(req.user.id, req.params.eventId, req.body || {});
  res.json({ success: true, event });
});

export const deleteCalendarEventController = asyncHandler(async (req, res) => {
  const result = await deleteCalendarEvent(req.user.id, req.params.eventId);
  res.json({ success: true, ...result });
});

export const updateReminderPreferencesController = asyncHandler(async (req, res) => {
  const result = await updateReminderPreferences(req.user.id, req.body || {});
  res.json({ success: true, ...result });
});

export const exportCalendarIcsController = asyncHandler(async (req, res) => {
  const ics = await buildCalendarIcsFeed(req.user.id);
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="careerintelix-calendar.ics"');
  res.send(ics);
});
