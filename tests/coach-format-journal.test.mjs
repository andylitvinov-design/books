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
test('generic journal cannot write or hand off the reserved record; repository requires actual admission and server ACK',()=>{
 const server=readFileSync(new URL('../lib/app/coach-format-journal-repository.js',import.meta.url),'utf8')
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
