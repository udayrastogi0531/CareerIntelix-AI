import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import Navbar from "../components/Navbar";
import AuthPage from "../pages/AuthPage";
import OnboardingPage from "../pages/OnboardingPage";
import CareerReadinessPage from "../pages/CareerReadinessPage";
import RoadmapPage from "../pages/RoadmapPage";
import CareerCoachPage from "../pages/CareerCoachPage";
import GitHubIntelligencePage from "../pages/GitHubIntelligencePage";
import LinkedInIntelligencePage from "../pages/LinkedInIntelligencePage";
import InterviewPage from "../pages/InterviewPage";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn()
  }
}));

const mockLogout = vi.fn();
const authState = {
  isAuthenticated: true,
  token: "test-token",
  user: { name: "Test Candidate", email: "test@example.com", isVerified: true },
  login: vi.fn(),
  register: vi.fn(),
  logout: mockLogout,
  checkVerificationStatus: vi.fn()
};

vi.mock("../context/AuthContext", () => ({
  useAuth: () => authState
}));

beforeEach(() => {
  authState.isAuthenticated = true;
  api.get.mockResolvedValue({ data: {} });
  api.post.mockResolvedValue({ data: {} });
  api.patch.mockResolvedValue({ data: {} });
  api.delete.mockResolvedValue({ data: {} });
});

describe("CareerIntelix AI Frontend Smoke & Component Suite", () => {
  it("ProtectedRoute redirects unauthenticated visitors and renders authenticated content", () => {
    authState.isAuthenticated = false;
    const { unmount } = render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/" element={<div>Landing Gate</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Landing Gate")).toBeInTheDocument();
    unmount();

    authState.isAuthenticated = true;
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/" element={<div>Landing Gate</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Private Dashboard")).toBeInTheDocument();
  });

  it("Navbar displays CareerIntelix AI brand and new intelligence routes", async () => {
    api.get.mockResolvedValueOnce({ data: { stats: { notifications: [] } } });
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );
    expect(screen.getByText("CareerIntelix AI")).toBeInTheDocument();
    expect(screen.getAllByText(/Dashboard/i).length).toBeGreaterThan(0);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/dashboard/stats"));
  });

  it("AuthPage renders CareerIntelix AI login and signup forms", () => {
    authState.isAuthenticated = false;
    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/CareerIntelix AI/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/you@example.com/i)).toBeInTheDocument();
  });

  it("OnboardingPage offers exact schema experience levels (student, junior, mid, senior)", () => {
    render(
      <MemoryRouter>
        <OnboardingPage />
      </MemoryRouter>
    );
    expect(screen.getByRole("button", { name: /Student/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Junior/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Mid/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Senior/i })).toBeInTheDocument();
  });

  it("CareerReadinessPage displays transparent insufficient-evidence state when signals are sparse", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        latest: {
          insufficientEvidence: true,
          insufficientEvidenceReason: "Add at least two evidence signals.",
          evidenceCoveragePercent: 17,
          dimensions: [],
          excludedDimensions: [{ key: "github_evidence", label: "GitHub Evidence", reason: "No GitHub snapshot synced" }]
        },
        history: []
      }
    });

    render(
      <MemoryRouter>
        <CareerReadinessPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Insufficient Evidence/i)).toBeInTheDocument();
    });
  });

  it("RoadmapPage loads active milestones and renders completion tracking", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        active: {
          _id: "rm-1",
          title: "Backend Readiness Roadmap",
          targetRole: "Backend Engineer",
          completionPercent: 50,
          milestones: [
            {
              _id: "m-1",
              skill: "Redis",
              objective: "Add caching layer",
              priority: "high",
              timeline: "Week 1-2",
              estimatedHours: 8,
              status: "completed",
              currentEvidence: "Gap identified in target JD",
              evidenceNote: "Cached dashboard queries"
            },
            {
              _id: "m-2",
              skill: "Docker",
              objective: "Containerize service",
              priority: "medium",
              timeline: "Week 3-4",
              estimatedHours: 6,
              status: "not_started",
              currentEvidence: "Missing container files"
            }
          ]
        },
        history: []
      }
    });

    render(
      <MemoryRouter>
        <RoadmapPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Add caching layer")).toBeInTheDocument();
      expect(screen.getByText("Containerize service")).toBeInTheDocument();
    });
  });

  it("CareerCoachPage syncs persisted history and toggles user-scoped Knowledge Base UI", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/coach/history") {
        return Promise.resolve({
          data: {
            messages: [
              { _id: "u1", role: "user", content: "How do I raise readiness?" },
              { _id: "a1", role: "assistant", content: "Focus on backend tests and Docker.", actions: ["Practice Docker"] }
            ]
          }
        });
      }
      if (url === "/knowledge/documents") {
        return Promise.resolve({
          data: {
            documents: [{ documentId: "doc-1", title: "Distributed Systems Notes", chunks: 2 }]
          }
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter>
        <CareerCoachPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("CareerIntelix AI Coach")).toBeInTheDocument();
      expect(screen.getByText(/Focus on backend tests and Docker\./)).toBeInTheDocument();
    });

    const kbToggle = screen.getByRole("button", { name: /Knowledge Base \(1\)/i });
    fireEvent.click(kbToggle);

    expect(screen.getByText(/Distributed Systems Notes/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Add RAG Note/i })).toBeInTheDocument();
  });

  it("GitHubIntelligencePage and LinkedInIntelligencePage render compliant import workflows", async () => {
    api.get.mockResolvedValue({ data: { snapshot: null } });

    const { unmount } = render(
      <MemoryRouter>
        <GitHubIntelligencePage />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/octocat/i)).toBeInTheDocument();
    });
    unmount();

    render(
      <MemoryRouter>
        <LinkedInIntelligencePage />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Upload LinkedIn PDF/i })).toBeInTheDocument();
    });
  });

  it("InterviewPage mounts cleanly without undefined state references", async () => {
    api.get.mockResolvedValueOnce({ data: { resumes: [] } });
    render(
      <MemoryRouter>
        <InterviewPage />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Generate Interview Questions/i })).toBeInTheDocument();
    });
  });
});
