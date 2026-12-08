'use client';

import { Button } from '@/components/ui/Button';


import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed } from 'lucide-react';
import { checkContactForm, checkKeyword, checkMobileFriendly, checkNavigation, InventorySchema, type DeliveryCheckResult, type Inventory } from '@/lib/delivery/checks';

export function DeliveryCheck() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDoc, setSrcDoc] = useState('');
  const [fileName, setFileName] = useState('');
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [results, setResults] = useState<Record<string, DeliveryCheckResult>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const parsed = InventorySchema.safeParse(event.data);
      if (!parsed.success) return;
      const next = parsed.data;
      setInventory(next);
      const lowerTitle = `${next.title} ${next.elements.map((element) => element.text).join(' ')}`.toLowerCase();
      setResults({
        navigation: checkNavigation(next),
        contactForm: checkContactForm(next),
        mobile: checkMobileFriendly(next),
        blog: checkKeyword(next, ['blog', 'news']),
        payments: checkKeyword(next, ['checkout', 'cart', 'payment', 'pay now']),
        matchingText: lowerTitle.includes('website') ? { verdict: 'found', elementIds: [], evidence: 'Keyword evidence was found in visible text.' } : { verdict: 'not_found', elementIds: [], evidence: 'No matching website keyword evidence found.' },
      });
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  async function loadFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.html')) return setError('Choose a single .html file.');
    if (file.size > 2 * 1024 * 1024) return setError('The HTML file must be smaller than 2 MB.');

    const html = await file.text();
    setFileName(`${file.name} · ${Math.ceil(file.size / 1024)} KB`);

    const inspector = `<script>
      (() => {
        const ids=[];
        document.querySelectorAll('nav,header,footer,main,section,h1,h2,h3,a,button,form,input,textarea,select,img,video,iframe,canvas').forEach((el, i) => {
          const id='r'+(i+1); el.setAttribute('data-rhea-id', id); ids.push({el,id});
        });
        const within=(el)=>el.closest('nav')?'nav':el.closest('header')?'header':el.closest('footer')?'footer':el.closest('main')?'main':'other';
        function inventory(){
          const elements=ids.map(({el,id})=>({id,tag:el.tagName.toLowerCase(),text:(el.textContent||el.getAttribute('aria-label')||el.getAttribute('placeholder')||'').trim().slice(0,80),href:el.getAttribute('href')?.slice(0,300)||undefined,inputType:el.getAttribute('type')?.slice(0,30)||undefined,name:el.getAttribute('name')?.slice(0,60)||undefined,within:within(el)}));
          parent.postMessage({source:'rhea-inspector',type:'inventory',title:document.title?.slice(0,200)||'',hasViewportMeta:!!document.querySelector('meta[name="viewport"]'),elements},'*');
        }
        const highlight=(ids)=>ids.forEach((id)=>{const el=document.querySelector('[data-rhea-id="'+id+'"]');if(el){el.setAttribute('data-rhea-highlight','true');el.style.outline='3px solid #FF6F59';el.style.outlineOffset='2px';}});
        const clear=()=>document.querySelectorAll('[data-rhea-highlight]').forEach((el)=>{el.removeAttribute('data-rhea-highlight');el.style.outline='';el.style.outlineOffset='';});
        addEventListener('message',(event)=>{if(event.data?.type==='highlight')highlight(event.data.ids||[]);if(event.data?.type==='clear')clear();});
        setTimeout(inventory,800); setTimeout(inventory,3000);
      })();
    </script>`;

    const csp = '<meta http-equiv="Content-Security-Policy" content="default-src none; script-src unsafe-inline https:; style-src unsafe-inline https:; img-src data: https:; font-src data: https:; connect-src none; form-action none">';
    setSrcDoc(html.replace(/<head[^>]*>/i, (tag) => `${tag}${csp}`).replace(/<\/body>/i, `${inspector}</body>`));
  }

  function highlightIds(ids: string[]) {
    iframeRef.current?.contentWindow?.postMessage({ type: ids.length ? 'highlight' : 'clear', ids }, '*');
  }

  return (
    <section className="mt-6 paper-card rounded-2xl border border-forest/15 p-5" onMouseLeave={() => highlightIds([])}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-forestDeep">Delivery check</h2>
          <p className="text-xs text-forestDeep/70">Checks structure, not quality or function.</p>
        </div>
        <label className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-medium text-forestDeep">
          Choose .html
          <input type="file" accept=".html,text/html" className="sr-only" onChange={(event) => void loadFile(event.target.files?.[0])} />
        </label>
      </div>

      {error && <p role="alert" className="mb-3 rounded-lg border border-coral/40 bg-coral/10 p-3 text-xs text-forestDeep">{error}</p>}
      {fileName && <p className="mb-3 font-mono text-[11px] text-forestDeep/65">Loaded: {fileName}</p>}

      {srcDoc && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            {Object.entries(results).map(([name, result]) => (
              <Button key={name} type="button" onMouseEnter={() => highlightIds(result.elementIds)} onFocus={() => highlightIds(result.elementIds)} onMouseLeave={() => highlightIds([])} className="block w-full rounded-xl border border-forest/15 bg-cream p-3 text-left">
                <span className="flex items-center gap-2 text-xs font-semibold text-forestDeep">
                  {result.verdict === 'found' ? <CheckCircle2 className="h-4 w-4 text-forest" /> : result.verdict === 'partial' ? <CircleDashed className="h-4 w-4 text-[#8A6419]" /> : <AlertTriangle className="h-4 w-4 text-coral" />}
                  <span className="capitalize">{name.replace(/([A-Z])/g, ' $1')}: {result.verdict.replace('_', ' ')}</span>
                </span>
                <span className="mt-1 block text-[11px] text-forestDeep/70">{result.evidence}</span>
              </Button>
            ))}
            {!inventory && <p className="text-xs text-forestDeep/65">Waiting for the submitted page to settle…</p>}
          </div>
          <iframe
            ref={iframeRef}
            title="Submitted website preview"
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            onLoad={() => undefined}
            className="h-[420px] w-full rounded-xl border border-forest/20 bg-white"
          />
        </div>
      )}

    </section>
  );
}
