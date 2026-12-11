// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FreelancerDashboard } from "./FreelancerDashboard";
import { encodeShareState } from "@/lib/share";

const authFetch = vi.hoisted(() => vi.fn());
vi.mock("@/components/auth/AuthProvider", () => ({
  useAuth: () => ({ authFetch }),
}));
vi.mock("@/components/stage/OptionContent", () => ({
  OptionContent: () => <p>Option preview</p>,
}));
const guest = {
  id: "guest-1",
  name: "Guest",
  email: "guest@rhea.local",
  role: "freelancer" as const,
  guest: true,
};
const state = {
  v: 3 as const,
  projectType: "website" as const,
  text: "Build a website with a contact form.",
  answers: [],
  aiAnswers: [],
  briefEdits: {},
  changeRequests: [],
  decisionLog: [],
};
const encoded = encodeShareState(state);
const link = "https://rhea.example/b#d=" + encoded;

function importLink(value: string) {
  fireEvent.change(screen.getByLabelText("Import a client brief"), {
    target: { value },
  });
  fireEvent.click(screen.getByRole("button", { name: "Import brief" }));
}

beforeEach(() => {
  sessionStorage.clear();
  authFetch.mockReset();
});
afterEach(cleanup);

describe("freelancer dashboard", () => {
  it("imports a guest brief, avoids duplicate imports and restores it after remount", async () => {
    const { unmount } = render(
      <FreelancerDashboard user={guest} onLogout={vi.fn()} />,
    );
    await screen.findByText(
      "No briefs yet. Import a client link to get started.",
    );
    importLink(link);
    await screen.findByText("Client brief imported.");
    expect(screen.getByText("Original client request")).toBeInTheDocument();
    importLink(link);
    await screen.findByText("Already saved. Opened the existing brief.");
    expect(screen.getByText("(1)")).toBeInTheDocument();
    expect(authFetch).not.toHaveBeenCalled();
    unmount();
    render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
    await screen.findByText("(1)");
    fireEvent.click(
      screen.getByRole("button", { name: /Website · Build a website/ }),
    );
    expect(screen.getByText(state.text)).toBeInTheDocument();
  });
  it("rejects malformed links without saving them", async () => {
    render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
    await screen.findByText(
      "No briefs yet. Import a client link to get started.",
    );
    importLink("https://rhea.example/b#d=invalid");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "not a valid Rhea brief link",
    );
    expect(screen.getByText("(0)")).toBeInTheDocument();
  });
  it("loads and saves account-scoped records through the authenticated API", async () => {
    const user = { ...guest, guest: false, id: "account-1" };
    const saved = {
      _id: "saved-1",
      title: "Website · Build a website with a contact form.",
      state: { kind: "freelancer-import-v1", encoded },
      updatedAt: new Date().toISOString(),
    };
    authFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ briefs: [] }),
    });
    authFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ brief: saved }),
    });
    render(<FreelancerDashboard user={user} onLogout={vi.fn()} />);
    await screen.findByText(
      "No briefs yet. Import a client link to get started.",
    );
    importLink(link);
    await screen.findByText("Client brief imported.");
    expect(authFetch).toHaveBeenCalledWith("/api/briefs", {
      cache: "no-store",
    });
    expect(authFetch).toHaveBeenCalledWith(
      "/api/briefs",
      expect.objectContaining({ method: "POST" }),
    );
    await waitFor(() => expect(screen.getByText("(1)")).toBeInTheDocument());
    expect(sessionStorage.length).toBe(0);
  });
});
