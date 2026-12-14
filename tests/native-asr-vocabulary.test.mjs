import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NATIVE_ASR_VOCABULARY_V1 as V1,nativeAsrVocabulary,selectNativeAsrVocabulary,coachSpeechReviewGlossary} from '../lib/coaching/coach-speech-review-glossary.mjs'
import {geminiOwnerPracticeSetup} from '../lib/coaching/gemini-live-transport.mjs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
const model='gemini-3.1-flash-live-preview'
test('public versioned glossary is explicit opt-in, bounded and isolated from private context',()=>{
 for(const flag of [undefined,'false',false,true,'TRUE'])assert.equal(selectNativeAsrVocabulary(flag,V1),null)
 for(const header of [undefined,null,'unknown',''])assert.equal(selectNativeAsrVocabulary('true',header),null)
 assert.equal(selectNativeAsrVocabulary('true',V1),V1)
 for(const locale of ['ru','en','es']){
  const terms=nativeAsrVocabulary(locale,V1)
  assert.equal(terms.length,12)
  assert.equal(new Set(terms).size,12)
  assert.ok(terms.every(t=>t.length<=60))
  assert.equal(terms.join(', ')+'.',coachSpeechReviewGlossary({purpose:'my_coach',textOnly:true,filename:'coach-review.wav',language:locale,enabled:true}))
  terms[0]='changed'
  assert.notEqual(nativeAsrVocabulary(locale,V1)[0],'changed')
  assert.equal(nativeAsrVocabulary(locale),null)
 }
 assert.throws(()=>nativeAsrVocabulary('fr',V1))
 assert.throws(()=>nativeAsrVocabulary('ru','unknown'))
})
test('owner token and socket use same public vocabulary across reconnects, with unchanged default',async()=>{
 for(const locale of ['ru','en'])for(const personaId of ['mira','harry','sofia','alex','merlin','genie','max']){
  const selection={personaId,locale,courseSessionId:'anti_stress_mini'}
  for(const profile of [null,V1]){
   const now=Date.now();let locked,calls=0
   const token=await issueOwnerNativeDirectToken({apiKey:'AIza'+'f'.repeat(36),model},selection,'anti-stress',now+170000,{now,transcriptionVocabularyProfile:profile,fetcher:async(_url,options)=>{
    calls++;const body=JSON.parse(options.body);locked=body.bidiGenerateContentSetup
    assert.ok(body.fieldMask.split(',').includes('inputAudioTranscription'))
    return {ok:true,json:async()=>({name:'auth_tokens/fixture-only-token'})}
   }})
   assert.equal(calls,1)
   assert.equal(token.transcriptionVocabularyProfile,profile??undefined)
   const expected={languageCodes:[locale==='ru'?'ru-RU':'en-US'],...(profile?{customVocabulary:nativeAsrVocabulary(locale,V1)}:{})}
   assert.deepEqual(locked.inputAudioTranscription,expected)
   for(const handle of [null,'fixture-resume']){
    const {setup}=geminiOwnerPracticeSetup(model,token.voiceName,locale,'anti-stress',selection.courseSessionId,handle,null,personaId,null,token.transcriptionVocabularyProfile??null)
    assert.deepEqual(setup.inputAudioTranscription,expected)
    assert.deepEqual(setup.outputAudioTranscription,{})
    assert.deepEqual(setup.generationConfig,locked.generationConfig)
   }
  }
 }
})
test('unknown profile cannot issue a token or open a socket',async()=>{
 const now=Date.now()
 await assert.rejects(issueOwnerNativeDirectToken({apiKey:'AIza'+'f'.repeat(36),model},{personaId:'mira',locale:'ru',courseSessionId:'anti_stress_mini'},'anti-stress',now+170000,{now,transcriptionVocabularyProfile:'unknown',fetcher:async()=>{throw Error('must not call')}}),/NATIVE_TOKEN_LOCAL_SETUP/)
 assert.throws(()=>geminiOwnerPracticeSetup(model,'Erinome','ru','anti-stress','anti_stress_mini',null,null,'mira',null,'unknown'),/GEMINI_LIVE_SETUP_INVALID/)
})
test('only capability-negotiated owner server can activate the fixed vocabulary',()=>{
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const client=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.ok(server.includes('selectNativeAsrVocabulary(process.env.HH_OWNER_NATIVE_TRANSCRIPTION_VOCABULARY_ENABLED,request.headers.get(NATIVE_ASR_VOCABULARY_HEADER))'))
 assert.ok(client.includes('[NATIVE_ASR_VOCABULARY_HEADER]:NATIVE_ASR_VOCABULARY_V1'))
 assert.ok(client.includes('r.token.navigationMode??null,r.token.transcriptionVocabularyProfile??null'))
 assert.ok(client.includes('token.navigationMode??null,token.transcriptionVocabularyProfile??null'))
})
