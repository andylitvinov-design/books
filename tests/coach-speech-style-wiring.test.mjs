import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COACH_LIVE_VOICE_PROFILES,normalizeStoredCoachLiveVoice} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {coachLiveVocalDelivery,coachVocalDelivery} from '../lib/coaching/gemini-voice-catalog.mjs'
import {defaultCoachSpeechStyle,coachSpeechStyleInstruction,coachTextStyleInstruction} from '../lib/coaching/coach-speech-style.mjs'

test('approved live voice composes exactly one canonical style; recorded and held voice paths do not change',()=>{
 for(const p of COACH_LIVE_VOICE_PROFILES){
  const {personaId,locale,voiceName}=p
  const style=defaultCoachSpeechStyle(personaId,locale)
  const row={voice_profile_key:p.profileKey,provider_voice_ref:voiceName,editorial_status:'approved',profile:p,speech_style:style}
  const stored=normalizeStoredCoachLiveVoice(row,personaId,locale)
  if(p.admission!=='approved-live'){
   assert.equal(stored,null)
   assert.equal(coachLiveVocalDelivery(personaId,locale,voiceName,'coaching'),coachVocalDelivery(personaId,locale,voiceName,'coaching'))
   continue
  }
  assert.ok(stored)
  assert.deepEqual(stored.speechStyle,style)
  for(const mode of ['coaching','therapy']){
   const direction=coachLiveVocalDelivery(personaId,locale,voiceName,mode,stored)
   assert.equal(direction.split('SPEECH STYLE hh-coach-speech-style-v1 / ').length,2)
   assert.ok(direction.includes(coachSpeechStyleInstruction(personaId,locale,mode,stored)))
   assert.equal(direction,coachLiveVocalDelivery(personaId,locale,voiceName,mode))
   assert.equal(direction,coachLiveVocalDelivery(personaId,locale,voiceName,mode,stored,{fallbackSpeechStyle:true}))
   assert.match(direction,/VOICE DELIVERY PROFILE/)
   assert.match(direction,/PHASE-DEPENDENT LIVE VOICE MODE/)
   assert.doesNotMatch(coachVocalDelivery(personaId,locale,voiceName,mode),/SPEECH STYLE/)
   assert.doesNotMatch(coachLiveVocalDelivery(personaId,locale,voiceName,mode,stored,{includeSpeechStyle:false}),/SPEECH STYLE hh-coach-speech-style-v1/)
  }
  const wrong={...stored,profile:{...p,voiceName:'wrong'}}
  const tuned={...style,revision:2,coaching:{...style.coaching,wordMax:48}}
  assert.equal(coachLiveVocalDelivery(personaId,locale,voiceName,'coaching',{...wrong,speechStyle:tuned}),coachLiveVocalDelivery(personaId,locale,voiceName,'coaching'))
 }
})
test('editorial reader uses one approved lookup and both seed entry points share a non-overwriting projection',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const source=read('lib/app/coach-live-voice-editorial.js')
 assert.equal(source.split("safe_config->'liveSpeechStyle' as speech_style").length,2)
 assert.match(source,/normalizeStoredCoachLiveVoice\(row,personaId,locale\)/)
 assert.equal((source.match(/select voice_profile_key/g)||[]).length,1)
 assert.match(read('scripts/seed-coach-speech-style-passports.mjs'),/import '\.\/seed-coach-speech-style\.mjs'/)
 const seed=read('scripts/seed-coach-speech-style.mjs')
 assert.match(seed,/v\.safe_config->'liveDelivery'=d\.profile/)
 assert.match(seed,/not \(v\.safe_config \? 'liveSpeechStyle'\)/)
})


test('written Gemini uses the same reviewed wording revision across persona and locale without acoustic commands',()=>{
 for(const p of COACH_LIVE_VOICE_PROFILES){
  const {personaId,locale,voiceName}=p
  const style=defaultCoachSpeechStyle(personaId,locale)
  const tuned={...style,revision:9,coaching:{...style.coaching,wordMax:48}}
  const stored=normalizeStoredCoachLiveVoice({voice_profile_key:p.profileKey,provider_voice_ref:voiceName,editorial_status:'approved',profile:p,speech_style:tuned},personaId,locale)
  const text=coachTextStyleInstruction(personaId,locale,'coaching',stored)
  assert.ok(text.includes('/ '+personaId+' / '+locale+' / coaching / revision '+(stored?9:1)))
  assert.match(text,/written words/)
  assert.match(text,/soft targets/)
  assert.match(text,/exact scenario checkpoints/)
  assert.doesNotMatch(text,/VOICE DELIVERY PROFILE|Vocal delivery:|spoken words/)
  if(stored)assert.match(text,/–48 written words/)
  assert.equal(coachTextStyleInstruction(personaId,locale,'coaching',{source:'database-verified',speechStyle:{...tuned,personaId:'wrong'}}),coachTextStyleInstruction(personaId,locale))
 }
})
