import test from 'node:test'
import assert from 'node:assert/strict'
import {coachFormatCurriculum,coachFormatScenario,coachFormatLandingRows} from '../lib/coaching/coach-format-curriculum.mjs'
import {coachFormatDraftTemplates} from '../lib/coaching/coach-format-draft-templates.mjs'
import {proRelaxArchivedTemplates,proRelaxArchivedScenario} from '../lib/coaching/pro-relax-archived-templates.mjs'
import {resolveCoachFormatDraftTemplate} from '../lib/coaching/coach-format-draft-gate.mjs'
import {createCoachFormatCheckpoint,readCoachFormatCheckpoint,coachFormatCheckpointView} from '../lib/coaching/coach-format-runtime-checkpoint.mjs'
import {PRO_RELAX_RESOURCE_FIELDS} from '../lib/coaching/pro-relax-resource-v3.mjs'
import {publicCoachOffers} from '../lib/coaching/public-coach-offers.mjs'
import {createProRelaxPacing,proRelaxPracticePlan,proRelaxFinishQuestion} from '../lib/coaching/pro-relax-v3-pacing.mjs'
const variants=['standard','relaxed-style'],locales=['ru','en','es']
const binding=(t,locale)=>({accountId:'owner',courseRunId:'run',protocolId:'attempt',programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,scenarioVersion:t.sourceScenarioVersion,locale,coachId:'mira'})
test('32 historical pins resolve without changing 35 current staging scopes',()=>{
 const current=coachFormatDraftTemplates(),archived=proRelaxArchivedTemplates()
 assert.equal(current.length,35);assert.equal(archived.length,32)
 for(const t of archived)for(const locale of locales){
  const b=binding(t,locale)
  assert.deepEqual(resolveCoachFormatDraftTemplate(b),t)
  const s=proRelaxArchivedScenario(b);assert.equal(s.version,t.sourceScenarioVersion)
  assert.equal(s.durationSeconds,t.durationSeconds);assert.equal(s.script.find(p=>p.id==='practice').to-s.script.find(p=>p.id==='practice').from,t.variant==='standard'?480:810)
  assert.equal(t.fields.some(f=>PRO_RELAX_RESOURCE_FIELDS.includes(f.id)),false)
  const cp=createCoachFormatCheckpoint(b)
  assert.deepEqual(readCoachFormatCheckpoint(JSON.parse(JSON.stringify(cp)),b),cp)
  assert.equal(coachFormatCheckpointView(cp,b).courseCompletionVerified,false)
  assert.equal(resolveCoachFormatDraftTemplate({...b,scenarioVersion:'hh-pro-relax-resource-v3'}),null)
 }
})
test('48 localized scenarios: exact titles, fields, phase boundaries, preview and admission parity',()=>{
 const templates=coachFormatDraftTemplates().filter(t=>t.programId==='advanced-anti-stress')
 assert.equal(templates.length,16)
 for(const variant of variants)for(const locale of locales){
  const c=coachFormatCurriculum('advanced-anti-stress',locale,variant)
  const rows=coachFormatLandingRows(c.id,locale),offer=publicCoachOffers(locale).find(p=>p.id===c.id)
  assert.equal(rows.length,8);assert.equal(offer.available,false)
  assert.equal(c.durationSeconds,variant==='standard'?1200:1800)
  const plan=proRelaxPracticePlan(variant),practice=c.phases.find(p=>p.id==='practice')
  assert.equal(plan.at(-1).toMs,(practice.to-practice.from)*1000)
  for(const [i,lesson] of c.lessons.entries()){
   const t=templates.find(t=>t.sessionId===lesson.id&&t.variant===variant)
   const s=coachFormatScenario(c.id,lesson.id,locale,variant)
   assert.equal(rows[i].title,lesson.title);assert.ok(rows[i].description.startsWith(lesson.motif))
   assert.equal(t.title[locale],lesson.title);assert.equal(t.sourceScenarioVersion,s.version)
   assert.equal(s.practice,lesson.practice)
   assert.deepEqual(t.fields.filter(f=>PRO_RELAX_RESOURCE_FIELDS.includes(f.id)).map(f=>f.id),PRO_RELAX_RESOURCE_FIELDS)
   for(const f of t.fields.filter(f=>PRO_RELAX_RESOURCE_FIELDS.includes(f.id)))assert.equal(f.requiresConsent,'method_consent')
   assert.equal(t.fields.find(f=>f.id==='after_rating').pairedWith,'before_rating')
  }
 }
})
test('actual audio drain, monotonic quiet, explicit finish, no timer credit',()=>{
 for(const variant of variants)for(const locale of locales){
  let n=0,permitted=false,review=false
  const p=createProRelaxPacing({variant,locale,now:()=>n,authorized:()=>permitted,reviewed:()=>review})
  const total=proRelaxPracticePlan(variant).at(-1).toMs
  assert.equal(p.begin({remainingMs:total+240000}),null)
  permitted=true
  let cue=p.begin({remainingMs:total+240000});assert.equal(cue.stageId,'orientation')
  n=50000;assert.equal(p.nextCue(),null)
  assert.equal(p.playbackEnded({id:cue.id,final:true,audioPlayed:false}),false)
  assert.equal(p.playbackEnded({id:cue.id,final:true,audioPlayed:true}),true)
  n+=14999;assert.equal(p.nextCue(),null);n++;cue=p.nextCue();assert.ok(cue)
  let contemplation=false
  for(let i=0;i<100;i++){
   n+=1000;assert.equal(p.playbackEnded({id:cue.id,final:true,audioPlayed:true}),true)
   if(cue.kind==='return')break
   const quiet=cue.stageId==='contemplation'?45000:15000
   if(quiet===45000)contemplation=true
   n+=quiet-1;assert.equal(p.nextCue(),null);n++;cue=p.nextCue();assert.ok(cue)
  }
  assert.ok(contemplation);assert.equal(cue.kind,'return')
  n+=60000;p.nextCue()
  assert.equal(p.snapshot().phase,'integration')
  assert.equal(p.finishAnswer({deliveryId:'d',turnId:'a',text:'yes',final:true}),false)
  review=true
  assert.equal(p.finishQuestionDelivered({deliveryId:'d',text:proRelaxFinishQuestion[locale],final:true,audioPlayed:true}),true)
  assert.equal(p.finishAnswer({deliveryId:'d',turnId:'a',text:locale==='ru'?'нет':locale==='es'?'no':'no',final:true}),false)
  assert.equal(p.finishQuestionDelivered({deliveryId:'d2',text:proRelaxFinishQuestion[locale],final:true,audioPlayed:true}),true)
  assert.equal(p.finishAnswer({deliveryId:'d2',turnId:'b',text:locale==='ru'?'да':locale==='es'?'sí':'yes',final:true}),true)
  assert.equal(p.snapshot().courseCompletionVerified,false)
 }
})
test('interruption invalidates pending cue, never resumes from reconnect or silence',()=>{
 let n=0
 const p=createProRelaxPacing({variant:'standard',locale:'ru',now:()=>n,authorized:()=>true,reviewed:()=>true})
 const cue=p.begin({remainingMs:1200000});n=1000;p.interrupt()
 assert.equal(p.playbackEnded({id:cue.id,final:true,audioPlayed:true}),false)
 n+=90000;assert.equal(p.nextCue(),null);assert.equal(p.resume(),null)
 assert.ok(p.resume({freshReadiness:true}))
 const ret=p.stop();assert.equal(ret.kind,'return');assert.equal(p.snapshot().shortened,true)
 assert.equal(p.snapshot().completionConfirmed,false)
})
