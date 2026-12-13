// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareEstimate } from "./ShareEstimate";
import EstimateReferencePage from "@/app/estimate-reference/page";
import { makeEstimateReferenceLink, readEstimateReference, type EstimateReference } from "@/lib/estimate-reference";

const reference: EstimateReference = {
  v: 1, projectType: "website", rate: { amount: 1000, currency: "INR" },
  groups: [{ topic: "Pages", options: [
    { title: "One page", hours: [2, 4], confirmed: true, reviewed: false, broad: false },
    { title: "Many pages", hours: [8, 12], confirmed: false, reviewed: true, broad: false },
  ] }, { topic: "Menu", options: [
    { title: "Custom navigation", hours: null, confirmed: true, reviewed: false, broad: false },
  ] }],
  questions: [{ topic: "Contact form", text: "What fields are needed?", blocking: true }],
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("client estimate sharing", () => {
  it("offers a copyable link even when the clipboard is unavailable and invalidates stale links", async () => {
    const { rerender } = render(<ShareEstimate reference={reference} disabled={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy estimate link" }));
    const input = await screen.findByLabelText("Client estimate link") as HTMLInputElement;
    expect(readEstimateReference(new URL(input.value).hash)).toEqual(reference);
    expect(screen.getByRole("link", { name: /Open client view/ })).toHaveAttribute("href", input.value);
    rerender(<ShareEstimate reference={{ ...reference, rate: { ...reference.rate!, amount: 2000 } }} disabled={false} />);
    expect(screen.queryByLabelText("Client estimate link")).not.toBeInTheDocument();
    expect(screen.getByText(/estimate has changed/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy estimate link" }));
    expect(readEstimateReference(new URL((await screen.findByLabelText("Client estimate link") as HTMLInputElement).value).hash).rate!.amount).toBe(2000);
    rerender(<ShareEstimate reference={null} disabled={false} />);
    expect(screen.getByRole("button", { name: "Copy estimate link" })).toBeDisabled();
  });
  it("renders a read-only reference with the correct total, draft label, alternatives and questions", async () => {
    window.history.replaceState(null, "", new URL(makeEstimateReferenceLink(window.location.origin, reference)).hash);
    render(<EstimateReferencePage />);
    expect(await screen.findByTestId("reference-total")).toHaveTextContent("₹2,000 – ₹4,000");
    expect(screen.getByText("Draft hours")).toBeInTheDocument();
    expect(screen.getByText("Not priced")).toBeInTheDocument();
    expect(screen.getByText("Many pages")).toBeInTheDocument();
    expect(screen.getByText("What fields are needed?")).toBeInTheDocument();
    expect(screen.getByText("Blocks work")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    window.history.replaceState(null, "", "#e=broken");
    fireEvent(window, new Event("hashchange"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Estimate unavailable"));
  });
});

it("renders fixed-only shared estimates with no fabricated hourly rate", async () => {
  const fixed: EstimateReference={...reference,rate:null,currency:"INR",groups:[{topic:"Pages",options:[{title:"Homepage",hours:[2,4],pricing:"fixed",fixed:4000,confirmed:true,reviewed:true,broad:false},{title:"Navigation",hours:[5,8],pricing:"fixed",fixed:0,confirmed:true,reviewed:true,broad:false}]}]};
  window.history.replaceState(null,"",new URL(makeEstimateReferenceLink(window.location.origin,fixed)).hash);
  render(<EstimateReferencePage/>);
  expect(await screen.findByTestId("reference-total")).toHaveTextContent("₹4,000 – ₹4,000");
  expect(screen.getByText("Fixed price · Reviewed")).toBeInTheDocument();
  expect(screen.getByText("Included at no extra charge · Reviewed")).toBeInTheDocument();
  expect(screen.queryByText(/Hourly rate:/)).not.toBeInTheDocument();
});
