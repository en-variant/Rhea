import { z } from "zod";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import { ALLOWED_CURRENCIES } from "@/lib/auth/types";
import type { HourlyRate } from "@/lib/auth/types";
import type { inspectBrief } from "@/lib/freelancer";
import type { EstimateRow } from "@/lib/freelancer-estimate";
import { monetaryTotal, prioritizeQuestions } from "@/lib/freelancer-estimate";

const hoursSchema = z.tuple([z.number().min(0).max(10000), z.number().min(0).max(10000)])
  .refine(([low, high]) => low <= high);
const text = z.string().min(1).max(800);
const optionSchema = z.object({
  title: text,
  hours: hoursSchema.nullable(),
  pricing: z.enum(["hourly", "fixed"]).optional(),
  fixed: z.number().min(0).max(100000000).nullable().optional(),
  confirmed: z.boolean(),
  reviewed: z.boolean(),
  broad: z.boolean(),
  category: z.enum(["excluded", "constraint"]).optional(),
});
const referenceSchema = z.object({
  v: z.literal(1),
  projectType: z.enum(["website", "branding"]),
  rate: z.object({ amount: z.number().min(1).max(100000), currency: z.enum(ALLOWED_CURRENCIES) }).nullable(),
  currency: z.enum(ALLOWED_CURRENCIES).optional(),
  groups: z.array(z.object({
    topic: text,
    options: z.array(optionSchema).max(10),
  })).max(100),
  questions: z.array(z.object({ topic: text, text, blocking: z.boolean() })).max(100),
}).refine(value => (!!value.rate || !!value.currency) && (!value.rate || !value.currency || value.rate.currency === value.currency), "A consistent currency is required");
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
  rate: HourlyRate | null,
  currency?: HourlyRate["currency"],
): EstimateReference {
  const groups = new Map<string, EstimateReference["groups"][number]>();
  for (const row of rows) {
    let group = groups.get(row.topicId);
    if (!group) {
      group = { topic: excerpt(view.requirements.find(item => item.topicId === row.topicId)?.topic ?? "Additional client decision"), options: [] };
      groups.set(row.topicId, group);
    }
    group.options.push({
      title: excerpt(row.title), hours: row.hours, ...(row.pricing ? { pricing: row.pricing } : {}), ...(row.fixed !== undefined ? { fixed: row.fixed } : {}),
      confirmed: row.confirmed, reviewed: row.reviewed, broad: !!row.broad, ...(row.category ? { category: row.category } : {}),
    });
  }
  return {
    v: 1, projectType, rate, ...(currency ? { currency } : {}),
    groups: [...groups.values()],
    questions: prioritizeQuestions(view, rows, rate).map(({ item, question }) => ({
      topic: excerpt(item.topic), text: excerpt(question), blocking: item.blocksWork,
    })),
  };
}

export function referenceTotal(reference: EstimateReference) {
  const confirmed = reference.groups.flatMap(group => group.options
    .filter(option => option.confirmed && !option.category)
    .map(option => ({ ...option, topic: group.topic })));
  const priced = confirmed.filter(option => option.pricing !== "fixed" && option.hours !== null);
  const hours = priced.reduce<[number, number]>((sum, option) =>
    [sum[0] + option.hours![0], sum[1] + option.hours![1]], [0, 0]);
  const total = monetaryTotal(confirmed, reference.rate);
  return { confirmed, hours, ...total, unpriced: total.unestimated };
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
