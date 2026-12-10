import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SEX_GUIDED_IDS,sexGuidedEntry,sexGuidedSchemeKey} from '../lib/coaching/sex-coaching-guided-catalog.mjs'
import {sexCoachingProtocolDraftTemplates,SEX_COACHING_PROTOCOL_VARIANT,isSexCoachingReservedSession} from '../lib/coaching/sex-coaching-protocol-drafts.mjs'
import {validateProtocolTemplate} from '../lib/coaching/protocol-template-contract.mjs'
import {coachFormatGateFields,resolveCoachFormatDraftTemplate} from '../lib/coaching/coach-format-draft-gate.mjs'
import {createCoachProtocolGate,coachProtocolGateNext,transitionCoachProtocolGate} from '../lib/coaching/coach-protocol-validation-gate.mjs'
import {coachFormatSourceInventory,stageCoachFormatSources} from '../lib/coaching/coach-format-source-stage.mjs'
import {coverage} from '../lib/coaching/protocol-coverage.mjs'
const templates=sexCoachingProtocolDraftTemplates()
test('all 35 candidates preserve source identity, localized questions, and held choice/rating-only admission',()=>{
 assert.deepEqual(templates.map(t=>t.sessionId),SEX_GUIDED_IDS)
 assert.equal(new Set(templates.map(t=>t.sessionId)).size,35)
 for(const t of templates){
  assert.equal(validateProtocolTemplate(t),t)
  assert.ok(isSexCoachingReservedSession(t.sessionId))
  assert.equal(t.continuityStageId,'S00')
  assert.equal(t.providerAdmission,'held')
  assert.equal(t.scope,'individual-only')
  assert.equal(t.requiresAdultAdmission,true)
  assert.equal(t.answerPolicy,'explicit-choice-and-rating-only')
  assert.equal(t.dataClassification,'sensitive')
  assert.equal(t.releaseId,SEX_COACHING_PROTOCOL_VARIANT)
  assert.deepEqual(t.stages.map(s=>s.id),['S01','S02','S03','S04','S05','S06'])
  const scheme=sexGuidedEntry({start:sexGuidedSchemeKey(t.sessionId)}).scheme
  assert.equal(t.durationSeconds,scheme.minutes*60)
  assert.equal(t.fields.length,scheme.questions.length+2)
  assert.equal(t.fields.some(f=>f.kind==='text'),false)
  for(const q of scheme.questions){
   const f=t.fields.find(f=>f.sourceField===q.id)
   assert.deepEqual(f.question,q.prompt)
   if(q.guidedKind==='practice')assert.equal(f.requiresConsent,'method_consent')
   if(q.type==='scale_0_10'){
    assert.equal(f.kind,'rating');assert.equal(f.min,0);assert.equal(f.max,10);assert.equal(f.optional,true)
   }else if(q.guidedKind==='consent')assert.equal(f.kind,'consent')
   else{assert.equal(f.kind,'choice');assert.deepEqual(f.choices,q.choices.map(c=>c.id))}
  }
  assert.equal(t.fields.at(-1).id,'client_review')
  assert.ok(t.fields.filter(f=>f.kind==='rating'&&f.pairedWith).every(f=>t.fields.find(b=>b.id===f.pairedWith)?.dimension===f.dimension))
  const binding={accountId:'owner',courseRunId:'run',protocolId:'attempt',programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,scenarioVersion:t.sourceScenarioVersion,locale:'ru',coachId:'mira'}
  assert.equal(resolveCoachFormatDraftTemplate(binding),null)
 }
 assert.equal(isSexCoachingReservedSession('unknown'),false)
 assert.equal(templates[0].fields.filter(f=>f.kind==='rating').length,16)
 const copy=sexCoachingProtocolDraftTemplates();copy[0].fields[0].question.ru='edited'
 assert.notEqual(sexCoachingProtocolDraftTemplates()[0].fields[0].question.ru,'edited')
})
function acceptTopic(t,answer){
 const fields=coachFormatGateFields(t)
 let state=createCoachProtocolGate({sessionId:'attempt',courseSessionId:t.sessionId,fields})
 assert.equal(coachProtocolGateNext(state).fieldId,'topic_consent')
 const common={sessionId:'attempt',courseSessionId:t.sessionId,coachId:'mira',fieldId:'topic_consent',questionId:'q1'}
 const step=(id,type,extra)=>{state=transitionCoachProtocolGate(state,{...common,id,type,expectedRevision:state.revision,...extra})}
 step('i','issue',{});step('d','delivery',{deliveryId:'delivery',final:true})
 step('a','answer',{deliveryId:'delivery',turnId:'turn',text:answer,final:true,relevance:'match'})
 step('s','save_ack',{receipt:'a',durableRevision:1})
 return state
}
test('shared protocol reducer refuses continuation after declined topic; practice and rating pairs have separate dependencies',()=>{
 for(const t of templates){
  assert.equal(coachProtocolGateNext(acceptTopic(t,'no')),null)
  assert.equal(coachProtocolGateNext(acceptTopic(t,'yes')).fieldId,t.fields[1].id)
  const fields=coachFormatGateFields(t)
  assert.equal(fields.find(f=>f.id==='method_consent').requiresConsent,'topic_consent')
  assert.equal(fields.filter(f=>f.requiresConsent==='method_consent').length,1)
  for(const f of t.fields.filter(f=>f.pairedWith))assert.deepEqual(fields.find(x=>x.id===f.id).requiresConfirmed,[f.pairedWith])
  assert.ok(fields.at(-1).reviewOf.length>0)
 }
})
function fixture(){
 const heads=[],versions=new Map(),calls=[]
 const db={async query(sql,args=[]){
  calls.push(sql)
  if(sql.startsWith('lock table'))return {rows:[]}
  if(sql.startsWith('select session_id,release_id,version from app_private.protocol_template_heads'))return {rows:heads.slice()}
  const key=JSON.stringify(args.slice(0,3))
  if(sql.startsWith('insert into app_private.protocol_templates')){
   const exists=versions.has(key);if(!exists)versions.set(key,structuredClone(args[3]))
   return {rowCount:exists?0:1}
  }
  if(sql.startsWith('select payload from app_private.protocol_templates'))return {rows:versions.has(key)?[{payload:versions.get(key)}]:[]}
  throw Error('unexpected statement')
 }}
 return {db,heads,versions,calls}
}
test('explicit source staging is immutable, idempotent and does not change heads',async()=>{
 const f=fixture(),options={family:'sex-coaching'}
 assert.equal(coachFormatSourceInventory().length,35)
 assert.deepEqual(coachFormatSourceInventory(options),templates)
 assert.throws(()=>coachFormatSourceInventory({family:'unknown'}),/MODE_INVALID/)
 await assert.rejects(stageCoachFormatSources(f.db,{...options,verifyOnly:true}),/CONTENT_MISMATCH/)
 assert.deepEqual(await stageCoachFormatSources(f.db,options),{mode:'stage',sources:35,inserted:35,admitted:0,headsChanged:0})
 assert.deepEqual(await stageCoachFormatSources(f.db,options),{mode:'stage',sources:35,inserted:0,admitted:0,headsChanged:0})
 const offset=f.calls.length
 assert.deepEqual(await stageCoachFormatSources(f.db,{...options,verifyOnly:true}),{mode:'verify',sources:35,inserted:0,admitted:0,headsChanged:0})
 assert.ok(f.calls.slice(offset).every(sql=>sql.startsWith('select ')))
 assert.ok(!f.calls.some(sql=>/^(insert into|update|delete from) app_private.protocol_template_heads/.test(sql)))
 const t=templates[0],key=JSON.stringify([t.sessionId,t.releaseId,t.templateVersion])
 f.versions.get(key).durationSeconds++
 await assert.rejects(stageCoachFormatSources(f.db,options),/CONTENT_MISMATCH/)
 f.versions.set(key,structuredClone(t))
 f.heads.push({session_id:t.sessionId,release_id:'wrong-release',version:t.templateVersion})
 await assert.rejects(stageCoachFormatSources(f.db,options),/ALREADY_PUBLISHED/)
})
test('coverage includes editorial drafts and runtime lookup fails closed before database access',()=>{
 const report=coverage({authored:[],drafts:templates,heads:[],validate:validateProtocolTemplate})
 assert.equal(report.summary['draft-not-admitted'],35)
 const t=templates[0]
 const changed=coverage({authored:[],drafts:templates,heads:[{session_id:t.sessionId,release_id:t.releaseId,version:t.templateVersion,payload:t}],validate:validateProtocolTemplate})
 assert.equal(changed.summary['unexpected-draft-head'],1)
 const registry=readFileSync(new URL('../lib/app/protocol-template-registry.js',import.meta.url),'utf8')
 const resolve=registry.slice(registry.indexOf('export async function resolveProtocolTemplate'),registry.indexOf('// Called only inside an authenticated'))
 assert.match(resolve,/if\(isSexCoachingReservedSession\(sessionId\)\)throw new AppError\('PROTOCOL_TEMPLATE_MISSING',404\)/)
 assert.ok(resolve.indexOf('isSexCoachingReservedSession')<resolve.indexOf('db.query'))
 assert.match(registry,/\.\.\.sexCoachingProtocolDraftTemplates\(\)\],heads/)
})
