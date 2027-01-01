import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {geminiSpeechReviewEnabled,geminiSpeechReviewPayload,geminiSpeechReviewText} from '../lib/coaching/gemini-speech-review-provider.mjs'
import {speechReviewWav} from '../lib/coaching/coach-speech-review.mjs'
import {geminiCoachTextConfigForBrain} from '../lib/coaching/gemini-coach-text.mjs'
const wav=Buffer.from(speechReviewWav([new Uint8Array(3200)]))
test('private runtime stays disabled even with every flag; payload helpers remain testable',()=>{
 const env={HH_MY_COACH_SPEECH_REVIEW_ENABLED:'true',HH_MY_COACH_GEMINI_TRANSCRIBE_ENABLED:'true',HH_MY_COACH_GEMINI_TRANSCRIBE_FREE_CONFIRMED:'true',HH_MY_COACH_GEMINI_TRANSCRIBE_PRIVACY_APPROVED:'true',HH_MY_COACH_GEMINI_TRANSCRIBE_API_KEY:'mock'}
 assert.equal(geminiSpeechReviewEnabled(env),false)
 assert.equal(geminiSpeechReviewEnabled({}),false)
 for(const key of Object.keys(env))assert.equal(geminiSpeechReviewEnabled({...env,[key]:''}),false)
 const p=geminiSpeechReviewPayload(wav,'ru')
 assert.equal(p.model,'models/gemini-3.5-transcribe');assert.equal(p.store,false)
 assert.deepEqual(p.generation_config.transcription_config,{mode:{type:'verbatim'},language_codes:['ru-RU']})
 assert.throws(()=>geminiSpeechReviewPayload(wav,'xx'))
 assert.throws(()=>geminiSpeechReviewPayload(Buffer.alloc(3244),'ru'))
 assert.equal(geminiSpeechReviewText({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'Уставшим'}]}]}),'Уставшим')
 assert.equal(geminiSpeechReviewText({status:'in_progress',steps:[]}),'')
})
test('separate consent, same quota and cancellation; no runtime fallback',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const route=read('app/api/coaching/speech-review-gemini/route.js')
 assert.ok(route.includes("form.get('geminiConsent')!=='yes'"))
 assert.ok(route.indexOf('if(!geminiSpeechReviewEnabled(process.env))')>=0)
 assert.ok(route.indexOf('if(!geminiSpeechReviewEnabled(process.env))')<route.indexOf('request.formData()'))
 assert.ok(route.indexOf('if(!geminiSpeechReviewEnabled(process.env))')<route.indexOf('await fetch('))
 assert.ok(route.includes('createRequestAuth(request,config).verified()'))
 assert.ok(route.includes("op:'my-coach-stt-free-global-day'},240,86400"))
 assert.ok(route.includes('AbortSignal.timeout(10000)'))
 const live=read('components/my-coach-gemini-live.jsx')
 assert.ok(live.includes('provider:reviewProvider'))
 assert.ok(live.includes('[speechReviewConsent,speechReviewProvider,speechReviewAll]'))
 const review=read('lib/coaching/coach-speech-review.mjs')
 assert.ok(review.includes("if(gemini)form.set('geminiConsent','yes')"))
 const ui=read('components/my-coach-live-dialogue.jsx')
 assert.ok(ui.includes('data-gemini-transcribe-consent'))
})

test('dedicated engine capability route preserves exact URL, authentication, rate and default-off provider',async()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const route=read('app/api/app/my-coach/engines/route.js')
 const shared=read('app/api/app/[...path]/route.js')
 const ui=read('components/my-coach-live-dialogue.jsx')
 assert.ok(ui.includes("fetch('/api/app/my-coach/engines'"))
 assert.ok(route.indexOf('await auth.verified()')<route.indexOf("op:'app',actor:actor.id"))
 assert.ok(route.indexOf("op:'app',actor:actor.id")<route.indexOf('HH_MY_COACH_ENGINES_V1'))
 assert.ok(route.includes("expectedAccount&&expectedAccount!==actor.id"))
 assert.ok(route.includes("180,60"))
 assert.ok(route.includes('auth.apply(NextResponse.json('))
 assert.ok(route.includes('headers:PRIVATE_HEADERS'))
 assert.ok(!shared.includes('speech_review_free:coachSpeechReviewEnabled'))
 assert.ok(!shared.includes('geminiSpeechReviewEnabled'))
 assert.equal(geminiSpeechReviewEnabled(),false)
 // Exercise the actual exported GET body: stale secondary-provider flags
 // cannot reopen private review, TTS or unrestricted microphone metadata.
 async function probe(env={},options={}){
  const calls=[],config={},actor={id:'synthetic-owner',isAnonymous:options.anonymous===true,claims:{role:'authenticated',session_id:'session',sub:'synthetic-owner'}},privateHeaders={'Cache-Control':'private, no-store'}
  let providerCalls=0
  class ErrorResponse extends Error{
   constructor(code,status){super(code);this.code=code;this.status=status}
  }
  const moduleSource=route.replace(/^import[^\n]*\n/gm,'').replace(/^export const /gm,'const ')
   .replace(/^export \{handle as GET,handle as HEAD,handle as POST\}\s*$/m,'return {GET:handle}')
  const factory=new Function('NextResponse','getAppConfig','requireSameOrigin','requestOrigin','createRequestAuth',
   'consumeRate','PRIVATE_HEADERS','safeError','AppError','geminiCoachTextConfigForBrain','clarityLiveRelayConfig','acquaintanceFreePilotReadiness','practitionerEmailAllowed','standardModuleLiveUnavailableReason','registeredCoachAccount','process','fetch',moduleSource)
  const exported=factory(
   {json:(body,{status=200,headers}={})=>({body,status,headers})},
   ()=>config,
   ()=>{calls.push('same-origin');if(options.badPostOrigin)throw new ErrorResponse('ORIGIN_NOT_ALLOWED',403)},
   ()=>{calls.push('origin');if(options.badOrigin)throw new ErrorResponse('ORIGIN_NOT_ALLOWED',403)},
   ()=>{calls.push('auth');return {
    verified:async()=>{calls.push('verified');if(options.signedOut)throw new ErrorResponse('SIGN_IN_REQUIRED',401);return actor},
    apply:response=>({...response,applied:true}),
   }},
   async(actual,bucket,limit,window)=>{calls.push('rate');assert.equal(actual,config)
    assert.deepEqual(bucket,{op:'app',actor:actor.id});assert.equal(limit,180);assert.equal(window,60)
    if(options.rateLimited)throw new ErrorResponse('RATE_LIMITED',429)},
   privateHeaders,error=>({code:error.code||'INTERNAL_ERROR',status:error.status||500}),ErrorResponse,
   (actual,tier)=>{calls.push('text:'+tier);assert.equal(actual,env)
    return geminiCoachTextConfigForBrain(actual,tier)},
   ()=>{calls.push('clarity');return null},
   (request,actualConfig,actualActor)=>{calls.push('training');assert.equal(actualConfig,config);assert.equal(actualActor,actor)
    assert.equal(request.method,'GET');return options.training||{available:false,model:null,reason:'feature_disabled'}},
   actualActor=>{assert.equal(actualActor,actor);return options.nativeOwner===true},
   (request,actualConfig,actualActor)=>{calls.push('standard');assert.equal(actualConfig,config);assert.equal(actualActor,actor);assert.equal(request.method,'GET');return !registeredCoachAccount(actualActor)?'login':options.standardApproved?null:'audio_processing_unapproved'},registeredCoachAccount,{env},
   ()=>{providerCalls++;throw Error('Capability GET must not contact a provider')})
  assert.equal(typeof exported.GET,'function')
  const response=await exported.GET({method:options.method||'GET',
   headers:{get:key=>key==='x-hh-account-id'?(options.accountId??actor.id):null}})
  assert.equal(providerCalls,0)
  assert.equal(response.headers,privateHeaders)
  return {response,calls}
 }
 const stale={
  HH_MY_COACH_SPEECH_REVIEW_ENABLED:'true',HH_MY_COACH_GEMINI_TRANSCRIBE_ENABLED:'true',
  HH_MY_COACH_GEMINI_TRANSCRIBE_FREE_CONFIRMED:'true',HH_MY_COACH_GEMINI_TRANSCRIBE_PRIVACY_APPROVED:'true',
  HH_MY_COACH_GEMINI_TRANSCRIBE_API_KEY:'synthetic-transcription-key',
  HH_GEMINI_FREE_LIVE_ENABLED:'true',HH_GEMINI_FREE_API_KEY:'synthetic-free-key',
  HH_GEMINI_PAID_API_KEY:'synthetic-paid-key',
 }
 const approved={
  HH_COACHING_BRAIN_ENABLED:'true',
  HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(32),
  HH_GEMINI_PAID_API_KEY:'AIza'+'y'.repeat(32),
  HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',
  HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_GEMINI_PAID_ENABLED:'true',
  HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',
 }
 for(const env of [{},stale,approved,{...approved,HH_COACHING_BRAIN_ENABLED:'false'},{...approved,HH_MY_COACH_GEMINI_SPEND_APPROVED:'false'}]){
  const {response,calls}=await probe(env)
  assert.equal(response.status,200);assert.equal(response.applied,true)
  assert.equal(response.body.schema,'HH_MY_COACH_ENGINES_V1')
  for(const key of ['speech_review_free','speech_review_ordinary','speech_review_gemini',
   'gemini_tts_free','gemini_tts_paid','gemini_live_free','standard_module_live','live'])assert.equal(response.body[key],false,key)
  assert.equal(response.body.gemini_live_reason,'eligible_training_entry_required')
  assert.equal(response.body.native_free_owner,false)
  assert.equal(response.body.native_practice_access,true)
  assert.equal(response.body.standard_module_live_reason,'audio_processing_unapproved')
  assert.deepEqual(response.body.gemini_live_free_training,{available:false,model:null,reason:'feature_disabled'})
  assert.doesNotMatch(JSON.stringify(response.body),/synthetic-free-key|synthetic-paid-key|synthetic-transcription-key/)
  assert.equal(response.body.gemini_free,env.HH_COACHING_BRAIN_ENABLED==='true')
  assert.equal(response.body.gemini_paid,env.HH_COACHING_BRAIN_ENABLED==='true'&&env.HH_MY_COACH_GEMINI_SPEND_APPROVED==='true')
  for(const key of [approved.HH_GEMINI_FREE_API_KEY,approved.HH_GEMINI_PAID_API_KEY])assert.ok(!JSON.stringify(response.body).includes(key))
  assert.deepEqual(calls,['origin','auth','verified','rate','standard','text:gemini_free','text:gemini_paid','training','clarity'])
 }
 const training={available:true,model:'gemini-3.1-flash-live-preview',reason:'configured_pending_server_proof'}
 const selected=await probe(stale,{training,nativeOwner:true})
 assert.equal(selected.response.body.native_free_owner,true)
 assert.deepEqual(selected.response.body.gemini_live_free_training,training)
 assert.equal(selected.response.body.gemini_live_free,false)
 assert.equal(selected.response.body.live,false)
 assert.equal(selected.response.body.standard_module_live,false)
 assert.equal(selected.response.body.standard_module_live_reason,'audio_processing_unapproved')
 const standard=await probe(stale,{nativeOwner:true,standardApproved:true})
 assert.equal(standard.response.body.standard_module_live,true)
 assert.equal(standard.response.body.standard_module_live_reason,null)
 assert.equal(standard.response.body.gemini_live_free,false)
 const member=await probe(stale,{standardApproved:true})
 assert.equal(member.response.body.native_free_owner,false)
 assert.equal(member.response.body.native_practice_access,true)
 assert.equal(member.response.body.standard_module_live,true)
 assert.equal(member.response.body.gemini_live_free,false)
 const anonymous=await probe(stale,{standardApproved:true,anonymous:true})
 assert.equal(anonymous.response.body.native_practice_access,false)
 assert.equal(anonymous.response.body.standard_module_live,false)
 assert.equal(anonymous.response.body.standard_module_live_reason,'login')
 for(const [options,status,code,expectedCalls] of [
  [{badOrigin:true},403,'ORIGIN_NOT_ALLOWED',['origin']],
  [{signedOut:true},401,'SIGN_IN_REQUIRED',['origin','auth','verified']],
  [{accountId:'another-owner'},409,'ACCOUNT_CHANGED',['origin','auth','verified']],
  [{rateLimited:true},429,'RATE_LIMITED',['origin','auth','verified','rate']],
  [{method:'POST',badPostOrigin:true},403,'ORIGIN_NOT_ALLOWED',['origin','same-origin']],
 ]){
  const {response,calls}=await probe(stale,options)
  assert.equal(response.status,status);assert.equal(response.body.error,code)
  assert.deepEqual(calls,expectedCalls)
 }
})
