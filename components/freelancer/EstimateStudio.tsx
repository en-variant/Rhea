"use client";

import { useState } from "react";
import { buildEstimateReference } from "@/lib/estimate-reference";
import { ShareEstimate } from "./ShareEstimate";
import { designContext, preset, resolveProposal, type StudioProposal } from "@/lib/design-proposal";
import { DesignBudgetPreview } from "./DesignBudgetPreview";
import { ALLOWED_CURRENCIES, type HourlyRate } from "@/lib/auth/types";
import type { EncodableShareState } from "@/lib/share";
import type { inspectBrief } from "@/lib/freelancer";
import { formatHours } from "@/lib/cost";
import {
  estimateDefaults, estimateRows, estimateSchema, estimateTotal,
  priceRange, formatMoney, prioritizeQuestions, type Estimate, type EstimateRow, type Hours, type DesignLevel,

} from "@/lib/freelancer-estimate";

const field = "w-full min-w-0 rounded-lg border border-forest/25 bg-white px-2 py-2 text-sm";
const button = "rounded-lg border border-forest/25 px-3 py-2 text-sm font-medium hover:bg-forest/5 disabled:opacity-50";
type Edit = { low: string; high: string; reviewed: boolean };

function toEdit(row: EstimateRow): Edit {
  return { low: row.hours ? String(row.hours[0]) : "", high: row.hours ? String(row.hours[1]) : "", reviewed: row.reviewed };
}
function parseHours(edit: Edit): Hours | null | undefined {
  if (!edit.low.trim() && !edit.high.trim()) return null;
  if (!edit.low.trim() || !edit.high.trim()) return undefined;
  const low = Number(edit.low), high = Number(edit.high);
  if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high > 10000 || low > high) return undefined;
  return [low, high];
}

export function EstimateStudio({ view, snapshot, saved, defaultRate, onSave, disabled, section }: {
  section: "estimate" | "design";
  view: ReturnType<typeof inspectBrief>;
  snapshot: EncodableShareState;
  saved?: Estimate;
  defaultRate?: HourlyRate | null;
  onSave: (estimate: Estimate) => Promise<void>;
  disabled: boolean;
}) {
  const initial = saved ?? estimateDefaults(defaultRate);
  const [rate, setRate] = useState(initial.rate ? String(initial.rate.amount) : "");
  const [currency, setCurrency] = useState<HourlyRate["currency"]>(initial.rate?.currency ?? "INR");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [feedback, setFeedback] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");
  const [dirty, setDirty] = useState(false);
  const [designLevel, setDesignLevel] = useState<DesignLevel>(initial.designLevel ?? (view.requirements.find(item => item.topicId === "budget")?.option?.id === "B" ? 2 : 0));
  const context = designContext(view);
  const [proposal, setProposal] = useState<StudioProposal>(() => resolveProposal(initial.proposal, designLevel, context));
  const baseRows = estimateRows(view, snapshot, initial);
  const current: Estimate = { rate: null, overrides: { ...initial.overrides }, ...(snapshot.projectType === "website" ? { designLevel, proposal } : {}) };
  const amount = Number(rate);
  const rateInvalid = rate.trim() !== "" && (!Number.isFinite(amount) || amount < 1 || amount > 100000);
  if (rate.trim() && !rateInvalid) current.rate = { amount, currency };
  let invalidHours = false;
  for (const [key, edit] of Object.entries(edits)) {
    const hours = parseHours(edit);
    if (hours === undefined) invalidHours = true;
    current.overrides[key] = { hours: hours ?? null, reviewed: hours != null && edit.reviewed };
  }
  const rows = estimateRows(view, snapshot, current);
  const total = estimateTotal(rows);
  const questions = prioritizeQuestions(view, rows);
  const questionList = questions.map(({ item, question }, i) => `${i + 1}. ${item.blocksWork ? "[Blocks work] " : ""}${item.topic}: ${question}`).join("\n");

  function change(row: EstimateRow, patch: Partial<Edit>) {
    setEdits(previous => ({ ...previous, [row.key]: { ...(previous[row.key] ?? toEdit(row)), ...patch } }));
    setDirty(true);
    setFeedback("");
  }

  async function save() {
    const parsed = estimateSchema.safeParse(current);
    if (!parsed.success || rateInvalid || invalidHours) return;
    setFeedback("");
    try {
      await onSave(parsed.data);
      setEdits({});
      setDirty(false);
      setFeedback("Estimate saved with this brief.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not save estimate. Try again.");
    }
  }

  function renderRow(row: EstimateRow) {
    const base = baseRows.find(r => r.key === row.key) ?? row;
    const edit = edits[row.key] ?? toEdit(base);
    const invalid = parseHours(edit) === undefined;
    return (
      <details key={row.key} className="border-t border-forest/10 py-2">
        <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="text-sm font-medium break-words">{row.title}</p>
          <p className="mt-0.5 text-xs text-forestDeep/70">{row.hours === null ? "Not counted · no estimate" : row.reviewed ? "Reviewed" : row.broad ? "Broad draft · exact option unspecified" : "Draft hours"}{!row.confirmed && " · alternative"}</p></div>
          <div className="shrink-0 text-right"><p className="text-sm font-semibold">{row.hours && current.rate ? priceRange(row.hours, current.rate) : row.hours ? row.hours.map(formatHours).join("–") + " h" : "—"}</p><span className="text-xs text-forestDeep/70">Edit hours ↗</span></div>
        </summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-xs">Low hours
            <input aria-label={row.title + " low hours"} className={field} type="number" min="0" max="10000" step="any" value={edit.low} aria-invalid={invalid} onChange={e => change(row, { low: e.target.value, reviewed: false })} disabled={disabled} />
          </label>
          <label className="text-xs">High hours
            <input aria-label={row.title + " high hours"} className={field} type="number" min="0" max="10000" step="any" value={edit.high} aria-invalid={invalid} onChange={e => change(row, { high: e.target.value, reviewed: false })} disabled={disabled} />
          </label>
        </div>
        {invalid && <p className="mt-1 text-xs text-coralInk">Enter both hours, with 0 ≤ low ≤ high ≤ 10,000, or clear both.</p>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={edit.reviewed && row.hours !== null} disabled={disabled || row.hours === null} onChange={e => change(row, { reviewed: e.target.checked })} />
            Hours reviewed by me
          </label>
          <p className="text-xs font-medium">{row.hours && current.rate ? priceRange(row.hours, current.rate) : row.hours ? row.hours.map(formatHours).join("–") + " h" : "No estimate"} · Estimate, not a quote</p>
        </div>
      </details>
    );
  }

  return (
    <section aria-label={section === "design" ? "Design playground" : "Project estimate"} className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-forest/20 bg-cream shadow-sm">
        <div hidden={section !== "estimate"} className="bg-forest p-5 text-cream sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs uppercase tracking-[.18em]">Project investment</p>
            <span className="rounded-full border border-cream/30 px-3 py-1 text-xs">{total.drafts ? "Draft estimate" : "Estimate, not a quote"}</span>
          </div>
          <p className="mt-3 text-xs text-cream/80">Approximate cost of confirmed work</p>
          <p className="mt-1 break-words font-display text-[clamp(1.85rem,4vw,3rem)] font-semibold leading-tight" data-testid="project-total" aria-live="polite">{total.priced === 0 ? "Not estimated yet" : current.rate ? priceRange(total.hours, current.rate) : total.hours.map(formatHours).join("–") + " hours"}</p>
          <p className="mt-2 text-sm text-cream/80">{current.rate && total.priced ? total.hours.map(formatHours).join("–") + " h × " + currency + " " + current.rate.amount + "/h" : current.rate ? "Add hours for confirmed decisions." : "Enter your hourly rate below to see pricing."} · Estimate, not a quote</p>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-cream/20 pt-4">
            <div><p className="font-display text-2xl">{total.priced}</p><p className="text-xs text-cream/80">Priced decisions</p></div>
            <div><p className="font-display text-2xl">{total.unestimated.length}</p><p className="text-xs text-cream/80">Unpriced decisions</p></div>
            <div><p className="font-display text-2xl">{questions.length}</p><p className="text-xs text-cream/80">Open questions</p></div>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          {section === "design" && <p className="mb-3 text-sm font-semibold">Pricing settings · shared with your project estimate</p>}
          <div className="grid grid-cols-[minmax(0,1fr)_100px] items-end gap-3">
            <label className="text-sm font-medium">Your hourly rate
              <input className={field} type="number" min="1" max="100000" step="any" placeholder="e.g. 1000" value={rate} aria-invalid={rateInvalid} onChange={e => { setRate(e.target.value); setDirty(true); setFeedback(""); }} disabled={disabled} />
            </label>
            <label className="text-sm font-medium">Currency
              <select className={field} value={currency} onChange={e => { setCurrency(e.target.value as HourlyRate["currency"]); setDirty(true); setFeedback(""); }} disabled={disabled}>
                {ALLOWED_CURRENCIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          {rateInvalid && <p className="mt-2 text-sm text-coralInk">Enter a rate from 1 to 100,000.</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-forestDeep/75">Your rate × estimated hours. No hidden fees. Review overlapping work before quoting.</p>
            <button type="button" className="rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream disabled:opacity-50" disabled={disabled || rateInvalid || invalidHours} onClick={() => void save()}>{disabled ? "Saving…" : section === "design" ? "Save design scenario" : "Save estimate"}</button>
          </div>
          {dirty && <p className="mt-2 text-xs text-coralInk">Unsaved changes — save before switching projects.</p>}
          {feedback && <p role="status" className="mt-2 text-sm">{feedback}</p>}
        </div>
      </div>
      {section === "estimate" && <ShareEstimate
        reference={current.rate && total.priced && !invalidHours && !rateInvalid ? buildEstimateReference(snapshot.projectType, view, rows, current.rate) : null}
        disabled={disabled || invalidHours || rateInvalid}
      />}
      {section === "design" && snapshot.projectType === "website" && <DesignBudgetPreview view={view} rows={rows} level={designLevel} rate={current.rate} disabled={disabled} context={context} save={{action: save, disabled: disabled || rateInvalid || invalidHours, dirty, feedback}} proposal={proposal} onProposal={value => { setProposal(value); setDirty(true); setFeedback(""); }} onChange={value => { setDesignLevel(value); setProposal(previous => ({ ...preset(value, context), title: previous.title, headline: previous.headline })); setDirty(true); setFeedback(""); }} />}
      <div hidden={section !== "estimate"} className="rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm">
        <h3 className="font-display text-xl font-semibold">What goes into the price?</h3>
        <p className="mt-1 text-sm text-forestDeep/75">A simple breakdown of confirmed work. Expand a line to review or adjust its hours. All unreviewed ranges are drafts, not market prices. A broad draft spans the catalog options where the client requested a feature without choosing a specific option.</p>
        <details className="mt-3 rounded-xl border border-forest/15 p-3">
          <summary className="cursor-pointer text-sm font-semibold">View confirmed cost breakdown ({rows.filter(row => row.confirmed).length})</summary>
          <div className="mt-3 divide-y divide-forest/10">
            {rows.filter(row => row.confirmed).map(renderRow)}
          </div>
        </details>
        {!total.priced && <p className="mt-3 text-sm text-forestDeep/75">No confirmed decisions have estimates yet.</p>}
        {total.unestimated.length > 0 && <details className="mt-3 rounded-xl border border-gold/35 bg-gold/10 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Not counted · {total.unestimated.length} decisions need an estimate</summary>
          <ul className="mt-2 list-disc pl-4 text-sm">{total.unestimated.map(row => <li key={row.key}>{row.title}</li>)}</ul>
          <p className="mt-2 text-xs">Open the cost breakdown to add hours.</p>
        </details>}
        <details className="mt-3 rounded-xl border border-forest/15 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Compare and edit alternative options</summary>
          {view.requirements.map(item => {
            const alternatives = rows.filter(row => row.topicId === item.topicId && !row.confirmed);
            return alternatives.length > 0 && <details key={item.id} className="mt-3 border-t border-forest/10 pt-3"><summary className="cursor-pointer text-sm">{item.topic} ({alternatives.length})</summary>{alternatives.map(renderRow)}</details>;
          })}
          <p className="mt-2 text-xs text-forestDeep/70">Alternatives never change the original client decision. Review overlapping tasks before quoting.</p>
        </details>
        {invalidHours && <p role="alert" className="mt-3 text-xs text-coralInk">Check invalid hour ranges before saving.</p>}
      </div>
      <div hidden={section !== "estimate"} className="rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-semibold">Questions to send back ({questions.length})</h3>
          <button type="button" className={button} disabled={!questions.length} onClick={async () => {
            try { await navigator.clipboard.writeText(questionList); setCopyFeedback("Questions copied."); }
            catch { setCopyFeedback("Clipboard unavailable. Expand and copy the questions below."); }
          }}>Copy open questions</button>
        </div>
        {copyFeedback && <p role="status" className="mt-2 text-sm">{copyFeedback}</p>}
        {questions.length ? <details className="mt-3">
          <summary className="cursor-pointer text-sm font-medium">View prioritized questions</summary>
          <p className="mt-2 text-xs text-forestDeep/75">Work blockers first, then the largest known effort spread.</p>
          <ol className="mt-2 space-y-3">
            {questions.map(({ item, impact, question }) => <li key={item.id} className="border-t border-forest/10 pt-3 text-sm">
              <p className="font-semibold">{item.topic} {item.blocksWork && <span className="text-xs text-coralInk">· Blocks work</span>}</p>
              <p>{question}</p>
              <p className="text-xs text-forestDeep/75">{impact === null ? "Cost impact unknown" : "Possible effort spread: " + formatHours(impact) + " h" + (current.rate ? " · " + formatMoney(impact * current.rate.amount, current.rate.currency) : "")}</p>
            </li>)}
          </ol>
        </details> : <p className="mt-3 text-sm">No open questions.</p>}
      </div>
    </section>
  );
}
