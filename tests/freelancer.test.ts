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
