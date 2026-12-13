"use client";

import { useState } from "react";
import { makeEstimateReferenceLink, type EstimateReference } from "@/lib/estimate-reference";

export function ShareEstimate({ reference, disabled }: { reference: EstimateReference | null; disabled: boolean }) {
  const [shared, setShared] = useState<{ fingerprint: string; url: string } | null>(null);
  const [feedback, setFeedback] = useState("");
  const fingerprint = reference ? JSON.stringify(reference) : "";
  const link = shared?.fingerprint === fingerprint && !disabled ? shared.url : null;
  async function share() {
    if (!reference || disabled) return;
    setFeedback("");
    setShared(null);
    try {
      const url = makeEstimateReferenceLink(window.location.origin, reference);
      setShared({ fingerprint, url });
      try {
        await navigator.clipboard.writeText(url);
        setFeedback("Estimate link copied. Send it to your client.");
      } catch {
        setFeedback("Estimate link ready. Select and copy it below.");
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not create estimate link.");
    }
  }

  return (
    <section aria-label="Share project estimate" className="rounded-xl border border-forest/20 bg-white/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">Share with client</h3>
          <p className="mt-1 text-xs text-forestDeep/75">A read-only snapshot of your rate, cost breakdown, alternative options and open questions.</p>
        </div>
        <button type="button" disabled={disabled || !reference} onClick={() => void share()} className="rounded-xl border border-forest px-4 py-2.5 text-sm font-semibold text-forest hover:bg-forest/5 disabled:opacity-50">Copy estimate link</button>
      </div>
      <p className="mt-2 text-xs text-forestDeep/70">Anyone with the link can view the shared figures and decision text. It is not an accepted quote and does not change the brief. Changes made later require a new link.</p>
      {!reference && <p className="mt-2 text-xs text-coralInk">Price at least one confirmed decision (fixed price or hours with a valid rate) first.</p>}
      {shared && !link && <p className="mt-2 text-xs text-coralInk">The estimate has changed. Generate a new link to share the latest version.</p>}
      {feedback && (!shared || link) && <p role="status" className="mt-2 text-xs">{feedback}</p>}
      {link && <div className="mt-3 flex flex-wrap items-center gap-2">
        <input aria-label="Client estimate link" readOnly value={link} onFocus={e => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-forest/25 bg-white px-3 py-2 text-xs" />
        <a href={link} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-semibold underline">Open client view ↗</a>
      </div>}
    </section>
  );
}
