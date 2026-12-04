import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import InterviewPage from "../pages/InterviewPage";
import InterviewAnalyticsPage from "../pages/InterviewAnalyticsPage";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn()
  }
}));

beforeEach(() => {
  api.get.mockImplementation((url) => {
    if (url === "/resumes") {
      return Promise.resolve({ data: { resumes: [{ _id: "res-1", title: "SWE Resume" }] } });
    }
    if (url === "/interviews/capabilities") {
      return Promise.resolve({ data: { capabilities: { defaultAdapter: "web_speech", adapters: [] } } });
    }
    if (url === "/job/descriptions") {
      return Promise.resolve({ data: { descriptions: [] } });
    }
    if (url === "/interviews/sess-1") {
      return Promise.resolve({
        data: {
          session: {
            _id: "sess-1",
            role: "Backend Engineer",
            company: "Stripe",
            interviewMode: "system_design",
            difficulty: "hard",
            evaluation: {
              overallScore: 8.5,
              perQuestion: [
                { question: "Design a rate limiter", answer: "Redis sliding window", score: 8.5, strengths: ["Atomic counters"], feedback: "Clear design" }
              ]
            },
            turns: [{ turnIndex: 0, wpm: 132, fillerCount: 1 }]
          }
        }
      });
    }
    return Promise.resolve({ data: {} });
  });
  api.post.mockResolvedValue({
    data: {
      session: {
        _id: "sess-1",
        state: "READY",
        questions: ["Describe a high-scale API bottleneck you resolved."],
        questionMeta: [{ difficulty: "Medium" }],
        answers: [""],
        turns: []
      }
    }
  });
});

describe("Release B Batch B1: Voice Interview Studio & Analytics", () => {
  it("InterviewPage offers 9 modes and starts turn-based session cleanly", async () => {
    render(
      <MemoryRouter>
        <InterviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Real-Time Interview Studio/i)).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /System Design Architecture/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Academic Viva/i })).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Stripe/i), { target: { value: "Stripe" } });
    fireEvent.change(screen.getByPlaceholderText(/Backend Engineer/i), { target: { value: "Backend Engineer" } });
    fireEvent.click(screen.getByRole("button", { name: /Generate Interview Questions/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/interviews/generate",
        expect.objectContaining({ company: "Stripe", role: "Backend Engineer", interviewMode: "behavioral" })
      );
    });
    expect((await screen.findAllByText(/Describe a high-scale API bottleneck/i)).length).toBeGreaterThanOrEqual(1);
  });

  it("InterviewAnalyticsPage renders rubric score, measured WPM, and disclaimer", async () => {
    render(
      <MemoryRouter initialEntries={["/interview/sess-1/results"]}>
        <Routes>
          <Route path="/interview/:sessionId/results" element={<InterviewAnalyticsPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect((await screen.findAllByText(/8\.5/)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/132 WPM avg/i)).toBeInTheDocument();
    expect(screen.getByText(/never infers emotion, facial expressions/i)).toBeInTheDocument();
  });
});
