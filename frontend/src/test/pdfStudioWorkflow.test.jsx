import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResumeBuilderPage from "../pages/ResumeBuilderPage";
import ResumeImportModal from "../components/studio/ResumeImportModal";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

vi.mock("../components/studio/PdfPreviewViewer", () => ({
  default: ({ title }) => <div data-testid="mock-pdf-viewer">{title}</div>
}));

describe("Resume Studio, Empty Score Truthfulness, and Safe Import", () => {
  beforeEach(() => {
    localStorage.clear();
    api.get.mockImplementation((url) => {
      if (url === "/resumes") return Promise.resolve({ data: { resumes: [] } });
      if (url === "/latex/templates") return Promise.resolve({ data: { templates: [] } });
      return Promise.resolve({ data: {} });
    });
    api.post.mockResolvedValue({ data: { resume: { _id: "new-1", title: "Imported CV" } } });
  });

  it("shows 0% empty status instead of a false 18% baseline on blank resumes", async () => {
    render(
      <MemoryRouter>
        <ResumeBuilderPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/0% · Empty/i)).toBeInTheDocument();
    expect(screen.queryByText(/18%/i)).not.toBeInTheDocument();
  });

  it("defaults ResumeImportModal to Create New Resume and requires confirmation for Replace", async () => {
    const existing = [
      { _id: "r-existing", title: "Master Backend CV" }
    ];

    render(
      <MemoryRouter>
        <ResumeImportModal
          open
          resumes={existing}
          activeResumeId="r-existing"
          onClose={() => {}}
        />
      </MemoryRouter>
    );

    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(["%PDF-1.4 sample"], "updated-resume.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText("updated-resume.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Replace Target Fields/i }));
    const uploadBtn = screen.getByRole("button", { name: /Upload & Extract Resume/i });
    expect(uploadBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("checkbox"));
    expect(uploadBtn).not.toBeDisabled();

    fireEvent.click(uploadBtn);
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/resumes/upload",
        expect.any(FormData),
        expect.objectContaining({ headers: { "Content-Type": "multipart/form-data" } })
      );
    });
  });
});
