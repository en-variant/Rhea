import { z } from "zod";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import { ALLOWED_CURRENCIES } from "@/lib/auth/types";
import type { HourlyRate } from "@/lib/auth/types";
import type { inspectBrief } from "@/lib/freelancer";
import type { EstimateRow } from "@/lib/freelancer-estimate";
import { prioritizeQuestions } from "@/lib/freelancer-estimate";

const hoursSchema = z.tuple([z.number().min(0).max(10000), z.number().min(0).max(10000)])
  .refine(([low, high]) => low <= high);
const text = z.string().min(1).max(800);
const optionSchema = z.object({
  title: text,
  hours: hoursSchema.nullable(),
  confirmed: z.boolean(),
  reviewed: z.boolean(),
  broad: z.boolean(),
});
const referenceSchema = z.object({
  v: z.literal(1),
  projectType: z.enum(["website", "branding"]),
  rate: z.object({ amount: z.number().min(1).max(100000), currency: z.enum(ALLOWED_CURRENCIES) }),
  groups: z.array(z.object({
    topic: text,
    options: z.array(optionSchema).max(10),
  })).max(100),
  questions: z.array(z.object({ topic: text, text, blocking: z.boolean() })).max(100),
});
export type EstimateReference = z.infer<typeof referenceSchema>;
const MAX_LINK_DATA = 12000;

function excerpt(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 800 ? trimmed.slice(0, 799) + "…" : trimmed || "Unnamed decision";
}

/** Project estimate only. Never include the original share link, account ID, private notes, or design proposal. */
export function buildEstimateReference(
  projectType: EstimateReference["projectType"],
  view: ReturnType<typeof inspectBrief>,
  rows: EstimateRow[],
  rate: HourlyRate,
): EstimateReference {
  const groups = new Map<string, EstimateReference["groups"][number]>();
  for (const row of rows) {
    let group = groups.get(row.topicId);
    if (!group) {
      group = { topic: excerpt(view.requirements.find(item => item.topicId === row.topicId)?.topic ?? "Additional client decision"), options: [] };
      groups.set(row.topicId, group);
    }
    group.options.push({
      title: excerpt(row.title), hours: row.hours,
      confirmed: row.confirmed, reviewed: row.reviewed, broad: !!row.broad,
    });
  }
  return {
    v: 1, projectType, rate,
    groups: [...groups.values()],
    questions: prioritizeQuestions(view, rows).map(({ item, question }) => ({
      topic: excerpt(item.topic), text: excerpt(question), blocking: item.blocksWork,
    })),
  };
}

export function referenceTotal(reference: EstimateReference) {
  const confirmed = reference.groups.flatMap(group => group.options
    .filter(option => option.confirmed)
    .map(option => ({ ...option, topic: group.topic })));
  const priced = confirmed.filter(option => option.hours !== null);
  const hours = priced.reduce<[number, number]>((sum, option) =>
    [sum[0] + option.hours![0], sum[1] + option.hours![1]], [0, 0]);
  return { confirmed, hours, priced: priced.length,
    drafts: priced.filter(option => !option.reviewed).length,
    unpriced: confirmed.filter(option => option.hours === null) };
}

export function makeEstimateReferenceLink(origin: string, reference: EstimateReference) {
  const encoded = compressToEncodedURIComponent(JSON.stringify(referenceSchema.parse(reference)));
  if (encoded.length > MAX_LINK_DATA) throw new Error("This estimate is too large to share as a link.");
  const url = new URL("/estimate-reference", origin);
  url.hash = new URLSearchParams({ e: encoded }).toString();
  return url.toString();
}

export function readEstimateReference(hash: string): EstimateReference {
  if (!hash || hash.length > MAX_LINK_DATA * 3 + 3) throw new Error("This estimate link is missing or too long.");
  const encoded = new URLSearchParams(hash.replace(/^#/, "")).get("e");
  if (!encoded || encoded.length > MAX_LINK_DATA) throw new Error("This estimate link is missing or too long.");
  try {
    const decoded = decompressFromEncodedURIComponent(encoded);
    if (!decoded || decoded.length > 200000) throw new Error();
    return referenceSchema.parse(JSON.parse(decoded));
  } catch {
    throw new Error("This estimate reference is invalid. Ask the freelancer for a new link.");
  }
}
