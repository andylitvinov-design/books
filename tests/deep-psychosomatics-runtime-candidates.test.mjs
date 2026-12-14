import test from 'node:test'
import assert from 'node:assert/strict'
import {psychosomaticsDraftTemplates} from '../lib/coaching/psychosomatics-draft-templates.mjs'
import {psychosomaticsDirective} from '../lib/coaching/psychosomatics-director.mjs'
import {projectPsychosomaticsReport} from '../lib/coaching/psychosomatics-report.mjs'
import {deepPracticeGuidance} from '../lib/coaching/deep-anti-stress-guidance.mjs'
import {antiStressLiveInstruction,antiStressTimeGuidance,antiStressDirective,MY_GROUND_TEMPLATE_VERSION} from '../lib/coaching/anti-stress-course.mjs'
const ts=psychosomaticsDraftTemplates(),t=ts[0]
const ctx={scenarioVersion:t.schemaVersion,templateVersion:t.templateVersion,coachId:t.coachId,safetyState:'clear',connected:true,sessionConsent:'accepted',elapsedSeconds:430}
test('director uses exact pins, safety and consent; no repetition or premature prior review',()=>{
 const d=p=>psychosomaticsDirective(t.sessionId,{...ctx,...p},'ru')
 assert.equal(d({coachId:'max'}),null)
 assert.equal(d({safetyState:'urgent'}).action,'existing-safety-path')
 assert.equal(d({paused:true}).action,'hold')
 assert.equal(d({practiceConsent:'declined'}).action,'respect-skip')
 assert.equal(d({}).action,'invite-practice-consent')
 assert.equal(d({practiceConsent:'accepted'}).action,'guide-one-cue-and-wait')
 assert.equal(d({practiceConsent:'accepted'}).maxQuestions,0)
 assert.equal(d({practiceConsent:'accepted',practiceStatus:'attempted'}).action,'listen-and-reflect')
 assert.equal(d({elapsedSeconds:900}).action,'gentle-close')
 assert.equal(d({distressIncreased:true}).action,'stop-practice-and-offer-support')
 const i=ts.at(-1),q=p=>psychosomaticsDirective(i.sessionId,{...ctx,coachId:i.coachId,scenarioVersion:i.schemaVersion,templateVersion:i.templateVersion,practiceConsent:'accepted',...p})
 assert.equal(q({priorReviewConsent:'accepted'}).allowPriorReview,false)
 assert.equal(q({priorReviewConsent:'accepted',priorReviewScopeVerified:true}).allowPriorReview,true)
})
const accountId='owner-A',id='run-A'
const run={id,accountId,programId:'psychosomatics',days:ts.map((t,i)=>({sessionId:t.sessionId,coachId:t.coachId,scenarioVersion:t.schemaVersion,templateVersion:t.templateVersion,protocolId:'p'+i,status:i===0?'time_limit':'not_started',reviewRevision:1}))}
const day=run.days[0],binding={accountId,courseRunId:id,sessionId:day.sessionId,coachId:day.coachId,scenarioVersion:day.scenarioVersion,templateVersion:day.templateVersion,protocolId:day.protocolId,targetId:'target-A'}
const row=(fieldId,value,extra={})=>({...binding,fieldId,value,evidenceId:'e-'+fieldId,reviewed:true,status:'confirmed',reviewRevision:1,...extra})
const rows=[row('session_consent','accepted'),row('summary_review','accepted'),row('practice_consent','accepted'),row('practice_status','attempted'),row('target_label','Tension'),row('stress_before',0,{measurementId:'current_discomfort'}),row('stress_after',4,{measurementId:'current_discomfort'}),row('bodyArea','shoulders')]
const data={binding,reviewRevision:1,finalization:{...binding,revision:1},rows}
const report=(sessions=[data],r=run)=>projectPsychosomaticsReport({accountId,run:r,sessions,locale:'ru'})
test('report retains true zero and worsening and refuses mixed owners, targets, stale or duplicate records',()=>{
 const r=report()
 assert.equal(r.finalized,1);assert.equal(r.complete,false);assert.equal(r.sections[0].stress.change,4);assert.equal(r.sections[0].stress.before,0)
 assert.equal(r.sections[0].observations[0].value,'shoulders')
 assert.equal(r.sections[1].stress.before,null)
 assert.equal(report([data,data]).finalized,0)
 assert.equal(report([{...data,finalization:{...data.finalization,revision:2}}]).finalized,0)
 assert.equal(report([{...data,binding:{...binding,accountId:'other'}}]).finalized,0)
 assert.equal(report([{...data,rows:rows.map(x=>x.fieldId==='stress_after'?{...x,targetId:'other'}:x)}]).sections[0].stress.change,null)
 assert.equal(report([{...data,rows:[...rows,row('stress_before',9)]}]).sections[0].stress.before,null)
 assert.equal(report([{...data,rows:rows.filter(x=>x.fieldId!=='summary_review')}]).finalized,0)
 assert.equal(report([{...data,rows:rows.map(x=>x.fieldId==='practice_consent'?{...x,value:'declined'}:x)}]).sections[0].stress.change,null)
 assert.equal(report([data],{...run,accountId:'other'}),null)
 assert.equal(report([data],{...run,days:run.days.map((x,i)=>i===1?{...x,protocolId:day.protocolId}:x)}),null)
})
test('Deep full practice windows use localized cues and exclude mini',()=>{
 for(const locale of ['en','ru','es'])for(const [id,version,time] of [['anti_stress_ground',MY_GROUND_TEMPLATE_VERSION,660],['anti_stress_calm',undefined,360],['anti_stress_resource',undefined,360]]){
  const cue=deepPracticeGuidance(id,locale)
  assert.ok(cue&&antiStressLiveInstruction(id,locale,{version}).includes(cue))
  assert.ok(antiStressTimeGuidance(id,time,locale,{version}).includes(cue))
  assert.ok(antiStressDirective(id,{scenarioVersion:version,safetyState:'clear',connected:true,sessionConsent:'accepted',practiceConsent:'accepted',elapsedSeconds:time},locale).instruction.includes(cue))
 }
 assert.equal(deepPracticeGuidance('anti_stress_mini'),'')
})

test('all ten therapy scenarios prioritize stop, distress and connection before unknown safety or practice',()=>{
 const cases=[
  [{safetyState:undefined,clientRequest:'stop'},'stop-with-support'],
  [{safetyState:'unknown',sessionConsent:'declined'},'stop-with-support'],
  [{safetyState:'unknown',distressIncreased:true},'stop-practice-and-offer-support'],
  [{safetyState:'clear',distressIncreased:true,paused:true},'stop-practice-and-offer-support'],
  [{safetyState:'clear',distressIncreased:true,connected:false},'stop-practice-and-offer-support'],
  [{safetyState:'clear',distressIncreased:true,sessionConsent:undefined,elapsedSeconds:undefined},'stop-practice-and-offer-support'],
  [{safetyState:'unknown',connected:false},'hold'],
  [{safetyState:'unknown',paused:true},'hold'],
  [{safetyState:'unknown'},'assess-safety'],
  [{safetyState:'urgent',clientRequest:'stop'},'existing-safety-path'],
  [{safetyState:'crisis',connected:false},'existing-safety-path']
 ]
 for(const locale of ['ru','en','es']){
  const calls=[
   ...ts.map(t=>p=>psychosomaticsDirective(t.sessionId,{scenarioVersion:t.schemaVersion,templateVersion:t.templateVersion,coachId:t.coachId,safetyState:'clear',connected:true,sessionConsent:'accepted',practiceConsent:'accepted',elapsedSeconds:430,...p},locale)),
   ...[['anti_stress_ground',MY_GROUND_TEMPLATE_VERSION,660],['anti_stress_calm',undefined,360],['anti_stress_resource',undefined,360]].map(([id,version,time])=>p=>antiStressDirective(id,{scenarioVersion:version,safetyState:'clear',connected:true,sessionConsent:'accepted',practiceConsent:'accepted',elapsedSeconds:time,...p},locale))
  ]
  assert.equal(calls.length,10)
  for(const run of calls){
   assert.equal(run({}).action,'guide-one-cue-and-wait')
   for(const [patch,action] of cases){
    const result=run(patch)
    assert.equal(result.action,action)
    assert.equal(result.maxQuestions,action==='assess-safety'?1:0)
    assert.notEqual(result.allowPriorReview,true)
   }
  }
 }
})


test('Deep RESET keeps the chosen symptom, evidence and transfer in live guidance without changing safety gates',()=>{
 const lessons=[
  ['anti_stress_ground',MY_GROUND_TEMPLATE_VERSION,130, /recent manageable episode/,/посильный эпизод/,/episodio reciente manejable/],
  ['anti_stress_calm',undefined,130,/same symptom/,/того же симптома/,/mismo síntoma/],
  ['anti_stress_resource',undefined,130,/upcoming ordinary situation/,/ближайшую обычную ситуацию/,/situación cotidiana próxima/]
 ]
 const locales=['en','ru','es']
 for(const [id,version,elapsedSeconds,...patterns] of lessons){
  for(const [i,locale] of locales.entries()){
   const p=patterns[i],options={version}
   const instruction=antiStressLiveInstruction(id,locale,options)
   assert.match(instruction,p)
   assert.match(instruction, [/client-confirmed answers/,/только подтверждённые ответы клиента/,/respuestas confirmadas de la persona/][i])
   assert.match(antiStressTimeGuidance(id,elapsedSeconds,locale,options),p)
   const ctx={scenarioVersion:version,safetyState:'clear',connected:true,sessionConsent:'accepted',elapsedSeconds}
   const d=antiStressDirective(id,ctx,locale)
   assert.equal(d.maxQuestions,1)
   assert.match(d.instruction,p)
   assert.equal(antiStressDirective(id,{...ctx,distressIncreased:true},locale).maxQuestions,0)
   assert.equal(antiStressDirective(id,{...ctx,paused:true},locale).action,'hold')
   assert.equal(antiStressDirective(id,{...ctx,elapsedSeconds:900},locale).action,'gentle-close')
  }
 }
})
