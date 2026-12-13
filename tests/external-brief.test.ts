// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';
import JSZip from 'jszip';
import {extractExternalBriefText,createExternalBrief} from '@/lib/external-brief';
import {createBriefDocument} from '@/lib/brief-document';
import {inspectBrief} from '@/lib/freelancer';

const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function file(name:string, bytes: ArrayBuffer) {return {name,size:bytes.byteLength,arrayBuffer:async()=>bytes};}
describe('outside client requests',()=>{
  it('reads text and analyzes stated versus missing requirements', async()=>{
    const text='Build a website with a contact form.';
    const f=file('request.txt',new TextEncoder().encode(text).buffer as ArrayBuffer);
    expect(await extractExternalBriefText(f)).toBe(text);
    const {state}=createExternalBrief(text,'website');
    expect(state.answers).toEqual([]);
    expect(inspectBrief(state).blocking.length).toBeGreaterThan(0);
  });
  it('extracts paragraph text from a normal Word archive',async()=>{
    const zip=new JSZip();
    zip.file('word/document.xml','<w:document xmlns:w="'+ns+'"><w:body><w:p><w:r><w:t>Build a </w:t></w:r><w:r><w:t>website.</w:t></w:r></w:p><w:p><w:r><w:t>Include a contact form.</w:t></w:r></w:p></w:body></w:document>');
    for (const compression of ['STORE','DEFLATE'] as const) {
      expect(await extractExternalBriefText(file('request.docx',await zip.generateAsync({type:'arraybuffer',compression})))).toBe('Build a website.\nInclude a contact form.');
    }
  });
  it('refuses to treat an original Rhea file as a new unconfirmed request',async()=>{
    const {state}=createExternalBrief('Build a website.','website');
    const blob=await createBriefDocument(state,'# Project');
    // jsdom Blob does not expose arrayBuffer in all versions, use FileReader.
    const bytes=await new Promise<ArrayBuffer>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result as ArrayBuffer);r.onerror=reject;r.readAsArrayBuffer(blob);});
    await expect(extractExternalBriefText(file('rhea.docx',bytes))).rejects.toThrow(/Rhea export/);
  });
  it('rejects unsupported or empty requests and does not truncate longer text',async()=>{
    expect(()=>createExternalBrief(' ','website')).toThrow();
    expect(()=>createExternalBrief('x'.repeat(8001),'website')).toThrow(/8,000/);
    await expect(extractExternalBriefText(file('request.pdf',new Uint8Array([0,1]).buffer))).rejects.toThrow(/PDFs/);
  });
});

it('preserves a cafe budget range, distinguishes menu content and detects tentative payments', () => {
  const text = 'Website request – Willow & Bean Café\nA homepage with our café name, photographs and opening hours.\nA menu page organised by drinks.\nA contact page with our phone number, address and a map.\nOur budget is around INR 25,000 to INR 40,000. We hope to launch within four weeks. We already have a logo and photographs, but the menu text may need to be updated. I might want online payments later, but have not decided.';
  const items = inspectBrief(createExternalBrief(text,'website').state).requirements;
  const item = (id: string) => items.find(i=>i.topicId===id);
  expect(item('budget')).toMatchObject({label:'confirmed',value:'INR 25,000 to INR 40,000'});
  expect(item('payments_shop')?.label).toBe('unclear');
  expect(item('menu')?.label).not.toBe('confirmed');
  expect(item('media_provider')).toMatchObject({label:'unclear',quote:{text:'We already have a logo and photographs'}});
  expect(item('pages')?.quote?.text).toContain('homepage');
  expect(item('deadline')?.value).toBe('within four weeks');
  for(const i of items) if(i.quote) expect(text.slice(i.quote.start,i.quote.end)).toBe(i.quote.text);
});

it("prices explicit café work while keeping page count and tentative payments open", async () => {
  const { estimateDefaults, estimateRows, monetaryTotal } = await import("@/lib/freelancer-estimate");
  const text = 'Website request – Willow & Bean Café\nHi, I run a small café in Bengaluru and need a mobile-friendly website so customers can find us, browse our menu and book a table. I want it to feel warm, calm and modern, with cream and dark green colours.\nWhat I need\nA homepage with our café name, photographs and opening hours.\nA menu page organised by drinks, breakfast and desserts.\nA contact page with our phone number, address and a map.\nA reservation form for customers to request a table.\nA responsive layout that works on phones, tablets and desktops.\nOur budget is around INR 25,000 to INR 40,000. We hope to launch within four weeks. We already have a logo and photographs, but the menu text may need to be updated. I might want online payments later, but have not decided.';
  const {state} = createExternalBrief(text,"website");
  const view = inspectBrief(state);
  const item = (id:string) => view.requirements.find(i=>i.topicId===id);
  expect(item("pages")?.label).toBe("unclear");
  expect(item("payments_shop")?.label).toBe("unclear");
  expect(item("contact_form")?.label).toBe("confirmed");
  expect(item("integrations")?.label).toBe("confirmed");
  expect(item("mobile_responsive")?.label).toBe("confirmed");
  const config = estimateDefaults({amount:1000,currency:"INR"});
  const rows = estimateRows(view,state,config);
  expect(rows.find(r=>r.key==="pages:stated")).toMatchObject({confirmed:true,hours:null});
  expect(monetaryTotal(rows,config.rate).priced).toBeGreaterThanOrEqual(3);
  for(const topic of ["budget","deadline"]) expect(rows.find(r=>r.topicId===topic && r.confirmed)?.category).toBe("constraint");
});
