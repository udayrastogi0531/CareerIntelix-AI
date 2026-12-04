import { Router } from "express";
import {
  createCalendarEventController,
  deleteCalendarEventController,
  exportCalendarIcsController,
  listCalendarFeedController,
  updateCalendarEventController,
  updateReminderPreferencesController
} from "../controllers/calendarController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", listCalendarFeedController);
router.get("/export.ics", exportCalendarIcsController);
router.post("/events", createCalendarEventController);
router.patch("/events/:eventId", updateCalendarEventController);
router.delete("/events/:eventId", deleteCalendarEventController);
router.patch("/preferences", updateReminderPreferencesController);

export default router;
