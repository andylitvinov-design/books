import './coach-format-source-stage.test.mjs'
import './coach-format-course-memory.test.mjs'
import './coach-format-runtime-checkpoint.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {coverage} from '../lib/coaching/protocol-coverage.mjs'
import {validateProtocolTemplate} from '../lib/coaching/protocol-template-contract.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {coachFormatDraftTemplates} from '../lib/coaching/coach-format-draft-templates.mjs'
import {innerPowerPrivateDraftTemplates} from '../lib/coaching/inner-power-private-draft-templates.mjs'
import {createCoachFormatDraftGate,nextCoachFormatDraftField,transitionCoachFormatDraftGate,resolveCoachFormatDraftTemplate} from '../lib/coaching/coach-format-draft-gate.mjs'
import {coachFormatScenario} from '../lib/coaching/coach-format-curriculum.mjs'
import {BRIGHT_MIND_PROFILE} from '../lib/coaching/bright-mind-coaching.mjs'
import {psychosomaticsDraftTemplates} from '../lib/coaching/psychosomatics-draft-templates.mjs'
import {isScope as isIntelligenceScope} from '../lib/coaching/hh-coach-intelligence.mjs'

const L={en:'Example',ru:'Пример',es:'Ejemplo'}
const t={sessionId:'test_session',releaseId:'',schemaVersion:'v2',templateVersion:'v2',programType:'coaching',durationSeconds:60,stages:[{id:'start',label:L}],fields:[{id:'focus',questionId:'focus',stageId:'start',kind:'text',label:L,question:L}]}
const old={...t,schemaVersion:'v1',templateVersion:'v1'}
const draft={...t,sessionId:'unadmitted'}
const head=(p=t)=>({session_id:p.sessionId,release_id:p.releaseId,version:p.templateVersion,payload:p})
const run=(heads)=>coverage({authored:[{current:true,template:t},{current:false,template:old}],drafts:[draft],heads,validate:validateProtocolTemplate})
test('coverage checks identity, missing heads, draft admission, localized fields and version compatibility',()=>{
 assert.equal(run([]).rows[0].status,'missing-head')
 assert.equal(run([head()]).rows[0].status,'compatible')
 assert.equal(run([head(old)]).rows[0].status,'previous-schema')
 const edited=structuredClone(t);edited.templateVersion='studio-2';edited.fields[0].question.en='Changed copy'
 assert.equal(run([head(edited)]).rows[0].status,'compatible')
 edited.fields[0].kind='rating'
 assert.equal(run([head(edited)]).rows[0].status,'incompatible-schema')
 const missing=structuredClone(t);delete missing.fields[0].label.es
 assert.equal(run([head(missing)]).rows[0].status,'invalid-head')
 assert.equal(run([{...head(),payload:{...t,sessionId:'other'}}]).rows[0].status,'identity-mismatch')
 assert.equal(run([head(),head(draft)]).rows[1].status,'unexpected-draft-head')
 assert.equal(run([head()]).rows[1].status,'draft-not-admitted')
 assert.equal(run([head()]).rows[1].draftFields[0].question.ru,L.ru)
 assert.equal(run([head()]).rows[0].draftFields,undefined)
 assert.equal(run([head(),head({...t,sessionId:'unknown'})]).rows[2].status,'unknown-head')
 assert.throws(()=>run([head(),head()]),/DUPLICATE_SCOPE/)
})
test('actual authored registry and psychosomatics drafts are auditable without promoting a draft',()=>{
 const authored=authoredProtocolTemplates(),drafts=[...psychosomaticsDraftTemplates(),...coachFormatDraftTemplates(),...innerPowerPrivateDraftTemplates('mira')]
 const heads=authored.filter(e=>e.current).map(e=>head(e.template))
 const report=coverage({authored,drafts,heads,validate:validateProtocolTemplate,mutableScope:isIntelligenceScope})
 assert.equal(report.rows.length,heads.length+drafts.length)
 assert.equal(report.summary['draft-not-admitted'],drafts.length)
 assert.equal(report.rows.filter(r=>r.status==='compatible'||r.status==='catalog-review-separate').length,heads.length)
 assert.ok(report.rows.every(r=>!Object.hasOwn(r,'payload')))
})

test('new offers have distinct authored draft scopes and exact localized scenario field coverage without admission',()=>{
 const drafts=coachFormatDraftTemplates()
 assert.equal(drafts.length,35)
 assert.equal(new Set(drafts.map(t=>JSON.stringify([t.sessionId,t.releaseId]))).size,35)
 const counts={}
 for(const t of drafts){
  assert.equal(validateProtocolTemplate(t),t)
  counts[t.programId]=(counts[t.programId]||0)+1
  assert.equal(t.releaseId,t.variant)
  const scenario=coachFormatScenario(t.programId,t.sessionId,'en',t.variant)
  assert.equal(t.sourceScenarioVersion,scenario.version)
  assert.equal(t.durationSeconds,scenario.durationSeconds)
  assert.equal(t.stages.at(-1).to,t.durationSeconds)
  assert.equal(t.stages[0].from,0)
  assert.deepEqual(t.stages.map(({id,from,to})=>({id,from,to})),(scenario.phases||scenario.script).map(({id,from,to})=>({id,from,to})))
  assert.ok(t.fields.some(f=>f.id==='client_review'&&f.kind==='review'))
  const fields=new Set(t.fields.map(f=>f.sourceField||f.id))
  assert.ok(scenario.fields.every(f=>fields.has(f)))
  assert.ok(t.fields.some(f=>f.id==='topic_consent'&&f.kind==='consent'))
  if(t.programId==='bright-mind-coaching'){
   assert.equal(t.durationSeconds,1800)
   assert.equal(t.fields.find(f=>f.id==='experience').requiresConsent,'practice_consent')
   for(const dimension of BRIGHT_MIND_PROFILE){
    const a=t.fields.find(f=>f.id==='profile_before_'+dimension),b=t.fields.find(f=>f.id==='profile_after_'+dimension)
    assert.equal(a.kind,'rating');assert.equal(b.pairedWith,a.id);assert.equal(a.optional,true);assert.equal(b.optional,true)
   }
  }else{
   assert.equal(t.fields.find(f=>f.id==='practice_feedback').requiresConsent,'method_consent')
   assert.equal(t.fields.find(f=>f.id==='after_rating').pairedWith,'before_rating')
   assert.equal(t.durationSeconds,t.variant==='relaxed-style'?1800:1200)
  }
 }
 assert.deepEqual(counts,{'basic-coaching':1,'dreams-coaching':6,'advanced-anti-stress':16,'bright-mind-coaching':12})
 const authored=authoredProtocolTemplates(),keys=new Set(authored.map(({template:t})=>JSON.stringify([t.sessionId,t.releaseId])))
 assert.ok(drafts.every(t=>!keys.has(JSON.stringify([t.sessionId,t.releaseId]))))
 assert.ok(drafts.every(t=>!t.sessionId.startsWith('clarity_day_')))
})


test('new goal protocol uses current goal fields; draft lookup and gate pin owner/run/coach/locale/version',()=>{
 const drafts=coachFormatDraftTemplates()
 const basic=drafts.find(t=>t.programId==='basic-coaching')
 for(const id of ['priority','desired_change','future_vision','goal','success_criterion','pathways','chosen_path','people','resources','obstacles','first_action','action_time'])assert.ok(basic.fields.some(f=>f.id===id),id)
 for(const t of drafts)for(const locale of ['en','ru','es']){
  const scope={accountId:'owner',courseRunId:'run',protocolId:'attempt',programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,scenarioVersion:t.sourceScenarioVersion,locale,coachId:'mira'}
  const state=createCoachFormatDraftGate(scope)
  assert.equal(nextCoachFormatDraftField(state,scope).fieldId,'topic_consent')
  assert.equal(resolveCoachFormatDraftTemplate(scope).sessionId,t.sessionId)
  for(const id of ['accountId','courseRunId','protocolId','programId','sessionId','variant','templateVersion','scenarioVersion','locale','coachId'])assert.throws(()=>nextCoachFormatDraftField(state,{...scope,[id]:'other'}),/COACH_FORMAT_SCOPE_INVALID/)
  assert.throws(()=>transitionCoachFormatDraftGate(state,scope,{coachId:'harry',sessionId:'attempt',courseSessionId:t.sessionId}),/COACH_FORMAT_SCOPE_INVALID/)
  for(const f of state.gate.fields.filter(f=>f.id==='after_rating'||f.id.startsWith('profile_after_')))assert.ok(f.requiresConfirmed?.length)
 }
 const authored=authoredProtocolTemplates(),heads=authored.filter(e=>e.current).map(e=>head(e.template))
 const report=coverage({authored,drafts,heads:[...heads,head(basic)],validate:validateProtocolTemplate,mutableScope:isIntelligenceScope})
 assert.equal(report.summary['unexpected-draft-head'],1)
})


test('shared protocol gate requires confirmed rating dependencies and reopens linked values without destroying evidence',async()=>{
 const {createCoachProtocolGate,coachProtocolGateNext,transitionCoachProtocolGate}=await import('../lib/coaching/coach-protocol-validation-gate.mjs')
 const fields=[{id:'target',kind:'text'},{id:'before',kind:'rating',min:0,max:10,requiresConfirmed:['target']},{id:'after',kind:'rating',min:0,max:10,requiresConfirmed:['target','before']}]
 let gate=createCoachProtocolGate({sessionId:'attempt',courseSessionId:'new_course',fields}),seq=0
 const event=(type,fieldId,extra={})=>{
  gate=transitionCoachProtocolGate(gate,{id:'e'+(++seq),expectedRevision:gate.revision,sessionId:'attempt',courseSessionId:'new_course',coachId:'mira',fieldId,type,...extra})
 }
 const answer=(field,text)=>{
  const questionId='q'+seq
  event('issue',field,{questionId})
  event('delivery',field,{questionId,deliveryId:'d'+seq,final:true})
  event('answer',field,{questionId,deliveryId:gate.pending.deliveryId,turnId:'t'+seq,final:true,text,explicitFieldEntry:true})
  event('save_ack',field,{questionId,receipt:gate.pending.candidate.receipt,durableRevision:seq})
 }
 answer('target','Clarity');answer('before','0');answer('after','7')
 assert.equal(gate.accepted.before.value,0)
 assert.equal(gate.accepted.after.value,7)
 const history=gate.history.length
 event('reopen','target',{turnId:'correction',explicitCorrection:true})
 assert.deepEqual(gate.accepted,{})
 assert.equal(gate.history.length,history+1)
 assert.equal(coachProtocolGateNext(gate).fieldId,'target')
 gate=createCoachProtocolGate({sessionId:'attempt',courseSessionId:'new_course',fields})
 answer('target','Skip')
 assert.equal(coachProtocolGateNext(gate),null)
 assert.throws(()=>createCoachProtocolGate({sessionId:'attempt',courseSessionId:'new_course',fields:[{id:'a',kind:'text',requiresConfirmed:['a']}]}),/COACH_PROTOCOL_GATE_INVALID/)
})

test('indexed authored draft lookup is exactly equivalent and returns isolated copies',()=>{
 const drafts=coachFormatDraftTemplates()
 assert.ok(drafts.length>0)
 for(const t of drafts)for(const locale of ['en','ru','es']){
  const scope={accountId:'owner',courseRunId:'run',protocolId:'attempt',programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,scenarioVersion:t.sourceScenarioVersion,locale,coachId:'mira'}
  const first=resolveCoachFormatDraftTemplate(scope)
  assert.deepEqual(first,t)
  assert.notEqual(first,t)
  first.fields[0].question[locale]='MUTATED LOCAL COPY'
  first.stages[0].label[locale]='MUTATED LOCAL COPY'
  assert.deepEqual(resolveCoachFormatDraftTemplate(scope),t)
  assert.deepEqual(resolveCoachFormatDraftTemplate({...scope,accountId:'another-owner',courseRunId:'another-run',protocolId:'another-attempt',coachId:'max'}),t)
  for(const field of ['programId','sessionId','variant','templateVersion','scenarioVersion','locale','coachId'])
   assert.equal(resolveCoachFormatDraftTemplate({...scope,[field]:'unknown'}),null,field)
  for(const field of ['accountId','courseRunId','protocolId'])
   assert.equal(resolveCoachFormatDraftTemplate({...scope,[field]:''}),null,field)
 }
})
