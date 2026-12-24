import test from 'node:test'
import assert from 'node:assert/strict'
import {EXPRESS_RELAX_LIVE_COACH_IDS,expressTimingForCoach,expressPracticeBudget,expressQuietPauseMs,expressDialogueTimingInstruction,EXPRESS_TURN_REACTION_RULE} from '../lib/coaching/express-dialogue-timing.mjs'
import {geminiOwnerPracticeWindow} from '../lib/coaching/gemini-live-transport.mjs'

test('all seven Express coaches have the same real five-minute limit; Caesar and acquaintance remain unchanged',()=>{
 for(const id of EXPRESS_RELAX_LIVE_COACH_IDS){
  const p=expressTimingForCoach(id)
  assert.equal(p.durationSeconds,300)
  assert.equal(p.stageBounds.at(-1),300)
  assert.equal(geminiOwnerPracticeWindow('anti-stress','anti_stress_mini',id),300)
  assert.equal(expressPracticeBudget(110,190,id),155)
  assert.equal(expressPracticeBudget(206,94,id),null)
  assert.equal(expressPracticeBudget(110,50,id),null)
  assert.ok(expressQuietPauseMs(id)>=32000)
  assert.match(expressDialogueTimingInstruction({coachId:id}),/300 seconds total/)
 }
 assert.equal(geminiOwnerPracticeWindow('anti-stress','anti_stress_mini','caesar'),180)
 assert.equal(geminiOwnerPracticeWindow('acquaintance','acquaintance_public','genie'),180)
})
test('the shared reaction is grounded, character-specific and precedes a new question',()=>{
 assert.match(EXPRESS_TURN_REACTION_RULE,/AFTER EVERY SUBSTANTIVE HUMAN REPLY/)
 assert.match(EXPRESS_TURN_REACTION_RULE,/before any new question/)
 assert.match(EXPRESS_TURN_REACTION_RULE,/first-person observation/)
 assert.match(EXPRESS_TURN_REACTION_RULE,/Never invent human biography/)
 assert.match(EXPRESS_TURN_REACTION_RULE,/Safety, stop, refusal, explicit consent/)
})
