import { afterEach, beforeEach, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/conversations/[id]/attachments/route';
import { GET } from '@/app/api/conversations/[id]/attachments/[messageId]/route';
import { GET as GETInbox } from '@/app/api/conversations/route';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { getAccessCookieName } from '@/lib/auth/cookies';
import { signAccessToken } from '@/lib/auth/tokens';
import { createBriefSnapshot, _resetSnapshotMemoryForTest } from '@/lib/snapshots/repo';
import { _resetChatMemoryForTest, assignConversationProjectId, createConversationRequest, listMessagesForParticipant, updateConversationAction } from '@/lib/chat/repo';
import { receivedBriefArchive } from '@/lib/received-brief';
import { preset } from '@/lib/design-proposal';
import { referenceTotal } from '@/lib/estimate-reference';
import { validateFileAttachment } from '@/lib/chat/file-attachment';

const repo = new MemoryAuthRepo();
const mongo=process.env.MONGODB_URI;
let convId:string, snapId:string;
const state={projectType:'website' as const,text:'Build a website with a contact form.',analysisItems:[],answers:[],editedBriefValues:{},design:null};
const estimate={rate:{amount:500,currency:'INR'},currency:'INR',overrides:{},designLevel:1,proposal:{...preset(1),title:'Cafe concept'}};
let projectId:string;
async function request(id:string, role:'client'|'freelancer', body?:unknown) {
  const token = await signAccessToken({sub:id,role});
  return new NextRequest('http://localhost:3000/api/conversations/'+convId+'/attachments',{method:body===undefined?'GET':'POST',headers:{cookie:getAccessCookieName()+'='+token,origin:'http://localhost:3000','content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
function context(id=convId) {return {params:Promise.resolve({id})};}
async function send(user:string,role:'client'|'freelancer',body:unknown) {return POST(await request(user,role,body),context());}
async function read(user:string,role:'client'|'freelancer',messageId:string) {return GET(await request(user,role),{params:Promise.resolve({id:convId,messageId})});}
beforeEach(async()=>{
  delete process.env.MONGODB_URI;
  repo.clear(); setAuthRepoForTests(repo); _resetChatMemoryForTest(); _resetSnapshotMemoryForTest();
  for(const [id,role] of [['client','client'],['free','freelancer'],['stranger','client']] as const) await repo.createUser({_id:id,name:id,email:id+'@example.com',passwordHash:'x',role});
  const snap=await createBriefSnapshot('client',{briefKey:'b1',title:'Brief',isPublic:false,state});
  if(!snap.ok) throw Error('snapshot');
  snapId=snap.snapshot.id;
  const c=await createConversationRequest({clientUserId:'client',clientName:'Client',freelancerUserId:'free',freelancerName:'Freelancer',snapshotId:snapId,note:'Review',isDemo:false});
  if(!c.ok) throw Error('conversation');
  convId=c.conversation.id;
  await updateConversationAction(convId,'free','accept');
  const project=await repo.saveBrief({userId:'free',title:'Client project',state:{kind:'freelancer-import-v1',encoded:receivedBriefArchive(state).encoded,sourceSnapshotId:snapId,estimate}});
  projectId=project._id;
  const linked=await assignConversationProjectId(convId,'free',projectId);
  if(!linked.ok) throw Error('project link');
});
afterEach(()=>{setAuthRepoForTests(null); if(mongo!==undefined) process.env.MONGODB_URI=mongo;});
it('delivers the saved estimate and design privately, keeps older versions and deduplicates repeated sends',async()=>{
  const first=await send('free','freelancer',{kind:'estimate',projectId});
  expect(first.status).toBe(201);
  const firstId=(await first.json()).message.id;
  const repeat=await send('free','freelancer',{kind:'estimate',projectId});
  expect((await repeat.json()).message.id).toBe(firstId);
  const view=await read('client','client',firstId);
  expect(view.status).toBe(200);
  const shared=await view.json();
  const oldTotal=referenceTotal(shared.data.reference).amount;
  expect(oldTotal[0]).toBeGreaterThan(0);
  expect((await read('stranger','client',firstId)).status).toBe(404);
  const design=await send('free','freelancer',{kind:'design',projectId});
  expect(design.status).toBe(201);
  const sharedDesign=await (await read('client','client',(await design.json()).message.id)).json();
  expect(sharedDesign.data.reference.proposal.title).toBe('Cafe concept');
  expect(sharedDesign.snapshotId).toBe(snapId);
  await repo.saveBrief({_id:projectId,userId:'free',title:'Client project',state:{kind:'freelancer-import-v1',encoded:receivedBriefArchive(state).encoded,sourceSnapshotId:snapId,estimate:{...estimate,rate:{amount:1000,currency:'INR'}}}});
  const second=await send('free','freelancer',{kind:'estimate',projectId});
  expect(second.status).toBe(201);
  const secondId=(await second.json()).message.id;
  expect(secondId).not.toBe(firstId);
  expect(referenceTotal((await (await read('client','client',firstId)).json()).data.reference).amount).toEqual(oldTotal);
  expect(referenceTotal((await (await read('client','client',secondId)).json()).data.reference).amount[0]).toBe(oldTotal[0]*2);
  const inbox=await listMessagesForParticipant(convId,'client');
  expect(inbox.ok && inbox.messages.filter(m=>m.attachment).length).toBe(3);
  expect(inbox.ok && inbox.messages.every(m=>!m.attachmentData)).toBe(true);
});
it('rejects another brief and nonfreelancer proposals',async()=>{
  expect((await send('client','client',{kind:'design',projectId})).status).toBe(403);
  expect((await send('stranger','client',{kind:'estimate',projectId})).status).toBe(404);
  const other=await repo.saveBrief({userId:'free',title:'Other',state:{kind:'freelancer-import-v1',encoded:receivedBriefArchive({...state,text:'Different website request.'}).encoded,sourceSnapshotId:snapId,estimate}});
  expect((await send('free','freelancer',{kind:'estimate',projectId:other._id})).status).toBe(403);
  const duplicate=await repo.saveBrief({userId:'free',title:'Duplicate project',state:{kind:'freelancer-import-v1',encoded:receivedBriefArchive(state).encoded,sourceSnapshotId:snapId,estimate}});
  expect((await send('free','freelancer',{kind:'estimate',projectId:duplicate._id})).status).toBe(403);
});
it('uploads and downloads a file only for participants, rejects wrong types and blocks further attachments when closed',async()=>{
  const bytes=Buffer.from('%PDF-1.4\n%%EOF');
  const payload={kind:'file',name:'reference.pdf',base64:bytes.toString('base64')};
  const sent=await send('client','client',payload);
  expect(sent.status).toBe(201);
  const id=(await sent.json()).message.id;
  const received=await read('free','freelancer',id);
  expect(received.headers.get('content-disposition')).toContain('attachment');
  expect(Buffer.from(await received.arrayBuffer())).toEqual(bytes);
  expect((await read('stranger','client',id)).status).toBe(404);
  expect((await send('free','freelancer',{...payload,name:'wrong.png'})).status).toBe(400);
  expect(()=>validateFileAttachment('bad.html',payload.base64)).toThrow();
  await updateConversationAction(convId,'client','block');
  expect((await send('free','freelancer',payload)).status).toBe(403);
});

it('returns authorized project titles and latest-message previews in the inbox',async()=>{
  const token=await signAccessToken({sub:'client',role:'client'});
  const response=await GETInbox(new NextRequest('http://localhost:3000/api/conversations',{headers:{cookie:getAccessCookieName()+'='+token}}));
  expect(response.status).toBe(200);
  const data=await response.json();
  expect(data.conversations).toHaveLength(1);
  expect(data.conversations[0].projectTitle).toBe('Brief');
  expect(data.conversations[0].lastMessage.body).toBe('Review');

  const strangerToken=await signAccessToken({sub:'stranger',role:'client'});
  const stranger=await GETInbox(new NextRequest('http://localhost:3000/api/conversations',{headers:{cookie:getAccessCookieName()+'='+strangerToken}}));
  expect((await stranger.json()).conversations).toHaveLength(0);
});

it('serves image previews inline only to conversation participants',async()=>{
  const bytes=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
  const sent=await send('client','client',{kind:'file',name:'reference.png',base64:bytes.toString('base64')});
  expect(sent.status).toBe(201);
  const messageId=(await sent.json()).message.id;
  const token=await signAccessToken({sub:'free',role:'freelancer'});
  const preview=await GET(new NextRequest(`http://localhost:3000/api/conversations/${convId}/attachments/${messageId}?preview=1`,{headers:{cookie:getAccessCookieName()+'='+token}}),{params:Promise.resolve({id:convId,messageId})});
  expect(preview.headers.get('content-type')).toBe('image/png');
  expect(preview.headers.get('content-disposition')).toContain('inline');
  expect(Buffer.from(await preview.arrayBuffer())).toEqual(bytes);

  const strangerToken=await signAccessToken({sub:'stranger',role:'client'});
  const denied=await GET(new NextRequest(`http://localhost:3000/api/conversations/${convId}/attachments/${messageId}?preview=1`,{headers:{cookie:getAccessCookieName()+'='+strangerToken}}),{params:Promise.resolve({id:convId,messageId})});
  expect(denied.status).toBe(404);
});
