"use client";

import { useState } from "react";
import { buildEstimateReference } from "@/lib/estimate-reference";
import { ShareEstimate } from "./ShareEstimate";
import { designContext, preset, resolveProposal, type StudioProposal } from "@/lib/design-proposal";
import { DesignBudgetPreview } from "./DesignBudgetPreview";
import { ALLOWED_CURRENCIES, type HourlyRate } from "@/lib/auth/types";
import type { EncodableShareState } from "@/lib/share";
import type { inspectBrief } from "@/lib/freelancer";
import {
  estimateDefaults, estimateRows, estimateSchema, monetaryTotal, linePriceText, moneyRange,
  formatMoney, prioritizeQuestions, type Estimate, type EstimateRow, type Hours, type DesignLevel,

} from "@/lib/freelancer-estimate";

const field = "w-full min-w-0 rounded-lg border border-forest/25 bg-white px-2 py-2 text-sm";
const button = "rounded-lg border border-forest/25 px-3 py-2 text-sm font-medium hover:bg-forest/5 disabled:opacity-50";
type Edit = { low: string; high: string; reviewed: boolean; pricing: "hourly" | "fixed"; fixed: string };

function toEdit(row: EstimateRow): Edit {
  return { low: row.hours ? String(row.hours[0]) : "", high: row.hours ? String(row.hours[1]) : "", reviewed: row.reviewed, pricing: row.pricing ?? "hourly", fixed: row.fixed == null ? "" : String(row.fixed) };
}
function parseFixed(edit: Edit): number | null | undefined {
  if (!edit.fixed.trim()) return null;
  const value = Number(edit.fixed);
  return Number.isFinite(value) && value >= 0 && value <= 100000000 ? value : undefined;
}
function parseHours(edit: Edit): Hours | null | undefined {
  if (!edit.low.trim() && !edit.high.trim()) return null;
  if (!edit.low.trim() || !edit.high.trim()) return undefined;
  const low = Number(edit.low), high = Number(edit.high);
  if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high > 10000 || low > high) return undefined;
  return [low, high];
}

export function EstimateStudio({ view, snapshot, saved, defaultRate, onSave, disabled: saving, section, delivery }: {
  section: "estimate" | "design";
  view: ReturnType<typeof inspectBrief>;
  snapshot: EncodableShareState;
  saved?: Estimate;
  defaultRate?: HourlyRate | null;
  onSave: (estimate: Estimate) => Promise<void>;
  disabled: boolean;
  delivery?: {clientName:string;conversationId:string;send:(kind:"estimate"|"design")=>Promise<void>};
}) {
  const initial = saved ?? estimateDefaults(defaultRate);
  const [rate, setRate] = useState(initial.rate ? String(initial.rate.amount) : "");
  const [currency, setCurrency] = useState<HourlyRate["currency"]>(initial.rate?.currency ?? initial.currency ?? "INR");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [feedback, setFeedback] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");
  const [sending, setSending] = useState(false);
  const disabled = saving || sending;
  const [deliveryFeedback, setDeliveryFeedback] = useState("");
  const [dirty, setDirty] = useState(false);
  const [designLevel, setDesignLevel] = useState<DesignLevel>(initial.designLevel ?? (view.requirements.find(item => item.topicId === "budget")?.option?.id === "B" ? 2 : 0));
  const context = designContext(view);
  const [proposal, setProposal] = useState<StudioProposal>(() => resolveProposal(initial.proposal, designLevel, context));
  const baseRows = estimateRows(view, snapshot, initial);
  const current: Estimate = { rate: null, currency, overrides: { ...initial.overrides }, ...(snapshot.projectType === "website" ? { designLevel, proposal } : {}) };
  const amount = Number(rate);
  const rateInvalid = rate.trim() !== "" && (!Number.isFinite(amount) || amount < 1 || amount > 100000);
  if (rate.trim() && !rateInvalid) current.rate = { amount, currency };
  let invalidHours = false;
  for (const [key, edit] of Object.entries(edits)) {
    const hours = parseHours(edit);
    const fixed = parseFixed(edit);
    if (edit.pricing === "fixed" ? fixed === undefined : hours === undefined) invalidHours = true;
    current.overrides[key] = { hours: hours ?? null, pricing: edit.pricing, ...(edit.pricing === "fixed" ? { fixed: fixed ?? null } : {}), reviewed: (edit.pricing === "fixed" ? fixed != null : hours != null) && edit.reviewed };
  }
  const rows = estimateRows(view, snapshot, current);
  const total = monetaryTotal(rows, current.rate);
  const hasFixed = rows.some(row => !row.category && row.pricing === "fixed" && row.fixed != null);
  const questions = prioritizeQuestions(view, rows, current.rate);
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

  async function deliver() {
    if (!delivery || disabled || sending || rateInvalid || invalidHours || (section === "estimate" && !total.priced)) return;
    const parsed = estimateSchema.safeParse(current);
    if (!parsed.success) return;
    setSending(true); setDeliveryFeedback("");
    try {
      await onSave(parsed.data);
      setEdits({}); setDirty(false);
      await delivery.send(section);
      setDeliveryFeedback("Sent to " + delivery.clientName + ". Open the conversation to view the shared version.");
    } catch (error) { setDeliveryFeedback(error instanceof Error ? error.message : "Could not send. Try again."); }
    finally { setSending(false); }
  }

  function renderRow(row: EstimateRow) {
    if (row.category) return <div key={row.key} className="border-t border-forest/10 py-2 text-sm">{row.title} <span className="text-xs text-forestDeep/70">· {row.category === "excluded" ? "Excluded from scope" : "Client constraint"} (not priced)</span></div>;
    const base = baseRows.find(r => r.key === row.key) ?? row;
    const edit = edits[row.key] ?? toEdit(base);
    const invalid = edit.pricing === "fixed" ? parseFixed(edit) === undefined : parseHours(edit) === undefined;
    const hasValue = row.pricing === "fixed" ? row.fixed != null : row.hours !== null;
    return (
      <details key={row.key} className="border-t border-forest/10 py-2">
        <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="text-sm font-medium break-words">{row.title}</p>
          <p className="mt-0.5 text-xs text-forestDeep/70">{!hasValue ? "Not counted · no estimate" : (row.pricing === "fixed" ? (row.fixed === 0 ? "Included at no extra charge" : "Fixed price") : row.broad ? "Broad draft · exact option unspecified" : "Hourly") + (row.reviewed ? " · Reviewed" : " · Draft")}{!row.confirmed && " · alternative"}</p></div>
          <div className="shrink-0 text-right"><p className="text-sm font-semibold">{linePriceText(row, current.rate, currency)}</p><span className="text-xs text-forestDeep/70">Edit pricing ↗</span></div>
        </summary>
        <label className="mt-2 block text-xs">Pricing method
          <select aria-label={row.title + " pricing method"} className={field} value={edit.pricing} disabled={disabled} onChange={e => change(row, { pricing: e.target.value as Edit["pricing"], reviewed: false })}><option value="hourly">Hourly range</option><option value="fixed">Fixed price / included in another task</option></select>
        </label>
        {edit.pricing === "fixed" ? <label className="mt-2 block text-xs">Fixed price ({currency})
          <input aria-label={row.title + " fixed price"} className={field} type="number" min="0" max="100000000" step="any" value={edit.fixed} aria-invalid={invalid} onChange={e => change(row, { fixed: e.target.value, reviewed: false })} disabled={disabled} />
          <span className="block mt-1">Enter 0 if already included in another task or provided free. Blank means not estimated.</span>
        </label> : <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-xs">Low hours
            <input aria-label={row.title + " low hours"} className={field} type="number" min="0" max="10000" step="any" value={edit.low} aria-invalid={invalid} onChange={e => change(row, { low: e.target.value, reviewed: false })} disabled={disabled} />
          </label>
          <label className="text-xs">High hours
            <input aria-label={row.title + " high hours"} className={field} type="number" min="0" max="10000" step="any" value={edit.high} aria-invalid={invalid} onChange={e => change(row, { high: e.target.value, reviewed: false })} disabled={disabled} />
          </label>
        </div>}
        {invalid && <p className="mt-1 text-xs text-coralInk">{edit.pricing === "fixed" ? "Enter a valid nonnegative price up to 100,000,000." : "Enter both hours, with 0 ≤ low ≤ high ≤ 10,000, or clear both."}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={edit.reviewed && hasValue} disabled={disabled || !hasValue} onChange={e => change(row, { reviewed: e.target.checked })} />
            Pricing reviewed by me
          </label>
          <p className="text-xs font-medium">{linePriceText(row, current.rate, currency)} · Estimate, not a quote</p>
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
          <p className="mt-3 text-xs text-cream/80">{total.unestimated.length || questions.length ? "Partial estimate · unresolved work not included" : "Approximate cost of confirmed work"}</p>
          <p className="mt-1 break-words font-display text-[clamp(1.85rem,4vw,3rem)] font-semibold leading-tight" data-testid="project-total" aria-live="polite">{total.priced === 0 ? "Not estimated yet" : moneyRange(total.amount, currency)}</p>
          <p className="mt-2 text-sm text-cream/80">{"Fixed prices + hourly ranges × your rate. Unpriced decisions excluded."} · Estimate, not a quote</p>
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
              <select className={field} value={currency} onChange={e => { setCurrency(e.target.value as HourlyRate["currency"]); setDirty(true); setFeedback(""); }} disabled={disabled || hasFixed}>
                {ALLOWED_CURRENCIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          {hasFixed && <p className="mt-2 text-xs">Currency is locked while fixed prices exist. Clear fixed prices before changing currency.</p>}
          {rateInvalid && <p className="mt-2 text-sm text-coralInk">Enter a rate from 1 to 100,000.</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-forestDeep/75">Choose hourly or fixed pricing per decision. Mark overlapping work as included (0 extra). No hidden fees.</p>
            <button type="button" className="rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream disabled:opacity-50" disabled={disabled || rateInvalid || invalidHours} onClick={() => void save()}>{disabled ? "Saving…" : section === "design" ? "Save design scenario" : "Save estimate"}</button>
          </div>
          {dirty && <p className="mt-2 text-xs text-coralInk">Unsaved changes — save before switching projects.</p>}
          {feedback && <p role="status" className="mt-2 text-sm">{feedback}</p>}
        </div>
      </div>
      <section aria-label="Send proposal to client" className="rounded-xl border border-forest/20 bg-white/60 p-4">
        <h3 className="font-semibold">Send {section === "estimate" ? "estimate" : "design proposal"} to client</h3>
        {delivery ? <>
          <p className="mt-1 text-sm text-forestDeep/75">Send a read-only version to {delivery.clientName}. Your current changes will save first. Previous shared versions stay in the chat.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream disabled:opacity-50" disabled={disabled || sending || rateInvalid || invalidHours || (section === "estimate" && !total.priced)} onClick={() => void deliver()}>{sending ? "Sending…" : section === "estimate" ? "Send estimate to client" : "Send design proposal to client"}</button>
            <a href={`/inbox/${delivery.conversationId}`} className="rounded-xl border border-forest/25 px-4 py-2 text-sm font-medium">Open conversation</a>
          </div>
          {deliveryFeedback && <p role="status" className="mt-2 text-sm">{deliveryFeedback}</p>}
        </> : <p className="mt-1 text-sm text-forestDeep/75">For in-app delivery, accept the client’s request in Inbox and open it from Incoming client requests. For external clients, use the export or copy options.</p>}
      </section>
      {section === "estimate" && <ShareEstimate
        reference={total.priced && !invalidHours && !rateInvalid ? buildEstimateReference(snapshot.projectType, view, rows, current.rate, currency) : null}
        disabled={disabled || invalidHours || rateInvalid}
      />}
      {section === "design" && snapshot.projectType === "website" && <DesignBudgetPreview view={view} rows={rows} level={designLevel} rate={current.rate} currency={currency} disabled={disabled} context={context} save={{action: save, disabled: disabled || rateInvalid || invalidHours, dirty, feedback}} proposal={proposal} onProposal={value => { setProposal(value); setDirty(true); setFeedback(""); }} onChange={value => { setDesignLevel(value); setProposal(previous => ({ ...preset(value, context), title: previous.title, headline: previous.headline })); setDirty(true); setFeedback(""); }} />}
      <div hidden={section !== "estimate"} className="rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm">
        <h3 className="font-display text-xl font-semibold">What goes into the price?</h3>
        <p className="mt-1 text-sm text-forestDeep/75">A simple breakdown of confirmed work. Expand a line to choose fixed pricing or review its hours. All unreviewed ranges are drafts, not market prices. A broad draft spans the catalog options where the client requested a feature without choosing a specific option.</p>
        <details className="mt-3 rounded-xl border border-forest/15 p-3">
          <summary className="cursor-pointer text-sm font-semibold">View confirmed cost breakdown ({rows.filter(row => row.confirmed && !row.category).length})</summary>
          <div className="mt-3 divide-y divide-forest/10">
            {rows.filter(row => row.confirmed && !row.category).map(renderRow)}
          </div>
        </details>
        {rows.some(row => row.confirmed && row.category) && <div className="mt-3 rounded-xl border border-forest/15 p-3">
          <h4 className="text-sm font-semibold">Client constraints and excluded features</h4>
          {rows.filter(row => row.confirmed && row.category).map(renderRow)}
        </div>}
        {!total.priced && <p className="mt-3 text-sm text-forestDeep/75">No confirmed decisions have estimates yet.</p>}
        {total.unestimated.length > 0 && <details className="mt-3 rounded-xl border border-gold/35 bg-gold/10 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Not counted · {total.unestimated.length} decisions need an estimate</summary>
          <ul className="mt-2 list-disc pl-4 text-sm">{total.unestimated.map(row => <li key={row.key}>{row.title}</li>)}</ul>
          <p className="mt-2 text-xs">Open the cost breakdown to set a price or hours.</p>
        </details>}
        <details className="mt-3 rounded-xl border border-forest/15 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Compare and edit alternative options</summary>
          {view.requirements.map(item => {
            const alternatives = rows.filter(row => row.topicId === item.topicId && !row.confirmed);
            return alternatives.length > 0 && <details key={item.id} className="mt-3 border-t border-forest/10 pt-3"><summary className="cursor-pointer text-sm">{item.topic} ({alternatives.length})</summary>{alternatives.map(renderRow)}</details>;
          })}
          <p className="mt-2 text-xs text-forestDeep/70">Alternatives never change the original client decision. Review overlapping tasks before quoting.</p>
        </details>
        {invalidHours && <p role="alert" className="mt-3 text-xs text-coralInk">Check invalid prices or hour ranges before saving.</p>}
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
          <p className="mt-2 text-xs text-forestDeep/75">Work blockers first, then the largest known cost spread.</p>
          <ol className="mt-2 space-y-3">
            {questions.map(({ item, impact, question }) => <li key={item.id} className="border-t border-forest/10 pt-3 text-sm">
              <p className="font-semibold">{item.topic} {item.blocksWork && <span className="text-xs text-coralInk">· Blocks work</span>}</p>
              <p>{question}</p>
              <p className="text-xs text-forestDeep/75">{impact === null ? "Cost impact unknown" : "Possible cost spread: " + formatMoney(impact, currency)}</p>
            </li>)}
          </ol>
        </details> : <p className="mt-3 text-sm">No open questions.</p>}
      </div>
    </section>
  );
}
