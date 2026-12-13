import { describe, expect, it } from "vitest";
import { encodeShareState, type EncodableShareState } from "@/lib/share";
import {
  inspectBrief,
  parseBriefLink,
  readImportedBrief,
} from "@/lib/freelancer";

const snapshot: EncodableShareState = {
  v: 3,
  projectType: "website",
  text: "Build a modern website quickly. Include a navigation menu and a contact form.",
  answers: [],
  aiAnswers: [],
  briefEdits: {},
  changeRequests: [],
  decisionLog: [],
};
const encoded = encodeShareState(snapshot);

describe("freelancer brief import", () => {
  it("decodes a real Rhea share link without fetching its origin", () => {
    expect(parseBriefLink("https://rhea.example/b#d=" + encoded).state).toEqual(
      snapshot,
    );
  });
  it("rejects invalid, blank and oversized links", () => {
    for (const link of [
      "",
      "https://rhea.example/b",
      "https://rhea.example/no#d=" + encoded,
      "javascript:alert(1)",
      "https://rhea.example/b#d=broken",
      "x".repeat(12001),
    ]) {
      expect(() => parseBriefLink(link)).toThrow();
    }
  });
  it("validates and filters saved records", () => {
    const record = {
      _id: "one",
      title: "Website",
      updatedAt: "2026-12-11",
      state: { kind: "freelancer-import-v1", encoded },
    };
    expect(readImportedBrief(record)).toEqual({
      id: "one",
      title: "Website",
      encoded,
      importedAt: "2026-12-11",
    });
    expect(readImportedBrief({ ...record, state: {} })).toBeNull();
    expect(
      readImportedBrief({
        ...record,
        state: { ...record.state, encoded: "broken" },
      }),
    ).toBeNull();
  });
  it("keeps unresolved items from being silently confirmed", () => {
    const result = inspectBrief(snapshot);
    expect(result.blocking.length).toBeGreaterThan(0);
    expect(result.quoteReady).toBe(false);
    expect(
      result.requirements.some(
        (item) => item.label === "confirmed" && item.quote,
      ),
    ).toBe(true);
    const open = result.blocking[0];
    const updated = inspectBrief({
      ...snapshot,
      answers: [
        {
          itemId: open.id,
          topicId: open.topicId,
          choice: "custom",
          value: "My choice",
          status: "confirmed",
          at: "2026-12-11",
        },
      ],
    });
    expect(updated.blocking.some((item) => item.topicId === open.topicId)).toBe(
      false,
    );
    const suggested = inspectBrief({
      ...snapshot,
      answers: [
        {
          itemId: open.id,
          topicId: open.topicId,
          choice: "suggested",
          value: "Suggested",
          status: "suggested",
          at: "2026-12-11",
        },
      ],
    });
    expect(
      suggested.blocking.some((item) => item.topicId === open.topicId),
    ).toBe(true);
  });
});

import { estimateDefaults, estimateRows, estimateSchema, estimateTotal, prioritizeQuestions, priceRange, designScenario } from "@/lib/freelancer-estimate";
import { serializeImportedBrief } from "@/lib/freelancer";

describe("freelancer estimate", () => {
  const confirmed = {
    ...snapshot,
    answers: [
      { itemId: "pages", topicId: "pages", choice: "A" as const, value: "One scrolling page", status: "confirmed" as const, at: "2026-12-11" },
      { itemId: "menu", topicId: "menu", choice: "custom" as const, value: "Custom navigation", status: "confirmed" as const, at: "2026-12-11" },
    ],
  };
  it("uses only confirmed options, keeps unestimated decisions visible and changes totals through overrides", () => {
    const view = inspectBrief(confirmed);
    const config = estimateDefaults({ amount: 1000, currency: "INR" });
    let rows = estimateRows(view, confirmed, config);
    expect(estimateTotal(rows).hours).toEqual([4, 13]);
    expect(rows.find(row => row.key === "contact_form:manual")).toMatchObject({ broad: true, hours: [2, 9] });
    expect(estimateTotal(rows).unestimated.map(r => r.key)).toContain("menu:manual");
    expect(estimateTotal(rows).drafts).toBe(2);
    config.overrides["pages:A"] = { hours: [4, 6], reviewed: true };
    config.overrides["pages:B"] = { hours: [100, 200], reviewed: true };
    config.overrides["menu:manual"] = { hours: [1, 2], reviewed: true };
    rows = estimateRows(view, confirmed, config);
    expect(estimateTotal(rows).hours).toEqual([7, 17]);
    expect(estimateTotal(rows).drafts).toBe(1);
    expect(priceRange([5, 8], config.rate!)).toBe("₹5,000 – ₹8,000");
    expect(confirmed.answers[0].choice).toBe("A");
  });
  it("validates ranges, allows explicit zero and round trips saved estimates", () => {
    const config = estimateDefaults({ amount: 40, currency: "EUR" });
    config.overrides["pages:A"] = { hours: [0, 0], reviewed: true };
    expect(estimateSchema.safeParse(config).success).toBe(true);
    const record = { id: "one", title: "Website", encoded, importedAt: "2026-12-11", estimate: config };
    expect(readImportedBrief(serializeImportedBrief(record))).toEqual(record);
    for (const hours of [[3, 2], [-1, 5], [0, 10001], [NaN, 3]]) {
      expect(estimateSchema.safeParse({ ...config, overrides: { "pages:A": { hours, reviewed: true } } }).success).toBe(false);
    }
    expect(estimateSchema.safeParse({ ...config, rate: { amount: 0, currency: "USD" } }).success).toBe(false);
  });
  it("prioritizes blockers and sorts known impact descending within each group", () => {
    const view = inspectBrief(snapshot);
    const rows = estimateRows(view, snapshot, estimateDefaults());
    const list = prioritizeQuestions(view, rows);
    expect(list).toHaveLength(view.requirements.length - view.resolved);
    for (let i = 1; i < list.length; i++) {
      const a = list[i-1], b = list[i];
      expect(Number(a.item.blocksWork)).toBeGreaterThanOrEqual(Number(b.item.blocksWork));
      if (a.item.blocksWork === b.item.blocksWork) expect(a.impact ?? -1).toBeGreaterThanOrEqual(b.impact ?? -1);
    }
  });
});

it("computes design scenarios from budget option hours without changing confirmed scope", () => {
  const chosen = { ...snapshot, answers: [{ itemId: "budget", topicId: "budget", choice: "B" as const, value: "Tailored", status: "confirmed" as const, at: "2026-12-11" }] };
  const estimate = estimateDefaults();
  const rows = estimateRows(inspectBrief(chosen), chosen, estimate);
  const original = estimateTotal(rows);
  expect(designScenario(rows, 0).hours).toEqual([1, 3]);
  expect(designScenario(rows, 1).hours).toEqual([2, 4.5]);
  expect(designScenario(rows, 2).hours).toEqual([3, 6]);
  expect(designScenario(rows, 2).total).toEqual(original.hours);
  expect(estimateTotal(rows)).toEqual(original);
  expect(chosen.answers[0].choice).toBe("B");
});

it("applies client-edited scope without charging for an outdated selected option", () => {
  const item=inspectBrief(snapshot).blocking[0];
  const changed=inspectBrief({...snapshot,briefEdits:{[item.topicId]:"A custom decision"}});
  expect(changed.requirements.find(x=>x.topicId===item.topicId)).toMatchObject({label:"confirmed",value:"A custom decision",edited:true});
  expect(changed.blocking.some(x=>x.topicId===item.topicId)).toBe(false);
  const confirmed=inspectBrief(snapshot).requirements.find(x=>x.label==="confirmed")!;
  const reopened=inspectBrief({...snapshot,briefEdits:{[confirmed.topicId]:"To be confirmed"}});
  expect(reopened.requirements.find(x=>x.topicId===confirmed.topicId)).toMatchObject({label:"unclear",value:null,edited:true});
});

it("does not bill budget numbers or explicitly excluded features, even with stale overrides", () => {
  const state = {...snapshot,text:"Build a website. Budget is $1500. No blog, no online payments, no CMS."};
  const config = estimateDefaults();
  config.overrides["blog:manual"] = {hours:[20,40],reviewed:true};
  const rows = estimateRows(inspectBrief(state), state, config);
  expect(rows.find(r=>r.key==="budget:manual")).toMatchObject({category:"constraint",hours:null});
  for (const id of ["blog","payments_shop","cms_editing"]) expect(rows.find(r=>r.key===id+":manual")).toMatchObject({category:"excluded",hours:null});
  expect(estimateTotal(rows).unestimated.some(r=>r.category)).toBe(false);
  expect(estimateTotal(rows).hours).toEqual([0,0]);
});

it("combines fixed and hourly prices once, preserves fixed-only pricing, and ignores deadline and alternatives", async () => {
  const { monetaryTotal, linePrice } = await import("@/lib/freelancer-estimate");
  const state = {...snapshot, text:"Build a website.", answers: [
    { itemId:"pages",topicId:"pages",choice:"A" as const,value:"One scrolling page",status:"confirmed" as const,at:"2026-12-11" },
    { itemId:"menu",topicId:"menu",choice:"A" as const,value:"Simple navigation",status:"confirmed" as const,at:"2026-12-11" },
    { itemId:"deadline",topicId:"deadline",choice:"B" as const,value:"Within three to four weeks",status:"confirmed" as const,at:"2026-12-11" },
  ]};
  const estimate = estimateDefaults({amount:1000,currency:"INR"});
  estimate.overrides = {
    "pages:A": {hours:[5,10], pricing:"fixed",fixed:4000,reviewed:true},
    "pages:B": {hours:[100,200], pricing:"fixed",fixed:999999,reviewed:true},
    "menu:A": {hours:[2,3],reviewed:true},
    "deadline:B": {hours:[10,20],pricing:"fixed",fixed:9000,reviewed:true},
  };
  const rows = estimateRows(inspectBrief(state),state,estimate);
  expect(monetaryTotal(rows,estimate.rate).amount).toEqual([6000,7000]);
  expect(monetaryTotal(rows,null).amount).toEqual([4000,4000]);
  expect(monetaryTotal(rows,null).unestimated.map(r=>r.key)).toContain("menu:A");
  expect(linePrice(rows.find(r=>r.key==="deadline:B")!,estimate.rate)).toBeNull();
  estimate.overrides["menu:A"] = {hours:[2,3],pricing:"fixed",fixed:0,reviewed:true};
  expect(monetaryTotal(estimateRows(inspectBrief(state),state,estimate),null).amount).toEqual([4000,4000]);
  expect(estimateSchema.safeParse({...estimate,overrides:{"menu:A":{hours:null,pricing:"fixed",fixed:-1,reviewed:true}}}).success).toBe(false);
  const record = {id:"fixed",title:"Fixed",encoded,importedAt:"2026-12-11",estimate:{...estimate,rate:null,currency:"INR" as const}};
  expect(readImportedBrief(serializeImportedBrief(record))).toEqual(record);
});
