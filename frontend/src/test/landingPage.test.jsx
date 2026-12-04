import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LandingPage from "../pages/LandingPage";
import { ThemeProvider } from "../context/ThemeContext";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: false })
}));

describe("Phase 2 CareerIntelix SaaS Landing Page", () => {
  it("renders CareerIntelix AI branding, Sample Preview labels, and interactive preview tabs cleanly", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText(/Your Intelligent Career Operating System/i)).toBeInTheDocument();
    expect(screen.getByText(/Illustrative Sample Output/i)).toBeInTheDocument();
    expect(screen.getByText(/Resume Section & Keyword Diagnostics/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /JD Match Matrix/i }));
    expect(screen.getByText(/Target Role: Backend Software Engineer/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Voice Interview/i }));
    expect(screen.getByText(/No facial, emotion, or accent scoring/i)).toBeInTheDocument();
  });

  it("switches workflow steps and expands FAQ items without fabricated claims", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByText(/Analyze Job Descriptions & Match Gaps/i));
    expect(screen.getByText(/Deterministic Requirement Matrix \+ Priority Skills/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Does the platform scrape LinkedIn/i));
    expect(screen.getByText(/never scrapes restricted pages/i)).toBeInTheDocument();
  });
});
