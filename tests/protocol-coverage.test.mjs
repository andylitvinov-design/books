import test from 'node:test'
import assert from 'node:assert/strict'
import {coverage} from '../lib/coaching/protocol-coverage.mjs'
import {validateProtocolTemplate} from '../lib/coaching/protocol-template-contract.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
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
 assert.equal(run([head(),head({...t,sessionId:'unknown'})]).rows[2].status,'unknown-head')
 assert.throws(()=>run([head(),head()]),/DUPLICATE_SCOPE/)
})
test('actual authored registry and psychosomatics drafts are auditable without promoting a draft',()=>{
 const authored=authoredProtocolTemplates(),drafts=psychosomaticsDraftTemplates()
 const heads=authored.filter(e=>e.current).map(e=>head(e.template))
 const report=coverage({authored,drafts,heads,validate:validateProtocolTemplate,mutableScope:isIntelligenceScope})
 assert.equal(report.rows.length,heads.length+drafts.length)
 assert.equal(report.summary['draft-not-admitted'],drafts.length)
 assert.equal(report.rows.filter(r=>r.status==='compatible'||r.status==='catalog-review-separate').length,heads.length)
 assert.ok(report.rows.every(r=>!Object.hasOwn(r,'payload')))
})

import {newCoachProtocolDraftTemplates} from '../lib/coaching/new-coach-protocol-drafts.mjs'
import {coachFormatScenario} from '../lib/coaching/coach-format-curriculum.mjs'
import {brightMindScenario,BRIGHT_MIND_PROFILE} from '../lib/coaching/bright-mind-coaching.mjs'

test('new coaching draft scopes are unique, exact timed, consent-bound and not registered',()=>{
 const candidates=newCoachProtocolDraftTemplates()
 assert.equal(candidates.length,35)
 const keys=new Set(candidates.map(t=>JSON.stringify([t.sessionId,t.releaseId])))
 assert.equal(keys.size,35)
 const authored=authoredProtocolTemplates()
 for(const {template:t} of authored)assert.ok(!keys.has(JSON.stringify([t.sessionId,t.releaseId])))
 for(const t of candidates){
  assert.equal(validateProtocolTemplate(t),t)
  assert.equal(t.stages[0].from,0)
  assert.equal(t.stages.at(-1).to,t.durationSeconds)
  assert.ok(t.fields.some(f=>f.id==='client_review'&&f.kind==='review'))
  assert.ok(t.fields.some(f=>f.id==='topic_consent'&&f.kind==='consent'))
  if(t.sessionId.startsWith('bright_')){
   const module=t.sessionId.split('_')[1],s=brightMindScenario(module,t.sessionId,'en')
   assert.equal(t.durationSeconds,s.durationSeconds)
   assert.deepEqual(t.stages.map(({id,from,to})=>({id,from,to})),s.script.map(({id,from,to})=>({id,from,to})))
   for(const id of BRIGHT_MIND_PROFILE)for(const when of ['before','after']){
    const f=t.fields.find(f=>f.id==='profile_'+when+'_'+id)
    assert.equal(f.kind,'rating');assert.equal(f.min,0);assert.equal(f.max,10);assert.equal(f.optional,true)
   }
   assert.equal(t.fields.find(f=>f.id==='experience').requiresConsent,'practice_consent')
  }else{
   const id=t.sessionId.startsWith('basic_')?'basic-coaching':t.sessionId.startsWith('dreams_')?'dreams-coaching':'advanced-anti-stress'
   const variant=t.releaseId.endsWith('-relaxed-style')?'relaxed-style':'standard',s=coachFormatScenario(id,t.sessionId,'en',variant)
   assert.equal(t.durationSeconds,s.durationSeconds)
   assert.deepEqual(t.stages.map(({id,from,to})=>({id,from,to})),s.phases.map(({id,from,to})=>({id,from,to})))
   assert.deepEqual(new Set(t.fields.map(f=>f.id)),new Set(s.fields))
   assert.equal(t.fields.find(f=>f.id==='practice_feedback').requiresConsent,'method_consent')
  }
 }
 const heads=authored.filter(e=>e.current).map(e=>head(e.template))
 const allDrafts=[...psychosomaticsDraftTemplates(),...candidates]
 const report=coverage({authored,drafts:allDrafts,heads,validate:validateProtocolTemplate,mutableScope:isIntelligenceScope})
 assert.equal(report.summary['draft-not-admitted'],allDrafts.length)
 const unexpected=coverage({authored,drafts:allDrafts,heads:[...heads,head(candidates[0])],validate:validateProtocolTemplate,mutableScope:isIntelligenceScope})
 assert.equal(unexpected.summary['unexpected-draft-head'],1)
})
