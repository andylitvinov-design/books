import test from 'node:test'
import assert from 'node:assert/strict'
import {authoredStandardScenarioTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {standardModuleLiveSetup} from '../lib/coaching/standard-module-live.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {NEW_YEAR_DREAM_LIVE_ID} from '../lib/coaching/new-year-dream-live-id.mjs'
import {TAROT_SESSION_ID} from '../lib/coaching/coach-tarot-session-id.mjs'
const inventory=authoredStandardScenarioTemplates()
function prompt(id,coach,locale,decidedFieldIds=[]){
 const {template}=inventory.find(x=>x.template.sessionId===id)
 const setup=standardModuleLiveSetup({personaId:coach,locale,voiceName:lockedCoachSessionVoice(coach,locale),courseSessionId:id,courseScenarioVersion:thematicScenarioVersion(id),templateVersion:template.templateVersion,template,decidedFieldIds},'gemini-3.1-flash-live-preview')
 assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
 return {text:setup.systemInstruction.parts[0].text,template}
}
for(const coach of ['caesar','carmen','cleopatra','dion'])for(const locale of ['ru','en']){
 test('New Year calm and explicit choice with '+coach+' '+locale,()=>{
  const {text,template}=prompt(NEW_YEAR_DREAM_LIVE_ID,coach,locale)
  assert.match(text,/MEDITATION DELIVERY: After the existing explicit opening\/consent gates/)
  assert.match(text,/wait for an unambiguous current yes before any optional imagery/)
  assert.match(text,/only after an unambiguous separately confirmed yes to imagery/)
  assert.match(text,/remain with ordinary sensory orientation/)
  assert.match(text,/There are no action or timing questions/)
  assert.match(text,/15-minute maximum/)
  assert.match(text,/without asking for a wish/)
  assert.match(text,/3–4 minute guided resource meditation/)
  for(const f of template.fields)assert.ok(text.includes(f.question[locale]),f.id)
 })
 test('Tarot quiet, deliberate selected cards only with '+coach+' '+locale,()=>{
  const {text,template}=prompt(TAROT_SESSION_ID,coach,locale)
  assert.match(text,/TAROT MEDITATION DELIVERY/)
  assert.match(text,/do not claim it is visible or that a card has been drawn/)
  assert.match(text,/After the exact selection and its separate confirmation/)
  assert.match(text,/Do not invent, replace or silently draw cards/)
  for(const f of template.fields)assert.ok(text.includes(f.question[locale]),f.id)
 })
}
test('ordinary non-Tarot, non-New-Year modules retain old prompt',()=>{
 const {template}=inventory.find(x=>![TAROT_SESSION_ID,NEW_YEAR_DREAM_LIVE_ID].includes(x.template.sessionId))
 const {text}=prompt(template.sessionId,'caesar','en')
 assert.doesNotMatch(text,/MEDITATION DELIVERY|TAROT MEDITATION DELIVERY/)
})
