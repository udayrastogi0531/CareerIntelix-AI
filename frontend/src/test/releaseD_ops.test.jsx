import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import JobWorkspacePage from "../pages/JobWorkspacePage";
import { api } from "../api/client";

let mockedRole = "admin";
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: { name: "Admin User", email: "admin@test.com", role: mockedRole },
    isAuthenticated: true
  })
}));

describe("Release D Batch D1-D2: Admin Console & Job-to-Offer Cockpit", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockedRole = "admin";
  });

  it("AdminDashboardPage renders telemetry for admins and blocks non-admins cleanly", async () => {
    mockedRole = "user";
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/403 — Administrator Access Required/i)).toBeInTheDocument();

    mockedRole = "admin";
    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/admin/overview") {
        return Promise.resolve({
          data: { overview: { usersCount: 14, resumesCount: 22, interviewsCount: 9, aiUsageLast24h: 81 } }
        });
      }
      if (url === "/admin/users") {
        return Promise.resolve({
          data: { users: [{ _id: "u1", name: "Alice", email: "alice@test.com", role: "user", dailyAiQuota: 250 }] }
        });
      }
      return Promise.resolve({ data: { logs: [] } });
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("14")).toBeInTheDocument());
    expect(screen.getByText(/alice@test\.com/i)).toBeInTheDocument();
  });

  it("JobWorkspacePage loads ATS baseline and forks tailored resume", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        workspace: {
          application: { _id: "job-1", company: "Linear", role: "Frontend Engineer", status: "saved" },
          atsBaseline: { score: 82, matchedSkills: ["React"], missingSkills: ["GraphQL"] },
          resumes: [{ _id: "res-1", title: "Master Resume" }],
          forkedResume: null,
          activeRoadmap: { _id: "rm-1", targetRole: "Frontend Engineer", completionPercent: 40, pendingCount: 3 },
          relatedCoverLetters: [],
          relatedInterviews: []
        }
      }
    });
    const postSpy = vi.spyOn(api, "post").mockResolvedValue({ data: { forkedResume: { _id: "fork-1" } } });

    render(
      <MemoryRouter initialEntries={["/workspace/job-1"]}>
        <Routes>
          <Route path="/workspace/:jobId" element={<JobWorkspacePage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText(/Frontend Engineer @ Linear/i)).toBeInTheDocument());
    expect(screen.getByText("82%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create Job-Tailored Resume Fork/i }));
    await waitFor(() => expect(postSpy).toHaveBeenCalledWith("/jobs/job-1/link-fork", { resumeId: "res-1" }));
  });
});
