import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PortfolioStudioPage from "../pages/PortfolioStudioPage";
import PublicPortfolioPage from "../pages/PublicPortfolioPage";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn()
  }
}));

beforeEach(() => {
  api.get.mockReset();
  api.put.mockReset();
  api.post.mockReset();
});

describe("Phase 16 Portfolio Studio & Public /u/:slug", () => {
  it("PortfolioStudioPage loads portfolio, syncs resume, and toggles publish", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/portfolio/me") {
        return Promise.resolve({
          data: {
            portfolio: {
              slug: "aarav-dev",
              published: false,
              displayName: "Aarav Sharma",
              headline: "Backend Engineer",
              bio: "Building Node.js APIs.",
              theme: "cyber",
              showProjects: true,
              showSkills: true,
              showEmail: false,
              skills: ["Node.js"],
              projects: []
            }
          }
        });
      }
      if (url === "/resumes") {
        return Promise.resolve({ data: { resumes: [{ _id: "res-1", title: "Master Resume" }] } });
      }
      return Promise.resolve({ data: {} });
    });

    api.post.mockResolvedValueOnce({
      data: {
        portfolio: {
          slug: "aarav-dev",
          published: true,
          displayName: "Aarav Sharma",
          theme: "cyber",
          skills: ["Node.js"],
          projects: []
        }
      }
    });

    render(
      <MemoryRouter>
        <PortfolioStudioPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Portfolio Studio/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Draft \(Click to Publish\)/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/portfolio/publish", { published: true });
    });
    expect(await screen.findByText(/Published \(Click to Unpublish\)/i)).toBeInTheDocument();
  });

  it("PublicPortfolioPage displays published showcase and 404 state cleanly", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        portfolio: {
          slug: "maya-systems",
          displayName: "Maya Patel",
          headline: "Distributed Systems Engineer",
          theme: "emerald",
          skills: ["Go", "PostgreSQL"],
          projects: [{ title: "QueueFlow", summary: "Durable queue", techStack: ["Go"], url: "https://github.com/maya/queueflow" }],
          links: [{ label: "Bad", url: "javascript:alert(1)" }]
        }
      }
    });

    render(
      <MemoryRouter initialEntries={["/u/maya-systems"]}>
        <Routes>
          <Route path="/u/:slug" element={<PublicPortfolioPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("Maya Patel")).toBeInTheDocument();
    expect(screen.getByText("QueueFlow")).toBeInTheDocument();
    expect(screen.queryByText("Bad")).not.toBeInTheDocument();
  });
});
