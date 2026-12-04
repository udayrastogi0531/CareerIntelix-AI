import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { estimateStudioDiagnostics } from "../utils/localAtsEstimator";
import SortableSectionList from "../components/studio/SortableSectionList";
import VersionCompareModal from "../components/studio/VersionCompareModal";
import StudioDiagnosticsRail from "../components/studio/StudioDiagnosticsRail";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn()
  }
}));

beforeEach(() => {
  api.get.mockResolvedValue({ data: { versions: [] } });
  api.post.mockResolvedValue({ data: {} });
});

describe("Phase 4 Resume Studio Components & Diagnostics", () => {
  it("estimateStudioDiagnostics computes deterministic word density, overflow flag, and JD gaps", () => {
    const dense = estimateStudioDiagnostics(
      {
        title: "Backend Engineer",
        fullName: "Aarav Sharma",
        email: "aarav@example.com",
        summary: "Distributed systems backend engineer scaling Node.js microservices and PostgreSQL databases across clusters.",
        skills: "Node.js, PostgreSQL, Redis, Docker, TypeScript",
        experience: [{ description: "Architected distributed API gateway reducing p99 latency by 35% for 20k users." }],
        education: [{ institution: "IIIT", degree: "B.Tech" }],
        projects: [{ description: "Built Redis caching layer" }]
      },
      "Looking for Node.js, Kubernetes, GraphQL experience"
    );

    expect(dense.heuristicScore).toBeGreaterThan(70);
    expect(dense.overflowWarning).toBe(false);
    expect(dense.quantifiedBullets).toBe(1);
    expect(dense.missingKeywords).toContain("kubernetes");
    expect(dense.missingKeywords).toContain("graphql");
  });

  it("SortableSectionList supports accessible up/down section reordering", () => {
    const onChange = vi.fn();
    render(<SortableSectionList sectionOrder={["summary", "skills", "experience"]} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("Move skills up"));
    expect(onChange).toHaveBeenCalledWith(["skills", "summary", "experience"]);
  });

  it("StudioDiagnosticsRail triggers undo, docx export, and compare callbacks", () => {
    const onUndo = vi.fn();
    const onExportDocx = vi.fn();
    const onOpenCompare = vi.fn();

    render(
      <MemoryRouter>
        <StudioDiagnosticsRail
          diagnostics={{
            heuristicScore: 82,
            wordCount: 310,
            estimatedPages: 1,
            overflowWarning: false,
            bulletCount: 4,
            strongVerbBullets: 3,
            quantifiedBullets: 2,
            jdMatchPreview: 65,
            missingKeywords: ["kubernetes"]
          }}
          jobText="Kubernetes"
          onJobTextChange={() => {}}
          canUndo
          canRedo={false}
          onUndo={onUndo}
          onRedo={() => {}}
          onOpenCompare={onOpenCompare}
          onExportDocx={onExportDocx}
          onExportPdf={() => {}}
          exportingPdf={false}
          resumeId="res-1"
          onHandoffToStudio={() => {}}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /Undo/i }));
    fireEvent.click(screen.getByRole("button", { name: /Export DOCX/i }));
    fireEvent.click(screen.getByRole("button", { name: /Versions/i }));

    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onExportDocx).toHaveBeenCalledTimes(1);
    expect(onOpenCompare).toHaveBeenCalledTimes(1);
  });

  it("VersionCompareModal loads and restores snapshot via API", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/resumes/r1/versions") {
        return Promise.resolve({
          data: { versions: [{ _id: "v1", label: "Pre-edit", reason: "manual", createdAt: "2026-12-01T00:00:00Z" }] }
        });
      }
      if (url === "/resumes/r1/versions/v1") {
        return Promise.resolve({
          data: { version: { snapshot: { summary: "Old summary text", skills: ["Node.js"], experience: [], projects: [] } } }
        });
      }
      return Promise.resolve({ data: {} });
    });

    const onRestored = vi.fn();
    render(
      <VersionCompareModal
        open
        onClose={() => {}}
        resumeId="r1"
        currentForm={{ summary: "Current summary", skills: "Node.js, React", experience: [], projects: [] }}
        onRestored={onRestored}
      />
    );

    expect(await screen.findByText("Old summary text")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Restore This Version/i }));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/resumes/r1/versions/v1/restore");
    });
  });
});
