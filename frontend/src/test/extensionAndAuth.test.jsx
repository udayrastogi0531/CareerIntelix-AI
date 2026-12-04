import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AuthPage from "../pages/AuthPage";
import ProfilePage from "../pages/ProfilePage";
import { api } from "../api/client";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: false,
    user: { name: "Test User", email: "user@test.com" },
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
  })
}));

describe("Release C Batch C4-C5: Extension Tokens, Password Strength & Data Export", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("AuthPage displays live password strength meter during Sign Up and OAuth status", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        providers: [
          { id: "google", label: "Google", configured: false },
          { id: "github", label: "GitHub", configured: false }
        ]
      }
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText(/Google \(Unconfigured\)/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Sign Up" }));

    fireEvent.change(screen.getAllByPlaceholderText("Enter your password")[0], { target: { value: "Str0ng!Pass123" } });
    expect(screen.getAllByText(/Password Strength:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Strong").length).toBeGreaterThan(0);
  });

  it("ProfilePage mints scoped Chrome Extension token and renders full data export action", async () => {
    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/dashboard/stats") return Promise.resolve({ data: { stats: { recentActivityFeed: [] } } });
      if (url === "/profile") return Promise.resolve({ data: { profile: { personalization: {}, profile: {} } } });
      if (url === "/auth/extension-tokens") return Promise.resolve({ data: { tokens: [] } });
      return Promise.resolve({ data: {} });
    });

    vi.spyOn(api, "post").mockResolvedValue({
      data: {
        token: "ciext_mocked123456",
        tokenRecord: { _id: "tok-1", label: "Chrome Extension", tokenPrefix: "ciext_mocked" }
      }
    });

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText(/Connect CareerIntelix Chrome Extension/i)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Download Full Data Export \(JSON\)/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Authorize Chrome Extension/i }));
    await waitFor(() => expect(screen.getByText("ciext_mocked123456")).toBeInTheDocument());
  });

  it("AuthPage completes Google OAuth callback when code and state query params are present", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        providers: [
          { id: "google", label: "Google", configured: true },
          { id: "github", label: "GitHub", configured: false }
        ]
      }
    });
    const postSpy = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        success: true,
        token: "jwt-oauth-test-token",
        user: { id: "u-oauth", name: "OAuth User", email: "oauth@test.com", isVerified: true }
      }
    });

    render(
      <MemoryRouter initialEntries={["/auth?code=auth-code-123&state=signed-state-456"]}>
        <AuthPage />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(postSpy).toHaveBeenCalledWith("/auth/oauth/google/callback", {
        code: "auth-code-123",
        state: "signed-state-456"
      })
    );
  });
});
