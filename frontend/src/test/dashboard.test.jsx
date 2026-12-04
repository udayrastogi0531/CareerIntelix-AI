import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DashboardPage from "../pages/DashboardPage";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    patch: vi.fn()
  }
}));

const sampleStats = (range = "30d") => ({
  range,
  resumesCount: 2,
  analysesCount: 4,
  jobMatchesCount: 2,
  interviewsCount: 3,
  streakDays: 4,
  avgResumeScore: 84,
  latestResumeScore: 88,
  averageJobMatch: 76,
  averageImprovementDelta: 1.2,
  profileCompleteness: { percent: 78, completedFields: 7, totalFields: 9 },
  goals: {
    weeklyApplicationsTarget: 6,
    weeklyInterviewsTarget: 2,
    targetReadinessScore: 85,
    targetRole: "Backend Engineer"
  },
  goalProgress: {
    weeklyApplicationsCount: 3,
    weeklyInterviewsCount: 1,
    applicationsPercent: 50,
    interviewsPercent: 50
  },
  ecosystemFreshness: {
    github: { connected: true, username: "octocat", publicRepos: 12, daysOld: 2, stale: false },
    linkedin: { connected: false },
    roadmap: { active: true, targetRole: "Backend Engineer", completionPercent: 45 },
    readiness: { available: true, overallScore: 81 }
  },
  pipelineSummary: { saved: 2, applied: 3, interview: 1, offer: 0 },
  nextBestActions: [
    {
      id: "a1",
      title: "Audit LinkedIn Profile",
      detail: "Improve multiplatform coverage",
      to: "/linkedin",
      priority: "medium"
    }
  ],
  resumeTrend: [{ date: "2026-12-01T00:00:00.000Z", score: 88 }],
  jobMatchTrend: [],
  interviewTrend: [{ updatedAt: "2026-12-02T00:00:00.000Z", currentScore: 8 }],
  recentActivityFeed: [],
  history: {
    activityHeatmap: [{ id: "2026-12-04", date: "2026-12-04", count: 2, intensity: 4 }],
    badges: [{ id: "ats-80", title: "ATS Score >= 80%", detail: "Peak 88%" }]
  }
});

beforeEach(() => {
  localStorage.clear();
  api.get.mockImplementation((url) => {
    if (url.startsWith("/dashboard/stats")) {
      const m = url.match(/range=([a-z0-9]+)/i);
      return Promise.resolve({ data: { stats: sampleStats(m ? m[1] : "30d") } });
    }
    if (url === "/readiness") {
      return Promise.resolve({ data: { latest: { overallScore: 81, evidenceCoveragePercent: 75 } } });
    }
    return Promise.resolve({ data: {} });
  });
  api.patch.mockResolvedValue({ data: { goals: { weeklyApplicationsTarget: 10, targetRole: "Staff Engineer" } } });
});

describe("Phase 3 Career Command Center Dashboard", () => {
  it("loads stats with date range filters and updates weekly goals via API", async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/dashboard/stats?range=30d");
    });

    expect(await screen.findByText("4d")).toBeInTheDocument();
    expect(screen.getByText(/Focus Role: Backend Engineer/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "7 Days" }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/dashboard/stats?range=7d");
    });

    fireEvent.click(screen.getByLabelText("Edit weekly goals"));
    fireEvent.click(screen.getByRole("button", { name: /Save Goals/i }));
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith("/dashboard/goals", expect.objectContaining({ weeklyApplicationsTarget: 6 }));
    });
  });

  it("shows empty guidance banner when user workspace has zero resumes, analyses, or interviews", async () => {
    api.get.mockImplementation((url) => {
      if (url.startsWith("/dashboard/stats")) {
        return Promise.resolve({
          data: {
            stats: {
              ...sampleStats("30d"),
              resumesCount: 0,
              analysesCount: 0,
              interviewsCount: 0,
              streakDays: 0
            }
          }
        });
      }
      return Promise.resolve({ data: { latest: null } });
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Start by uploading a resume/i)).toBeInTheDocument();
  });
});
