import {
  analyze,
  buildBrief,
  getQuestion,
  getTopicsForProject,
} from "@/lib/engine";
import { decodeShareState, type EncodableShareState } from "@/lib/share";
import { estimateSchema, type Estimate } from "@/lib/freelancer-estimate";
import type { Answer, Label } from "@/lib/schemas";

export interface ImportedBrief {
  id: string;
  title: string;
  encoded: string;
  importedAt: string;
  estimate?: Estimate;
}

export function parseBriefLink(input: string): {
  encoded: string;
  state: EncodableShareState;
} {
  if (!input.trim() || input.length > 12000)
    throw new Error("Paste a valid Rhea share link.");
  try {
    const url = new URL(input.trim(), "https://rhea.invalid");
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.pathname.replace(/\/$/, "") !== "/b"
    )
      throw new Error();
    const encoded = new URLSearchParams(url.hash.slice(1)).get("d");
    if (!encoded) throw new Error();
    const state = decodeShareState(encoded);
    if (!state.text.trim()) throw new Error();
    return { encoded, state };
  } catch {
    throw new Error(
      "This is not a valid Rhea brief link. Ask the client to copy a new share link.",
    );
  }
}

export function readImportedBrief(record: unknown): ImportedBrief | null {
  if (!record || typeof record !== "object") return null;
  const r = record as Record<string, unknown>;
  if (
    typeof r._id !== "string" ||
    typeof r.title !== "string" ||
    typeof r.updatedAt !== "string" ||
    !r.state ||
    typeof r.state !== "object"
  )
    return null;
  const state = r.state as Record<string, unknown>;
  if (
    state.kind !== "freelancer-import-v1" ||
    typeof state.encoded !== "string"
  )
    return null;
  try {
    if (!decodeShareState(state.encoded).text.trim()) return null;
    const estimate = estimateSchema.safeParse(state.estimate);
    return {
      id: r._id,
      title: r.title,
      encoded: state.encoded,
      importedAt: typeof state.importedAt === "string" ? state.importedAt : r.updatedAt,
      ...(estimate.success ? { estimate: estimate.data } : {}),
    };
  } catch {
    return null;
  }
}

export function inspectBrief(state: EncodableShareState) {
  const analysis = analyze(state.text, state.projectType);
  const brief = buildBrief(analysis, state.answers);
  const topics = getTopicsForProject(state.projectType);
  const answers = new Map<string, Answer>();
  for (const answer of state.answers) {
    if (answer.status === "confirmed" && answer.value.trim())
      answers.set(answer.topicId, answer);
  }
  const requirements = analysis.items.map((item) => {
    const answer = answers.get(item.topicId);
    const section = brief.sections.find((s) => s.topicId === item.topicId);
    const label: Label = answer ? "confirmed" : item.label;
    const topic = topics.find((t) => t.id === item.topicId);
    const option = topic?.options.find((o) => o.id === answer?.choice);
    return {
      ...item,
      label,
      originalLabel: item.label,
      answer,
      topicDefinition: topic,
      option,
      value: section?.value ?? null,
      question:
        label !== "confirmed"
          ? getQuestion(item, state.projectType)?.text
          : undefined,
    };
  });
  const blocking = requirements.filter(
    (item) => item.blocksWork && item.label !== "confirmed",
  );
  const resolved = requirements.filter(
    (item) => item.label === "confirmed",
  ).length;
  return {
    requirements,
    blocking,
    resolved,
    total: requirements.length,
    quoteReady: requirements.length > 0 && blocking.length === 0,
  };
}

export function serializeImportedBrief(record: ImportedBrief) {
  return {
    _id: record.id, title: record.title, updatedAt: record.importedAt,
    state: { kind: "freelancer-import-v1", encoded: record.encoded, importedAt: record.importedAt, ...(record.estimate ? { estimate: record.estimate } : {}) },
  };
}
