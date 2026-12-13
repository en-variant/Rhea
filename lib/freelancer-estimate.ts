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
  currency: z.enum(ALLOWED_CURRENCIES).optional(),
  proposal: proposalSchema.optional(),
  designLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
  overrides: z.record(z.string().regex(/^[a-zA-Z0-9_:-]{1,150}$/), z.object({
    hours: hoursSchema.nullable(),
    reviewed: z.boolean(),
    pricing: z.enum(["hourly", "fixed"]).optional(),
    fixed: z.number().min(0).max(100000000).nullable().optional(),
  })),
}).refine(value => !value.rate || !value.currency || value.rate.currency === value.currency, "Rate and estimate currency must match");
export type Estimate = z.infer<typeof estimateSchema>;
export type Hours = NonNullable<Estimate["overrides"][string]["hours"]>;
export type EstimateRow = {
  key: string; title: string; hours: Hours | null; reviewed: boolean;
  pricing?: "hourly" | "fixed"; fixed?: number | null; confirmed: boolean; topicId: string; broad?: boolean; category?: "excluded" | "constraint";
};

export function estimateDefaults(rate?: HourlyRate | null): Estimate {
  return { rate: rateSchema.safeParse(rate).data ?? null, overrides: {} };
}

export function estimateRows(view: ReturnType<typeof inspectBrief>, snapshot: EncodableShareState, estimate: Estimate): EstimateRow[] {
  const row = (key: string, title: string, topicId: string, confirmed: boolean, hours?: Hours, reviewed = false): EstimateRow => {
    const override = estimate.overrides[key];
    return { key, title, topicId, confirmed, hours: override ? override.hours : hours ?? null, reviewed: override ? override.reviewed : reviewed, pricing: override?.pricing, fixed: override?.fixed };
  };
  const categorize = (r: EstimateRow, category: EstimateRow["category"]): EstimateRow =>
    category ? { ...r, category, hours: null, fixed: null, reviewed: false } : r;
  return [
    ...view.requirements.flatMap(item => {
      const options = (item.topicDefinition?.options ?? []).map(option =>
        categorize(row(item.topicId + ":" + option.id, option.title, item.topicId,
          item.label === "confirmed" && item.option?.id === option.id,
          option.typicalHours, option.hoursVerified),
          item.topicId === "deadline" ? "constraint" : (["blog", "payments_shop", "userAccounts", "cms_editing"].includes(item.topicId) && option.id === "A") || (item.topicId === "mobile_responsive" && option.id === "B") ? "excluded" : undefined)
      );
      if (item.label === "confirmed" && !item.option) {
        const ranges = options.filter(option => !option.category).map(option => option.hours);
        const broad = !item.edited && !item.answer && !!item.quote && ["pages", "menu", "contact_form", "hero", "mobile_responsive", "integrations"].includes(item.topicId)
          && ranges.length > 0 && ranges.every(range => range !== null)
          ? [Math.min(...ranges.map(range => range![0])), Math.max(...ranges.map(range => range![1]))] as Hours : undefined;
        const value = item.answer?.value || item.value || item.topic;
        const isExcluded = /^(?:no |without |do not need |don't need |not selling online|static site)/i.test(value)
          && ["blog", "payments_shop", "userAccounts", "cms_editing", "maintenance", "contact_form", "seo", "integrations", "revisions"].includes(item.topicId);
        const category = isExcluded ? "excluded" : ["budget", "deadline"].includes(item.topicId) ? "constraint" : undefined;
        options.unshift(categorize({ ...row(item.topicId + ":manual", value, item.topicId, true, broad), broad: !!broad && !estimate.overrides[item.topicId + ":manual"] }, category));
      }
      // Named pages are explicit work, even when total page count is unclear.
      // No guessed effort: allow pricing the known pages, keep the count open,
      // and never count the alternative page-count options at the same time.
      if (item.topicId === "pages" && item.label === "unclear" && item.quote &&
          item.reason === "Named pages are requested, but the final page count needs confirmation." &&
          !/\b(?:not|no|might|maybe|if|possibly|may|could|optional|consider|whether)\b/i.test(item.quote.text)) {
        options.unshift(row("pages:stated", "Named pages only (total count open): " + item.quote.text, "pages", true));
      }
      return options;
    }),
    ...Array.from(new Map(snapshot.aiAnswers.map(answer => [answer.topicId, answer])).values()).map((answer, index) => {
      const edit = snapshot.briefEdits[answer.topicId];
      const value = edit === undefined ? answer.value : edit.trim();
      return row("ai:" + index, value || answer.snapshot.optionTitle, "ai:" + index, !!value && value.toLowerCase() !== "to be confirmed");
    }),
  ];
}

export function estimateTotal(rows: EstimateRow[]) {
  const confirmed = rows.filter(row => row.confirmed && !row.category);
  const priced = confirmed.filter(row => row.pricing !== "fixed" && row.hours !== null);
  const hours: Hours = priced.reduce<Hours>((sum, row) => [
    sum[0] + row.hours![0], sum[1] + row.hours![1],
  ], [0, 0]);
  return { hours, priced: priced.length, unestimated: confirmed.filter(row => row.pricing === "fixed" ? row.fixed == null : row.hours === null), drafts: priced.filter(row => !row.reviewed).length };
}

export function formatMoney(amount: number, currency: HourlyRate["currency"]) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}

export type PriceLine = Pick<EstimateRow, "hours" | "pricing" | "fixed" | "confirmed" | "category" | "reviewed">;
function roundMoney(value: number) { return Math.round((value + Number.EPSILON) * 100) / 100; }
export function linePrice(row: PriceLine, rate: HourlyRate | null): Hours | null {
  if (row.category) return null;
  if (row.pricing === "fixed") return row.fixed == null ? null : [roundMoney(row.fixed), roundMoney(row.fixed)];
  return row.hours && rate ? [roundMoney(row.hours[0] * rate.amount), roundMoney(row.hours[1] * rate.amount)] : null;
}
export function moneyRange(values: Hours, currency: HourlyRate["currency"]) {
  return values.map(value => formatMoney(value, currency)).join(" – ");
}
export function monetaryTotal<T extends PriceLine>(rows: T[], rate: HourlyRate | null) {
  const confirmed = rows.filter(row => row.confirmed && !row.category);
  const priced = confirmed.filter(row => linePrice(row, rate) !== null);
  const amount = priced.reduce<Hours>((sum, row) => {
    const price = linePrice(row, rate)!;
    return [roundMoney(sum[0] + price[0]), roundMoney(sum[1] + price[1])];
  }, [0, 0]);
  return { amount, priced: priced.length, drafts: priced.filter(row => !row.reviewed).length,
    unestimated: confirmed.filter(row => linePrice(row, rate) === null) };
}
export function linePriceText(row: PriceLine, rate: HourlyRate | null, currency: HourlyRate["currency"]) {
  const value = linePrice(row, rate);
  if (value) return row.pricing === "fixed" ? formatMoney(value[0], currency) : moneyRange(value, currency);
  return row.pricing !== "fixed" && row.hours ? row.hours.join("–") + " h (rate needed)" : "Not priced";
}
export function priceRange(hours: Hours, rate: HourlyRate) {
  return hours.map(value => formatMoney(value * rate.amount, rate.currency)).join(" – ");
}

export function prioritizeQuestions(view: ReturnType<typeof inspectBrief>, rows: EstimateRow[], rate?: HourlyRate | null) {
  return view.requirements.filter(item => item.label !== "confirmed").map(item => {
    const options = rows.filter(row => row.topicId === item.topicId);
    const ranges = options.map(row => row.category ? [0, 0] as Hours : rate !== undefined ? linePrice(row, rate) : row.pricing === "fixed" ? null : row.hours);
    const complete = options.length > 1 && ranges.every(range => range !== null);
    const impact = complete ? Math.max(...ranges.map(r => r![1])) - Math.min(...ranges.map(r => r![0])) : null;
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
