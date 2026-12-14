import test from 'node:test'
import assert from 'node:assert/strict'
import {getScenarioModule,scenarioModuleCards,scenarioModuleIds,scenarioModuleTopics} from '../lib/coaching/scenario-module-catalog.mjs'
import {createScenarioModuleRegistry} from '../lib/coaching/scenario-module-contract.mjs'
import {createScenarioModuleProjection} from '../lib/coaching/scenario-module-catalog.mjs'
import {defineInteractiveGuidedScenario} from '../lib/coaching/interactive-guided-scenario.mjs'
import {dreamYes,dreamNo,dreamFinishQuestion,dreamFinishText,dreamLocalNextIndex} from '../lib/coaching/new-year-dream-local.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {syncStandardScenarioModules} from '../scripts/sync-standard-scenario-modules.mjs'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {coachTimeboxState,coachTimeboxPrompt} from '../lib/coaching/session-timebox.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE} from '../lib/coaching/new-year-dream-session.mjs'
import {normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {goalTopicById} from '../lib/coaching/coach-program-topics.mjs'
import {coachCourseSessionBrief,coachCourseProgramSettings} from '../lib/coaching/coach-course-journey.mjs'
import {sessionBlueprint,thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
test('editorial module registers localized entry, selected coach, release and schema without admission',()=>{
 const scenario=getScenarioModule(NEW_YEAR_DREAM_ID)
 assert.equal(scenario.personalLiveAdmission,'not-granted')
 assert.equal(scenario.execution,'local-authored-guidance')
 assert.ok(Object.isFrozen(scenario))
 assert.ok(scenarioModuleIds.includes(NEW_YEAR_DREAM_ID))
 assert.equal(new Set(scenarioModuleIds).size,scenarioModuleIds.length)
 assert.deepEqual(scenarioModuleTopics,scenarioModuleIds.map(id=>getScenarioModule(id).topic))
 assert.equal(coachCourseProgramSettings(NEW_YEAR_DREAM_ID).type,scenario.programType)
 const labels={ru:'Новогодняя медитация',en:'New Year Meditation',es:'Meditación de Año Nuevo'}
 for(const locale of Object.keys(labels)){
  for(const coach of PUBLIC_COACH_PERSONA_IDS){
   const card=scenarioModuleCards(locale,coach).find(row=>row.id===NEW_YEAR_DREAM_ID)
   assert.equal(card.cta,labels[locale])
   assert.equal(card.credits,0)
   assert.equal(card.price,({ru:'Бесплатно',en:'Free',es:'Gratis'})[locale])
   assert.equal(card.href,'/'+locale+'/my-coach/programs/'+NEW_YEAR_DREAM_ID+'?coach='+coach)
  }
  assert.equal(goalTopicById(NEW_YEAR_DREAM_ID),scenario.topic)
  const blueprint=sessionBlueprint(NEW_YEAR_DREAM_ID,locale)
  assert.equal(blueprint.version,NEW_YEAR_DREAM_RELEASE)
  assert.equal(blueprint.stages.length,8)
  assert.equal(blueprint.checkpoints.length,17)
  const brief=coachCourseSessionBrief(NEW_YEAR_DREAM_ID,locale)
  assert.equal(brief.programId,scenario.topic.programId)
  assert.equal(brief.scenarioVersion,scenario.release)
  assert.equal(brief.plannedSeconds,scenario.time.target)
 }
 assert.equal(thematicScenarioVersion(NEW_YEAR_DREAM_ID),NEW_YEAR_DREAM_RELEASE)
 assert.throws(()=>normalizeGeminiFreeLiveStart({courseSessionId:NEW_YEAR_DREAM_ID}),/GEMINI_LIVE_REQUEST_INVALID/)
})
test('unknown module ids and malformed coach ids cannot generate registered entry',()=>{
 for(const id of ['unknown','__proto__','constructor',null,{}])assert.equal(getScenarioModule(id),null)
 assert.deepEqual(scenarioModuleCards('ru','../../secret'),[])
 assert.deepEqual(scenarioModuleCards('ru',null),[])
})

test('module contract rejects duplicate releases, missing language, invalid schema and provider elevation',()=>{
 const m=getScenarioModule(NEW_YEAR_DREAM_ID)
 assert.throws(()=>createScenarioModuleRegistry([m,m]),/SCENARIO_MODULE_INVALID/)
 assert.throws(()=>createScenarioModuleRegistry([{...m,personalLiveAdmission:'approved'}]),/SCENARIO_MODULE_INVALID/)
 assert.throws(()=>createScenarioModuleRegistry([{...m,card:locale=>locale==='es'?{}:m.card(locale)}]),/SCENARIO_MODULE_INVALID/)
 assert.throws(()=>createScenarioModuleRegistry([{...m,blueprint:locale=>({...m.blueprint(locale),checkpoints:[]})}]),/SCENARIO_MODULE_INVALID/)
 const time=coachTimeboxState(m.clock.closing,m.id)
 assert.equal(time.phase,'closing');assert.equal(time.offerWrapUp,true)
 assert.equal(coachTimeboxPrompt(time),m.clock.prompt)
 assert.notEqual(coachTimeboxPrompt({...time,scenarioId:null}),m.clock.prompt)
})

function additionalFixture(published=true){
 const id='fixture-guided-v1',release='fixture-guided-20261213-v1',time={minimum:300,target:360,closureBy:390,maximum:420}
 const labels={ru:'Тихая опора',en:'Quiet support',es:'Apoyo tranquilo'}
 const cue={ru:'Почувствуйте опору под ногами. Дышите естественно.',en:'Notice support beneath your feet. Let breathing remain natural.',es:'Note el apoyo bajo sus pies. Respire naturalmente.'}
 const permission={ru:'Хотите начать практику?',en:'Would you like to begin?',es:'¿Desea comenzar?'}
 const question={ru:'Что вы заметили?',en:'What did you notice?',es:'¿Qué ha notado?'}
 const stages=[{id:'prepare',start:0,end:90},{id:'ground',start:90,end:270},{id:'close',start:270,end:360}]
 const scenario=locale=>({id,release,stages:stages.map(s=>({...s,title:labels[locale]}))})
 const blueprint=locale=>({id,version:release,mode:'coaching',durationSeconds:time.target,
  stages:stages.map(s=>({id:s.id,label:labels[locale],fields:s.id==='prepare'?['practice_consent']:s.id==='close'?['reflection']:[]})),
  checkpoints:[{id:'practice_consent',label:labels[locale],question:permission[locale],progressStage:'prepare',kind:'consent'},
   {id:'reflection',label:labels[locale],question:question[locale],progressStage:'close',kind:'text'}]})
 return defineInteractiveGuidedScenario({id,release,time,published,topic:{id,programId:id,title:labels,description:cue},
  scenario,blueprint,guideText:(l,s)=>s==='ground'?cue[l]:null,guideStages:['ground'],
  clock:{exploration:60,integration:270,closing:300,wrapUp:300,prompt:'Return safely and obtain explicit closing.'},
  card:l=>({cta:labels[l],title:labels[l],description:cue[l],duration:l==='ru'?'6 мин':'6 min',price:{ru:'Бесплатно',en:'Free',es:'Gratis'}[l],credits:0}),
  timeGuidance:()=> 'Advisory only.',instruction:()=> 'Respect separate consent and safety.',voiceVersion:'fixture-voice-v1'})
}
test('a second guided scenario is automatically projected and uses the same audio and reviewed protocol contract',()=>{
 const fixture=additionalFixture(),original=getScenarioModule(NEW_YEAR_DREAM_ID)
 const registry=createScenarioModuleRegistry([original,fixture]),p=createScenarioModuleProjection(registry,PUBLIC_COACH_PERSONA_IDS)
 assert.equal(registry.get(fixture.id).renderer,original.renderer)
 for(const l of ['ru','en','es'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
  const row=p.scenarioModuleMenuEntry(fixture.id,l,coach)
  assert.equal(row.href,'/'+l+'/my-coach/programs/'+fixture.id+'?coach='+coach)
  assert.equal(row.access,'free');assert.equal(row.count,1)
  assert.equal(p.scenarioModuleMenuEntry(fixture.id,l,coach,{id:fixture.id,href:'https://wrong.invalid'}),null)
  const steps=fixture.flow.steps(l),consent=steps.findIndex(s=>s.field?.kind==='consent')
  assert.equal(steps[dreamLocalNextIndex(steps,consent,false)].kind,'return')
  assert.equal(steps[dreamLocalNextIndex(steps,consent,true)].kind,'guide')
  const track=fixture.audio.track(l,coach,'ground')
  if(l==='es'||!approvedGeminiVoice(coach,l))assert.equal(track,null)
  else{
   const bound=p.resolveScenarioModuleNarration(l,coach,track.slide,fixture.release)
   assert.equal(bound.scenarioId,fixture.id);assert.equal(bound.text,steps.find(s=>s.kind==='guide').text)
   assert.equal(bound.voiceName,approvedGeminiVoice(coach,l));assert.equal(bound.cachePrefix,'guided-practice-v1-')
   assert.equal(p.resolveScenarioModuleNarration(l,coach,track.slide,original.release),null)
   const input={provider:'gemini_tts_free',locale:l,personaId:coach,voiceName:track.voiceName,text:track.text}
   assert.ok(p.scenarioModuleNarrationStyle(input))
   assert.equal(p.scenarioModuleNarrationStyle({...input,text:track.text+' private data'}),null)
  }
  const question=fixture.blueprint(l).checkpoints[0].question
  const a=content=>({role:'assistant',mode:'offline',content}),u=content=>({role:'user',content})
  const turns=[a(question),u(dreamNo(l)),a(dreamFinishQuestion(l)),u(dreamYes(l)),a(dreamFinishText(l))]
  const protocol=fixture.flow.protocol({id:'fixture-attempt',personaId:coach,locale:l,turns})
  assert.equal(protocol.courseSessionId,fixture.id);assert.equal(protocol.courseScenarioVersion,fixture.release)
  assert.equal(fixture.flow.normalize(protocol.courseFieldReview,turns,l).events[0].fieldId,'practice_consent')
  assert.throws(()=>fixture.flow.protocol({id:'fixture-attempt',personaId:coach,locale:l,turns:turns.slice(0,-1)}))
 }
 assert.equal(p.scenarioModuleCards('en','unknown-coach').length,0)
 assert.equal(createScenarioModuleRegistry([additionalFixture(false)]).get(fixture.id),null)
 assert.throws(()=>createScenarioModuleRegistry([{...fixture,personalLiveAdmission:'approved'}]),/SCENARIO_MODULE_INVALID/)
})
test('existing generator discovers another interactive descriptor without editing a picker or route',()=>{
 const dir=mkdtempSync(join(tmpdir(),'hh-interactive-guided-'))
 try{
  for(const [file,name] of [['public-index.mjs','STANDARD_SCENARIO_PUBLIC_ROWS'],['runtime-index.mjs','STANDARD_SCENARIO_RUNTIME_ROWS']])writeFileSync(join(dir,file),'// Generated by scripts/sync-standard-scenario-modules.mjs. Do not hand-edit.\nexport const '+name+'=[]\n')
  const file='interactive-fixture-v1.mjs'
  const descriptor=(id,published=true)=>'// HH_INTERACTIVE_NAVIGATION_V1: '+JSON.stringify({id,published})+'\nexport const scenarioModule={}\n'
  writeFileSync(join(dir,file),descriptor('fixture-guided-v1'))
  assert.ok(syncStandardScenarioModules({directory:dir}).includes('interactive-guided-index.mjs'))
  const source=readFileSync(join(dir,'interactive-guided-index.mjs'),'utf8')
  const publicIndex=()=>readFileSync(join(dir,'interactive-navigation-index.mjs'),'utf8')
  assert.ok(source.includes(file));assert.match(publicIndex(),/"fixture-guided-v1"/)
  syncStandardScenarioModules({directory:dir,check:true})
  writeFileSync(join(dir,'interactive-other-v1.mjs'),'export const scenarioModule={}')
  assert.throws(()=>syncStandardScenarioModules({directory:dir}),/INTERACTIVE_SCENARIO_NAVIGATION_METADATA/)
  writeFileSync(join(dir,'interactive-other-v1.mjs'),descriptor('other-guided-v1',false))
  assert.throws(()=>syncStandardScenarioModules({directory:dir,check:true}),/INDEX_STALE/)
  syncStandardScenarioModules({directory:dir})
  assert.doesNotMatch(publicIndex(),/other-guided-v1/)
  writeFileSync(join(dir,'interactive-other-v1.mjs'),descriptor('fixture-guided-v1'))
  assert.throws(()=>syncStandardScenarioModules({directory:dir}),/INTERACTIVE_SCENARIO_NAVIGATION_METADATA/)
  writeFileSync(join(dir,'interactive-other-v1.mjs'),descriptor('other-guided-v1'))
  syncStandardScenarioModules({directory:dir})
  assert.match(publicIndex(),/"other-guided-v1"/)
  unlinkSync(join(dir,file))
  assert.throws(()=>syncStandardScenarioModules({directory:dir}),/INTERACTIVE_SCENARIO_REMOVED/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
