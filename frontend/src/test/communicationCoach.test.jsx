import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CommunicationCoachPage from "../pages/CommunicationCoachPage";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn()
  }
}));

beforeEach(() => {
  api.get.mockImplementation((url) => {
    if (url === "/communication/prompts") {
      return Promise.resolve({
        data: { prompts: [{ id: "self_intro", label: "Self-Introduction", prompt: "Tell me about yourself." }] }
      });
    }
    return Promise.resolve({ data: { sessions: [] } });
  });
  api.post.mockResolvedValue({
    data: {
      session: {
        _id: "c1",
        scenario: "self_intro",
        languageMode: "Hinglish",
        metrics: { wpm: 120, fillerCount: 0 },
        evaluation: {
          clarityScore: 8,
          structureScore: 9,
          coachingSummary: "Clear explanation of your backend skills.",
          improvedRewrite: "I specialize in Node.js backend systems.",
          grammarNotes: ["Keep tense consistent"]
        },
        createdAt: "2026-12-04T00:00:00Z"
      }
    }
  });
});

describe("Release B Batch B2: AI Communication Coach", () => {
  it("submits transcript with selected language mode and displays clarity/structure feedback", async () => {
    render(
      <MemoryRouter>
        <CommunicationCoachPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/AI Communication Coach/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Click Start Mic or type/i), {
      target: { value: "Hello, I build Node.js and MongoDB services for web products." }
    });
    fireEvent.click(screen.getByRole("button", { name: /Evaluate Communication/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/communication/practice",
        expect.objectContaining({ scenario: "self_intro" })
      );
    });
    expect(await screen.findByText(/Clear explanation of your backend skills/i)).toBeInTheDocument();
  });
});
