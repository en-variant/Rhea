import { describe, expect, it } from "vitest";
import { compressToEncodedURIComponent } from "lz-string";
import { inspectBrief } from "@/lib/freelancer";
import { estimateDefaults, estimateRows, estimateTotal, prioritizeQuestions, priceRange } from "@/lib/freelancer-estimate";
import { buildEstimateReference, makeEstimateReferenceLink, readEstimateReference, referenceTotal } from "@/lib/estimate-reference";
import type { EncodableShareState } from "@/lib/share";

const snapshot: EncodableShareState = {
  v: 3, projectType: "website",
  text: "Build a website with a menu and a contact form. Private note XYZ.",
  answers: [
    { itemId: "pages", topicId: "pages", choice: "A", value: "One scrolling page", status: "confirmed", at: "2026-12-11" },
    { itemId: "menu", topicId: "menu", choice: "custom", value: "Custom navigation", status: "confirmed", at: "2026-12-11" },
  ],
  aiAnswers: [], briefEdits: {}, changeRequests: [], decisionLog: [],
};
const rate = { amount: 1000, currency: "INR" as const };
function fixture() {
  const view = inspectBrief(snapshot);
  const estimate = estimateDefaults(rate);
  estimate.overrides["pages:A"] = { hours: [4, 6], reviewed: true };
  estimate.overrides["pages:B"] = { hours: [100, 200], reviewed: true };
  const rows = estimateRows(view, snapshot, estimate);
  return { view, rows, reference: buildEstimateReference(snapshot.projectType, view, rows, rate) };
}

describe("shared estimate reference", () => {
  it("round trips the current estimate and totals exactly, excluding alternatives and unknown hours", () => {
    const { reference, rows, view } = fixture();
    const link = new URL(makeEstimateReferenceLink("https://rhea.example", reference));
    expect(link.pathname).toBe("/estimate-reference");
    const decoded = readEstimateReference(link.hash);
    expect(decoded).toEqual(reference);
    const actual = referenceTotal(decoded);
    const expected = estimateTotal(rows);
    expect(actual.hours).toEqual(expected.hours);
    expect(actual.priced).toBe(expected.priced);
    expect(actual.drafts).toBe(expected.drafts);
    expect(actual.unpriced.map(row => row.title)).toContain("Custom navigation");
    expect(priceRange(actual.hours, decoded.rate!)).toBe(priceRange(expected.hours, rate));
    expect(decoded.questions.map(q => q.text)).toEqual(prioritizeQuestions(view, rows).map(q => q.question));
    expect(JSON.stringify(decoded)).not.toContain("Private note XYZ");
    expect(decoded).not.toHaveProperty("proposal");
    expect(decoded).not.toHaveProperty("text");
    expect(snapshot.answers[0].choice).toBe("A");
  });
  it("does not update a previously issued snapshot when the estimate changes", () => {
    const { reference } = fixture();
    const link = new URL(makeEstimateReferenceLink("https://rhea.example", reference));
    const updated = { ...reference, rate: { ...reference.rate!, amount: 2000 } };
    expect(readEstimateReference(link.hash).rate!.amount).toBe(1000);
    expect(readEstimateReference(new URL(makeEstimateReferenceLink("https://rhea.example", updated)).hash).rate!.amount).toBe(2000);
  });
  it("rejects missing, malformed, oversized and invalid numeric payloads", () => {
    const { reference } = fixture();
    const encode = (payload: unknown) => "#e=" + encodeURIComponent(compressToEncodedURIComponent(JSON.stringify(payload)));
    for (const hash of ["", "#e=broken", "#e=" + "x".repeat(12001), encode({ ...reference, v: 2 }), encode({ ...reference, rate: { amount: 0, currency: "INR" } }), encode({ ...reference, groups: [{ topic: "Test", options: [{ title: "Test", hours: [9, 2], confirmed: true, broad: false, reviewed: true }] }] })]) {
      expect(() => readEstimateReference(hash)).toThrow();
    }
  });
});

it("shares fixed-only and mixed estimates with the same calculated totals", async () => {
  const { monetaryTotal } = await import("@/lib/freelancer-estimate");
  const view = inspectBrief(snapshot);
  const config = estimateDefaults(rate);
  config.overrides["pages:A"] = {hours:[4,6],pricing:"fixed",fixed:5000,reviewed:true};
  config.overrides["menu:manual"] = {hours:[1,2],reviewed:true};
  const rows = estimateRows(view,snapshot,config);
  for(const r of [rate,null]){
    const ref = buildEstimateReference(snapshot.projectType,view,rows,r,"INR");
    const decoded = readEstimateReference(new URL(makeEstimateReferenceLink("https://rhea.example",ref)).hash);
    expect(referenceTotal(decoded).amount).toEqual(monetaryTotal(rows,r).amount);
    expect(referenceTotal(decoded).priced).toBe(monetaryTotal(rows,r).priced);
  }
});
