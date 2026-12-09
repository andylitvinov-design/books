import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachSessionProgress,coachSessionVisibleStageIds,COACH_SESSION_PROGRESS_VERSION} from '../lib/coaching/coach-session-progress.mjs'

const directive=(methodId,stepId,supportedStages=[],ready=false,missing=['not-confirmed'])=>({
 methodId,methodStepId:methodId+':'+stepId,supportedStages,
 readiness:{ready,missing}
})

test('Director evidence starts at one, advances in order, never on phrasing or elapsed time',()=>{
 const initial=coachSessionProgress(directive('grow','goal'))
 assert.equal(initial.schema,COACH_SESSION_PROGRESS_VERSION)
 assert.equal(initial.step,1)
 assert.equal(initial.total,6)
 assert.equal(initial.source,'director-client-evidence')
 assert.equal(coachSessionProgress({...directive('grow','goal'),elapsedSeconds:1800,
   modelMessage:'You have achieved everything.'}).index,0)
 assert.deepEqual([0,1,2,3,4].map(n=>coachSessionProgress(
   directive('grow',['goal','reality','options','way_forward','review'][n],
     ['goal','reality','options','way_forward'].slice(0,n))
 ).step),[1,2,3,4,5])
})

test('Sixth milestone requires confirmed client review, not just assistant summary',()=>{
 const review=directive('grow','review',['goal','reality','options','way_forward'])
 assert.equal(coachSessionProgress(review).step,5)
 assert.equal(coachSessionProgress({...review,readiness:{ready:true,missing:[]}}).step,5)
 const completed=coachSessionProgress(directive('grow','review',
   ['goal','reality','options','way_forward','review'],true,[]))
 assert.equal(completed.step,6)
 assert.equal(completed.stepId,'complete')
 assert.equal(completed.completed,true)
})

test('TGROW can use six genuine steps; corrections may reset previously supported progress',()=>{
 const pending=coachSessionProgress(directive('tgrow','review',
   ['topic','goal','reality','options','way_forward']))
 assert.equal(pending.step,6)
 assert.equal(pending.completed,false)
 assert.equal(pending.stepId,'review')
 const reset=coachSessionProgress(directive('tgrow','topic',[]))
 assert.equal(reset.step,1)
})

test('Invalid or forged progress is not promoted to a verified stage',()=>{
 assert.equal(coachSessionProgress({methodId:'unknown'}),null)
 assert.equal(coachSessionProgress(directive('grow','not-real',[])),null)
 assert.equal(coachSessionProgress(directive('grow','goal',['goal','goal'])),null)
 assert.equal(coachSessionProgress(directive('grow','goal',Array(7).fill('goal'))),null)
})

test('Six-step opening progress is visible before the existing methodology checklist on mobile',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')
 const server=readFileSync(new URL('../lib/app/coaching-brain.js',import.meta.url),'utf8')
 assert.match(ui,/data-coach-stage-index=\{acquaintanceProgress\?acquaintanceStageIndex:visibleProgressStep\}/)
 assert.match(ui,/data-coach-stage-source=\{acquaintanceProgress\?'acquaintance-protocol':selectedCourseProtocol\?\(courseGate\?'saved-course-gate':'course-review-provisional'\):progressMode==='opening'\?/)
 assert.match(ui,/position=\{acquaintanceProgress\?acquaintanceStageIndex:visibleProgressStep\}/)
 const renderer=readFileSync(new URL('../components/session-progress-rail.jsx',import.meta.url),'utf8')
 assert.match(renderer,/aria-valuenow=\{position\}/)
 assert.match(ui,/sessionProgress:result\.sessionProgress/)
 assert.ok(ui.indexOf('data-coach-stage-index')>ui.indexOf('data-coach-inline-voice'))
 assert.ok(ui.indexOf('data-coach-stage-index')<ui.indexOf('className={styles.voicePrivacyDetails}'))
 assert.ok(css.includes('.root[data-session-visual-v4] .voiceWorkspace>.sessionProgress[data-coach-progress-accordion]'))
 assert.ok(ui.includes('<details className={styles.sessionProgress} data-coach-progress-accordion'))
 assert.ok(ui.includes('<summary className={styles.sessionProgressSummary}>'))
 const workspace=ui.slice(ui.indexOf('data-coach-inline-voice'))
 assert.ok(workspace.indexOf('<MyCoachSessionStateCard')>workspace.indexOf('<summary className={styles.sessionProgressSummary}>'))
 assert.ok(workspace.indexOf('<MyCoachSessionStateCard')<workspace.indexOf('className={styles.voicePrivacyDetails}'))
 assert.equal(workspace.match(/<MyCoachSessionStateCard/g)?.length,1)
 const training=ui.split("freshRecovery.status==='training'&&freshRecovery.native")[1]?.split("freshRecovery.status==='ready'&&freshRecovery.native")[0]
 assert.ok(training,'isolated training branch must exist')
 assert.equal(training.match(/<MyCoachSessionStateCard/g)?.length,1)
 assert.match(training,/turns=\{trainingView.turns\|\|\[\]\}/)
 assert.match(training,/showLocalDraftNote=\{true\}/)
 assert.doesNotMatch(training,/getUserMedia|setTurns|setAcquaintanceSnapshot/)
 assert.equal(ui.match(/<MyCoachSessionStateCard/g)?.length,2)
 assert.match(server,/const sessionProgress=directive\?coachSessionProgress\(directive\):null/)
 assert.match(server,/\.\.\.directedCoachOfflineReply\(input,directive,reason\),sessionProgress/)
})

test('Five semantic meaning stages follow only client evidence, not model words or timers',()=>{
 const contact=coachSessionProgress(directive('grow','goal'))
 assert.deepEqual([contact.journey.step,contact.journey.stageId,contact.journey.total],[1,'contact',5])
 const goal=coachSessionProgress({...directive('grow','goal'),evidence:{topicNamed:true}})
 assert.deepEqual([goal.journey.step,goal.journey.stageId],[2,'goal'])
 for(const [id,supported,stage] of [
   ['reality',['goal'],'reality'],['options',['goal','reality'],'options'],
   ['way_forward',['goal','reality','options'],'integration'],
   ['review',['goal','reality','options','way_forward'],'integration']
 ]){
   const result=coachSessionProgress({...directive('grow',id,supported),
     elapsedSeconds:1800,modelMessage:'All stages completed'})
   assert.equal(result.journey.stageId,stage)
 }
 const reset=coachSessionProgress({...directive('grow','goal'),evidence:{goalRestated:false}})
 assert.equal(reset.journey.index,0)
})
test('Alternative methods keep their authentic steps; non-prefix method evidence is rejected',()=>{
 const woop=coachSessionProgress(directive('woop','internal_obstacle',['wish','outcome']))
 assert.equal(woop.journey.stageId,'internal_obstacle')
 assert.equal(woop.journey.step,3)
 assert.equal(coachSessionProgress(directive('tgrow','topic')).journey.stageId,'contact')
 assert.equal(coachSessionProgress(directive('grow','options',['goal'])),null)
 assert.equal(coachSessionProgress(directive('woop','review',['goal','reality'])),null)
})
test('Mobile progress shares one active stage projection and is still server-evidence-driven',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const director=readFileSync(new URL('../lib/coaching/coach-session-director.mjs',import.meta.url),'utf8')
 assert.match(ui,/meaningProgress.total===5/)
 const rail=readFileSync(new URL('../components/session-progress-rail.jsx',import.meta.url),'utf8')
 assert.match(rail,/aria-valuemax=\{position==null\?undefined:stages\.length\}/)
 assert.match(ui,/const visibleProgressTotal=stagePosition\.total/)
 assert.match(ui,/const visibleProgressStep=stagePosition\.step/)
 const stageExpression=ui.match(/^\s*const stagePosition=(.+)$/m)?.[1]
 assert.ok(stageExpression,'the host must derive one stage position')
 const selectStage=new Function('acquaintanceProgress','approvedClarity','groupedSessionPosition',
  'openingPosition','detailPosition','coreMode','selectedCourseId','conversationLang',
  'sessionContract','openingActive','openingProgress','return '+stageExpression)
 const acquaintance={step:2,total:6,rows:[{id:'S02',active:true}]}
 const clarity={step:3,total:6,rows:[{id:'clarity',active:true}]}
 const generic={step:1,total:5,rows:[{id:'contact',active:true}]}
 const opening={rows:[]},details={rows:[{id:'pending',status:'pending'}]}
 const stages=[{id:'S01',title:'Authored contact',fields:['topic']}]
 const args=[opening,details,'course','clarity-1','ru',{stages},true,{declined:false}]
 const forbidGeneric=()=>assert.fail('authored Acquaintance or Clarity must not evaluate the generic stage adapter')
 assert.equal(selectStage({position:acquaintance},{position:clarity},forbidGeneric,...args),acquaintance)
 assert.equal(selectStage({position:acquaintance},null,forbidGeneric,...args),acquaintance)
 assert.equal(selectStage(null,{position:clarity},forbidGeneric,...args),clarity)
 let genericCalls=0
 const fallback=(actualOpening,actualDetails,options)=>{
  genericCalls++
  assert.equal(actualOpening,opening)
  assert.equal(actualDetails,details)
  assert.deepEqual(options,{mode:'course',courseId:'clarity-1',locale:'ru',courseStages:stages,openingActive:true})
  return generic
 }
 assert.equal(selectStage(null,null,fallback,...args),generic)
 assert.equal(selectStage({},null,fallback,...args),generic)
 assert.equal(genericCalls,2)
 assert.match(ui,/const profileActive=Boolean\(profileSelected&&profileProgress&&!profileV3&&!restoredProfileProof\.current\)/)
 assert.match(ui,/const profileV3Active=Boolean\(profileV3&&!profileV3\.step\.closed\)/)
 const projection=readFileSync(new URL('../lib/coaching/coach-session-stage-view.mjs',import.meta.url),'utf8')
 assert.match(projection,/rating\?\.kind==='rated'\?'done':rating\?\.kind==='skipped'\?'skipped'/)
 assert.match(ui,/stages=\{acquaintanceProgress\?\.position\.rows\?\?stagePosition\.rows\}/)
 assert.match(ui,/stagePosition:detailPosition,\s*progressMode,stageGroups:stagePosition\.rows/)
 assert.match(ui,/\['invitation','identity','focus','confirmation'\]/)
 const checklist=readFileSync(new URL('../components/my-coach-session-state-card.jsx',import.meta.url),'utf8')
 assert.ok(checklist.includes('data-coach-opening-checklist'))
 assert.ok(checklist.includes('data-coach-profile-wheel'))
 assert.ok(checklist.includes("const openingLampKey={invitation:'invitation',name:'identity',focus:'focus',confirmation:'confirmation'}"))
 assert.match(ui,/Решение и интеграция/)
 assert.match(director,/NOT five required questions/)
 assert.match(director,/Use ONLY the selected alternative method sequence/)
})

test('provisional step header matches the actual method checklist (not GROW for every persona)',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const titles=coachSessionVisibleStageIds('appreciative_inquiry')
 const harry=coachSessionVisibleStageIds('oskar')
 assert.equal(titles[0],'discover')
 assert.equal(harry[0],'outcome')
 assert.ok(ui.indexOf('const stageChecklistTitles=')<ui.indexOf('const stageDescription='))
 assert.match(ui,/const methodPosition=methodStagePosition\(stageIds,stageChecklistTitles,/)
 assert.match(ui,/const stageDescription=methodPosition\.rows\[methodPosition\.index\]\?\.label/)
 assert.ok(!ui.includes("['contact','goal','reality','options','integration'][visibleStageIndex]"))
})

test('one expanded checklist uses method-authentic stages and no false checkmarks',()=>{
 assert.deepEqual(coachSessionVisibleStageIds('grow'),['contact','goal','reality','options','integration'])
 assert.deepEqual(coachSessionVisibleStageIds('tgrow'),['contact','goal','reality','options','integration'])
 assert.deepEqual(coachSessionVisibleStageIds('woop'),['wish','outcome','internal_obstacle','if_then','review'])
 assert.deepEqual(coachSessionVisibleStageIds('oskar'),['outcome','scaling','know_how','affirm_action','review'])
 assert.deepEqual(coachSessionVisibleStageIds('solution_focused'),['preferred_future','exceptions','strengths','experiment','review'])
 assert.deepEqual(coachSessionVisibleStageIds('appreciative_inquiry'),['discover','dream','design','deliver','review'])
 assert.equal(coachSessionVisibleStageIds('tgrow',{legacy:true}).length,6)
 assert.equal(coachSessionVisibleStageIds('grow',{legacy:true})[5],'complete')
 assert.ok(Object.isFrozen(coachSessionVisibleStageIds('grow')))
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const card=readFileSync(new URL('../components/my-coach-session-state-card.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')
 const rail=readFileSync(new URL('../components/session-progress-rail.jsx',import.meta.url),'utf8')
 assert.match(ui,/<SessionProgressRail/)
 assert.ok(rail.includes("data-complete={row.tone==='green'?"))
 assert.match(rail,/data-stage-tone=\{tone\}/)
 assert.match(css,/data-stage-tone=yellow\]\{background:#dcb877\}/)
 assert.match(css,/data-stage-tone=green\]\{background:#32846b\}/)
 assert.match(rail,/data-current=\{row\.active\?/)
 assert.match(card,/data-coach-stage-checklist/)
 assert.match(card,/stagePosition\.rows\.map\(\(\{id,label,status,active,recorded,value\},index\)/)
 assert.match(card,/const done=status==='done'/)
 const projection=readFileSync(new URL('../lib/coaching/coach-session-stage-view.mjs',import.meta.url),'utf8')
 assert.match(projection,/status:verified&&\(i<index\|\|completed===true&&i===index\)\?'done':'pending'/)
 assert.ok(card.includes("data-client-evidence={mentioned?'mentioned':'missing'}"))
 assert.ok(card.includes('ReadOnlyCheckbox checked={done}'))
 assert.ok(css.includes('.root[data-session-visual-v4]:has([data-coach-progress-accordion][open])'))
 assert.ok(!card.includes('return <details'))
})

test('compact 20-minute ruler follows the existing active clock, not the stage index',async()=>{
 const {coachMinuteRuler,coachTimeboxState}=await import('../lib/coaching/session-timebox.mjs')
 const {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_TIME}=await import('../lib/coaching/new-year-dream-session.mjs')
 for(const [seconds,completed] of [[null,0],[0,0],[59,0],[60,1],[239,3],[240,4],[1199,19],[1200,20],[7200,20]]){
  assert.deepEqual(coachMinuteRuler(seconds),{total:20,completed})
 }
 assert.deepEqual(coachMinuteRuler(420,600),{total:10,completed:7})
 assert.deepEqual(coachMinuteRuler(720,600),{total:10,completed:10})
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')
 const rulerCall=ui.match(/const minuteRuler=(coachMinuteRuler\(sessionTimebox\.elapsedSeconds,selectedCourseId===NEW_YEAR_DREAM_ID\?NEW_YEAR_DREAM_TIME\.target:logicalTime\?\.budgetSeconds\))/)
 assert.ok(rulerCall,'active clock and course-specific authored budget must drive the same ruler')
 const renderRuler=new Function('coachMinuteRuler','sessionTimebox','selectedCourseId','NEW_YEAR_DREAM_ID','NEW_YEAR_DREAM_TIME','logicalTime','return '+rulerCall[1])
 for(const elapsed of [null,0,59,60,420,719,720,900]){
  const expected={total:12,completed:Math.min(12,Math.floor((elapsed??0)/60))}
  assert.deepEqual(renderRuler(coachMinuteRuler,coachTimeboxState(elapsed,NEW_YEAR_DREAM_ID),NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_TIME,{budgetSeconds:1200}),expected)
  assert.deepEqual(renderRuler(coachMinuteRuler,coachTimeboxState(elapsed),'goal_result',NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_TIME,undefined),coachMinuteRuler(elapsed))
  assert.deepEqual(renderRuler(coachMinuteRuler,coachTimeboxState(elapsed),'goal_result',NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_TIME,{budgetSeconds:600}),coachMinuteRuler(elapsed,600))
 }
 assert.match(ui,/sessionClockStarted&&openingProgress\.completed&&!openingProgress\.declined&&!resumePending&&document\.visibilityState/)
 assert.ok(ui.indexOf('data-coach-progress-ruler')<ui.indexOf('data-coach-minute-ruler'))
 assert.ok(ui.indexOf('data-coach-minute-ruler')<ui.indexOf('<ChevronDown className={styles.sessionProgressChevron}'))
 assert.doesNotMatch(ui,/data-coach-panel=/)
 assert.match(css,/\.sessionProgressRuler \.sessionProgressSegments\{\s*display:flex;flex:none;width:100%/)
 assert.match(css,/\.sessionMinuteDots\{\s*display:flex;justify-content:space-between;align-items:center;\s*width:100%/)
})

test('course rail follows arbitrary published stage IDs and their authored order',async()=>{
 const {groupedSessionPosition}=await import('../lib/coaching/coach-session-stage-view.mjs')
 const stages=[{id:'synthesis',label:'Synthesis',fields:['witness']},{id:'observe',label:'Observe',fields:['observation']}]
 const core={rows:[{id:'observation',status:'pending'},{id:'witness',status:'pending'}]}
 const result=groupedSessionPosition({rows:[]},core,{mode:'course',courseId:'goal_result',courseStages:stages})
 assert.deepEqual(result.rows.map(g=>[g.id,g.label,g.children.map(f=>f.id)]),[
  ['synthesis','Synthesis',['witness']],['observe','Observe',['observation']]
 ])
})
