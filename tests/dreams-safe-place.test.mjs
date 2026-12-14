import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SAFE_PLACE_ID,SAFE_PLACE_SECONDS,safePlaceScenario,safePlaceHref,safePlaceNextStage,safePlaceCanFinish,safePlaceFieldValue,safePlacePrivateInstruction} from '../lib/coaching/dreams-safe-place.mjs'
test('independent 30-minute versioned resource scenario has localized contiguous stages and 20 fields',()=>{
 for(const locale of ['ru','en','es']){
  const s=safePlaceScenario(locale)
  assert.equal(s.id,SAFE_PLACE_ID);assert.equal(s.durationSeconds,1800);assert.equal(s.stages[0].start,0)
  assert.equal(s.stages.at(-1).end,SAFE_PLACE_SECONDS)
  assert.equal(s.fields.length,20);assert.equal(new Set(s.fields.map(f=>f.id)).size,20)
  assert.equal(s.stages.find(x=>x.id==='return').start-s.stages.find(x=>x.id==='image').start,900)
  s.stages.forEach((x,i)=>{assert.ok(x.title&&x.guide);if(i)assert.equal(x.start,s.stages[i-1].end);assert.ok(x.quiet<=x.end-x.start)})
  assert.ok(s.fields.every(f=>f.label&&s.stages.some(x=>x.id===f.stage)))
  assert.equal(safePlaceHref(locale),'/'+locale+'/my-coach/programs/dreams-safe-place')
  assert.match(safePlacePrivateInstruction(locale),/Authorized private provider only/)
 }
 assert.equal(safePlaceScenario('fr'),null)
})
test('consent and stop route toward grounding; explicit orientation and readiness are required',()=>{
 assert.equal(safePlaceNextStage('request'), 'return')
 assert.equal(safePlaceNextStage('request',{consented:true}), 'ground')
 for(const id of ['ground','image','explore','boundaries','body','rest','anchor'])assert.equal(safePlaceNextStage(id,{stopped:true}), 'return')
 assert.equal(safePlaceNextStage('return'), 'return')
 assert.equal(safePlaceNextStage('return',{oriented:true}), 'integrate')
 assert.equal(safePlaceNextStage('integrate',{stopped:true,oriented:true}), 'finish')
 assert.equal(safePlaceCanFinish({oriented:true,ready:true}),true)
 assert.equal(safePlaceCanFinish({oriented:true,ready:false}),false)
 assert.equal(safePlaceCanFinish({oriented:false,ready:true}),false)
})
test('rating and consent are never inferred from arbitrary text; no external data path',()=>{
 const f=safePlaceScenario('ru').fields
 const rating=f.find(x=>x.id==='tension_before')
 for(const v of ['0','5','10'])assert.equal(safePlaceFieldValue(rating,v),v)
 for(const v of ['','11','-1','4.5','да'])assert.equal(safePlaceFieldValue(rating,v),null)
 assert.equal(safePlaceFieldValue(f.find(x=>x.id==='practice_consent'),'да'),null)
 const source=readFileSync(new URL('../components/dreams-safe-place-practice.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(source,/localStorage|sessionStorage|getUserMedia|speechSynthesis/)
 assert.match(source,/checked=\{storageConsent\}.*\{t\.storageConsent\}/)
 assert.match(source,/stageId==='request'\?<>\s*<p>\{t\.practiceConsent\}<\/p>/)
 assert.match(source,/accountId:owner/)
 assert.match(source,/safePlaceCanFinish/)
 assert.match(source,/data-safe-place-completion/)
 const landing=readFileSync(new URL('../components/dreams-coaching-landing.jsx',import.meta.url),'utf8')
 assert.match(landing,/data-dreams-independent-session="dreams-safe-place"/)
})

import {safePlaceArchiveProtocol,deriveSafePlaceReview,safePlaceReviewCopy,normalizeSafePlaceReview} from '../lib/coaching/dreams-safe-place-review.mjs'
import {normalizeMyCoachProtocol} from '../lib/personal-coaching/session-protocol.mjs'
import {coachCourseProtocolRows,resolveCoachDialogueCourseContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
test('only explicitly reviewed form answers enter the existing archive; replay rejects tampering',()=>{
 for(const locale of ['ru','en','es']){
  const t=safePlaceReviewCopy[locale]
  const values={continuity:t.new,practice_consent:t.yes,tension_before:'7',place:'Tree',body:'',orientation:t.orientation,tension_after:'4',ready_to_finish:t.finish,need:'not confirmed'}
  const reviewed=Object.fromEntries(Object.keys(values).filter(k=>k!=='need').map(k=>[k,true]))
  const p=safePlaceArchiveProtocol({id:'12345678-1234-4123-8123-123456789012',personaId:'mira',locale,startedAt:'2026-12-08T00:00:00.000Z',completedAt:'2026-12-08T00:30:00.000Z',durationSeconds:1800,values,reviewed})
  const normalized=normalizeMyCoachProtocol(p)
  assert.deepEqual(normalized.courseFieldReview,p.courseFieldReview)
  assert.equal(coachCourseProtocolRows(p.courseSessionId,p.turns,p.courseFieldReview,locale).find(f=>f.id==='place').quote,'Tree')
  assert.ok(!p.turns.some(x=>x.content==='not confirmed'))
  assert.equal(deriveSafePlaceReview(p.turns.slice(0,-1),locale),null)
  assert.throws(()=>normalizeSafePlaceReview({...p.courseFieldReview,events:[]},p.turns,locale))
  assert.throws(()=>safePlaceArchiveProtocol({...p,values:{...values,practice_consent:t.no},reviewed}))
  const declined={continuity:t.new,practice_consent:t.no,orientation:t.orientation,ready_to_finish:t.finish}
  const decline=safePlaceArchiveProtocol({...p,values:declined,reviewed:Object.fromEntries(Object.keys(declined).map(k=>[k,true]))})
  assert.ok(!decline.turns.some(x=>x.content===t.stop))
  const stop=safePlaceArchiveProtocol({...p,values,reviewed,stopped:true})
  assert.ok(stop.turns.some(x=>x.content===t.stop))
  assert.equal(deriveSafePlaceReview(stop.turns,locale).events.find(e=>e.fieldId==='place').quote,'Tree')
  assert.equal(resolveCoachDialogueCourseContract(p.courseSessionId,locale,p.courseScenarioVersion).kind,'course-unavailable')
 }
})
