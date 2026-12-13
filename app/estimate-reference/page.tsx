"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readEstimateReference, type EstimateReference } from "@/lib/estimate-reference";
import { EstimateReferenceView } from "@/components/freelancer/EstimateReferenceView";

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
  return <EstimateReferenceView reference={reference}/>;
}
