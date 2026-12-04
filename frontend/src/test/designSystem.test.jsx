import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import Sidebar from "../components/Sidebar";
import CommandPalette from "../components/CommandPalette";
import Breadcrumbs from "../components/Breadcrumbs";
import { api } from "../api/client";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn()
  }
}));

const ThemeProbe = () => {
  const { theme, resolvedTheme, setTheme, cycleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-state">{`${theme}:${resolvedTheme}`}</span>
      <button type="button" onClick={cycleTheme}>
        Cycle
      </button>
      <button type="button" onClick={() => setTheme("light")}>
        Light
      </button>
    </div>
  );
};

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark", "theme-light");
  document.body.classList.remove("theme-light");
  api.get.mockResolvedValue({ data: { results: [] } });
});

describe("Phase 1 Design System & Global Navigation", () => {
  it("ThemeProvider persists dark/light/system preference and updates DOM attributes", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("theme-state").textContent).toBe("dark:dark");
    fireEvent.click(screen.getByText("Light"));
    expect(screen.getByTestId("theme-state").textContent).toBe("light:light");
    expect(localStorage.getItem("careerintelix_theme")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    fireEvent.click(screen.getByText("Cycle"));
    expect(localStorage.getItem("careerintelix_theme")).toBe("system");
  });

  it("Sidebar renders CareerIntelix branding, collapsible groups, and triggers collapse and search", () => {
    const onToggleCollapse = vi.fn();
    const onOpenSearch = vi.fn();
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Sidebar collapsed={false} onToggleCollapse={onToggleCollapse} onOpenSearch={onOpenSearch} />
      </MemoryRouter>
    );
    expect(screen.getByText("CareerIntelix")).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
    expect(screen.getByText("Resume and ATS")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Learning and Practice/i }));
    expect(screen.queryByText("Coding Arena")).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Collapse sidebar"));
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTitle("Search workspace (Ctrl+K)"));
    expect(onOpenSearch).toHaveBeenCalledTimes(1);
  });

  it("Breadcrumbs renders active route title", () => {
    render(
      <MemoryRouter initialEntries={["/builder"]}>
        <Breadcrumbs />
      </MemoryRouter>
    );
    expect(screen.getByText("AI Resume Studio")).toBeInTheDocument();
  });

  it("CommandPalette queries /api/search for workspace items when typed", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        results: [
          {
            id: "r1",
            type: "resume",
            title: "Backend Distributed Resume",
            subtitle: "Resume · Aarav",
            to: "/builder?resumeId=r1"
          }
        ]
      }
    });

    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette open onClose={onClose} />
      </MemoryRouter>
    );

    const input = screen.getByPlaceholderText(/Search resumes, jobs, interviews/i);
    fireEvent.change(input, { target: { value: "Distributed" } });

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/search?q=Distributed&limit=10");
    });
    expect(await screen.findByText("Backend Distributed Resume")).toBeInTheDocument();
  });
});
