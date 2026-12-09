import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_LIVE_PROMPT_SECTIONS,COACH_OPENING_CONFIRMATION_RULE,COACH_SCENARIO_NATURAL_DIALOGUE_RULE,compileCoachLivePrompt,inspectCoachLivePrompt,appendCoachLivePromptSection} from '../lib/coaching/coach-live-prompt.mjs'

test('all compiled Live prompts keep the scenario and native speech ownership together',()=>{
 const sections=Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(({key})=>[key,[]]))
 for(const locale of ['ru','en','es']){
  const scenario={ru:'Этап 1: цель. Что хотите изменить?',en:'Stage 1: goal. What do you want to change?',es:'Etapa 1: objetivo. ¿Qué quieres cambiar?'}[locale]
  const input={...sections,scenario:[scenario],dialogue:['Legacy delivery-only constraint: use exactly two sentences.'],protocol:['Required exact checkpoint wording; no inferred consent.'],guardrails:['Explicit safety gate.']}
  const before=JSON.stringify(input)
  const prompt=compileCoachLivePrompt(input)
  assert.equal(JSON.stringify(input),before)
  assert.equal(prompt.split(COACH_SCENARIO_NATURAL_DIALOGUE_RULE).length,2)
  assert.ok(prompt.includes(scenario))
  assert.ok(prompt.includes(input.protocol[0]))
  assert.ok(prompt.includes(input.guardrails[0]))
  assert.ok(prompt.includes(COACH_OPENING_CONFIRMATION_RULE))
  assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/stage order, required question meanings and relevant clarifications/)
  assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/not a second generated turn/)
  assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/rather than enforcing a fixed sentence or word count/)
  assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/do not wait for it, interrupt for it/)
  assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/return to it at a natural transition/)
  assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/exact registered question or clarification/)
  assert.equal(inspectCoachLivePrompt(prompt).sectionCount,9)
  const updated=appendCoachLivePromptSection(prompt,'tools','Existing recovery control.')
  assert.ok(updated.includes(COACH_SCENARIO_NATURAL_DIALOGUE_RULE))
  assert.ok(updated.includes(scenario))
 }
})
test('shared speech rule is idempotent and does not weaken required opening gates',()=>{
 const sections=Object.fromEntries(COACH_LIVE_PROMPT_SECTIONS.map(({key})=>[key,[]]))
 sections.dialogue=[COACH_SCENARIO_NATURAL_DIALOGUE_RULE]
 sections.startFinish=[COACH_OPENING_CONFIRMATION_RULE]
 const prompt=compileCoachLivePrompt(sections)
 assert.equal(prompt.split(COACH_SCENARIO_NATURAL_DIALOGUE_RULE).length,2)
 assert.equal(prompt.split(COACH_OPENING_CONFIRMATION_RULE).length,2)
 assert.match(COACH_SCENARIO_NATURAL_DIALOGUE_RULE,/not authored scenario content, explicit consent, validated tests, safety, refusal, time limits or server-owned progression/)
})
