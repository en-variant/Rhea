import { decodeBriefArchive, encodeShareState, MAX_BRIEF_ARCHIVE_LENGTH, parseBriefSnapshot, type EncodableShareState } from './share';

import { designScopeWarnings } from './studio/scope-warnings';
import { generateDesignSummaryMd } from './studio/export';

export const MAX_BRIEF_FILE_BYTES = 500_000;
const MAX_WORD_FILE_BYTES = 8_000_000;
export type BriefPreviewImage = {title:string;base64:string;width:number;height:number};
const SNAPSHOT_PART = 'customXml/item1.xml';
const MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function xml(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]!));
}

export function createBriefArchive(state: EncodableShareState) {
  const encoded = encodeShareState(state);
  if (encoded.length > MAX_BRIEF_ARCHIVE_LENGTH) throw new Error('The brief is too large to export.');
  return { encoded, state: decodeBriefArchive(encoded) };
}

export async function createBriefDocument(state: EncodableShareState, markdown: string, previews: BriefPreviewImage[] = []): Promise<Blob> {
  const { encoded, state: snapshot } = createBriefArchive(state);
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  const imageRels = previews.map((preview,index) => {
    if(!/^[A-Za-z0-9+/]+={0,2}$/.test(preview.base64) || preview.width < 1 || preview.height < 1 || !Number.isFinite(preview.width) || !Number.isFinite(preview.height)) throw new Error('Invalid preview image.');
    zip.file('word/media/preview-'+index+'.jpeg',preview.base64,{base64:true});
    return '<Relationship Id="rIdImage'+index+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/preview-'+index+'.jpeg"/>';
  }).join('');
  zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/customXml" Target="../customXml/item1.xml"/>' + imageRels + '</Relationships>');
  const lines = ['Rhea project brief', 'Client-provided scope and design reference. Confirm outstanding requirements and agree the final quote before work begins.', 'Import the original, unmodified document in Rhea to restore its interactive decisions and design.', '', '## Original client request', ...snapshot.text.split(/\r?\n/), '', ...markdown.replace(/^## Agreed Scope$/m, '## Scope and recorded decisions').split(/\r?\n/)];
  if (snapshot.v === 4 && snapshot.design) {
    const warnings = designScopeWarnings(snapshot.design, snapshot.text, snapshot.answers, snapshot.briefEdits);
    if (warnings.length) lines.push('', '## Prototype differences — not agreed scope', ...warnings.map(w => '- ' + w));
    lines.push('', ...generateDesignSummaryMd(snapshot.design, snapshot.answers).split(/\r?\n/));
    lines.push('', previews.length ? 'Visual previews appear after the project specification. Stock reference photos are not embedded in the portable snapshot.' : 'This copy contains a written design specification but no rendered page images. Use the original Rhea file to view the interactive design.');
  }
  if (snapshot.changeRequests.length) {
    lines.push('', '## Changes since agreement');
    for (const change of snapshot.changeRequests) {
      lines.push(`### ${change.title} (${change.status})`, change.description, `Impact: ${change.impact}`, `Recorded: ${change.at}`);
      if (change.clientAgreed) lines.push(`Client acknowledgement: ${change.clientAgreed.name} · ${change.clientAgreed.at}`);
      if (change.freelancerAgreed) lines.push(`Freelancer acknowledgement: ${change.freelancerAgreed.name} · ${change.freelancerAgreed.at}`);
    }
  }
  const originalStart = 5;
  const originalEnd = originalStart + snapshot.text.split(/\r?\n/).length;
  const paragraphs = lines.map((line, index) => {
    const original = index >= originalStart && index < originalEnd;
    if (!line.trim()) return '';
    const heading = !original && (index === 0 || /^#{1,3} /.test(line));
    const level = index === 0 ? 1 : /^### /.test(line) ? 3 : 2;
    let text = original ? line : line.replace(/^#{1,3} /, '').replace(/^- \[ \] /, '☐ ').replace(/^- /, '• ');
    const italic = !original && /^_.+_$/.test(text);
    if (!original) text = text.replace(/^_(.+)_$/, '$1').replace(/\*\((.*?)\)\*/g, '($1)').replace(/\*\*(.*?)\*\*/g, '$1');
    const fontSize = heading ? (level === 1 ? 38 : level === 2 ? 28 : 23) : 21;
    const pPr = '<w:pPr>' + (heading ? '<w:keepNext/>' : '') + '<w:spacing w:before="' + (heading ? 180 : 0) + '" w:after="' + (heading ? 70 : 85) + '" w:line="276" w:lineRule="auto"/></w:pPr>';
    const rPr = '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="' + fontSize + '"/><w:color w:val="' + (heading ? '214D3D' : '25382F') + '"/>' + (heading ? '<w:b/>' : '') + (italic ? '<w:i/>' : '') + '</w:rPr>';
    return '<w:p>' + pPr + '<w:r>' + rPr + '<w:t xml:space="preserve">' + xml(text) + '</w:t></w:r></w:p>';
  }).join('');
  const pictures = previews.map((image,index)=>{
    const scale=Math.min(6.3*914400/image.width,7.4*914400/image.height);
    const cx=Math.round(image.width*scale),cy=Math.round(image.height*scale),id=index+1;
    return '<w:p><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="80"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>'+xml(image.title)+' — prototype reference</w:t></w:r></w:p><w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="Preview '+id+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="Preview '+id+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImage'+index+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }).join('');
  zip.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' + paragraphs + pictures + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>');
  zip.file(SNAPSHOT_PART, '<rheaBrief xmlns="urn:rhea:brief:v1">' + xml(encoded) + '</rheaBrief>');
  // Store entries without compression so the importer can read only the bounded
  // data part, never inflate arbitrary uploaded ZIP contents.
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' });
  if (bytes.byteLength > MAX_WORD_FILE_BYTES) throw new Error('The brief document is too large. Use the JSON export instead.');
  return new Blob([new Uint8Array(bytes)], { type: MIME });
}

function readStoredSnapshot(bytes: ArrayBuffer) {
  const data = new DataView(bytes);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let offset = 0;
  let result: string | undefined;
  while (offset + 4 <= data.byteLength && data.getUint32(offset, true) === 0x04034b50) {
    if (offset + 30 > data.byteLength) throw new Error();
    const flags = data.getUint16(offset + 6, true);
    const method = data.getUint16(offset + 8, true);
    const compressed = data.getUint32(offset + 18, true);
    const uncompressed = data.getUint32(offset + 22, true);
    const nameLength = data.getUint16(offset + 26, true);
    const extraLength = data.getUint16(offset + 28, true);
    const start = offset + 30 + nameLength + extraLength;
    const end = start + compressed;
    if ((flags & 9) || end > data.byteLength) throw new Error();
    const name = decoder.decode(new Uint8Array(bytes, offset + 30, nameLength));
    if (name === SNAPSHOT_PART) {
      if (result !== undefined || method !== 0 || compressed !== uncompressed || compressed > MAX_BRIEF_ARCHIVE_LENGTH + 100) throw new Error();
      const content = decoder.decode(new Uint8Array(bytes, start, compressed));
      const encoded = /^<rheaBrief xmlns="urn:rhea:brief:v1">([A-Za-z0-9+\-$]+)<\/rheaBrief>$/.exec(content)?.[1];
      if (!encoded) throw new Error();
      result = encoded;
    }
    offset = end;
  }
  if (!result) throw new Error();
  return result;
}

export async function parseBriefFile(file: Pick<File, 'name' | 'size' | 'arrayBuffer'>) {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext !== 'json' && ext !== 'docx') throw new Error('Choose a Rhea-exported .json or original .docx brief.');
  const limit = ext === 'docx' ? MAX_WORD_FILE_BYTES : MAX_BRIEF_FILE_BYTES;
  if (!file.size || file.size > limit) throw new Error(ext === 'docx' ? 'Choose a Rhea Word brief under 8 MB.' : 'Choose a Rhea JSON brief under 500 KB.');
  try {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength !== file.size || bytes.byteLength > limit) throw new Error();
    const state = ext === 'json'
      ? parseBriefSnapshot(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
      : decodeBriefArchive(readStoredSnapshot(bytes));
    if (!state.text.trim()) throw new Error();
    return createBriefArchive(state);
  } catch {
    throw new Error('This is not a valid Rhea brief. Ask your client for the original Rhea .docx or .json export.');
  }
}
