import {ACTIVE_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import './express-deep-rest.test.mjs'
import {DEEP_REST_RELEASE} from '../lib/coaching/express-deep-rest.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import './native-completion-consent.test.mjs'
import {COACH_PROGRAM_TYPES,coachProgramSettings,coachProgramModeInstruction,ANTI_STRESS_PROGRAM_ID,ANTI_STRESS_SESSION_IDS} from '../lib/coaching/coach-program-mode.mjs'
import {ANTI_STRESS_COURSE,antiStressScenario,antiStressTimeGuidance,antiStressLiveInstruction,antiStressProtocolRows,antiStressResult,antiStressDirective,antiStressCourseResult} from '../lib/coaching/anti-stress-course.mjs'
test('program mode is server catalog-owned and old programs retain coaching',()=>{
 assert.deepEqual(COACH_PROGRAM_TYPES,['coaching','therapy'])
 for(const id of [null,'clarity','clarity-three-day','goal','business','business_daybook'])assert.equal(coachProgramSettings(id).type,'coaching')
 assert.equal(coachProgramSettings(ANTI_STRESS_PROGRAM_ID).type,'therapy')
 assert.throws(()=>coachProgramSettings('therapy'))
 assert.match(coachProgramModeInstruction(ANTI_STRESS_PROGRAM_ID),/Safety, consent and client pace override/)
})
test('all three localized scenarios have exact timing and one versioned protocol field registry',()=>{
 assert.equal(ANTI_STRESS_COURSE.durationSeconds,2700)
 for(const id of ANTI_STRESS_SESSION_IDS)for(const locale of ['en','ru','es']){
  const s=antiStressScenario(id,locale)
  assert.equal(s.durationSeconds,900)
  assert.equal(s.minuteDots,15)
  assert.equal(s.programType,'therapy')
  assert.deepEqual(s.stages.map(x=>[x.from,x.to]),[[0,120],[120,240],[240,360],[360,660],[660,780],[780,900]])
  assert.equal(s.fields.length,new Set(s.fields.map(f=>f.id)).size)
  assert.ok(s.fields.every(f=>f.question&&f.label&&s.stages.some(x=>x.id===f.stage)))
  assert.ok(s.fields.some(f=>f.id==='practice_consent'))
  assert.ok(s.fields.some(f=>f.id==='practice_status'))
  for(const n of [0,119,120,239,240,359,360,659,660,779,780,899,900])assert.ok(antiStressTimeGuidance(id,n,locale))
  assert.match(antiStressLiveInstruction(id,locale),/THERAPY-ORIENTED SELF-REGULATION/)
  assert.match(antiStressTimeGuidance(id,900,locale),/No new questions/)
 }
 assert.equal(antiStressScenario('unknown'),null)
})
const id=ANTI_STRESS_SESSION_IDS[0]
const row=(fieldId,value,extra={})=>({fieldId,value,scenarioVersion:antiStressScenario(id).version,reviewed:true,evidenceId:'verified-'+fieldId,status:'confirmed',...extra})
test('results contain only confirmed exact-version rows; absence is not zero or success',()=>{
 const empty=antiStressResult(id)
 assert.deepEqual(empty.stress,{before:null,after:null,change:null,scale:[0,10],selfReported:true})
 assert.equal(empty.practiceStatus,null)
 assert.equal(empty.partial,true)
 const ledger=[row('stress_before',7),row('stress_after',8),row('skill_confidence',0),row('ground_anchor','chair'),row('practice_status','attempted')]
 let result=antiStressResult(id,ledger)
 assert.equal(result.stress.change,1)
 assert.equal(result.confidence,0)
 assert.equal(result.chosenResource,'chair')
 assert.equal(result.practiceStatus,null)
 result=antiStressResult(id,[...ledger,row('practice_consent','accepted')])
 assert.equal(result.practiceStatus,'attempted')
 for(const invalid of [row('stress_before',11),row('stress_before','7'),row('stress_before',7,{reviewed:false}),row('stress_before',7,{scenarioVersion:'other'}),row('stress_before',7,{evidenceId:''})]){
  assert.equal(antiStressResult(id,[invalid]).stress.before,null)
 }
 assert.equal(antiStressResult(id,[row('stress_before',7),row('stress_before',7)]).stress.before,null)
 const skipped=antiStressProtocolRows(id,[row('stress_before',null,{status:'skipped'})]).find(r=>r.fieldId==='stress_before')
 assert.equal(skipped.status,'skipped')
 assert.equal(skipped.value,null)
 assert.equal(antiStressCourseResult({[id]:ledger}).sessions[1].stress.before,null)
})
test('therapy Director gives priority to safety, autonomy and consent over clock',()=>{
 const ctx={safetyState:'clear',sessionConsent:'accepted',practiceConsent:'accepted',elapsedSeconds:360,connected:true}
 const act=extra=>antiStressDirective(id,{...ctx,...extra}).action
 assert.equal(act({safetyState:'crisis',clientRequest:'stop'}),'existing-safety-path')
 assert.equal(act({safetyState:undefined}),'assess-safety')
 assert.equal(act({clientRequest:'stop'}),'stop-with-support')
 assert.equal(act({paused:true}),'hold')
 assert.equal(act({connected:false}),'hold')
 assert.equal(act({sessionConsent:undefined}),'invite-explicit-start')
 assert.equal(act({elapsedSeconds:null}),'hold')
 assert.equal(act({distressIncreased:true}),'stop-practice-and-offer-support')
 assert.equal(act({elapsedSeconds:900}),'gentle-close')
 assert.equal(act({clientRequest:'slow'}),'reflect-and-wait')
 assert.equal(act({practiceConsent:'declined'}),'respect-skip')
 assert.equal(act({practiceConsent:undefined}),'invite-practice-consent')
 assert.equal(act({}),'guide-one-cue-and-wait')
})

test('personal meditation is based on explicitly confirmed tried resource only',()=>{
 const base=[row('practice_consent','accepted'),row('practice_status','attempted'),row('resource_kind','imagery'),row('resource_selected','quiet shore'),row('resource_response','comfortable'),row('meditation_consent','accepted')]
 for(const locale of ['en','ru','es']){
  const m=antiStressResult(id,base,locale).meditation
  assert.equal(m.status,'draft');assert.equal(m.language,locale);assert.match(m.body,/quiet shore/)
  assert.deepEqual(m.sourceFieldIds,['resource_selected'])
  assert.deepEqual(m.gateEvidenceIds,['verified-practice_consent','verified-practice_status','verified-resource_kind','verified-resource_response','verified-meditation_consent'])
 }
 const version='hh-anti-stress-v2-s1-ground-2.0'
 const pinned=base.map(item=>({...item,scenarioVersion:version}))
 for(const language of ['en','ru','es']){
  const guide=antiStressResult(id,pinned,language,{version}).meditation
  assert.equal(guide.body.match(/30/g)?.length,4)
  assert.match(guide.body,/quiet shore/)
  assert.deepEqual(guide.gateEvidenceIds,antiStressResult(id,base,language).meditation.gateEvidenceIds)
  const withoutReuse=pinned.filter(r=>r.fieldId!=='meditation_consent')
  assert.equal(antiStressResult(id,withoutReuse,language,{version}).meditation.body,null)
 }
 assert.equal(antiStressResult(id,base.filter(x=>x.fieldId!=='meditation_consent')).meditation.body,null)
 assert.equal(antiStressResult(id,base.map(r=>r.fieldId==='resource_selected'?{...r,origin:'owner_batch_review',value:'new shore'}:r)).meditation.body,null)
 for(const [field,value] of [['resource_response','uncomfortable'],['practice_status','stopped'],['practice_consent','declined'],['meditation_consent','declined']]){
  assert.equal(antiStressResult(id,base.map(r=>r.fieldId===field?{...r,value}:r)).meditation.body,null)
 }
 assert.equal(antiStressResult(id,[...base,row('resource_selected','duplicate')]).meditation.body,null)
 assert.equal(antiStressResult(id,base.map(r=>r.fieldId==='resource_selected'?{...r,reviewed:false}:r)).meditation.body,null)
 const nonvisual=base.map(r=>r.fieldId==='resource_kind'?{...r,value:'nonvisual'}:r.fieldId==='resource_selected'?{...r,value:'chair contact'}:r)
 assert.match(antiStressResult(id,nonvisual).meditation.body,/chair contact/)
 assert.equal(antiStressResult(ANTI_STRESS_SESSION_IDS[1]).meditation,undefined)
 assert.ok(antiStressScenario(ANTI_STRESS_SESSION_IDS[1]).fields.some(f=>f.id==='calm_steps'))
 assert.ok(antiStressScenario(ANTI_STRESS_SESSION_IDS[2]).fields.some(f=>f.id==='low_energy_option'))
})

test('meditation uses only confirmed optional sensory details, quality and phrase',()=>{
 const base=[row('practice_consent','accepted'),row('practice_status','attempted'),row('resource_kind','imagery'),row('resource_selected','quiet shore'),row('resource_response','comfortable'),row('meditation_consent','accepted'),row('resource_details','warm stone'),row('resource_quality','steadiness'),row('resource_phrase','I can rest',{reviewed:false})]
 const m=antiStressResult(id,base).meditation
 assert.match(m.body,/warm stone/);assert.match(m.body,/steadiness/);assert.ok(!m.body.includes('I can rest'))
 assert.deepEqual(m.sourceFieldIds,['resource_selected','resource_details','resource_quality'])
 assert.deepEqual(m.sourceEvidenceIds,['verified-resource_selected','verified-resource_details','verified-resource_quality'])
})

test('ambiguous shared evidence cannot create a personal meditation',()=>{
 const base=[row('practice_consent','accepted'),row('practice_status','attempted'),row('resource_kind','imagery'),row('resource_selected','quiet shore'),row('resource_response','comfortable'),row('meditation_consent','accepted',{evidenceId:'verified-resource_selected'})]
 assert.equal(antiStressResult(id,base).meditation.body,null)
})

import {antiStressProgressProjection} from '../lib/coaching/anti-stress-progress.mjs'
test('all therapy progress groups and archive rows use the same exact session scenario, never the clock as answer evidence',()=>{
 for(const sessionId of ANTI_STRESS_SESSION_IDS)for(const locale of ['en','ru','es']){
  const s=antiStressScenario(sessionId,locale),selection={runId:'run',protocolId:'protocol',sessionId},binding={programType:'therapy',courseRunId:'run',protocolId:'protocol',sessionId,scenarioVersion:s.version}
  const run={id:'run',programType:'therapy',days:Array.from({length:3},(_,i)=>i===s.number-1?{protocolId:'protocol',sessionId}:{})}
  const make=rows=>({binding,run,reviewRevision:1,protocol:{binding,rows}})
  const empty=antiStressProtocolRows(sessionId,[],locale),unloaded=antiStressProgressProjection({selection,locale,elapsedMs:900000})
  assert.equal(unloaded.minuteDots,15);assert.equal(unloaded.elapsedMinutes,15);assert.equal(unloaded.available,false);assert.ok(unloaded.groups.every(g=>g.tone==='gray'))
  const p=antiStressProgressProjection({selection,locale,data:make(empty),elapsedMs:900000})
  assert.equal(p.groups.length,6);assert.deepEqual(p.groups.map(g=>g.label),s.stages.map(g=>g.label));assert.deepEqual(p.groups.flatMap(g=>g.children.map(f=>f.fieldId)),s.fields.map(f=>f.id));assert.ok(p.groups.every(g=>g.tone==='gray'))
  const ledger=s.fields.map(f=>({fieldId:f.id,scenarioVersion:s.version,reviewed:true,evidenceId:'e-'+f.id,status:'confirmed',value:f.kind==='rating'?0:f.kind==='choice'?f.choices[0]:'A client statement'}))
  const rows=antiStressProtocolRows(sessionId,ledger,locale),complete=antiStressProgressProjection({selection,locale,data:make(rows)})
  assert.ok(complete.groups.slice(1).every(g=>g.tone==='green'));assert.equal(complete.groups[0].tone,'gray');assert.equal(complete.groups.flatMap(g=>g.children).find(r=>r.fieldId==='stress_before').value,0)
  assert.equal(antiStressProgressProjection({selection,locale,data:make([...rows,rows[0]])}),null)
  assert.equal(antiStressProgressProjection({selection,locale,data:{...make(rows),binding:{...binding,protocolId:'other'}}}),null)
  assert.equal(antiStressProgressProjection({selection,locale,data:{...make(rows),reviewRevision:0}}),null)
 }
})

test('therapy contact is confirmed by exact bound server start, not elapsed minutes or answer ledger',()=>{
 for(const sessionId of ANTI_STRESS_SESSION_IDS)for(const locale of ['en','ru','es']){
  const s=antiStressScenario(sessionId,locale),selection={runId:'run',protocolId:'protocol',sessionId};
  const binding={programType:'therapy',courseRunId:'run',protocolId:'protocol',sessionId,scenarioVersion:s.version,time:{status:'active',elapsedSeconds:0,remainingSeconds:900}};
  const run={id:'run',programType:'therapy',revision:1,days:Array.from({length:3},(_,i)=>i===s.number-1?{protocolId:'protocol',sessionId,status:'active',elapsedMs:0}:{})};
  const data={binding,run,reviewRevision:0,protocol:{binding,rows:antiStressProtocolRows(sessionId,[],locale)}};
  const p=antiStressProgressProjection({selection,locale,data});assert.equal(p.groups[0].tone,'green');assert.equal(p.groups[0].confirmed,1);assert.equal(p.elapsedMinutes,0);assert.ok(p.groups.slice(1).every(g=>g.tone==='gray'));
  const forged={...data,protocol:{...data.protocol,binding:{...binding,time:null}}};assert.equal(antiStressProgressProjection({selection,locale,data:forged,elapsedMs:900000}).groups[0].tone,'gray');
  assert.equal(antiStressProgressProjection({selection,locale,elapsedMs:900000}).groups[0].tone,'gray');
 }
})

test('My Ground v2.0 resolves its six localized stages and authored topics by pinned version',()=>{
 const version='hh-anti-stress-v2-s1-ground-2.0'
 const topics=[
  ['name','context','initial_state'],
  ['stress_source','triggers','body_signals','emotions','life_impact','stress_before'],
  ['need','desired_state','personal_meaning','therapy_focus'],
  ['resource_place','sensory_details','resource_symbol','body_anchor','resource_phrase','boundaries'],
  ['practice_selected','practice_consent','practice_experience','practice_response'],
  ['stress_after','insight','meditation','home_practice','next_focus']
 ]
 for(const locale of ['en','ru','es']){
  const scenario=antiStressScenario(id,locale,{version})
  assert.equal(scenario.version,version)
  assert.equal(scenario.minuteDots,15)
  assert.deepEqual(scenario.stages.map(s=>[s.from,s.to]),[[0,120],[120,300],[300,420],[420,660],[660,780],[780,900]])
  assert.deepEqual(scenario.stages.map(s=>[...scenario.fields,...scenario.artifacts].filter(f=>f.stage===s.id&&f.topicId).sort((a,b)=>a.order-b.order).map(f=>f.topicId)),topics)
  assert.equal(scenario.artifacts[0].id,'meditation')
  assert.equal(scenario.artifacts[0].confirmationFieldId,'meditation_consent')
  assert.ok(scenario.fields.every(f=>f.label&&f.question&&scenario.stages.some(s=>s.id===f.stage)))
  assert.equal(new Set(scenario.fields.map(f=>f.id)).size,scenario.fields.length)
 }
 assert.equal(antiStressScenario(id).version,'hh-anti-stress-v2-s1')
 assert.equal(antiStressScenario(id,'en',{version:'unknown'}),null)
 assert.equal(antiStressScenario(ANTI_STRESS_SESSION_IDS[1],'en',{version}),null)
})

test('pinned My Ground rows preserve stable IDs and accept only same-version evidence',()=>{
 const version='hh-anti-stress-v2-s1-ground-2.0'
 const ledger=[row('stress_before',7),row('support_need','enough quiet to rest',{scenarioVersion:version})]
 const rows=antiStressProtocolRows(id,ledger,'en',{version})
 assert.equal(rows.find(r=>r.fieldId==='stress_before').status,'not_explored')
 assert.equal(rows.find(r=>r.fieldId==='support_need').value,'enough quiet to rest')
 assert.equal(rows.find(r=>r.fieldId==='ground_anchor').stage,'resources')
 assert.equal(rows.some(r=>r.fieldId==='meditation'),false)
 assert.match(antiStressLiveInstruction(id,'en',{version}),/My Resources 7–11/)
 const context={scenarioVersion:version,safetyState:'clear',sessionConsent:'accepted',connected:true,elapsedSeconds:360}
 assert.equal(antiStressDirective(id,context).stage,'need')
 assert.equal(antiStressDirective(id,{...context,elapsedSeconds:660,practiceConsent:'declined'}).action,'respect-skip')
})

test('a published Therapy template controls the question shown, spoken and matched to a reviewed turn',async()=>{
 const {MY_GROUND_TEMPLATE_VERSION}=await import('../lib/coaching/anti-stress-course.mjs')
 const {antiStressExactObservedReview,antiStressReviewEcho}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 const locale='ru',version=MY_GROUND_TEMPLATE_VERSION
 const source=antiStressScenario(id,locale,{version})
 const localized=value=>({en:value,ru:value,es:value})
 const template={sessionId:id,templateVersion:'pilot-editor-2',schemaVersion:version,releaseId:'',
  programType:'therapy',durationSeconds:900,minuteDots:15,title:localized(source.title),skill:localized(source.skill),
  practice:localized(source.practice),stages:source.stages.map(stage=>({...stage,label:localized(stage.label)})),
  fields:source.fields.map(field=>({...field,stageId:field.stage,label:localized(field.label),question:localized(field.question)}))}
 const edited='Каким именем вы предпочитаете представляться?'
 template.fields[0].question.ru=edited
 const scenario=antiStressScenario(id,locale,{version,template})
 assert.equal(scenario.templateVersion,'pilot-editor-2')
 assert.equal(scenario.fields[0].question,edited)
 assert.ok(antiStressLiveInstruction(id,locale,{version,template}).includes(edited))
 assert.equal(antiStressProtocolRows(id,[],locale,{version,template})[0].question,edited)
 const projection=antiStressProgressProjection({selection:{sessionId:id,runId:null,protocolId:null,template},locale})
 assert.equal(projection.groups[0].children[0].question,edited)
 assert.equal(antiStressProgressProjection({selection:{sessionId:id,runId:null,protocolId:null,expectedTemplateVersion:'other',template},locale}),null)
 assert.equal(antiStressScenario(ANTI_STRESS_SESSION_IDS[1],locale,{version,template}),null)
 const answer='Имя для обращения — Робин'
 const turns=[['coach',edited],['client',answer],['coach',antiStressReviewEcho(answer,locale)],['client','Да']].map(([role,text],i)=>({
  role,text,kind:'turn',proof:'server_observed_final_turn',turnId:'turn-'+i,atMs:i,courseRunId:'run',protocolId:'protocol',
  segmentId:'segment',connectionId:'connection',coachId:'mira',sessionId:id,scenarioVersion:version}))
 assert.equal(antiStressExactObservedReview({sessionId:id,locale,scenarioVersion:version,template,turns}).fieldId,'name')
 assert.equal(antiStressExactObservedReview({sessionId:id,locale,scenarioVersion:version,turns}),null)
})

test('public native voice uses the selected course protocol roadmap without private data or persistence claims',async()=>{
 const {antiStressNativeSetup,nativeRehearsalProtocolRoadmap}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const {resolveClarityDialogueRelease}=await import('../lib/coaching/clarity-scenario-releases.mjs')
 const {NATIVE_CLARITY_REHEARSAL_RELEASE}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {clarityReleaseScenario}=await import('../lib/coaching/clarity-scenario-releases-content.mjs')
 const {antiStressMiniScenario,MY_GROUND_TEMPLATE_VERSION}=await import('../lib/coaching/anti-stress-course.mjs')
 for(const locale of ['en','ru']){
  for(const courseSessionId of ['clarity_day_1','clarity_day_2','clarity_day_3']){
   const release=resolveClarityDialogueRelease(courseSessionId,NATIVE_CLARITY_REHEARSAL_RELEASE)
   const scenario=clarityReleaseScenario(courseSessionId,release.id,locale)
   const instruction=antiStressNativeSetup({personaId:'merlin',locale,courseSessionId},'clarity').systemInstruction.parts[0].text
   assert.ok(instruction.includes(release.id))
   assert.ok(instruction.includes(scenario.version))
   assert.ok(instruction.includes(nativeRehearsalProtocolRoadmap(scenario)))
   assert.match(instruction,/neutral nonpersonal conversation/)
   assert.match(instruction,/Never.*personal/)
   assert.match(instruction,/Never ask for names, identity, personal circumstances, symptoms, health history, trauma or confidential material/)
   assert.match(instruction,/claim a protocol has been saved/)
  }
  for(const courseSessionId of ['anti_stress_mini',...ANTI_STRESS_SESSION_IDS]){
   const scenario=courseSessionId==='anti_stress_mini'?antiStressMiniScenario(locale):antiStressScenario(courseSessionId,locale,{version:courseSessionId===ANTI_STRESS_SESSION_IDS[0]?MY_GROUND_TEMPLATE_VERSION:undefined})
   const instruction=antiStressNativeSetup({personaId:'merlin',locale,courseSessionId},'anti-stress').systemInstruction.parts[0].text
   assert.ok(instruction.includes(nativeRehearsalProtocolRoadmap(scenario)))
   assert.match(instruction,/neutral nonpersonal conversation/)
   assert.match(instruction,/Never ask for names, identity, personal circumstances, symptoms, health history, trauma or confidential material/)
  }
  const introduction=antiStressNativeSetup({personaId:'merlin',locale,courseSessionId:'acquaintance_public'},'acquaintance').systemInstruction.parts[0].text
  assert.match(introduction,/No personal profile questions or saved result/)
  assert.doesNotMatch(introduction,/What approach could help an imaginary participant|Какой подход мог бы помочь вымышленному участнику/iu)
  assert.ok(introduction.includes(locale==='ru'?'Что вам хотелось бы узнать о моём подходе к коучингу?':'What would you like to know about my coaching approach?'))
 }
 const dayOne=clarityReleaseScenario('clarity_day_1',resolveClarityDialogueRelease('clarity_day_1').id,'ru')
 assert.match(nativeRehearsalProtocolRoadmap(dayOne),/balance: [^|]*balance_review/)
 assert.throws(()=>nativeRehearsalProtocolRoadmap({stages:[{id:'one'}],fields:[{id:'x',stage:'missing'}]}))
 assert.throws(()=>nativeRehearsalProtocolRoadmap({stages:[{id:'one'}],fields:[{id:'x',stage:'one'},{id:'x',stage:'one'}]}))
})

test('all eight Free rehearsal formats capture only exact completed fictional example answers',async()=>{
 const {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,createNativeRehearsalCapture,nativeRehearsalCaptureInstruction,nativeRehearsalJournalDraft,nativeRehearsalStageRail}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {antiStressNativeSetup}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const id='00000000-0000-4000-8000-000000000101'
 for(const locale of ['ru','en'])for(const [program,courseSessionId] of [['acquaintance','acquaintance_public'],['anti-stress','anti_stress_mini'],...ANTI_STRESS_SESSION_IDS.map(x=>['anti-stress',x]),...['clarity_day_1','clarity_day_2','clarity_day_3'].map(x=>['clarity',x])]){
  const spec=nativeRehearsalProtocolSpec(program,courseSessionId,locale)
  assert.ok(spec.stages.length>0);assert.ok(spec.fields.every(f=>spec.stages.some(s=>s.id===f.stage)))
  assert.ok(spec.fields.every(f=>!/^For the fictional example only:|^Только для вымышленного примера:/i.test(f.question)))
  if(program==='acquaintance'||program==='clarity')for(const field of spec.fields)assert.doesNotMatch(field.question,/participant|участник|вымышленн|imaginary|fictional/iu)
  if(program==='clarity')assert.equal(spec.stages.length,6)
  const initialRail=nativeRehearsalStageRail(spec,null)
  assert.equal(initialRail.position,1);assert.equal(initialRail.recorded,0);assert.ok(initialRail.rows.every(row=>row.tone==='gray'&&row.confirmed===0))
  const field=spec.fields[0],answer=field.kind==='rating'?'4':locale==='ru'?'Тихий сад':'A quiet garden'
  const capture=createNativeRehearsalCapture(id,spec)
  const prompt=antiStressNativeSetup({personaId:'merlin',locale,courseSessionId},program).systemInstruction.parts[0].text
  assert.ok(prompt.includes(nativeRehearsalCaptureInstruction(courseSessionId==='anti_stress_mini'?nativeRuntimeScenarioSpec(program,courseSessionId,locale,{relaxPreferences:true,personaId:'merlin',compactExpress:true}):spec)))
  assert.ok(spec.fields.every(f=>!f.id.includes('consent')&&f.id!=='name'))
  assert.equal(capture.observe({outputTranscription:{text:field.question},turnComplete:true},1),null)
  assert.equal(capture.stageId(),field.stage)
  assert.equal(capture.observe({inputTranscription:{text:answer}},2),null)
  const shot=capture.observe({turnComplete:true},3)
  assert.equal(shot.rows.length,1);assert.equal(shot.rows[0].value,answer)
  assert.equal(shot.rows[0].status,'candidate')
  const rail=nativeRehearsalStageRail(spec,shot,capture.stageId())
  assert.equal(rail.recorded,1);assert.equal(rail.rows[rail.position-1].id,field.stage)
  assert.equal(rail.rows[rail.position-1].tone,'yellow');assert.ok(rail.rows.every(row=>row.confirmed===0&&row.tone!=='green'))
  assert.equal(nativeRehearsalStageRail(spec,{...shot,courseSessionId:'different'}).recorded,0)
  const note=nativeRehearsalJournalDraft(shot,{timezone:'America/Toronto',localDay:'2026-12-02'})
  assert.equal(note.goalId,null);assert.deepEqual(note.tags,['native-practice','fictional',courseSessionId])
  assert.ok(note.text.includes(answer));assert.ok(note.text.includes(courseSessionId));assert.ok(!note.text.includes('confirmed'))
  assert.throws(()=>nativeRehearsalJournalDraft(shot,{exclude:[field.id]}))
  capture.observe({outputTranscription:{text:field.question},turnComplete:true},4)
  capture.resetBoundary()
  assert.equal(capture.observe({inputTranscription:{text:'Unrelated example'},turnComplete:true},5),null)
  assert.equal(capture.snapshot().rows[0].value,answer)
 }
})
test('rehearsal capture rejects interruptions, personal-looking identifiers, bare affirmations and invalid ratings',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','en'),capture=createNativeRehearsalCapture('fixture',spec)
 const field=spec.fields.find(f=>f.kind==='rating'),textField=spec.fields.find(f=>f.kind==='text')
 const ask=f=>capture.observe({outputTranscription:{text:f.question},turnComplete:true},1)
 for(const [f,a] of [[field,'11'],[field,'Yes'],[textField,'test@example.com'],[textField,'Repeat'],[textField,'What?']]){
  ask(f);assert.equal(capture.observe({inputTranscription:{text:a},turnComplete:true},2),null)
 }
 ask(textField);assert.equal(capture.observe({inputTranscription:{text:'unfinished'},interrupted:true,turnComplete:true},2),null)
 assert.equal(capture.snapshot().rows.length,0)
 ask(textField);assert.equal(capture.observe({inputTranscription:{text:'Skip'},turnComplete:true},3).rows[0].status,'skipped')
 assert.throws(()=>nativeRehearsalProtocolSpec('clarity','anti_stress_mini','en'))
})


test('native voice reuses one minute dot per authored budget, independently of stage evidence',async()=>{
 const {coachMinuteRuler}=await import('../lib/coaching/session-timebox.mjs')
 for(const seconds of [180,900,1200]){
  assert.deepEqual(coachMinuteRuler(0,seconds),{total:seconds/60,completed:0})
  assert.deepEqual(coachMinuteRuler(119,seconds),{total:seconds/60,completed:1})
  assert.deepEqual(coachMinuteRuler(seconds,seconds),{total:seconds/60,completed:seconds/60})
 }
})

test('native rehearsal binds a single final authored question after natural reflection, not stale or ambiguous captions',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,matchNativeRehearsalQuestion}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const [program,sessionId] of [['anti-stress','anti_stress_mini'],['clarity','clarity_day_1'],['acquaintance','acquaintance_public']]){
  const spec=nativeRehearsalProtocolSpec(program,sessionId,locale)
  const field=spec.fields.find(f=>f.kind==='text'&&f.question.endsWith('?'))
  assert.ok(field)
  const reflection=locale==='ru'?'Понятно. ':'I understand. '
  const answer=locale==='ru'?'Тихий сад':'A quiet garden'
  assert.equal(matchNativeRehearsalQuestion(spec,field.question)?.id,field.id)
  assert.equal(matchNativeRehearsalQuestion(spec,reflection+field.question)?.id,field.id)
  const noMark=reflection+field.question.replace(/\?$/u,'')
  assert.equal(matchNativeRehearsalQuestion(spec,noMark)?.id,field.id)
  assert.equal(matchNativeRehearsalQuestion(spec,'Another question? '+field.question.replace(/\?$/u,'')),null)
  assert.equal(matchNativeRehearsalQuestion({...spec,fields:[{...field,id:'resume_readiness'}]},noMark),null)
  const noMarkCapture=createNativeRehearsalCapture('missing-punctuation',spec)
  noMarkCapture.observe({outputTranscription:{text:noMark},turnComplete:true},1)
  assert.equal(noMarkCapture.observe({inputTranscription:{text:answer},turnComplete:true},2)?.rows[0]?.value,answer)
  assert.equal(matchNativeRehearsalQuestion(spec,'Another question? '+field.question),null)
  assert.equal(matchNativeRehearsalQuestion(spec,field.question+' What else?'),null)
  assert.equal(matchNativeRehearsalQuestion(spec,'"Example." '+field.question),null)
  const capture=createNativeRehearsalCapture('fixture',spec)
  const ask=()=>capture.observe({outputTranscription:{text:reflection+field.question},turnComplete:true},1)
  const reply=text=>capture.observe({inputTranscription:{text},turnComplete:true},2)
  ask();assert.equal(reply(answer).rows[0].value,answer)
  ask();capture.observe({turnComplete:true},2)
  assert.equal(reply('Unrelated example'),null)
  assert.equal(capture.snapshot().rows[0].value,answer)
  ask();capture.observe({inputTranscription:{text:'x'.repeat(8001)},turnComplete:true},2)
  assert.equal(reply('Unrelated example'),null)
  assert.equal(capture.snapshot().rows[0].value,answer)
  ask();capture.observe({interrupted:true,turnComplete:true},2)
  assert.equal(reply('Unrelated example'),null)
  ask();capture.resetBoundary();assert.equal(reply('Unrelated example'),null)
 }
})


test('guided native voice uses four independent runtime windows without rewriting protocol editions',async()=>{
 const {antiStressGuidedVoicePlan,antiStressGuidedVoiceStage,antiStressGuidedVoiceInstruction}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 const {antiStressMiniScenario,MY_GROUND_TEMPLATE_VERSION}=await import('../lib/coaching/anti-stress-course.mjs')
 const {antiStressNativeSetup}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const {nativeRehearsalProtocolSpec,nativeRehearsalStageRail}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['en','ru'])for(const sessionId of ['anti_stress_mini',...ANTI_STRESS_SESSION_IDS]){
  const scenario=sessionId==='anti_stress_mini'?antiStressMiniScenario(locale):antiStressScenario(sessionId,locale,{version:sessionId===ANTI_STRESS_SESSION_IDS[0]?MY_GROUND_TEMPLATE_VERSION:undefined})
  const original=JSON.stringify(scenario),plan=antiStressGuidedVoicePlan(scenario),practice=plan.stages.find(s=>s.id===plan.practiceStage)
  assert.equal(JSON.stringify(scenario),original)
  assert.equal(plan.stages.length,6);assert.equal(plan.stages[0].from,0);assert.equal(plan.stages.at(-1).to,scenario.durationSeconds)
  assert.ok(plan.stages.every((s,i)=>s.to>s.from&&(i===0||s.from===plan.stages[i-1].to)))
  assert.equal(practice.to-practice.from,sessionId==='anti_stress_mini'?45:240)
  assert.equal(antiStressGuidedVoiceStage(plan,practice.from),practice.id)
  assert.equal(antiStressGuidedVoiceStage(plan,practice.to),plan.stages[plan.stages.indexOf(practice)+1].id)
  const spec=nativeRehearsalProtocolSpec('anti-stress',sessionId,locale)
  const rail=nativeRehearsalStageRail(spec,null,null,practice.from)
  assert.equal(rail.rows[rail.position-1].id,practice.id)
  assert.ok(rail.rows.every(r=>r.confirmed===0&&r.tone==='gray'))
  const prompt=antiStressNativeSetup({personaId:'merlin',locale,courseSessionId:sessionId},'anti-stress').systemInstruction.parts[0].text
  assert.ok(prompt.includes(antiStressGuidedVoiceInstruction(scenario,locale,'merlin',{deepRest:sessionId==='anti_stress_mini',...(sessionId==='anti_stress_mini'?{releaseId:ACTIVE_EXPRESS_SCENARIO_RELEASE}:{})})))
  if(sessionId==='anti_stress_mini'){
   assert.notEqual(antiStressGuidedVoiceInstruction(scenario,locale,'merlin'),antiStressGuidedVoiceInstruction(scenario,locale,'mira'))
   assert.match(prompt,/open-awareness/)
   assert.match(prompt,/MANDATORY RELAX CHAT TURN ORDER/)
  }else assert.equal(antiStressGuidedVoiceInstruction(scenario,locale,'merlin'),antiStressGuidedVoiceInstruction(scenario,locale))
  assert.match(prompt,/not a description/);assert.match(prompt,/no practice on silence or refusal/)
 }
})
test('native practice pacing requires exact permission, real completed output and playback, and cancels on speech',async()=>{
 const {createAntiStressGuidedVoicePacer}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 const p=createAntiStressGuidedVoicePacer('anti_stress_ground','en')
 const invite='Would you like me to guide this general practice now?'
 const offer=()=>{p.noteAudio();p.playbackStart();p.observe({outputTranscription:{text:invite},turnComplete:true},1000,540);p.playbackEnd(1500)}
 const accept=(answer='Yes')=>{
  p.observe({inputTranscription:{text:answer}},2000,541)
  p.noteAudio();p.playbackStart()
  p.observe({outputTranscription:{text:'Notice the chair.'},turnComplete:true},3000,542)
 }
 assert.equal(p.nextCue(30000,550),null)
 offer();accept('No');p.playbackEnd(5000);assert.equal(p.nextCue(35000,574),null)
 p.reset();offer();accept();assert.equal(p.nextCue(35000,574),null)
 p.playbackEnd(5000);assert.equal(p.nextCue(30000,569),null)
 const cue=p.nextCue(31000,570);assert.match(cue.realtimeInput.text,/NOT HUMAN SPEECH OR CONSENT/)
 assert.equal(p.nextCue(32000,571),null)
 p.noteAudio();p.playbackStart();p.observe({outputTranscription:{text:'Stay with the chair.'},turnComplete:true},33000,572);p.playbackEnd(35000)
 p.cancelActive();assert.equal(p.nextCue(65000,604),null)
 p.reset();offer();accept();p.playbackEnd(5000)
 p.observe({interrupted:true},6000,545);assert.equal(p.nextCue(35000,574),null)
 p.reset();offer();accept();p.playbackEnd(5000);
 // A missed practice deadline must return gently while the admitted session still has time.
 const lateReturn=p.nextCue(242000,780);assert.match(lateReturn.realtimeInput.text,/return-to-the-room cue/);assert.equal(p.nextCue(243000,781),null)
 p.reset();offer();accept();p.playbackEnd(5000);assert.equal(p.nextCue(355000,895),null)
 p.reset();offer();p.observe({inputTranscription:{text:'Yes'},turnComplete:true},2000,541);assert.equal(p.nextCue(50000,588),null)
})


test('Relax Chat opens naturally in the selected language and keeps sample protocol separate from the real check-in',async()=>{
 const {antiStressNativeSetup}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const {nativeRehearsalProtocolSpec,matchNativeRehearsalQuestion,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en']){
  const selection={personaId:'merlin',locale,courseSessionId:'anti_stress_mini'}
  const instruction=antiStressNativeSetup(selection,'anti-stress').systemInstruction.parts[0].text
  const {nativeRuntimeScenarioSpec}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
  const current=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'merlin',compactExpress:true})
  const question=id=>current.fields.find(f=>f.id===id).question
  const greeting=question('opening_preference'),focus=question('neutral_anchor')
  for(const wording of [question('start_permission'),greeting,current.fields.find(f=>f.id==='practice_permission').singlePracticeInvitation])assert.ok(instruction.includes(wording))
  assert.ok(!instruction.includes(focus));assert.ok(!instruction.includes(question('practice_permission')))
  assert.match(instruction,/Wait for every actual reply/);assert.match(instruction,/clarify once/i)
  assert.match(instruction,/Do not start a sample unless explicitly requested/)
  assert.match(instruction,/Never solicit real personal details/)
  assert.match(instruction,/no practice on silence or refusal/)
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale)
  assert.equal(spec.voicePlan.durationSeconds,180);assert.equal(spec.stages.length,6)
  assert.ok(spec.fields.every(f=>!/^For the fictional example only:|^Только для вымышленного примера:/i.test(f.question)))
  assert.equal(matchNativeRehearsalQuestion(spec,greeting),null);assert.equal(matchNativeRehearsalQuestion(spec,focus),null)
  const capture=createNativeRehearsalCapture('fixture',spec)
  for(const question of [greeting,focus]){
   capture.observe({outputTranscription:{text:question},turnComplete:true},1)
   assert.equal(capture.observe({inputTranscription:{text:locale==='ru'?'Хочется отдохнуть':'I would like to rest'},turnComplete:true},2),null)
  }
  assert.equal(capture.snapshot().rows.length,0)
  const field=spec.fields[0];assert.equal(matchNativeRehearsalQuestion(spec,field.question)?.id,field.id)
  const other=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale)
  assert.ok(other.fields.every(f=>!/^For the fictional example only:|^Только для вымышленного примера:/i.test(f.question)))
  assert.equal(other.fields.find(f=>f.id==='impact')?.question,locale==='ru'?'Как такая ситуация может отражаться на повседневной жизни в целом?':'What might this situation change in everyday life in general?')
  assert.equal(matchNativeRehearsalQuestion(other,locale==='ru'?'Как это отражается на повседневной жизни участника?':'How does this affect the participant’s everyday life?')?.id,'impact')
  assert.equal(matchNativeRehearsalQuestion(other,locale==='ru'?'Как это отражается на вашей повседневной жизни?':'How does this affect your everyday life?'),null)
 }
})


test('Relax Chat requires ordered actual neutral answers before automatic meditation pacing',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalStageRail,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createAntiStressGuidedVoicePacer}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true}),c=createNativeRehearsalCapture('fixture',spec),f=spec.fields
  let at=1000
  const ask=i=>c.observe({outputTranscription:{text:f[i].question},turnComplete:true},at++)
  const reply=s=>c.observe({inputTranscription:{text:s},turnComplete:true},at++)
  assert.equal(f.length,6);assert.equal(c.stageId(),'contact')
  ask(3);assert.equal(c.canPractice(),false);assert.equal(reply(f[3].options[0].value),null);assert.equal(c.snapshot().rows.length,0)
  ask(3);assert.match(c.nextCorrection().realtimeInput.text,/NOT HUMAN SPEECH OR CONSENT/);assert.equal(c.nextCorrection(),null)
  ask(0);assert.equal(reply('test@example.com'),null)
  ask(0);assert.ok(reply(f[0].options[0].value));ask(2);assert.equal(reply(f[2].options[0].value),null)
  assert.equal(nativeRehearsalStageRail(spec,c.snapshot(),c.stageId(),145).position,2)
  ask(1);assert.ok(reply(f[1].options[0].value));ask(2);assert.ok(reply(f[2].options[0].value));ask(3);assert.equal(c.canPractice(),false)
  const pacer=createAntiStressGuidedVoicePacer('anti_stress_mini',locale,{canStart:()=>c.canPractice()})
  pacer.noteAudio();pacer.playbackStart();pacer.observe({outputTranscription:{text:f[3].question},turnComplete:true},10000,105);pacer.playbackEnd(11000)
  reply(f[3].options[0].value);assert.equal(c.canPractice(),true)
  pacer.observe({inputTranscription:{text:f[3].options[0].value},turnComplete:true},12000,107)
  pacer.noteAudio();pacer.playbackStart();pacer.observe({outputTranscription:{text:'Cue'},turnComplete:true},13000,108);pacer.playbackEnd(14000)
  assert.ok(pacer.nextCue(29000,124))
  ask(4);assert.ok(reply(f[4].options[0].value));ask(5);assert.ok(reply(f[5].options[0].value));assert.equal(c.snapshot().rows.length,6);assert.equal(c.canPractice(),false)
  const note=nativeRehearsalJournalDraft(c.snapshot(),{timezone:'America/Toronto',localDay:'2026-12-03'})
  assert.deepEqual(note.tags,['native-practice','relax-preferences','anti_stress_mini']);assert.ok(!note.text.includes('test@example.com'))
  assert.throws(()=>nativeRehearsalJournalDraft({...c.snapshot(),rows:[{...c.snapshot().rows[0],value:'test@example.com'}]},{timezone:'America/Toronto',localDay:'2026-12-03'}))
  const blocked=createAntiStressGuidedVoicePacer('anti_stress_mini',locale,{canStart:()=>false})
  blocked.noteAudio();blocked.observe({outputTranscription:{text:f[3].question},turnComplete:true},1000,105);blocked.observe({inputTranscription:{text:f[3].options[0].value},turnComplete:true},2000,106);blocked.noteAudio();blocked.observe({outputTranscription:{text:'Cue'},turnComplete:true},3000,107);blocked.playbackEnd(5000)
  assert.equal(blocked.nextCue(25000,128),null)
 }
})


test('explicitly reviewed fictional answers autosave serially to the same Daybook record with exact retry',async()=>{
 const {createNativeReviewedAutosave}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {nativeRehearsalProtocolSpec}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en'),id='00000000-0000-4000-8000-000000000101'
 const [a,b]=spec.fields.filter(field=>field.kind==='text'),one={fieldId:a.id,label:a.label,value:'A quiet garden',status:'candidate'},two={fieldId:b.id,label:b.label,value:'A neutral example',status:'candidate'}
 const snapshot={id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId,rows:[one,two]}
 const writes=[];let fail=true
 const queue=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'America/Toronto',localDay:'2026-12-03',save:async draft=>{writes.push(draft);if(fail){fail=false;throw Error('lost ACK')}return {id,revision:draft.revision+1}}})
 assert.equal(queue.approve({...snapshot,id:'different'},a.id,one.value,one.status),false)
 assert.equal(queue.approve(snapshot,a.id,'different',one.status),false)
 assert.equal(queue.approve({...snapshot,rows:[{...one,value:'test@example.com'}]},a.id,'test@example.com',one.status),false)
 assert.equal(queue.approve({...snapshot,rows:[{...one,value:'Maybe'}]},a.id,'Maybe',one.status),false)
 assert.equal(queue.approve(snapshot,a.id,one.value,one.status),true)
 assert.equal(await queue.flush(),false);assert.equal(queue.status().state,'error');assert.equal(writes.length,1)
 assert.equal(queue.approve(snapshot,b.id,two.value,two.status),true)
 assert.equal(await queue.flush(),true);assert.deepEqual(writes[0],writes[1]);assert.equal(writes[2].revision,1);assert.equal(queue.status().revision,2)
 assert.ok(!writes[0].text.includes(two.value));assert.ok(writes[2].text.includes(one.value)&&writes[2].text.includes(two.value))
 assert.equal(queue.status().saved.length,2);queue.close();assert.equal(queue.approve(snapshot,a.id,one.value,one.status),false)
})

test('reviewed Relax choices autosave only the canonical answer and preserve the preference mode',async()=>{
 const {nativeRehearsalProtocolSpec,nativeRehearsalReviewedRow}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true}),field=spec.fields[0]
  const row={fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}
  const writes=[];const id='relax-autosave-fixture'
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:'fixture-owner',spec,timezone:'America/Toronto',localDay:'2026-12-03',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}})
  const snap={id,program:spec.program,courseSessionId:spec.courseSessionId,locale,version:spec.version,mode:spec.mode,rows:[row]}
  assert.equal(nativeRehearsalReviewedRow(spec,{...row,value:'arbitrary private detail'}),null)
  assert.equal(controller.approve({...snap,mode:undefined},field.id,row.value,row.status),false)
  assert.equal(controller.approve(snap,field.id,row.value,row.status),true)
  assert.equal(await controller.flush(),true)
  assert.equal(writes.length,1);assert.deepEqual(writes[0].tags,['native-practice','relax-preferences','anti_stress_mini'])
  assert.equal(controller.status().state,'saved');controller.close()
 }
})

test('Express Relax uses seven coach-specific closed protocols and persists only reviewed diary choices',async()=>{
 const {EXPRESS_RELAX_LESSONS,expressRelaxJournalProgress}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {antiStressNativeSetup}=await import('../lib/coaching/anti-stress-free-native.mjs')
 for(const locale of ['ru','en']){
  const questions=new Set(),entries=[]
  for(const lesson of EXPRESS_RELAX_LESSONS){
   const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId})
   assert.equal(spec.coachId,lesson.coachId);assert.equal(spec.fields.length,8)
   questions.add(spec.fields.find(f=>f.id==='neutral_anchor').question)
   assert.ok(antiStressNativeSetup({personaId:lesson.coachId,locale,courseSessionId:'anti_stress_mini',scenarioReleaseId:DEEP_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text.includes(spec.fields[0].question))
   const capture=createNativeRehearsalCapture('fixture-'+lesson.coachId,spec);let at=100
   for(const field of spec.fields){capture.observe({outputTranscription:{text:field.question},turnComplete:true},at++);assert.ok(capture.observe({inputTranscription:{text:field.options[0].value},turnComplete:true},at++))}
   const snapshot=capture.snapshot();assert.equal(snapshot.coachId,lesson.coachId)
   const draft=nativeRehearsalJournalDraft(snapshot,{timezone:'America/Toronto',localDay:'2026-12-03'})
   assert.ok(draft.tags.includes(lesson.id));assert.ok(draft.tags.includes('express-relax-reviewed'))
   entries.push({...draft,revision:1,updatedAt:'2026-12-03T12:00:00Z'})
   const partial=nativeRehearsalJournalDraft({...snapshot,rows:snapshot.rows.filter(row=>row.fieldId!=='practice_feedback')},{timezone:'America/Toronto',localDay:'2026-12-03'})
   assert.ok(!partial.tags.includes('express-relax-reviewed'))
   assert.throws(()=>nativeRehearsalJournalDraft({...snapshot,rows:[{...snapshot.rows[2],value:'private free text'}]},{timezone:'America/Toronto',localDay:'2026-12-03'}))
  }
  assert.equal(questions.size,7)
  assert.equal(expressRelaxJournalProgress([...entries,entries[0]],{complete:true}).count,7)
  assert.equal(expressRelaxJournalProgress(entries.slice(0,3)).count,3)
  assert.equal(expressRelaxJournalProgress(entries.slice(0,3)).complete,false)
 }
})

test('explicit local tension ratings normalize words and share one verified Relax journal record',async()=>{
 const {parseTensionRating,suggestTensionRating,tensionChange}=await import('../lib/coaching/relax-tension-rating.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 assert.equal(parseTensionRating('семь из десяти','ru'),7);assert.equal(parseTensionRating('seven out of ten','en'),7);assert.equal(parseTensionRating('cero','es'),0)
 for(const [locale,value,expected] of [['ru','ну, семь баллов из десяти',7],['en','well, seven points out of ten',7],['es','pues, siete puntos de diez',7],['ru','ноль',0],['en','ten',10]])assert.equal(parseTensionRating(value,locale),expected)
 for(const x of ['сильное напряжение','7 или 8','11','-1','7.5','не знаю','7?','«семь»'])assert.equal(parseTensionRating(x,'ru'),null)
 assert.equal(suggestTensionRating('сильное напряжение','ru'),8);assert.equal(tensionChange(7,3),-4);assert.equal(tensionChange(null,0),null)
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'merlin'}),id='rating-fixture'
 const snapshot=createNativeRehearsalCapture(id,spec).snapshot(),writes=[]
 const queue=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'America/Toronto',localDay:'2026-12-03',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}})
 assert.equal(queue.setTension({...snapshot,coachId:'mira'},'before',7,'body'),false);assert.equal(queue.setTension(snapshot,'before',11,'body'),false)
 assert.equal(queue.setTension(snapshot,'before',7,'body'),true);assert.equal(await queue.flush(),true)
 assert.match(writes[0].text,/Напряжение до: 7\/10/);assert.doesNotMatch(writes[0].text,/Напряжение после:/)
 assert.equal(queue.setTension(snapshot,'after',0,'body'),true);assert.equal(await queue.flush(),true)
 assert.equal(writes[1].id,id);assert.equal(writes[1].revision,1);assert.match(writes[1].text,/Напряжение после: 0\/10/);assert.deepEqual(queue.status().savedTension,{before:7,after:0})
 assert.ok(!writes[1].tags.includes('express-relax-reviewed'));queue.close()
})


test('saved Relax rating summaries read only same-attempt canonical scores and reject missing or ambiguous values',async()=>{
 const {readRelaxTensionNote}=await import('../lib/coaching/relax-tension-rating.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira'})
  const snapshot=createNativeRehearsalCapture('fixture',spec).snapshot()
  const draft=nativeRehearsalJournalDraft({...snapshot,tension:{before:8,after:0}},{timezone:'America/Toronto',localDay:'2026-12-03'})
  assert.deepEqual(readRelaxTensionNote(draft),{before:8,after:0})
  const partial=nativeRehearsalJournalDraft({...snapshot,tension:{before:8,after:null}},{timezone:'America/Toronto',localDay:'2026-12-03'})
  assert.deepEqual(readRelaxTensionNote(partial),{before:8,after:null})
  assert.equal(readRelaxTensionNote({...draft,tags:[]}),null)
  assert.equal(readRelaxTensionNote({...draft,text:draft.text+'\n\n'+(locale==='ru'?'Напряжение до: ':'Tension before: ')+'3/10'}).before,null)
 }
})


test('each Express coach requires separate real readiness and practice permission',async()=>{
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId})
  const c=createNativeRehearsalCapture('gate-fixture',spec);let at=1000
  const ask=(capture,field)=>capture.observe({outputTranscription:{text:field.question},turnComplete:true},at++)
  const reply=(capture,answer)=>capture.observe({inputTranscription:{text:answer},turnComplete:true},at++)
  const f=spec.fields,yes=f[0].options[0].value,no=f[0].options[1].value
  ask(c,f[1]);assert.equal(reply(c,f[1].options[0].value),null);assert.equal(c.canPractice(),false)
  ask(c,f[0]);assert.equal(reply(c,locale==='ru'?'не уверен':'not sure'),null);assert.equal(c.canPractice(),false)
  ask(c,f[0]);assert.ok(reply(c,yes));assert.equal(c.canPractice(),false)
  for(const field of f.slice(1,5)){ask(c,field);assert.ok(reply(c,field.options[0].value))}
  ask(c,f[5]);assert.equal(c.canPractice(),false);assert.ok(reply(c,locale==='ru'?'Да, готов':'Yes, I am ready'));assert.equal(c.canPractice(),true)
  const declined=createNativeRehearsalCapture('declined-fixture',spec)
  ask(declined,f[0]);assert.ok(reply(declined,no));ask(declined,f[1]);assert.equal(reply(declined,f[1].options[0].value),null);assert.equal(declined.canPractice(),false)
 }
})


import './express-relax.test.mjs'


test('Express durable checkpoint restores all seven exact lesson scopes, appends same revision and preserves completed attempts',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave,findExpressRelaxCheckpoint,readExpressRelaxCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {EXPRESS_RELAX_LESSONS,expressRelaxNoteClosed}=await import('../lib/coaching/express-relax.mjs')
 const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222'
 for(const {coachId} of EXPRESS_RELAX_LESSONS)for(const locale of ['en','ru']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId})
  const fresh=createNativeRehearsalCapture(id,spec),snapshot=fresh.snapshot()
  const row=fieldId=>{const f=spec.fields.find(x=>x.id===fieldId);return {fieldId,label:f.label,status:'candidate',value:f.options[0].value}}
  const writes=[],options={sessionId:id,accountId:'owner',spec,timezone:'America/Toronto',localDay:'2026-12-03',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}}
  const first=createNativeReviewedAutosave(options)
  const a=row('opening_preference')
  assert.equal(first.approve({...snapshot,rows:[a]},a.fieldId,a.value,a.status),true)
  assert.equal(first.setTension(snapshot,'before',0,'body'),true)
  await first.flush()
  const partial={...writes.at(-1),revision:writes.at(-1).revision+1}
  first.close()
  assert.equal(expressRelaxNoteClosed(partial),false)
  assert.equal(readExpressRelaxCheckpoint(partial,spec).tension.before,0)
  assert.equal(readExpressRelaxCheckpoint({...partial,text:partial.text+'\\nEdited'},spec),null)
  const wrong=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId==='mira'?'harry':'mira'})
  assert.equal(readExpressRelaxCheckpoint(partial,wrong),null)
  let requested=0
  const result=await findExpressRelaxCheckpoint({accountId:'owner',spec,fetcher:async(path,body,method,scope)=>{
   assert.equal(scope.accountId,'owner');assert.equal(method,'GET')
   return requested++===0?{entries:[{id:other,kind:'note',tags:[]}],nextCursor:other}:{entries:[partial],nextCursor:null}
  }})
  assert.equal(result.kind,'resume');assert.equal(result.entry.id,id)
  const restored=createNativeReviewedAutosave({...options,timezone:'UTC',localDay:'2026-12-04',restored:result.entry})
  assert.equal(restored.status().revision,partial.revision)
  assert.equal(restored.status().reviewed[0].value,a.value)
  assert.equal(restored.status().savedTension.before,0)
  assert.equal(fresh.canPractice(),false)
  await restored.flush()
  const b=row('support_focus')
  assert.equal(restored.approve({...snapshot,rows:[b]},b.fieldId,b.value,b.status),true)
  await restored.flush()
  const next=writes.at(-1)
  assert.equal(next.id,id);assert.equal(next.revision,partial.revision)
  assert.equal(next.timezone,partial.timezone);assert.equal(next.localDay,partial.localDay)
  assert.ok(next.text.includes(a.label+': '+a.value));assert.ok(next.text.includes(b.label+': '+b.value))
  assert.equal(restored.setTension(snapshot,'after',3,'body'),true)
  await restored.flush()
  const completed={...writes.at(-1),revision:writes.at(-1).revision+1}
  assert.equal(expressRelaxNoteClosed(completed),true)
  assert.equal((await findExpressRelaxCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[completed,partial],nextCursor:null})})).kind,'new')
  assert.throws(()=>createNativeReviewedAutosave({...options,restored:completed}),/RESTORE_INVALID/)
  // A damaged same-edition checkpoint must fail closed, not permit a new attempt.
  await assert.rejects(findExpressRelaxCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[{...partial,text:partial.text+' edited'}],nextCursor:null})}),/NATIVE_ENTRY_CHECK_UNVERIFIED/)
  await assert.rejects(findExpressRelaxCheckpoint({accountId:'owner',spec,fetcher:async()=>{throw Error('offline')}}),/offline/)
  restored.close()
 }
})


test('Express continuation carries only a stage, persists stage-only drafts, and uses fresh readiness and practice consent',async()=>{
 const {EXPRESS_RELAX_LESSONS,expressRelaxNoteClosed}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave,findExpressRelaxCheckpoint,readExpressRelaxCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {geminiLiveExpressResumeMessage}=await import('../lib/coaching/gemini-live-transport.mjs')
 const {expressRelaxResumeField,expressRelaxResumeReadiness}=await import('../lib/coaching/express-relax-resume.mjs')
 const id='11111111-1111-4111-8111-111111111111'
 for(const {coachId} of EXPRESS_RELAX_LESSONS)for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId}),yes=locale==='ru'?'Да':'Yes'
  let at=1000
  const send=(c,role,text)=>{c.observe({[role==='coach'?'outputTranscription':'inputTranscription']:{text,finished:true},turnComplete:true},at+=1000)}
  const fresh=createNativeRehearsalCapture(id,spec)
  assert.equal(fresh.checkpointCursor(),null)
  send(fresh,'coach',spec.fields[0].question);assert.equal(fresh.checkpointCursor(),'start_permission')
  send(fresh,'client',yes);assert.equal(fresh.checkpointCursor(),'coach_reflection')
  send(fresh,'coach',spec.fields[1].question);send(fresh,'client',spec.fields[1].options[0].value)
  assert.equal(fresh.checkpointCursor(),'opening_preference')
  const writes=[],opts={sessionId:id,accountId:'owner',spec,timezone:'America/Toronto',localDay:'2026-12-04',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}}
  const queue=createNativeReviewedAutosave(opts)
  assert.equal(queue.setCursor(fresh.snapshot(),fresh.checkpointCursor()),true);await queue.flush()
  const saved={...writes.at(-1),revision:1};assert.equal(readExpressRelaxCheckpoint(saved,spec).rows.length,0)
  assert.equal(expressRelaxNoteClosed(saved),false);queue.close()
  const recovery=await findExpressRelaxCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[saved],nextCursor:null})})
  assert.equal(recovery.cursor,'opening_preference');assert.equal(recovery.continueAt,'opening_preference')
  for(const cursor of ['opening_preference','support_focus','coach_reflection','neutral_anchor','practice_permission','practice_feedback','practice_followup','complete']){
   const c=createNativeRehearsalCapture(id,spec,{resumeCursor:cursor}),target=expressRelaxResumeField(cursor),field=spec.fields.find(x=>x.id===target)
   assert.equal(c.canPractice(),false);assert.equal(c.snapshot().rows.length,0)
   const wire=JSON.stringify(geminiLiveExpressResumeMessage(cursor,locale))
   assert.ok(wire.includes('LAST_CHECKPOINT='+cursor));assert.ok(wire.includes('CONTINUE_AT='+target));assert.ok(!wire.includes(id))
   send(c,'coach',expressRelaxResumeReadiness(locale));send(c,'client',yes)
   assert.equal(c.checkpointCursor(),target)
   assert.equal(c.canPractice(),false)
   send(c,'coach',field.question);send(c,'client',field.options[0].value)
   assert.ok(c.snapshot().rows.some(x=>x.fieldId===target))
   assert.equal(c.snapshot().rows.some(x=>x.fieldId==='opening_preference'),target==='opening_preference')
   assert.equal(c.canPractice(),false)
   if(target==='neutral_anchor'){
    const permission=spec.fields.find(x=>x.id==='practice_permission')
    send(c,'coach',permission.question);send(c,'client',yes);assert.equal(c.canPractice(),true)
   }
  }
  const declined=createNativeRehearsalCapture(id,spec,{resumeCursor:'practice_permission'})
  send(declined,'coach',expressRelaxResumeReadiness(locale));send(declined,'client',locale==='ru'?'Нет':'No')
  assert.equal(declined.checkpointCursor(),'practice_permission');assert.equal(declined.canPractice(),false)
  assert.throws(()=>geminiLiveExpressResumeMessage('private text',locale),/RELAX_CURSOR_INVALID/)
 }
})


test('durable stage-only continuation across all nonpersonal native course formats and coaches',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalStageRail}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave,findNativeSessionCheckpoint,readNativeGenericCheckpoint,nativeRecoveryCursor,nativeSharedClarityRecovery}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {nativeContinuationCue,nativeCheckpointStage,nativeInitialCursor,nativeProgressSnapshot}=await import('../lib/coaching/native-session-continuity.mjs')
 const {antiStressNativeSetup}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 const id='11111111-1111-4111-8111-111111111111'
 for(const locale of ['ru','en'])for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const [program,courseSessionId] of [['acquaintance','acquaintance_public'],...ANTI_STRESS_SESSION_IDS.map(x=>['anti-stress',x]),...['clarity_day_1','clarity_day_2','clarity_day_3'].map(x=>['clarity',x])]){
  const spec=nativeRehearsalProtocolSpec(program,courseSessionId,locale,{personaId}),writes=[]
  const opts={sessionId:id,accountId:'owner',spec,timezone:'America/Toronto',localDay:'2026-12-04',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}}
  const capture=createNativeRehearsalCapture(id,spec),queue=createNativeReviewedAutosave(opts)
  assert.equal(queue.setCursor(capture.snapshot(),nativeInitialCursor(spec)),true);assert.equal(await queue.flush(),true)
  assert.equal(writes.length,1);assert.equal(readNativeGenericCheckpoint({...writes[0],revision:1},spec).rows.length,0)
  let at=1000;const send=(c,role,text)=>c.observe({[role==='coach'?'outputTranscription':'inputTranscription']:{text,finished:true},turnComplete:true},at+=1000)
  const field=spec.fields[0],answer=field.kind==='rating'?'4':locale==='ru'?'Тихий сад':'A quiet garden'
  send(capture,'coach',field.question);assert.equal(capture.checkpointCursor(),'f0')
  const observed=send(capture,'client',answer);assert.ok(observed?.rows.length)
  // Persist only navigation and separately reviewed answer; no raw speech on checkpoint.
  queue.setCursor(capture.snapshot(),spec.fields.length>1?'f1':'f0')
  assert.equal(queue.approve(observed,field.id,answer,'candidate'),true);await queue.flush()
  const partial={...writes.at(-1),revision:writes.at(-1).revision+1}
  queue.close()
  const rec=await findNativeSessionCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[partial],nextCursor:null})})
  assert.equal(rec.kind,'resume');assert.equal(rec.entry.id,id)
  const checkpoint=readNativeGenericCheckpoint(rec.entry,spec)
  assert.ok(checkpoint)
  // Match the actual host's verified recovery cursor and reviewed progress.
  // An old cursor may name an unasked optional point; current progress picks
  // the next required question without inventing an answer or a skip.
  // A legacy cursor alone must neither infer those states nor manufacture skips.
  const resumeCursor=nativeRecoveryCursor(rec,spec)
  const progress=nativeSharedClarityRecovery(spec)?nativeProgressSnapshot(spec,checkpoint.rows,resumeCursor):null
  const legacyCue=nativeContinuationCue(spec,rec.cursor)
  assert.ok(legacyCue.includes('CONTINUE_AT='+rec.cursor))
  assert.ok(!legacyCue.includes('INFORMATION_PROGRESS='))
  const cue=nativeContinuationCue(spec,resumeCursor,progress)
  if(progress){
   const pending=spec.fields.find((candidate,index)=>index>0&&!['P2','optional'].includes(candidate.priority))
   assert.ok(pending)
   assert.equal(rec.continueAt,'f'+spec.fields.indexOf(pending))
   assert.equal(progress.pendingFieldId,pending.id)
   assert.deepEqual(progress.completedFieldIds,[field.id])
   assert.deepEqual(progress.skippedFieldIds,[])
   assert.ok(!spec.fields.some(candidate=>['P2','optional'].includes(candidate.priority)&&progress.remainingFieldIds.includes(candidate.id)))
  }else assert.equal(cue,legacyCue)
  assert.ok(cue.includes('CONTINUE_AT='+rec.continueAt))
  for(const message of [cue,legacyCue])assert.ok(!message.includes(answer)&&!message.includes(id)&&!message.includes('owner'))
  assert.ok(antiStressNativeSetup({personaId,locale,courseSessionId},program).systemInstruction.parts[0].text.includes('NATIVE RESUME EXCEPTION'))
  const resumed=createNativeRehearsalCapture(id,spec,{resumeCursor,progress})
  assert.equal(resumed.canPractice(),false);assert.equal(resumed.snapshot().rows.length,0)
  assert.equal(nativeCheckpointStage(spec,rec.cursor),spec.fields[Number(rec.cursor.slice(1))].stage)
  send(resumed,'coach',locale==='ru'?'Готовы продолжить?':'Are you ready to continue?')
  send(resumed,'client',locale==='ru'?'Да':'Yes')
  assert.equal(resumed.canPractice(),false)
  assert.equal(resumed.checkpointCursor(),rec.continueAt)
  const next=spec.fields[Number(rec.continueAt.slice(1))],response=next.kind==='rating'?'3':locale==='ru'?'Обычный предмет':'An ordinary object'
  send(resumed,'coach',next.question);assert.ok(send(resumed,'client',response)?.rows.length)
  if(progress){
   assert.ok(progress.remainingFieldIds.length>1)
   const remaining=progress.remainingFieldIds.filter(fieldId=>fieldId!==next.id)
   assert.ok(remaining.length>0)
   assert.equal(resumed.canPractice(),false,'fresh readiness and one answer cannot bypass remaining required fields')
   assert.equal(resumed.checkpointCursor(),'f'+spec.fields.findIndex(candidate=>candidate.id===remaining[0]))
  }else assert.equal(resumed.canPractice(),true)
  const restored=createNativeReviewedAutosave({...opts,restored:rec.entry})
  assert.equal(restored.status().saved[0].value,answer)
  assert.equal(restored.status().revision,partial.revision)
  assert.equal(restored.setCursor(resumed.snapshot(),resumed.checkpointCursor()),true)
  await restored.flush()
  assert.equal(writes.at(-1).id,id)
  assert.ok(writes.at(-1).text.includes(answer))
  assert.equal(readNativeGenericCheckpoint(partial,{...spec,resumeCoachId:personaId==='mira'?'harry':'mira'}),null)
  assert.throws(()=>nativeContinuationCue(spec,'private text'),/NATIVE_CURSOR_INVALID/)
  restored.close()
 }
})


test('Express Relax clarifies ambiguous, rejected and unfinished answers once without advancing or accepting them',async()=>{
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId}),f=spec.fields
  for(const bad of [locale==='ru'?'Не уверен':'Not sure',locale==='ru'?'Не знаю':'I do not know','???']){
   const c=createNativeRehearsalCapture('uncertain',spec);let at=1
   const ask=i=>c.observe({outputTranscription:{text:f[i].question},turnComplete:true},at++)
   ask(0);assert.equal(c.observe({inputTranscription:{text:bad},turnComplete:true},at++),null)
   assert.equal(c.snapshot().rows.length,0);assert.equal(c.canPractice(),false)
   assert.ok(c.nextCorrection()?.realtimeInput.text.includes(f[0].question));assert.equal(c.nextCorrection(),null)
   ask(0);assert.equal(c.observe({inputTranscription:{text:bad},turnComplete:true},at++),null);assert.equal(c.nextCorrection(),null)
   ask(0);assert.ok(c.observe({inputTranscription:{text:f[0].options[0].value},turnComplete:true},at++))
   ask(1);assert.equal(c.observe({inputTranscription:{text:bad},turnComplete:true},at++),null)
   assert.ok(c.nextCorrection()?.realtimeInput.text.includes(f[1].questionVariants[0]));assert.equal(c.snapshot().rows.length,1)
  }
  for(const bad of [{inputRejected:true},{inputTranscription:{text:f[0].options[0].value,finished:false}}]){
   const c=createNativeRehearsalCapture('asr',spec);let at=1
   c.observe({outputTranscription:{text:f[0].question},turnComplete:true},at++)
   if(bad.inputRejected)c.observe({inputTranscription:{text:f[0].options[0].value}},at++)
   assert.equal(c.observe({...bad,turnComplete:true},at++),null);assert.equal(c.snapshot().rows.length,0);assert.equal(c.canPractice(),false)
   assert.ok(c.nextCorrection());assert.equal(c.nextCorrection(),null)
  }
 }
})


test('Express Relax responds to different clarification needs in the selected language and never records uncertain consent',async()=>{
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {dialogueRepairPrefix}=await import('../lib/coaching/coach-dialogue-clarification.mjs')
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId}),f=spec.fields
  let at=1;const make=()=>createNativeRehearsalCapture('repair',spec),ask=(c,i,question=f[i].question)=>c.observe({outputTranscription:{text:question},turnComplete:true},at++),reply=(c,text)=>c.observe({inputTranscription:{text},turnComplete:true},at++)
  const cases=locale==='ru'?[['не расслышал','repeat'],['сложно сказать','uncertain'],['как обычно','vague'],['тишина или спокойствие','multiple'],['нет, не так','correction'],['???','recognition'],['другое','other']]:[["I didn't hear",'repeat'],['hard to say','uncertain'],['as usual','vague'],['quiet or calm','multiple'],["that's not what i meant",'correction'],['???','recognition'],['something else','other']]
  for(const [text,reason] of cases){
   const c=make();ask(c,0);assert.ok(reply(c,f[0].options[0].value));ask(c,1);assert.equal(reply(c,text),null)
   if(reason==='correction'){
    // A clear correction is a request to repair understanding, not permission
    // to repeat the field question or an answer that advances the protocol.
    const before=c.snapshot().rows,cursor=c.checkpointCursor()
    assert.equal(c.nextCorrection(),null);assert.equal(c.canPractice(),false)
    assert.equal(reply(c,text),null);assert.equal(c.nextCorrection(),null)
    assert.deepEqual(c.snapshot().rows,before);assert.equal(c.checkpointCursor(),cursor)
    // No re-ask: a subsequent genuine answer still belongs to the question
    // actually delivered before the correction.
    assert.ok(reply(c,f[1].options[0].value));assert.equal(c.snapshot().rows.length,2)
    assert.equal(c.snapshot().rows.at(-1).fieldId,f[1].id);assert.equal(c.canPractice(),false)
    continue
   }
   const cue=c.nextCorrection()?.realtimeInput.text;assert.ok(cue?.includes('Repair reason: '+reason));assert.ok(cue?.includes(dialogueRepairPrefix(reason,locale)));assert.ok(cue?.includes(f[1].questionVariants[0]));assert.equal(c.snapshot().rows.length,1);assert.equal(c.nextCorrection(),null)
   ask(c,1,f[1].questionVariants[0]);assert.equal(reply(c,text),null);assert.equal(c.nextCorrection(),null);assert.equal(c.snapshot().rows.length,1)
  }
  for(const text of locale==='ru'?['да?','«да»','да, но не уверен']:['yes?','"yes"','yes but not sure']){
   const c=make();ask(c,0);assert.equal(reply(c,text),null);assert.equal(c.snapshot().rows.length,0);assert.equal(c.canPractice(),false);assert.ok(c.nextCorrection()?.realtimeInput.text.includes(f[0].question))
  }
  const stop=make();ask(stop,0);assert.ok(reply(stop,f[0].options[0].value));ask(stop,1);assert.equal(reply(stop,locale==='ru'?'стоп':'please stop'),null);assert.equal(stop.nextCorrection(),null);ask(stop,1);assert.equal(reply(stop,f[1].options[0].value),null);assert.equal(stop.canPractice(),false)
  const feedback=make();for(let i=0;i<6;i++){ask(feedback,i);assert.ok(reply(feedback,f[i].options[0].value))}ask(feedback,6);assert.equal(reply(feedback,'???'),null);const cue=feedback.nextCorrection()?.realtimeInput.text;assert.ok(cue?.includes('Do not restart practice.'));assert.ok(cue?.includes(f[6].questionVariants[0]));assert.equal(feedback.canPractice(),false);ask(feedback,6,f[6].questionVariants[0]);assert.ok(reply(feedback,f[6].options[0].value));assert.equal(feedback.canPractice(),false)
 }
})


test('Express corrections preserve each delivered consent checkpoint without recording consent',async()=>{
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId}),fields=spec.fields
  const text=locale==='ru'?'нет, не так':"that's not what i meant"
  for(const fieldId of ['start_permission','practice_permission']){
   const c=createNativeRehearsalCapture('correct-consent',spec),index=fields.findIndex(f=>f.id===fieldId)
   assert.ok(index>=0)
   let at=1
   for(let i=0;i<=index;i++){
    c.observe({outputTranscription:{text:fields[i].question},turnComplete:true},at++)
    if(i<index)assert.ok(c.observe({inputTranscription:{text:fields[i].options[0].value},turnComplete:true},at++))
   }
   const before=c.snapshot().rows,cursor=c.checkpointCursor()
   assert.equal(c.observe({inputTranscription:{text},turnComplete:true},at++),null)
   assert.deepEqual(c.snapshot().rows,before);assert.equal(c.checkpointCursor(),cursor)
   assert.equal(c.canPractice(),false);assert.equal(c.nextCorrection(),null)
   // Only the later explicit answer may supply this already-delivered consent.
   assert.ok(c.observe({inputTranscription:{text:fields[index].options[0].value},turnComplete:true},at++))
   assert.equal(c.snapshot().rows.at(-1).fieldId,fieldId)
   assert.equal(c.canPractice(),fieldId==='practice_permission')
  }
 }
})


test('native caption turn integrity: provisional, late, revised and rejected input share one reducer',async()=>{
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const c=createAntiStressObservedTranscript()
 const f=(text,startOffset,endOffset,finished=true)=>({inputTranscription:{text,startOffset,endOffset,finished}})
 const end=(content={})=>c.observe({...content,turnComplete:true},1)
 c.observe(f('Да',undefined,undefined,false),1)
 assert.equal(c.snapshot().user,'Да')
 assert.equal(end(f('Нет'))[0].text,'Нет')
 c.observe({interimInputTranscription:{text:'Да'}},1)
 assert.equal(end()[0].rejected,true)
 c.observe(f('Тихий сад',undefined,undefined,false),1)
 assert.equal(end({inputTranscription:{finished:true}})[0].text,'Тихий сад')
 c.observe({interimInputTranscription:{text:'Да'}},1)
 assert.equal(end({inputTranscription:{finished:true}})[0].rejected,true)
 c.observe(f('Да',undefined,undefined,false),1)
 c.observe({interimInputTranscription:{text:'Нет'}},1)
 assert.equal(end({inputTranscription:{finished:true}})[0].rejected,true)
 c.observe(f('Да',undefined,undefined,false),1)
 c.observe({inputRejected:true},1)
 assert.equal(end({inputTranscription:{finished:true}})[0].rejected,true)
 c.observe(f('четыре','1s','2s'),1)
 c.observe({outputTranscription:{text:'Спасибо'}},1)
 assert.deepEqual(end(f('не семь, а','0s','1s')).map(r=>r.text),['не семь, а четыре','Спасибо'])
 c.observe(f('да','0s','1s'),1)
 c.observe(f('да','1s','2s'),1)
 assert.equal(end()[0].text,'да да')
 c.observe(f('семь','0s','1s'),1)
 c.observe(f('четыре','0s','1s'),1)
 assert.equal(end()[0].text,'четыре')
 c.observe(f('да'),1);c.observe({inputRejected:true},1)
 assert.equal(c.snapshot().user,'')
 assert.equal(end(f('да'))[0].rejected,true)
 c.observe(f('да'),1)
 assert.deepEqual(end({interrupted:true}),[])
 c.observe(f('да'),1);c.reset()
 assert.deepEqual(c.snapshot(),{user:'',assistant:''})
 assert.deepEqual(end(),[])
 c.observe(f('one','0s','2s'),1)
 assert.equal(end(f('two','1s','3s'))[0].rejected,true)
 c.observe(f('да'),1);c.observe({interimInputTranscription:{text:'нет'}},1)
 assert.equal(end()[0].rejected,true)
 c.observe(f('да'),1)
 assert.deepEqual(end({outputTranscription:{text:'хорошо'}}).map(r=>r.text),['да','хорошо'])
})


test('Free per-turn preview keeps consent separate until actual completed reply and only returns neutral choices',async()=>{
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId}),f=spec.fields,c=createNativeRehearsalCapture('director-fixture',spec);let at=1
  const ask=i=>c.observe({outputTranscription:{text:f[i].question},turnComplete:true},at++),reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
  ask(0);const first=c.planHumanReply(f[0].options[0].value);assert.equal(first.awaitVerification,'start_permission');assert.equal(first.holdAudio,true);assert.equal(c.snapshot().rows.length,0);reply(f[0].options[0].value);assert.ok(c.verifiedContinuation('start_permission')?.realtimeInput.text.includes(f[1].question))
  ask(1);const invalid=c.planHumanReply('PRIVATE_SYNTHETIC_FIXTURE_123');assert.ok(!invalid.instruction.includes('PRIVATE_SYNTHETIC_FIXTURE_123'));assert.equal(c.snapshot().rows.length,1)
  for(let i=1;i<5;i++){ask(i);const plan=c.planHumanReply(f[i].options[0].value);if(['opening_preference','support_focus','coach_reflection'].includes(f[i].id)){assert.equal(plan.holdAudio,true);assert.equal(plan.awaitVerification,f[i].id);reply(f[i].options[0].value);assert.ok(c.verifiedContinuation(f[i].id)?.realtimeInput.text.includes(f[i+1].question))}else{assert.ok(plan.instruction.includes(f[i+1].question));reply(f[i].options[0].value)}}
  ask(5);const practice=c.planHumanReply(f[5].options[0].value);assert.equal(practice.awaitVerification,'practice_permission');assert.equal(practice.holdAudio,true);assert.equal(c.canPractice(),false);reply(f[5].options[0].value);assert.ok(c.verifiedContinuation('practice_permission')?.realtimeInput.text.includes('APPLICATION VERIFIED PRACTICE START'))
 }
})


test('Free per-turn preview cannot authorize consent if a later complete answer contradicts the prefix',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'mira'}),f=spec.fields,c=createNativeRehearsalCapture('late',spec)
 c.observe({outputTranscription:{text:f[0].question},turnComplete:true},1);const plan=c.planHumanReply('Да');assert.equal(plan.holdAudio,true)
 c.observe({inputTranscription:{text:'Да'}},2);c.observe({inputTranscription:{text:'но не сейчас'},turnComplete:true},3);assert.equal(c.snapshot().rows.length,0);assert.ok(c.verifiedContinuation('start_permission')?.realtimeInput.text.includes(f[0].question));assert.equal(c.canPractice(),false)
})


test('Free director waits for a late final consent even when the preliminary caption was missing',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'mira'}),f=spec.fields,c=createNativeRehearsalCapture('late-valid',spec)
 c.observe({outputTranscription:{text:f[0].question},turnComplete:true},1);const plan=c.planHumanReply('',{rejected:true});assert.equal(plan.holdAudio,true);assert.equal(plan.awaitVerification,'start_permission');assert.equal(c.snapshot().rows.length,0)
 c.observe({inputTranscription:{text:'Да'},turnComplete:true},2);assert.ok(c.verifiedContinuation('start_permission')?.realtimeInput.text.includes(f[1].question))
})


test('Free Director resumes the exact checkpoint only after fresh completed readiness',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {expressRelaxResumeReadiness,expressRelaxResumeField}=await import('../lib/coaching/express-relax-resume.mjs')
 for(const locale of ['ru','en'])for(const resumeCursor of ['support_focus','practice_permission','practice_feedback','complete']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira'}),f=spec.fields,c=createNativeRehearsalCapture('resume-director',spec,{resumeCursor})
  c.observe({outputTranscription:{text:expressRelaxResumeReadiness(locale)},turnComplete:true},1)
  assert.equal(c.planHumanReply(f[0].options[0].value).holdAudio,true);assert.equal(c.canPractice(),false)
  c.observe({inputTranscription:{text:f[0].options[0].value},turnComplete:true},2)
  const next=f.find(x=>x.id===expressRelaxResumeField(resumeCursor))
  assert.ok(c.verifiedContinuation('start_permission')?.realtimeInput.text.includes(next.question));assert.equal(c.canPractice(),false)
  assert.equal(c.checkpointCursor(),next.id)
 }
})

test('Express authorial perspective precedes state; reaction, focus, private baseline invitation and separate consent follow',async()=>{
 const {EXPRESS_RELAX_LESSONS,expressRelaxContactBridge,expressRelaxBaselineInvitation,expressRelaxGuidance,expressRelaxDialogueOpening,expressRelaxOpening}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {expressRelaxResumeField,expressRelaxCursorStage}=await import('../lib/coaching/express-relax-resume.mjs')
 const profiles=new Set()
 for(const {coachId} of EXPRESS_RELAX_LESSONS)for(const locale of ['ru','en']){
  if(locale==='en')profiles.add(expressRelaxContactBridge(coachId,locale))
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId})
  assert.deepEqual(spec.fields.slice(0,6).map(f=>f.id),['start_permission','coach_reflection','opening_preference','support_focus','neutral_anchor','practice_permission'])
  assert.equal(spec.fields[0].question,expressRelaxDialogueOpening(coachId,locale));assert.notEqual(spec.fields[0].question,expressRelaxOpening(coachId,locale));assert.match(spec.fields[0].question,locale==='ru'?/ИИ-коуч/:/AI coach/);assert.ok(spec.fields[0].question.endsWith('?'))
  const f=spec.fields,c=createNativeRehearsalCapture('reflection-fixture',spec);let at=1
  const ask=i=>c.observe({outputTranscription:{text:f[i].question},turnComplete:true},at++)
  const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
  ask(0);reply(f[0].options[0].value)
  const opening=c.verifiedContinuation('start_permission')?.realtimeInput.text
  assert.ok(opening?.includes(expressRelaxContactBridge(coachId,locale)));assert.ok(opening?.includes(f[1].question))
  ask(2);assert.equal(reply(f[2].options[0].value),null);assert.equal(c.canPractice(),false)
  ask(1);const disagreement=c.planHumanReply(f[1].options[0].value);assert.equal(disagreement.holdAudio,true);assert.equal(disagreement.awaitVerification,'coach_reflection')
  reply(f[1].options[1].value)
  const reaction=c.verifiedContinuation('coach_reflection')?.realtimeInput.text
  assert.ok(reaction?.includes('do not defend a disagreement'));assert.ok(reaction?.includes(f[2].question))
  ask(2);const empathy=c.planHumanReply(f[2].options[0].value);assert.equal(empathy.holdAudio,true);assert.equal(empathy.awaitVerification,'opening_preference')
  reply(f[2].options[0].value);const empathyCue=c.verifiedContinuation('opening_preference')?.realtimeInput.text;assert.ok(empathyCue?.includes(f[3].question));assert.ok(empathyCue?.includes('Reflect the meaning'));ask(3)
  assert.equal(c.planHumanReply(f[3].options[0].value).holdAudio,true)
  reply(f[3].options[1].value)
  const baseline=c.verifiedContinuation('support_focus')?.realtimeInput.text
  assert.ok(baseline?.includes(expressRelaxBaselineInvitation(locale)));assert.ok(baseline?.includes(f[4].question));assert.equal(c.canPractice(),false)
  ask(4);reply(f[4].options[0].value);assert.equal(c.canPractice(),false);ask(5);reply(f[5].options[0].value);assert.equal(c.canPractice(),true)
  const snapshot=c.snapshot();assert.equal(snapshot.rows.find(row=>row.fieldId==='coach_reflection').value,f[1].options[1].value)
  const draft=nativeRehearsalJournalDraft(snapshot,{timezone:'America/Toronto',localDay:'2026-12-04'})
  assert.ok(draft.text.includes(f[1].label+': '+f[1].options[1].value));assert.ok(!draft.text.includes(expressRelaxContactBridge(coachId,locale)))
  const privateGuide=expressRelaxGuidance(coachId,locale)
  assert.match(privateGuide,/7 Ask for the intensity/);assert.match(privateGuide,/8 Explain the technique/);assert.match(privateGuide,/9 Guide only after consent/)
 }
 assert.equal(profiles.size,7)
 assert.equal(expressRelaxResumeField('coach_reflection'),'coach_reflection')
 assert.equal(expressRelaxCursorStage('coach_reflection'),'contact')
})


test('native logical clock excludes outages and durably resumes the exact remaining budget',async()=>{
 const {createNativeAttemptClock,nativeElapsedTag,readNativeElapsedTag}=await import('../lib/coaching/native-attempt-clock.mjs')
 const {geminiOwnerPracticeWindow}=await import('../lib/coaching/gemini-live-transport.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave,readNativeCheckpoint,findNativeSessionCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {nativeInitialCursor}=await import('../lib/coaching/native-session-continuity.mjs')
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const id='11111111-1111-4111-8111-111111111111'
 for(const budget of [180,900,1200]){
  const c=createNativeAttemptClock(budget,105);c.start(1000);c.start(2000)
  assert.equal(c.pause(6000),110);assert.equal(c.elapsed(96000),110)
  c.start(96000);assert.equal(c.remaining(101000),budget-115)
  assert.equal(c.pause(2000000),budget);assert.equal(c.exhausted(2000000),true)
  assert.equal(readNativeElapsedTag([nativeElapsedTag(0,budget)],budget),0)
  assert.equal(readNativeElapsedTag([],budget),null)
  assert.throws(()=>readNativeElapsedTag(['native-elapsed-v1-0','native-elapsed-v1-1'],budget),/INVALID/)
  assert.throws(()=>readNativeElapsedTag(['native-elapsed-v1-'+(budget+1)],budget),/INVALID/)
 }
 const formats=[...EXPRESS_RELAX_LESSONS.map(({coachId})=>['anti-stress','anti_stress_mini',coachId]),...['anti_stress_ground','anti_stress_calm','anti_stress_resource'].map(x=>['anti-stress',x,'mira']),...['clarity_day_1','clarity_day_2','clarity_day_3'].map(x=>['clarity',x,'mira']),['acquaintance','acquaintance_public','mira']]
 for(const [program,courseSessionId,personaId] of formats)for(const locale of ['en','ru']){
  const spec=nativeRehearsalProtocolSpec(program,courseSessionId,locale,{personaId,relaxPreferences:courseSessionId==='anti_stress_mini'}),capture=createNativeRehearsalCapture(id,spec),snapshot=capture.snapshot(),writes=[]
  const opts={sessionId:id,accountId:'owner',spec,timezone:'UTC',localDay:'2026-12-04',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}}
  const q=createNativeReviewedAutosave(opts)
  assert.equal(q.setCursor(snapshot,nativeInitialCursor(spec),0),true);assert.equal(await q.flush(),true)
  assert.equal(q.setElapsed(snapshot,105),true);assert.equal(await q.flush(),true)
  assert.equal(q.setElapsed(snapshot,104),false)
  const last=writes.at(-1),entry={...last,revision:last.revision+1},budget=geminiOwnerPracticeWindow(program,courseSessionId,spec.coachId)
  assert.equal(readNativeCheckpoint(entry,spec).elapsed,105)
  assert.equal(readNativeCheckpoint({...entry,tags:[...entry.tags,'native-elapsed-v1-0']},spec),null)
  const rec=await findNativeSessionCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries:[entry],nextCursor:null})})
  assert.equal(rec.remaining,budget-105);assert.equal(rec.entry.id,id)
  const restored=createNativeReviewedAutosave({...opts,restored:entry});assert.equal(restored.status().savedElapsed,105)
  assert.equal(restored.setElapsed(snapshot,110),true);assert.equal(await restored.flush(),true)
  assert.equal(writes.at(-1).revision,entry.revision);assert.equal(writes.at(-1).id,id)
 }
})

test('native protected save outbox replays exact operation after a lost ACK and never overwrites a newer revision',async()=>{
 const {createNativeJournalSaver,recoverNativeJournalOutbox}=await import('../lib/coaching/native-journal-outbox.mjs')
 const {nativeRehearsalProtocolSpec,nativeRehearsalJournalDraft,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const id='11111111-1111-4111-8111-111111111111',operationId='22222222-2222-4222-8222-222222222222'
 for(const {coachId} of EXPRESS_RELAX_LESSONS)for(const locale of ['ru','en']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId})
  const snapshot=createNativeRehearsalCapture(id,spec).snapshot()
  const draft=nativeRehearsalJournalDraft({...snapshot,resumeCursor:'start_permission'},{timezone:'UTC',localDay:'2026-12-04'})
  let row=null,receipt=null,remote=null,lost=true,writes=0
  const outbox={
   async stage(scope,d){if(row){assert.equal(row.scope,scope);assert.deepEqual(row.op.draft,d);return row.op}const op={recordKey:JSON.stringify([scope,d.id]),operationId,draft:structuredClone(d)};row={scope,op};return op},
   async list(scope){return row?.scope===scope?[row.op]:[]},
   async remove(scope,op){assert.equal(row.scope,scope);assert.equal(row.op.operationId,op.operationId);row=null}
  }
  const fetcher=async(path,body,method,{accountId})=>{
   assert.equal(accountId,'owner')
   if(method==='GET')return {entry:remote}
   writes++;assert.ok(row);assert.equal(body.operationId,operationId)
   if(receipt){assert.deepEqual(body,receipt);if(remote.revision!==1)throw Object.assign(Error('advanced'),{code:'JOURNAL_REVISION_ADVANCED'})}
   else{receipt=structuredClone(body);remote={...body,revision:1};delete remote.operationId}
   if(lost){lost=false;throw Error('lost response')}
   return {saved:true,entry:remote}
  }
  await assert.rejects(createNativeJournalSaver(fetcher,'owner',spec,{outbox}).save(draft),/lost response/)
  assert.ok(row);assert.equal(writes,1)
  assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:'other-owner',spec,outbox}),0)
  assert.equal(writes,1)
  const wrong=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId==='mira'?'harry':'mira'})
  assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:'owner',spec:wrong,outbox}),0)
  assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:'owner',spec,outbox}),1)
  assert.equal(row,null);assert.equal(writes,2)
  // A newer revision on a second device is preserved; server receipt proves
  // the earlier operation was committed, so recovery must not overwrite it.
  await outbox.stage(JSON.stringify(['owner',spec.program,spec.courseSessionId,spec.coachId,spec.locale,spec.version,spec.releaseId??null]),draft)
  remote={...remote,revision:2,text:remote.text+' edited on another device'}
  assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:'owner',spec,outbox}),1)
  assert.equal(row,null);assert.equal(remote.revision,2);assert.match(remote.text,/edited on another device/)
  const conflict={...draft,text:draft.text+' invalid unreviewed text'}
  await assert.rejects(createNativeJournalSaver(fetcher,'owner',spec,{outbox}).save(conflict),/NATIVE_OUTBOX_DRAFT_INVALID/)
 }
})


test('native autosave encrypts later confirmed updates even while the first network ACK is blocked',async()=>{
 const {createNativeReviewedAutosave,readNativeCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const id='11111111-1111-4111-8111-111111111111'
 for(const {coachId} of EXPRESS_RELAX_LESSONS)for(const locale of ['en','ru']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId})
  const snapshot=createNativeRehearsalCapture(id,spec).snapshot(),staged=[],sent=[]
  let firstStarted,releaseFirst,allStaged
  const started=new Promise(resolve=>{firstStarted=resolve}),gate=new Promise(resolve=>{releaseFirst=resolve}),ready=new Promise(resolve=>{allStaged=resolve})
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'UTC',localDay:'2026-12-04',stage:async draft=>{const op={draft:structuredClone(draft),operationId:'fixture-'+draft.revision};staged.push(op);if(staged.length===3)allStaged();return op},save:async(draft,op)=>{assert.deepEqual(op.draft,draft);sent.push(draft);if(sent.length===1){firstStarted();await gate;throw Error('lost ACK')}return {id,revision:draft.revision+1}}})
  assert.equal(controller.setCursor(snapshot,'start_permission',0),true);await started
  const field=spec.fields.find(x=>x.id==='opening_preference'),row={fieldId:field.id,label:field.label,value:field.options[0].value,status:'candidate'}
  assert.equal(controller.approve({...snapshot,rows:[row]},row.fieldId,row.value,row.status),true)
  assert.equal(controller.setElapsed(snapshot,45),true);await ready
  assert.deepEqual(staged.map(x=>x.draft.revision),[0,1,2]);assert.equal(sent.length,1)
  const last={...staged.at(-1).draft,revision:3};const recovered=readNativeCheckpoint(last,spec)
  assert.equal(recovered.elapsed,45);assert.equal(recovered.rows[0].value,row.value)
  assert.equal(controller.status().revision,0);assert.equal(controller.status().saved.length,0)
  releaseFirst();assert.equal(await controller.flush(),false)
  assert.equal(controller.status().state,'error');assert.equal(await controller.flush(),true)
  assert.deepEqual(sent.map(x=>x.revision),[0,0,1,2]);assert.equal(controller.status().revision,3);assert.equal(controller.status().savedElapsed,45);assert.equal(staged.length,3)
 }
})

test('native outbox replays multiple staged revisions in order and retains a conflicting later draft',async()=>{
 const {recoverNativeJournalOutbox}=await import('../lib/coaching/native-journal-outbox.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'mira'}),id='11111111-1111-4111-8111-111111111111'
 const snapshot=createNativeRehearsalCapture(id,spec).snapshot(),scope=JSON.stringify(['owner',spec.program,spec.courseSessionId,spec.coachId,spec.locale,spec.version,spec.releaseId??null])
 const base=nativeRehearsalJournalDraft({...snapshot,resumeCursor:'start_permission'},{timezone:'UTC',localDay:'2026-12-04'})
 let rows=[2,0,1].map(revision=>({draft:{...base,revision},recordKey:JSON.stringify([scope,id,revision]),operationId:'22222222-2222-4222-8222-22222222222'+revision}))
 const outbox={list:async()=>rows,remove:async(_,op)=>{rows=rows.filter(x=>x.operationId!==op.operationId)}}
 let remote=null,conflict=true;const calls=[]
 const fetcher=async(path,body,method)=>{if(method==='GET')return {entry:remote};calls.push(body.revision);if(conflict&&body.revision===1)throw Object.assign(Error('conflict'),{code:'JOURNAL_REVISION_CONFLICT'});remote={...body,revision:body.revision+1};delete remote.operationId;return {saved:true,entry:remote}}
 await assert.rejects(recoverNativeJournalOutbox({fetcher,accountId:'owner',spec,outbox}),/conflict/)
 assert.deepEqual(calls,[0,1]);assert.deepEqual(rows.map(x=>x.draft.revision),[2,1]);conflict=false
 assert.equal(await recoverNativeJournalOutbox({fetcher,accountId:'owner',spec,outbox}),2);assert.deepEqual(calls,[0,1,1,2]);assert.equal(rows.length,0);assert.equal(remote.revision,3)
})


test('scoped generic native dialogue keeps observed stage, rejects opposite-script or uncertain captions, and clarifies once',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalStageRail,nativeCaptionScriptCompatible}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const [program,sessionId] of [['acquaintance','acquaintance_public'],...ANTI_STRESS_SESSION_IDS.map(x=>['anti-stress',x]),...['clarity_day_1','clarity_day_2','clarity_day_3'].map(x=>['clarity',x])]){
  const spec=nativeRehearsalProtocolSpec(program,sessionId,locale,{personaId:'mira'}),c=createNativeRehearsalCapture('observed-language',spec)
  const field=spec.fields.find(f=>f.kind==='text');assert.ok(field)
  const wrong=locale==='ru'?'Quiet garden':'Тихий сад',right=locale==='ru'?'Тихий сад':'Quiet garden'
  const ask=()=>c.observe({outputTranscription:{text:field.question},turnComplete:true},1)
  const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},2)
  assert.equal(nativeRehearsalStageRail(spec,null,null,899).position,1)
  assert.equal(nativeCaptionScriptCompatible(wrong,locale),false);assert.equal(nativeCaptionScriptCompatible(right,locale),true)
  ask();assert.equal(reply(wrong),null);assert.equal(c.snapshot().rows.length,0);assert.equal(c.canPractice(),false)
  const cursor='f'+spec.fields.indexOf(field);assert.equal(c.checkpointCursor(),cursor)
  const cue=c.nextCorrection()?.realtimeInput.text;assert.ok(cue?.includes(field.question));assert.ok(!cue.includes(wrong));assert.equal(c.nextCorrection(),null)
  ask();assert.equal(reply(wrong),null);assert.equal(c.nextCorrection(),null);assert.equal(c.checkpointCursor(),cursor)
  ask();assert.ok(reply(right));assert.equal(c.snapshot().rows[0].value,right);assert.equal(c.canPractice(),true)
  const rail=nativeRehearsalStageRail(spec,c.snapshot(),c.stageId(),899);assert.equal(rail.rows[rail.position-1].id,field.stage)
  const asr=createNativeRehearsalCapture('asr',spec);asr.observe({outputTranscription:{text:field.question},turnComplete:true},1);assert.equal(asr.observe({inputRejected:true,turnComplete:true},2),null);assert.ok(asr.nextCorrection());assert.equal(asr.snapshot().rows.length,0)
 }
})

test('Express voice uses open spoken questions, personal purpose and internal-only choice categories',async()=>{
 const {EXPRESS_RELAX_LESSONS,expressRelaxContactBridge}=await import('../lib/coaching/express-relax.mjs')
 const {relaxChatFlowInstruction}=await import('../lib/coaching/relax-chat-preferences.mjs')
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['ru','en'])for(const {coachId} of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId}),f=spec.fields,c=createNativeRehearsalCapture('living-dialogue',spec)
  const prompt=relaxChatFlowInstruction(locale,coachId)
  assert.ok(prompt.includes('LIVE CONVERSATION, NOT A QUESTIONNAIRE'))
  assert.ok(!prompt.includes('Choices:'))
  assert.ok(prompt.includes(expressRelaxContactBridge(coachId,locale)))
  for(const field of f.filter(x=>['opening_preference','support_focus','coach_reflection','neutral_anchor','practice_feedback'].includes(x.id))){
   assert.ok(field.question.endsWith('?'));assert.ok(!field.question.includes(':'));assert.ok(!/[,;].*(?: или | or )/iu.test(field.question))
   assert.ok(field.options.length>=2);assert.ok(field.questionVariants.length>0)
  }
  c.observe({outputTranscription:{text:f[0].question},turnComplete:true},1)
  c.observe({inputTranscription:{text:f[0].options[0].value},turnComplete:true},2)
  assert.ok(c.verifiedContinuation('start_permission')?.realtimeInput.text.includes(expressRelaxContactBridge(coachId,locale)))
  c.observe({outputTranscription:{text:f[1].question},turnComplete:true},3)
  c.observe({inputTranscription:{text:f[1].options[0].value},turnComplete:true},4)
  c.observe({outputTranscription:{text:f[2].question},turnComplete:true},5)
  assert.equal(c.planHumanReply(locale==='ru'?'мне нужна пауза':'i need a break').awaitVerification,'opening_preference')
  c.observe({inputTranscription:{text:locale==='ru'?'мне нужна пауза':'i need a break'},turnComplete:true},6)
  assert.ok(c.verifiedContinuation('opening_preference')?.realtimeInput.text.includes(f[3].question))
  assert.equal(c.snapshot().rows.at(-1).value,f[2].options[0].value)
  assert.equal(c.canPractice(),false)
 }
})

test('Express authorial timing preserves legacy Mini and five-minute live closing reserve',async()=>{
 const {EXPRESS_DIALOGUE_TIMING:p,EXPRESS_RELAX_LIVE_TIMING:live,expressPracticeBudget,expressDialogueTimingInstruction}=await import('../lib/coaching/express-dialogue-timing.mjs')
 const {antiStressMiniScenario}=await import('../lib/coaching/anti-stress-course.mjs')
 const {antiStressGuidedVoicePlan}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 const {EXPRESS_RELAX_LESSONS,expressRelaxGuidance}=await import('../lib/coaching/express-relax.mjs')
 const {nativeRehearsalProtocolSpec}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 assert.deepEqual(p.phaseBounds,[0,22,37,42,54,60,70,73,85,160,180]);assert.equal(p.practiceEndSeconds+p.closingReserveSeconds,p.durationSeconds)
 for(const {coachId} of EXPRESS_RELAX_LESSONS)for(const locale of ['en','ru']){
  const scenario=antiStressMiniScenario(locale),plan=antiStressGuidedVoicePlan(scenario,coachId),spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId})
  assert.deepEqual(plan.stages.map(s=>s.from),live.stageBounds.slice(0,-1));assert.deepEqual(spec.voicePlan,plan)
  assert.equal(plan.targetPracticeSeconds,155);assert.ok(expressRelaxGuidance(coachId,locale,{nonpersonal:true}).includes(expressDialogueTimingInstruction({coachId})))
 }
 assert.equal(expressPracticeBudget(50,130),110);assert.equal(expressPracticeBudget(75,105),85);assert.equal(expressPracticeBudget(130,50),30)
 for(const [elapsed,remaining] of [[131,49],[50,49],[130,49],[-1,180],[NaN,180],[0,Infinity]])assert.equal(expressPracticeBudget(elapsed,remaining),null)
 assert.equal(antiStressGuidedVoicePlan(antiStressMiniScenario('en')).stages.find(s=>s.id==='ground').from,105)
})

test('Express pacer shares the effective credential deadline and late return cue',async()=>{
 const {createAntiStressGuidedVoicePacer}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 const {nativeRehearsalProtocolSpec}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'merlin'})
 const invite=spec.fields.find(f=>f.id==='practice_permission').question
 const start=(elapsed,remaining)=>{
  const p=createAntiStressGuidedVoicePacer('anti_stress_mini','en',{coachId:'merlin',canStart:()=>true})
  p.noteAudio();p.observe({outputTranscription:{text:invite},turnComplete:true},1000,elapsed-1,remaining+1);p.playbackEnd(1200)
  p.observe({inputTranscription:{text:'Yes'},turnComplete:true},2000,elapsed,remaining)
  p.noteAudio();p.observe({outputTranscription:{text:'A quiet moment.'},turnComplete:true},3000,elapsed+1,remaining-1);p.playbackEnd(4000)
  return p
 }
 assert.equal(start(50,49).nextCue(19000,67,32),null)
 assert.equal(start(131,49).nextCue(19000,148,32),null)
 assert.match(start(110,190).nextCue(148000,256,44)?.realtimeInput.text||'',/return-to-the-room/)
 assert.match(start(205,95).nextCue(53000,256,44)?.realtimeInput.text||'',/return-to-the-room/)
})


test('native live dialogue navigation advances from accepted replies and practice cues, without inventing protocol evidence',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,nativeRehearsalStageRail}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const locale of ['en','ru'])for(const personaId of ['merlin','mira','harry','sofia','alex','genie','max']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId})
  const capture=createNativeRehearsalCapture('dialogue-progress',spec)
  let at=1000
  const ask=field=>capture.observe({outputTranscription:{text:field.question},turnComplete:true},at++)
  const reply=text=>capture.observe({inputTranscription:{text},turnComplete:true},at++)
  const position=()=>nativeRehearsalStageRail(spec,capture.snapshot(),capture.dialogueStageId(),179).position
  assert.equal(position(),1)
  capture.noteApplicationCue({realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — NOT HUMAN SPEECH OR CONSENT]'}})
  assert.equal(position(),1)
  for(const [i,field] of spec.fields.entries()){
   ask(field)
   assert.equal(capture.dialogueStageId(),field.stage)
   if(field.id==='opening_preference'){
    const previous=position()
    reply('test@example.com')
    assert.equal(position(),previous)
    ask(field)
   }
   assert.ok(reply(field.options[0].value))
   const next=spec.fields[i+1]
   if(field.id==='practice_permission'){
    assert.equal(capture.canPractice(),true)
    assert.equal(capture.dialogueStageId(),'ground')
    capture.noteApplicationCue({realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — NOT HUMAN SPEECH OR CONSENT] Start now.'}})
    assert.equal(position(),5)
    capture.noteApplicationCue({realtimeInput:{text:'[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] Gently speak a brief return-to-the-room cue now; then leave space.'}})
    assert.equal(position(),6)
    assert.equal(capture.snapshot().rows.some(row=>row.fieldId==='practice_feedback'),false)
   }else if(next)assert.equal(capture.dialogueStageId(),next.stage)
  }
  const rail=nativeRehearsalStageRail(spec,capture.snapshot(),capture.dialogueStageId(),179)
  assert.equal(rail.position,6)
  assert.ok(rail.rows.every(row=>row.confirmed===0&&row.tone!=='green'))
 }
})


test('All seven Express coaches follow the current-state and desired-state phases with contextual practice transitions',async()=>{
 const {nativeRehearsalProtocolSpec,createNativeRehearsalCapture,matchNativeRehearsalQuestion}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {relaxChatFlowInstruction,relaxTransitionInstruction}=await import('../lib/coaching/relax-chat-preferences.mjs')
 const {expressRelaxContactBridge,expressRelaxProposal,expressRelaxGuidance}=await import('../lib/coaching/express-relax.mjs')
 const {expressRelaxScript}=await import('../lib/coaching/express-relax-scripts.mjs')
 const {dialogueRepairReason}=await import('../lib/coaching/coach-dialogue-clarification.mjs')
 for(const locale of ['ru','en'])for(const coachId of ['mira','harry','sofia','alex','merlin','genie','max']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId}),f=spec.fields,c=createNativeRehearsalCapture('express-continuity',spec)
  let at=1;const ask=i=>c.observe({outputTranscription:{text:f[i].question},turnComplete:true},at++),reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
  const old=locale==='ru'?'Какой паузы вам сейчас хотелось бы?':'What kind of pause would you welcome right now?'
  assert.ok(!relaxChatFlowInstruction(locale,coachId).includes(old));assert.equal(matchNativeRehearsalQuestion(spec,old),null)
  assert.ok(relaxChatFlowInstruction(locale,coachId).includes('Make each question a natural consequence'));assert.equal(f[2].question,locale==='ru'?'Как вы сейчас себя чувствуете?':'How are you feeling right now?');assert.equal(f[3].question,locale==='ru'?'Как бы вам хотелось почувствовать себя после этих минут отдыха?':'How would you like to feel after these few minutes of rest?');for(const field of f)for(const q of [field.question,...(field.questionVariants||[])])assert.doesNotMatch(q,/како[йю] паузы?|what kind of pause|what would you most like this short pause/i)
  ask(0);reply(f[0].options[0].value);assert.ok(c.verifiedContinuation('start_permission')?.realtimeInput.text.includes(expressRelaxContactBridge(coachId,locale)))
  ask(1);reply(f[1].options[0].value);const bridge=c.verifiedContinuation('coach_reflection')?.realtimeInput.text
  assert.ok(bridge?.includes(relaxTransitionInstruction(coachId,'opening_preference',locale)));assert.ok(bridge?.includes(f[2].question))
  ask(2);const clarification=locale==='ru'?'Это как?':'How so?';assert.equal(dialogueRepairReason({text:clarification}),'repeat')
  assert.equal(c.planHumanReply(clarification).holdAudio,true);assert.equal(reply(clarification),null)
  const repair=c.verifiedContinuation('opening_preference')?.realtimeInput.text
  assert.ok(repair?.includes('Explain what this question means in concrete everyday language'));assert.ok(repair?.includes(f[2].questionVariants[0]));assert.ok(!repair?.includes(f[3].question))
  assert.equal(c.snapshot().rows.length,2);assert.equal(c.canPractice(),false)
  ask(2);assert.equal(c.planHumanReply(f[2].options[0].value).holdAudio,true);assert.equal(c.snapshot().rows.length,2);reply(f[2].options[0].value)
  const next=c.verifiedContinuation('opening_preference')?.realtimeInput.text;assert.ok(next?.includes(f[3].question));assert.ok(next?.includes('Verified neutral preference'))
  ask(3);reply(f[3].options[0].value);const anchor=c.verifiedContinuation('support_focus')?.realtimeInput.text
  assert.ok(anchor?.includes(relaxTransitionInstruction(coachId,'neutral_anchor',locale)));assert.ok(anchor?.includes(f[4].question));assert.equal(c.canPractice(),false)
  const {expressAttunementInvitation}=await import('../lib/coaching/express-relax-attunement.mjs');assert.equal(f[5].question,expressAttunementInvitation(coachId,locale));assert.equal(expressRelaxScript(coachId,locale).length,3)
 }
 assert.equal(expressRelaxScript('merlin','es').length,3);assert.ok(expressRelaxGuidance('merlin','es',{nonpersonal:true}).includes((await import('../lib/coaching/express-relax-attunement.mjs')).expressAttunementText('merlin','es','perspective')))
})

test('native protocol and shared live captions use identical bounded segment assembly',async()=>{
 const {assembleObservedInputCaption}=await import('../lib/coaching/gemini-caption-assembly.mjs')
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 for(const [locale,parts,expected] of [['ru',['очень','Я','очень'],'Я очень очень'],['en',['very','I am','very'],'I am very very'],['es',['muy','Estoy','muy'],'Estoy muy muy']]){
  const offsets=[[2,3],[1,2],[3,4]],e={},c=createAntiStressObservedTranscript()
  let text=''
  for(let i=0;i<parts.length;i++){
   const [start,end]=offsets[i]
   text=assembleObservedInputCaption(e,text,{input:parts[i],inputStart:start,inputEnd:end})
   c.observe({inputTranscription:{text:parts[i],finished:true,startOffset:start+'s',endOffset:end+'s'}},i+1)
  }
  assert.equal(text,expected,locale)
  assert.equal(c.observe({turnComplete:true},10)[0].text,expected)
 }
 const c=createAntiStressObservedTranscript()
 c.observe({inputTranscription:{text:'Да',finished:true,startOffset:'1s',endOffset:'3s'}},1)
 c.observe({inputTranscription:{text:'Нет',finished:true,startOffset:'2s',endOffset:'4s'}},2)
 assert.equal(c.observe({turnComplete:true},3)[0].rejected,true)
 const e={}
 assert.equal(assembleObservedInputCaption(e,'',{input:'x'.repeat(8001)}),'')
 assert.equal(e.captionRejected,true)
})


test('profile Talk dispatches the selected format, while Meet keeps the trusted native voice path without a second Play',async()=>{
 const {readFile}=await import('node:fs/promises')
 const {runInNewContext}=await import('node:vm')
 const source=await readFile(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const button=source.split('data-coach-selected-format=')[1]?.split('</button>')[0]
 assert.ok(button)
 assert.match(button,/onClick=\{event=>startQuickFormat\(event\.nativeEvent\.isTrusted\)\}/)
 assert.match(button,/aria-describedby=\{smartStartSelected&&smartStartVoiceAllowed\?'hh-profile-smart-start-voice':!smartStartSelected&&!separateEntry&&nativeOwner\?'hh-profile-live-voice-notice':undefined\}/)
 assert.match(source,/smartStartSelected&&smartStartVoiceAllowed&&<p[^>]*id="hh-profile-smart-start-voice">\{smartGuideLabels\(lang\)\.voiceNotice\}/)
 const open=source.split(' function openSmartStart(trusted=false){')[1]?.split(' function dismissSmartStart(')[0]
 assert.ok(open)
 assert.match(open,/if\(trusted!==true\|\|/)
 assert.match(open,/if\(smartStartVoiceAllowed&&standardVoiceNoticeVisible\(document\.getElementById\('hh-profile-smart-start-voice'\)\)\)\{[\s\S]*?smartStartRef\.current\?\.start\(true\)[\s\S]*?else setSmartStartScope\(visit\)/)
 assert.match(source,/quickLanding&&nativeOwner&&!smartStartSelected&&!separateEntry&&!disclosedModuleId&&<details[^>]*><summary id="hh-profile-live-voice-notice"/)
 const smartStart=await readFile(new URL('../components/my-coach-smart-start.jsx',import.meta.url),'utf8')
 assert.match(smartStart,/<small id=\{heading\+'-voice'\}>\{voiceStartNotice\}<\/small>/)
 assert.match(smartStart,/data-smart-start-voice-confirm aria-describedby=\{heading\+'-voice'\}/)
 const dispatcher=source.split(' function startQuickFormat(trusted){')[1]?.split(' const quickCourseChooser=')[0]
 assert.ok(dispatcher)
 const calls=[]
 const session={id:'goal_result'}
 const launch=(trusted,quickSession,quickHref='/chosen',quickEntry=null,blocked={})=>runInNewContext('(function(trusted){'+dispatcher+')(trusted)',{
  trusted,quickVoiceModule:quickSession,guidedSelected:quickEntry?.execution==='local-authored-guidance',quickHref,quickEntry,entryPending:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
  entryRecoveryVisible:false,nativeOwnerPending:false,accountSaving:false,accountId:null,launchIntent:{kind:'session'},mainEntry:null,...blocked,
  openSmartStart:click=>calls.push(['smart-start',click]),
  openRelax:(click,direct)=>calls.push(['relax',click,direct]),
  selectModule:(row,click)=>calls.push([row.id,click]),router:{push:href=>calls.push([href])}
 })
 const relax={id:'express-relax'}
 const life={id:'life-coaching'},express={id:'express-coaching'}
 const lifeHref='/en/coaching/sessions?coach=mira&greetingProgram=clarity&start=life-coaching'
 const expressHref='/en/coaching/intake?express=1&coach=mira'
 launch(false,session)
 launch(false,null,lifeHref,life)
 launch(false,null,expressHref,express)
 launch(false,null,'/chosen',relax)
 launch(true,null,null)
 launch(true,null,null,relax)
 launch(true,null,lifeHref,life,{entryRecoveryVisible:true})
 launch(true,null,lifeHref,life,{nativeOwnerPending:true})
 for(const blocked of [{entryPending:true},{gate:{busy:true}},{chosen:{current:true}},{switching:{current:true}}])launch(true,session,'/chosen',relax,blocked)
 launch(true,null)
 launch(true,null,'/en/my-coach/programs/basic-coaching',{id:'dreams-coaching'})
 assert.deepEqual(calls,[],'Untrusted clicks, unavailable formats and course-only entries cannot navigate')
 launch(true,session)
 launch(true,null,lifeHref,life)
 launch(true,null,expressHref,express)
 launch(true,null,'/chosen',relax)
 launch(true,session,'/chosen',relax)
 const expected=[[session.id,true],[lifeHref],[expressHref],['relax',true,true],['relax',true,true]]
 assert.deepEqual(calls,expected)
 const tarot={id:'module_tarot_session_v1'}
 launch(false,tarot,'/tarot',tarot)
 assert.deepEqual(calls,expected)
 launch(true,tarot,'/tarot',tarot)
 expected.push([tarot.id,true])
 assert.deepEqual(calls,expected)
 const smart={id:'smart-start'}
 launch(false,null,'/chosen',smart)
 assert.deepEqual(calls,expected)
 launch(true,null,'/chosen',smart)
 launch(true,null,'/chosen',smart,{smartStartVoiceAllowed:true})
 assert.deepEqual(calls,[...expected,['smart-start',true],['smart-start',true]])
 const guided={id:'new-year-dream-session',execution:'local-authored-guidance'},guidedHref='/en/my-coach/programs/new-year-dream-session?coach=mira'
 launch(false,null,guidedHref,guided);launch(true,null,null,guided)
 assert.deepEqual(calls,[...expected,['smart-start',true],['smart-start',true]])
 launch(true,null,guidedHref,guided)
 assert.deepEqual(calls,[...expected,['smart-start',true],['smart-start',true],[guidedHref]])
 const meet=source.split('data-coach-greeting-acquaintance')[1]?.split('</button>')[0]
 assert.ok(meet)
 assert.match(meet,/onClick=\{event=>openAcquaintance\(event\.nativeEvent\.isTrusted\)\}/)
 assert.match(meet,/aria-describedby=\{nativeOwner\?'hh-greeting-native-voice'/)
 assert.match(source,/id="hh-greeting-native-voice"/)
 assert.match(source,/openNativeVoice\('acquaintance','acquaintance_public',startVoice\)/)
 assert.match(source,/if\(trusted===true\)\{flushSync\(\(\)=>setNativeRequest\(request\)\);nativeStartRef.current\?\.start\(true\)/)
})
