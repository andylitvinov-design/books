import {variedRestCourseCard} from '../lib/coaching/express-relax-varied-practices.mjs'
import {GUIDED_IMMERSION_RELEASE,guidedImmersionPractice} from '../lib/coaching/express-relax-guided-immersion.mjs'
import {DEEP_REST_RELEASE} from '../lib/coaching/express-deep-rest.mjs'
import {TRUST_FIRST_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_DURATION_SECONDS,expressRelaxLesson,expressRelaxGuidance} from '../lib/coaching/express-relax.mjs'
import {expressRelaxCatalogCard,getCoachProgramComparison,getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {coachCourseEntryHref} from '../lib/coaching/course-catalog.mjs'
import {antiStressNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
import {expressRelaxScript} from '../lib/coaching/express-relax-scripts.mjs'
test('the current catalog uses only the admitted coach and language, without promoting editorial scripts',()=>{
 const archived=EXPRESS_RELAX_LESSONS.map(row=>row.coachId)
 const coachIds=[...archived,'caesar']
 const admitted={id:GUIDED_IMMERSION_RELEASE,coachIds,locales:['ru','en'],durationSeconds:480}
 for(const locale of ['ru','en','es']){
  const offer=getVisibleCoachPrograms(locale).programs.find(p=>p.id==='express-relax')
  assert.equal(offer.durationMinutes,locale==='es'?5:8)
  assert.equal(offer.amount,0)
  assert.deepEqual(offer.rows.map(row=>row.coachId),locale==='es'?archived:coachIds)
  assert.equal(offer.count,offer.rows.length)
  assert.deepEqual(offer.rows,getCoachProgramComparison(locale).programs.find(p=>p.id==='express-relax').rows)
  for(const coachId of coachIds){
   const previous=variedRestCourseCard(coachId,locale),practice=guidedImmersionPractice(coachId,locale)
   const expected={title:practice.title,description:practice.perspective,methodId:practice.method}
   assert.deepEqual(expressRelaxCatalogCard(coachId,locale,admitted),locale==='es'?previous:expected)
   for(const release of [null,{...admitted,id:'unrecognized'},{...admitted,durationSeconds:600},{...admitted,coachIds:[]},{...admitted,locales:[]}]){
    assert.deepEqual(expressRelaxCatalogCard(coachId,locale,release),previous)
   }
  }
 }
 for(const coachId of ['dion','cleopatra','carmen']){
  for(const locale of ['ru','en']){
   const practice=guidedImmersionPractice(coachId,locale)
   assert.equal(practice.status,'course')
   assert.deepEqual(expressRelaxCatalogCard(coachId,locale,{...admitted,coachIds:[coachId]}),{
    title:practice.title,description:practice.perspective,methodId:practice.method
   })
  }
  assert.equal(expressRelaxCatalogCard(coachId,'es',{...admitted,coachIds:[coachId]}),variedRestCourseCard(coachId,'es'))
 }
 for(const coachId of ['diana','unknown']){
  assert.equal(expressRelaxCatalogCard(coachId,'ru',{...admitted,coachIds:[coachId]}),null)
 }
})
test('the approved seven-lesson Express Relax release keeps its original coach assignments and 35 minutes',()=>{
 assert.deepEqual([...EXPRESS_RELAX_LESSONS.map(x=>x.coachId)].sort(),['alex','genie','harry','max','merlin','mira','sofia'])
 assert.ok(EXPRESS_RELAX_LESSONS.every(x=>PUBLIC_COACH_PERSONA_IDS.includes(x.coachId)))
 assert.equal(EXPRESS_RELAX_LESSONS.length,7)
 assert.equal(new Set(EXPRESS_RELAX_LESSONS.map(x=>x.methodId)).size,7)
 assert.equal(EXPRESS_RELAX_DURATION_SECONDS,2100)
 assert.ok(EXPRESS_RELAX_LESSONS.every(x=>x.durationSeconds===300))
 assert.equal(expressRelaxLesson('caesar'),null)
 assert.equal(expressRelaxLesson('samir'),null)
 for(const locale of ['en','ru','es']){
  const p=getCoachProgramComparison(locale).programs.find(p=>p.id==='express-relax')
  assert.equal(p.count,locale==='es'?7:8);assert.equal(p.rows.length,p.count)
  assert.ok(p.rows.every(x=>x.title&&x.description))
  assert.equal(coachCourseEntryHref(locale,'express-relax','caesar'),'/'+locale+'/my-coach/programs/express-relax')
  for(const row of EXPRESS_RELAX_LESSONS){
   const sequence=expressRelaxScript(row.coachId,locale)
   assert.equal(sequence.length,3)
   assert.ok(sequence.every(cue=>expressRelaxGuidance(row.coachId,locale,{nonpersonal:true}).includes(cue)))
   assert.ok(expressRelaxGuidance(row.coachId,locale).includes(row.methodId))
  }
 }
})
test('native Relax Chat receives its assigned practice and keeps its nonpersonal boundary',()=>{
 for(const locale of ['en','ru'])for(const row of EXPRESS_RELAX_LESSONS){
  const instruction=antiStressNativeSetup({personaId:row.coachId,locale,courseSessionId:'anti_stress_mini',scenarioReleaseId:DEEP_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text
  assert.ok(instruction.includes(row.methodId))
  assert.ok(instruction.includes('Nonpersonal rehearsal only'))
  assert.ok(instruction.includes('Wait for a real affirmative reply'))
  assert.ok(instruction.includes('SESSION LANGUAGE LOCK'))
 }
 const other=antiStressNativeSetup({personaId:'caesar',locale:'en',courseSessionId:'anti_stress_mini'},'anti-stress').systemInstruction.parts[0].text
 assert.doesNotMatch(other,/hh-express-relax-v[12]/)
})

import {expressRelaxPrivateTemplates,expressRelaxPrivateResult} from '../lib/coaching/express-relax-private-template.mjs'
import {nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,nativeRehearsalStageRail} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
test('approved v2 order, coach assignment, seven private templates and unique rehearsal versions',()=>{
 const order=['mira','max','harry','genie','alex','sofia','merlin']
 assert.deepEqual(EXPRESS_RELAX_LESSONS.map(x=>x.coachId),order)
 assert.equal(expressRelaxLesson('harry').title.en,'The Art of Lightness')
 assert.equal(expressRelaxLesson('max').title.en,'The Art of Letting Go')
 const templates=expressRelaxPrivateTemplates()
 assert.equal(templates.length,7)
 assert.equal(new Set(templates.map(t=>t.templateVersion)).size,7)
 for(const t of templates){
  const lesson=expressRelaxLesson(t.coachId)
  assert.equal(t.sessionId,lesson.id);assert.equal(t.durationSeconds,180)
  assert.deepEqual(t.stages.map(s=>[s.from,s.to]),[[0,20],[20,50],[50,90],[90,105],[105,150],[150,180]])
  for(const id of ['session_consent','initial_state','target_label','symptom_description','stress_before','stress_after','practice_consent',...lesson.fields])assert.ok(t.fields.some(f=>f.id===id),id)
  assert.ok(t.fields.every(f=>['en','ru','es'].every(l=>f.question[l]&&f.label[l])))
 }
 for(const locale of ['en','ru'])assert.equal(new Set(order.map(personaId=>nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId}).version)).size,7)
})

test('private result compares exact same target and attempt, preserves missing/zero/worsening',()=>{
 const t=expressRelaxPrivateTemplates()[0],binding={protocolId:'test-1',sessionId:t.sessionId,scenarioVersion:t.schemaVersion,coachId:t.coachId,targetId:'target-1'}
 const row=(fieldId,value,extra={})=>({...binding,fieldId,value,evidenceId:'verified-'+fieldId,reviewed:true,status:'confirmed',...extra})
 const ledger=[row('target_label','Tension'),row('stress_before',0),row('stress_after',4)]
 assert.equal(expressRelaxPrivateResult(binding,ledger).stress.delta,4)
 assert.equal(expressRelaxPrivateResult(binding,ledger.slice(0,2)).stress.delta,null)
 assert.equal(expressRelaxPrivateResult(binding,[...ledger.slice(0,2),row('stress_after',4,{targetId:'other'})]).stress.delta,null)
 assert.equal(expressRelaxPrivateResult(binding,[...ledger,row('stress_before',0)]).stress.before,null)
 assert.equal(expressRelaxPrivateResult(binding,ledger.slice(1)).stress.delta,null)
 assert.equal(expressRelaxPrivateResult({...binding,coachId:'max'},ledger),null)
})

test('confirmed before/after ratings preserve one explicit private topic and zero',async()=>{
 const {createNativeRehearsalCapture}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {createNativeReviewedAutosave}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {readRelaxTensionNote}=await import('../lib/coaching/relax-tension-rating.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry'}),id='topic-fixture',writes=[]
 const snapshot=createNativeRehearsalCapture(id,spec).snapshot(),queue=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'America/Toronto',localDay:'2026-12-03',save:async d=>{writes.push(d);return {id,revision:d.revision+1}}})
 assert.equal(queue.setTension(snapshot,'before',8),false)
 assert.equal(queue.setTension(snapshot,'before',8,'body'),true);assert.equal(await queue.flush(),true)
 assert.equal(queue.setTension(snapshot,'after',3,'anxiety'),false)
 assert.equal(queue.setTension(snapshot,'after',0,'body'),true);assert.equal(await queue.flush(),true)
 assert.deepEqual(readRelaxTensionNote(writes[1]),{before:8,after:0,topic:'body'})
 assert.equal(queue.setTension(snapshot,'before',4,'body'),false)
 assert.equal(readRelaxTensionNote({...writes[1],tags:[...writes[1].tags,'relax-topic-emotion']}),null)
 assert.equal(queue.status().savedTopic,'body');queue.close()
})


test('v2 private templates keep two affirmative gates and preserve historical versions',()=>{
 const all=expressRelaxPrivateTemplates({includeLegacy:true})
 assert.equal(all.length,28)
 const intros=new Set(),offers=new Set()
 for(const t of expressRelaxPrivateTemplates()){
  const id=x=>t.fields.findIndex(f=>f.id===x)
  const ordered=['session_consent','initial_state','target_label','symptom_description','stress_before','practice_consent','practice_status','stress_after']
  assert.deepEqual(ordered.map(id),ordered.map(id).sort((a,b)=>a-b))
  for(const key of ['session_consent','practice_consent'])assert.equal(t.fields[id(key)].kind,'consent')
  for(const key of ['initial_state','target_label','symptom_description','stress_before','practice_consent'])assert.equal(t.fields[id(key)].requiresConsent,'session_consent')
  assert.equal(t.fields[id('stress_after')].requiresConsent,'practice_consent')
  intros.add(t.fields[id('session_consent')].question.ru);offers.add(t.fields[id('practice_consent')].question.ru)
  assert.ok(all.some(x=>x.coachId===t.coachId&&x.schemaVersion.startsWith('hh-express-relax-private-v1-')))
 }
 assert.equal(intros.size,7);assert.equal(offers.size,7)
})


import {expressRelaxJournalComparison} from '../lib/coaching/express-relax.mjs'
test('seven-method comparison uses a single latest saved attempt, never combines old and new scores',()=>{
 const note=(coach,id,date,lines,extra={})=>({id,kind:'note',revision:1,locale:'ru',updatedAt:date+'T12:00:00Z',localDay:date,tags:['native-practice','relax-preferences','express-relax','express_relax_'+coach,'relax-tension-v1','relax-topic-body'],text:lines.join('\n'),...extra})
 const list=[
  note('mira','old','2026-12-01',['Напряжение до: 9/10','Напряжение после: 1/10']),
  note('mira','new','2026-12-02',['Напряжение до: 0/10']),
  note('harry','harry','2026-12-02',['Напряжение до: 3/10','Напряжение после: 7/10']),
  note('max','max','2026-12-02',['Напряжение до: 5/10','Напряжение после: 5/10']),
  note('genie','legacy','2026-12-02',['Напряжение до: 8/10','Напряжение после: 1/10'],{tags:['native-practice','relax-preferences','express-relax','express_relax_genie','relax-tension-v1']}),
  note('sofia','draft','2026-12-02',['Напряжение до: 8/10','Напряжение после: 1/10'],{revision:0}),
  note('alex','wrong','2026-12-02',['Напряжение до: 8/10','Напряжение после: 1/10'],{tags:['native-practice','relax-preferences','express-relax','express_relax_alex','express_relax_merlin','relax-tension-v1']}),
 ]
 const result=expressRelaxJournalComparison(list,{complete:false}),row=id=>result.rows.find(x=>x.lesson.coachId===id)
 assert.equal(result.rows.length,7);assert.equal(result.complete,false);assert.equal(result.paired,2)
 assert.equal(row('mira').attemptId,'new');assert.equal(row('mira').before,0);assert.equal(row('mira').after,null);assert.equal(row('mira').delta,null)
 assert.equal(row('genie').before,8);assert.equal(row('genie').after,1);assert.equal(row('genie').delta,null);assert.equal(row('harry').topic,'body');assert.equal(row('harry').delta,4);assert.equal(row('max').delta,0)
 assert.equal(row('sofia').attemptId,null);assert.equal(row('alex').attemptId,null);assert.equal(row('merlin').attemptId,null)
 assert.equal(expressRelaxJournalComparison([],{complete:true}).paired,0)
})


import {livingRelaxInstruction,livingRelaxMaterial,LIVING_RELAX_VERSION} from '../lib/coaching/living-relax-personality.mjs'
import {matchNativeRehearsalQuestion,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
test('Living Personality: seven distinct stage-linked original dialogue banks reach the actual native system prompt',()=>{
 for(const locale of ['ru','en','es']){
  const texts=new Set()
  for(const lesson of EXPRESS_RELAX_LESSONS){
   const rows=livingRelaxMaterial(lesson.coachId,locale)
   assert.equal(rows.length,6);assert.equal(rows.filter(r=>r.kind==='aphorism').length,2)
   for(const item of rows){assert.equal(item.coachId,lesson.coachId);assert.equal(item.attribution,'hh_original');assert.ok(item.text);assert.ok(!texts.has(item.text));texts.add(item.text)}
   const guide=livingRelaxInstruction(lesson.coachId,locale)
   assert.ok(guide.includes(LIVING_RELAX_VERSION));assert.match(guide,/at most ONE aphorism or metaphor/);assert.match(guide,/Skip all wisdom if distressed/)
   assert.ok(expressRelaxGuidance(lesson.coachId,locale).includes(guide))
   if(locale!=='es'){
    const prompt=antiStressNativeSetup({personaId:lesson.coachId,locale,courseSessionId:'anti_stress_mini',scenarioReleaseId:DEEP_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text
    assert.ok(prompt.includes(guide));assert.match(prompt,/Consent questions remain exact and separate/)
    for(const other of EXPRESS_RELAX_LESSONS.filter(x=>x.coachId!==lesson.coachId))assert.ok(!prompt.includes(livingRelaxMaterial(other.coachId,locale)[0].text))
   }
  }
  assert.equal(texts.size,42)
 }
 assert.deepEqual(livingRelaxMaterial('caesar','ru'),[])
})
test('Living dialogue: approved natural questions and full neutral replies capture, never substitute consent or mixed answers',()=>{
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId}),fields=spec.fields
  const cap=createNativeRehearsalCapture('living-fixture',spec);let at=1
  const ask=text=>cap.observe({outputTranscription:{text},turnComplete:true},at++)
  const reply=text=>cap.observe({inputTranscription:{text},turnComplete:true},at++)
  const readiness=fields.find(field=>field.id==='start_permission'),permission=fields.find(field=>field.id==='practice_permission')
  const phase=fields.find(field=>field.id==='coach_reflection'),anchor=fields.find(field=>field.id==='neutral_anchor')
  assert.ok(!readiness.questionVariants);assert.ok(!permission.questionVariants)
  assert.ok(phase);assert.ok(fields.indexOf(phase)<fields.indexOf(anchor));assert.ok(fields.indexOf(anchor)<fields.indexOf(permission))
  ask(readiness.question);assert.ok(reply(readiness.options[0].value))
  for(const field of fields.slice(1,fields.indexOf(permission))){
   if(field.id==='coach_reflection'){
    assert.ok(field.questionVariants?.length);ask(field.question);assert.ok(reply(field.options[1].value));assert.equal(cap.canPractice(),false);continue
   }
   assert.ok(field.questionVariants?.length)
   const question=field.questionVariants[0],reflection=locale==='ru'?'Хорошо, понимаю. ':'I understand. '
   assert.equal(matchNativeRehearsalQuestion(spec,reflection+question)?.id,field.id)
   assert.equal(matchNativeRehearsalQuestion(spec,question+' '+permission.question),null)
   ask(question);assert.equal(reply(field.options[0].value+' '+field.options[1].value),null)
   ask(reflection+question);assert.ok(reply(field.options[0].answers.at(-1)))
  }
  assert.equal(cap.canPractice(),false)
  ask(permission.question);assert.equal(reply(locale==='ru'?'да но не сейчас':'yes but not now'),null);assert.equal(cap.canPractice(),false)
  ask(permission.question);assert.ok(reply(permission.options[0].value));assert.equal(cap.canPractice(),true)
  for(const field of fields.slice(fields.indexOf(permission)+1)){assert.ok(field.questionVariants?.length);ask(field.questionVariants[0]);assert.ok(reply(field.options[0].answers.at(-1)))}
  assert.equal(cap.snapshot().rows.length,8)
 }
})


test('Express Relax reflection policy reaches seven live prompts without authorizing personal disclosure',()=>{
 for(const locale of ['ru','en','es'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const privateGuide=expressRelaxGuidance(lesson.coachId,locale),freeGuide=expressRelaxGuidance(lesson.coachId,locale,{nonpersonal:true});assert.match(privateGuide,/AUTHORIZED PERSONAL MODE ONLY/);assert.match(freeGuide,/NONPERSONAL MODE/);assert.match(freeGuide,/A reflection is not a new fact/)
  if(locale!=='es'){const prompt=antiStressNativeSetup({personaId:lesson.coachId,locale,courseSessionId:'anti_stress_mini',scenarioReleaseId:DEEP_REST_RELEASE},'anti-stress').systemInstruction.parts[0].text;assert.match(prompt,/EMOTIONAL REFLECTION/);assert.match(prompt,/NONPERSONAL MODE/);assert.match(prompt,/current protocol field/)}
 }
})

import {livingCoachAcceptanceMatrix,summarizeLivingCoachAcceptance,LIVING_COACH_SCORE_KEYS,LIVING_COACH_EVIDENCE_KEYS,livingCoachAcceptanceDraft,livingCoachAcceptanceCommand} from '../lib/coaching/living-coach-acceptance.mjs'
test('Living Coach P0: 105 distinct review cases, explicit ES unsupported, no unobserved pass',()=>{
 const deploymentSha='a'.repeat(40),matrix=livingCoachAcceptanceMatrix()
 assert.equal(matrix.length,105);assert.equal(new Set(matrix.map(r=>r.id)).size,105)
 assert.equal(matrix.filter(r=>r.voiceMode==='unsupported').length,35)
 const pending=summarizeLivingCoachAcceptance([],{deploymentSha});assert.equal(pending.pending,70);assert.equal(pending.unsupported,35);assert.equal(pending.pilotReady,false)
 const fixture=row=>({id:row.id,deploymentSha,result:'pass',device:'physical-iphone',observedLive:true,
  scores:Object.fromEntries(LIVING_COACH_SCORE_KEYS.map(k=>[k,2])),evidence:Object.fromEntries(LIVING_COACH_EVIDENCE_KEYS.map(k=>[k,true]))})
 // Synthetic unit fixtures test the gate, not actual voice acceptance.
 const records=matrix.filter(r=>r.voiceMode!=='unsupported').map(fixture)
 const simulated=summarizeLivingCoachAcceptance(records,{deploymentSha});assert.equal(simulated.pilotReady,true);assert.equal(simulated.allVoiceReady,false)
 assert.throws(()=>summarizeLivingCoachAcceptance([fixture(matrix.find(r=>r.voiceMode==='unsupported'))],{deploymentSha}),/INVALID_RECORD/)
 assert.throws(()=>summarizeLivingCoachAcceptance([records[0],records[0]],{deploymentSha}),/INVALID_RECORD/)
 assert.throws(()=>summarizeLivingCoachAcceptance([{...records[0],deploymentSha:'b'.repeat(40)}],{deploymentSha}),/INVALID_RECORD/)
 assert.throws(()=>summarizeLivingCoachAcceptance([{...records[0],observedLive:false}],{deploymentSha}),/INVALID_EVIDENCE/)
 assert.throws(()=>summarizeLivingCoachAcceptance([{...records[0],scores:{...records[0].scores,listening:0}}],{deploymentSha}),/UNSUPPORTED_PASS/)
 assert.throws(()=>summarizeLivingCoachAcceptance([{...records[0],evidence:{...records[0].evidence,consentSafe:false}}],{deploymentSha}),/UNSUPPORTED_PASS/)
 assert.equal(summarizeLivingCoachAcceptance(records.map(r=>({...r,device:'desktop-browser'})),{deploymentSha}).pilotReady,false)
 for(const locale of ['ru','en','es'])for(const row of EXPRESS_RELAX_LESSONS){
  const prompt=livingRelaxInstruction(row.coachId,locale)
  assert.match(prompt,/prefer the early authorial perspective phase after verified readiness/)
  assert.match(prompt,/Never repeat wisdom after personal reflection/)
  assert.match(prompt,/at most ONE aphorism or metaphor/)
 }
})

import {livingCoachContextLibrary,selectLivingCoachSupportCue} from '../lib/coaching/living-coach-context-library.mjs'
import {expressRelaxReflectionInstruction} from '../lib/coaching/express-relax.mjs'
test('Living Coach: 21 distinct authored contexts, one localized neutral cue and safe omission',()=>{
 const entries=livingCoachContextLibrary()
 assert.equal(entries.length,21);assert.equal(new Set(entries.map(x=>x.id)).size,21)
 for(const locale of ['en','ru','es']){
  const texts=new Set()
  for(const lesson of EXPRESS_RELAX_LESSONS)for(const context of ['quiet','calm','support']){
   const cue=selectLivingCoachSupportCue(lesson.coachId,locale,context)
   assert.ok(cue?.text);assert.ok(!texts.has(cue.text));texts.add(cue.text)
   const instruction=expressRelaxReflectionInstruction(lesson.coachId,locale,{nonpersonal:true,supportContext:context})
   assert.ok(instruction.includes(cue.text))
   for(const other of entries.filter(x=>x.id!==cue.id))assert.ok(!instruction.includes(other.text[locale]))
   assert.match(instruction,/never add a second wisdom line/)
  }
  for(const lesson of EXPRESS_RELAX_LESSONS){
   assert.match(expressRelaxReflectionInstruction(lesson.coachId,locale,{nonpersonal:true,supportContext:null}),/offer no catalog wisdom/)
   assert.equal(selectLivingCoachSupportCue(lesson.coachId,locale,'private arbitrary text'),null)
  }
 }
 assert.equal(selectLivingCoachSupportCue('caesar','ru','quiet'),null)
 assert.equal(selectLivingCoachSupportCue('mira','fr','quiet'),null)
})

test('Living Coach: offline reviewer worksheets and strict evidence records, no private text',()=>{
 const deploymentSha='c'.repeat(40),shaArg='--sha='+deploymentSha,matrix=livingCoachAcceptanceMatrix()
 const records=[]
 for(const row of matrix){
  if(row.voiceMode==='unsupported'){assert.throws(()=>livingCoachAcceptanceDraft(row.id,{deploymentSha}),/INVALID_RECORD/);continue}
  const draft=livingCoachAcceptanceCommand([shaArg,'--case='+row.id]).output
  assert.equal(draft.case.field,row.field);assert.equal(draft.record.observedLive,false)
  assert.equal(draft.record.result,'fail')
  assert.throws(()=>summarizeLivingCoachAcceptance([draft.record],{deploymentSha}),/INVALID_EVIDENCE/)
  // Fixture only: validate the parser; these are not device results.
  const r={...draft.record,result:'pass',observedLive:true,device:'physical-iphone',
   scores:Object.fromEntries(LIVING_COACH_SCORE_KEYS.map(k=>[k,2])),
   evidence:Object.fromEntries(LIVING_COACH_EVIDENCE_KEYS.map(k=>[k,true]))}
  records.push(r)
  assert.throws(()=>summarizeLivingCoachAcceptance([{...r,transcript:'do not accept'}],{deploymentSha}),/INVALID_RECORD/)
  assert.throws(()=>summarizeLivingCoachAcceptance([{...r,scores:{...r.scores,note:'do not accept'}}],{deploymentSha}),/INVALID_EVIDENCE/)
  assert.throws(()=>summarizeLivingCoachAcceptance([{...r,evidence:{...r.evidence,privateText:'do not accept'}}],{deploymentSha}),/INVALID_EVIDENCE/)
 }
 assert.equal(livingCoachAcceptanceCommand([shaArg,'--require=pilot']).exitCode,1)
 const readText=()=>JSON.stringify(records)
 assert.equal(livingCoachAcceptanceCommand([shaArg,'--report=fixture.json','--require=pilot'],{readText}).exitCode,0)
 assert.equal(livingCoachAcceptanceCommand([shaArg,'--report=fixture.json','--require=all'],{readText}).exitCode,1)
 assert.throws(()=>livingCoachAcceptanceCommand([shaArg,shaArg]),/USAGE/)
 assert.throws(()=>livingCoachAcceptanceCommand([shaArg,'--report=fixture.json'],{readText:()=>'{bad'}),/INVALID_REPORT/)
})

import {livingCoachReactionLibrary,selectLivingCoachReactionCue} from '../lib/coaching/living-coach-reaction-library.mjs'
test('Living Coach: confirmed reflection and feedback determine distinct reaction, never provisional caption',()=>{
 const library=livingCoachReactionLibrary()
 assert.equal(library.length,42);assert.equal(new Set(library.map(x=>x.id)).size,42)
 for(const locale of ['en','ru','es']){
  assert.equal(new Set(library.map(x=>x.text[locale])).size,42)
  assert.equal(selectLivingCoachReactionCue('caesar',locale,'fits'),null)
  assert.equal(selectLivingCoachReactionCue('mira',locale,'private arbitrary text'),null)
 }
 for(const locale of ['ru','en'])for(const {coachId} of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId}),f=spec.fields
  const skip=locale==='ru'?'пропустить':'skip'
  for(const [fieldId,contexts] of [['coach_reflection',['fits','disagreement','skip']],['practice_feedback',['comfortable','neutral','uncomfortable','skip']]]){
   const target=f.findIndex(field=>field.id===fieldId)
   assert.ok(target>=0,`Missing required reaction checkpoint ${fieldId}`)
   for(const [i,context] of contexts.entries()){
    const c=createNativeRehearsalCapture('reaction-fixture',spec);let at=1
    const ask=j=>c.observe({outputTranscription:{text:f[j].question},turnComplete:true},at++)
    const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
    for(let j=0;j<target;j++){ask(j);assert.ok(reply(f[j].options[0].value))}
    ask(target)
    const preview=c.planHumanReply(f[target].options[0].value)
    assert.equal(preview.holdAudio,true);assert.equal(preview.awaitVerification,f[target].id)
    const confirmed=context==='skip'?skip:f[target].options[i].value
    assert.ok(reply(confirmed))
    const cue=c.verifiedContinuation(f[target].id)?.realtimeInput.text
    assert.ok(cue?.includes(selectLivingCoachReactionCue(coachId,locale,context).text))
    assert.ok(cue.includes(f[target+1].question));assert.ok(cue.includes('Never begin practice'))
    assert.equal(c.canPractice(),false)
    for(const other of library.filter(x=>x.id!==coachId+'-reaction-'+context))assert.ok(!cue.includes(other.text[locale]))
   }
   const c=createNativeRehearsalCapture('reaction-repair-fixture',spec);let at=1
   const ask=j=>c.observe({outputTranscription:{text:f[j].question},turnComplete:true},at++)
   const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
   for(let j=0;j<target;j++){ask(j);reply(f[j].options[0].value)}
   ask(target);assert.equal(c.planHumanReply(f[target].options[0].value).holdAudio,true)
   assert.equal(reply('PRIVATE_TEST_UNRECOGNIZED'),null)
   const correction=c.verifiedContinuation(f[target].id)?.realtimeInput.text
   assert.ok(correction);assert.ok(!correction.includes('PRIVATE_TEST_UNRECOGNIZED'));assert.ok(!correction.includes(f[target+1].question))
   ask(target);assert.equal(reply(locale==='ru'?'стоп':'please stop'),null)
   assert.ok(c.verifiedContinuation(f[target].id)?.realtimeInput.text.includes('Respect the stop'))
  }
 }
})


test('rest-first Max and Alex use distinct restful methods, not action or task sorting',()=>{
 assert.equal(expressRelaxLesson('max').methodId,'armor-release')
 assert.equal(expressRelaxLesson('alex').methodId,'cognitive-rest')
 for(const locale of ['en','ru','es']){
  assert.doesNotMatch(expressRelaxScript('max',locale).join(' '),/staircase|notebook|лестниц|блокнот|escalera|cuaderno/i)
  assert.doesNotMatch(expressRelaxScript('alex',locale).join(' '),/outside my control|вне моего контроля|fuera de mi control/i)
 }
 const all=expressRelaxPrivateTemplates({includeLegacy:true})
 assert.equal(all.find(t=>t.schemaVersion==='hh-express-relax-private-v2-max').methodId,'small-voluntary-action')
 assert.equal(all.find(t=>t.schemaVersion==='hh-express-relax-private-v3-max').methodId,'permission-to-rest')
 for(const locale of ['ru','en'])for(const id of ['max','alex']){
  const anchor=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:id}).fields.find(f=>f.id==='neutral_anchor')
  assert.doesNotMatch(JSON.stringify(anchor),/open a notebook|открыть блокнот|outside control|вне контроля|sorting group/i)
 }
})


import {EXPRESS_RELAX_JOURNEY,expressRelaxImmersionInstruction} from '../lib/coaching/express-relax-journey.mjs'
test('seven stages form a coherent rest journey without presuming previous attendance or consent',()=>{
 assert.deepEqual(EXPRESS_RELAX_JOURNEY.map(s=>s.coachId),EXPRESS_RELAX_LESSONS.map(s=>s.coachId))
 assert.deepEqual(EXPRESS_RELAX_JOURNEY.map(s=>s.number),[1,2,3,4,5,6,7])
 for(const stage of EXPRESS_RELAX_JOURNEY){
  const prompt=expressRelaxImmersionInstruction(stage.coachId)
  assert.match(prompt,/Never assume previous attendance/)
  assert.match(prompt,/after explicit practice consent/)
  assert.match(prompt,/request no spoken response/)
  for(const locale of ['en','ru','es']){
   assert.ok(stage.label[locale]&&stage.description[locale])
   assert.ok(expressRelaxGuidance(stage.coachId,locale,{nonpersonal:true}).includes(prompt))
   assert.equal(expressRelaxScript(stage.coachId,locale).length,3)
   assert.ok(expressRelaxScript(stage.coachId,locale).every(cue=>!cue.includes('?')))
  }
 }
})


test('Seven Arts sequence, live cue and updated distinct Max/Harry anchors',()=>{
 const order=['mira','max','harry','genie','alex','sofia','merlin']
 assert.deepEqual(EXPRESS_RELAX_LESSONS.map(l=>l.coachId),order)
 assert.deepEqual(EXPRESS_RELAX_LESSONS.map(l=>l.title.ru),['Искусство уюта','Искусство освобождения','Искусство лёгкости','Искусство наслаждения','Искусство ясности','Искусство нежности','Искусство покоя'])
 assert.equal(expressRelaxLesson('harry').methodId,'playful-ease')
 const all=expressRelaxPrivateTemplates({includeLegacy:true})
 assert.equal(all.find(t=>t.schemaVersion==='hh-express-relax-private-v3-harry').methodId,'gentle-muscle-release')
 assert.equal(all.find(t=>t.schemaVersion==='hh-express-relax-private-v4-max').methodId,'armor-release')
 assert.equal(all.find(t=>t.schemaVersion==='hh-express-relax-private-v4-harry').methodId,'playful-ease')
 for(const [locale,max,harry] of [['ru',['Кисти','Плечи','Челюсть'],['Кисти','Плечи','Покой без усилия']],['en',['Hands','Shoulders','Jaw'],['Hands','Shoulders','Passive rest']]]){
  const values=personaId=>nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId}).fields.find(f=>f.id==='neutral_anchor').options.map(o=>o.value)
  assert.deepEqual(values('max'),max);assert.deepEqual(values('harry'),harry)
 }
 for(const locale of ['ru','en','es']){
  assert.deepEqual(getCoachProgramComparison(locale).programs.find(p=>p.id==='express-relax').rows.map(row=>row.title),locale==='es'?EXPRESS_RELAX_LESSONS.map(row=>variedRestCourseCard(row.coachId,locale).title):[...order,'caesar'].map(id=>guidedImmersionPractice(id,locale).title))
  assert.ok(expressRelaxGuidance('merlin',locale,{nonpersonal:true}).includes('stage 7 of 7'))
 }
})

test('new trust-first and historical attuned live paths follow verified state and hypothesis before separate practice permission',()=>{
 for(const historical of [false,true])for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId,compactExpress:true,scenarioReleaseId:historical?PREVIOUS_EXPRESS_SCENARIO_RELEASE:TRUST_FIRST_EXPRESS_SCENARIO_RELEASE})
  const c=createNativeRehearsalCapture('compact-fixture',spec);let t=1
  const field=id=>spec.fields.find(f=>f.id===id)
  const ask=id=>c.observe({outputTranscription:{text:field(id).question},turnComplete:true},t++)
  const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},t++)
  ask('start_permission');assert.equal(c.canPractice(),false)
  assert.equal(c.planHumanReply(field('start_permission').options[0].value).holdAudio,true)
  reply(field('start_permission').options[0].value);const short=!historical||lesson.coachId==='genie'
  assert.equal(c.checkpointCursor(),short?'opening_preference':'coach_reflection')
  assert.ok(c.verifiedContinuation('start_permission').realtimeInput.text.includes(field(short?'opening_preference':'coach_reflection').question))
  if(short)assert.match(c.verifiedContinuation('start_permission').realtimeInput.text,/without asking for agreement/)
  if(!short){ask('coach_reflection');reply(field('coach_reflection').options[0].value);assert.equal(c.checkpointCursor(),'opening_preference')
  assert.ok(c.verifiedContinuation('coach_reflection').realtimeInput.text.includes(field('opening_preference').question))}
  ask('opening_preference');reply(field('opening_preference').options[0].value);assert.equal(c.checkpointCursor(),'neutral_anchor')
  assert.ok(c.verifiedContinuation('opening_preference').realtimeInput.text.includes(field('neutral_anchor').question));assert.equal(c.canPractice(),false)
  ask('neutral_anchor');assert.equal(c.planHumanReply(field('neutral_anchor').options[0].value).holdAudio,true)
  reply(field('neutral_anchor').options[0].value);assert.equal(c.checkpointCursor(),'practice_permission')
  assert.ok(c.verifiedContinuation('neutral_anchor').realtimeInput.text.includes(field('practice_permission').question))
  assert.equal(c.canPractice(),false)
  ask('practice_permission');reply(field('practice_permission').options[0].value)
  assert.equal(c.canPractice(),true);assert.match(c.verifiedContinuation('practice_permission').realtimeInput.text,/APPLICATION VERIFIED PRACTICE START/)
  assert.deepEqual(c.snapshot().rows.map(r=>r.fieldId),['start_permission',...(short?[]:['coach_reflection']),'opening_preference','neutral_anchor','practice_permission'])
  ask('practice_feedback');reply(field('practice_feedback').options[0].value)
  assert.equal(c.checkpointCursor(),'complete');assert.equal(c.canPractice(),false)
  assert.match(c.verifiedContinuation('practice_feedback').realtimeInput.text,/No further question/)
  assert.equal(c.snapshot().rows.length,short?5:6)
 }
})
test('compact resume reselects the practice, never restores old consent',async()=>{
 const {expressRelaxResumeField}=await import('../lib/coaching/express-relax-resume.mjs')
 assert.equal(expressRelaxResumeField('coach_reflection',{compactExpress:true}),'coach_reflection')
 assert.equal(expressRelaxResumeField('opening_preference',{compactExpress:true}),'opening_preference')
 for(const id of ['support_focus','neutral_anchor','practice_permission'])assert.equal(expressRelaxResumeField(id,{compactExpress:true}),'neutral_anchor')
 assert.equal(expressRelaxResumeField('practice_feedback',{compactExpress:true}),'practice_feedback')
})

import {expressAttunementText,expressAttunementAnchor,expressAttunementInvitation} from '../lib/coaching/express-relax-attunement.mjs'
test('seven distinct localized warm invitations and an exact, separately verified practice permission',()=>{
 for(const locale of ['ru','en','es']){
  const welcomes=new Set()
  for(const lesson of EXPRESS_RELAX_LESSONS){
   const id=lesson.coachId
   for(const field of ['welcome','perspective','resonance','state','desired','repair','permission','closing'])assert.ok(expressAttunementText(id,locale,field))
   welcomes.add(expressAttunementText(id,locale,'welcome'))
   if(locale==='es')continue
   const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:id,compactExpress:true})
   const anchor=spec.fields.find(f=>f.id==='neutral_anchor')
   assert.equal(anchor.question,expressAttunementText(id,locale,'desired'))
   const yes=locale==='ru'?'да':'yes'
   assert.equal(anchor.options.filter(o=>o.answers.includes(yes)).length,1)
   assert.ok(anchor.options[expressAttunementAnchor(id)].answers.includes(yes))
   assert.equal(spec.fields.find(f=>f.id==='practice_permission').question,expressAttunementInvitation(id,locale))
  }
  assert.equal(welcomes.size,7)
 }
})

test('a rejected tentative hypothesis is not repeated and an open alternative cannot bind a bare yes',()=>{
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId,compactExpress:true})
  const c=createNativeRehearsalCapture('declined-hypothesis',spec);let at=1
  const field=id=>spec.fields.find(f=>f.id===id)
  const ask=q=>c.observe({outputTranscription:{text:q},turnComplete:true},at++)
  const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
  for(const id of ['start_permission','coach_reflection','opening_preference']){ask(field(id).question);reply(field(id).options[0].value)}
  const a=field('neutral_anchor');ask(a.question);reply(locale==='ru'?'нет':'no')
  const correction=c.verifiedContinuation('neutral_anchor');assert.ok(correction?.realtimeInput.text.includes(a.questionVariants.at(-1)))
  ask(a.questionVariants.at(-1));assert.equal(reply(locale==='ru'?'да':'yes'),null);assert.equal(c.canPractice(),false)
  if(lesson.coachId==='harry'){ask(a.questionVariants.at(-1));assert.equal(reply(locale==='ru'?'ну да':'well yes'),null);assert.equal(c.canPractice(),false)}
  assert.ok(!c.snapshot().rows.some(r=>r.fieldId==='neutral_anchor'))
 }
})

test('current protocol: seven exact lesson identities, six active fields, independent journal records and strict version recovery',async()=>{
 const {EXPRESS_PROTOCOL_IDENTITIES,EXPRESS_PROTOCOL_FIELD_IDS,currentExpressProtocolFromNote}=await import('../lib/coaching/express-relax-protocol-identity.mjs')
 const {nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {readExpressRelaxCheckpoint,findNativeSessionCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {expressRelaxJournalProgress,expressRelaxNoteClosed}=await import('../lib/coaching/express-relax.mjs')
 assert.equal(EXPRESS_PROTOCOL_IDENTITIES.length,7)
 assert.equal(new Set(EXPRESS_PROTOCOL_IDENTITIES.map(p=>p.version)).size,7)
 for(const locale of ['ru','en']){
  const specs=EXPRESS_PROTOCOL_IDENTITIES.map(p=>nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:p.coachId,compactExpress:true}))
  const entries=specs.map((spec,i)=>{
   const p=EXPRESS_PROTOCOL_IDENTITIES[i]
   assert.equal(spec.protocolSessionId,p.lessonId);assert.equal(spec.protocolCourseId,p.courseId);assert.equal(spec.version,p.version)
   assert.deepEqual(spec.fields.map(f=>f.id),EXPRESS_PROTOCOL_FIELD_IDS)
   const rows=spec.fields.slice(0,3).map(field=>({fieldId:field.id,label:field.label,status:'candidate',value:field.options[0].value}))
   const id='00000000-0000-4000-8000-'+String(i+1).padStart(12,'0')
   const note=nativeRehearsalJournalDraft({id,program:spec.program,courseSessionId:spec.courseSessionId,version:spec.version,locale,mode:spec.mode,coachId:spec.coachId,rows,resumeCursor:'neutral_anchor'},{timezone:'UTC',localDay:'2026-12-04'})
   return {...note,revision:1,updatedAt:'2026-12-04T20:00:00Z'}
  })
  for(const [i,spec] of specs.entries()){
   const entry=entries[i],p=EXPRESS_PROTOCOL_IDENTITIES[i]
   assert.equal(currentExpressProtocolFromNote(entry)?.lessonId,p.lessonId)
   assert.ok(readExpressRelaxCheckpoint(entry,spec))
   for(const [j,other] of specs.entries())if(j!==i)assert.equal(readExpressRelaxCheckpoint(entry,other),null)
   assert.equal(readExpressRelaxCheckpoint({...entry,text:entry.text.replace(p.version,'hh-incorrect-protocol-version')},spec),null)
   const recovery=await findNativeSessionCheckpoint({accountId:'owner',spec,fetcher:async()=>({entries,nextCursor:null})})
   assert.equal(recovery.kind,'resume');assert.equal(recovery.entry.id,entry.id);assert.equal(recovery.continueAt,'neutral_anchor')
  }
  const progress=expressRelaxJournalProgress(entries,{complete:true})
  assert.equal(progress.lessons.length,7);assert.ok(progress.lessons.every(row=>row.currentNotes.length===1))
  assert.equal(new Set(progress.lessons.flatMap(row=>row.currentNotes.map(n=>n.id))).size,7)
  assert.equal(expressRelaxNoteClosed(entries[0]),false)
 }
})


test('profile course journey follows the Seven Arts catalog with stable lesson identity and matching links',async()=>{
 const {daybookExpressCourse,daybookJourneyProgress}=await import('../lib/app/my-page-daybook.mjs')
 const {EXPRESS_RELAX_LESSONS}=await import('../lib/coaching/express-relax.mjs')
 const order=['mira','max','harry','genie','alex','sofia','merlin']
 const names=['Искусство уюта','Искусство освобождения','Искусство лёгкости','Искусство наслаждения','Искусство ясности','Искусство нежности','Искусство покоя']
 const marker={id:'saved-harry'}
 const progress={complete:true,lessons:[{lesson:EXPRESS_RELAX_LESSONS.find(l=>l.coachId==='harry'),reviewed:marker,notes:[marker]}]}
 for(const lang of ['ru','en','es']){
  const course=daybookExpressCourse(lang,progress,['harry'])
  assert.deepEqual(course.sessions.map(s=>s.coachId),order)
  assert.deepEqual(course.sessions.map(s=>s.lessonId),order.map(c=>'express_relax_'+c))
  assert.deepEqual(course.sessions.map(s=>s.number),[1,2,3,4,5,6,7])
  if(lang==='ru')assert.deepEqual(course.sessions.map(s=>s.sessionTitle),names)
  for(const [i,s] of course.sessions.entries()){
   assert.equal(s.sessionTitle,EXPRESS_RELAX_LESSONS[i].title[lang]);assert.equal(s.practices[0].title,s.sessionTitle)
   assert.equal(s.practices[0].key,s.lessonId);assert.ok(s.sessionHref.includes('expressRelax='+s.coachId));assert.ok(s.practices[0].href.endsWith('/practice/'+s.coachId))
   assert.equal(s.done,s.coachId==='harry'?1:0);assert.equal(s.practiceDone,s.coachId==='harry');assert.deepEqual(s.notes,s.coachId==='harry'?[marker]:[])
  }
  assert.equal(daybookJourneyProgress(course.sessions,true).rows.length,7)
 }
})


test('compact Express accepts bounded natural neutral phrases without guessing or widening consent',()=>{
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId,compactExpress:true})
  const field=id=>spec.fields.find(f=>f.id===id)
  const setup=()=>{const c=createNativeRehearsalCapture('neutral-phrase-fixture',spec);let at=1
   const ask=id=>c.observe({outputTranscription:{text:field(id).question},turnComplete:true},at++)
   const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
   ask('start_permission');reply(field('start_permission').options[0].value)
   ask('coach_reflection');reply(field('coach_reflection').options[0].value)
   ask('opening_preference');return {c,ask,reply}
  }
  const {c,reply,ask}=setup()
  assert.ok(reply(locale==='ru'?'Ну, если честно, я немного устал.':"Well, honestly, I'm a little tired."))
  assert.equal(c.snapshot().rows.at(-1).value,locale==='ru'?'Усталость':'Tired')
  ask('neutral_anchor');reply(field('neutral_anchor').options[0].value)
  ask('practice_permission')
  assert.equal(reply(locale==='ru'?'Да, но не хочу.':'Yes, but not now.'),null)
  assert.equal(c.canPractice(),false)
  for(const bad of (locale==='ru'?['Я не устал','Я устал, но уже спокойно','Я устал из-за личных обстоятельств']:['I am not tired','I am tired but already calm','I am tired because of private circumstances'])){
   const attempt=setup();assert.equal(attempt.reply(bad),null);assert.equal(attempt.c.checkpointCursor(),'opening_preference')
  }
 }
})

test('batch review validates all rows before one cumulative save and rejects cross-session or changed evidence',async()=>{
 const {createNativeReviewedAutosave}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'mira',compactExpress:true})
 const id='11111111-1111-4111-8111-111111111111',base=createNativeRehearsalCapture(id,spec).snapshot()
 const rows=spec.fields.slice(0,3).map(f=>({fieldId:f.id,label:f.label,status:'candidate',value:f.options[0].value}))
 const snapshot={...base,rows},writes=[]
 const saver=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'UTC',localDay:'2026-12-05',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}})
 assert.equal(saver.approveMany(snapshot,[rows[0],{...rows[1],value:'unreviewed'}]),false)
 assert.equal(saver.approveMany({...snapshot,id:'other'},rows),false)
 assert.equal(saver.approveMany(snapshot,[rows[0],rows[0]]),false)
 assert.equal(saver.status().reviewed.length,0);assert.equal(writes.length,0)
 assert.equal(saver.approveMany(snapshot,rows),true)
 assert.equal(await saver.flush(),true)
 assert.equal(writes.length,1);assert.equal(saver.status().saved.length,3)
})


test('Seven Arts independent exercise routes have 21 authored micropractices, three localized minutes per lesson, separate from live speech',async()=>{
 const {expressSessionPractice,initialExpressPractice,moveExpressPractice,createExpressPracticeTimer}=await import('../lib/coaching/express-relax-practice.mjs')
 const {expressRelaxExercisesHref}=await import('../lib/coaching/express-relax-completion.mjs')
 const {EXPRESS_INDEPENDENT_EDITION}=await import('../lib/coaching/express-relax-independent-practices.mjs')
 const {daybookExpressCourse}=await import('../lib/app/my-page-daybook.mjs')
 const {progressJournalDraft,readProgressEvent,progressEventReadable,assertProgressJournalWrite,progressEventCorrection}=await import('../lib/app/personal-progress-events.mjs')
 for(const lang of ['en','ru','es']){
  const ids=new Set(),titles=new Set(),instructions=new Set(),course=daybookExpressCourse(lang)
  for(const [i,lesson] of EXPRESS_RELAX_LESSONS.entries()){
   const practicePlan=expressSessionPractice(lang,lesson.coachId)
   assert.equal(practicePlan.edition,EXPRESS_INDEPENDENT_EDITION);assert.equal(practicePlan.id,lesson.id);assert.equal(practicePlan.number,i+1);assert.equal(practicePlan.title,lesson.title[lang]);assert.equal(practicePlan.durationSeconds,180);assert.equal(practicePlan.slides.length,3)
   assert.equal(course.sessions[i].practices[0].exerciseCount,3);assert.equal(course.sessions[i].practices[0].href,expressRelaxExercisesHref(lang,lesson.coachId))
   for(const slide of practicePlan.slides){assert.equal(slide.seconds,60);assert.ok(slide.title&&slide.instruction.length>40);assert.ok(!expressRelaxScript(lesson.coachId,lang).includes(slide.instruction));ids.add(slide.id);titles.add(slide.title);instructions.add(slide.instruction)}
   const first=initialExpressPractice();assert.equal(moveExpressPractice(first,'previous',3).index,0);assert.equal(moveExpressPractice(first,'stop',3).phase,'stopped')
   const second=moveExpressPractice(first,'next',3),third=moveExpressPractice(second,'next',3),finished=moveExpressPractice(third,'next',3)
   assert.equal(second.index,1);assert.equal(third.index,2);assert.equal(finished.phase,'finished');assert.deepEqual(moveExpressPractice(finished,'restart',3),first)
   const draft=progressJournalDraft({type:'practice',coachId:lesson.coachId,practiceEdition:practicePlan.edition,minutes:null,usefulness:7},{id:'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),locale:lang,timezone:'UTC',localDay:'2026-12-05'})
   const saved={...draft,revision:1},event=readProgressEvent(saved)
   assert.equal(event.coachId,lesson.coachId);assert.equal(event.practiceEdition,practicePlan.edition);assert.ok(progressEventReadable(saved,lang).includes(lesson.title[lang]));assert.equal(event.minutes,null)
   const corrected={...saved,text:progressEventCorrection(saved,{usefulness:8})};assert.equal(readProgressEvent(corrected).practiceEdition,practicePlan.edition);assert.doesNotThrow(()=>assertProgressJournalWrite(saved,corrected))
   const legacy={...saved,text:JSON.stringify({format:'hh-personal-progress-v1',type:'practice',coachId:lesson.coachId,minutes:null,usefulness:null})};assert.ok(readProgressEvent(legacy));assert.throws(()=>assertProgressJournalWrite(legacy,saved))
  }
  assert.equal(ids.size,21);assert.equal(titles.size,21);assert.equal(instructions.size,21)
 }
 assert.equal(expressSessionPractice('ru','caesar'),null);assert.equal(expressSessionPractice('xx','mira'),null)
 let now=0;const timer=createExpressPracticeTimer(60,{now:()=>now});assert.equal(timer.snapshot().remaining,60);timer.start();now+=1000;assert.equal(timer.sample().remaining,59);timer.pause();now+=100000;assert.equal(timer.snapshot().remaining,59);timer.start();now+=60000;assert.equal(timer.sample().remaining,59);for(let n=0;n<59;n++){now+=1000;timer.sample()}assert.deepEqual(timer.snapshot(),{running:false,remaining:0,done:true});assert.equal(timer.start().running,false)
})

test('canonical private protocol page opens exact native checkpoints, not arbitrary or changed journal notes',async()=>{
 const {nativeRehearsalProtocolSpec,nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {readNativeProtocolPageJournal}=await import('../lib/coaching/native-protocol-page.mjs')
 const {protocolPageSelection,sameProtocolPageRevision}=await import('../lib/app/my-coach-protocol-page.mjs')
 const id='12345678-1234-4234-8234-123456789abc',other='12345678-1234-4234-8234-123456789abd'
 const wrap=entry=>({kind:'journal',entry})
 const select=(entry,key=id)=>protocolPageSelection(wrap(entry),key,readNativeProtocolPageJournal)
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS)for(const compactExpress of [true,false])for(const closed of [true,false]){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId,compactExpress})
  const rows=spec.fields.slice(0,1).map(f=>({fieldId:f.id,label:f.label,status:'candidate',value:f.options[0].value}))
  const entry={...nativeRehearsalJournalDraft({id,program:spec.program,courseSessionId:spec.courseSessionId,version:spec.version,mode:spec.mode,locale,coachId:lesson.coachId,rows,resumeCursor:closed?'complete':'start_permission'},{timezone:'UTC',localDay:'2026-12-05'}),revision:1}
  const view=readNativeProtocolPageJournal(entry)
  assert.ok(view);assert.equal(view.coachId,lesson.coachId);assert.equal(view.sessionId,lesson.id);assert.equal(view.closed,compactExpress?false:closed);assert.equal(view.courseCompletionVerified,false)
  assert.equal(select(entry)?.entry,entry);assert.equal(select(entry,other),null)
  assert.equal(protocolPageSelection(wrap(entry),id),null)
  assert.equal(select({...entry,text:entry.text+'\n\nUnverified extra content'}),null)
  assert.equal(select({...entry,tags:[...entry.tags,'fictional']}),null)
  assert.equal(select({...entry,locale:'es'}),null)
  assert.equal(select({...entry,revision:0}),null)
  assert.equal(select({...entry,coachFormatProtocol:{}}),null)
  assert.equal(sameProtocolPageRevision(wrap(entry),wrap({...entry}),id,readNativeProtocolPageJournal),true)
  assert.equal(sameProtocolPageRevision(wrap(entry),wrap({...entry,revision:2}),id,readNativeProtocolPageJournal),false)
 }
 for(const locale of ['ru','en'])for(const [program,sessionId] of [['acquaintance','acquaintance_public'],...['anti_stress_ground','anti_stress_calm','anti_stress_resource'].map(x=>['anti-stress',x]),...['clarity_day_1','clarity_day_2','clarity_day_3'].map(x=>['clarity',x])])for(const closed of [true,false]){
  const spec=nativeRehearsalProtocolSpec(program,sessionId,locale,{personaId:'mira'})
  const snapshot={id,program,courseSessionId:sessionId,locale,version:spec.version,releaseId:spec.releaseId,resumeCoachId:'mira',resumeCursor:closed?'complete':'intro',rows:[]}
  const entry={...nativeRehearsalJournalDraft(snapshot,{timezone:'UTC',localDay:'2026-12-05'}),revision:1}
  const expected={variant:'generic',program,sessionId,coachId:'mira',locale,version:spec.version,closed:false,courseCompletionVerified:false}
  assert.deepEqual(readNativeProtocolPageJournal(entry),expected)
  // Reaching the last question cannot stand in for saving its answers, for
  // any native program. Every saved or explicitly skipped field is required.
  const rows=spec.fields.map((field,index)=>({fieldId:field.id,label:field.label,status:index%3===0?'skipped':'candidate',value:index%3===0?'':field.kind==='rating'?'4':'Reviewed neutral example'}))
  const filled={...nativeRehearsalJournalDraft({...snapshot,rows},{timezone:'UTC',localDay:'2026-12-05'}),revision:1}
  assert.deepEqual(readNativeProtocolPageJournal(filled),{...expected,closed})
  assert.equal(select(filled)?.entry,filled)
  assert.equal(select(entry)?.entry,entry)
  assert.equal(select({...entry,tags:[...entry.tags,'native-coach-max']}),null)
  assert.equal(select({...entry,tags:entry.tags.filter(t=>!t.startsWith('native-coach-'))}),null)
  assert.equal(select({...entry,text:entry.text.replace(spec.version,'incorrect-version')}),null)
  assert.equal(select({...entry,tags:[...entry.tags,'coach-format-protocol-v1']}),null)
 }
 assert.equal(select({id,kind:'note',locale:'ru',revision:1,tags:['note'],text:'Ordinary private note',goalId:null}),null)
})

test('Express protocol renders every executable field even with no captured answers',async()=>{
 const {readFileSync}=await import('node:fs')
 const component=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
 const compact=component.slice(component.indexOf('if(lesson)return'),component.indexOf('\n return <section',component.indexOf('if(lesson)return')))
 assert.ok(compact.length>0)
 assert.match(compact,/const fields=visibleFields\.filter\(field=>group\.fields\.includes\(field\.id\)\)/)
 assert.doesNotMatch(compact,/group\.fields\.includes\(field\.id\)\s*&&/)
 assert.match(compact,/data-native-field-status=\{persisted\?'saved':checked\?'reviewed':row\?\.status\|\|'pending'\}/)
 assert.match(compact,/row\?\.status==='candidate'&&!genericRecorded\(row,checked\)&&<p>\{row\.value\}/)
 assert.match(compact,/originalReply\(row,checked\)/)
 assert.match(component,/data-native-clean-unassigned/)
 assert.match(compact,/\{row&&!checked&&<><button type="button" disabled=\{!sessionId\|\|!accountId\} onClick=\{\(\)=>confirm\(row\)\}/)
 assert.match(compact,/onClick=\{\(\)=>exclude\(row\)\}/)
 assert.match(compact,/<dt className=\{styles\.fieldHeading\}><span>\{currentProtocolLabel\(spec,field\)\}<\/span><ProtocolFieldChecks ru=\{ru\} row=\{row\} checked=\{checked\} persisted=\{persisted\} rawRecorded=\{rawAttempts\.has\(field\.id\)\}\/>/)
 const labelSource=component.slice(component.indexOf('function currentProtocolLabel('),component.indexOf('export function NativeDraftProtocolHistory('))
 const currentLabel=Function(labelSource+'; return currentProtocolLabel')()
 for(const [locale,state,focus,permission] of [['en','Current state','Practice focus','Practice permission'],['ru','Текущее состояние','Фокус практики','Согласие на практику']]){
  const spec={compactExpress:true,protocolCourseId:'express-relax',locale}
  for(const [id,expected] of [['opening_preference',state],['neutral_anchor',focus],['practice_permission',permission]]){
   const field=Object.freeze({id,label:'Historical label'})
   assert.equal(currentLabel(spec,field),expected)
   assert.equal(field.label,'Historical label')
   assert.equal(currentLabel({...spec,compactExpress:false},field),'Historical label')
  }
  assert.equal(currentLabel(spec,{id:'current_state',label:'Authored label'}),'Authored label')
 }
 assert.match(component,/spec\.fields\.map\(field=>\[field\.id,currentProtocolLabel\(spec,field\)\]\)/)
 const groupSource=component.slice(component.indexOf('function compactProtocolGroups('),component.indexOf('export function NativeDraftProtocolHistory('))
 const groupsFor=Function(groupSource+'; return compactProtocolGroups')()
 for(const locale of ['ru','en']){
  const stages=['contact','state','need','resource','ground','integration'].map(id=>({id,label:id}))
  const legacy=['start_permission','coach_reflection','opening_preference','neutral_anchor','practice_permission','practice_feedback','practice_followup'].map((id,i)=>({id,stage:stages[Math.min(i,5)].id,label:id}))
  const attuned=['current_state','method_resonance','practice_permission','practice_focus','baseline_tension','post_rating','change_observation','final_state','feedback','finish'].map((id,i)=>({id,stage:stages[Math.min(i,5)].id,label:id}))
  for(const fields of [legacy,attuned,[...attuned,{id:'future_checkpoint',stage:'future',label:'Future'}]]){
   const spec={locale,fields,stages},groups=groupsFor(spec)
   assert.deepEqual(groups.flatMap(group=>group.fields),fields.map(field=>field.id))
   assert.equal(new Set(groups.map(group=>group.id)).size,groups.length)
   assert.ok(groups.every(group=>group.fields.length&&group.label))
  }
 }
 assert.match(compact,/compactGroups\.map\(group=>/)
 assert.match(component,/const compactGroups=compactProtocolGroups\(spec\)/)
 const checks=component.slice(component.indexOf('function ProtocolFieldChecks('),component.indexOf('export default function'))
 assert.match(checks,/const recorded=Boolean\(row\|\|rawRecorded\),verified=Boolean\(row\)&&checked/)
 assert.match(checks,/type="checkbox" checked=\{recorded\} readOnly disabled/)
 assert.match(checks,/type="checkbox" checked=\{verified\} readOnly disabled/)
 assert.match(checks,/data-native-save-check=\{persisted\?'true':'false'\}/)
 assert.doesNotMatch(compact,/row&&<ProtocolFieldChecks/)
 assert.match(compact,/\{row&&!checked&&<><button[^>]*disabled=\{!sessionId\|\|!accountId\} onClick=\{\(\)=>confirm\(row\)\}/)
 assert.match(compact,/\{row&&!checked&&<>[\s\S]*?aria-label=\{t\.remove\+': '\+row\.label\}/)
 assert.match(compact,/entrySection\|\|<p[^>]*data-native-entry-check-pending>/)
 assert.match(compact,/const checked=same\(row,approved\),persisted=checked&&same\(row,stored\)/)
 assert.match(compact,/pendingRows\.length>0&&/)
 const ids=['start_permission','coach_reflection','opening_preference','neutral_anchor','practice_permission','practice_feedback']
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId,compactExpress:true})
  assert.deepEqual(spec.fields.map(field=>field.id),ids)
  assert.ok(spec.fields.every(field=>field.label&&field.question))
  assert.equal(spec.coachId,lesson.coachId)
  assert.equal(createNativeRehearsalCapture('empty-ui-fixture',spec).snapshot().rows.length,0)
 }
})

test('standalone Caesar native Mini uses the warm v4 flow, independent protocol and no Seven Arts credit',async()=>{
 const {nativeMiniRelaxLesson,expressRelaxJournalProgress}=await import('../lib/coaching/express-relax.mjs')
 const {nativeMiniProtocolIdentity,currentNativeMiniProtocolFromNote,currentExpressProtocolFromNote,EXPRESS_PROTOCOL_FIELD_IDS}=await import('../lib/coaching/express-relax-protocol-identity.mjs')
 const {nativeRehearsalJournalDraft}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {readExpressRelaxCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const {readNativeProtocolPageJournal}=await import('../lib/coaching/native-protocol-page.mjs')
 const {antiStressGuidedVoicePlan}=await import('../lib/coaching/anti-stress-guided-voice.mjs')
 const {antiStressMiniScenario}=await import('../lib/coaching/anti-stress-course.mjs')
 assert.equal(expressRelaxLesson('caesar'),null);assert.equal(EXPRESS_RELAX_LESSONS.length,7)
 assert.equal(nativeMiniRelaxLesson('caesar').durationSeconds,180)
 for(const locale of ['ru','en']){
  const setup=antiStressNativeSetup({personaId:'caesar',locale,courseSessionId:'anti_stress_mini'},'anti-stress').systemInstruction.parts[0].text
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'caesar',compactExpress:true})
  assert.equal(spec.coachId,'caesar');assert.equal(spec.version,nativeMiniProtocolIdentity('caesar').version)
  assert.deepEqual(spec.fields.map(f=>f.id),EXPRESS_PROTOCOL_FIELD_IDS)
  assert.ok(setup.includes(spec.fields[0].question));assert.ok(setup.includes(expressAttunementText('caesar',locale,'perspective')))
  assert.match(setup,/STANDALONE ANTI-STRESS MINI/);assert.doesNotMatch(setup,/What would you most like from these minutes of rest: quiet, calm, or a sense of support|Чего вам хотелось бы от этих минут отдыха: тишины, спокойствия или ощущения опоры|first mandatory unscoped Relax Chat question/)
  const c=createNativeRehearsalCapture('00000000-0000-4000-8000-000000000008',spec);let t=1
  const field=id=>spec.fields.find(f=>f.id===id)
  const ask=id=>c.observe({outputTranscription:{text:field(id).question},turnComplete:true},t++)
  const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},t++)
  ask('start_permission');reply(field('start_permission').options[0].value)
  assert.match(c.verifiedContinuation('start_permission').realtimeInput.text,/authorial perspective/)
  ask('coach_reflection');reply(field('coach_reflection').options[0].value)
  assert.ok(c.verifiedContinuation('coach_reflection').realtimeInput.text.includes(field('opening_preference').question))
  ask('opening_preference');reply(locale==='ru'?'восстановиться':'recharge')
  assert.equal(c.checkpointCursor(),'neutral_anchor');assert.equal(c.canPractice(),false)
  assert.ok(c.verifiedContinuation('opening_preference').realtimeInput.text.includes(field('neutral_anchor').question))
  ask('neutral_anchor');reply(field('neutral_anchor').options[0].value);assert.equal(c.canPractice(),false)
  ask('practice_permission');reply(field('practice_permission').options[0].value);assert.equal(c.canPractice(),true)
  const note={...nativeRehearsalJournalDraft({...c.snapshot(),resumeCursor:'practice_feedback'},{timezone:'UTC',localDay:'2026-12-05'}),revision:1}
  assert.equal(currentNativeMiniProtocolFromNote(note)?.coachId,'caesar');assert.equal(currentExpressProtocolFromNote(note),null)
  assert.ok(readExpressRelaxCheckpoint(note,spec));assert.equal(readNativeProtocolPageJournal(note)?.coachId,'caesar')
  assert.equal(expressRelaxJournalProgress([note]).count,0);assert.ok(!note.tags.includes('express-relax'))
  assert.equal(readExpressRelaxCheckpoint(note,nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'mira',compactExpress:true})),null)
  assert.equal(antiStressGuidedVoicePlan(antiStressMiniScenario(locale),'caesar').targetPracticeSeconds,75)
  const legacy=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'caesar',compactExpress:false})
  assert.equal(legacy.coachId,undefined);assert.notEqual(legacy.version,spec.version)
 }
})

test('Historical Harry responds to confusion concretely and waits rather than advancing or replaying the greeting',()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry',compactExpress:true,scenarioReleaseId:PREVIOUS_EXPRESS_SCENARIO_RELEASE})
 const c=createNativeRehearsalCapture('harry-confusion',spec);let at=1
 const f=id=>spec.fields.find(field=>field.id===id)
 const ask=text=>c.observe({outputTranscription:{text},turnComplete:true},at++)
 const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
 ask(f('start_permission').question);reply('да')
 assert.equal(c.checkpointCursor(),'coach_reflection')
 ask(f('coach_reflection').question)
 assert.equal(c.planHumanReply('Я не понял.').holdAudio,true)
 assert.equal(reply('Я не понял.'),null)
 assert.equal(c.checkpointCursor(),'coach_reflection')
 assert.equal(c.snapshot().rows.length,1)
 const repair=c.verifiedContinuation('coach_reflection').realtimeInput.text
 assert.match(repair,/согнуть пальцы/)
 assert.ok(repair.includes(f('coach_reflection').questionVariants[0]))
 assert.ok(!repair.includes(f('opening_preference').question))
 assert.ok(!repair.includes(f('start_permission').question))
 assert.equal(c.canPractice(),false)
 ask(f('coach_reflection').questionVariants[0]);reply('да')
 assert.equal(c.checkpointCursor(),'opening_preference')
 ask(f('opening_preference').question);reply('Я очень устал.')
 assert.equal(c.snapshot().rows.at(-1).value,'Усталость')
 const suggestion=c.verifiedContinuation('opening_preference').realtimeInput.text
 const anchor=f('neutral_anchor')
 assert.ok(suggestion.includes(anchor.alternativeHypothesis.question))
 ask(anchor.alternativeHypothesis.question);reply('да')
 assert.equal(c.snapshot().rows.at(-1).value,'Покой без усилия')
 assert.equal(c.canPractice(),false)
 ask(f('practice_permission').question);reply('да')
 assert.equal(c.canPractice(),true)
 assert.match(c.verifiedContinuation('practice_permission').realtimeInput.text,/Покой без усилия/)
})

test('Harry live and independent exercises use concrete rest, not an imaginary holiday',async()=>{
 const {expressIndependentModule}=await import('../lib/coaching/express-relax-independent-practices.mjs')
 for(const locale of ['ru','en','es']){
  const texts=[expressRelaxGuidance('harry',locale,{nonpersonal:true}),...expressRelaxScript('harry',locale),...expressIndependentModule('harry',locale).exercises.flatMap(e=>[e.title,e.instruction])]
  assert.doesNotMatch(texts.join(' '),/каникул|vacaciones|holiday|vacation/i)
  assert.ok(texts.some(t=>/пальц|кист|hands|dedos|manos/i.test(t)))
 }
})

test('Harry historical choice and title remain readable but are not offered or approved as a fresh exercise',async()=>{
 const {nativeRehearsalJournalDraft,nativeRehearsalReviewedRow}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {readExpressRelaxCheckpoint}=await import('../lib/coaching/native-rehearsal-reviewed-save.mjs')
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry',compactExpress:true})
 const field=spec.fields.find(f=>f.id==='neutral_anchor')
 const row={fieldId:field.id,label:field.label,status:'candidate',value:'Каникулы'}
 assert.ok(!field.options.some(o=>o.value===row.value))
 assert.equal(nativeRehearsalReviewedRow(spec,row),null)
 const snapshot={id:'00000000-0000-4000-8000-000000000012',program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,coachId:spec.coachId,rows:[row],resumeCursor:'practice_permission'}
 const draft=nativeRehearsalJournalDraft(snapshot,{timezone:'UTC',localDay:'2026-12-04'})
 const old={...draft,revision:1,text:draft.text.replace('Искусство лёгкости','Искусство беззаботности')}
 assert.equal(readExpressRelaxCheckpoint(old,spec)?.rows[0].value,'Каникулы')
 const capture=createNativeRehearsalCapture('old-harry',spec,{resumeCursor:'practice_permission'})
 assert.equal(capture.canPractice(),false)
})

test('Compact Express exact non-consent question suffix survives missing ASR punctuation without widening consent',()=>{
 const spec={mode:'relax-preferences',compactExpress:true,fields:[
  {id:'opening_preference',question:'Как вы себя чувствуете?'},
  {id:'practice_permission',question:'Хотите попробовать практику?'},
  {id:'start_permission',question:'Готовы начать?'}
 ]}
 const match=text=>matchNativeRehearsalQuestion(spec,text)?.id
 assert.equal(match('Понимаю. Как вы себя чувствуете'),'opening_preference')
 assert.equal(match('Понимаю. Как вы себя чувствуете.'),'opening_preference')
 assert.equal(match('Понимаю. Как вы себя чувствуете?'),'opening_preference')
 assert.equal(match('Понимаю. Хотите попробовать практику'),undefined)
 assert.equal(match('Понимаю. Готовы начать'),undefined)
 assert.equal(match('Хотите попробовать практику? Как вы себя чувствуете'),undefined)
 assert.equal(match('Понимаю. «Как вы себя чувствуете»'),undefined)
 assert.equal(match('Как вы себя чувствуете и хотите ли попробовать практику'),undefined)
 assert.equal(matchNativeRehearsalQuestion({...spec,compactExpress:false},'Понимаю. Как вы себя чувствуете'),null)
})

test('trust-first Harry does not demand agreement with philosophy, waits for verified state and honors a passive rest choice',()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry',compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE})
 const c=createNativeRehearsalCapture('harry-trust-first',spec);let at=1
 const f=id=>spec.fields.find(field=>field.id===id)
 const ask=text=>c.observe({outputTranscription:{text},turnComplete:true},at++)
 const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
 ask(f('start_permission').question);reply('да')
 assert.equal(c.checkpointCursor(),'opening_preference')
 const contact=c.verifiedContinuation('start_permission').realtimeInput.text
 assert.match(contact,/standalone warm acknowledgment/)
 assert.ok(contact.includes(f('opening_preference').question))
 assert.ok(!contact.includes(f('coach_reflection').question))
 ask(f('opening_preference').question);reply('Я очень устал.')
 const reaction=c.verifiedContinuation('opening_preference').realtimeInput.text
 assert.match(reaction,/EMOTIONAL REFLECTION/)
 assert.ok(reaction.includes(f('neutral_anchor').alternativeHypothesis.question))
 ask(f('neutral_anchor').alternativeHypothesis.question);reply('да')
 assert.equal(c.canPractice(),false)
 ask(f('practice_permission').question);reply('да')
 assert.equal(c.canPractice(),true)
 assert.ok(!c.snapshot().rows.some(r=>r.fieldId==='coach_reflection'))
})


test('fresh Express starts with method invitation, never accepts state before readiness, then reflects the state',()=>{
 for(const locale of ['ru','en'])for(const lesson of EXPRESS_RELAX_LESSONS){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:lesson.coachId,compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE})
  const f=id=>spec.fields.find(field=>field.id===id)
  const opening=f('start_permission'),state=f('opening_preference')
  const guide=expressRelaxGuidance(lesson.coachId,locale,{nonpersonal:true})
  assert.ok(guide.indexOf(opening.question)<guide.indexOf(state.question))
  assert.match(guide,/Do not ask about mood, feelings, personal circumstances or preferences before an explicit affirmative reply/)
  const c=createNativeRehearsalCapture('method-first-fixture',spec);let at=1
  const ask=text=>c.observe({outputTranscription:{text},turnComplete:true},at++)
  const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
  ask(state.question);reply(state.options[0].value)
  assert.equal(c.snapshot().rows.length,0)
  assert.equal(c.canPractice(),false)
  ask(opening.question);reply(opening.options[0].value)
  assert.equal(c.checkpointCursor(),'opening_preference')
  const continuation=c.verifiedContinuation('start_permission').realtimeInput.text
  assert.ok(continuation.includes(state.question))
  assert.match(continuation,/standalone warm acknowledgment/)
  ask(state.question);reply(state.options[0].value)
  assert.match(c.verifiedContinuation('opening_preference').realtimeInput.text,/EMOTIONAL REFLECTION/)
  assert.equal(c.canPractice(),false)
  const declined=createNativeRehearsalCapture('method-first-decline',spec)
  declined.observe({outputTranscription:{text:opening.question},turnComplete:true},1)
  declined.observe({inputTranscription:{text:opening.options[1].value},turnComplete:true},2)
  assert.equal(declined.canPractice(),false)
  assert.equal(declined.checkpointCursor(),'complete')
 }
})

test('five-minute Relax verified continuation requires a standalone empathic statement before the next question',()=>{
 for(const locale of ['ru','en'])for(const coachId of ['alex','mira','max','sofia','merlin','harry','genie']){
  const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId,compactExpress:true})
  const c=createNativeRehearsalCapture('empathy-order-fixture',spec);let at=1
  const field=id=>spec.fields.find(f=>f.id===id)
  const answer=id=>{
   const f=field(id)
   c.observe({outputTranscription:{text:f.question},turnComplete:true},at++)
   assert.ok(c.observe({inputTranscription:{text:f.options[0].value},turnComplete:true},at++),coachId+' '+locale+' '+id)
   return c.verifiedContinuation(id)?.realtimeInput.text
  }
  const opening=answer('start_permission')
  assert.match(opening,/REQUIRED EMPATHIC STEP/)
  const cue=answer('opening_preference')
  assert.match(cue,/REQUIRED EMPATHIC STEP/)
  assert.match(cue,/audible natural pause/)
  assert.ok(cue.indexOf('REQUIRED EMPATHIC STEP')<cue.indexOf('EMOTIONAL REFLECTION'))
  assert.ok(!c.canPractice())
  assert.match(answer('neutral_anchor'),/REQUIRED EMPATHIC STEP/)
  assert.ok(!c.canPractice())
 }
})


test('Compact Express protocol rail cannot pass uncaptured checkpoints or another release',()=>{
 for(const locale of ['ru','en'])for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const c=createNativeRehearsalCapture('protocol-rail-fixture',spec);let at=1
  const field=id=>spec.fields.find(f=>f.id===id)
  const ask=f=>c.observe({outputTranscription:{text:f.question},turnComplete:true},at++)
  const reply=t=>c.observe({inputTranscription:{text:t},turnComplete:true},at++)
  const empty=nativeRehearsalStageRail(spec,c.snapshot(),'state',93)
  assert.equal(empty.position,1);assert.equal(empty.recorded,0);assert.equal(empty.blockedByProtocol,true);assert.equal(empty.observedPosition,2)
  ask(field('start_permission'));reply(field('start_permission').options[0].value)
  // Caesar is a separate three-minute Mini protocol. Unlike Seven Arts,
  // it still requires the response to his perspective in the contact stage.
  if(personaId==='caesar'){
   const contactGap=nativeRehearsalStageRail(spec,c.snapshot(),'state',93)
   assert.equal(contactGap.position,1);assert.equal(contactGap.recorded,1);assert.equal(contactGap.blockedByProtocol,true)
   ask(field('coach_reflection'));reply(field('coach_reflection').options[0].value)
  }
  const ready=nativeRehearsalStageRail(spec,c.snapshot(),'state',93)
  assert.equal(ready.position,2,personaId+' '+locale);assert.equal(ready.recorded,personaId==='caesar'?2:1);assert.ok(!ready.blockedByProtocol)
  const drift=nativeRehearsalStageRail(spec,c.snapshot(),'integration',93)
  assert.equal(drift.position,2);assert.equal(drift.blockedByProtocol,true)
  const wrong=nativeRehearsalStageRail(spec,{...c.snapshot(),releaseId:'different-release'},'state',93)
  assert.equal(wrong.position,1);assert.equal(wrong.recorded,0)
 }
})
test('Harry owner-device wording binds feedback only; short duration is not consent or a comfort classification',()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry',compactExpress:true,scenarioReleaseId:DEEP_REST_RELEASE})
 const c=createNativeRehearsalCapture('harry-duration-feedback',spec);let at=1
 const field=id=>spec.fields.find(f=>f.id===id)
 const ask=text=>c.observe({outputTranscription:{text},turnComplete:true},at++)
 const reply=text=>c.observe({inputTranscription:{text},turnComplete:true},at++)
 for(const id of ['start_permission','opening_preference','neutral_anchor','practice_permission']){const f=field(id);ask(f.question);reply(f.options[0].value)}
 assert.equal(c.canPractice(),true)
 const feedback='Как вам была эта короткая практика?'
 assert.equal(matchNativeRehearsalQuestion(spec,feedback)?.id,'practice_feedback')
 assert.equal(matchNativeRehearsalQuestion(spec,'Удобно. '+feedback)?.id,'practice_feedback')
 ask(feedback);reply('короткая')
 assert.ok(!c.snapshot().rows.some(r=>r.fieldId==='practice_feedback'))
 assert.equal(c.checkpointCursor(),'practice_feedback')
 ask(feedback);reply(field('practice_feedback').options[0].value)
 assert.equal(c.snapshot().rows.find(r=>r.fieldId==='practice_feedback')?.value,field('practice_feedback').options[0].value)
})
