import test from 'node:test'
import assert from 'node:assert/strict'
import {NEW_YEAR_DREAM_LIVE_ID,NEW_YEAR_DREAM_LEGACY_LIVE_ID} from '../lib/coaching/new-year-dream-live-id.mjs'
import {authoredStandardScenarioTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {standardModuleLiveSeconds,standardModuleLiveSetup} from '../lib/coaching/standard-module-live.mjs'
import {standardScenarioBlueprint} from '../lib/coaching/standard-scenario-runtime.mjs'
import {coachCourseSessionBrief} from '../lib/coaching/coach-course-journey.mjs'
import {coachTimeboxState} from '../lib/coaching/session-timebox.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {meditationLiveEntry} from '../lib/coaching/meditation-live-entry.mjs'
const rows=authoredStandardScenarioTemplates()
test('v2 fixed 15 min, possibility before wish, permission before immersion; v1 preserved',()=>{
 const v1=rows.find(x=>x.template.sessionId===NEW_YEAR_DREAM_LEGACY_LIVE_ID).template
 const v2=rows.find(x=>x.template.sessionId===NEW_YEAR_DREAM_LIVE_ID).template
 assert.equal(v1.durationSeconds,1200)
 assert.deepEqual(v1.fields.map(x=>x.id.split('_v1_')[1]),['wish','outcome','control','permission','symbol','future','timing'])
 assert.equal(v2.durationSeconds,900)
 assert.deepEqual(v2.fields.map(x=>x.id.split('_v2_')[1]),['horizon','wish','permission','resource','anchor','closing'])
 assert.deepEqual(v2.stages.map(s=>[s.from,s.to]),[[0,120],[120,300],[300,420],[420,660],[660,780],[780,900]])
 assert.equal(standardModuleLiveSeconds(NEW_YEAR_DREAM_LIVE_ID),900)
 assert.equal(standardModuleLiveSeconds(NEW_YEAR_DREAM_LEGACY_LIVE_ID),1200)
 assert.equal(standardModuleLiveSeconds('module_tarot_session_v1'),1200)
 assert.throws(()=>standardModuleLiveSeconds('no-scope'))
 assert.equal(coachTimeboxState(780,NEW_YEAR_DREAM_LIVE_ID).phase,'closing')
 for(const locale of ['ru','en','es']){
  assert.equal(standardScenarioBlueprint(NEW_YEAR_DREAM_LIVE_ID,locale,thematicScenarioVersion(NEW_YEAR_DREAM_LIVE_ID)).durationSeconds,900)
  assert.equal(coachCourseSessionBrief(NEW_YEAR_DREAM_LIVE_ID,locale).plannedSeconds,900)
  assert.equal(v2.fields.every(f=>Boolean(f.question[locale])),true)
 }
 assert.equal(meditationLiveEntry('new-year-dream-session','ru','mira').target,NEW_YEAR_DREAM_LIVE_ID)
 assert.equal(meditationLiveEntry(NEW_YEAR_DREAM_LEGACY_LIVE_ID,'ru','mira').target,NEW_YEAR_DREAM_LEGACY_LIVE_ID)
 assert.equal(meditationLiveEntry('new-year-dream-session','es','mira').href,null)
 for(const locale of ['ru','en']){
  const setup=standardModuleLiveSetup({personaId:'mira',locale,voiceName:lockedCoachSessionVoice('mira',locale),courseSessionId:v2.sessionId,courseScenarioVersion:thematicScenarioVersion(v2.sessionId),templateVersion:v2.templateVersion,template:v2,decidedFieldIds:[]},'gemini-3.1-flash-live-preview')
  const text=setup.systemInstruction.parts[0].text
  assert.match(text,/only after an unambiguous separately confirmed yes to imagery/)
  assert.match(text,/15-minute maximum/)
  assert.match(text,/without asking for a wish/)
  assert.match(text,/no action or timing questions/)
  assert.match(text,/remain with ordinary sensory orientation/)
  for(const f of v2.fields)assert.ok(text.includes(f.question[locale]))
 }
})
