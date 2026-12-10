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

import {DREAMS_INTRO_ID,DREAMS_INTRO_VERSION,DREAMS_INTRO_SOURCE_RELEASE,DREAMS_INTRO_SECONDS,dreamsIntroScenario,dreamsIntroControlValue,dreamsIntroCanFinish,dreamsIntroArchiveProtocol,dreamsIntroCompletedRecord,deriveDreamsIntroReview} from '../lib/coaching/dreams-balance-intro.mjs'
import {clarityDayOneScenario as originalWheel} from '../lib/coaching/clarity-scenario-releases/bodies/e34310f2021251f98faf07041f4429941ed429ba4773d9cc9d3b528c38e70362/coaching/clarity-day-one-scenario.mjs'
import {coachConversationReviewMatches} from '../lib/personal-coaching/protocol-draft.mjs'
test('Dreams intro preserves exact authored wheel questions and only a reviewed saved separate record completes',()=>{
 for(const locale of ['ru','en','es']){
  const s=dreamsIntroScenario(locale)
  assert.equal(s.sourceRelease,'clarity-20261130-timing')
  assert.equal(s.sourceRelease,DREAMS_INTRO_SOURCE_RELEASE)
  assert.equal(s.durationSeconds,DREAMS_INTRO_SECONDS)
  assert.equal(s.durationSeconds,1200)
  assert.deepEqual(s.fields.map(f=>f.question),originalWheel(locale).fields.filter(f=>f.stage!=='contact'&&f.id!=='homework_consent').map(f=>f.question))
  const axes=s.fields.filter(f=>f.kind==='rating')
  assert.equal(axes.length,8)
  const answers=Object.fromEntries(s.fields.map(f=>[f.id,f.kind==='control'?dreamsIntroControlValue(f,locale):f.kind==='rating'?'6':'My reviewed response']))
  assert.equal(dreamsIntroCanFinish(locale,answers),true)
  for(const axis of axes){const partial={...answers};delete partial[axis.id];assert.equal(dreamsIntroCanFinish(locale,partial),false);assert.equal(dreamsIntroCanFinish(locale,{...answers,[axis.id]:'11'}),false)}
  assert.equal(dreamsIntroCanFinish(locale,{...answers,balance_consent:''}),false)
  const p=dreamsIntroArchiveProtocol({id:'12345678-1234-4123-8123-123456789012',personaId:'merlin',locale,startedAt:'2026-12-08T00:00:00.000Z',completedAt:'2026-12-08T00:20:00.000Z',durationSeconds:1200,answers})
  assert.equal(p.courseSessionId,DREAMS_INTRO_ID);assert.equal(p.courseScenarioVersion,DREAMS_INTRO_VERSION)
  const normalized=normalizeMyCoachProtocol(p)
  assert.deepEqual(normalized.courseFieldReview,p.courseFieldReview)
  assert.equal(coachConversationReviewMatches(normalized),true)
  assert.equal(coachCourseProtocolRows(p.courseSessionId,p.turns,p.courseFieldReview,locale).filter(f=>f.status==='confirmed').length,s.fields.length)
  assert.equal(dreamsIntroCompletedRecord(normalized),false)
  const record={...normalized,savedAt:'2026-12-08T00:20:01.000Z'}
  assert.equal(dreamsIntroCompletedRecord(record),true)
  assert.equal(dreamsIntroCompletedRecord({...record,courseSessionId:'clarity_day_1'}),false)
  assert.equal(dreamsIntroCompletedRecord({...record,turns:record.turns.slice(0,-1)}),false)
  assert.equal(dreamsIntroCompletedRecord({...record,courseFieldReview:{...record.courseFieldReview,events:[]}}),false)
  assert.equal(deriveDreamsIntroReview(p.turns.slice(1),locale),null)
  assert.equal(resolveCoachDialogueCourseContract(p.courseSessionId,locale,p.courseScenarioVersion).kind,'course-unavailable')
 }
})


import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {DREAMS_LIVE_TAG,DREAMS_LIVE_SCHEMA,newDreamsLiveRecord,normalizeDreamsLiveRecord,dreamsLiveJournalText,readDreamsLiveJournal,appendDreamsLiveObserved,dreamsLiveProjection,dreamsLiveCompletion,assertDreamsLiveTemplate,dreamsLiveCoach} from '../lib/coaching/dreams-balance-live.mjs'
import {createExpressRelayClient} from '../lib/coaching/clarity-relay-client.mjs'
import {geminiCoachDreamsIntroConfig} from '../lib/coaching/gemini-live-provider.mjs'
import {isAnalysisJournalSource} from '../lib/coaching/express-analysis-journal-identity.mjs'
const liveId='12345678-1234-4123-8123-123456789012',visitId='87654321-1234-4123-8123-123456789012'
const liveTemplate=()=>authoredProtocolTemplates().find(({template})=>template.sessionId==='clarity_day_1'&&template.releaseId===DREAMS_INTRO_SOURCE_RELEASE&&template.schemaVersion==='hh-clarity-day-one-v6')?.template
const liveRecord=locale=>newDreamsLiveRecord({id:liveId,personaId:'merlin',locale,startedAt:'2026-12-10T00:00:00.000Z'})
test('private Dreams has its own server-observed protocol and exact registered release',()=>{
 const t=liveTemplate()
 assert.equal(assertDreamsLiveTemplate(t),t)
 assert.throws(()=>assertDreamsLiveTemplate({...t,releaseId:'other'}))
 for(const locale of ['ru','en']){
  const p=liveRecord(locale)
  assert.equal(p.schema,DREAMS_LIVE_SCHEMA)
  const progress=dreamsLiveProjection(p,t)
  assert.equal(progress.readyToSave,false)
  assert.ok(progress.missing.includes('balance_consent'))
  assert.equal(dreamsLiveCompletion(p,t),false)
  const q=appendDreamsLiveObserved(p,[{role:'coach',text:'A question'},{role:'client',text:'A response'}],visitId)
  assert.equal(q.turns.length,2)
  assert.equal(q.turns[0].coachId,'merlin')
  assert.equal(q.turns[0].visitId,visitId)
  assert.equal(dreamsLiveProjection(q,t).readyToSave,false)
  const barrier=appendDreamsLiveObserved(q,[{role:'client',text:'',rejected:true}],visitId)
  assert.equal(barrier.turns.at(-1).role,'boundary')
  const row={id:q.id,locale,kind:'note',goalId:null,tags:[DREAMS_LIVE_TAG],revision:1,text:dreamsLiveJournalText(q)}
  assert.equal(isAnalysisJournalSource(row),true)
  assert.deepEqual(readDreamsLiveJournal(row),q)
  assert.equal(readDreamsLiveJournal({...row,id:visitId}),null)
  assert.throws(()=>normalizeDreamsLiveRecord({...q,sourceVersion:'other'}))
  assert.throws(()=>normalizeDreamsLiveRecord({...q,turns:[{role:'user',content:'forged',coachId:'merlin',visitId:'invalid'}]}))
 }
 assert.equal(dreamsLiveCoach('merlin','es'),false)
})
test('Dreams relay is separately consented and never uses a free provider configuration',()=>{
 const args={mode:'dreams',sessionId:liveId,accountId:visitId,personaId:'merlin',locale:'ru',consent:true,voiceConsent:true,storageConsent:true}
 const c=createExpressRelayClient(args)
 assert.equal(JSON.parse(c.entry).type,'hh_dreams_enter')
 assert.equal(c.snapshot().canSendAudio,false)
 for(const key of ['consent','voiceConsent','storageConsent'])assert.throws(()=>createExpressRelayClient({...args,[key]:false}))
 assert.throws(()=>createExpressRelayClient({...args,locale:'es'}))
 assert.equal(geminiCoachDreamsIntroConfig({}),null)
 assert.equal(geminiCoachDreamsIntroConfig({HH_MY_COACH_GEMINI_LIVE_ENABLED:'true',HH_MY_COACH_EXPRESS_ANALYSIS_LIVE_ENABLED:'true'}),null)
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 assert.match(gate,/dreamsCompletion\.mode==='private-live'/)
 assert.doesNotMatch(gate,/dreamsCompletion\.mode==='self-guided-text'/)
 const route=readFileSync(new URL('../app/api/app/my-coach/dreams-intro-live/route.js',import.meta.url),'utf8')
 assert.match(route,/geminiCoachDreamsIntroConfig/)
 assert.match(route,/onObservedTurn/)
 assert.match(route,/analysis-paid-pilot-day-v1/)
})
