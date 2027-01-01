import test from 'node:test'
import assert from 'node:assert/strict'
import {TEMPLE_GUIDANCE_IDS,templeGuidance,TEMPLE_GUIDANCE_EDITION,TEMPLE_VOICE_STYLE,templeSpeechDirection} from '../lib/coaching/egyptian-temple-guidance.mjs'
import {egyptianPractice,egyptianPractices} from '../lib/coaching/egyptian-practices.mjs'
test('six temples have distinct localized, immutable spoken cues and sources',()=>{
 for(const locale of ['ru','en','es']){
  const distinct=new Set()
  assert.deepEqual(egyptianPractices(locale,'cleopatra').map(x=>x.id),TEMPLE_GUIDANCE_IDS)
  for(const id of TEMPLE_GUIDANCE_IDS){
   const g=templeGuidance(id,locale),p=egyptianPractice(locale,'cleopatra',id)
   assert.equal(g.edition,TEMPLE_GUIDANCE_EDITION);assert.equal(g.attunement.length,5)
   assert.ok(Object.isFrozen(g)&&Object.isFrozen(g.attunement))
   assert.match(g.source.url,/^https:\/\//)
   assert.equal(p.temple.guidanceEdition,g.edition);assert.equal(p.temple.edition,'egyptian-practices-v1')
   assert.ok(p.temple.prelude.includes(g.attunement[1])&&p.temple.closing.includes(g.closing[1]))
   assert.equal(p.segments.length,3)
   for(const s of p.segments){const n=s.trim().split(/\s+/u).length;assert.ok(n>=30&&n<=60)}
   const estimate=[g.greeting,g.attunement,g.consent,g.quiet,g.closing].reduce((n,c)=>n+Math.ceil(c.join(' ').split(/\s+/u).length*60/80+Math.max(0,c.length-1)*4),185)
   assert.ok(estimate>=300&&estimate<=420)
   distinct.add(g.attunement.join(' '))
  }
  assert.equal(distinct.size,6)
 }
})
test('invalid scopes fail closed and legacy non-Cleopatra behavior stays unchanged',()=>{
 for(const locale of ['fr','__proto__','constructor'])assert.equal(templeGuidance('temple-ra',locale),null)
 assert.equal(templeGuidance('unknown','ru'),null)
 assert.equal(egyptianPractice('ru','mira','temple-ra'),null)
 assert.equal(egyptianPractice('en','cleopatra','unknown'),null)
 assert.deepEqual(TEMPLE_VOICE_STYLE.wpm,[65,85]);assert.deepEqual(TEMPLE_VOICE_STYLE.phrasePauseSeconds,[3,5])
 assert.ok(Object.isFrozen(TEMPLE_VOICE_STYLE.wpm))
 assert.match(templeSpeechDirection(),/application owns its playback/)
})
