import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {expressReviewConfig,expressReviewEligible,issueExpressReviewGrant,issueExpressReviewGrantForNativeToken,nativeExpressReviewDeadline,verifyExpressReviewGrant,expressWhisperText,transcribeExpressWhisper} from '../lib/coaching/express-stt-review-server.mjs'
import {compareExpressReview} from '../lib/coaching/express-stt-review-client.mjs'
import {speechReviewWav} from '../lib/coaching/coach-speech-review.mjs'
const now=Date.UTC(2026,11,4,14,0)
const env={HH_EXPRESS_STT_REVIEW_ENABLED:'true',HH_EXPRESS_STT_GROQ_FREE_CONFIRMED:'true',HH_EXPRESS_STT_GROQ_ZDR_CONFIRMED:'true',HH_EXPRESS_STT_NONCLINICAL_APPROVED:'true',HH_EXPRESS_STT_GROQ_API_KEY:'gsk_'+'x'.repeat(40),HH_EXPRESS_STT_TICKET_SECRET:'s'.repeat(43),HH_EXPRESS_STT_GROQ_VERIFIED_AT:new Date(now).toISOString()}
const selection={courseSessionId:'anti_stress_mini',personaId:'mira',locale:'ru'},input={owner:'owner',program:'anti-stress',selection,country:'CA',expiresAtMs:now+300000,env,now}
const verified={owner:'owner',country:'CA',env,now}
test('Express review is default-off, exact-scope, time-limited and signed',()=>{
 assert.equal(expressReviewConfig({},now),null)
 for(const k of Object.keys(env)){const missing={...env};delete missing[k];assert.equal(expressReviewConfig(missing,now),null,k)}
 assert.equal(expressReviewConfig(env,now+86400000),null)
 assert.equal(expressReviewConfig(env,now-1),null)
 for(const country of ['DE','GB','',null])assert.equal(issueExpressReviewGrant({...input,country}),null)
 for(const [k,v] of [['courseSessionId','anti_stress_ground'],['personaId','caesar'],['locale','es']])assert.equal(issueExpressReviewGrant({...input,selection:{...selection,[k]:v}}),null)
 assert.equal(issueExpressReviewGrant({...input,program:'clarity'}),null)
 assert.equal(issueExpressReviewGrant({...input,expiresAtMs:now+300001}),null)
 const grant=issueExpressReviewGrant(input);assert.ok(grant)
 assert.equal(verifyExpressReviewGrant(grant.ticket,verified).claims.personaId,'mira')
 for(const bad of [{owner:'other'},{country:'US'},{now:now+300000},{env:{...env,HH_EXPRESS_STT_GROQ_ZDR_CONFIRMED:'false'}}])assert.equal(verifyExpressReviewGrant(grant.ticket,{...verified,...bad}),null)
 assert.equal(verifyExpressReviewGrant(grant.ticket+'x',verified),null)
})
const good={text:'Не семь, а четыре',language:'russian',segments:[{text:'Не семь, а четыре',avg_logprob:-.3,no_speech_prob:.05,compression_ratio:1.2}]}
test('review is candidate-only and never substitutes a low-quality or wrong-language answer',async()=>{
 assert.equal(expressWhisperText(good,'ru'),'Не семь, а четыре')
 assert.equal(expressWhisperText({...good,segments:[]},'ru'),'')
 assert.equal(expressWhisperText({...good,segments:[{...good.segments[0],no_speech_prob:.9}]},'ru'),'')
 assert.equal(expressWhisperText({...good,text:'yes'},'ru'),'')
 assert.equal(expressWhisperText({...good,language:'english'},'ru'),'')
 assert.deepEqual(compareExpressReview('Семь','Не семь, а четыре'),{kind:'different',text:'Не семь, а четыре'})
 assert.deepEqual(compareExpressReview('да?','да'),{kind:'different',text:'да'})
 assert.deepEqual(compareExpressReview('Да!','да'),{kind:'match'})
 assert.deepEqual(compareExpressReview('',good.text),{kind:'candidate',text:good.text})
 const grant=verifyExpressReviewGrant(issueExpressReviewGrant(input).ticket,verified)
 const wav=speechReviewWav([new Uint8Array(3200)]);let calls=0
 const result=await transcribeExpressWhisper(wav,grant,{fetcher:async(url,opts)=>{
  calls++;assert.equal(url,'https://api.groq.com/openai/v1/audio/transcriptions')
  assert.deepEqual([...opts.body.keys()],['file','model','language','temperature','response_format'])
  assert.equal(opts.body.get('model'),'whisper-large-v3');assert.equal(opts.body.get('language'),'ru')
  assert.equal(opts.body.get('response_format'),'verbose_json')
  return {ok:true,json:async()=>good}
 }})
 assert.equal(calls,1);assert.deepEqual(result,{model:'whisper-large-v3',text:good.text})
 await assert.rejects(()=>transcribeExpressWhisper(new Uint8Array(4),grant,{fetcher:()=>{throw Error('must not call')}}),/EXPRESS_STT_INVALID/)
})

test('native transport reserve no longer prevents an otherwise eligible independent review grant',()=>{
 const token={sessionSeconds:300,transportSeconds:390,expiresAtMs:now+390000}
 const native={...input,token}
 assert.equal(nativeExpressReviewDeadline(token,now),now+300000)
 // Keep the low-level grant fail-closed for arbitrary overlong deadlines.
 assert.equal(issueExpressReviewGrant({...input,expiresAtMs:token.expiresAtMs}),null)
 const grant=issueExpressReviewGrantForNativeToken(native)
 assert.ok(grant)
 assert.equal(grant.expiresAtMs,now+300000)
 assert.equal(verifyExpressReviewGrant(grant.ticket,verified).claims.exp,now+300000)
 assert.equal(verifyExpressReviewGrant(grant.ticket,{...verified,now:now+300000}),null)
 const short=issueExpressReviewGrantForNativeToken({...native,token:{...token,expiresAtMs:now+120000}})
 assert.equal(short.expiresAtMs,now+120000)
 for(const token of [null,{}, {...native.token,sessionSeconds:180}, {...native.token,expiresAtMs:now}, {...native.token,expiresAtMs:Infinity}]){
  assert.equal(issueExpressReviewGrantForNativeToken({...native,token}),null)
 }
 for(const override of [{env:{}},{country:'DE'},{owner:''},{program:'clarity'},{selection:{...selection,personaId:'caesar'}},{selection:{...selection,locale:'es'}}]){
  assert.equal(issueExpressReviewGrantForNativeToken({...native,...override}),null)
 }
 const almostExpired={...env,HH_EXPRESS_STT_GROQ_VERIFIED_AT:new Date(now-86399000).toISOString()}
 const restricted=issueExpressReviewGrantForNativeToken({...native,env:almostExpired})
 assert.equal(restricted.expiresAtMs,now+1000)
})

test('native admission passes the issued token to the scoped review wrapper',()=>{
 const source=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 assert.ok(source.includes('issueExpressReviewGrantForNativeToken({owner:actor.id,program,selection,country:acquaintanceCountry(request),token})'))
 assert.ok(source.includes('return {auth,token:expressReview?{...token,expressReview}:token}'))
})
