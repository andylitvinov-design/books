import test from 'node:test'
import assert from 'node:assert/strict'
import {coachFormatDraftTemplates} from '../lib/coaching/coach-format-draft-templates.mjs'
import {coachFormatSessionMemory,projectCoachFormatCourseMemory} from '../lib/coaching/coach-format-course-memory.mjs'
const all=coachFormatDraftTemplates(),run='11111111-1111-4111-8111-111111111111',id=n=>'22222222-2222-4222-8222-'+String(n).padStart(12,'0')
const fixture=(t,n,locale='ru')=>({protocolId:id(n),courseRunId:run,programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,locale,coachId:'mira',revision:8,status:'reviewed',next:null,fields:t.fields.map(f=>({id:f.id,kind:f.kind,label:f.label[locale],status:'saved',value:f.kind==='rating'?f.id.includes('after')?0:7:['consent','review'].includes(f.kind)?'accepted':'Synthetic '+f.id}))})
const record=(v,patch={})=>({protocolId:v.protocolId,sessionId:v.sessionId,createdAt:'2026-12-05T12:00:00.000Z',view:v,correction:false,...patch})
test('all authored course variants retain their ordered chapters, exact preceding lesson, and private paired measures',()=>{
 for(const template of all)for(const locale of ['ru','en','es']){
  const templates=all.filter(t=>t.programId===template.programId&&t.variant===template.variant),index=templates.indexOf(template)
  const anchor=fixture(template,index+1,locale),records=templates.map((t,i)=>record(fixture(t,i+1,locale)))
  const book=projectCoachFormatCourseMemory({anchor,templates,records})
  assert.ok(book);assert.equal(book.current,index+1);assert.equal(book.chapters.length,templates.length);assert.equal(book.reviewed,templates.length)
  assert.equal(book.previous?.sessionId??null,templates[index-1]?.sessionId??null)
  assert.equal(book.courseCompletionVerified,false);assert.equal(book.providerShareable,false)
  assert.ok(book.chapters.every(c=>c.measurements.length===(template.programId==='bright-mind-coaching'?6:1)&&c.measurements.every(m=>m.after===0&&m.before===7&&m.delta===-7)))
  assert.ok(book.chapters.every(c=>c.highlights.every(f=>!['topic_consent','method_consent','practice_consent','client_review'].includes(f.id))))
 }
})
test('no stale recap after a newer unfinished or corrected attempt, no cross-run/locale/coach leakage',()=>{
 const templates=all.filter(t=>t.programId==='dreams-coaching'),anchor=fixture(templates[1],2),first=fixture(templates[0],1),old=record(first),current=record(anchor)
 const project=records=>projectCoachFormatCourseMemory({anchor,templates,records})
 assert.equal(project([current]).previous.status,'not_saved')
 assert.equal(project([old,current]).previous.status,'reviewed')
 assert.equal(project([record(first,{correction:true}),current]).previous.status,'correction_pending')
 assert.equal(project([record(first,{correction:true}),current]).chapters[0].highlights,undefined)
 const newer={...first,protocolId:id(3),status:'in_progress'}
 assert.equal(project([old,current,record(newer,{createdAt:'2026-12-05T13:00:00Z'})]).previous.status,'in_progress')
 assert.equal(project([old,current,record(newer)]).previous.status,'unavailable')
 assert.equal(project([old,current,record(newer,{view:null})]).previous.status,'unavailable')
 assert.equal(project([old,current,old]),null)
 for(const change of [{courseRunId:id(4)},{coachId:'max'},{locale:'es'},{variant:'other'}])assert.equal(project([record({...first,...change}),current]),null)
 assert.equal(project([old]),null)
})
test('a missing comparison target or skipped score never becomes a zero or a result',()=>{
 const t=all.find(t=>t.programId==='dreams-coaching'),v=fixture(t,1)
 const changed=id=>({...v,fields:v.fields.map(f=>f.id===id?{...f,status:'skipped',value:undefined}:f)})
 for(const id of ['rating_target','before_rating','after_rating'])assert.deepEqual(coachFormatSessionMemory(changed(id),t).measurements,[])
 assert.equal(coachFormatSessionMemory({...v,status:'in_progress'},t),null)
 assert.equal(coachFormatSessionMemory({...v,templateVersion:'different'},t),null)
 const long={...v,fields:v.fields.map(f=>f.id==='next_step'?{...f,value:'я'.repeat(600)}:f)}
 assert.equal(coachFormatSessionMemory(long,t).highlights.find(f=>f.id==='next_step')?.truncated,true)
})

import {createHash,webcrypto} from 'node:crypto'
import {protocolCorrectionId,protocolCorrectionKey,protocolCorrectionIdFromDigest} from '../lib/app/protocol-correction-link.mjs'
import {readFileSync} from 'node:fs'
import {AppError,canonicalJSON,requireUUID} from '../lib/assessments/contracts.js'
import {seal,openSealed} from '../lib/app/crypto.js'
import {resolveCoachFormatDraftTemplate} from '../lib/coaching/coach-format-draft-gate.mjs'
import {createCoachFormatCheckpoint,advanceCoachFormatCheckpoint,coachFormatCheckpointView,readCoachFormatCheckpoint} from '../lib/coaching/coach-format-runtime-checkpoint.mjs'
import {readCoachFormatJournalView,coachFormatJournalText,COACH_FORMAT_JOURNAL_TAG} from '../lib/coaching/coach-format-journal-contract.mjs'

test('authenticated course reader checks AES-GCM source identity, exact replay, correction tombstones and bounded run scope',async()=>{
 const code=readFileSync(new URL('../lib/app/coach-format-course-memory.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
 const deps={createHash,protocolCorrectionKey,protocolCorrectionIdFromDigest,transaction:()=>assert.fail('must use isolated transaction'),openSealed,AppError,canonicalJSON,requireUUID,coachFormatDraftTemplates,
  resolveCoachFormatDraftTemplate,readCoachFormatCheckpoint,coachFormatCheckpointView,readCoachFormatJournalView,projectCoachFormatCourseMemory}
 const {readCourseMemorySource,readCoachFormatCourseMemory,courseMemoryCorrectionId}=new Function(...Object.keys(deps),code+'\nreturn {readCourseMemorySource,readCoachFormatCourseMemory,courseMemoryCorrectionId}')(...Object.values(deps))
 const owner={id:id(100)},other={id:id(101)},config={encryptionKey:Buffer.alloc(32,19),encryptionKeyId:'test'}
 const templates=all.filter(t=>t.programId==='dreams-coaching')
 function source(template,n){
  const protocolId=id(n),b={accountId:owner.id,courseRunId:run,protocolId,programId:template.programId,sessionId:template.sessionId,variant:template.variant,
   templateVersion:template.templateVersion,scenarioVersion:template.sourceScenarioVersion,locale:'ru',coachId:'mira'}
  let cp=createCoachFormatCheckpoint(b)
  cp=advanceCoachFormatCheckpoint(cp,b,{id:'issue',type:'issue',expectedRevision:0,sessionId:protocolId,courseSessionId:b.sessionId,coachId:'mira',fieldId:'topic_consent',questionId:'q'})
  const view=coachFormatCheckpointView(cp,b)
  const payload={text:coachFormatJournalText(view),tags:[COACH_FORMAT_JOURNAL_TAG],kind:'note',locale:b.locale,timezone:'UTC',localDay:'2026-12-05',goalId:null,coachFormatCheckpoint:cp,coachFormatView:view}
  const ctx={accountId:owner.id,recordId:protocolId,field:'daybook.entry'}
  return {view,payload,ctx,row:{protocol_id:protocolId,course_run_id:run,session_id:b.sessionId,release_id:b.variant,template_version:b.templateVersion,
   id:protocolId,revision:cp.revision+1,created_at:'2026-12-05T12:00:00Z',payload_ciphertext:seal(payload,ctx,config)}}
 }
 const first=source(templates[0],1),second=source(templates[1],2)
 assert.equal(courseMemoryCorrectionId(first.row.id),await protocolCorrectionId(first.row.id,bytes=>webcrypto.subtle.digest('SHA-256',bytes)))
 assert.deepEqual(readCourseMemorySource(first.row,owner,config),first.view)
 assert.equal(readCourseMemorySource({...first.row,course_run_id:id(999)},owner,config),null)
 assert.equal(readCourseMemorySource({...first.row,template_version:'other'},owner,config),null)
 assert.equal(readCourseMemorySource({...first.row,revision:999},owner,config),null)
 assert.throws(()=>readCourseMemorySource(first.row,other,config),/PRIVATE_DATA_UNAVAILABLE/)
 const forged={...first.payload,coachFormatView:{...first.view,title:'Synthetic altered projection'}}
 assert.equal(readCourseMemorySource({...first.row,payload_ciphertext:seal(forged,first.ctx,config)},owner,config),null)
 let rows=[first.row,second.row].map(r=>({...r,total_bytes:1000})),blocked=[],active=true,anchor=second.row,calls=[]
 const withTransaction=async(_config,actor,fn)=>{
  assert.equal(actor.id,owner.id)
  return fn({query:async(sql,args)=>{
   calls.push({sql,args});assert.equal(args[0],owner.id)
   if(sql.includes('from app.accounts'))return {rows:active?[{id:owner.id}]:[]}
   if(sql.startsWith('select b.protocol_id')){assert.equal(args[1],second.row.id);return {rows:anchor?[anchor]:[]}}
   if(sql.startsWith('with picked')){assert.equal(args[1],run);assert.equal(args[2],'standard');assert.deepEqual(args[3],templates.map(t=>t.sessionId));assert.equal(args[4],65);return {rows}}
   if(sql.includes('daybook_entry_receipts')){assert.match(sql,/operation='delete'/);assert.deepEqual(args[1],rows.map(r=>courseMemoryCorrectionId(r.protocol_id)));return {rows:blocked.map(id=>({id}))}}
   throw Error('unexpected SQL')
  }})
 }
 const read=()=>readCoachFormatCourseMemory(config,owner,second.row.id,{withTransaction})
 assert.equal((await read()).previous.status,'in_progress')
 blocked=[courseMemoryCorrectionId(first.row.id)]
 assert.equal((await read()).previous.status,'correction_pending')
 assert.equal((await read()).chapters[0].highlights,undefined)
 assert.ok(calls.every(c=>!/insert|update |delete from/i.test(c.sql)))
 rows=[{...first.row,total_bytes:9000000},{...second.row,total_bytes:9000000}]
 await assert.rejects(read,/COACH_FORMAT_MEMORY_UNAVAILABLE/)
 rows=[{...first.row,total_bytes:1000},{...second.row,total_bytes:1000}]
 anchor=null;await assert.rejects(read,/MY_COACH_PROTOCOL_NOT_FOUND/)
 anchor=second.row;active=false;await assert.rejects(read,/ACCOUNT_REQUIRED/)
})

test('course memory invalidation is owner-neutral, covers uncertain writes and cancels stale previews',async()=>{
 const code=readFileSync(new URL('../lib/app/client-fetch.js',import.meta.url),'utf8').replace(/^export /gm,'')
 const peers=new Set(),messages=[]
 class FakeChannel{
  constructor(name){this.name=name;peers.add(this)}
  postMessage(data){messages.push({name:this.name,data});for(const peer of [...peers])if(peer!==this&&peer.name===this.name)peer.onmessage?.({data})}
  close(){peers.delete(this)}
 }
 let settle,fail=false
 const request=()=>new Promise((resolve,reject)=>{settle=()=>fail?reject(Error('response lost')):resolve({ok:true,status:200,json:async()=>({saved:true})})})
 const make=fetch=>new Function('fetch','window',code+'\nreturn {appFetch,subscribeProtocolMemoryInvalidation,protocolMemoryWritePending}')(fetch,{BroadcastChannel:FakeChannel})
 const a=make(request),b=make(()=>{throw Error('no cross-tab request')})
 let local=0,remote=0
 const stopA=a.subscribeProtocolMemoryInvalidation(()=>local++),stopB=b.subscribeProtocolMemoryInvalidation(()=>remote++)
 try{
  const first=a.appFetch('daybook-journal',{text:'synthetic private correction'},'PATCH',{accountId:id(1)})
  assert.equal(a.protocolMemoryWritePending(),true)
  assert.equal(local,1);assert.equal(remote,1)
  settle();assert.deepEqual(await first,{saved:true})
  assert.equal(a.protocolMemoryWritePending(),false)
  assert.equal(local,2);assert.equal(remote,2)
  for(const [path,verb] of [['daybook-journal?id='+id(1),'DELETE'],['client-memory/settings','PATCH'],['my-coach/protocol','POST'],['my-coach/draft','PATCH']]){
   fail=true
   const mutation=a.appFetch(path,undefined,verb,{accountId:id(1)})
   assert.equal(a.protocolMemoryWritePending(),true)
   settle();await assert.rejects(mutation,/response lost/)
   assert.equal(a.protocolMemoryWritePending(),false)
  }
  assert.equal(local,10);assert.equal(remote,10)
  assert.ok(messages.every(x=>x.name==='hh-protocol-memory-v1'&&x.data==='invalidate'))
  fail=false
  for(const [path,verb] of [['daybook-journal?id='+id(1),'GET'],['unrelated','POST'],['daybook-journal-unrelated','PATCH']]){
   const ordinary=a.appFetch(path,undefined,verb)
   settle();await ordinary
  }
  assert.equal(local,10);assert.equal(remote,10)
  stopB()
  const last=a.appFetch('daybook-journal',{},'POST');settle();await last
  assert.equal(local,12);assert.equal(remote,10)
 }finally{stopA();stopB()}
 assert.equal(peers.size,0)
 const ui=readFileSync(new URL('../components/app/coach-format-course-memory.jsx',import.meta.url),'utf8')
 assert.match(ui,/subscribeProtocolMemoryInvalidation\(clear\)/)
 assert.match(ui,/const clear=\(\)=>\{active\.current\?\.abort\(\);active\.current=null;setState\(\{phase:'idle'\}\)\}/)
 assert.match(ui,/if\(active\.current!==c\|\|c\.signal\.aborted\|\|protocolMemoryWritePending\(\)\)return/)
 assert.match(ui,/unsubscribe\(\)/)
})
