import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wellbeingAnswerTransition, safety} from '../lib/app/wellbeing-golden.mjs'
const steps=[{kind:'intro'},...Array.from({length:9},(_,i)=>({kind:'question',stage:0,i})),{kind:'impact'},{kind:'intro'},...Array.from({length:7},(_,i)=>({kind:'question',stage:1,i})),{kind:'who'}]
const fresh=()=>[Array(9).fill(null),Array(7).fill(null)]
test('one answer advances PHQ and GAD, records the exact value and does not mutate prior answers',()=>{
 for(const [cursor,stage,i] of [...Array.from({length:8},(_,i)=>[i+1,0,i]),...Array.from({length:7},(_,i)=>[i+12,1,i])]){
  for(const value of [0,1,2,3,null]){
   const a=fresh(),r=wellbeingAnswerTransition(steps,cursor,a,value)
   assert.equal(r.cursor,cursor+1);assert.equal(r.answers[stage][i],value);assert.equal(a[stage][i],null)
   assert.deepEqual(r.answers[1-stage],a[1-stage])
  }
 }
})
test('last PHQ item never auto-skips safety; no stale positive answer controls impact',()=>{
 for(const earlier of [null,0,1,2,3])for(const value of [null,0,1,2,3]){
  const a=fresh();a[0][0]=earlier
  const r=wellbeingAnswerTransition(steps,9,a,value)
  assert.equal(r.cursor,value>0?9:earlier>0?10:11)
  assert.equal(safety(r.answers[0]),value>0)
 }
 const a=fresh();a[0][8]=2
 assert.equal(wellbeingAnswerTransition(steps,9,a,null),null)
 assert.equal(wellbeingAnswerTransition(steps,9,a,0).cursor,11)
 for(const v of [-1,4,1.5,'1',undefined])assert.equal(wellbeingAnswerTransition(steps,1,a,v),null)
 assert.equal(wellbeingAnswerTransition(steps,10,a,1),null)
})
test('native questions hide redundant Next, preserve crisis acknowledgement and use common skip logic',()=>{
 const ui=readFileSync(new URL('../components/app/wellbeing-golden.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('setAnswers(transition.answers)'))
 assert.ok(ui.includes('go(transition.cursor)'))
 assert.ok(ui.includes('showManualNext=locked||!question'))
 assert.ok(ui.includes('step.i===8&&risk&&!safetyAck'))
 assert.ok(ui.includes('showManualNext?<button'))
 assert.ok(ui.includes('()=>chooseImpact(i)'))
 assert.ok(ui.includes('if(question){pick(null)}'))
})
test('canonical guided Discovery saves answer and next cursor atomically, retains explicit submission, retry and safety',()=>{
 const ui=readFileSync(new URL('../components/app/app-workspace.jsx',import.meta.url),'utf8')
 const runner=ui.slice(ui.indexOf('function Runner({'),ui.indexOf('function profileNumber('))
 assert.ok(runner.includes("discoveryAutoAdvance&&mode==='guided'&&!hasTraumaAdministration(def)"))
 const compact=runner.match(/const compactV13=([^\n]+)/)
 assert.ok(compact,'compact course selector must exist')
 // Both immutable V16 placement context and the existing V13 lesson use
 // the shared compact runner. Unrelated assessments must stay outside it.
 const compactCourse=new Function('v16Context','discoveryExercise','v13LessonForDefinition','def','return '+compact[1])
 for(const v16Context of [null,{revision:1}])for(const lesson of [null,1])for(const match of [false,true]){
  const exercise=lesson===null?null:{lesson}
  assert.equal(compactCourse(v16Context,exercise,()=>match,{}),Boolean(v16Context)||Boolean(lesson&&match))
 }
 assert.ok(runner.includes('autoAdvance&&questionId===question?.id ? index+1 : index'))
 assert.ok(runner.includes('await save({ [questionId]: value }, progress)'))
 assert.ok(runner.includes('setRun(next)'))
 assert.ok(runner.includes("run.safetySignal && !safetyAcknowledged"))
 assert.ok(runner.includes("mode === 'guided' && manualGuidedNext"))
 assert.ok(runner.includes("onClick={()=>finish('report')}"))
 assert.ok(runner.includes("completion.current ? finish(completion.current.destination) : save()"))
})

test('V13 professional lesson inventory preserves all 31 canonical slots and never treats missing tests as measured',()=>{
 const player=readFileSync(new URL('../components/app/personality-v13-lesson-player.jsx',import.meta.url),'utf8')
 const curriculum=readFileSync(new URL('../lib/app/personality-assessment-v13.mjs',import.meta.url),'utf8')
 const modules=JSON.parse(curriculum.slice(curriculum.indexOf('['),curriculum.lastIndexOf('\n]')+2))
 const lessons=modules.flatMap(m=>m.lessons)
 assert.equal(modules.length,4);assert.equal(lessons.length,16)
 assert.equal(lessons.flatMap(l=>l.tests).length,31)
 assert.deepEqual(lessons[0].tests.map(t=>t.name),['PHQ-9','GAD-7','WHO-5'])
 assert.ok(player.includes('const plan=lesson.tests.map'))
 assert.ok(player.includes('v13LibraryHref(slot,p,locale'))
 assert.ok(player.includes('results.length?planCopy.measured:pins.length?planCopy.ready'))
 assert.match(player,/const cardRows=plan\.map\(item=>\(\{\.\.\.item,result:lessonCardResult\(item\.results,owner,locale\)\}\)\)/)
 assert.match(player,/data-v13-lesson-plan>\{cardRows\.map/)
 assert.match(player,/data-v13-result-state=\{result\?'measured':isExternal\?'external':'missing'\}/)
 assert.ok(player.includes("slot.definitionKey==='who-5'"))
 assert.ok(player.includes('External scores are not verified course results.'))
})


test('compact Discovery uses one-tap numeric answers including an unchanged revisited value; legacy selectors remain',()=>{
 const ui=readFileSync(new URL('../components/app/app-workspace.jsx',import.meta.url),'utf8')
 const choices=ui.slice(ui.indexOf('function RunnerAnswerChoices('),ui.indexOf('export function V13InlineRunner('))
 const runner=ui.slice(ui.indexOf('function Runner({'),ui.indexOf('function profileNumber('))
 assert.ok(choices.includes("numericOneTap = oneTap && ['scale-select','day-count'].includes(question.inputType)"))
 for(const kind of ['scale-select','day-count'])assert.ok(choices.includes("!numericOneTap && question.inputType === '"+kind+"'"))
 assert.ok(choices.includes("numericOneTap && question.inputType === 'day-count' ? null"))
 assert.ok(choices.includes('Array.from({ length: max - min + 1 }, (_, i) => min + i)'))
 assert.ok(choices.includes('aria-pressed={selected === value}'))
 assert.ok(choices.includes('onClick={() => void onChoose(value)}'))
 assert.ok(runner.includes('oneTap={compactV13&&autoAdvance}'))
 const match=runner.match(/const manualGuidedNext=([^\n]+)/)
 assert.ok(match)
 // Execute the exact small navigation predicate for first and revisited answers.
 const needsNext=new Function('autoAdvance','compactV13','question','run','return '+match[1])
 for(const inputType of ['scale-select','day-count','likert'])for(const saved of [false,true]){
  const question={id:'q',inputType},run={answers:saved?{q:0}:{}}
  assert.equal(needsNext(true,true,question,run),false)
  assert.equal(needsNext(false,true,question,run),true)
  assert.equal(needsNext(true,false,question,run),saved&&inputType!=='likert')
 }
})


test('shared completion counts only configured and credited lesson tests',async()=>{
 const {remainingLessonTests}=await import('../lib/app/test-completion-celebration.mjs')
 for(const [input,expected] of [[{done:2,total:4},2],[{done:4,total:4},0],[{done:1,total:4},3],[{done:1,total:1},0],[{done:5,total:4},null],[{done:-1,total:4},null],[{done:'2',total:4},null],[{done:1.2,total:4},null],[{done:0,total:0},null],[null,null]])assert.equal(remainingLessonTests(input),expected)
})

test('approved completion is shared by cabinet and guest, without bypassing submission or optional context',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const ui=read('components/app/app-workspace.jsx')
 const runner=ui.slice(ui.indexOf('function Runner({'),ui.indexOf('function profileNumber('))
 const component=read('components/app/test-completion-celebration.jsx')
 const guest=read('components/app/cabinet-landing.jsx')
 const expression=runner.match(/const completionReady=([^\n]+)/)?.[1]
 assert.ok(expression)
 const ready=new Function('def','allAnswered','isContext','mode','autoAdvance','index','return '+expression)
 const simple={questions:[{},{}],optionalContext:[]},context={...simple,optionalContext:['note']}
 assert.equal(ready(simple,true,true,'guided',true,2),true)
 assert.equal(ready(simple,false,true,'guided',true,2),false)
 assert.equal(ready(simple,true,false,'quick',false,0),true)
 assert.equal(ready(simple,true,false,'guided',false,1),true)
 assert.equal(ready(context,true,false,'guided',false,1),false)
 assert.equal(ready(context,true,true,'guided',false,2),true)
 assert.match(runner,/completionReady\?<TestCompletionCelebration/)
 assert.match(runner,/saved=\{false\} inline/)
 assert.match(runner,/if \(!completionReady\) \{/)
 assert.ok(runner.indexOf('await appFetch(\x60runs/\x24{id}/submit')<runner.indexOf('else await onComplete(result, pending.destination)'))
 assert.match(runner,/run\.safetySignal && !safetyAcknowledged/)
 assert.match(guest,/definition\.questions\.every\(item=>Object\.prototype\.hasOwnProperty\.call\(run\.answers/)
 assert.match(guest,/persistedAnswersComplete.*<TestCompletionCelebration/)
 assert.match(guest,/saveContextAndFinish\('report'\)/)
 for(const text of ['Поздравляем!','Congratulations!','¡Felicidades!','data-test-completion-state','remainingLessonTests','100%'])assert.ok(component.includes(text),text)
})


test('mobile celebration compacts spacing and keeps safe save, exit and source disclosures',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const ui=read('components/app/app-workspace.jsx')
 const card=read('components/app/test-completion-celebration.jsx')
 const css=read('components/app/test-completion-celebration.module.css')
 const frame=read('components/app/discovery-golden-frame.module.css')
 assert.match(ui,/const compactCompletion=compactV13&&completionOnly/)
 assert.ok(ui.indexOf('!compactCompletion&&compactFinishAction')<ui.indexOf('compactCompletion&&compactFinishAction',ui.indexOf('onClick={exit}',ui.indexOf('const runnerActions='))))
 assert.ok(ui.includes('completionOnly&&!compactCompletion&&translated&&<AssessmentTranslationNote'))
 assert.ok(ui.includes('compactCompletion&&translated&&<p className="hh-fine"'))
 assert.ok(ui.includes('data-completion-safety'))
 assert.ok(ui.includes("run.safetySignal && !safetyAcknowledged"))
 assert.ok(card.includes('Результаты — в конце занятия.'))
 assert.ok(card.includes('Results at the end of the lesson.'))
 assert.ok(card.includes('Resultados al final de la lección.'))
 const compact=css.slice(css.indexOf('/* Compact mobile completion:'))
 assert.doesNotMatch(compact,/font-size|\bfont\s*:/)
 assert.match(compact,/position:relative;top:auto;left:auto;transform:none/)
 assert.match(frame,/data-completion-actions=true[^{}]*\.primary\{grid-column:1\/-1;grid-row:2\}/)
 assert.match(frame,/data-course-test-completion=true[^{}]*\.runnerBody\{[^}]*overflow-y:auto/)
})
