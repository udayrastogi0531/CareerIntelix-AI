import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CalendarPage from "../pages/CalendarPage";
import { api } from "../api/client";

describe("Release C Batch C3: Career Calendar & Reminders", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders synced job pipeline events and schedules new custom reminder", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        events: [
          {
            _id: "job-deadline-1",
            title: "Application Deadline: Stripe (Backend Engineer)",
            category: "deadline",
            startAt: "2026-12-20T18:00:00Z",
            readOnlySynced: true
          }
        ],
        pendingMilestones: [{ milestoneId: "m1", skill: "Redis", timeline: "2 weeks", priority: "high" }],
        preferences: { notificationDigest: true, reminderLeadHours: 24, emailRemindersEnabled: false },
        emailDeliveryConfigured: false
      }
    });
    const postSpy = vi.spyOn(api, "post").mockResolvedValue({ data: { event: { _id: "ev-2" } } });

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByText(/Application Deadline: Stripe \(Backend Engineer\)/i)).toBeInTheDocument()
    );
    expect(screen.getByText(/Synced from Job Pipeline/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Event title/i), { target: { value: "Prep System Design" } });
    fireEvent.change(screen.getByLabelText(/Event Date and Time/i), { target: { value: "2026-12-25T10:30" } });
    fireEvent.click(screen.getByRole("button", { name: /Schedule Event/i }));

    await waitFor(() => expect(postSpy).toHaveBeenCalledWith("/calendar/events", expect.objectContaining({ title: "Prep System Design" })));
  });
});
