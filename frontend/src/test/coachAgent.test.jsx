import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AssistantPage from "../pages/AssistantPage";
import CareerCoachPage from "../pages/CareerCoachPage";
import { api } from "../api/client";

describe("Release B Batch B4: Multi-Thread Coach & Controlled Agentic Assistant", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("CareerCoachPage loads server threads, supports search filtering, and creates named threads", async () => {
    const getSpy = vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/coach/threads") {
        return Promise.resolve({
          data: {
            threads: [
              { _id: "th-1", title: "Google Interview Prep", pinned: true, archived: false, lastMessagePreview: "STAR prep" },
              { _id: "th-2", title: "Resume Summary Polish", pinned: false, archived: false, lastMessagePreview: "Summary tips" }
            ]
          }
        });
      }
      if (url === "/coach/threads/th-1/messages") {
        return Promise.resolve({
          data: {
            messages: [
              { _id: "m1", role: "assistant", content: "Loaded server thread messages.", createdAt: new Date().toISOString() }
            ]
          }
        });
      }
      return Promise.resolve({ data: { messages: [], documents: [] } });
    });

    render(
      <MemoryRouter>
        <CareerCoachPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Google Interview Prep")).toBeInTheDocument();
      expect(screen.getByText("Resume Summary Polish")).toBeInTheDocument();
      expect(screen.getByText(/Loaded server thread messages/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Search threads"), { target: { value: "Google" } });
    expect(screen.getByText("Google Interview Prep")).toBeInTheDocument();
    expect(screen.queryByText("Resume Summary Polish")).toBeNull();
    expect(getSpy).toHaveBeenCalledWith("/coach/threads", { params: { archived: true } });
  });

  it("AssistantPage plans controlled run, displays human approval gate, and executes approved write action", async () => {
    vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/assistant/runs") return Promise.resolve({ data: { runs: [] } });
      if (url === "/resumes") return Promise.resolve({ data: { resumes: [{ _id: "res-1", title: "Core Resume" }] } });
      if (url === "/job/descriptions") return Promise.resolve({ data: { descriptions: [{ _id: "jd-1", title: "Backend Engineer", company: "Acme" }] } });
      return Promise.resolve({ data: {} });
    });

    vi.spyOn(api, "post").mockImplementation((url) => {
      if (url === "/assistant/plan") {
        return Promise.resolve({
          data: {
            run: {
              _id: "run-1",
              goal: "Tailor a separate resume copy",
              actionType: "tailor_resume_for_job",
              status: "awaiting_approval",
              createdAt: new Date().toISOString(),
              steps: [
                { stepIndex: 0, mode: "read", title: "Inspect resume", status: "completed", outputSummary: { skillsCount: 5 } },
                { stepIndex: 1, mode: "write", title: "Fork tailored resume copy", status: "awaiting_approval" }
              ],
              pendingApproval: {
                stepIndex: 1,
                tool: "propose_resume_tailor",
                description: "Creates a NEW forked resume copy without overwriting Core Resume.",
                previewPayload: { sourceResumeId: "res-1", targetRole: "Backend Engineer" }
              },
              auditLog: [{ actor: "system", action: "approval_gate", detail: "Paused for approval" }]
            }
          }
        });
      }
      if (url === "/assistant/runs/run-1/approve") {
        return Promise.resolve({
          data: {
            run: {
              _id: "run-1",
              goal: "Tailor a separate resume copy",
              actionType: "tailor_resume_for_job",
              status: "completed",
              createdAt: new Date().toISOString(),
              pendingApproval: null,
              steps: [
                {
                  stepIndex: 1,
                  mode: "write",
                  title: "Fork tailored resume copy",
                  status: "completed",
                  outputSummary: { entityType: "resume", entityId: "res-fork-1", link: "/builder?resumeId=res-fork-1" }
                }
              ],
              auditLog: [{ actor: "user", action: "approved_and_executed", detail: "Created resume" }]
            }
          }
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter>
        <AssistantPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText(/Run Controlled Plan/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Run Controlled Plan/i }));

    await waitFor(() => {
      expect(screen.getByText(/Human Approval Gate/i)).toBeInTheDocument();
      expect(screen.getByText(/Approve & Execute Write Tool/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Approve & Execute Write Tool/i }));

    await waitFor(() => {
      expect(screen.getByText(/Open created artifact/i)).toBeInTheDocument();
    });
  });
});
