"use client";

import { ProposalEditor } from "./ProposalEditor";
import { enhancementBreakdown, enhancementHours, type DesignContext, type StudioProposal } from "@/lib/design-proposal";
import { BudgetIllustration } from "@/components/stage/examples/BudgetIllustration";
import { illustrationFrames } from "@/lib/preview/illustrations";
import { DESIGN_LEVELS, designScenario, priceRange, monetaryTotal, moneyRange, linePrice, type DesignLevel, type EstimateRow } from "@/lib/freelancer-estimate";
import type { HourlyRate } from "@/lib/auth/types";
import type { inspectBrief } from "@/lib/freelancer";
import { formatHours } from "@/lib/cost";

export function DesignBudgetPreview({ view, rows, level, rate, currency = rate?.currency ?? "INR", onChange, disabled, proposal, onProposal, context, save }: {
  view: ReturnType<typeof inspectBrief>;
  rows: EstimateRow[];
  level: DesignLevel;
  rate: HourlyRate | null;
  currency?: HourlyRate["currency"];
  onChange: (level: DesignLevel) => void;
  disabled: boolean;
  proposal: StudioProposal;
  onProposal: (value: StudioProposal) => void;
  context: DesignContext;
  save?: { action: () => Promise<void>; disabled: boolean; dirty: boolean; feedback: string };
}) {
  const budget = view.requirements.find(item => item.topicId === "budget");
  const topic = budget?.topicDefinition;
  if (!topic) return null;
  const option = topic.options.find(o => o.id === (level === 2 ? "B" : "A"));
  if (!option) return null;
  const frame = level === 1 ? { label: "Scope", graphic: "layout" as const, heading: "Refined website", items: ["Styled layouts", "Coordinated visuals", "Refined typography"] } : illustrationFrames(topic, option)[0];
  if (!frame) return null;
  const { hours, total } = designScenario(rows, level);
  const essential = designScenario(rows, 0).hours;
  const tailored = designScenario(rows, 2).hours;
  const inverted = essential && tailored && (tailored[0] < essential[0] || tailored[1] < essential[1]);
  const extra = enhancementHours(proposal, level, context);
  const extras = enhancementBreakdown(proposal, level, context);
  const originalLevel = budget?.option?.id === "B" ? 2 : budget?.option?.id === "A" ? 0 : null;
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
  return (
    <section className="overflow-hidden rounded-2xl border border-forest/20 bg-cream shadow-sm" aria-label="Design budget preview">
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-[.18em] text-coralInk">Design playground</p>
            <h3 className="mt-1 font-display text-2xl font-semibold">Design enhancement studio</h3>
          </div>
          <span className="rounded-full border border-forest/20 bg-forest/5 px-3 py-1 text-xs">Draft proposal</span>
        </div>
        <p className="mt-2 text-sm text-forestDeep/75">Choose a starting tier, explore visual components and compare your proposal with the client-tier reference. Changing tiers resets visual customizations; sample text is retained.</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <div><p className="text-xs uppercase tracking-wide text-forestDeep/70">Exploring</p><p className="font-display text-2xl font-semibold" data-testid="design-tier">{DESIGN_LEVELS[level]}</p></div>
          <div className="text-right"><p className="text-xs text-forestDeep/70">Design effort · draft</p><p className="font-display text-xl font-semibold" data-testid="design-cost">{cost}</p></div>
        </div>
        <label className="sr-only" htmlFor="design-budget-slider">Design budget</label>
        <input id="design-budget-slider" type="range" min={0} max={2} step={1} value={level} aria-valuetext={DESIGN_LEVELS[level] + ", " + cost} disabled={disabled} onChange={e => onChange(Number(e.target.value) as DesignLevel)} className="mt-4 h-3 w-full cursor-pointer accent-forest" />
        <div className="mt-2 grid grid-cols-3 gap-2">
          {DESIGN_LEVELS.map((name, index) => {
            const scenario = designScenario(rows, index as DesignLevel);
            return <button type="button" key={name} disabled={disabled} aria-pressed={level === index} onClick={() => { if (level !== index) onChange(index as DesignLevel); }} className={`rounded-xl border px-2 py-2 text-left text-xs transition-colors ${level === index ? "border-forest bg-forest text-cream" : "border-forest/15 hover:bg-forest/5"}`}>
              <span className="block font-semibold">{name}</span>
              <span className="mt-1 block break-words">{tierPrice(index as DesignLevel) ? moneyRange(tierPrice(index as DesignLevel)!,currency) : scenario.hours && !rate && !rows.some(r => r.topicId === "budget" && r.pricing === "fixed") ? scenario.hours.map(formatHours).join("–") + " h" : "Not estimated"}</span>
            </button>;
          })}
        </div>
        {inverted && <p className="mt-2 text-xs text-coralInk">Your edited hours make Tailored cheaper on at least one bound. Review the budget option estimates in Project estimate.</p>}
        <p className="mt-3 text-xs text-forestDeep/75">Client selected: {budget?.option?.id === "A" ? "Essential" : budget?.option?.id === "B" ? "Tailored" : budget?.label === "confirmed" ? "Custom budget requirement" : "Not decided"}. Preview does not change confirmed scope.</p>
      </div>
      <div className="border-y border-forest/15 bg-[#fffdf8] p-3 sm:p-4" data-preview-example="" data-design-tier={DESIGN_LEVELS[level]}>
        <ProposalEditor value={proposal} onChange={onProposal} disabled={disabled} level={level} context={context} originalLevel={originalLevel} rate={rate} pricing={{ design: cost, extra: extraCost, project: scenarioCost }} onTierChange={onChange} save={save} />
        {context.evidence.length > 0 && <details className="mt-4 text-sm"><summary className="cursor-pointer font-semibold">Confirmed decisions informing this reference</summary><ul className="mt-2 space-y-2">{context.evidence.map(item => <li key={item.label}><strong>{item.label}:</strong> {item.value}</li>)}</ul><p className="mt-2 text-xs">Only supported visual choices seed the reference. The canvas uses illustrative content.</p></details>}
        <details className="mt-4"><summary className="cursor-pointer text-sm">View tier reference example</summary><BudgetIllustration frame={frame} custom={level === 2} refined={level === 1} /></details>
      </div>
      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-forest/15 bg-white p-4"><p className="text-xs uppercase tracking-wide">Starting tier · draft</p><p className="mt-2 font-display text-xl font-semibold">{tierAmount ? moneyRange(tierAmount,currency) : hours && !rate && !rows.some(r => r.topicId === "budget" && r.pricing === "fixed") ? hours.join("–") + " h" : "Not estimated"}</p></div><div className="rounded-xl border border-forest/20 bg-forest/5 p-4"><p className="text-xs uppercase tracking-wide">Additional enhancements</p><p className="mt-2 font-display text-xl font-semibold" data-testid="design-extra">{extraCost}</p><p className="mt-1 text-xs">{extra.join("–")} h · draft incremental effort</p></div></div>
        {extras.length > 0 && <div className="rounded-xl border border-forest/15 bg-white p-3"><p className="mb-2 text-sm font-semibold">Enhancement breakdown</p>{extras.map(item => <div key={item.key} className="flex justify-between gap-3 border-t border-forest/10 py-2 text-xs"><span>{item.label}</span><span className="shrink-0 font-medium">{rate ? priceRange(item.hours, rate) : item.hours.join("–") + " h"}</span></div>)}</div>}
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-medium uppercase tracking-wide">With this design option</p><p className="mt-1 font-display text-xl font-semibold" data-testid="scenario-total">{scenarioCost}</p></div>
        <p className="max-w-[16rem] text-xs text-forestDeep/75">Draft scenario replaces the budget line only and adds incremental visual effort. Refined is the midpoint of the two catalog ranges. Simpler variants have no tier refund. {basePrice.unestimated.length} other confirmed decisions without prices excluded. Enhancements use hourly effort and need a rate. Review overlapping work before quoting; additions or removals are proposals only.</p>
        </div>
      </div>
    </section>
  );
}
