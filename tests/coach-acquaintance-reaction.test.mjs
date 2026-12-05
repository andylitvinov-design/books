import test from 'node:test'
import assert from 'node:assert/strict'
import {planAcquaintanceReaction,ACQUAINTANCE_REACTION_LENSES} from '../lib/coaching/coach-acquaintance-reaction.mjs'
import {ACQUAINTANCE_FIELDS} from '../lib/coaching/coach-acquaintance.mjs'
const base={personaId:'mira',locale:'ru',turn:{role:'user',finalized:true,content:'Я много работаю, но хочу больше времени для семьи.'},anchor:'хочу больше времени для семьи',act:'value',field:'priorities',startedAt:1000,now:61000,safety:'clear',sessionAccepted:true,providerApproved:true,questionAllowed:true,nextQuestion:{id:'Q14',field:'support_preferences'}}
test('all 20 fields map to a topic lens, all registered public characters use canonical personality',()=>{
 assert.deepEqual(Object.keys(ACQUAINTANCE_REACTION_LENSES).sort(),[...ACQUAINTANCE_FIELDS].sort())
 const reactions=['mira','max','sofia','alex','merlin','harry','genie','caesar'].map(personaId=>planAcquaintanceReaction({...base,personaId}))
 assert.equal(new Set(reactions.map(r=>r.guidance)).size,8)
 for(const r of reactions){assert.equal(r.requiresSpecificReaction,true);assert.equal(r.mayAsk,true);assert.equal(r.stanceAllowed,true);assert.equal(r.nextQuestionId,'Q14')}
})
test('no reaction from unverified, nonclient, missing anchor or unapproved provider',()=>{
 assert.equal(planAcquaintanceReaction({...base,providerApproved:false}).mode,'blocked')
 assert.equal(planAcquaintanceReaction({...base,turn:{...base.turn,finalized:false}}).mode,'await_verified_turn')
 assert.equal(planAcquaintanceReaction({...base,turn:{...base.turn,role:'assistant'}}).mode,'await_verified_turn')
 assert.equal(planAcquaintanceReaction({...base,anchor:'invented'}).mode,'clarify')
 assert.equal(planAcquaintanceReaction({...base,act:'administrative'}).mode,'administrative')
})
test('safety, correction, boundary, distress and direct questions override question bank',()=>{
 for(const [overrides,mode] of [[{safety:'urgent'},'safety'],[{act:'stop'},'stop'],[{act:'skip'},'respect_boundary'],[{act:'boundary'},'respect_boundary'],[{act:'correction'},'repair'],[{act:'emotion',distress:true},'support'],[{act:'opinion'},'answer'],[{act:'direct_question'},'answer']]){
  const r=planAcquaintanceReaction({...base,...overrides});assert.equal(r.mode,mode);assert.equal(r.mayAsk,false)
 }
 assert.equal(planAcquaintanceReaction({...base,act:'emotion',distress:true}).stanceAllowed,false)
 assert.equal(planAcquaintanceReaction({...base,act:'opinion'}).stanceAllowed,true)
 assert.equal(planAcquaintanceReaction({...base,nextQuestion:{id:'Q01',field:'support_preferences'}}).mayAsk,false)
 assert.equal(planAcquaintanceReaction({...base,questionAllowed:false}).mayAsk,false)
})
test('closing at 145 seconds and no normal reaction at 180 seconds',()=>{
 assert.equal(planAcquaintanceReaction({...base,now:146000}).mode,'review')
 assert.equal(planAcquaintanceReaction({...base,now:181000}).mode,'ended')
})
