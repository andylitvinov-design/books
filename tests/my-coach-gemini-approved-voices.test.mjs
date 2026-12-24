import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  APPROVED_GEMINI_VOICES,
  approvedGeminiVoice,
  allowedGeminiCoachVoice,
  coachGeminiVoiceOptions,
  coachVocalDelivery,
  coachLiveVocalDelivery,
  CAESAR_LIVE_VOCAL_CONTINUITY,
  MAX_RU_ALNILAM_LIVE_COACHING,
} from '../lib/coaching/gemini-voice-catalog.mjs'

const expected = {
  mira: ['Erinome','Sulafat'],
  max: ['Alnilam','Charon'],
  sofia: ['Vindemiatrix','Gacrux'],
  alex: ['Enceladus','Orus'],
  merlin: ['Algieba','Algenib'],
  harry: ['Achird','Orus'],
  genie: ['Puck','Achird'],
  caesar: ['Algenib','Alnilam'],
  meditations: ['Algieba','Algieba'],
}

test('legacy and source-admitted Gemini profiles retain exact approved locale identities',()=>{
  assert.deepEqual(Object.keys(APPROVED_GEMINI_VOICES).sort(),[...Object.keys(expected),...COACH_MODULE_REGISTRY.admittedIds].sort())
  for(const id of COACH_MODULE_REGISTRY.ids){
    const moduleRow=COACH_MODULE_REGISTRY.get(id)
    for(const locale of ['ru','en','es']){
      const voice=moduleRow.admitted?moduleRow.voices[locale]:null
      assert.equal(approvedGeminiVoice(id,locale),voice,id+' '+locale)
      if(voice)assert.equal(allowedGeminiCoachVoice(id,voice),true)
      assert.equal(COACH_MODULE_REGISTRY.voiceAllowed(id,locale,'invalid-voice'),false)
    }
    const expectedOptions=moduleRow.admitted?[...new Set(Object.values(moduleRow.voices).filter(Boolean))]:[]
    assert.deepEqual([...coachGeminiVoiceOptions(id)].sort(),expectedOptions.sort())
  }
  for(const [id,[ru,en]] of Object.entries(expected)){
    assert.equal(approvedGeminiVoice(id,'ru'),ru)
    assert.equal(approvedGeminiVoice(id,'en'),en)
    assert.equal(approvedGeminiVoice(id,'es'),null)
    if(id==='meditations')continue
    assert.equal(allowedGeminiCoachVoice(id,ru),true)
    assert.equal(allowedGeminiCoachVoice(id,en),true)
    assert.ok(coachGeminiVoiceOptions(id).includes(ru))
    assert.ok(coachGeminiVoiceOptions(id).includes(en))
  }
})

test('unapproved personas and locales never receive a made-up fallback voice',()=>{
  for(const id of ['unknown', '', null]){
    assert.equal(approvedGeminiVoice(id,'ru'),null)
    assert.equal(approvedGeminiVoice(id,'en'),null)
  }
  assert.equal(approvedGeminiVoice('mira','EN'),null)
  assert.equal(approvedGeminiVoice('mira',undefined),null)
  assert.equal(allowedGeminiCoachVoice('unknown','Erinome'),false)
})

test('the running My Coach session defaults to approved voices with persona-scoped overrides',()=>{
  const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  assert.match(source,/selectGeminiCoachVoice\(personaId,conversationLang,geminiVoiceByLocale\[voiceSelectionKey\]\)/)
  assert.match(source,/voiceSelectionKey=personaId\+':'\+conversationLang/)
  assert.match(source,/geminiVoiceByLocale\[voiceSelectionKey\]/)
  assert.match(source,/\[voiceSelectionKey\]:event\.target\.value/)
  assert.doesNotMatch(source,/\[conversationLang\]:event\.target\.value/)
})

test('Caesar preserves his presentation voice across live coaching and relaxation without changing recorded TTS',()=>{
  for(const [locale,voice] of [['ru','Algenib'],['en','Alnilam']]){
    for(const mode of ['coaching','therapy']){
      const baseline=coachVocalDelivery('caesar',locale,voice,mode)
      const live=coachLiveVocalDelivery('caesar',locale,voice,mode)
      assert.doesNotMatch(live,/Aim for roughly \d+ words per minute/);assert.ok(live.includes(CAESAR_LIVE_VOCAL_CONTINUITY));assert.match(live,/PRESENTATION VOICE CONTINUITY/)
      assert.ok(!baseline.includes(CAESAR_LIVE_VOCAL_CONTINUITY))
      assert.match(live,/low-register resonant baritone/)
      assert.match(live,/after reconnecting/)
      assert.match(live,/not a lighter or higher voice/)
      assert.match(live,/Safety, consent, interruption, listening and the session deadline/)
      assert.ok(!coachLiveVocalDelivery('caesar',locale,locale==='ru'?'Alnilam':'Algenib',mode).includes(CAESAR_LIVE_VOCAL_CONTINUITY))
    }
  }
  assert.ok(!coachLiveVocalDelivery('caesar','es','Alnilam').includes(CAESAR_LIVE_VOCAL_CONTINUITY))
  for(const [id,[ru,en]] of Object.entries(expected)){
    if(id==='caesar')continue
    assert.ok(!coachLiveVocalDelivery(id,'ru',ru).includes(CAESAR_LIVE_VOCAL_CONTINUITY))
    assert.ok(!coachLiveVocalDelivery(id,'en',en).includes(CAESAR_LIVE_VOCAL_CONTINUITY))
  }
})


test('every approved public coach keeps the localized presentation identity in every Live mode',()=>{
 for(const [id,[ru,en]] of Object.entries(expected)){
  if(id==='meditations')continue
  for(const [locale,voice] of [['ru',ru],['en',en]])for(const mode of ['coaching','therapy']){
   const live=coachLiveVocalDelivery(id,locale,voice,mode),recorded=coachVocalDelivery(id,locale,voice,mode)
   assert.match(live,/VOICE DELIVERY PROFILE/);assert.doesNotMatch(live,/Aim for roughly \d+ words per minute/);assert.match(live,/PRESENTATION VOICE CONTINUITY/)
   assert.ok(live.includes('Keep the approved '+voice+' voice'));assert.ok(!recorded.includes('PRESENTATION VOICE CONTINUITY'))
   assert.ok(!coachLiveVocalDelivery(id,locale,'InvalidVoice',mode).includes('PRESENTATION VOICE CONTINUITY'))
  }
 }
})


test('Max RU ordinary Live adds firm energetic delivery without changing locked identity or therapy',async()=>{
 const {antiStressNativeSetup,ACQUAINTANCE_NATIVE_TOPICS,ANTI_STRESS_NATIVE_TOPICS}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const mode='coaching'
 const ru=coachLiveVocalDelivery('max','ru','Alnilam',mode)
 assert.ok(ru.includes(MAX_RU_ALNILAM_LIVE_COACHING))
 assert.match(ru,/athletic, grounded masculine energy/)
 assert.match(ru,/existing numeric voice profile/)
 assert.match(ru,/Never shout, growl, bark commands or pressure/)
 assert.doesNotMatch(coachVocalDelivery('max','ru','Alnilam',mode),/MAX RUSSIAN LIVE COACHING DIRECTION/)
 for(const [id,locale,voice,context] of [['max','en','Charon','coaching'],['max','ru','Alnilam','therapy'],['max','ru','Alnilam','meditation'],['max','ru','Charon','coaching'],['max','es','Alnilam','coaching'],['alex','ru','Enceladus','coaching']])assert.ok(!coachLiveVocalDelivery(id,locale,voice,context).includes(MAX_RU_ALNILAM_LIVE_COACHING),[id,locale,voice,context].join('/'))
 const setup=(locale,program,courseSessionId)=>JSON.stringify(antiStressNativeSetup({personaId:'max',locale,courseSessionId},program))
 const ordinary=setup('ru','acquaintance',ACQUAINTANCE_NATIVE_TOPICS[0])
 assert.ok(ordinary.includes('Alnilam'));assert.ok(ordinary.includes(MAX_RU_ALNILAM_LIVE_COACHING))
 const english=setup('en','acquaintance',ACQUAINTANCE_NATIVE_TOPICS[0])
 assert.ok(english.includes('Charon'));assert.ok(!english.includes(MAX_RU_ALNILAM_LIVE_COACHING))
 const relax=setup('ru','anti-stress',ANTI_STRESS_NATIVE_TOPICS[0])
 assert.ok(relax.includes('Alnilam'));assert.ok(!relax.includes(MAX_RU_ALNILAM_LIVE_COACHING))
})
