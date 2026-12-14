import {
  analyze,
  buildBrief,
  getQuestion,
  getTopicsForProject,
} from "@/lib/engine";
import { decodeShareState, decodeBriefArchive, type EncodableShareState } from "@/lib/share";
import { estimateSchema, type Estimate } from "@/lib/freelancer-estimate";
import type { Answer, Label } from "@/lib/schemas";
import {
  BriefSnapshotStateSchema,
  type BriefSnapshotState,
} from "@/lib/snapshots/schema";

export const PROJECT_STATUSES = ['reviewing', 'active', 'completed'] as const;
export type ProjectStatus = typeof PROJECT_STATUSES[number];
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = { reviewing: 'Under review', active: 'Active', completed: 'Completed' };

export interface ImportedBrief {
  id: string;
  title: string;
  encoded: string;
  importedAt: string;
  estimate?: Estimate;
  status?: ProjectStatus;
  completedAt?: string;
  sourceSnapshotId?: string;
  sourceSnapshotHash?: string;
  sourceSnapshotState?: BriefSnapshotState;
  sourceConversationId?: string;
  requestId?: string;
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
    if (!decodeBriefArchive(state.encoded).text.trim()) return null;
    const estimate = estimateSchema.safeParse(state.estimate);
    const sourceSnapshotState = BriefSnapshotStateSchema.safeParse(state.sourceSnapshotState);
    return {
      id: r._id,
      title: r.title,
      encoded: state.encoded,
      importedAt: typeof state.importedAt === "string" ? state.importedAt : r.updatedAt,
      ...(typeof state.sourceSnapshotId === "string" && /^snap_[a-zA-Z0-9-]{1,80}$/.test(state.sourceSnapshotId) ? { sourceSnapshotId: state.sourceSnapshotId } : {}),
      ...(typeof state.sourceSnapshotHash === "string" && /^[a-f\d]{64}$/i.test(state.sourceSnapshotHash) ? { sourceSnapshotHash: state.sourceSnapshotHash } : {}),
      ...(sourceSnapshotState.success ? { sourceSnapshotState: sourceSnapshotState.data } : {}),
      ...(typeof state.sourceConversationId === "string" && /^conv_[a-zA-Z0-9-]{1,80}$/.test(state.sourceConversationId) ? { sourceConversationId: state.sourceConversationId } : {}),
      ...(typeof state.requestId === "string" && /^conv_[a-zA-Z0-9-]{1,80}$/.test(state.requestId) ? { requestId: state.requestId } : {}),
      ...(estimate.success ? { estimate: estimate.data } : {}),
      ...(state.status === "completed" && typeof state.completedAt === "string" && Number.isFinite(Date.parse(state.completedAt)) ? { completedAt: state.completedAt } : {}),
      ...(PROJECT_STATUSES.includes(state.status as ProjectStatus) ? { status: state.status as ProjectStatus } : {}),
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
    const edit = state.briefEdits[item.topicId];
    const edited = edit !== undefined && edit.trim() !== (section?.value ?? "");
    const value = edited ? (edit.trim() && edit.trim().toLowerCase() !== "to be confirmed" ? edit.trim() : null) : section?.value ?? null;
    const displayValue = item.topicId === "deadline" && !answer && !edited && item.quote ? item.quote.text : value;
    const label: Label = edited ? (value ? "confirmed" : item.label === "missing" ? "missing" : "unclear") : answer ? "confirmed" : item.label;
    const topic = topics.find((t) => t.id === item.topicId);
    const option = edited ? undefined : topic?.options.find((o) => o.id === answer?.choice);
    return {
      ...item,
      label,
      originalLabel: item.label,
      answer: edited ? undefined : answer,
      edited,
      topicDefinition: topic,
      option,
      value: displayValue,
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
    state: {
      kind: "freelancer-import-v1",
      encoded: record.encoded,
      ...(record.sourceSnapshotId ? { sourceSnapshotId: record.sourceSnapshotId } : {}),
      ...(record.sourceSnapshotHash ? { sourceSnapshotHash: record.sourceSnapshotHash } : {}),
      ...(record.sourceSnapshotState ? { sourceSnapshotState: record.sourceSnapshotState } : {}),
      ...(record.sourceConversationId ? { sourceConversationId: record.sourceConversationId } : {}),
      ...(record.requestId ? { requestId: record.requestId } : {}),
      importedAt: record.importedAt,
      ...(record.status ? { status: record.status } : {}),
      ...(record.status === "completed" && record.completedAt ? { completedAt: record.completedAt } : {}),
      ...(record.estimate ? { estimate: record.estimate } : {}),
    },
  };
}
