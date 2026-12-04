import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProfessionalIntelligencePage from "../pages/ProfessionalIntelligencePage";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

beforeEach(() => {
  api.get.mockResolvedValue({
    data: {
      intelligence: {
        connectedProfileCount: 2,
        evidenceCoverageNote: "Analyzing 2 of 3 primary profile sources.",
        canonicalSkillGraph: [
          {
            skill: "Node.js",
            category: "backend",
            sources: ["resume-reported", "repository-supported"],
            evidenceStrength: "multi-source-evidenced",
            evidenceReferences: [{ reference: "Master SWE Resume" }],
            userConfirmed: false
          }
        ],
        summary: { totalUniqueSkills: 1, multiSourceCount: 1, primaryResumeSkillsCount: 1 },
        targetAlignment: { targetRole: "Backend Engineer", coveragePercent: 65, requiredSkillsMatched: ["Node.js"], requiredSkillsMissing: ["Docker"] },
        reviewSuggestions: [],
        memoryNotes: [{ id: "m1", label: "Location", value: "Remote" }],
        timeline: [{ id: "t1", type: "resume", title: "Resume updated: Master SWE Resume", date: "2026-12-04T00:00:00Z" }],
        sourcesDetail: { resume: { title: "Master SWE Resume" }, github: null, linkedin: null }
      }
    }
  });
  api.put.mockResolvedValue({ data: { memoryNotes: [] } });
});

describe("Release B Batch B3: Interactive AI Career Twin", () => {
  it("renders skill graph, what-if simulator, editable memory, and timeline", async () => {
    render(
      <MemoryRouter>
        <ProfessionalIntelligencePage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Readiness What-If Simulator/i)).toBeInTheDocument();
    expect(screen.getByText("Simulated: 65%")).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Connect \/ deepen GitHub project evidence/i));
    expect(screen.getByText("Simulated: 77%")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Preference label/i), { target: { value: "Work Auth" } });
    fireEvent.change(screen.getByPlaceholderText(/Context note/i), { target: { value: "India" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(
        "/intelligence/memory",
        expect.objectContaining({
          memoryNotes: [
            { label: "Location", value: "Remote" },
            { label: "Work Auth", value: "India" }
          ]
        })
      );
    });
  });
});
