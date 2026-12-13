import { describe, expect, it } from 'vitest';
import { createBriefDocument, createBriefArchive, parseBriefFile } from '@/lib/brief-document';
import { decodeShareState, type ShareStateV4 } from '@/lib/share';
import { seedFromAnswers } from '@/lib/studio/seed';
import JSZip from 'jszip';
import { receivedBriefArchive } from '@/lib/received-brief';
import { BriefSnapshotStateSchema } from '@/lib/snapshots/schema';
import { createDefaultBlock } from '@/lib/studio/blocks';

const state: ShareStateV4 = {
  v: 4, projectType: 'website', text: 'Create a restaurant website & contact form.',
  answers: [{itemId:'pages', topicId:'pages', choice:'A', value:'One page', status:'confirmed', at:'2026-12-13'}],
  aiAnswers: [], briefEdits: {pages:'One page'}, changeRequests: [], decisionLog: [],
  design: seedFromAnswers(null, [], {now:'2026-12-13T00:00:00.000Z'}),
};
async function asFile(blob: Blob, name: string) {
  return { name, size: blob.size, arrayBuffer: () => blob.arrayBuffer() };
}
describe('portable project brief', () => {
  it('exports a readable Word document and restores the same interactive snapshot', async () => {
    const doc = await createBriefDocument(state, '# Project\nRestaurant & contact form');
    const zip = await JSZip.loadAsync(await doc.arrayBuffer());
    const document = await zip.file('word/document.xml')?.async('string');
    expect(document).toContain('Restaurant &amp; contact form');
    expect(document).toContain('Visual direction (designed by the client)');
    const imported = await parseBriefFile(await asFile(doc, 'rhea-brief.docx'));
    expect(imported.state).toEqual(state);
    expect(imported.encoded).toEqual(createBriefArchive(state).encoded);
  });
  it('embeds preview image relationships and restores the same snapshot', async () => {
    const doc = await createBriefDocument(state, '# Project', [{title:'Home',base64:'/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/ALMAD//Z',width:1,height:1}]);
    const zip=await JSZip.loadAsync(await doc.arrayBuffer());
    expect(await zip.file('word/document.xml')?.async('string')).toContain('r:embed="rIdImage0"');
    expect(await zip.file('word/_rels/document.xml.rels')?.async('string')).toContain('media/preview-0.jpeg');
    expect(zip.file('word/media/preview-0.jpeg')).toBeTruthy();
    expect((await parseBriefFile(await asFile(doc,'brief.docx'))).state).toEqual(state);
  });
  it('round trips JSON and supports large snapshots without increasing URL limits', async () => {
    const large={...state, briefEdits: {pages: Array.from({length:8000}, (_,i)=>((i*176369+7)**2).toString(36)).join(' ')}};
    const archive=createBriefArchive(large);
    expect(archive.encoded.length).toBeGreaterThan(6000);
    expect(()=>decodeShareState(archive.encoded)).toThrow();
    const json=new Blob([JSON.stringify(large)]);
    expect((await parseBriefFile(await asFile(json,'brief.json'))).state).toEqual(large);
  });
  it('rejects malformed, unrelated and oversized files', async () => {
    await expect(parseBriefFile(await asFile(new Blob(['not json']),'brief.json'))).rejects.toThrow(/valid Rhea brief/);
    await expect(parseBriefFile(await asFile(new Blob(['hi']),'brief.pdf'))).rejects.toThrow(/Rhea-exported/);
    await expect(parseBriefFile(await asFile(new Blob(['hello']),'brief.docx'))).rejects.toThrow(/valid Rhea brief/);
    await expect(parseBriefFile(await asFile(new Blob(['x'.repeat(500001)]),'brief.json'))).rejects.toThrow(/500 KB/);
    const zip=new JSZip(); zip.file('word/document.xml','not a Rhea archive');
    const bytes=await zip.generateAsync({type:'uint8array'});
    await expect(parseBriefFile(await asFile(new Blob([new Uint8Array(bytes)]),'ordinary.docx'))).rejects.toThrow(/valid Rhea brief/);
  });
});

it('formats Markdown and flags prototype conflicts without modifying the archived design', async () => {
  const design = structuredClone(state.design!);
  design.pages[0].blocks.splice(1,0,createDefaultBlock('blogList'));
  const snapshot = {...state,design,text:'No blog, no online payments and no user accounts.'};
  const doc = await createBriefDocument(snapshot, '# Project\n_Confirmed scope_\n- [ ] Deliver website');
  const zip = await JSZip.loadAsync(await doc.arrayBuffer());
  const xml = await zip.file('word/document.xml')?.async('string');
  expect(xml).not.toContain('_Confirmed scope_');
  expect(xml).not.toContain('- [ ]');
  expect(xml).toContain('☐ Deliver website');
  expect(xml).toContain('Prototype differences');
  expect((await parseBriefFile(await asFile(doc,'brief.docx'))).state).toEqual(snapshot);
});


it('converts a received snapshot to an importable archive with decisions, changes and prototype', () => {
  const change = {id:'c1',title:'Extra page',description:'Add a gallery',impact:'2 hours',status:'proposed',at:'2026-12-13'};
  const log = {topicId:'pages',from:'empty',to:'confirmed',source:'client',at:'2026-12-13'};
  const snapshot = BriefSnapshotStateSchema.parse({
    projectType: state.projectType, text: state.text,
    analysisItems: [], answers: state.answers, editedBriefValues: state.briefEdits,
    design: state.design, changeRequests:[change], decisionLog:[log],
  });
  const archive = receivedBriefArchive(snapshot);
  expect(archive.state).toEqual({...state,changeRequests:[change],decisionLog:[log]});
  expect(archive.encoded).toEqual(createBriefArchive(archive.state).encoded);
  expect(() => receivedBriefArchive({...snapshot,answers:[{topicId:'broken'}]})).toThrow();
});
