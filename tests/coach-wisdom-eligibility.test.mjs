import test from 'node:test'
import assert from 'node:assert/strict'
import {selectWisdomRow} from '../lib/coaching/wisdom-retrieval.mjs'
import {rankCoachLifeWisdom,selectCoachLifeBundle} from '../lib/coaching/coach-life-registry.mjs'
const row={entry_id:'mira.wisdom.0001',topic:'work',content_type:'aphorism',origin:'holistic_editorial',tags:['character_wisdom','persona:mira','friend','therapy','coaching'],coach_enabled:true,review_status:'curated',text_en:'Synthetic editorial thought for the practice exercise.',coach_question_en:'Which pace suits you?',attribution:'modern_editorial',avoid_when:['acute_distress'],registry_links:[{registry_id:115,weight:1,review_status:'curated'}]}
const shared={...row,entry_id:'synthetic-shared',tags:['friend','therapy','coaching']}
const other={...row,entry_id:'mira.wisdom.0002',text_en:'Another synthetic reviewed editorial example.'}
const hints=[{id:115,confidence:1}],opts={topic:'work',locale:'en',personaKey:'mira',preferredType:'aphorism',safeToOffer:true,mode:'all'}
const pick=(rows,opts2={})=>selectWisdomRow(rows,{...opts,...opts2})
const rank=(rows,opts2={})=>rankCoachLifeWisdom(rows,hints,{...opts,...opts2})
const bundle=(rows,reactions=[],opts2={})=>selectCoachLifeBundle({entries:rows,reactions},hints,{...opts,personaId:'mira',allowWisdom:true,...opts2})
test('malformed contraindications fail closed instead of throwing or admitting',()=>{
 for(const avoid_when of ['always',{always:true},[7],['acute_distress',null]]){
  const bad={...row,avoid_when}
  assert.equal(pick([bad]),null)
  assert.deepEqual(rank([bad]),[])
  assert.equal(bundle([bad]),null)
 }
})
test('malformed tags cannot recast a catalog row as shared or crash selection',()=>{
 for(const tags of [{persona:'max'},'persona:max',[42],['friend',null]]){
  assert.equal(pick([{...shared,tags}]),null)
  assert.deepEqual(rank([{...shared,tags}]),[])
 }
})
test('recent recorded assistant IDs suppress a repeated quote even if paraphrased',()=>{
 const turns=[{role:'assistant',content:'A different phrasing',wisdomEntryId:row.entry_id}]
 assert.equal(pick([row,other],{turns}),other)
 assert.deepEqual(rank([row],{turns}),[])
 assert.equal(bundle([row],[],{turns}),null)
})
test('recent explicit IDs and assistant text retain existing suppression; user text cannot become assistant ID metadata',()=>{
 assert.equal(pick([row],{recentIds:[row.entry_id]}),null)
 assert.deepEqual(rank([row],{recentIds:[row.entry_id]}),[])
 assert.equal(pick([row],{turns:[{role:'user',content:'Fixture',wisdomEntryId:row.entry_id}]}),row)
 assert.equal(pick([row],{turns:[{role:'assistant',content:row.text_en}]}),null)
})
test('invalid reaction contraindication field never interrupts normal dialogue',()=>{
 const reaction={id:1001,persona_id:'mira',kind:'emotional',text_en:'A synthetic supporting reflection.',modes:['friend','therapy','coaching'],review_status:'curated',registry_links:[{registry_id:115,weight:2}]}
 for(const contraindications of ['always',{},[5]])assert.equal(bundle([],[{...reaction,contraindications}]),null)
 assert.equal(bundle([],[{...reaction,contraindications:['always']}]),null)
 assert.equal(bundle([],[{...reaction,contraindications:[]}]).reactionIds[0],1001)
})
test('valid approved persona and shared rows remain available, deliberate block and missing text reject',()=>{
 assert.equal(pick([row]),row);assert.equal(pick([shared]),shared);assert.equal(rank([row])[0],row)
 assert.equal(pick([{...row,avoid_when:['always']}]),null);assert.deepEqual(rank([row],{blockedTags:['acute_distress']}),[])
 assert.equal(pick([{...row,text_en:''}]),null)
})
