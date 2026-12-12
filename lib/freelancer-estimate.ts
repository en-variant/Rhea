import { proposalSchema } from "./design-proposal";
import { z } from "zod";
import { ALLOWED_CURRENCIES, type HourlyRate } from "@/lib/auth/types";
import type { EncodableShareState } from "@/lib/share";
import type { inspectBrief } from "@/lib/freelancer";

const hoursSchema = z.tuple([z.number().min(0).max(10000), z.number().min(0).max(10000)])
  .refine(([low, high]) => low <= high);
const rateSchema = z.object({
  amount: z.number().min(1).max(100000),
  currency: z.enum(ALLOWED_CURRENCIES),
});
export const estimateSchema = z.object({
  rate: rateSchema.nullable(),
  proposal: proposalSchema.optional(),
  designLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
  overrides: z.record(z.string().regex(/^[a-zA-Z0-9_:-]{1,150}$/), z.object({
    hours: hoursSchema.nullable(),
    reviewed: z.boolean(),
  })),
});
export type Estimate = z.infer<typeof estimateSchema>;
export type Hours = NonNullable<Estimate["overrides"][string]["hours"]>;
export type EstimateRow = {
  key: string; title: string; hours: Hours | null; reviewed: boolean;
  confirmed: boolean; topicId: string; broad?: boolean;
};

export function estimateDefaults(rate?: HourlyRate | null): Estimate {
  return { rate: rateSchema.safeParse(rate).data ?? null, overrides: {} };
}

export function estimateRows(view: ReturnType<typeof inspectBrief>, snapshot: EncodableShareState, estimate: Estimate): EstimateRow[] {
  const row = (key: string, title: string, topicId: string, confirmed: boolean, hours?: Hours, reviewed = false): EstimateRow => {
    const override = estimate.overrides[key];
    return { key, title, topicId, confirmed, hours: override ? override.hours : hours ?? null, reviewed: override ? override.reviewed : reviewed };
  };
  return [
    ...view.requirements.flatMap(item => {
      const options = (item.topicDefinition?.options ?? []).map(option =>
        row(item.topicId + ":" + option.id, option.title, item.topicId,
          item.label === "confirmed" && item.option?.id === option.id,
          option.typicalHours, option.hoursVerified)
      );
      if (item.label === "confirmed" && !item.option) {
        const ranges = options.map(option => option.hours);
        const broad = !item.answer && !!item.quote && ["pages", "menu", "contact_form", "hero"].includes(item.topicId)
          && ranges.length > 0 && ranges.every(range => range !== null)
          ? [Math.min(...ranges.map(range => range![0])), Math.max(...ranges.map(range => range![1]))] as Hours : undefined;
        options.unshift({ ...row(item.topicId + ":manual", item.answer?.value || item.value || item.topic, item.topicId, true, broad), broad: !!broad && !estimate.overrides[item.topicId + ":manual"] });
      }
      return options;
    }),
    ...Array.from(new Map(snapshot.aiAnswers.map(answer => [answer.topicId, answer])).values()).map((answer, index) => row("ai:" + index, answer.snapshot.optionTitle, "ai:" + index, true)),
  ];
}

export function estimateTotal(rows: EstimateRow[]) {
  const confirmed = rows.filter(row => row.confirmed);
  const priced = confirmed.filter(row => row.hours !== null);
  const hours: Hours = priced.reduce<Hours>((sum, row) => [
    sum[0] + row.hours![0], sum[1] + row.hours![1],
  ], [0, 0]);
  return { hours, priced: priced.length, unestimated: confirmed.filter(row => row.hours === null), drafts: priced.filter(row => !row.reviewed).length };
}

export function formatMoney(amount: number, currency: HourlyRate["currency"]) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}

export function priceRange(hours: Hours, rate: HourlyRate) {
  return hours.map(value => formatMoney(value * rate.amount, rate.currency)).join(" – ");
}

export function prioritizeQuestions(view: ReturnType<typeof inspectBrief>, rows: EstimateRow[]) {
  return view.requirements.filter(item => item.label !== "confirmed").map(item => {
    const options = rows.filter(row => row.topicId === item.topicId);
    const complete = options.length > 1 && options.every(row => row.hours !== null);
    const impact = complete ? Math.max(...options.map(row => row.hours![1])) - Math.min(...options.map(row => row.hours![0])) : null;
    return { item, impact, question: item.question ?? item.topicDefinition?.question ?? "Please clarify " + item.topic + "." };
  }).sort((a, b) => Number(b.item.blocksWork) - Number(a.item.blocksWork) || (b.impact ?? -1) - (a.impact ?? -1));
}

export type DesignLevel = 0 | 1 | 2;
export const DESIGN_LEVELS = ["Essential", "Refined", "Tailored"] as const;

export function designScenario(rows: EstimateRow[], level: DesignLevel) {
  const essential = rows.find(row => row.key === "budget:A")?.hours;
  const tailored = rows.find(row => row.key === "budget:B")?.hours;
  const hours: Hours | null = level === 0 ? essential ?? null : level === 2 ? tailored ?? null :
    essential && tailored ? [(essential[0] + tailored[0]) / 2, (essential[1] + tailored[1]) / 2] : null;
  const base = estimateTotal(rows.filter(row => row.topicId !== "budget"));
  const total: Hours | null = hours ? [base.hours[0] + hours[0], base.hours[1] + hours[1]] : null;
  return { hours, total, base };
}
