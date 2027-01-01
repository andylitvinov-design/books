import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SEX_GUIDED_IDS,SEX_GUIDED_VERSION,sexGuidedEntry,sexGuidedSchemeKey} from '../lib/coaching/sex-coaching-guided-catalog.mjs'
import {sexGuidedMayVisit} from '../lib/coaching/sex-coaching-guided-flow.mjs'
import {SEX_GUIDED_REVIEW_TYPE,normalizeSexGuidedReview,sexGuidedReviewEvent,sexGuidedReviewLabel,sexGuidedReviewTracks,sexGuidedNextLesson} from '../lib/coaching/sex-coaching-reviewed-progress.mjs'
import {progressEvent,progressJournalDraft,readProgressEvent,isPrivateProgressSource,assertProgressJournalWrite,progressEventCorrection,progressEventReadable} from '../lib/app/personal-progress-events.mjs'
import {daybookCoachExcerpt} from '../lib/app/daybook-coach-excerpt.mjs'
const id='11111111-1111-4111-8111-111111111111'
const opts={adultConfirmed:true,storageConsent:true,includeMeasurements:true}
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
function traversal(sessionId){
 const s=sexGuidedEntry({start:sexGuidedSchemeKey(sessionId)}).scheme,answers={}
 for(const q of s.questions)if(sexGuidedMayVisit(q,answers))answers[q.id]=q.metric?'choice:'+(q.metric.phase==='before'?'0':'7'):''
 return {s,answers}
}
test('all 43 reviewed self-reports fit the existing bounded encrypted journal, keep zero and exclude private answers',()=>{
 for(const sessionId of SEX_GUIDED_IDS){
  const {s,answers}=traversal(sessionId)
  const event=sexGuidedReviewEvent(sessionId,answers,opts)
  assert.ok(event)
  assert.equal(event.measurements.length,sessionId==='sex_express_01'?8:1)
  assert.ok(event.measurements.every(m=>m[1]===0&&m[2]===7))
  assert.deepEqual(progressEvent(event),event)
  assert.equal(progressEvent(event,id),null)
  const draft=progressJournalDraft(event,{id,locale:'ru',timezone:'UTC',localDay:'2026-12-10'})
  assert.ok(draft.text.length<=500)
  assert.doesNotThrow(()=>assertProgressJournalWrite(null,draft))
  const stored={...draft,revision:1}
  assert.ok(isPrivateProgressSource(stored))
  assert.deepEqual(readProgressEvent(stored).measurements,event.measurements)
  assert.equal(progressEventCorrection(stored,{value:5}),null)
  assert.throws(()=>assertProgressJournalWrite(stored,{...stored,revision:1}),/SCOPE_CHANGED/)
  assert.throws(()=>daybookCoachExcerpt(stored,{revision:1,topicKey:'relationships',start:0,end:10}),/DAYBOOK_COACH_EXCERPT_INVALID/)
  for(const lang of ['ru','en','es'])assert.ok(progressEventReadable(stored,lang).includes(s.name[lang]))
  assert.deepEqual(sexGuidedReviewEvent(sessionId,answers,{...opts,includeMeasurements:false}).measurements,[])
  const incomplete={...answers};delete incomplete[s.questions[0].id]
  assert.equal(sexGuidedReviewEvent(sessionId,incomplete,opts),null)
  assert.equal(sexGuidedReviewEvent(sessionId,{...answers,privateText:'not allowed'},opts),null)
  assert.equal(sexGuidedReviewEvent(sessionId,answers,{...opts,adultConfirmed:false}),null)
  assert.equal(sexGuidedReviewEvent(sessionId,answers,{...opts,storageConsent:false}),null)
 }
})
test('server rejects arbitrary fields, forged axes, duplicate measurements and unsupported version',()=>{
 const {answers}=traversal('sex_express_01'),event=sexGuidedReviewEvent('sex_express_01',answers,opts)
 for(const bad of [{...event,storageConsent:false},{...event,adultConfirmed:false},{...event,sourceVersion:'older'},
  {...event,sessionId:'unknown'},{...event,privateText:'do not store'},{...event,measurements:[['unrelated',1,2]]},
  {...event,measurements:[['desire',0,11]]},{...event,measurements:[['desire',0,1],['desire',2,3]]},
  {...event,measurements:[['desire','0',1]]},{...event,measurements:[['desire',0,1,99]]}])assert.equal(normalizeSexGuidedReview(bad),null)
 assert.equal(normalizeSexGuidedReview(event).sourceVersion,SEX_GUIDED_VERSION)
})
test('course list counts unique valid self-reports, not credit; next stays in the same track',()=>{
 const reviews=SEX_GUIDED_IDS.map(sessionId=>sexGuidedReviewEvent(sessionId,traversal(sessionId).answers,opts))
 const tracks=sexGuidedReviewTracks([...reviews,reviews[0]],'ru')
 assert.deepEqual(tracks.map(t=>[t.reviewed,t.total]),[[1,1],[14,14],[8,8],[4,4],[8,8],[8,8]])
 assert.ok(tracks.every(t=>t.next===null))
 assert.equal(sexGuidedNextLesson('sex_express_01'),null)
 assert.equal(sexGuidedNextLesson('sensual_01').id,'sensual_02')
 assert.equal(sexGuidedReviewTracks([reviews[1],reviews[1]],'ru')[1].reviewed,1)
})
test('guest saving requires explicit action, same-account existing saver and separate consent; no guest auto-persistence',()=>{
 const ui=read('components/public-coaching-discovery.jsx'),save=read('components/sex-guided-review-save.jsx'),journal=read('components/app/daybook-journal.jsx')
 assert.match(ui,/<SexGuidedReviewSave key=/)
 assert.match(save,/onClick=\{\(\)=>void checkAccount\(\)\}/)
 assert.match(save,/onClick=\{\(\)=>void save\(\)\}/)
 assert.match(save,/adultConfirmed,storageConsent:confirmed,includeMeasurements:include/)
 assert.match(save,/createJournalSaver\(/)
 assert.match(save,/await ctx.saver.save\(pending.current\)/)
 assert.match(save,/error.code==='ACCOUNT_CHANGED'/)
 assert.doesNotMatch(save,/localStorage|sessionStorage|sendBeacon\(|gtag\(|getUserMedia|MediaRecorder/)
 assert.match(journal,/<SexGuidedJournalSummary entries=\{entries\} complete=\{!next\}/)
 assert.match(read('lib/app/coach-context-daybook.js'),/if\(isPrivateProgressSource\(entry\)\)return null/)
})

test('new track next-lesson routing stays within the eight authored sessions',()=>{
 assert.equal(sexGuidedNextLesson('erotic_fantasies_01').id,'erotic_fantasies_02')
 assert.equal(sexGuidedNextLesson('erotic_fantasies_08'),null)
})
