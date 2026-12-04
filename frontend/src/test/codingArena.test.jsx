import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CodingArenaPage from "../pages/CodingArenaPage";
import { api } from "../api/client";

describe("Release C Batch C2: Coding Arena & Project Mentor", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders problem bank, submits review, and displays honest sandbox boundary when unconfigured", async () => {
    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/coding/problems") {
        return Promise.resolve({
          data: {
            sandboxConfigured: false,
            problems: [
              {
                id: "two-sum-hashmap",
                mode: "dsa",
                title: "Two Sum Indices",
                difficulty: "Easy",
                category: "Arrays & HashMaps",
                prompt: "Find indices adding to target.",
                constraints: ["O(n) time"],
                starterCode: { javascript: "function twoSum() {}" }
              }
            ]
          }
        });
      }
      return Promise.resolve({ data: { submissions: [] } });
    });

    vi.spyOn(api, "post").mockImplementation((url) => {
      if (url === "/coding/execute") {
        return Promise.reject({
          response: { data: { message: "Isolated code execution sandbox is not configured on this deployment." } }
        });
      }
      return Promise.resolve({
        data: {
          submission: {
            _id: "sub-1",
            problemId: "two-sum-hashmap",
            problemTitle: "Two Sum Indices",
            language: "javascript",
            status: "reviewed",
            aiReview: {
              available: true,
              summary: "Uses hash map lookup cleanly.",
              timeComplexity: "O(n)",
              spaceComplexity: "O(n)",
              edgeCases: ["Duplicate element values"]
            }
          }
        }
      });
    });

    render(
      <MemoryRouter>
        <CodingArenaPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getAllByText("Two Sum Indices").length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole("button", { name: /Submit for AI Code Review/i }));
    await waitFor(() => expect(screen.getByText(/Uses hash map lookup cleanly/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /Run in Sandbox/i }));
    await waitFor(() => expect(screen.getByText(/Isolated code execution sandbox is not configured/i)).toBeInTheDocument());
  });
});
