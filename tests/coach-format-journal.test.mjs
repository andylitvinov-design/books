import test from 'node:test'
import assert from 'node:assert/strict'
import {coachFormatDraftTemplates} from '../lib/coaching/coach-format-draft-templates.mjs'
import {createCoachFormatCheckpoint,advanceCoachFormatCheckpoint,coachFormatCheckpointView,coachFormatDurableAck} from '../lib/coaching/coach-format-runtime-checkpoint.mjs'
import {COACH_FORMAT_JOURNAL_TAG,coachFormatJournalText,readCoachFormatJournalView,isCoachFormatJournalSource} from '../lib/coaching/coach-format-journal-contract.mjs'
import {isPrivateProgressSource} from '../lib/app/personal-progress-events.mjs'
import {readFileSync} from 'node:fs'
const id='11111111-1111-4111-8111-111111111111'
const bFor=(t,locale)=>({accountId:'22222222-2222-4222-8222-222222222222',courseRunId:'33333333-3333-4333-8333-333333333333',protocolId:id,programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,scenarioVersion:t.sourceScenarioVersion,locale,coachId:'mira'})
test('owner journal projection of all 35 scope templates is private, version-pinned, and never exposes candidates',()=>{
 for(const t of coachFormatDraftTemplates())for(const locale of ['en','ru','es']){
  const b=bFor(t,locale);let cp=createCoachFormatCheckpoint(b)
  const step=(id,type,extra)=>{cp=advanceCoachFormatCheckpoint(cp,b,{id,type,expectedRevision:cp.revision,sessionId:b.protocolId,courseSessionId:b.sessionId,coachId:b.coachId,fieldId:'topic_consent',...extra})}
  const record=()=>{const v=coachFormatCheckpointView(cp,b);return {id,revision:cp.revision+1,text:coachFormatJournalText(v),tags:[COACH_FORMAT_JOURNAL_TAG],kind:'note',locale,goalId:null,coachFormatProtocol:v}}
  assert.equal(readCoachFormatJournalView(record()).next.fieldId,'topic_consent')
  step('a','issue',{questionId:'q'});step('b','delivery',{questionId:'q',deliveryId:'d',final:true})
  step('c','answer',{questionId:'q',deliveryId:'d',turnId:'turn',final:true,text:locale==='ru'?'Да':locale==='es'?'Sí':'Yes'})
  let row=record()
  assert.equal(readCoachFormatJournalView(row).fields[0].status,'awaiting_save')
  assert.equal(Object.hasOwn(readCoachFormatJournalView(row).fields[0],'value'),false)
  assert.throws(()=>coachFormatDurableAck(cp,b,{id:'ack',durableRevision:1}))
  cp=advanceCoachFormatCheckpoint(cp,b,coachFormatDurableAck(cp,b,{id:'ack',durableRevision:cp.revision+1}))
  row=record()
  assert.equal(readCoachFormatJournalView(row).fields[0].value,'accepted')
  assert.equal(readCoachFormatJournalView({...row,revision:99}),null)
  assert.equal(readCoachFormatJournalView({...row,locale:locale==='ru'?'en':'ru'}),null)
  assert.equal(readCoachFormatJournalView(row,{...row.coachFormatProtocol,events:cp.events}),null)
  assert.equal(isPrivateProgressSource(row),true)
  assert.equal(isCoachFormatJournalSource({...row,tags:[]}),true)
 }
})
test('clarification persists in the strict owner projection for all authored scopes',()=>{
 for(const t of coachFormatDraftTemplates())for(const locale of ['ru','en','es']){
  const b=bFor(t,locale);let cp=createCoachFormatCheckpoint(b),seq=0
  const step=(type,extra)=>{cp=advanceCoachFormatCheckpoint(cp,b,{id:'repair'+(++seq),type,expectedRevision:cp.revision,sessionId:b.protocolId,courseSessionId:b.sessionId,coachId:b.coachId,fieldId:'topic_consent',...extra})}
  const record=()=>{const v=coachFormatCheckpointView(cp,b);return {id,revision:cp.revision+1,text:coachFormatJournalText(v),tags:[COACH_FORMAT_JOURNAL_TAG],kind:'note',locale,goalId:null,coachFormatProtocol:v}}
  const invalid='UNREVIEWED SYNTHETIC ANSWER'
  for(let n=1;n<=2;n++){
   step('issue',{questionId:'q'+n});step('delivery',{questionId:'q'+n,deliveryId:'d'+n,final:true})
   step('answer',{questionId:'q'+n,deliveryId:'d'+n,turnId:'t'+n,final:true,text:invalid,recognitionUncertain:true})
   const view=readCoachFormatJournalView(record())
   assert.ok(view);assert.equal(view.next.phase,'clarify');assert.equal(view.fields[0].status,'needs_confirmation')
   assert.equal(Object.hasOwn(view.fields[0],'value'),false)
   assert.doesNotMatch(JSON.stringify(view),/FIELD_REPAIR|guidance|UNREVIEWED SYNTHETIC ANSWER/)
   assert.equal(readCoachFormatJournalView(record(),{...view,next:{...view.next,repair:{guidance:'bad'}}}),null)
  }
 }
})
test('generic journal cannot write or hand off the reserved record; repository requires actual admission and server ACK',()=>{
 const server=readFileSync(new URL('../lib/app/coach-format-journal-repository-core.mjs',import.meta.url),'utf8')
 const journal=readFileSync(new URL('../lib/app/daybook-journal.js',import.meta.url),'utf8')
 const ui=readFileSync(new URL('../components/app/daybook-journal.jsx',import.meta.url),'utf8')
 assert.match(server,/authorizeRun\(db,actor,b,action\)!==true/)
 assert.match(server,/protocol_template_run_bindings where account_id=\$1 and protocol_id=\$2/)
 assert.match(server,/if\(event\?\.type==='save_ack'\)fail\(\)/)
 assert.match(server,/readRow\(await rowFor/)
 assert.match(journal,/if\(isCoachFormatJournalSource\(input\)\)throw/)
 assert.match(journal,/payload\?\.coachFormatCheckpoint!==undefined\|\|isCoachFormatJournalSource\(payload\)/)
 assert.match(ui,/if\(isCoachFormatJournalSource\(entry\)\)return/)
})

import {createCoachFormatJournalRepositoryCore} from '../lib/app/coach-format-journal-repository-core.mjs'
import {openSealed} from '../lib/app/crypto.js'

test('encrypted repository transaction: admitted pin, exact revision, server-derived ACK, retry and rollback',async()=>{
 const template=coachFormatDraftTemplates()[0],binding=bFor(template,'ru'),actor={id:binding.accountId}
 const config={encryptionKey:Buffer.alloc(32,19),encryptionKeyId:'test-key'},meta={timezone:'America/Toronto',localDay:'2026-12-05'}
 let row=null,allowed=false,deleted=false,wrongPin=false,wrongTemplate=false,staleWrite=false
 const transaction=async(_config,owner,fn)=>{
  assert.equal(owner.id,actor.id)
  const before=row?structuredClone(row):null
  try{return await fn({query:async(sql,args)=>{
   if(sql.includes('from app.accounts')){assert.equal(args[0],actor.id);return {rows:[{id:actor.id}]}}
   if(sql.includes('from app_private.protocol_template_run_bindings')){assert.deepEqual(args,[actor.id,binding.protocolId]);return {rows:[{course_run_id:wrongPin?'bad':binding.courseRunId,session_id:binding.sessionId,release_id:binding.variant,template_version:binding.templateVersion}]}}
   if(sql.includes('from app_private.daybook_entry_receipts'))return {rows:deleted?[{ok:1}]:[]}
   if(sql.startsWith('select ')&&sql.includes('from app_private.daybook_entries'))return {rows:row?[structuredClone(row)]:[]}
   if(sql.startsWith('insert into app_private.daybook_entries')){assert.equal(args[0],binding.protocolId);assert.equal(args[1],actor.id);if(row)return {rows:[]};row={id:args[0],payload_ciphertext:args[2],revision:1};return {rows:[structuredClone(row)]}}
   if(sql.startsWith('update app_private.daybook_entries')){assert.equal(args[0],actor.id);assert.equal(args[1],binding.protocolId);if(row.revision!==args[3])return {rows:[]};if(staleWrite)return {rows:[structuredClone(row)]};row={...row,revision:row.revision+1,payload_ciphertext:args[2]};return {rows:[structuredClone(row)]}}
   throw Error('UNEXPECTED_SQL')
  }})}catch(e){row=before;throw e}
 }
 const repository=createCoachFormatJournalRepositoryCore(config,{authorizeRun:async()=>allowed,transaction,resolveTemplate:async()=>wrongTemplate?{...template,durationSeconds:999}:template})
 await assert.rejects(repository.initialize(actor,binding,meta),/RUN_NOT_ADMITTED/)
 allowed=true;wrongPin=true;await assert.rejects(repository.initialize(actor,binding,meta),/JOURNAL_CONFLICT/);wrongPin=false
 wrongTemplate=true;await assert.rejects(repository.initialize(actor,binding,meta),/JOURNAL_CONFLICT/);wrongTemplate=false
 deleted=true;await assert.rejects(repository.initialize(actor,binding,meta),/JOURNAL_ENTRY_DELETED/);deleted=false
 assert.equal((await repository.initialize(actor,binding,meta)).revision,0)
 assert.equal((await repository.initialize(actor,binding,meta)).revision,0)
 await assert.rejects(repository.read({id:'44444444-4444-4444-8444-444444444444'},binding),/JOURNAL_CONFLICT/)
 await assert.rejects(repository.read(actor,{...binding,locale:'en'}))
 const event=(revision,id,type,extra)=>({id,type,expectedRevision:revision,sessionId:binding.protocolId,courseSessionId:binding.sessionId,coachId:binding.coachId,fieldId:'topic_consent',...extra})
 const issue=event(0,'issue','issue',{questionId:'q'})
 assert.equal((await repository.step(actor,binding,{expectedRevision:0,event:issue})).revision,1)
 assert.equal((await repository.step(actor,binding,{expectedRevision:0,event:issue})).revision,1)
 await assert.rejects(repository.step(actor,binding,{expectedRevision:1,event:{...issue,type:'save_ack'}}),/JOURNAL_CONFLICT/)
 const delivery=event(1,'delivery','delivery',{questionId:'q',deliveryId:'d',final:true})
 staleWrite=true;await assert.rejects(repository.step(actor,binding,{expectedRevision:1,event:delivery}));staleWrite=false
 assert.equal((await repository.read(actor,binding)).revision,1)
 assert.equal((await repository.step(actor,binding,{expectedRevision:1,event:delivery})).revision,2)
 const repairEvent=event(2,'bad','answer',{questionId:'q',deliveryId:'d',turnId:'bad-turn',final:true,text:'UNREVIEWED SYNTHETIC ANSWER',recognitionUncertain:true})
 const repaired=await repository.step(actor,binding,{expectedRevision:2,event:repairEvent})
 assert.equal(repaired.next.phase,'clarify');assert.equal(repaired.fields[0].status,'needs_confirmation');assert.equal(row.revision,4)
 assert.deepEqual(await repository.step(actor,binding,{expectedRevision:2,event:repairEvent}),repaired)
 const resumed=await repository.readRuntime(actor,binding)
 assert.deepEqual(resumed.view,repaired);assert.equal(resumed.director.revision,3)
 assert.equal(resumed.director.action,'clarify');assert.equal(resumed.director.fieldId,'topic_consent')
 assert.equal(resumed.resume.action,'request_fresh_readiness');assert.equal(resumed.resume.mayStartPractice,false)
 assert.doesNotMatch(JSON.stringify(resumed),/UNREVIEWED SYNTHETIC ANSWER/)
 assert.doesNotMatch(JSON.stringify(resumed.view),/FIELD_REPAIR|guidance/)
 allowed=false;await assert.rejects(repository.readRuntime(actor,binding),/RUN_NOT_ADMITTED/);allowed=true
 await repository.step(actor,binding,{expectedRevision:3,event:event(3,'retry-question','issue',{questionId:'q2'})})
 await repository.step(actor,binding,{expectedRevision:4,event:event(4,'retry-delivery','delivery',{questionId:'q2',deliveryId:'d2',final:true})})
 const candidate=await repository.step(actor,binding,{expectedRevision:5,event:event(5,'answer','answer',{questionId:'q2',deliveryId:'d2',turnId:'t',final:true,text:'Да'})})
 assert.equal(candidate.fields[0].status,'awaiting_save');assert.equal(candidate.fields[0].value,undefined)
 const acknowledged=await repository.acknowledge(actor,binding,{expectedRevision:6,eventId:'ack'})
 assert.equal(acknowledged.fields[0].value,'accepted');assert.equal(row.revision,8)
 assert.deepEqual(await repository.acknowledge(actor,binding,{expectedRevision:6,eventId:'ack'}),acknowledged)
 assert.equal((await repository.readRuntime(actor,binding)).director,null)
 assert.equal(acknowledged.courseCompletionVerified,false)
 assert.equal(Object.hasOwn(acknowledged,'events'),false)
 const payload=openSealed(row.payload_ciphertext,{accountId:actor.id,recordId:binding.protocolId,field:'daybook.entry'},config)
 assert.equal(payload.coachFormatCheckpoint.events.length,7)
 assert.equal(payload.coachFormatCheckpoint.events[6].durableRevision,7)
 assert.equal(payload.coachFormatCheckpoint.events[2].text,'UNREVIEWED SYNTHETIC ANSWER')
 assert.doesNotMatch(JSON.stringify(payload.coachFormatView),/UNREVIEWED SYNTHETIC ANSWER|FIELD_REPAIR|guidance/)
 assert.equal(payload.coachFormatView.fields[0].value,'accepted')
 assert.throws(()=>openSealed(row.payload_ciphertext,{accountId:'44444444-4444-4444-8444-444444444444',recordId:binding.protocolId,field:'daybook.entry'},config))
})
