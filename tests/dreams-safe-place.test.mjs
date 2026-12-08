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
 assert.doesNotMatch(source,/appFetch|fetch\(|localStorage|sessionStorage|getUserMedia|speechSynthesis/)
 assert.match(source,/safePlaceCanFinish/)
 assert.match(source,/data-safe-place-completion/)
 const landing=readFileSync(new URL('../components/dreams-coaching-landing.jsx',import.meta.url),'utf8')
 assert.match(landing,/data-dreams-independent-session="dreams-safe-place"/)
})
