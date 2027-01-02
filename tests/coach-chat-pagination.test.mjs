import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scanCoachChatHistory as scan} from '../lib/app/coach-chat-scan.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const row=n=>({id:id(n),text:'synthetic-'+n})
const cursor=n=>({before:'2026-12-31T12:00:00.000000Z',beforeId:id(n)})
const page=(ns,next=null)=>({protocols:ns.map(row),hasMore:next!==null,nextCursor:next})
const journal=(ns,next=null)=>({entries:ns.map(row),nextCursor:next})
const fetcher=pages=>{let calls=0;return {read:async()=>{if(calls>=pages.length)throw Error('unexpected call');return pages[calls++]},calls:()=>calls}}
test('valid descending pages and genuine empty final retain complete evidence',async()=>{
 const f=fetcher([page([4,3],cursor(3)),page([2,1])]);assert.deepEqual(await scan(f.read,'protocols'),{rows:[4,3,2,1].map(row),partial:false});assert.equal(f.calls(),2)
 assert.deepEqual(await scan(async()=>page([]),'protocols'),{rows:[],partial:false})
 const j=fetcher([journal([4,3],id(3)),journal([2,1])]);assert.deepEqual(await scan(j.read,'entries',true),{rows:[4,3,2,1].map(row),partial:false})
})
test('repeated cursor stops immediately and is never certified complete',async()=>{
 const f=fetcher([page([4,3],cursor(3)),page([2],cursor(3)),page([1])]);const r=await scan(f.read,'protocols');assert.equal(r.partial,true);assert.equal(f.calls(),2);assert.deepEqual(r.rows.map(x=>x.id),[4,3,2].map(id))
})
test('duplicate identity across pages cannot render conflicting history or report complete',async()=>{
 const f=fetcher([page([4,3],cursor(3)),{...page([2,3]),protocols:[row(2),{...row(3),text:'conflict'}]}]);const r=await scan(f.read,'protocols');assert.equal(r.partial,true);assert.deepEqual(r.rows.map(x=>x.id),[4,2].map(id));assert.equal(f.calls(),2)
})
test('duplicates inside a journal page are excluded even with a terminal cursor',async()=>{
 const r=await scan(async()=>journal([1,1,2]),'entries',true);assert.equal(r.partial,true);assert.deepEqual(r.rows.map(x=>x.id),[id(2)])
})
test('malformed page state and empty advancing cursor cannot claim complete',async()=>{
 for(const value of [{protocols:[row(1)],hasMore:false,nextCursor:cursor(1)},{protocols:[],hasMore:true,nextCursor:cursor(1)},{protocols:[row(1)],hasMore:'false',nextCursor:null}])assert.equal((await scan(async()=>value,'protocols')).partial,true)
 const f=fetcher([journal([],id(1)),journal([1])]);assert.equal((await scan(f.read,'entries',true)).partial,true);assert.equal(f.calls(),1)
})
test('malformed row and exhausted bound remain partial; do not invent data',async()=>{
 const f=fetcher([{protocols:[{id:'bad'},row(2)],hasMore:false,nextCursor:null}]);const r=await scan(f.read,'protocols');assert.equal(r.partial,true);assert.deepEqual(r.rows,[row(2)])
 const g=fetcher([5,4,3,2,1].map(n=>page([n],cursor(n))));assert.deepEqual(await scan(g.read,'protocols'),{rows:[5,4,3,2,1].map(row),partial:true});assert.equal(g.calls(),5)
})

// Evaluate the actual server entry point with isolated dependencies. No account,
// database, network traffic or provider calls; projection spies receive only fixtures.
import {runInNewContext} from 'node:vm'
import {resolve} from 'node:path'
function routeHarness({savedPages=[page([])],journalPages=[journal([])],accountHeader=id(99)}={}){
 const route=readFileSync(resolve(process.env.CHAT_ROUTE_FIXTURE||'app/api/app/my-coach/chats/route.js'),'utf8')
 const code=route.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\n;GET'
 let dbReads=0
 const saved=fetcher(savedPages),journals=fetcher(journalPages)
 const actor={id:id(99)}
 const mockError=class extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 const ctx={URL,scan,
  getAppConfig:()=>({}),requestOrigin:()=>{},createRequestAuth:()=>({verified:async()=>actor,apply:v=>v}),
  AppError:mockError,safeError:e=>({code:e.code||'INTERNAL',status:e.status||500}),PRIVATE_HEADERS:{'Cache-Control':'private, no-store'},
  NextResponse:{json:(body,options)=>({body,status:options.status||200,headers:options.headers})},consumeRate:async()=>{},
  createDaybookJournalRepository:()=>({list:async()=>{dbReads++;return journals.read()}}),
  listMyCoachProtocols:async()=>{dbReads++;return saved.read()},listCoachInboxDrafts:async()=>({drafts:[],hasMore:false,nextCursor:null}),
  readMyPageCourses:async()=>({courses:[],courseHistoryIncomplete:false}),listClarityRuns:async()=>({runs:[],nextCursor:null}),
  readMyCoachChatReceipts:async()=>({}),readMyCoachAcquaintanceChats:async()=>({}),
  projectCoachChatJournal:entries=>({groups:[],partial:false,records:entries}),PUBLIC_COACH_PERSONA_IDS:['caesar'],
  projectCoachChats:rows=>Array.from(rows||[],r=>({coachId:'caesar',syntheticRecord:r.id})),
  projectCoachChatInbox:groups=>groups,summarizeClarityRuns:()=>[]}
 const get=runInNewContext(code,ctx)
 const request={url:'https://holistichouse.pro/api/app/my-coach/chats',headers:{get:()=>accountHeader}}
 return {call:()=>get(request),savedCalls:saved.calls,journalCalls:journals.calls,dbReads:()=>dbReads}
}
test('actual GET propagates conflicting saved identity as partial and omits it from projection',async()=>{
 const h=routeHarness({savedPages:[page([4,3],cursor(3)),page([3,2])]})
 const r=await h.call();assert.equal(r.status,200);assert.equal(r.body.coachesPartial,true)
 assert.deepEqual(Array.from(r.body.coaches,x=>x.syntheticRecord),[id(4),id(2)]);assert.equal(h.savedCalls(),2)
})
test('actual GET reports repeated journal cursor partial without reading another page',async()=>{
 const h=routeHarness({journalPages:[journal([4,3],id(3)),journal([2],id(3)),journal([1])]})
 const r=await h.call();assert.equal(r.status,200);assert.equal(r.body.coachesPartial,true);assert.equal(h.journalCalls(),2)
})
test('actual GET still reports complete when all owner-scoped mock pages end normally',async()=>{
 const h=routeHarness({savedPages:[page([4,3],cursor(3)),page([2,1])],journalPages:[journal([2],id(2)),journal([1])]})
 const r=await h.call();assert.equal(r.status,200);assert.equal(r.body.coachesPartial,false);assert.equal(r.body.coursesPartial,false)
 assert.deepEqual(Array.from(r.body.coaches,x=>x.syntheticRecord),[4,3,2,1].map(id))
})
test('actual GET rejects changed account before any history read',async()=>{
 const h=routeHarness({accountHeader:id(22)}),r=await h.call();assert.equal(r.status,409);assert.equal(r.body.error,'ACCOUNT_CHANGED');assert.equal(h.dbReads(),0)
})

test('owner protocol cursors require exact six-digit UTC and valid UUID v4',async()=>{
 const malformed=[
  {before:'2026-02-30T12:00:00.000000Z',beforeId:id(3)},
  {before:'2026-12-31T12:00:00.000Z',beforeId:id(3)},
  {before:'2026-12-31T12:00:00.000000+00:00',beforeId:id(3)},
  {before:cursor(3).before,beforeId:id(3).replace('-4000-','-7000-')},
 ]
 for(const next of malformed){
  const f=fetcher([page([3],next),page([2])]);const r=await scan(f.read,'protocols')
  assert.equal(r.partial,true);assert.equal(f.calls(),1)
 }
})
test('protocol cursors must strictly descend without losing microsecond precision',async()=>{
 const micro=(n,suffix)=>({before:'2026-12-31T12:00:00.'+suffix+'Z',beforeId:id(n)})
 const valid=fetcher([page([3],micro(3,'000002')),page([2],micro(2,'000001')),page([1])])
 assert.deepEqual(await scan(valid.read,'protocols'),{rows:[3,2,1].map(row),partial:false})
 for(const next of [micro(2,'000003'),micro(4,'000002')]){
  const n=next.beforeId===id(2)?2:4
  const f=fetcher([page([3],micro(3,'000002')),page([n],next),page([1])])
  assert.equal((await scan(f.read,'protocols')).partial,true);assert.equal(f.calls(),2)
 }
})
test('advancing cursor must identify the final returned row in both scan types',async()=>{
 const p=fetcher([page([4,3],cursor(2)),page([1])])
 assert.equal((await scan(p.read,'protocols')).partial,true);assert.equal(p.calls(),1)
 const j=fetcher([journal([4,3],id(2)),journal([1])])
 assert.equal((await scan(j.read,'entries',true)).partial,true);assert.equal(j.calls(),1)
})
test('journal accepts valid UUID variants but rejects malformed IDs; protocol requires v4',async()=>{
 const v7=id(7).replace('-4000-','-7000-'),invalid=id(8).replace('-8000-','-0000-')
 const p=await scan(async()=>({protocols:[{id:v7}],hasMore:false,nextCursor:null}),'protocols')
 assert.deepEqual(p,{rows:[],partial:true})
 const j=await scan(async()=>({entries:[{id:v7},{id:invalid}],nextCursor:null}),'entries',true)
 assert.deepEqual(j,{rows:[{id:v7}],partial:true})
})

test('actual GET does not request a second page with malformed protocol timestamp',async()=>{
 const h=routeHarness({savedPages:[page([3],{before:'2026-02-30T12:00:00.000000Z',beforeId:id(3)}),page([2])]})
 const r=await h.call()
 assert.equal(r.status,200);assert.equal(r.body.coachesPartial,true);assert.equal(h.savedCalls(),1)
 assert.deepEqual(Array.from(r.body.coaches,x=>x.syntheticRecord),[id(3)])
})
test('actual GET treats a non-descending same-time cursor as incomplete',async()=>{
 const h=routeHarness({savedPages:[page([4,3],cursor(3)),page([5],cursor(5)),page([1])]})
 const r=await h.call()
 assert.equal(r.status,200);assert.equal(r.body.coachesPartial,true);assert.equal(h.savedCalls(),2)
})
