import { createBriefArchive } from './brief-document';
import type { ProjectType } from './schemas';

const MAX_FILE = 5 * 1024 * 1024;
const MAX_XML = 512 * 1024;
export function createExternalBrief(text: string, projectType: ProjectType) {
  const request = text.trim();
  if (!request) throw new Error('No readable request text. Paste the client’s requirements instead.');
  if (request.length > 8000) throw new Error('The request exceeds 8,000 characters. Select the relevant requirements and paste them instead.');
  return createBriefArchive({v: 4, projectType, text: request, answers: [], aiAnswers: [], briefEdits: {}, changeRequests: [], decisionLog: []});
}

// Read only the named Word XML member, never unpack arbitrary attachments.
async function readWordXml(bytes: ArrayBuffer) {
  const v = new DataView(bytes);
  let eocd = -1;
  for (let i = v.byteLength - 22; i >= Math.max(0, v.byteLength - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50 && i + 22 + v.getUint16(i + 20, true) === v.byteLength) { eocd = i; break; }
  }
  if (eocd < 0 || v.getUint16(eocd + 4, true) || v.getUint16(eocd + 6, true)) throw new Error('Invalid Word document.');
  const count = v.getUint16(eocd + 10, true);
  const end = v.getUint32(eocd + 12, true) + v.getUint32(eocd + 16, true);
  let pos = v.getUint32(eocd + 16, true);
  if (count > 2048 || end > eocd || pos > end) throw new Error('Invalid Word document.');
  let entry: {offset:number; compressed:number; size:number; method:number; flags:number} | undefined;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || v.getUint32(pos,true) !== 0x02014b50) throw new Error('Invalid Word document.');
    const n = v.getUint16(pos+28,true), extra=v.getUint16(pos+30,true), comment=v.getUint16(pos+32,true);
    if (pos+46+n+extra+comment>end) throw new Error('Invalid Word document.');
    const name=new TextDecoder().decode(new Uint8Array(bytes,pos+46,n));
    if (name === 'customXml/item1.xml') {
      // A standard Word document may have custom XML, so only flag a Rhea
      // snapshot if its marker is present in its stored payload.
      const loc=v.getUint32(pos+42,true), len=v.getUint32(pos+20,true);
      if (loc+30<=v.byteLength && v.getUint32(loc,true)===0x04034b50 && v.getUint16(pos+10,true)===0) {
        const start=loc+30+v.getUint16(loc+26,true)+v.getUint16(loc+28,true);
        if (start+len<=v.byteLength && new TextDecoder().decode(new Uint8Array(bytes,start,Math.min(len,100))).includes('urn:rhea:brief:v1')) throw new Error('This is a Rhea export. Use Import a client brief instead to restore its decisions and prototype.');
      }
    }
    if (name === 'word/document.xml') {
      if (entry) throw new Error('Duplicate Word document content.');
      entry={offset:v.getUint32(pos+42,true),compressed:v.getUint32(pos+20,true),size:v.getUint32(pos+24,true),method:v.getUint16(pos+10,true),flags:v.getUint16(pos+8,true)};
    }
    pos+=46+n+extra+comment;
  }
  if (!entry || entry.size>MAX_XML || entry.compressed>MAX_FILE || entry.flags&1 || ![0,8].includes(entry.method)) throw new Error('Unreadable or oversized Word content. Paste the requirements instead.');
  const o=entry.offset;
  if (o+30>v.byteLength || v.getUint32(o,true)!==0x04034b50) throw new Error('Invalid Word document.');
  const start=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true);
  if (start+entry.compressed>v.byteLength) throw new Error('Invalid Word document.');
  const data=new Uint8Array(bytes,start,entry.compressed);
  if (entry.method===0) {
    if(data.length!==entry.size) throw new Error('Invalid Word document.');
    return new TextDecoder('utf-8',{fatal:true}).decode(data);
  }
  const stream = new Response(data).body!.pipeThrough(new DecompressionStream('deflate-raw'));
  const reader=stream.getReader();
  const chunks: Uint8Array[]=[];
  let total=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done) break;
      total+=value.byteLength;
      if(total>MAX_XML || total>entry.size) throw new Error('Word content is too large. Paste the requirements instead.');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(()=>{}); }
  if(total!==entry.size) throw new Error('Invalid Word document.');
  const buf=new Uint8Array(total);
  let cursor=0;
  for(const c of chunks){buf.set(c,cursor);cursor+=c.length;}
  return new TextDecoder('utf-8',{fatal:true}).decode(buf);
}

export async function extractExternalBriefText(file: Pick<File,'name'|'size'|'arrayBuffer'>) {
  if(!file.size || file.size>MAX_FILE) throw new Error('Choose a document under 5 MB.');
  const ext=file.name.split('.').pop()?.toLowerCase();
  if(!['txt','md','docx'].includes(ext??'')) throw new Error('Use a Word (.docx), text (.txt), or Markdown (.md) file. For PDFs, copy and paste the request text.');
  const bytes=await file.arrayBuffer();
  if(bytes.byteLength!==file.size || bytes.byteLength>MAX_FILE) throw new Error('Invalid file.');
  let text: string;
  if(ext==='docx'){
    const xml=await readWordXml(bytes);
    if(/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Unsupported Word XML.');
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    if(doc.getElementsByTagName('parsererror').length || doc.documentElement.namespaceURI!==ns || doc.documentElement.localName!=='document') throw new Error('Invalid Word document.');
    text=Array.from(doc.getElementsByTagNameNS(ns,'p')).map(p=>Array.from(p.getElementsByTagNameNS(ns,'*')).map(node=>node.localName==='t' ? node.textContent??'' : node.localName==='tab' ? '\t' : ['br','cr'].includes(node.localName) ? '\n' : '').join('')).join('\n');
  } else text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(!text.trim()) throw new Error('No readable text found. Scanned or image-only documents need copied text.');
  return text.trim();
}
