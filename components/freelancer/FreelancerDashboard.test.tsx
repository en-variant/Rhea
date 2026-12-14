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
import { receivedBriefArchive } from "@/lib/received-brief";
import type { BriefSnapshotState } from "@/lib/snapshots/schema";

const { authFetch, inboxFetch } = vi.hoisted(() => ({ authFetch: vi.fn(), inboxFetch: vi.fn() }));
const routedFetch = (url: string, init?: RequestInit) => url === "/api/conversations" ? inboxFetch(url, init) : authFetch(url, init);
vi.mock("@/components/auth/AuthProvider", () => ({
  useAuth: () => ({ authFetch: routedFetch }),
}));
vi.mock("@/components/studio/ReadOnlyStudio", () => ({ ReadOnlyStudio: () => <p>Client prototype preview</p> }));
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
  inboxFetch.mockReset().mockResolvedValue({ok:true,json:async()=>({conversations:[]})});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("freelancer dashboard", () => {
  it("provides home navigation and an explicit guest exit action", () => {
    render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);

    expect(screen.getByRole("link", { name: "Rhea home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "Exit guest mode" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "My profile" }));
    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute(
      "href",
      "/register?role=freelancer&next=/workspace",
    );
  });

  it("imports a guest brief, avoids duplicate imports and restores it after remount", async () => {
    const { unmount } = render(
      <FreelancerDashboard user={guest} onLogout={vi.fn()} />,
    );
    await screen.findByText(
      "No briefs yet. Upload a file or import a client link to get started.",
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
      "No briefs yet. Upload a file or import a client link to get started.",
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
      "No briefs yet. Upload a file or import a client link to get started.",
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
    await screen.findByText("No briefs yet. Upload a file or import a client link to get started.");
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
    expect(priceRange(referenceTotal(reference).hours, reference.rate!)).toBe(screen.getByTestId("project-total").textContent);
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
    await screen.findByText("No briefs yet. Upload a file or import a client link to get started.");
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
  await screen.findByText("No briefs yet. Upload a file or import a client link to get started.");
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
  await screen.findByText("No briefs yet. Upload a file or import a client link to get started.");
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
  await screen.findByText("No briefs yet. Upload a file or import a client link to get started.");
  importLink("https://rhea.example/b#" + new URLSearchParams({ d: encodedV4 }).toString());
  await screen.findByText("Client brief imported.");
  const designLink = screen.getByRole("link", { name: /Open client design/ });
  const target = new URL(designLink.getAttribute("href")!, "https://rhea.example");
  expect(target.pathname).toBe("/b");
  expect(decodeShareState(new URLSearchParams(target.hash.slice(1)).get("d")!)).toEqual(shared);
  expect(screen.getByText(state.text)).toBeInTheDocument();
});

it("imports a JSON document and persists project status changes", async () => {
  const { unmount } = render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await screen.findByText(/No briefs yet/);
  const file = new File([JSON.stringify(state)], "rhea-brief.json", { type:"application/json" });
  // jsdom File support varies across versions; supply the browser File API contract.
  Object.defineProperty(file, "arrayBuffer", {value: async () => new TextEncoder().encode(JSON.stringify(state)).buffer});
  fireEvent.change(screen.getByLabelText("Upload Rhea brief file"), { target: { files: [file] } });
  await screen.findByText("Client brief imported.");
  fireEvent.change(screen.getByLabelText("Project status"), {target:{value:"active"}});
  await screen.findByText("Project status updated.");
  expect(screen.getByRole("button",{name:/Active projects/})).toHaveTextContent("1");
  fireEvent.change(screen.getByLabelText("Project status"), {target:{value:"completed"}});
  expect(screen.getByRole("button",{name:"Complete & archive"})).toBeDisabled();
  for (const name of ["Agreed deliverables have been delivered", "Outstanding changes have been resolved", "Final handoff has been completed"]) fireEvent.click(screen.getByLabelText(name));
  fireEvent.click(screen.getByRole("button",{name:"Complete & archive"}));
  await waitFor(()=>expect(screen.getByRole("button",{name:/Completed projects/})).toHaveTextContent("1"));
  expect(screen.queryByLabelText("Project status")).not.toBeInTheDocument();
  unmount();
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await waitFor(()=>expect(screen.getByRole("button",{name:/Completed projects/})).toHaveTextContent("1"));
  fireEvent.click(screen.getByRole("button",{name:/Completed projects/}));
  fireEvent.click(screen.getByRole("button",{name:/Website ·/}));
  expect(screen.getByText("Archived project")).toBeInTheDocument();
  expect(screen.getByText(/^Completed [0-9]/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Reopen project"}));
  await waitFor(()=>expect(screen.getByRole("button",{name:/Active projects/})).toHaveTextContent("1"));
});

it("edits an account-backed professional profile and uses its saved rate", async () => {
  const account = {...guest, guest:false, id:"profile-user", name:"Raziq"};
  authFetch.mockImplementation(async (url,init)=>{
    if (url === "/api/auth/profile" && init?.method === "PATCH") {
      const payload=JSON.parse(init.body);
      expect(payload.freelancerProfile.skills).toEqual(["React","UI design"]);
      expect(payload.name).toBe("Raziq K");
      expect(payload.freelancerProfile).toMatchObject({published:true, completedProjects:12, portfolioProjects:[{title:"Cafe website"}]});
      expect(payload.hourlyRate).toEqual({amount:800,currency:"INR"});
      return {ok:true,json:async()=>({user:{...account,...payload}})};
    }
    if (url === "/api/freelancers/me" && init?.method === "PUT") {
      return {ok:true,json:async()=>({ok:true,profile:{}})};
    }
    return {ok:true,json:async()=>({briefs:[]})};
  });
  render(<FreelancerDashboard user={account} onLogout={vi.fn()} />);
  await screen.findByText(/No briefs yet/);
  fireEvent.click(screen.getByRole("button",{name:"My profile"}));
  fireEvent.click(screen.getByRole("button",{name:"Edit professional profile"}));
  fireEvent.change(screen.getByLabelText("Display name"),{target:{value:"Raziq K"}});
  fireEvent.change(screen.getByLabelText("About you"),{target:{value:"I build accessible websites."}});
  fireEvent.change(screen.getByLabelText("Completed career projects (self-reported)"),{target:{value:"12"}});
  fireEvent.click(screen.getByRole("button",{name:"Add project"}));
  fireEvent.change(screen.getByLabelText("Project 1 title"),{target:{value:"Cafe website"}});
  fireEvent.click(screen.getByRole("checkbox",{name:/Publish profile for clients/}));
  fireEvent.change(screen.getByLabelText("Professional headline"),{target:{value:"Frontend developer"}});
  fireEvent.change(screen.getByLabelText("Skills (comma separated)"),{target:{value:"React, UI design"}});
  fireEvent.change(screen.getByLabelText("Standard hourly rate"),{target:{value:"800"}});
  fireEvent.click(screen.getByRole("button",{name:"Save professional profile"}));
  await screen.findByText("Professional profile saved.");
  expect(screen.getByText("Frontend developer")).toBeInTheDocument();
  expect(screen.getByText("₹800/hr")).toBeInTheDocument();
  expect(screen.getByText("12 projects")).toBeInTheDocument();
  expect(screen.getByText("Cafe website")).toBeInTheDocument();
  expect(screen.getByRole("link",{name:"View client profile"})).toHaveAttribute("href","/freelancer/profile/profile-user");
});

it("shows guests a sign-in prompt instead of an editable profile", async () => {
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await screen.findByText(/No briefs yet/);
  fireEvent.click(screen.getByRole("button",{name:"My profile"}));
  expect(screen.getByRole("heading",{name:"Create your professional profile"})).toBeInTheDocument();
  expect(screen.queryByRole("button",{name:"Edit professional profile"})).not.toBeInTheDocument();
});

it("analyzes external requests without inventing confirmed decisions", async () => {
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()} />);
  await screen.findByText(/No briefs yet/);
  fireEvent.click(screen.getByText("Client not using Rhea? Analyze their request"));
  fireEvent.change(screen.getByLabelText("Client request"),{target:{value:"Build a modern website quickly. Include a contact form."}});
  fireEvent.click(screen.getByRole("button",{name:"Analyze client request"}));
  await screen.findByText("Client brief imported.");
  expect(screen.getByText(/blocking requirements open/)).toBeInTheDocument();
  expect(screen.getByText("Original client request")).toBeInTheDocument();
});

it("supports fixed-only estimates, shares them without a rate, and reloads the saved price", async () => {
  const chosen = "https://rhea.example/b#d=" + encodeShareState({...state, answers:[{itemId:"pages",topicId:"pages",choice:"A",value:"One scrolling page",status:"confirmed",at:"2026-12-11"}]});
  const {unmount} = render(<FreelancerDashboard user={guest} onLogout={vi.fn()}/>);
  await screen.findByText("No briefs yet. Upload a file or import a client link to get started.");
  importLink(chosen);
  await screen.findByText("Client brief imported.");
  fireEvent.click(screen.getByRole("button",{name:"Project estimate"}));
  fireEvent.change(screen.getByLabelText("Your hourly rate"),{target:{value:""}});
  fireEvent.change(screen.getByLabelText("One scrolling page pricing method"),{target:{value:"fixed"}});
  fireEvent.change(screen.getByLabelText("One scrolling page fixed price"),{target:{value:"4500"}});
  expect(screen.getByTestId("project-total")).toHaveTextContent("₹4,500 – ₹4,500");
  fireEvent.click(screen.getByRole("button",{name:"Copy estimate link"}));
  const ref = readEstimateReference(new URL((await screen.findByLabelText("Client estimate link") as HTMLInputElement).value).hash);
  expect(ref.rate).toBeNull();
  expect(referenceTotal(ref).amount).toEqual([4500,4500]);
  fireEvent.click(screen.getByRole("button",{name:"Save estimate"}));
  await screen.findByText("Estimate saved with this brief.");
  unmount();
  render(<FreelancerDashboard user={guest} onLogout={vi.fn()}/>);
  await screen.findByText("(1)");
  fireEvent.click(screen.getByRole("button",{name:/Website · Build a website/}));
  fireEvent.click(screen.getByRole("button",{name:"Project estimate"}));
  expect(screen.getByLabelText("One scrolling page fixed price")).toHaveValue(4500);
  expect(screen.getByTestId("project-total")).toHaveTextContent("₹4,500 – ₹4,500");
});


it("imports an authorized inbox snapshot only once using the existing project workflow", async () => {
  const user = { ...guest, guest: false, id: "inbox-freelancer" };
  window.history.replaceState(null, "", "/workspace#received=snap_test");
  const snapshotState = { projectType: "website", text: state.text, answers: [], analysisItems: [], editedBriefValues: {}, design: null };
  let postCount = 0;
  authFetch.mockImplementation(async (url, init) => {
    if (url === "/api/snapshots/snap_test") return {ok:true, json:async()=>({snapshot:{state:snapshotState}})};
    if (url === "/api/briefs" && init?.method === "POST") {
      postCount++;
      const body = JSON.parse(init.body);
      return {ok:true,json:async()=>({brief:{_id:"received-1",title:body.title,state:body.state,updatedAt:new Date().toISOString()}})};
    }
    return {ok:true,json:async()=>({briefs:[]})};
  });
  try {
    render(<FreelancerDashboard user={user} onLogout={vi.fn()} />);
    const button = await screen.findByRole("button", {name:"Import received brief"});
    await waitFor(()=>expect(button).toBeEnabled());
    fireEvent.click(button);
    await screen.findByText("Client brief imported.");
    fireEvent.click(button);
    await screen.findByText("Already saved. Opened the existing brief.");
    expect(postCount).toBe(1);
  } finally {
    window.history.replaceState(null, "", "/");
  }
});

it("shows new incoming requests in the dashboard without importing before acceptance", async () => {
  const user = {...guest, id:"free1", guest:false};
  const snapshotState = { projectType:"website", text: state.text, answers:[], analysisItems:[], editedBriefValues:{}, design:null };
  inboxFetch.mockResolvedValue({ok:true,json:async()=>({conversations:[
    {id:"conv1", snapshotId:"snap_test", freelancerUserId:user.id, clientName:"Client One", status:"requested", createdAt:new Date().toISOString()},
    {id:"conv2", snapshotId:"snap_other", freelancerUserId:"other", clientName:"Other client", status:"requested", createdAt:new Date().toISOString()}
  ]})});
  authFetch.mockImplementation(async (url, init) => {
    if (url === "/api/snapshots/snap_test") return {ok:true,json:async()=>({snapshot:{state:snapshotState}})};
    if (init?.method === "POST") { const body = JSON.parse(init.body); return {ok:true,json:async()=>({brief:{_id:"received",title:body.title,state:body.state,updatedAt:new Date().toISOString()}})}; }
    return {ok:true,json:async()=>({briefs:[]})};
  });
  render(<FreelancerDashboard user={user} onLogout={vi.fn()}/>);
  await screen.findByText("Client One");
  expect(screen.queryByText("Other client")).not.toBeInTheDocument();
  expect(screen.getByRole("link",{name:"View request & chat"})).toHaveAttribute("href","/inbox/conv1");
  expect(screen.queryByRole("button",{name:"Open brief in estimator"})).not.toBeInTheDocument();
});

it("saves current prices and sends both proposal types to the matching accepted conversation", async () => {
  const user = {...guest,id:"free-share",guest:false,hourlyRate:{amount:500,currency:"INR" as const}};
  const snapshotState: BriefSnapshotState = {projectType:"website",text:state.text,answers:[],analysisItems:[],editedBriefValues:{},design:null};
  const projectArchive = receivedBriefArchive(snapshotState);
  const linkedProject = {_id:"share-project",title:"Client Share",updatedAt:new Date().toISOString(),state:{kind:"freelancer-import-v1",encoded:projectArchive.encoded,sourceSnapshotId:"snap_share",sourceConversationId:"conv_share",sourceSnapshotState:snapshotState}};
  inboxFetch.mockResolvedValue({ok:true,json:async()=>({conversations:[{id:"conv_share",snapshotId:"snap_share",projectId:"share-project",freelancerUserId:user.id,clientUserId:"client-share",clientName:"Client Share",status:"accepted",createdAt:new Date().toISOString()}]})});
  const calls: Array<{url:string;body:{state:{sourceSnapshotId?:string;estimate:{rate:{amount:number};proposal?:unknown}}}}> = [];
  authFetch.mockImplementation(async (url,init)=>{
    if(url === "/api/snapshots/snap_share") return {ok:true,json:async()=>({snapshot:{state:snapshotState}})};
    if(url === "/api/briefs" && init?.method !== "POST") return {ok:true,json:async()=>({briefs:[linkedProject]})};
    if(init?.method==="POST") {
      const body=JSON.parse(init.body); calls.push({url,body});
      if(url.endsWith("/attachments")) return {ok:true,json:async()=>({ok:true})};
      return {ok:true,json:async()=>({brief:{_id:"share-project",title:body.title,state:body.state,updatedAt:new Date().toISOString()}})};
    }
    return {ok:true,json:async()=>({briefs:[]})};
  });
  render(<FreelancerDashboard user={user} onLogout={vi.fn()}/>);
  const open=await screen.findByRole("button",{name:"Open brief in estimator"});
  await waitFor(()=>expect(open).toBeEnabled());
  fireEvent.click(open);
  await screen.findByText("Opened the accepted project.");
  fireEvent.click(screen.getByRole("button",{name:"Project estimate"}));
  fireEvent.click(screen.getByRole("button",{name:"Send estimate to client"}));
  await screen.findByText(/Sent to Client Share/);
  expect(calls.at(-2)?.body.state.sourceSnapshotId).toBe("snap_share");
  expect(calls.at(-2)?.body.state.estimate.rate.amount).toBe(500);
  expect(calls.at(-1)).toEqual({url:"/api/conversations/conv_share/attachments",body:{kind:"estimate",projectId:"share-project"}});
  fireEvent.click(screen.getByRole("button",{name:"Design playground"}));
  fireEvent.click(screen.getByRole("button",{name:"Send design proposal to client"}));
  await waitFor(()=>expect(calls.at(-1)).toEqual({url:"/api/conversations/conv_share/attachments",body:{kind:"design",projectId:"share-project"}}));
  expect(calls.at(-2)?.body.state.estimate.proposal).toBeDefined();
});

it("opens the exact accepted project in focused tools without duplicating the dashboard", async () => {
  const user = {...guest,id:"focused",guest:false,hourlyRate:{amount:500,currency:"INR" as const}};
  const id = "project_123456789abc";
  const brief = {_id:id,title:"Accepted brief",updatedAt:new Date().toISOString(),state:{kind:"freelancer-import-v1",encoded,sourceSnapshotId:"snap_focus",sourceConversationId:"conv_focus"}};
  const unrelated = {...brief,_id:"project_abcdef123456",title:"Unrelated brief"};
  authFetch.mockResolvedValue({ok:true,json:async()=>({briefs:[unrelated,brief]})});
  inboxFetch.mockResolvedValue({ok:true,json:async()=>({conversations:[{id:"conv_focus",snapshotId:"snap_focus",projectId:id,freelancerUserId:user.id,clientName:"Client Focus",status:"accepted"}]})});
  window.history.replaceState(null,"","/freelancer/projects/estimator#received=snap_focus&conversation=conv_focus&project="+id);
  try {
    render(<FreelancerDashboard user={user} onLogout={vi.fn()} projectTools/>);
    expect(await screen.findByRole("heading",{name:"Accepted brief"})).toBeInTheDocument();
    expect(screen.queryByText("Unrelated brief")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Project status")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Import a client brief")).not.toBeInTheDocument();
    expect(screen.getByRole("link",{name:"Scope Guard"})).toHaveAttribute("href", "/projects/"+id+"/scope");
    fireEvent.click(screen.getByRole("button",{name:"Project estimate"}));
    expect(await screen.findByRole("button",{name:"Send estimate to client"})).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"Design playground"}));
    expect(await screen.findByRole("button",{name:"Send design proposal to client"})).toBeInTheDocument();
    expect(authFetch.mock.calls.some(([,init])=>init?.method==="POST")).toBe(false);
  } finally { window.history.replaceState(null,"","/"); }
});
