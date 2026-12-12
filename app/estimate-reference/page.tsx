"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readEstimateReference, referenceTotal, type EstimateReference } from "@/lib/estimate-reference";
import { priceRange, formatMoney } from "@/lib/freelancer-estimate";
import { formatHours } from "@/lib/cost";

const panel = "rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm sm:p-6";

export default function EstimateReferencePage() {
  const [result, setResult] = useState<{ reference: EstimateReference | null; error: string | null }>({ reference: null, error: null });
  useEffect(() => {
    function read() {
      try { setResult({ reference: readEstimateReference(window.location.hash), error: null }); }
      catch (error) { setResult({ reference: null, error: error instanceof Error ? error.message : "Invalid estimate." }); }
    }
    const timer = window.setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => { window.clearTimeout(timer); window.removeEventListener("hashchange", read); };
  }, []);
  const reference = result.reference;
  if (result.error) return <main className="mx-auto max-w-lg px-4 py-16">
    <section className={panel} role="alert"><h1 className="font-display text-2xl font-semibold">Estimate unavailable</h1><p className="mt-3 text-sm">{result.error}</p><Link href="/" className="mt-4 inline-block text-sm underline">Return to Rhea</Link></section>
  </main>;
  if (!reference) return <main className="p-8 text-center" role="status">Opening estimate…</main>;
  const total = referenceTotal(reference);
  const alternatives = reference.groups.filter(group => group.options.some(option => !option.confirmed));
  const hoursText = (hours: [number, number]) => hours.map(formatHours).join("–") + " h";
  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="font-display text-2xl font-semibold">Rhea <span className="text-coralInk">/</span></Link>
        <span className="rounded-full border border-forest/25 px-3 py-1 text-xs">Client reference · Read-only</span>
      </header>
      <section className="rounded-2xl bg-forest p-6 text-cream shadow-sm sm:p-8">
        <p className="font-mono text-xs uppercase tracking-widest text-cream/80">Shared project estimate</p>
        <h1 className="mt-2 font-display text-2xl font-semibold">{reference.projectType === "website" ? "Website project" : "Branding project"}</h1>
        <p className="mt-5 text-sm text-cream/80">Estimated cost of confirmed, priced decisions</p>
        <p className="mt-1 break-words font-display text-4xl font-semibold" data-testid="reference-total">{total.priced ? priceRange(total.hours, reference.rate) : "Not estimated yet"}</p>
        <p className="mt-2 text-sm">{total.priced ? hoursText(total.hours) + " × " : "Rate: "}{formatMoney(reference.rate.amount, reference.rate.currency)}/hour ({reference.rate.currency})</p>
        <p className="mt-3 text-xs text-cream/80">Estimate, not a quote · {total.drafts} unreviewed priced decisions</p>
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-cream/25 pt-4">
          <div><p className="text-xl font-semibold">{total.priced}</p><p className="text-xs">Priced decisions</p></div>
          <div><p className="text-xl font-semibold">{total.unpriced.length}</p><p className="text-xs">Excluded (unpriced)</p></div>
          <div><p className="text-xl font-semibold">{reference.questions.length}</p><p className="text-xs">Open questions</p></div>
        </div>
      </section>
      <section className={panel}>
        <h2 className="font-display text-xl font-semibold">Confirmed work</h2>
        <p className="mt-1 text-sm text-forestDeep/75">The total is the sum of the included effort ranges multiplied by the freelancer&apos;s hourly rate. Draft ranges need review.</p>
        {!total.confirmed.length && <p className="mt-4 text-sm">No confirmed work in this reference.</p>}
        {total.confirmed.map((row, index) => <div key={index} className="mt-3 flex flex-wrap items-start justify-between gap-2 border-t border-forest/15 pt-3">
          <div className="min-w-0 flex-1"><p className="text-xs text-forestDeep/70">{row.topic}</p><p className="break-words font-medium">{row.title}</p><p className="mt-1 text-xs">{!row.hours ? "Not included · needs an estimate" : row.reviewed ? "Reviewed effort" : row.broad ? "Broad draft · exact option unspecified" : "Draft hours"}</p></div>
          <div className="text-right text-sm">{row.hours ? <><p className="font-semibold">{priceRange(row.hours, reference.rate)}</p><p className="text-xs">{hoursText(row.hours)}</p></> : "Not priced"}</div>
        </div>)}
      </section>
      <section className={panel}>
        <h2 className="font-display text-xl font-semibold">Compare alternatives</h2>
        <p className="mt-1 text-sm text-forestDeep/75">These choices are examples for comparison, not part of the confirmed total.</p>
        {!alternatives.length && <p className="mt-3 text-sm">No alternatives in this reference.</p>}
        {alternatives.map((group, index) => <details key={index} className="mt-3 rounded-lg border border-forest/15 p-3">
          <summary className="cursor-pointer font-medium">{group.topic}</summary>
          {group.options.filter(option => !option.confirmed).map((option, i) => <div key={i} className="mt-2 flex flex-wrap justify-between gap-2 border-t border-forest/10 pt-2 text-sm"><span className="min-w-0 flex-1 break-words">{option.title}<span className="block text-xs text-forestDeep/70">{option.hours ? option.reviewed ? "Reviewed effort" : "Draft hours" : "No estimate"}</span></span><span className="text-right">{option.hours ? <>{priceRange(option.hours, reference.rate)}<span className="block text-xs">{hoursText(option.hours)}</span></> : "Not priced"}</span></div>)}
        </details>)}
      </section>
      <section className={panel}>
        <h2 className="font-display text-xl font-semibold">Questions to resolve</h2>
        {!reference.questions.length ? <p className="mt-2 text-sm">No open questions in this reference.</p> : <ol className="mt-3 space-y-3">{reference.questions.map((question, i) => <li key={i} className="border-t border-forest/15 pt-3 text-sm"><p className="font-semibold">{question.topic}{question.blocking && <span className="ml-2 text-xs text-coralInk">Blocks work</span>}</p><p className="mt-1 break-words">{question.text}</p></li>)}</ol>}
      </section>
      <p className="text-center text-xs text-forestDeep/70">This is a shared snapshot, not a signed quote or live agreement. Confirm final scope and costs with the freelancer.</p>
    </main>
  );
}
