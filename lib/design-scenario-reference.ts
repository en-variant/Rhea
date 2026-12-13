import { enhancementBreakdown, enhancementHours, type DesignContext, type StudioProposal } from "@/lib/design-proposal";
import { designScenario, priceRange, monetaryTotal, moneyRange, linePrice, type DesignLevel, type EstimateRow } from "@/lib/freelancer-estimate";
import type { HourlyRate } from "@/lib/auth/types";
import { formatHours } from "@/lib/cost";

export function designScenarioReference(rows: EstimateRow[], level: DesignLevel, rate: HourlyRate | null, currency: HourlyRate["currency"], proposal: StudioProposal, context: DesignContext) {
  const { hours, total } = designScenario(rows, level);
  const essential = designScenario(rows, 0).hours;
  const tailored = designScenario(rows, 2).hours;
  const inverted = essential && tailored && (tailored[0] < essential[0] || tailored[1] < essential[1]);
  const extra = enhancementHours(proposal, level, context);
  const extras = enhancementBreakdown(proposal, level, context);
  const adjusted = hours ? [hours[0] + extra[0], hours[1] + extra[1]] as [number, number] : null;
  const adjustedTotal = total ? [total[0] + extra[0], total[1] + extra[1]] as [number, number] : null;
  const hourlyCost = adjusted ? rate ? priceRange(adjusted, rate) : adjusted.map(formatHours).join("–") + " h" : "Not estimated";
  const extraCost = rate ? priceRange(extra, rate) : extra.map(formatHours).join("–") + " h";
  const basePrice = monetaryTotal(rows.filter(row => row.topicId !== "budget"), rate);
  const tierPrice = (tier: DesignLevel) => {
    const a = rows.find(row => row.key === "budget:A");
    const b = rows.find(row => row.key === "budget:B");
    const low = a && linePrice(a, rate), high = b && linePrice(b, rate);
    return tier === 0 ? low : tier === 2 ? high : low && high ? [(low[0]+high[0])/2,(low[1]+high[1])/2] as [number,number] : null;
  };
  const tierAmount = tierPrice(level);
  const extraAmount = rate ? [extra[0]*rate.amount,extra[1]*rate.amount] : extra[1] === 0 ? [0,0] : null;
  const designAmount = tierAmount && extraAmount ? [tierAmount[0]+extraAmount[0],tierAmount[1]+extraAmount[1]] as [number,number] : null;
  const scenarioCost = designAmount ? moneyRange([basePrice.amount[0]+designAmount[0],basePrice.amount[1]+designAmount[1]],currency) : adjustedTotal && !rate && !rows.some(r => r.pricing === "fixed") ? adjustedTotal.map(formatHours).join("–") + " h" : "Not estimated";
  const cost = designAmount ? moneyRange(designAmount,currency) : rows.some(r => r.topicId === "budget" && r.pricing === "fixed") ? "Not estimated" : hourlyCost;
  return { hours, inverted, extra, extras, extraCost, basePrice, tierPrice, tierAmount, scenarioCost, cost };
}
