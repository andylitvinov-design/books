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
 assert.ok(runner.includes('autoAdvance&&questionId===question?.id ? index+1 : index'))
 assert.ok(runner.includes('await save({ [questionId]: value }, progress)'))
 assert.ok(runner.includes('setRun(next)'))
 assert.ok(runner.includes("run.safetySignal && !safetyAcknowledged"))
 assert.ok(runner.includes("mode === 'guided' && manualGuidedNext"))
 assert.ok(runner.includes("onClick={()=>finish('report')}"))
 assert.ok(runner.includes("completion.current ? finish(completion.current.destination) : save()"))
})
