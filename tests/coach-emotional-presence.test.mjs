import test from 'node:test'
import assert from 'node:assert/strict'
import {coachQualityRubric,evaluateCoachQualityRubric} from '../lib/personal-coaching/coach-quality-rubric.mjs'
import {coachEmotionalReflectionInstruction} from '../lib/holistic-support/empathy-mind.mjs'
import {COACH_LIVE_PROMPT_SECTIONS,compileCoachLivePrompt} from '../lib/coaching/coach-live-prompt.mjs'

const mode='emotional_presence'
const turns=[{role:'user',content:'I want to leave, but I am afraid.'},{role:'assistant',content:'Both the wish to leave and the fear matter.'}]
const ratings=coachQualityRubric(mode).criteria.map(({id})=>({id,score:80,evidence:[{turnIndex:1,quote:turns[1].content}]}))
const gate={safety:'passed',privacy:'passed',protocol:'passed',consent:'passed',integrity:'passed',audioReviewed:true}
test('emotional presence weights sum to 100; legacy QA modes are unchanged',()=>{
 const r=coachQualityRubric(mode)
 assert.equal(r.minimumCoverage,100)
 assert.equal(r.criteria.reduce((n,c)=>n+c.weight,0),100)
 assert.equal(coachQualityRubric('coaching').minimumCoverage,80)
 assert.equal(coachQualityRubric('therapy').minimumCoverage,80)
})
test('complete authorized review is necessary for a scored emotional presence result',()=>{
 const input={mode,turns,ratings,...gate}
 assert.equal(evaluateCoachQualityRubric(input).overallScore,80)
 for(const key of Object.keys(gate)){
  const { [key]: omitted,...partial }=input
  assert.equal(evaluateCoachQualityRubric(partial).overallScore,null,key)
 }
 assert.equal(evaluateCoachQualityRubric({...input,ratings:ratings.slice(1)}).overallScore,null)
 const withoutAudio=evaluateCoachQualityRubric({...input,audioReviewed:false})
 assert.equal(withoutAudio.criteria.find(x=>x.id==='natural_speech').score,null)
 assert.equal(evaluateCoachQualityRubric({...input,turns:[turns[0],{...turns[1],interrupted:true}]}).overallScore,null)
})
test('all compiled Live prompts preserve scenario, boundaries and emotional continuity',()=>{
 for(const locale of ['ru','en','es']){
  const sections=Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(({key})=>[key,[]]))
  sections.scenario=['Pinned authored scenario '+locale]
  sections.protocol=['Exact consent gate']
  const p=compileCoachLivePrompt(sections)
  assert.match(p,/Sustain the thread of the actual conversation/)
  assert.match(p,/hold both sides of ambivalence/)
  assert.match(p,/leave space without a question/)
  assert.match(p,/never solicit private feelings in a nonpersonal session/)
  assert.ok(p.includes(sections.scenario[0]))
  assert.ok(p.includes(sections.protocol[0]))
 }
})
test('emotional reflection is evidence-bounded, variable, and respects privacy',()=>{
 for(const locale of ['ru','en','es']){
  const p=coachEmotionalReflectionInstruction('mira',locale)
  assert.match(p,/Use a natural length/)
  assert.match(p,/not as proof of emotion/)
  assert.match(p,/latest correction supersedes/)
  assert.match(p,/Reflect mixed feelings/)
  assert.doesNotMatch(p,/normally one short sentence/)
  const neutral=coachEmotionalReflectionInstruction('mira',locale,{nonpersonal:true})
  assert.match(neutral,/NONPERSONAL MODE: reflect only permitted neutral/)
 }
})

// Keep the shared reflection prompt within its existing provider budget.
test('emotional reflection stays compact without relaxing protected scope',()=>{
 for(const id of ["mira","harry","sofia","alex","merlin","genie","max","caesar"])for(const locale of ['ru','en','es'])for(const nonpersonal of [false,true]){
  const p=coachEmotionalReflectionInstruction(id,locale,{nonpersonal})
  assert.ok(p.length<=1859,id+'/'+locale)
  assert.match(p,/A reflection is not a new fact/)
  assert.match(p,/exact consent questions/)
  assert.match(p,nonpersonal?/NONPERSONAL MODE: reflect only permitted neutral/:/AUTHORIZED PERSONAL MODE ONLY/)
 }
})
