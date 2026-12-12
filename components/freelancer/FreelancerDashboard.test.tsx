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
import { decodeShareState, encodeShareState } from "@/lib/share";
import { seedFromAnswers } from "@/lib/studio/seed";
import { readEstimateReference, referenceTotal } from "@/lib/estimate-reference";
import { priceRange } from "@/lib/freelancer-estimate";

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
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  sessionStorage.clear();
  authFetch.mockReset();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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

describe("estimate studio", () => {
  const chosenLink = "https://rhea.example/b#d=" + encodeShareState({
    ...state,
    answers: [{ itemId: "pages", topicId: "pages", choice: "A", value: "One scrolling page", status: "confirmed", at: "2026-12-11" }],
  });
  it("updates prices immediately and restores saved hours and rate after refresh and another import", async () => {
    const { unmount } = render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
    await screen.findByText("No briefs yet. Import a client link to get started.");
    importLink(chosenLink);
    await screen.findByText("Client brief imported.");
    fireEvent.click(screen.getByRole("button", { name: "Project estimate" }));
    fireEvent.change(screen.getByLabelText("Your hourly rate"), { target: { value: "500" } });
    const low = screen.getByLabelText("One scrolling page low hours");
    const high = screen.getByLabelText("One scrolling page high hours");
    fireEvent.change(high, { target: { value: "8" } });
    fireEvent.change(low, { target: { value: "6" } });
    expect(screen.getAllByText("₹3,000 – ₹4,000").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Copy estimate link" }));
    const sharedLink = (await screen.findByLabelText("Client estimate link") as HTMLInputElement).value;
    const reference = readEstimateReference(new URL(sharedLink).hash);
    expect(priceRange(referenceTotal(reference).hours, reference.rate)).toBe(screen.getByTestId("project-total").textContent);
    fireEvent.change(low, { target: { value: "9" } });
    expect(screen.getByRole("button", { name: "Save estimate" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Copy estimate link" })).toBeDisabled();
    expect(screen.queryByLabelText("Client estimate link")).not.toBeInTheDocument();
    fireEvent.change(low, { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Save estimate" }));
    await screen.findByText("Estimate saved with this brief.");
    importLink(link);
    await screen.findByText("(2)");
    fireEvent.click(screen.getByRole("button", { name: "Project estimate" }));
    expect(screen.getByLabelText("Your hourly rate")).toHaveValue(500);
    unmount();
    render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
    await screen.findByText("(2)");
    const projects = screen.getAllByRole("button", { name: /Website · Build a website/ });
    fireEvent.click(projects[1]);
    fireEvent.click(screen.getByRole("button", { name: "Project estimate" }));
    expect(screen.getByLabelText("One scrolling page low hours")).toHaveValue(6);
    expect(screen.getByLabelText("One scrolling page high hours")).toHaveValue(8);
    expect(screen.getByLabelText("Your hourly rate")).toHaveValue(500);
  });
});

it("updates the same account brief and surfaces failed saves without losing edits", async () => {
  const user = { ...guest, guest: false, id: "account-1" };
  const record = {
    _id: "account-brief",
    title: "Website · Example",
    state: { kind: "freelancer-import-v1", encoded },
    updatedAt: "2026-12-11T00:00:00.000Z",
  };
  authFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ briefs: [record] }) });
  authFetch.mockResolvedValueOnce({ ok: false, json: async () => ({ message: "Save temporarily unavailable." }) });
  authFetch.mockImplementationOnce(async (_url, init) => {
    const payload = JSON.parse(init.body);
    expect(payload.id).toBe(record._id);
    expect(payload.state.encoded).toBe(encoded);
    expect(payload.state.estimate.rate).toEqual({ amount: 750, currency: "INR" });
    return { ok: true, json: async () => ({ brief: { ...record, state: payload.state } }) };
  });
  render(<FreelancerDashboard user={user} onLogout={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: /Website · Example/ }));
  fireEvent.click(screen.getByRole("button", { name: "Project estimate" }));
  fireEvent.change(screen.getByLabelText("Your hourly rate"), { target: { value: "750" } });
  fireEvent.click(screen.getByRole("button", { name: "Save estimate" }));
  await screen.findByText("Save temporarily unavailable.");
  expect(screen.getByLabelText("Your hourly rate")).toHaveValue(750);
  fireEvent.click(screen.getByRole("button", { name: "Save estimate" }));
  await screen.findByText("Estimate saved with this brief.");
  expect(screen.getByText("(1)")).toBeInTheDocument();
});

it("copies the prioritized open questions", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const previous = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
    await screen.findByText("No briefs yet. Import a client link to get started.");
    importLink(link);
    await screen.findByText("Client brief imported.");
    fireEvent.click(screen.getByRole("button", { name: "Project estimate" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy open questions" }));
    await screen.findByText("Questions copied.");
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("1. [Blocks work]"));
  } finally {
    if (previous) Object.defineProperty(navigator, "clipboard", previous);
    else Reflect.deleteProperty(navigator, "clipboard");
  }
});

it("changes the design preview and hypothetical price with the slider, preserving and restoring the original choice", async () => {
  const selected = { ...state, answers: [{ itemId: "budget", topicId: "budget", choice: "B" as const, value: "Full custom build with tailored design and polish", status: "confirmed" as const, at: "2026-12-11" }] };
  const { unmount } = render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await screen.findByText("No briefs yet. Import a client link to get started.");
  importLink("https://rhea.example/b#d=" + encodeURIComponent(encodeShareState(selected)));
  await screen.findByText("Client brief imported.");
  fireEvent.click(screen.getByRole("button", { name: "Design playground" }));
  fireEvent.change(screen.getByLabelText("Your hourly rate"), { target: { value: "1000" } });
  const slider = screen.getByRole("slider", { name: "Design budget" });
  expect(slider).toHaveValue("2");
  expect(screen.getByTestId("design-tier")).toHaveTextContent("Tailored");
  const originalTotal = screen.getByTestId("project-total").textContent;
  expect(screen.getByTestId("design-cost")).toHaveTextContent("₹3,000 – ₹6,000");
  expect(screen.getByText(/Custom design example:/)).toBeInTheDocument();
  fireEvent.change(slider, { target: { value: "0" } });
  expect(screen.getByTestId("design-tier")).toHaveTextContent("Essential");
  expect(screen.getByTestId("design-cost")).toHaveTextContent("₹1,000 – ₹3,000");
  expect(screen.getByText(/Starter design example:/)).toBeInTheDocument();
  expect(screen.getByText(/Client selected: Tailored/)).toBeInTheDocument();
  fireEvent.change(slider, { target: { value: "1" } });
  expect(screen.getByText(/Refined design example:/)).toBeInTheDocument();
  expect(screen.getByTestId("project-total")).toHaveTextContent(originalTotal!);
  fireEvent.click(screen.getByRole("button", { name: "Project estimate" }));
  expect(screen.queryByRole("slider", { name: "Design budget" })).not.toBeInTheDocument();
  expect(screen.getByTestId("project-total")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Design playground" }));
  expect(screen.getByRole("slider", { name: "Design budget" })).toHaveValue("1");
  fireEvent.click(screen.getByRole("button", { name: "Save design scenario" }));
  await screen.findByText("Estimate saved with this brief.");
  expect(JSON.parse(sessionStorage.getItem("rhea-freelancer-guest:guest-1")!)[0].state.encoded).toBe(encodeShareState(selected));
  unmount();
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: /Website · Build a website/ }));
  fireEvent.click(screen.getByRole("button", { name: "Design playground" }));
  expect(screen.getByRole("slider", { name: "Design budget" })).toHaveValue("1");
});

it("persists component designs separately from the imported client brief and confirmed estimate", async () => {
  const { unmount } = render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await screen.findByText("No briefs yet. Import a client link to get started.");
  importLink("https://rhea.example/b#d=" + encodeURIComponent(encoded));
  await screen.findByText("Client brief imported.");
  fireEvent.click(screen.getByRole("button", { name: "Design playground" }));
  fireEvent.change(screen.getByLabelText("Your hourly rate"), { target: { value: "1000" } });
  const originalTotal = screen.getByTestId("project-total").textContent;
  fireEvent.click(screen.getByRole("button", { name: "Hero: Immersive" }));
  expect(screen.getByTestId("design-extra")).toHaveTextContent("₹1,500 – ₹3,000");
  expect(screen.getByTestId("project-total")).toHaveTextContent(originalTotal!);
  fireEvent.click(screen.getByRole("button", { name: "Save design scenario" }));
  await screen.findByText("Estimate saved with this brief.");
  const record = JSON.parse(sessionStorage.getItem("rhea-freelancer-guest:guest-1")!)[0];
  expect(record.state.encoded).toBe(encoded);
  expect(record.state.estimate.proposal.layout).toBe("editorial");
  expect(record.state.estimate.proposal.visual).toBeDefined();

  unmount();
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: /Website · Build a website/ }));
  fireEvent.click(screen.getByRole("button", { name: "Design playground" }));
  expect(screen.getByRole("button", { name: "Hero: Immersive", pressed: true })).toBeInTheDocument();
  expect(screen.getByTestId("design-extra")).toHaveTextContent("₹1,500 – ₹3,000");
  expect(screen.getByTestId("project-total")).toHaveTextContent(originalTotal!);
});


it("preserves and opens the client's Studio design from a v4 brief without changing the scope", async () => {
  const shared = {
    ...state,
    v: 4 as const,
    design: seedFromAnswers(null, [], { now: "2026-12-12T00:00:00.000Z" }),
  };
  const encodedV4 = encodeShareState(shared);
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await screen.findByText("No briefs yet. Import a client link to get started.");
  importLink("https://rhea.example/b#" + new URLSearchParams({ d: encodedV4 }).toString());
  await screen.findByText("Client brief imported.");
  const designLink = screen.getByRole("link", { name: /Open client design/ });
  const target = new URL(designLink.getAttribute("href")!, "https://rhea.example");
  expect(target.pathname).toBe("/b");
  expect(decodeShareState(new URLSearchParams(target.hash.slice(1)).get("d")!)).toEqual(shared);
  expect(screen.getByText(state.text)).toBeInTheDocument();
});
