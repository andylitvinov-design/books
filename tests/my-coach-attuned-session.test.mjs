import test from 'node:test'
import assert from 'node:assert/strict'
import {ATTUNED_COACHING_EDITION,ATTUNED_COACHING_IDS,ATTUNED_COACHING_PHASES,attunedCoachingScenario,attunedCoachingInstruction} from '../lib/coaching/coach-attuned-session-20261205.mjs'
test('eight character-specific immutable scenarios in all three locales and both modes',()=>{
 assert.equal(ATTUNED_COACHING_EDITION,'hh-coaching-attuned-20261205-v1')
 assert.equal(ATTUNED_COACHING_IDS.length,8)
 for(const locale of ['en','ru','es']){
  const distinct=new Set()
  for(const id of ATTUNED_COACHING_IDS){
   const s=attunedCoachingScenario(id,locale,'authorized-personal')
   assert.ok(Object.isFrozen(s));distinct.add(s.perspective)
   for(const field of ['welcome','perspective','permission','topic','broadTopicBridge','closing']){
    assert.equal(typeof s[field],'string')
    assert.equal((s[field].match(/\?/g)||[]).length,1)
    assert.doesNotMatch(s[field],/участник|вымышленн|participant|fictional|participante|fictici/iu)
   }
   const publicScenario=attunedCoachingScenario(id,locale,'nonpersonal')
   assert.notEqual(publicScenario.permission,s.permission)
   assert.notEqual(publicScenario.topic,s.topic)
   assert.notEqual(publicScenario.broadTopicBridge,s.broadTopicBridge)
  }
  assert.equal(distinct.size,8)
 }
})
test('prompt separates actual response, perspective, work permission and topic',()=>{
 for(const id of ATTUNED_COACHING_IDS)for(const locale of ['ru','en','es'])for(const mode of ['authorized-personal','nonpersonal']){
  const s=attunedCoachingScenario(id,locale,mode),p=attunedCoachingInstruction(id,locale,mode)
  const indices=['welcome','perspective','permission','topic','broadTopicBridge','closing'].map(field=>p.indexOf(s[field]))
  assert.ok(indices.every((x,i)=>x>=0&&(!i||x>indices[i-1])))
  assert.match(p,/Wait for an actual affirmative answer/)
  assert.match(p,/Do not jump to feelings, obstacles, goals or solutions/)
  assert.match(p,/a conversational bridge does not itself capture a field/)
  assert.match(p,/Reconnect is not a new session/)
  if(mode==='nonpersonal')assert.match(p,/no real personal circumstances, identity, finances, feelings/)
 }
})
test('advisory phases contiguous; invalid ids, locales, modes fail closed',()=>{
 assert.equal(ATTUNED_COACHING_PHASES[0].to,150)
 assert.equal(ATTUNED_COACHING_PHASES.at(-1).to,1200)
 for(let i=1;i<ATTUNED_COACHING_PHASES.length;i++)assert.equal(ATTUNED_COACHING_PHASES[i].from,ATTUNED_COACHING_PHASES[i-1].to)
 assert.equal(attunedCoachingScenario('unknown','ru','nonpersonal'),null)
 assert.equal(attunedCoachingScenario('mira','fr','nonpersonal'),null)
 assert.equal(attunedCoachingScenario('mira','ru'),null)
})
