import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SEX_COACHING_CURRICULUM_VERSION,SEX_COACHING_TRACKS,SEX_COACHING_PHASES,SEX_COACHING_AXES,SEX_COACHING_RESOURCE_OUTLINES,sexCoachingScenario,sexCoachingPairedRatings} from '../lib/coaching/sex-coaching-curriculum.mjs'
test('authored adult curriculum contains 35 unique localized scenarios and eight resource outlines',()=>{
 assert.match(SEX_COACHING_CURRICULUM_VERSION,/^hh-sex-coaching-curriculum-v1-/)
 assert.deepEqual(SEX_COACHING_TRACKS.map(t=>t.sessions.length),[1,14,8,4,8])
 assert.deepEqual(SEX_COACHING_TRACKS.map(t=>t.minutes),[20,10,35,35,25])
 const scenarios=SEX_COACHING_TRACKS.flatMap(t=>t.sessions)
 assert.equal(new Set(scenarios.map(s=>s.id)).size,35)
 const questions=scenarios.flatMap(s=>s.questions)
 assert.equal(new Set(questions.map(q=>q.id)).size,questions.length)
 for(const s of scenarios){
  assert.ok(Object.isFrozen(s)&&Object.isFrozen(s.questions))
  assert.equal(sexCoachingScenario(s.id).scenario,s)
  assert.ok(s.questions.length>=3&&s.questions.every(q=>q.optional))
  for(const locale of ['en','ru','es'])assert.ok([s.title,s.focus,s.practice,s.outcome,...s.questions.map(q=>q.text)].every(v=>typeof v[locale]==='string'&&v[locale].trim().length>2))
 }
 assert.equal(sexCoachingScenario('unknown'),null)
 assert.equal(SEX_COACHING_AXES.length,8)
 assert.equal(SEX_COACHING_RESOURCE_OUTLINES.length,8)
 assert.ok(SEX_COACHING_RESOURCE_OUTLINES.every(r=>r.consentRequired&&r.delivery==='authored_outline_not_recorded'))
 assert.deepEqual(SEX_COACHING_PHASES.map(p=>p.id),['S00','S01','S02','S03','S04','S05','S06'])
 assert.equal(SEX_COACHING_TRACKS.filter(t=>t.mode==='self_guided_education').length,1)
})
test('only valid paired ratings are compared; zero and negative changes remain valid',()=>{
 assert.deepEqual(sexCoachingPairedRatings({desire:0,body:7,confidence:3,satisfaction:null,expression:'5',boundaries:11,closeness:2.5},{desire:2,body:4,satisfaction:7,expression:6,boundaries:2,closeness:4}),[{id:'desire',before:0,after:2,delta:2},{id:'body',before:7,after:4,delta:-3}])
 assert.deepEqual(sexCoachingPairedRatings(),[])
 assert.deepEqual(sexCoachingPairedRatings(null,null),[])
})
test('catalog stays stateless; adult opt-in, no new private storage or provider path',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const catalog=read('components/my-coach-program-comparison.jsx'),card=read('components/my-coach-sex-coaching-card.jsx')
 assert.doesNotMatch(catalog,/useState|onSelect/)
 assert.match(catalog,/<SexCoachingCard key=\{lang\} lang=\{lang\}\/>/)
 assert.match(card,/\?start=tantric_intimacy_reflective_v1/)
 assert.match(card,/!open\?<button/)
 assert.match(card,/setScores\(\{before:\{\},after:\{\}\}\);setOpen\(false\)/)
 assert.doesNotMatch(card,/localStorage|sessionStorage|sendBeacon\(|fetch\(|MediaRecorder|dangerouslySetInnerHTML/)
})

test('Erotic Fantasies is an additive eight-lesson adult educational track with planned pricing',()=>{
 const track=SEX_COACHING_TRACKS.find(t=>t.id==='erotic_fantasies')
 assert.equal(track.sessions.length,8);assert.equal(track.minutes,25);assert.equal(track.plannedPriceUsd,40)
 assert.ok(track.sessions.every((s,i)=>s.id==='erotic_fantasies_'+String(i+1).padStart(2,'0')))
 assert.ok(track.sessions.every(s=>Object.values(s.practice).every(p=>p.length>180)))
})
