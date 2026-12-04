import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RoadmapPage from "../pages/RoadmapPage";
import { api } from "../api/client";

describe("Release C Batch C1: Roadmap Quizzes & Adaptive Badges", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("RoadmapPage opens milestone concept quiz and displays graded score", async () => {
    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/roadmaps") {
        return Promise.resolve({
          data: {
            active: {
              _id: "rm-1",
              version: 2,
              targetRole: "Backend Engineer",
              completionPercent: 0,
              milestones: [
                {
                  _id: "ms-1",
                  skill: "Docker",
                  priority: "high",
                  linkedSource: "interview_gap",
                  timeline: "2-4 weeks",
                  estimatedHours: 12,
                  status: "not_started",
                  currentEvidence: "Flagged in recent interview",
                  objective: "Build multi-stage container proficiency",
                  miniProject: "Containerize an API service"
                }
              ]
            },
            history: []
          }
        });
      }
      if (url === "/roadmaps/rm-1/milestones/ms-1/quiz") {
        return Promise.resolve({
          data: {
            quiz: {
              roadmapId: "rm-1",
              milestoneId: "ms-1",
              skill: "Docker",
              questions: [
                { id: "q1", prompt: "What proves Docker readiness?", options: ["Keyword", "Tested build", "Copy", "None"] }
              ]
            }
          }
        });
      }
      return Promise.resolve({ data: {} });
    });

    vi.spyOn(api, "post").mockResolvedValue({
      data: {
        quizOutcome: { scorePercent: 100, passed: true, correctCount: 1, totalQuestions: 1 },
        roadmap: {
          _id: "rm-1",
          version: 2,
          targetRole: "Backend Engineer",
          completionPercent: 0,
          milestones: [
            {
              _id: "ms-1",
              skill: "Docker",
              priority: "high",
              linkedSource: "interview_gap",
              timeline: "2-4 weeks",
              estimatedHours: 12,
              status: "in_progress",
              currentEvidence: "Flagged in recent interview",
              objective: "Build multi-stage container proficiency",
              miniProject: "Containerize an API service"
            }
          ]
        }
      }
    });

    render(
      <MemoryRouter>
        <RoadmapPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("interview gap")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Take Concept Quiz/i }));

    await waitFor(() => expect(screen.getByText(/Concept Verification Quiz — Docker/i)).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText("Tested build"));
    fireEvent.click(screen.getByRole("button", { name: /Submit Quiz Answers/i }));

    await waitFor(() => expect(screen.getByText(/Score: 100% \(1\/1\)/i)).toBeInTheDocument());
  });
});
