import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {EXPRESS_RELAX_LESSONS} from '../lib/coaching/express-relax.mjs'
import {expressSessionPractice} from '../lib/coaching/express-relax-practice.mjs'
import {approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('all seven modules retain three original localized instructions and approved voice scope',()=>{
 assert.equal(EXPRESS_RELAX_LESSONS.length,7)
 for(const lesson of EXPRESS_RELAX_LESSONS)for(const locale of ['ru','en','es']){
  const p=expressSessionPractice(locale,lesson.coachId)
  assert.equal(p.slides.length,3)
  assert.equal(p.durationSeconds,180)
  for(const s of p.slides){assert.ok(s.instruction.length>0);assert.ok(s.instruction.length<=500);assert.ok(new TextEncoder().encode(s.instruction).length<=1600)}
  assert.equal(Boolean(approvedGeminiVoice(lesson.coachId,locale)),locale!=='es')
 }
})
test('exercise recordings cannot overwrite greeting recordings or use arbitrary storage paths',()=>{
 const version='practice-v1-'+'a'.repeat(64)
 assert.equal(coachGreetingObjectKey('mira','ru',version),'express-practice/'+version+'/ru/mira.mp3')
 assert.equal(coachGreetingObjectKey('mira','es',version),null)
 assert.equal(coachGreetingObjectKey('caesar','ru',version),null)
 assert.equal(coachGreetingObjectKey('mira','ru','practice-v1-../v2'),null)
 assert.equal(coachGreetingObjectKey('mira','ru','v2'),'v2/ru/mira.mp3')
})
test('audio is explicit and bound to slide, exact authored text, existing free quota and lifecycle',()=>{
 const ui=source('components/app/express-session-practice.jsx')
 const route=source('app/api/coaching/practice-audio/[locale]/[coach]/[slide]/route.js')
 for(const token of ['data-express-golden','<PracticeAudio key={practice.slides[state.index].id}','visibilitychange','pagehide','localVoice','data-practice-save','data-practice-stop','data-practice-timer'])assert.ok(ui.includes(token),token)
 for(const token of ["practice.slides.find(s=>s.id===slide)","text:item.instruction","approvedGeminiVoice(coach,locale)","geminiCoachTtsConfig(process.env,'gemini_tts_free')","my-coach-gemini_tts_free-global-day","mayRenderPublicGeminiAudio","readSavedCoachGreeting","saveCoachGreetingOnce","HH_GEMINI_API_KEY_Paid"])assert.ok(route.includes(token),token)
 assert.ok(!route.includes('request.json('))
 assert.ok(!route.includes("gemini_tts_paid'"))
})
