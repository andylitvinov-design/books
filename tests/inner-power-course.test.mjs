import test from 'node:test'
import assert from 'node:assert/strict'
import {INNER_POWER_SESSIONS,INNER_POWER_PHASES,innerPowerPreview,innerPowerPractice,innerPowerRecord,innerPowerAtlas,innerPowerIndex,readInnerPowerIndex,innerPowerCheckpoint,readInnerPowerCheckpoint,innerPowerAttempts,nextInnerPowerPractice} from '../lib/coaching/inner-power.mjs'
import {getCoachCourseLaunch,coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
test('eight distinct resource motifs and localized preview do not grant AI access',()=>{
 assert.equal(new Set(INNER_POWER_SESSIONS.map(s=>s.id)).size,8)
 assert.equal(INNER_POWER_PHASES.reduce((n,p)=>n+p[1],0),20)
 for(const lang of ['en','ru','es']){
  const p=innerPowerPreview(lang)
  assert.equal(p.price,null);assert.ok(p.priceLabel);assert.equal(p.count,8);assert.equal(p.available,false);assert.equal(p.previewOnly,true)
  assert.ok(p.rows.every(r=>r.title&&r.description&&r.question&&r.result))
  assert.ok(INNER_POWER_SESSIONS.every((_,i)=>innerPowerPractice(lang,i).questions.length===3))
  assert.deepEqual(getCoachCourseLaunch(lang,p.id).course,p)
  assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/inner-power')
  // The owner-approved five-offer catalog does not list historical courses.
  // The direct localized launch and preview contracts above remain mandatory.
  assert.equal(getVisibleCoachPrograms(lang).programs.some(p=>p.id==='inner-power'),false)
 }
})
test('private workbook distinguishes missing scores, stopped attempts and completed practices',()=>{
 const v=innerPowerRecord({sessionId:'meadow',status:'stopped',before:0,after:null,image:'',quality:'',action:''})
 assert.equal(v.before,0);assert.equal(v.after,null)
 assert.equal(innerPowerRecord({...v,after:11}),null)
 const e={id:'a',kind:'note',tags:['inner-power-v1'],text:JSON.stringify(v)}
 assert.equal(innerPowerAtlas([e])[0].status,'stopped')
 assert.equal(innerPowerAtlas([{...e,tags:['other']}])[0],null)
 assert.equal(innerPowerIndex([0,0,0,0,0,0,0,0]),0)
 assert.equal(innerPowerIndex([10,10,10,10,10,10,10,10]),100)
 assert.equal(innerPowerIndex([null,0,0,0,0,0,0,0]),null)
 assert.equal(readInnerPowerIndex({...e,tags:['inner-power-v1','inner-power-index-before'],text:JSON.stringify({v:1,phase:'before',values:Array(8).fill(5)})},'before').length,8)
})

test('private checkpoints preserve step, locale and revision without claiming completion',()=>{
 const value={v:2,sessionId:'tree',locale:'ru',status:'in_progress',step:3,before:0,after:null,image:'Дерево',quality:'',action:''}
 const e={id:'a',revision:3,kind:'note',locale:'ru',tags:['inner-power-v1','inner-power-tree'],text:JSON.stringify(value),updatedAt:'2026-12-04T12:00:00Z'}
 assert.deepEqual(innerPowerCheckpoint(value),value)
 assert.equal(readInnerPowerCheckpoint({...e,locale:'en'}),null)
 assert.equal(readInnerPowerCheckpoint({...e,tags:['inner-power-v1','inner-power-home']}),null)
 assert.equal(innerPowerCheckpoint({...value,status:'completed'}),null)
 assert.equal(innerPowerCheckpoint({...value,step:2,after:4}),null)
 assert.equal(innerPowerAtlas([e])[2],null)
 const attempts=innerPowerAttempts([e],'ru')
 assert.equal(attempts[2].revision,3)
 assert.equal(attempts[2].step,3)
 assert.equal(nextInnerPowerPractice(attempts),2)
 assert.equal(innerPowerAttempts([e],'en')[2],null)
 const stopped={...e,text:JSON.stringify({...value,status:'stopped',step:6}),updatedAt:'2026-12-04T12:01:00Z'}
 assert.equal(innerPowerAttempts([e,stopped],'ru')[2].status,'stopped')
 assert.equal(nextInnerPowerPractice(innerPowerAttempts([stopped],'ru')),0)
})

import {innerPowerPrivateDraftTemplates,INNER_POWER_PERSONA_STYLE} from '../lib/coaching/inner-power-private-draft-templates.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {innerPowerSupportsCoach} from '../lib/coaching/inner-power-persona-style.mjs'
import {LEGACY_PUBLIC_COACH_IDS} from './fixtures/coach-roster-contract.mjs'
test('private authored protocols cover the approved course scope, with consent and review gates',()=>{
 const authored=Object.keys(INNER_POWER_PERSONA_STYLE)
 assert.ok(LEGACY_PUBLIC_COACH_IDS.every(id=>authored.includes(id)))
 assert.ok(authored.every(id=>PUBLIC_COACH_PERSONA_IDS.includes(id)&&innerPowerSupportsCoach(id)))
 const versions=[]
 for(const coach of authored){
  const templates=innerPowerPrivateDraftTemplates(coach)
  assert.equal(templates.length,8)
  for(const p of templates){
   versions.push(p.templateVersion)
   assert.equal(p.coachId,coach)
   assert.equal(p.durationSeconds,1200)
   assert.equal(p.stages.length,8)
   assert.equal(p.stages.at(-1).to,1200)
   assert.equal(p.fields.find(f=>f.id==='image_observation').requiresConsent,'practice_consent')
   assert.equal(p.fields.find(f=>f.id==='resource_after').requiresConsent,'practice_consent')
   assert.equal(p.fields.at(-1).kind,'review')
   assert.ok(p.safety.stop.includes('immediately'))
   assert.ok(p.safety.privacy.includes('free model'))
  }
 }
 assert.equal(new Set(versions).size,authored.length*INNER_POWER_SESSIONS.length)
 for(const coachId of PUBLIC_COACH_PERSONA_IDS.filter(id=>!authored.includes(id))){
  assert.equal(innerPowerSupportsCoach(coachId),false)
  assert.throws(()=>innerPowerPrivateDraftTemplates(coachId),/INNER_POWER_COACH_INVALID/)
  assert.equal(innerPowerCourseBinding({courseId:'inner-power',version:INNER_POWER_COURSE_VERSION,runId:'11111111-1111-4111-8111-111111111111',coachId,locale:'ru'}),null)
 }
 assert.throws(()=>innerPowerPrivateDraftTemplates('unknown'))
})

import {INNER_POWER_COURSE_VERSION,innerPowerCourseBinding,innerPowerBoundSession,innerPowerSessionScenario} from '../lib/coaching/inner-power-session-scenarios.mjs'
import {innerPowerBoundDraftTemplate} from '../lib/coaching/inner-power-private-draft-templates.mjs'
test('one chosen coach and language for the entire eight-session draft enrollment',()=>{
 const input={courseId:'inner-power',version:INNER_POWER_COURSE_VERSION,runId:'11111111-1111-4111-8111-111111111111',coachId:'mira',locale:'ru'}
 const binding=innerPowerCourseBinding(input)
 assert.ok(Object.isFrozen(binding))
 for(const session of INNER_POWER_SESSIONS){
  const scoped=innerPowerBoundSession(binding,session.id,'mira','ru')
  assert.equal(scoped.coachId,'mira');assert.equal(scoped.locale,'ru')
  assert.equal(innerPowerBoundDraftTemplate(binding,session.id,'mira','ru').coachId,'mira')
  assert.equal(innerPowerBoundDraftTemplate(binding,session.id,'max','ru'),null)
  assert.equal(innerPowerBoundDraftTemplate(binding,session.id,'mira','en'),null)
 }
 assert.equal(innerPowerCourseBinding({...input,coachId:'invalid'}),null)
 assert.equal(innerPowerBoundSession(binding,'unknown','mira','ru'),null)
})
test('each motif has a distinct localized objective, continuity, neutral development, fallback, transfer and report result',()=>{
 for(const lang of ['en','ru','es']){
  const scenarios=INNER_POWER_SESSIONS.map(s=>innerPowerSessionScenario(s.id,lang))
  assert.equal(new Set(scenarios.map(s=>s.continuity)).size,8)
  assert.equal(new Set(scenarios.map(s=>s.fallback)).size,8)
  for(const s of scenarios){
   assert.equal(s.dialogue.length,3);assert.equal(new Set(s.dialogue).size,3)
   assert.equal(s.phases.reduce((n,p)=>n+p.minutes,0),20)
   assert.ok(s.objective&&s.offer&&s.resource&&s.transfer&&s.result&&s.rules)
  }
 }
})

import {innerPowerDetailedDialogue,innerPowerMotifFields} from '../lib/coaching/inner-power-dialogue-v3.mjs'
import {innerPowerEvidenceRecord,validateInnerPowerProtocolDraft,innerPowerResumeDecision,innerPowerPublicResumeHint} from '../lib/coaching/inner-power-protocol-v3.mjs'
test('V3 has eight localized phase plans and four unique motif evidence fields per session',()=>{
 const ids=[]
 for(const s of INNER_POWER_SESSIONS){
  const fields=innerPowerMotifFields(s.id)
  assert.equal(fields.length,4)
  ids.push(...fields.map(f=>f.id))
  for(const lang of ['en','ru','es']){
   const plan=innerPowerDetailedDialogue(s.id,lang)
   assert.equal(plan.stages.length,8)
   assert.equal(plan.stages.reduce((n,p)=>n+p.minutes,0),20)
   assert.ok(plan.stages.every(p=>p.say.length&&p.evidence.length))
   assert.ok(plan.fields.every(f=>f.question&&f.clarify))
   assert.ok(plan.branches.stop&&plan.branches.noImage&&plan.branches.unclear&&plan.branches.distress&&plan.branches.resume)
   const template=innerPowerPrivateDraftTemplates('mira').find(p=>p.sessionId===plan.sessionId)
   const defined=new Set(template.fields.map(f=>f.id))
   assert.ok(plan.stages.every(p=>p.evidence.every(id=>defined.has(id))))
   assert.equal(template.dialoguePlan[lang].version,plan.version)
   assert.ok(fields.every(f=>defined.has(f.id)&&f.requiresConsent==='practice_consent'))
  }
 }
 assert.equal(new Set(ids).size,32)
 assert.equal(innerPowerDetailedDialogue('unknown'),null)
})
test('protocol V3 distinguishes candidate, confirmed, missing and declined; rejects cross-run and unauthorized data',()=>{
 const binding=innerPowerCourseBinding({courseId:'inner-power',version:INNER_POWER_COURSE_VERSION,runId:'11111111-1111-4111-8111-111111111111',coachId:'mira',locale:'ru'})
 const t=innerPowerBoundDraftTemplate(binding,'meadow','mira','ru')
 const row=(fieldId,value,status='confirmed')=>({fieldId,locale:'ru',status,value,sourceTurnId:'client-'+fieldId,confirmationTurnId:status==='confirmed'?'confirm-'+fieldId:null})
 const base={protocolId:'22222222-2222-4222-8222-222222222222',revision:1,courseId:binding.courseId,runId:binding.runId,coachId:'mira',locale:'ru',templateVersion:t.templateVersion,sessionId:t.sessionId,stageId:'dialogue',outcome:'in_progress',fields:[row('session_consent',true),row('practice_variant','imagery'),row('practice_consent',true),row('meadow_setting','Трава','candidate'),row('resource_before',0)]}
 const valid=validateInnerPowerProtocolDraft(binding,t,base)
 assert.ok(valid);assert.equal(valid.fields.at(-1).value,0)
 assert.equal(validateInnerPowerProtocolDraft(binding,t,{...base,coachId:'max'}),null)
 assert.equal(validateInnerPowerProtocolDraft(binding,t,{...base,runId:'33333333-3333-4333-8333-333333333333'}),null)
 assert.equal(validateInnerPowerProtocolDraft(binding,t,{...base,fields:base.fields.filter(f=>f.fieldId!=='practice_consent')}),null)
 assert.equal(validateInnerPowerProtocolDraft(binding,t,{...base,fields:base.fields.map(f=>f.fieldId==='practice_variant'?row('practice_variant','declined'):f)}),null)
 assert.equal(validateInnerPowerProtocolDraft(binding,t,{...base,stageId:'return',outcome:'completed'}),null)
 const final={...base,stageId:'return',outcome:'completed',fields:[...base.fields.filter(f=>f.status!=='candidate'),row('practice_status','attempted'),row('summary_review',true)]}
 assert.ok(validateInnerPowerProtocolDraft(binding,t,final))
 assert.equal(validateInnerPowerProtocolDraft(binding,t,{...final,fields:[...final.fields,row('meadow_setting','Трава','candidate')]}),null)
 const stopped=validateInnerPowerProtocolDraft(binding,t,{...base,stageId:'return',outcome:'stopped',fields:[...base.fields,row('practice_status','stopped')]})
 assert.equal(innerPowerResumeDecision(stopped).action,'new_attempt_only')
 assert.equal(innerPowerPublicResumeHint(stopped),null)
 assert.deepEqual(innerPowerPublicResumeHint(valid),{stageId:'dialogue',requiresFreshConsent:true})
 const f=t.fields.find(f=>f.id==='resource_before')
 assert.equal(innerPowerEvidenceRecord(f,row('resource_before',11),'ru'),null)
 assert.equal(innerPowerEvidenceRecord(f,{...row('resource_before',0),confirmationTurnId:null},'ru'),null)
 assert.equal(innerPowerEvidenceRecord(f,{fieldId:'resource_before',locale:'ru',status:'skipped',value:null,sourceTurnId:null,confirmationTurnId:null},'ru').value,null)
})

import {INNER_POWER_ADAPTIVE_VERSION,innerPowerAdaptiveDialogue,innerPowerAdaptiveFields,innerPowerAdaptiveCue} from '../lib/coaching/inner-power-adaptive-v4.mjs'
import {validateInnerPowerProtocolV4,innerPowerProtocolTransition,innerPowerPrivateReport} from '../lib/coaching/inner-power-protocol-v4.mjs'
test('V4 has four specific branches, six motif fields and a sample exchange in each language',()=>{
 const extra=[]
 for(const s of INNER_POWER_SESSIONS){
  const fields=innerPowerAdaptiveFields(s.id);assert.equal(fields.length,2);extra.push(...fields.map(f=>f.id))
  for(const lang of ['en','ru','es']){
   const plan=innerPowerAdaptiveDialogue(s.id,lang)
   const t=innerPowerPrivateDraftTemplates('mira').find(p=>p.sessionId===plan.sessionId)
   assert.equal(plan.version,INNER_POWER_ADAPTIVE_VERSION);assert.equal(plan.phases.length,8)
   assert.equal(plan.branches.length,4);assert.equal(new Set(plan.branches.map(b=>b.kind)).size,4)
   assert.equal(plan.example.illustrativeOnly,true);assert.equal(plan.example.turns.length,4)
   assert.ok(plan.branches.every(b=>b.when&&b.reply&&b.next))
   assert.ok(plan.branches.every(b=>!b.fieldId||t.fields.some(f=>f.id===b.fieldId)))
   assert.ok(fields.every(f=>t.fields.some(x=>x.id===f.id)))
   assert.ok(plan.phases.every(p=>p.evidence.every(id=>t.fields.some(f=>f.id===id))))
   assert.ok(plan.phases.find(p=>p.id==='return').route.mustAsk.includes('return_readiness'))
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{immediateDanger:true}).urgent,true)
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:true,variant:'external_anchor',kind:'no_change'}).kind,'no_change')
   assert.equal(t.adaptiveDialoguePlan[lang].version,plan.version)
   assert.equal(plan.homePractice.optional,true)
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:true,variant:'imagery',kind:'resource_present',stopRequested:true}).action,'stop')
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:true,variant:'imagery',kind:'resource_present',distress:true}).action,'stop')
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:false,variant:'imagery',kind:'resource_present'}).action,'no_practice')
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:true,variant:'external_anchor',kind:'resource_present'}).kind,'external_anchor')
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:true,variant:'imagery',kind:'external_anchor'}).action,'ask_choice')
   assert.equal(innerPowerAdaptiveCue(s.id,lang,{sessionConsent:true,practiceConsent:true,variant:'imagery',needsClarification:true,kind:'resource_present'}).action,'clarify')
  }
 }
 assert.equal(new Set(extra).size,16)
})
test('V4 requires safe completion, validates selected practice mode and rejects stale transitions',()=>{
 const binding=innerPowerCourseBinding({courseId:'inner-power',version:INNER_POWER_COURSE_VERSION,runId:'11111111-1111-4111-8111-111111111111',coachId:'mira',locale:'ru'})
 const t=innerPowerBoundDraftTemplate(binding,'tree','mira','ru')
 const row=(fieldId,value,status='confirmed')=>({fieldId,locale:'ru',status,value,sourceTurnId:'source-'+fieldId,confirmationTurnId:status==='confirmed'?'confirm-'+fieldId:null})
 const base={protocolId:'22222222-2222-4222-8222-222222222222',revision:1,courseId:binding.courseId,runId:binding.runId,coachId:'mira',locale:'ru',templateVersion:t.templateVersion,sessionId:t.sessionId,stageId:'contact',outcome:'in_progress',fields:[row('session_consent',true)]}
 assert.ok(innerPowerProtocolTransition(binding,t,null,base))
 assert.equal(innerPowerProtocolTransition(binding,t,null,{...base,stageId:'dialogue'}),null)
 assert.equal(innerPowerProtocolTransition(binding,t,base,{...base,revision:2,stageId:'dialogue'}),null)
 const paused={...base,outcome:'paused',revision:2}
 assert.ok(innerPowerProtocolTransition(binding,t,base,paused))
 assert.equal(innerPowerProtocolTransition(binding,t,paused,{...base,revision:3}),null)
 assert.ok(innerPowerProtocolTransition(binding,t,paused,{...base,revision:3},{freshConsent:true}))
 const declinedFinal={...paused,revision:3,stageId:'return',outcome:'completed',fields:[...base.fields,row('practice_variant','declined'),row('practice_status','declined'),row('return_readiness',true),row('summary_review',true)]}
 assert.ok(validateInnerPowerProtocolV4(binding,t,declinedFinal))
 assert.equal(innerPowerProtocolTransition(binding,t,paused,declinedFinal,{freshConsent:true}),null)
 const current={...base,stageId:'dialogue',fields:[...base.fields,row('practice_variant','external_anchor'),row('practice_consent',true),row('external_anchor_observation','Стул')]}
 assert.ok(validateInnerPowerProtocolV4(binding,t,current))
 assert.equal(validateInnerPowerProtocolV4(binding,t,{...current,fields:[...current.fields,row('tree_form','Дуб')]}),null)
 assert.equal(validateInnerPowerProtocolV4(binding,t,{...current,fields:[...current.fields,row('tree_support_type','Стул')]}),null)
 const final={...current,stageId:'return',outcome:'completed',fields:[...current.fields,row('practice_status','adapted'),row('return_readiness',true),row('summary_review',true),row('resource_before',0)]}
 assert.ok(validateInnerPowerProtocolV4(binding,t,final))
 assert.equal(validateInnerPowerProtocolV4(binding,t,{...final,fields:final.fields.filter(r=>r.fieldId!=='return_readiness')}),null)
 assert.equal(innerPowerPrivateReport(binding,t,current),null)
 const report=innerPowerPrivateReport(binding,t,final)
 assert.ok(report.fields.some(f=>f.id==='resource_before'&&f.value===0))
 assert.ok(report.fields.every(f=>!Object.hasOwn(f,'sourceTurnId')))
 assert.equal(innerPowerProtocolTransition(binding,t,final,{...final,revision:2}),null)
 const stop={...current,stageId:'return',revision:2,outcome:'stopped',fields:[...current.fields,row('practice_status','stopped')]}
 assert.ok(innerPowerProtocolTransition(binding,t,current,stop))
 assert.equal(innerPowerProtocolTransition(binding,t,stop,{...current,revision:3}),null)
})
