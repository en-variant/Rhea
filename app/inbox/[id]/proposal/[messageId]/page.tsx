'use client';
import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthProvider';
import { EstimateReferenceView } from '@/components/freelancer/EstimateReferenceView';
import { SharedDesignCanvas } from '@/components/freelancer/ProposalEditor';
import { DESIGN_LEVELS } from '@/lib/freelancer-estimate';
import type { AttachmentData, AttachmentMeta } from '@/lib/chat/attachments';

type Shared = {attachment:AttachmentMeta; data:AttachmentData; createdAt:string; snapshotId:string};

export default function ProposalPage({params}:{params:Promise<{id:string;messageId:string}>}) {
  const {id,messageId}=use(params);
  const {authFetch,loading}=useAuth();
  const [result,setResult]=useState<Shared|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    if (loading) return;
    let active=true;
    void (async()=>{
      try {
        const res=await authFetch(`/api/conversations/${id}/attachments/${messageId}`,{cache:'no-store'});
        const data=await res.json();
        if (!res.ok || !data.ok || !['estimate','design'].includes(data.data?.kind)) throw new Error(data.message || 'Proposal unavailable.');
        if(active) setResult(data);
      } catch(e){if(active) setError(e instanceof Error?e.message:'Could not load proposal.');}
    })();
    return ()=>{active=false;};
  },[id,messageId,authFetch,loading]);
  if(error) return <main className="mx-auto max-w-3xl p-6"><p role="alert">{error}</p><Link href={`/inbox/${id}`}>Back to conversation</Link></main>;
  if(!result) return <p role="status" className="p-6 text-center">Opening shared proposal…</p>;
  function download() {
    const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    const a=document.createElement('a'); a.href=url; a.download='rhea-'+result!.data.kind+'-reference.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function printReference() {
    const closed = Array.from(document.querySelectorAll<HTMLDetailsElement>('main details:not([open])'));
    closed.forEach(el=>el.open=true);
    const restore=()=>closed.forEach(el=>el.open=false);
    window.addEventListener('afterprint',restore,{once:true});
    window.print();
  }
  return <>
    <div className="mx-auto max-w-5xl px-4 pt-5 flex flex-wrap items-center gap-3 print:hidden">
      <Link href={`/inbox/${id}`} className="underline text-sm">← Conversation</Link>
      <span className="text-sm">Shared {new Date(result.createdAt).toLocaleString()} · Immutable draft</span>
      <button onClick={printReference} className="rounded-lg border border-forest/25 px-3 py-2 text-sm">Print / Save PDF</button>
      <button onClick={download} className="rounded-lg border border-forest/25 px-3 py-2 text-sm">Download data (.json)</button>
    </div>
    {result.data.kind === 'estimate' ? <EstimateReferenceView reference={result.data.reference}/> : result.data.kind === 'design' ? <main className="mx-auto max-w-5xl space-y-5 p-4 pb-12">
      <section className="rounded-2xl bg-forest p-6 text-cream"><p className="text-xs">Read-only draft · {DESIGN_LEVELS[result.data.reference.level]}</p><h1 className="font-display text-3xl">Website design proposal</h1><div className="mt-5 grid gap-3 sm:grid-cols-3"><div><p className="text-xs">Design effort</p><strong>{result.data.reference.cost}</strong></div><div><p className="text-xs">Additional enhancements</p><strong>{result.data.reference.extraCost}</strong></div><div><p className="text-xs">Project scenario</p><strong>{result.data.reference.scenarioCost}</strong></div></div><p className="mt-3 text-xs">Estimate, not a quote. {result.data.reference.excludedCount} other unpriced decisions excluded. Review overlapping work before agreeing a quote.</p></section>
      <SharedDesignCanvas value={result.data.reference.proposal} context={result.data.reference.context}/>
      {!!result.data.reference.enhancements.length && <section className="rounded-xl border border-forest/15 p-4"><h2 className="font-semibold">Additional enhancements</h2>{result.data.reference.enhancements.map((e,i)=><p key={i} className="mt-2 text-sm">{e.label}: {e.hours.join('–')} h</p>)}</section>}
    </main> : null}
  </>;
}
