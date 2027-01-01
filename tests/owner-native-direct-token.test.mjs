import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {issueOwnerNativeDirectToken,ownerNativeMintDeadline} from '../lib/coaching/owner-native-direct-token.mjs'
import {geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerTransportWindow,geminiOwnerPracticeCanResume,geminiLiveSocketUrl,geminiLiveContinueMessage,readGeminiLiveServerMessage,filterGeminiSessionInput} from '../lib/coaching/gemini-live-transport.mjs'
import {readAntiStressNativeEntry} from '../lib/coaching/anti-stress-free-native.mjs'
import {MIRA_RU_LIVE_DELIVERY} from '../lib/coaching/gemini-voice-catalog.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
const project={apiKey:'AIza'+ 'f'.repeat(36),model:'gemini-3.1-flash-live-preview'}
const credential='auth_tokens/fixture-only-token'
const samples=[['anti-stress','anti_stress_mini',300],['anti-stress','anti_stress_ground',900],['anti-stress','anti_stress_calm',900],['anti-stress','anti_stress_resource',900],['acquaintance','acquaintance_public',180],['clarity','clarity_day_1',1200],['clarity','clarity_day_2',1200],['clarity','clarity_day_3',1200]]
for(const [program,courseSessionId,seconds] of samples)test('direct owner Gemini '+program+' '+courseSessionId+' locks the November transport and actual expiry',async()=>{
 const entry={type:'hh_anti_stress_native_enter',accountId:'owner',personaId:'merlin',locale:'en',courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true}
 const selection=readAntiStressNativeEntry(JSON.stringify(entry),'owner',program)
 const now=Date.now();let called=0
 const resumable=true
 const token=await issueOwnerNativeDirectToken(project,selection,program,now+seconds*1000,{now,fetcher:async(url,options)=>{
  called++
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
  assert.equal(options.headers['x-goog-api-key'],project.apiKey)
  const body=JSON.parse(options.body),setup=body.bidiGenerateContentSetup
  assert.equal(body.uses,1)
  assert.equal(Date.parse(body.expireTime),now+seconds*1000)
  assert.ok(Date.parse(body.newSessionExpireTime)<=now+30000)
  assert.equal(setup.model,'models/'+project.model)
  assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
  assert.deepEqual(setup.inputAudioTranscription,{languageCodes:['en-US']})
  assert.deepEqual(setup.outputAudioTranscription,{})
  assert.deepEqual(setup.tools,[])
  assert.match(setup.systemInstruction.parts[0].text,/nonpersonal|nonclinical/)
  assert.ok(!JSON.stringify(body).includes(project.apiKey))
  assert.ok(body.fieldMask.includes('systemInstruction'))
  assert.ok(body.fieldMask.includes('tools'))
  assert.equal(Object.hasOwn(setup,'sessionResumption'),false)
  assert.ok(Object.keys(setup).every(field=>body.fieldMask.split(',').includes(field)), 'token setup must not contain fields outside its field mask')
  assert.equal(Boolean(setup.contextWindowCompression),seconds>180)
  assert.equal(body.fieldMask.includes('sessionResumption'),!resumable)
  if(program==='anti-stress')assert.match(setup.systemInstruction.parts[0].text,/Authored public rehearsal roadmap/)
  return {ok:true,json:async()=>({name:credential})}
 }})
 assert.equal(called,1)
 assert.equal(token.token,credential)
 assert.equal(token.courseSessionId,courseSessionId)
 assert.equal(token.sessionSeconds,seconds)
 assert.ok(!JSON.stringify(token).includes(project.apiKey))
 assert.match(geminiLiveSocketUrl(token.token),/BidiGenerateContentConstrained\?access_token=/)
 const {setup}=geminiOwnerPracticeSetup(token.model,token.voiceName,'en',program,courseSessionId,null,null,selection.personaId)
 assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
 assert.deepEqual(setup.inputAudioTranscription,{languageCodes:['en-US']})
 assert.deepEqual(setup.outputAudioTranscription,{})
 assert.equal(Object.hasOwn(setup,'sessionResumption'),resumable)
 if(resumable)assert.deepEqual(setup.sessionResumption,{})
 assert.equal(geminiOwnerPracticeWindow(program,courseSessionId,selection.personaId),seconds)
 assert.equal(geminiOwnerPracticeCanResume(program,courseSessionId),resumable)
 if(resumable)assert.deepEqual(geminiOwnerPracticeSetup(token.model,token.voiceName,'en',program,courseSessionId,'fixture-resume',null,selection.personaId).setup.sessionResumption,{handle:'fixture-resume'})
 else assert.throws(()=>geminiOwnerPracticeSetup(token.model,token.voiceName,'en',program,courseSessionId,'fixture-resume',null,selection.personaId))
 for(const key of ['adult','nonpersonalOnly','voiceConsent'])assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,[key]:false}),'owner',program))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,accountId:'other'}),'owner',program))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,history:['private']}),'owner',program))
})
test('provider refusal is classified; ambiguous errors never authorize a refund or retry',async()=>{
 const selection={personaId:'merlin',locale:'en',courseSessionId:'anti_stress_mini'}
 for(const [status,code] of [[400,'NATIVE_TOKEN_SETUP'],[403,'NATIVE_TOKEN_AUTH'],[404,'NATIVE_TOKEN_MODEL'],[429,'NATIVE_TOKEN_QUOTA'],[503,'NATIVE_TOKEN_PROVIDER_OUTAGE'],[502,'NATIVE_TOKEN_PROVIDER_OUTAGE']]){
  let calls=0
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+160000,{fetcher:async()=>{calls++;return {status,ok:false}}}),error=>error.message===code&&Boolean(error.definitive)===(status<500)&&error.providerStatus===status)
  assert.equal(calls,1)
 }
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+160000,{fetcher:async()=>{throw Error('network')}}),error=>error.message==='NATIVE_TOKEN_NETWORK'&&!error.definitive)
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+160000,{fetcher:async()=>({ok:true,json:async()=>({name:project.apiKey})})}),/NATIVE_TOKEN_INVALID/)
 let calls=0
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+301000,{fetcher:async()=>{calls++}}),/NATIVE_TOKEN_WINDOW_OVER_MAX/)
 assert.equal(calls,0)
})
test('invalid topic-program pairing fails before any provider call; longer lesson does not expand Mini',async()=>{
 let calls=0
 const now=Date.now(),fetcher=async()=>{calls++;throw Error('unexpected')}
 for(const [program,courseSessionId] of [['anti-stress','clarity_day_1'],['anti-stress',undefined],['clarity','anti_stress_ground'],['acquaintance','anti_stress_mini'],['unknown','anti_stress_ground']]){
  assert.throws(()=>geminiOwnerPracticeWindow(program,courseSessionId))
  await assert.rejects(issueOwnerNativeDirectToken(project,{personaId:'merlin',locale:'en',courseSessionId},program,now+150000,{now,fetcher}),/NATIVE_TOKEN_SELECTION/)
 }
 for(const courseSessionId of ['anti_stress_ground','anti_stress_calm','anti_stress_resource']){
  await assert.rejects(issueOwnerNativeDirectToken(project,{personaId:'merlin',locale:'en',courseSessionId},'anti-stress',now+901000,{now,fetcher}),/NATIVE_TOKEN_WINDOW_OVER_MAX/)
 }
 assert.equal(calls,0)
})
test('direct socket retains actual binary audio and transcript parsing',()=>{
 const bytes=new TextEncoder().encode(JSON.stringify({setupComplete:{},serverContent:{inputTranscription:{text:'hello'},outputTranscription:{text:'hi'},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAAA'}}]}}}))
 const frame=readGeminiLiveServerMessage(bytes.buffer)
 assert.equal(frame.setupComplete,true);assert.equal(frame.input,'hello');assert.equal(frame.output,'hi');assert.deepEqual(frame.audio,['AAAA'])
})
test('private ordinary mint stays closed; registered practice route uses same-origin, ledger and exact consent',()=>{
 const source=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const legacy=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8')
 assert.match(legacy,/const eligibleTrainingEntry=false/)
 for(const word of ['requireSameOrigin(request,config)','nativeCoachAccessReason(config,actor,program)','readAntiStressNativeEntry','consumeNativeOwnerDirectAdmission','reserveUnlimitedOwnerCoachingTime','lockCourseOwner','directCoachingWindowActive'])assert.ok(source.includes(word),word)
 assert.doesNotMatch(source,/clarityNativeProtocolIds|authorizedCoachNativeFreeProject|googleFreeProjectReader/)
 assert.match(panel,/new WebSocket\(geminiLiveSocketUrl\(r.token.token\)\)/)
 assert.match(panel,/socket.binaryType='arraybuffer'/)
 assert.match(panel,/getUserMedia/)
 assert.match(panel,/data-coach-live-transcript/)
 assert.match(panel,/MyCoachMotionMedia/)
 assert.match(panel,/mini\?miniTopics:topics\[program\]/)
 assert.match(panel,/ids.length>1&&<select/)
 assert.match(panel,/token.courseSessionId!==r.courseSessionId/)
 assert.match(source,/geminiOwnerPracticeWindow\(program,selection.courseSessionId,selection.personaId,selection.scenarioReleaseId\)/)
 assert.match(source,/geminiOwnerTransportWindow\(program,selection.courseSessionId,selection.personaId,selection.scenarioReleaseId\)/)
 assert.match(source,/reserveUnlimitedOwnerCoachingTime\(db,actor,operationId,protocolId,maxSeconds/)
 assert.doesNotMatch(source,/consumeRate|geminiLiveTokenQuota/)
 assert.match(panel,/if\(!current\(\)\|\|!r.ready/)
 assert.doesNotMatch(panel,/localStorage|sessionStorage|live-checkpoint|hh_anti_stress_native_ready|new WebSocket\(url\)/)
})

test('hosted allowance migration preserves owner identity without exposing auth schema',()=>{
 const old=readFileSync(new URL('../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql',import.meta.url),'utf8')
 const repaired=readFileSync(new URL('../supabase/migrations/20261202221931_hh_coaching_allowance_hosted_jwt_identity.sql',import.meta.url),'utf8')
 const original=[...old.matchAll(/create function app_private\.(\w+)\([\s\S]*?\$\$;/g)].map(m=>m[0]).filter(s=>s.includes('auth.uid()'))
 assert.equal(original.length,5)
 const identity="(coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid)"
 assert.equal(repaired.split('create or replace function').length-1,5)
 for(const body of original)assert.ok(repaired.includes(body.replace('create function','create or replace function').replaceAll('auth.uid()',identity)))
 assert.doesNotMatch(repaired.replace(/^\s*--.*$/gm,''),/auth\.uid\(\)|security\s+definer|grant\s|revoke\s|alter\s+table/i)
})
test('single native call view preserves transcript roles and live dock controls',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const portrait=readFileSync(new URL('../components/coach-call-portrait.jsx',import.meta.url),'utf8')
 assert.match(panel,/<CoachCallPortrait/)
 for(const marker of ['data-coach-call-dock','data-coach-dock-chat','data-coach-dock-video','data-native-chat-speaker','data-coach-native-hangup','data-native-chat-bubble','data-native-chat-role={role}','r.micMuted','track.enabled=!r.micMuted','r.player?.setMuted(r.outputMuted)'])assert.ok((panel+portrait).includes(marker),marker)
 assert.match(gate,/selectedNative&&<div ref=\{nativePanel\} data-coach-native-entry-panel>/)
 assert.match(gate,/\{!selectedNative&&<>/)
 assert.doesNotMatch(gate,/!selectedNative&&accountSaving&&accountId&&\['clarity','anti-stress'\]/)
})

test('local refusal is specific and never calls Google',async()=>{
 const selection={personaId:'merlin',locale:'en',courseSessionId:'anti_stress_mini'},now=Date.now()
 let calls=0
 const fetcher=async()=>{calls++;throw Error('unexpected provider')}
 const aborted=new AbortController();aborted.abort()
 for(const [p,s,deadline,signal,code] of [
  [{...project,model:'invalid'},selection,now+170000,undefined,'NATIVE_TOKEN_CONFIG'],
  [project,selection,NaN,undefined,'NATIVE_TOKEN_WINDOW'],
  [project,selection,now+1000,undefined,'NATIVE_TOKEN_WINDOW_EXPIRED'],
  [project,selection,now+300001,undefined,'NATIVE_TOKEN_WINDOW_OVER_MAX'],
  [project,selection,now+170000,aborted.signal,'NATIVE_TOKEN_ABORTED_BEFORE_MINT'],
  [project,{...selection,locale:'invalid'},now+170000,undefined,'NATIVE_TOKEN_LOCAL_SETUP']
 ])await assert.rejects(issueOwnerNativeDirectToken(p,s,'anti-stress',deadline,{now,signal,fetcher}),e=>e.message===code&&e.definitive===true&&e.providerStatus===null)
 assert.equal(calls,0)
})
test('actual upstream 503 is distinguished without reading provider body',async()=>{
 const selection={personaId:'merlin',locale:'en',courseSessionId:'anti_stress_mini'},now=Date.now()
 let reads=0
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',now+170000,{now,
  fetcher:async()=>({ok:false,status:503,json:async()=>{reads++;return {error:{message:'not for logs'}}}})}),
  e=>e.message==='NATIVE_TOKEN_PROVIDER_OUTAGE'&&e.providerStatus===503&&!e.definitive)
 assert.equal(reads,0)
})

test('owner Live mint accepts the same AQ authorization keys as the admission gate, for every session',async()=>{
 const authProject={...project,apiKey:'AQ.'+'f'.repeat(50)}
 for(const [program,courseSessionId,seconds] of samples){
  const selection={personaId:'merlin',locale:'en',courseSessionId}
  let called=0
  const now=Date.now()
  const token=await issueOwnerNativeDirectToken(authProject,selection,program,now+seconds*1000,{now,fetcher:async(url,options)=>{
   called++
   assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
   assert.equal(options.headers['x-goog-api-key'],authProject.apiKey)
   assert.ok(!options.body.includes(authProject.apiKey))
   assert.equal(JSON.parse(options.body).uses,1)
   return {ok:true,json:async()=>({name:credential})}
  }})
  assert.equal(called,1)
  assert.equal(token.token,credential)
  assert.equal(token.sessionSeconds,seconds)
  assert.equal(token.courseSessionId,courseSessionId)
  assert.ok(!JSON.stringify(token).includes(authProject.apiKey))
 }
})
test('malformed keys never mint; neither permanent key format may escape as an ephemeral credential',async()=>{
 const selection={personaId:'merlin',locale:'en',courseSessionId:'anti_stress_mini'}
 const now=Date.now()
 let called=0
 for(const apiKey of ['AQ.'+'f'.repeat(49),'AQ.'+'f'.repeat(51),'AIza-short','unknown']){
  await assert.rejects(issueOwnerNativeDirectToken({...project,apiKey},selection,'anti-stress',now+170000,{now,fetcher:async()=>{called++;throw Error('unexpected')}}),
   e=>e.message==='NATIVE_TOKEN_CONFIG'&&e.definitive===true&&e.providerStatus===null)
 }
 assert.equal(called,0)
 for(const name of ['AQ.'+'g'.repeat(50),'AIza'+'g'.repeat(36)]){
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',now+170000,{now,fetcher:async()=>({ok:true,json:async()=>({name})})}),/NATIVE_TOKEN_INVALID/)
 }
})

test('server deadline uses the smaller of durable expiry and actual granted duration despite clock skew',async()=>{
 const now=Date.now()
 for(const [program,courseSessionId,maxSeconds] of samples){
  const selection={personaId:'merlin',locale:'en',courseSessionId}
  for(const reservedSeconds of [maxSeconds,Math.min(60,maxSeconds)]){
   for(const skew of [-5000,-100,0,100,5000]){
    const grant={expiresAtMs:now+reservedSeconds*1000+skew,reservedSeconds}
    const mintExpiry=ownerNativeMintDeadline(grant,maxSeconds,now)
    assert.equal(mintExpiry,Math.min(grant.expiresAtMs,now+reservedSeconds*1000))
    assert.ok(mintExpiry<=grant.expiresAtMs)
    assert.ok(mintExpiry-now<=reservedSeconds*1000)
    const token=await issueOwnerNativeDirectToken(project,selection,program,mintExpiry,{now,fetcher:async(url,options)=>{
     assert.equal(Date.parse(JSON.parse(options.body).expireTime),mintExpiry)
     return {ok:true,json:async()=>({name:credential})}
    }})
    assert.equal(token.expiresAtMs,mintExpiry)
    assert.equal(grant.expiresAtMs,now+reservedSeconds*1000+skew)
   }
  }
 }
})
test('invalid or already expired reservation never becomes a fresh token window',()=>{
 const now=Date.now()
 for(const grant of [{expiresAtMs:now+60000,reservedSeconds:0},{expiresAtMs:now+60000,reservedSeconds:181},{expiresAtMs:NaN,reservedSeconds:60},{expiresAtMs:now+1000,reservedSeconds:60},null]){
  assert.throws(()=>ownerNativeMintDeadline(grant,180,now),/NATIVE_TOKEN_WINDOW/)
 }
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 assert.ok(server.includes('await reserve(config,actor,project,program,transportSeconds)'))
 assert.ok(server.includes('ownerNativeMintDeadline(grant,transportSeconds,mintNow)'))
 assert.match(server,/now:mintNow,transportSeconds,enableTurnDirector:false,signal:AbortSignal\.any\(\[request\.signal,AbortSignal\.timeout\(12000\)\]\)/)
 assert.ok(server.includes('retireRejected(config,actor,grant)'))
})

test('Google field-mask contract rejects unlocked token setup; every actual session request now satisfies it',async()=>{
 const now=Date.now()
 for(const [program,courseSessionId,seconds] of samples){
  const selection={personaId:'mira',locale:'en',courseSessionId}
  let calls=0
  const token=await issueOwnerNativeDirectToken({...project,apiKey:'AQ.'+'f'.repeat(50)},selection,program,now+seconds*1000,{now,fetcher:async(url,options)=>{
   calls++
   const body=JSON.parse(options.body),setup=body.bidiGenerateContentSetup
   const locked=new Set(body.fieldMask.split(','))
   const uncovered=Object.keys(setup).filter(k=>!locked.has(k))
   if(uncovered.length)return {ok:false,status:400,json:async()=>({error:{message:'BidiGenerateContentSetup contains fields that are not specified in field_mask'}})}
   for(const field of ['model','generationConfig','systemInstruction','tools','inputAudioTranscription','outputAudioTranscription','realtimeInputConfig','contextWindowCompression','proactivity','historyConfig','labels'])assert.ok(locked.has(field),field)
   assert.equal(locked.has('sessionResumption'),false)
   assert.ok(!Object.hasOwn(setup,'sessionResumption'))
   assert.deepEqual(setup.tools,[])
   return {ok:true,json:async()=>({name:credential})}
  }})
  assert.equal(calls,1)
  const socket=geminiOwnerPracticeSetup(token.model,token.voiceName,'en',program,courseSessionId,null,null,selection.personaId)
  assert.equal(Object.hasOwn(socket.setup,'sessionResumption'),true)
  assert.equal(Boolean(socket.setup.contextWindowCompression),seconds>180)
  assert.equal(token.expiresAtMs,now+seconds*1000)
 }
})
test('provider bad-request diagnostics retain only reviewed enums, never raw text or token',async()=>{
 const selection={personaId:'mira',locale:'en',courseSessionId:'clarity_day_1'},now=Date.now()
 for(const [message,expected] of [
  ['BidiGenerateContentSetup contains fields that are not specified in field_mask','MASK_FIELD_MISMATCH'],
  ['field_mask is invalid for BidiGenerateContentSetup','MASK_INVALID'],
  ['API key not valid. Please pass a valid API key.','KEY_INVALID'],
  ['Unreviewed provider payload auth_tokens/fixture-private-credential','SETUP_OTHER']
 ]){
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,'clarity',now+1200000,{now,fetcher:async()=>({ok:false,status:400,json:async()=>({error:{message}})})}),
    e=>e.message==='NATIVE_TOKEN_SETUP'&&e.definitive===true&&e.providerStatus===400&&e.setupReason===expected&&!JSON.stringify(e).includes(message))
 }
})

test('immersive owner call keeps both real waves inside the portrait and the existing protocol rail below',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.ok(panel.indexOf('<CoachCallPortrait')>=0&&panel.indexOf('<CoachCallPortrait')<panel.indexOf('data-native-session-progress'))
 const hero=readFileSync(new URL('../components/coach-call-portrait.jsx',import.meta.url),'utf8')
 assert.match(hero,/ref=\{waveRef\} data-coach-call-dock/)
 assert.match(hero,/data-coach-live-wave/)
 assert.match(hero,/data-coach-wave-side="right"/)
 assert.match(hero,/data-native-hero-back/)
 assert.match(hero,/data-native-hero-expand/)
 assert.match(css,/nativeCallDock\{position:absolute;z-index:3;inset:auto 8px 8px/)
 assert.match(css,/--coach-mic-level:inherit/)
 assert.ok(panel.indexOf('data-native-session-progress')<panel.indexOf('data-coach-live-transcript'))
 // Navigation prefers accepted dialogue progress; generic protocols retain the evidence-stage fallback.
 assert.match(panel,/publish\(r,\{matchedStageId:r\.protocolCapture\?\.dialogueStageId\?\.\(\)\|\|r\.protocolCapture\?\.stageId\(\)\|\|null\}\)/)
})


test('native dialogue keeps the actual chat and reveals executable and saved protocol fields with one accordion',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const protocol=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(panel,/localCoachText\(persona\?\.(role|approach|description)/)
 assert.match(panel,/spec=\{spec\} snapshot=\{sampleProtocol\}/)
 assert.doesNotMatch(protocol,/<details|<summary/)
 // The exact executable edition supplies required fields; saved optional history remains visible.
 assert.match(protocol,/const visibleFields=nativeVisibleProtocolFields\(spec,\[\.\.\.rows,\.\.\.status\.reviewed\]\)/)
 assert.match(protocol,/spec\.stages\.filter\(stage=>!lesson\|\|visibleFields\.some\(field=>field\.stage===stage\.id\)\)\.map\(stage=>\{/)
 assert.match(protocol,/const fields=visibleFields\.filter\(field=>field\.stage===stage\.id\)/)
 assert.match(protocol,/fields\.map\(field=>\{/)
 assert.match(protocol,/data-native-protocol-field=\{field\.id\}/)
 assert.match(protocol,/data-native-field-status/)
 assert.match(protocol,/controllerScope\.current\?\.sessionId===sessionId&&controllerScope\.current\?\.accountId===accountId&&controllerScope\.current\?\.spec===spec\?controller\.current:null/)
 assert.match(protocol,/const accepted=Boolean\(snapshot&&row&&currentController\(\)\?\.approve\(snapshot,row\.fieldId,row\.value,row\.status\)\)/)
 assert.match(protocol,/setReviewRejected\(!accepted\)/)
 assert.match(protocol,/data-native-review-rejected/)
 assert.match(protocol,/useImperativeHandle\(reviewStateRef/)
 assert.match(protocol,/currentController\(\)\?\.approveMany\(snapshot,selection\)/)
 assert.match(protocol,/createNativeJournalSaver\(appFetch,accountId,spec\)/)
 assert.match(protocol,/data-native-field-status=\{persisted\?'saved':checked\?'reviewed'/)
 assert.doesNotMatch(panel,/if\(capability&&!available&&!running\)return/)
 assert.ok(panel.indexOf('data-native-session-progress')<panel.indexOf('data-coach-live-transcript'))
 assert.match(panel,/turns\.map/)
 assert.match(panel,/drafts\.user/)
 assert.match(panel,/drafts\.assistant/)
 assert.match(panel,/role="log"/)
})

test('native call does not duplicate the pre-entry disclosure or mint another token on return',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(panel,/id="hh-native-voice-notice"/)
 assert.match(gate,/nativeVoiceStartNotice\(lang,personaId\)/)
 assert.match(panel,/personaId!=='caesar'\|\|process\.env\.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT!=='true'/)
 assert.match(panel,/starting the session also consents to sending only non-personal AI speech to Simli/)
 assert.match(panel,/autoStart onAutoAttempt=/)
 assert.match(panel,/r\.ownerSimliAttempted=true/)
 assert.match(panel,/if\(active\.current\)\{if\(active\.current\.parked\)void active\.current\.resume\(trusted\);return\}/)
 assert.match(panel,/if\(r\?\.view===view\)\{r\.view=null;r\.park\(\)\}/)
 assert.match(panel,/if\(!current\(\)\|\|!r\.ready\|\|r\.parked\|\|r\.resolvingRecovery\|\|\(!r\.entryReady&&!r\.pendingRecovery\)\|\|r\.micMuted/)
 assert.match(panel,/const suppressed=r\.turnDirector\?\.suppressOutput\(\)===true/)
 assert.match(panel,/const reply=r\.turnDirector\?\{content:inputObserved,audio:packet\.audio\}:r\.inputGate\.filterHumanReply\(inputObserved,packet\.audio,Date\.now\(\)\)/)
 assert.match(panel,/if\(!packet\.interrupted&&!r\.parked&&!suppressed\)for\(const data of reply\.audio\)/)
 const navigation=panel.slice(panel.indexOf('// Preliminary speech never enters substantive capture'),panel.indexOf('const reply=r.turnDirector?'))
 assert.match(navigation,/if\(r\.pendingRecovery\)/)
 // Only validated Phase 0 PCM can reach playback or delivered captions.
 assert.match(navigation,/const rawAudio=!r\.parked&&!suppressed\?\(human\?rawNavigation\?\.audio\?\?\[\]:packet\.audio\):\[\]/)
 assert.match(navigation,/r\.phaseZeroSpeech\.filter\(\{content:rawObserved,audio:rawAudio\}/)
 assert.match(navigation,/blocked:r\.parked\|\|suppressed\|\|rawNavigation\?\.rejected===true/)
 assert.match(navigation,/if\(!r\.parked&&!human&&!suppressed\)for\(const data of verified\.audio\)/)
 assert.match(navigation,/const observed=verified\.content/)
 assert.doesNotMatch(navigation,/for\(const data of packet\.audio\)/)
 assert.match(navigation,/if\(!row\|\|row\.rejected===true\|\|!human\|\|r\.parked\|\|r\.resolvingRecovery\|\|rawNavigation\?\.rejected===true\)return null/)
 assert.match(navigation,/chooseResume\(row\.text,r\.locale,\{humanSpeech:human/)
 assert.match(navigation,/const action=verified\.action/)
 assert.match(navigation,/if\(human&&!r\.parked&&!r\.resolvingRecovery\)/)
 assert.match(navigation,/void r\.resolveRecovery\(action,'voice'\)/)
 assert.match(navigation,/r\.inputGate\.filterNavigationReply\(/)
 assert.match(navigation,/navigationChoiceNotice\(r\)/)
 assert.doesNotMatch(panel,/recoveryQuestion\(r,true\)|resumeNavigationReplyCue\(r\./)
 assert.match(panel,/if\(action==='clarify'\)navigationChoiceNotice\(r\)/)
 assert.doesNotMatch(panel.replace(navigation,''),/for\(const data of packet\.audio\).*r\.player\.append/)
 assert.equal((panel.match(/native-live-token/g)||[]).length,1)
 assert.match(panel,/running=\{ongoing\}/)
})

test('park and resume the same bounded microphone session after the view is unmounted',async()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const vm=await import('node:vm')
 const {createNativeAttemptClock}=await import('../lib/coaching/native-attempt-clock.mjs')
 const {createNativeRecoveryFence,nativePendingChoiceAction,nativeInterruptedAttemptId}=await import('../lib/coaching/native-practice-resume.mjs')
 const {parkNativeProviderTurn,observeParkedProviderTurn,waitForParkedProviderTurn}=await import('../lib/coaching/native-parked-turn.mjs')
 const helpers=panel.slice(panel.indexOf('let nativeWindow=null'),panel.indexOf('export function nativeVoiceStartNotice'))
 const finalizer=panel.slice(panel.indexOf(' function preserveFinalNativeInput(r)'),panel.indexOf(' async function retryDraftSave()'))
 assert.ok(finalizer.includes('publishCaptions(r,boundary)'))
 const replyGrace=panel.slice(panel.indexOf(' function clearReplyGrace('),panel.indexOf(' function retireStalledReply('))
 const rawCapture=panel.slice(panel.indexOf(' function captureNativeDraftInput('),panel.indexOf(' function publishCaptions('))
 const lifecycle=panel.slice(panel.indexOf(" function stop(r,next='ended'"),panel.indexOf(' function toggleMic()'))
 assert.ok(helpers.includes('function attachView'))
 assert.ok(lifecycle.includes('async function resumeParked'))
 const events=[],sent=[],history=[{role:'user',text:'fictional example'}],protocol={id:'same-protocol'}
 let now=30000,permission=true,nextMic=null,deadlineCallback=null
 const track=()=>({enabled:true,readyState:'live',muted:false,stop(){this.readyState='ended';events.push('track stopped')}})
 const stream=()=>{const mic=track();return {getTracks:()=>[mic],getAudioTracks:()=>[mic]}}
 const view=()=>({active:{current:null},waveRef:{current:null},setTopic:()=>{},setters:{phase:value=>events.push(value)}})
 const r={accountId:'owner',personaId:'harry',locale:'ru',program:'acquaintance',courseSessionId:'acquaintance_public',started:true,entryReady:true,entrySaved:true,ready:true,closed:false,tokenRequestStarted:true,parked:false,token:{token:'test credential'},expiresAtMs:Date.now()+90000,attemptClock:createNativeAttemptClock(180),pauseGeneration:0,reconnectTimer:77,micMuted:false,inputGate:new NativeCoachInputGate(),presentation:{turns:history,sampleProtocol:protocol,phase:'listening'},view:view(),abort:new AbortController(),
  stream:stream(),source:{disconnect:()=>events.push('source disconnected')},node:{},socket:{readyState:1,send:value=>sent.push(JSON.parse(value))},player:{stop:()=>events.push('playback stopped')},context:{state:'running',suspend:async()=>events.push('context suspended'),resume:async()=>events.push('context resumed'),createMediaStreamSource:()=>({connect:()=>events.push('source connected'),disconnect:()=>{}})}}
 r.attemptClock.start(10000)
 const context={r,Date,createNativeRecoveryFence,nativePendingChoiceAction,nativeInterruptedAttemptId,parkNativeProviderTurn,observeParkedProviderTurn,waitForParkedProviderTurn,setTimeout:(callback,delay)=>{assert.equal(typeof callback,'function');if(delay===8000){deadlineCallback=callback;return 79}assert.equal(delay,600000);events.push('pause timeout scheduled');return 78},clearTimeout:id=>{if(id===79)deadlineCallback=null;if(id!=null)events.push('cancel reconnect:'+id)},performance:{now:()=>now},document:{visibilityState:'visible'},navigator:{mediaDevices:{getUserMedia:async()=>{events.push('mic requested');return nextMic?nextMic():stream()}}},path:'/api/app/my-coach/live-relay?mode=acquaintance-native',fetch:async url=>{events.push(url);return {ok:true,json:async()=>({available:permission,model:'gemini-3.1-flash-live-preview'})}},t:{},safeError:(_,code)=>code,prepareCoachIos27LiveDuplex:()=>{},activateCoachIos27LiveDuplex:()=>{},restoreCoachIos27LiveDuplex:()=>{},clean:runtime=>{runtime.closed=true;events.push('cleaned')},geminiLiveStartMessage:()=>({greeting:true}),geminiLiveContinueMessage}
 const api=vm.runInNewContext(helpers+'\n'+rawCapture+'\n'+finalizer+'\n'+replyGrace+'\n'+lifecycle+'\nnativeWindow=r;({park,resumeParked,attachView,matchesWindow,elapsedVoice})',context)
 const originalSocket=r.socket,originalToken=r.token
 const oldView=r.view
 oldView.active.current=r
 r.inputGate.noteSentFrame(.02,64)
 assert.equal(r.inputGate.userSpeech,true)
 r.view=null
 api.park(r)
 assert.ok(events.includes('cancel reconnect:77'),'parking cancels the queued reconnect')
 assert.ok(events.includes('pause timeout scheduled'),'parking schedules bounded transport expiry')
 assert.equal(r.pauseTimer,78)
 assert.equal(r.reconnectTimer,null)
 assert.equal(r.inputGate.userSpeech,false,'parking drops old microphone evidence')
 assert.equal(r.inputGate.canSend(now),false,'parking retains an acoustic tail')
 assert.equal(r.parked,true)
 assert.equal(r.presentation.phase,'paused')
 assert.equal(r.stream,null)
 assert.ok(events.includes('track stopped'))
 assert.deepEqual(sent,[{realtimeInput:{audioStreamEnd:true}}])
 assert.equal(r.socket,originalSocket)
 assert.equal(r.token,originalToken)
 assert.equal(r.presentation.turns,history)
 assert.equal(r.presentation.sampleProtocol,protocol)
 now+=15000
 assert.equal(api.elapsedVoice(r),20)
 assert.equal(api.matchesWindow(r,'another-account','harry','ru','acquaintance','acquaintance_public'),false)
 const newView=view()
 api.attachView(r,newView)
 assert.equal(newView.active.current,r)
 await api.resumeParked(r,false)
 assert.equal(r.parked,true)
 assert.equal(r.parkedProviderTurn.pending,true,'the interrupted user turn must settle before resume')
 observeParkedProviderTurn(r.parkedProviderTurn,originalSocket,{turnComplete:true})
 assert.equal(r.parkedProviderTurn.pending,false)
 await api.resumeParked(r,true)
 assert.equal(r.parked,false)
 assert.ok(events.includes('cancel reconnect:78'),'trusted resume cancels the parked expiry timer')
 assert.equal(r.presentation.phase,'thinking')
 assert.equal(r.socket,originalSocket)
 assert.equal(r.token,originalToken)
 assert.equal(r.presentation.turns,history)
 assert.equal(r.presentation.sampleProtocol,protocol)
 await api.resumeParked(r,true)
 assert.deepEqual(sent,[{realtimeInput:{audioStreamEnd:true}},geminiLiveContinueMessage({sameConversation:true,repeatPendingQuestion:false})],'one continuation without a second greeting')
 assert.equal(events.filter(value=>value==='mic requested').length,1)
 assert.equal(events.filter(value=>value.startsWith('/api/')).length,1,'readiness only; no token request')
 assert.equal(api.elapsedVoice(r),20)
 api.park(r)
 let releaseLate,signalMic
 const lateMic=new Promise(resolve=>{releaseLate=resolve})
 const micRequested=new Promise(resolve=>{signalMic=resolve})
 nextMic=()=>{signalMic();return lateMic}
 const delayed=api.resumeParked(r,true)
 await micRequested
 const priorSent=sent.filter(packet=>packet.clientContent).length
 assert.equal(typeof deadlineCallback,'function')
 deadlineCallback()
 await delayed
 assert.equal(r.closed,false,'timeout is retryable')
 assert.equal(r.parked,true)
 assert.equal(r.resuming,false)
 assert.equal(r.presentation.sampleProtocol,protocol)
 assert.equal(r.presentation.turns,history)
 assert.match(r.presentation.notice,/Продолжить/)
 assert.equal(sent.filter(packet=>packet.clientContent).length,priorSent,'no cue on failed resume')
 let lateStopped=0
 releaseLate({getTracks:()=>[{stop:()=>{lateStopped++}}]})
 for(let i=0;i<8;i++)await Promise.resolve()
 assert.equal(lateStopped,1,'retired permission stream is released')
 assert.equal(r.stream,null)
 for(const loss of ['ended','muted','suspended']){
  const replacement=stream(),mic=replacement.getAudioTracks()[0]
  nextMic=()=>replacement
  r.prepareReentry=async()=>{
   if(loss==='ended')mic.readyState='ended'
   if(loss==='muted')mic.muted=true
   if(loss==='suspended')r.context.state='suspended'
  }
  observeParkedProviderTurn(r.parkedProviderTurn,originalSocket,{turnComplete:true})
  const before=events.length
  await api.resumeParked(r,true,true)
  assert.equal(r.parked,true,loss)
  assert.equal(r.presentation.phase,'paused')
  assert.equal(r.stream,null)
  assert.equal(mic.readyState,'ended')
  assert.ok(!events.slice(before).includes('listening'))
  assert.equal(sent.filter(packet=>packet.clientContent).length,priorSent)
  assert.equal(r.token,originalToken)
  assert.equal(r.socket,originalSocket)
 }
 r.context.state='running'
 r.prepareReentry=null
 nextMic=null
 observeParkedProviderTurn(r.parkedProviderTurn,originalSocket,{turnComplete:true})
 await api.resumeParked(r,true)
 assert.equal(r.parked,false,'healthy retry resumes the retained session')
 assert.equal(r.socket,originalSocket)
 assert.equal(r.token,originalToken)
 assert.equal(sent.filter(packet=>packet.clientContent).length,priorSent+1)
 api.park(r)
 permission=false
 await api.resumeParked(r,true)
 assert.equal(r.closed,true)
 assert.equal(events.filter(value=>value==='mic requested').length,6,'no microphone after owner access is revoked')
})

test('native Russian dialogue keeps the same single language in token, initial and resumed socket',async()=>{
 const now=Date.now(),selection={personaId:'merlin',locale:'ru',courseSessionId:'anti_stress_ground'}
 const token=await issueOwnerNativeDirectToken(project,selection,'anti-stress',now+900000,{now,fetcher:async(url,options)=>{
  const setup=JSON.parse(options.body).bidiGenerateContentSetup
  assert.deepEqual(setup.inputAudioTranscription,{languageCodes:['ru-RU']})
  assert.match(setup.systemInstruction.parts[0].text,/SESSION LANGUAGE LOCK: Russian \(ru-RU\)/)
  assert.match(setup.systemInstruction.parts[0].text,/Preserve names and borrowed words within clear speech/)
  assert.match(setup.systemInstruction.parts[0].text,/never translate or guess an ambiguous phrase/i)
  assert.match(setup.systemInstruction.parts[0].text,/do not advance the scenario/i)
  return {ok:true,json:async()=>({name:credential})}
 }})
 for(const handle of [null,'fixture-resume']){
  const {setup}=geminiOwnerPracticeSetup(token.model,token.voiceName,'ru','anti-stress',selection.courseSessionId,handle)
  assert.deepEqual(setup.inputAudioTranscription,{languageCodes:['ru-RU']})
 }
})
test('native dialogue does not display or capture known foreign-language input',()=>{
 const outputTranscription={text:'Повторите, пожалуйста.'}
 const content={inputTranscription:{text:'Hello',languageCode:'en-US'},interimInputTranscription:{text:'你好'},outputTranscription}
 assert.deepEqual(filterGeminiSessionInput(content,'ru'),{outputTranscription})
 assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:'Да',languageCode:'ru-RU'}},'ru'),{inputTranscription:{text:'Да',languageCode:'ru-RU'}})
 assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:'7'}},'ru'),{inputTranscription:{text:'7'}})
 assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:'hola',languageCode:'es-ES'}},'en'),{})
 const mixed={inputTranscription:{text:"Да, J'ai un"},interimInputTranscription:{text:'Да, hello'}}
 assert.deepEqual(filterGeminiSessionInput(mixed,'ru'),mixed)
 assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:'Хорошо, 7 из 10'}},'ru'),{inputTranscription:{text:'Хорошо, 7 из 10'}})
 assert.ok(content.inputTranscription,'provider frame is not mutated')
})

// Regression for the actual native session entry: a phase alone is not a video intent.
test('native call drives the existing reaction player rather than holding the portrait',async()=>{
 const {coachReactionIntent}=await import('../lib/coaching/coach-reaction-director.mjs')
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(panel,/reactionIntent=\{reactionIntent\} context="session"/)
 assert.match(panel,/const reactionIntent=coachReactionIntent\(/)
 assert.equal(coachReactionIntent({phase:'listening'}).kind,'presence')
 assert.equal(coachReactionIntent({phase:'speaking',opening:true}).kind,'greeting')
 assert.equal(coachReactionIntent({phase:'speaking',turnKey:2}).kind,'speaking')
 assert.equal(coachReactionIntent({phase:'paused',paused:true}).kind,'hold')
})


test('native evidence filter marks rejected language only when explicitly requested',()=>{
 const outputTranscription={text:'Hello'}
 assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:'hello there'},outputTranscription},'ru',{markRejected:true}),{inputRejected:true,outputTranscription})
 assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:'да'}},'ru',{markRejected:true}),{inputTranscription:{text:'да'}})
})

test('mixed speech and names survive the Native transcript and protocol script gates',async()=>{
 const {nativeCaptionScriptCompatible}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 for(const [locale,text] of [['ru','Я устал от работы в IT'],['ru','Меня тревожит deadline'],['ru','Мне тяжело говорить с John'],['ru','Встреча в Zoom'],['en','I work with Иван'],['es','Hablo con Иван']]){
  const inputTranscription={text,finished:true}
  assert.deepEqual(filterGeminiSessionInput({inputTranscription},locale,{markRejected:true}),{inputTranscription})
  if(locale!=='es')assert.equal(nativeCaptionScriptCompatible(text,locale),true)
 }
 assert.equal(nativeCaptionScriptCompatible('hello there','ru'),false)
 assert.equal(nativeCaptionScriptCompatible('你好','ru'),false)
 assert.equal(nativeCaptionScriptCompatible('Добрый день','en'),false)
 assert.equal(nativeCaptionScriptCompatible('Иван Иванов','en'),false,'standalone foreign-script speech requires clarification')
 const tagged={inputTranscription:{text:'Моя работа в IT',languageCode:'en-US'}}
 assert.deepEqual(filterGeminiSessionInput(tagged,'ru',{markRejected:true}),tagged)
})


import {FREE_TURN_DIRECTOR_VERSION,FREE_TURN_DIRECTOR_TOOL,freeTurnDirectorEligible,createFreeTurnDirector} from '../lib/coaching/free-coach-turn-director.mjs'
test('new owner tokens cannot re-enable the retired synchronous turn Director; legacy setup remains compatible',async()=>{
 const selection={personaId:'sofia',locale:'ru',courseSessionId:'anti_stress_mini'},now=Date.now();let body
 const token=await issueOwnerNativeDirectToken(project,selection,'anti-stress',now+170000,{now,enableTurnDirector:true,fetcher:async(url,options)=>{body=JSON.parse(options.body);return {ok:true,json:async()=>({name:credential})}}})
 assert.equal(token.turnDirector,undefined);assert.ok(body.fieldMask.includes('tools'));assert.doesNotMatch(body.bidiGenerateContentSetup.systemInstruction.parts[0].text,/SYNCHRONOUS TURN DIRECTOR/)
 assert.match(body.bidiGenerateContentSetup.systemInstruction.parts[0].text,/LIVE DIALOGUE OWNERSHIP/)
 assert.deepEqual(body.bidiGenerateContentSetup.tools,[])
 for(const handle of [null,'fixture-resume'])assert.equal(geminiOwnerPracticeSetup(token.model,token.voiceName,'ru','anti-stress','anti_stress_mini',handle,null).setup.tools,undefined)
 const legacy=geminiOwnerPracticeSetup(token.model,token.voiceName,'ru','anti-stress','anti_stress_mini',null,FREE_TURN_DIRECTOR_VERSION).setup
 assert.equal(legacy.tools[0].functionDeclarations[0].name,FREE_TURN_DIRECTOR_TOOL)
 assert.equal(freeTurnDirectorEligible('clarity','clarity_day_1','sofia'),false);assert.equal(freeTurnDirectorEligible('anti-stress','anti_stress_mini','caesar'),false)
 assert.throws(()=>geminiOwnerPracticeSetup(token.model,token.voiceName,'ru','anti-stress','anti_stress_ground',null,FREE_TURN_DIRECTOR_VERSION))
})
test('local director blocks undirected speech and replay; tool receives no arbitrary arguments',()=>{
 const plans=[],d=createFreeTurnDirector({capture:{planHumanReply:(text,options)=>{plans.push({text,options});return {instruction:'authored static',awaitVerification:'ready',holdAudio:true}},verifiedContinuation:field=>({field})}})
 const call=id=>({functionCalls:[{id,name:FREE_TURN_DIRECTOR_TOOL,args:{}}]})
 assert.equal(d.mayOutput(),false);assert.throws(()=>d.toolCall(call('early')));d.appTurn();assert.equal(d.mayOutput(),true);assert.throws(()=>d.toolCall(call('app')));d.complete()
 d.humanTurn();d.observeInput({inputTranscription:{text:'Да'}});assert.equal(d.mayOutput(),false);assert.throws(()=>d.complete())
 assert.throws(()=>d.toolCall({functionCalls:[{id:'bad',name:FREE_TURN_DIRECTOR_TOOL,args:{private:'no'}}]}))
 assert.deepEqual(d.toolCall(call('one')),{toolResponse:{functionResponses:[{id:'one',name:FREE_TURN_DIRECTOR_TOOL,response:{result:'authored static'}}]}});assert.equal(d.mayOutput(),true);assert.equal(d.suppressOutput(),true);assert.equal(d.nextContinuation(),null);assert.throws(()=>d.toolCall(call('two')));d.complete();assert.deepEqual(d.nextContinuation(),{field:'ready'});assert.equal(d.nextContinuation(),null)
 d.humanTurn();assert.throws(()=>d.toolCall(call('one')));d.observeInput({inputTranscription:{text:'Да'}});d.observeInput({inputRejected:true});d.toolCall(call('three'));assert.equal(plans.at(-1).options.rejected,true);assert.equal(plans.at(-1).text,'');d.cancel(['three']);assert.equal(d.mayOutput(),false);assert.equal(d.nextContinuation(),null)
})


test('practice pacing remains blocked until the locally verified start cue and is disabled on a new human turn',()=>{
 const cue={realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — fixture]'}};let allowed=true
 const d=createFreeTurnDirector({capture:{planHumanReply:()=>({instruction:'wait',awaitVerification:'practice_permission',holdAudio:true}),verifiedContinuation:()=>allowed?cue:null,canPractice:()=>allowed}})
 const call=id=>({functionCalls:[{id,name:FREE_TURN_DIRECTOR_TOOL}]})
 d.humanTurn();d.toolCall(call('one'));assert.equal(d.suppressOutput(),true);assert.equal(d.allowPacing(),false);d.complete();assert.equal(d.allowPacing(),false)
 const tooLate=d.nextContinuation({elapsedSeconds:131,remainingSeconds:49});assert.match(tooLate.realtimeInput.text,/not enough time/);d.appTurn(tooLate);assert.equal(d.allowPacing(),false);d.complete()
 d.humanTurn();d.toolCall(call('two'));d.complete();assert.deepEqual(d.nextContinuation({elapsedSeconds:100,remainingSeconds:80}),cue);d.appTurn(cue);assert.equal(d.allowPacing(),true);d.complete();d.humanTurn();assert.equal(d.allowPacing(),false);d.reset();allowed=false;assert.throws(()=>d.appTurn(cue))
})


test('director preview uses final ordered captions and treats missing or unfinished input as uncertain',()=>{
 const plans=[],d=createFreeTurnDirector({capture:{planHumanReply:(text,options)=>{plans.push({text,options});return {instruction:'neutral'}},verifiedContinuation:()=>null}})
 const f=(text,startOffset,endOffset,finished=true)=>({inputTranscription:{text,startOffset,endOffset,finished}})
 const run=(frames,id)=>{d.humanTurn();for(const frame of frames)d.observeInput(frame);d.toolCall({functionCalls:[{id,name:FREE_TURN_DIRECTOR_TOOL}]});d.complete();return plans.at(-1)}
 assert.deepEqual(run([f('четыре','1s','2s'),f('не семь, а','0s','1s')],'order'),{text:'не семь, а четыре',options:{rejected:false}})
 assert.deepEqual(run([f('да',undefined,undefined,false),f('нет')],'revised'),{text:'нет',options:{rejected:false}})
 assert.deepEqual(run([f('да'),{interimInputTranscription:{text:'нет'}}],'partial'),{text:'',options:{rejected:true}})
 assert.deepEqual(run([f('да','0s','1s'),f('да','1s','2s')],'repeat'),{text:'да да',options:{rejected:false}})
 assert.deepEqual(run([f('да','0s','2s'),f('нет','1s','3s')],'overlap'),{text:'',options:{rejected:true}})
 assert.deepEqual(run([],'absent'),{text:'',options:{rejected:true}})
 assert.deepEqual(run([f('да'),{inputRejected:true}],'rejected'),{text:'',options:{rejected:true}})
})

test('missing native captions trigger repair only for a voiced completed turn',async()=>{
 const {markMissingNativeCaption,createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const frame={turnComplete:true,outputTranscription:{text:'Please continue'}}
 assert.equal(markMissingNativeCaption(frame),frame)
 assert.equal(markMissingNativeCaption(frame,{humanSpeech:true,priorText:'Yes'}),frame)
 assert.equal(markMissingNativeCaption({...frame,inputTranscription:{text:'Yes'}},{humanSpeech:true}).inputRejected,undefined)
 assert.equal(markMissingNativeCaption({...frame,interrupted:true},{humanSpeech:true}).inputRejected,undefined)
 assert.equal(markMissingNativeCaption({...frame,turnComplete:false},{humanSpeech:true}).inputRejected,undefined)
 const capture=createAntiStressObservedTranscript()
 assert.deepEqual(capture.observe(markMissingNativeCaption(frame,{humanSpeech:true}),1),[{role:'client',text:'',atMs:1,rejected:true},{role:'coach',text:'Please continue',atMs:1}])
})

test('private tension is outside dialogue/protocol and Deep Rest may rate before and after; finished surfaces stay exclusive',async()=>{
 const {isDeepRestSpec,DEEP_REST_RELEASE}=await import('../lib/coaching/express-deep-rest.mjs')
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')
 const protocolStart=panel.indexOf('<div id="native-live-protocol"')
 const transcriptStart=panel.indexOf('<section className={dialogue.liveTranscript}')
 assert.ok(protocolStart>=0&&transcriptStart>protocolStart)
 assert.doesNotMatch(panel.slice(protocolStart,transcriptStart),/<ExpressRelaxTension/)
 // One stage-scoped private live rating and two mutually exclusive finished surfaces.
 const occurrences=panel.match(/<ExpressRelaxTension\b/g)||[]
 assert.equal(occurrences.length,3)
 const {liveRelaxRatingWindow,isAttunedRelaxRatingRelease}=await import('../lib/coaching/express-relax-private-rating.mjs')
 const {GUIDED_IMMERSION_RELEASE}=await import('../lib/coaching/express-relax-guided-immersion.mjs')
 assert.ok(panel.includes('const liveRating=mini&&running?liveRelaxRatingWindow(spec,sampleProtocol,matchedStageId,assessment):null'))
 const liveRenderer=panel.slice(panel.indexOf('const renderLiveRating='),panel.indexOf('const renderChatTurn='))
 assert.match(liveRenderer,/liveRating\?<ExpressRelaxTension[^]*?beforeOpen=\{liveRating==='before'\} afterOpen=\{liveRating==='after'\} finished=\{false\}/)
 const portraitOpen=panel.indexOf('<CoachCallPortrait')
 const portraitClose=panel.indexOf('</CoachCallPortrait>')
 assert.ok(portraitOpen>=0&&portraitClose>portraitOpen&&portraitClose<transcriptStart)
 assert.match(panel.slice(portraitOpen,portraitClose),/liveRating&&!chatOpen&&[^\n]+renderLiveRating\('portrait',true\)/)
 assert.match(panel.slice(portraitClose),/liveRating&&[^\n]+renderLiveRating\('chat',true\)/)
 const deepSpec={releaseId:DEEP_REST_RELEASE,coachId:'mira'}
 const guided={releaseId:GUIDED_IMMERSION_RELEASE,coachId:'mira',locale:'ru'}
 const shot={...guided,id:'window'}
 const scope={...guided,sessionId:shot.id,attemptId:'attempt',revision:1}
 for(const stage of [null,'contact','state','need','resource','ground','integration']){
  const legacy=stage==='integration'?'after':['state','need','resource'].includes(stage)?'before':null
  assert.equal(liveRelaxRatingWindow(deepSpec,{},stage,null),legacy)
  assert.equal(liveRelaxRatingWindow(deepSpec,null,stage,null),null)
  assert.equal(liveRelaxRatingWindow(guided,shot,stage,null),null)
  for(const when of ['before','after']){
   const assessment={scope,sequence:when==='before'?5:7,when,target:'general',topic:'general'}
   assert.equal(liveRelaxRatingWindow(guided,shot,stage,assessment),when)
   assert.equal(liveRelaxRatingWindow(guided,{...shot,id:'another'},stage,assessment),null)
   assert.equal(liveRelaxRatingWindow({...guided,coachId:'max'},shot,stage,assessment),null)
  }
 }
 const rating=readFileSync(new URL('../components/express-relax-tension.jsx',import.meta.url),'utf8')
 assert.ok(rating.includes('controller.current.setTension(snapshot,when,value,selectedTopic)'))
 assert.doesNotMatch(rating,/socket\.send|geminiLiveTextMessage/)
 assert.match(panel,/\(phase==='ended'\|\|phase==='paused'\|\|phase==='error'\)&&endActionsOpen&&createPortal\(<MyCoachEarlyExit[^\n]+expressFeedback=\{nextLessonCoachId&&sampleProtocol\?\.id&&accountId\?<ExpressRelaxTension[^>]*beforeOpen=\{false\} afterOpen finished compact/)
 const terminal=panel.indexOf("&&endActionsOpen&&createPortal(<MyCoachEarlyExit")
 assert.ok(terminal>panel.lastIndexOf('</dialog>,document.body)'))
 assert.equal((panel.match(/<MyCoachEarlyExit\b/g)||[]).length,1)
 assert.match(panel.slice(terminal),/<MyCoachEarlyExit[^\n]+\/>\s*,document\.body\)\}/)
 assert.match(panel.slice(transcriptStart),/\{mini&&!nextLessonCoachId&&spec\.coachId&&sampleProtocol&&phase==='ended'&&<ExpressRelaxTension[^>]*beforeOpen=\{false\} afterOpen finished\/>\}/)
 assert.match(modal,/const expressModal=!canContinue&&Boolean\(nextLessonCoachId\)/)
 assert.match(modal,/expressModal&&\(expressFeedback\|\|<ExpressRelaxNextLesson/)
 const expression=panel.match(/const nextLessonCoachId=(.+)\n/)?.[1]
 assert.ok(expression)
 const nextId=new Function('isAttunedRelaxRatingRelease','phase','mini','spec','personaId','locale','expressRelaxCompletionTarget','isDeepRestSpec','sampleProtocol','ru','return '+expression).bind(null,isAttunedRelaxRatingRelease)
 for(const phase of ['idle','connecting','listening','speaking','reconnecting','paused','error','ended']){
  for(const mini of [false,true])for(const course of ['express-relax','caesar-mini'])for(const compactExpress of [false,true])for(const valid of [false,true]){
   const personaId=course==='express-relax'?'mira':'caesar'
   const spec={coachId:personaId,protocolCourseId:course,compactExpress}
   const next=nextId(phase,mini,spec,personaId,'ru',()=>valid?{href:'/next'}:null,isDeepRestSpec,null,true)
   const expected=phase==='ended'&&mini&&course==='express-relax'&&compactExpress&&valid?personaId:null
   assert.equal(next,expected)
   if(course==='express-relax'){
    const held={...spec,releaseId:GUIDED_IMMERSION_RELEASE}
    for(const incompletePractice of [false,true])for(const finish of [false,true]){
     const sample={incompletePractice,rows:finish?[{fieldId:'finish',status:'candidate'}]:[]}
     assert.equal(nextId(phase,mini,held,personaId,'ru',()=>valid?{href:'/next'}:null,isDeepRestSpec,sample,true),finish&&!incompletePractice?expected:null)
    }
    const deep={...spec,releaseId:DEEP_REST_RELEASE}
    for(const finish of [false,true])assert.equal(nextId(phase,mini,deep,personaId,'ru',()=>valid?{href:'/next'}:null,isDeepRestSpec,{rows:finish?[{fieldId:'practice_followup',status:'candidate',value:'Завершить'}]:[]},true),finish?expected:null)
   }
   for(const endActionsOpen of [false,true])for(const snapshot of [null,{id:'attempt'}])for(const accountId of [null,'owner']){
    const popup=Boolean(phase==='ended'&&endActionsOpen&&next&&snapshot?.id&&accountId)
    const inline=Boolean(mini&&!next&&spec.coachId&&snapshot&&phase==='ended')
    assert.ok(Number(popup)+Number(inline)<=1)
    if(phase!=='ended')assert.equal(Number(popup)+Number(inline),0)
   }
  }
 }
})

test('native Free and shared Free never use the newly configured Paid credential or fall back to it',async()=>{
 const {configuredCoachNativeFreeProject,authorizeNativeOwnerDirectFreeProject}=await import('../lib/coaching/gemini-unbilled-project.mjs')
 const {geminiCoachTextConfig}=await import('../lib/coaching/gemini-coach-text.mjs')
 const free='AQ.'+'f'.repeat(50),paid='AQ.'+'p'.repeat(50)
 const env={HH_GEMINI_FREE_API_KEY:free,HH_GEMINI_API_KEY_Paid:paid,HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_ANTI_STRESS_PUBLIC_LIVE_ENABLED:'true'}
 assert.equal(configuredCoachNativeFreeProject(env,'CA','anti-stress').apiKey,free)
 assert.equal(geminiCoachTextConfig(env,'gemini_free').apiKey,free)
 for(const alias of ['HH_GEMINI_API_KEY_Paid','HH_GEMINI_API_KEY','HH_GEMINI_PAID_API_KEY']){
  const overlap={...env,[alias]:free}
  assert.equal(configuredCoachNativeFreeProject(overlap,'CA','anti-stress'),null)
  assert.equal(geminiCoachTextConfig(overlap,'gemini_free'),null)
  assert.throws(()=>authorizeNativeOwnerDirectFreeProject({env:overlap,country:'CA',program:'anti-stress',owner:'owner'}),/ANTI_STRESS_NATIVE_UNAVAILABLE/)
 }
 const noFree={...env};delete noFree.HH_GEMINI_FREE_API_KEY
 assert.equal(configuredCoachNativeFreeProject(noFree,'CA','anti-stress'),null)
 assert.equal(geminiCoachTextConfig(noFree,'gemini_free'),null)
})


test('Express production native mint restores original tool-free setup for every admitted coach and locale',async()=>{
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 assert.match(server,/now:mintNow,transportSeconds,enableTurnDirector:false,signal:/)
 for(const personaId of ['mira','harry','sofia','alex','merlin','genie','max'])for(const locale of ['ru','en']){
  const now=Date.now(),selection={personaId,locale,courseSessionId:'anti_stress_mini'};let body
  const token=await issueOwnerNativeDirectToken(project,selection,'anti-stress',now+170000,{now,enableTurnDirector:false,fetcher:async(_url,options)=>{body=JSON.parse(options.body);return {ok:true,json:async()=>({name:credential})}}})
  assert.equal(token.turnDirector,undefined)
  assert.deepEqual(body.bidiGenerateContentSetup.tools,[])
  assert.ok(body.fieldMask.includes('tools'))
  const setup=geminiOwnerPracticeSetup(token.model,token.voiceName,locale,'anti-stress','anti_stress_mini',null,null,personaId).setup
  assert.equal(setup.tools,undefined)
  assert.deepEqual(setup.generationConfig,body.bidiGenerateContentSetup.generationConfig)
  assert.deepEqual(setup.realtimeInputConfig,body.bidiGenerateContentSetup.realtimeInputConfig)
  assert.deepEqual(setup.inputAudioTranscription,body.bidiGenerateContentSetup.inputAudioTranscription)
  assert.equal(token.sessionSeconds,300)
 }
})
test('native socket failure waits briefly for real close code and never logs credential or provider reason',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const section=panel.slice(panel.indexOf('const finishSocketFailure='),panel.indexOf('async function start('))
 assert.match(section,/console\.warn\('HH_NATIVE_FREE_SOCKET_CLOSE',stage,safeCode\)/)
 assert.match(section,/setTimeout\(\(\)=>finishSocketFailure\(\),750\)/)
 assert.match(section,/finishSocketFailure\(e\.code\)/)
 assert.match(section,/safeCode!==1008/)
 assert.doesNotMatch(section,/e\.reason|socket\.url|r\.token|fetch\(/)
})


test('Mira Russian native Free token preserves presentation identity through reconnects across programs',async()=>{
 for(const [program,courseSessionId,seconds] of samples){
  const now=Date.now(),selection={personaId:'mira',locale:'ru',courseSessionId}
  let locked
  const token=await issueOwnerNativeDirectToken(project,selection,program,now+seconds*1000,{now,fetcher:async(_url,options)=>{
   const request=JSON.parse(options.body);locked=request.bidiGenerateContentSetup
   assert.ok(request.fieldMask.split(',').includes('systemInstruction'))
   assert.ok(locked.systemInstruction.parts[0].text.includes(MIRA_RU_LIVE_DELIVERY))
   assert.deepEqual(locked.inputAudioTranscription,{languageCodes:['ru-RU']})
   assert.equal(locked.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Erinome')
   assert.deepEqual(locked.tools,[])
   return {ok:true,json:async()=>({name:credential})}
  }})
  assert.equal(token.voiceName,'Erinome')
  for(const handle of geminiOwnerPracticeCanResume(program,courseSessionId)?[null,'fixture-resume']:[null]){
   const {setup}=geminiOwnerPracticeSetup(token.model,token.voiceName,'ru',program,courseSessionId,handle)
   assert.deepEqual(setup.generationConfig.speechConfig,locked.generationConfig.speechConfig)
   assert.deepEqual(setup.inputAudioTranscription,locked.inputAudioTranscription)
  }
 }
})

test('voice-window countdown uses trusted boundaries and rejects stale switches',async()=>{
 const {nativeVoiceWindowSnapshot,nativeVoiceWaitDeadline,nativeVoiceWaitSeconds,canEndPreviousNativeWindow}=await import('../lib/coaching/native-voice-window.mjs')
 const now=100000
 assert.deepEqual(nativeVoiceWindowSnapshot(now,[null,now-1,null]),{busy:false,retryAfterSeconds:0})
 assert.deepEqual(nativeVoiceWindowSnapshot(now,[now+1001,String(now+2000),now+3001]),{busy:true,retryAfterSeconds:4})
 for(const bad of [undefined,NaN,-1,'',true,'NaN',Infinity])assert.throws(()=>nativeVoiceWindowSnapshot(now,[bad]))
 const deadline=nativeVoiceWaitDeadline({busy:true,retryAfterSeconds:4},200)
 assert.equal(deadline,4200);assert.equal(nativeVoiceWaitSeconds(deadline,201),4)
 assert.equal(nativeVoiceWaitSeconds(deadline,4200),0);assert.equal(nativeVoiceWaitSeconds(deadline,100000),0)
 assert.equal(nativeVoiceWaitDeadline({busy:true,retryAfterSeconds:-1},200),null)
 assert.equal(nativeVoiceWaitDeadline({busy:false,retryAfterSeconds:4},200),null)
 const old={accountId:'owner',closed:false},next={accountId:'owner',closed:false}
 assert.equal(canEndPreviousNativeWindow(old,old,'owner'),true)
 assert.equal(canEndPreviousNativeWindow(old,next,'owner'),false)
 assert.equal(canEndPreviousNativeWindow(old,old,'other'),false)
 old.closed=true;assert.equal(canEndPreviousNativeWindow(old,old,'owner'),false)
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const quota=readFileSync(new URL('../lib/app/coaching-free-day-quota.js',import.meta.url),'utf8')
 const capability=readFileSync(new URL('../lib/app/anti-stress-native-upgrade.js',import.meta.url),'utf8')
 assert.ok(panel.includes('data-native-end-previous'))
 assert.ok(panel.includes('canEndPreviousNativeWindow(previous,nativeWindow,accountId)'))
 assert.ok(panel.includes('r.view?.refreshWindow?.()'))
 assert.ok(panel.includes('if(r?.view===view){r.view=null;r.park()}'))
 assert.ok(capability.includes('voiceWindow:await readTrustedVoiceWindow(config,actor)'))
 const read=quota.slice(quota.indexOf('export async function readTrustedVoiceWindow'),quota.indexOf('const date=value=>'))
 assert.ok(read.includes('statement_timestamp()'))
 assert.ok(read.includes('verified_seconds is null'))
 assert.ok(!/\b(update|insert|delete|settleTrustedFreeCoachingTime)\b/i.test(read))
})


test('verified administrator receives explicit unlimited status, ordinary clients keep 45 minutes',async()=>{
 const {coachingAllowancePresentation,COACHING_FREE_DAILY_SECONDS}=await import('../lib/coaching/coaching-allowance-presentation.mjs')
 const id='owner',owner={accountId:id,available:true,unlimited:true,remainingSeconds:null}
 for(const locale of ['ru','en','es']){
  assert.equal(coachingAllowancePresentation(owner,id,locale).level,'unlimited')
  assert.equal(coachingAllowancePresentation(owner,'other',locale),null)
 }
 assert.equal(COACHING_FREE_DAILY_SECONDS,2700)
 const regular={accountId:'client',available:true,remainingSeconds:0,busy:false,resetAt:'2026-12-07T05:00:00Z',timezone:'America/Toronto'}
 assert.equal(coachingAllowancePresentation(regular,'client','ru').level,'empty')
 const source=readFileSync(new URL('../lib/app/coaching-free-day-quota.js',import.meta.url),'utf8')
 const helper=source.slice(source.indexOf('export async function reserveUnlimitedOwnerCoachingTime'),source.indexOf('export async function settleTrustedFreeCoachingTime'))
 assert.match(helper,/if\(!verifiedCoachingQuotaOwner\(actor\)\)/)
 assert.match(helper,/await lockCourseOwner\(db,actor\)/)
 assert.match(helper,/insert into app_private.coaching_free_allowance_leases/)
 assert.doesNotMatch(helper,/balance\.remaining_seconds|reserve_coaching_free_allowance\(/)
 assert.match(helper,/expires_at>clock_timestamp\(\)/)
 const relay=readFileSync(new URL('../lib/app/anti-stress-native-upgrade.js',import.meta.url),'utf8')
 assert.doesNotMatch(relay,/consumeRate|geminiLiveTokenQuota/)
})

test('runtime scenario pin is checked before mint and echoed with the existing dialogue edition',async()=>{
 const {nativeRuntimeScenarioSpec,nativeScenarioReleaseId}=await import('../lib/coaching/native-rehearsal-protocol.mjs')
 const {NATIVE_ATTUNED_CLARITY_EDITION}=await import('../lib/coaching/native-attuned-clarity.mjs')
 const {resolveCoachSkills,coachSkillsModeForNative,COACH_SKILL_KEYS}=await import('../lib/coaching/coach-dialogue-skills.mjs')
 const variants=[...samples.map(([program,courseSessionId,seconds])=>({program,courseSessionId,seconds,personaId:'merlin'})),{program:'anti-stress',courseSessionId:'anti_stress_mini',seconds:180,personaId:'caesar'},{program:'clarity',courseSessionId:'clarity_day_1',seconds:1200,personaId:'mira',dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION}]
 for(const locale of ['ru','en'])for(const {program,courseSessionId,seconds,personaId,dialogueEdition} of variants){
  const options={personaId,compactExpress:true,relaxPreferences:program==='anti-stress'&&courseSessionId==='anti_stress_mini',dialogueEdition:dialogueEdition??null}
  const spec=nativeRuntimeScenarioSpec(program,courseSessionId,locale,options),scenarioReleaseId=nativeScenarioReleaseId(spec)
  const dialogueSkills=resolveCoachSkills(personaId,coachSkillsModeForNative(program),{[COACH_SKILL_KEYS[0]]:3})
  const entry={type:'hh_anti_stress_native_enter',accountId:'owner',personaId,locale,courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true,scenarioReleaseId,dialogueSkills,...(dialogueEdition?{dialogueEdition}:{})}
  assert.equal(COACH_SKILL_KEYS.length,49)
  assert.ok(Buffer.byteLength(JSON.stringify(entry),'utf8')<=2048)
  const fullEntry={...entry,accountId:'11111111-1111-4111-8111-111111111111',dialogueSkills:Object.fromEntries(COACH_SKILL_KEYS.map(key=>[key,10]))}
  const fullJson=JSON.stringify(fullEntry)
  assert.ok(Buffer.byteLength(fullJson,'utf8')<=2048,'Complete V4 profile and pinned scenario fit bounded admission')
  const fullSelection=readAntiStressNativeEntry(fullJson,fullEntry.accountId,program)
  assert.equal(fullSelection.scenarioReleaseId,scenarioReleaseId)
  assert.deepEqual(fullSelection.dialogueSkills,fullEntry.dialogueSkills)
  assert.throws(()=>readAntiStressNativeEntry(fullJson+' '.repeat(2049-fullJson.length),fullEntry.accountId,program))
  const selection=readAntiStressNativeEntry(JSON.stringify(entry),'owner',program)
  assert.equal(selection.scenarioReleaseId,scenarioReleaseId)
  assert.equal(selection.dialogueEdition,dialogueEdition)
  assert.deepEqual(selection.dialogueSkills,dialogueSkills)
  assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,dialogueSkills:{...dialogueSkills,[COACH_SKILL_KEYS[0]]:11}}),'owner',program))
  assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,scenarioReleaseId:'wrong-release'}),'owner',program))
  let calls=0;const now=Date.now(),fetcher=async(_url,options)=>{calls++;const body=JSON.parse(options.body);const prompt=body.bidiGenerateContentSetup.setup?.systemInstruction?.parts?.[0]?.text??body.bidiGenerateContentSetup.systemInstruction.parts[0].text;assert.ok(prompt.includes(COACH_SKILL_KEYS[0]+' 3/10:'));return {ok:true,json:async()=>({name:credential})}}
  await assert.rejects(issueOwnerNativeDirectToken(project,{...selection,scenarioReleaseId:'wrong-release'},program,now+seconds*1000,{now,fetcher}),/NATIVE_TOKEN_LOCAL_SETUP/)
  assert.equal(calls,0)
  const token=await issueOwnerNativeDirectToken(project,selection,program,now+seconds*1000,{now,fetcher})
  assert.equal(calls,1);assert.equal(token.scenarioReleaseId,scenarioReleaseId);assert.equal(token.dialogueEdition,dialogueEdition)
 }
})

test('every owner-native format reserves setup/recovery margin without increasing authored practice time',async()=>{
 const now=Date.now()
 for(const [program,courseSessionId,personaId] of [...samples.map(([p,id])=>[p,id,'merlin']),['anti-stress','anti_stress_mini','caesar']]){
  const selection={personaId,locale:'en',courseSessionId},seconds=geminiOwnerPracticeWindow(program,courseSessionId,personaId),transportSeconds=geminiOwnerTransportWindow(program,courseSessionId,personaId)
  assert.equal(transportSeconds,seconds+90)
  const grant={expiresAtMs:now+transportSeconds*1000,reservedSeconds:transportSeconds}
  const deadline=ownerNativeMintDeadline(grant,transportSeconds,now)
  let called=0
  const token=await issueOwnerNativeDirectToken(project,selection,program,deadline,{now,transportSeconds,fetcher:async(_url,options)=>{called++;const body=JSON.parse(options.body);assert.equal(Date.parse(body.expireTime),deadline);assert.equal(body.uses,1);assert.ok(Date.parse(body.newSessionExpireTime)<=now+30000);return {ok:true,json:async()=>({name:credential})}}})
  assert.equal(called,1);assert.equal(token.sessionSeconds,seconds);assert.equal(token.transportSeconds,transportSeconds)
  assert.equal(token.voiceDelivery?.voiceName,token.voiceName)
  assert.equal(token.voiceDelivery?.locale,selection.locale)
  assert.equal(token.voiceDelivery?.mode,program==='anti-stress'?'therapy':'coaching')
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,program,deadline+1,{now,transportSeconds,fetcher:async()=>{throw Error('unexpected provider')}}),/NATIVE_TOKEN_WINDOW_OVER_MAX/)
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,program,deadline,{now,transportSeconds:transportSeconds+1,fetcher:async()=>{throw Error('unexpected provider')}}),/NATIVE_TOKEN_WINDOW_OVER_MAX/)
 }
 for(const [p,id,seconds] of samples)assert.equal(geminiOwnerTransportWindow(p,id,'merlin'),seconds+90)
 assert.throws(()=>ownerNativeMintDeadline({expiresAtMs:now+1291000,reservedSeconds:1291},1291,now),/NATIVE_TOKEN_WINDOW/)
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8'),panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(server,/reserve\(config,actor,project,program,transportSeconds\)/)
 assert.match(server,/ownerNativeMintDeadline\(grant,transportSeconds,mintNow\)/)
 assert.match(panel,/r\.attemptClock\.exhausted\(performance\.now\(\)\)/)
})

test('fresh Express locks the same eight-minute clock, voice, prompt and socket for every admitted RU/EN coach',async()=>{
 const {FRESH_EXPRESS_SCENARIO_RELEASE:scenarioReleaseId,resolveExpressScenarioRelease}=await import('../lib/coaching/express-scenario-releases.mjs')
 const {GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_RELEASE}=await import('../lib/coaching/express-relax-guided-immersion.mjs')
 const {lockedCoachSessionVoice}=await import('../lib/coaching/gemini-voice-catalog.mjs')
 const {resolveNativeScenarioSelection}=await import('../lib/coaching/anti-stress-free-native.mjs')
 const program='anti-stress',courseSessionId='anti_stress_mini',now=Date.now()
 assert.equal(scenarioReleaseId,GUIDED_IMMERSION_RELEASE)
 for(const locale of ['ru','en'])for(const personaId of GUIDED_IMMERSION_EXISTING_COURSE_IDS){
  const selection=readAntiStressNativeEntry(JSON.stringify({type:'hh_anti_stress_native_enter',accountId:'owner',adult:true,nonpersonalOnly:true,voiceConsent:true,personaId,locale,courseSessionId,scenarioReleaseId}),'owner',program)
  const release=resolveExpressScenarioRelease(personaId,locale,scenarioReleaseId)
  const spec=resolveNativeScenarioSelection(selection,program)
  assert.equal(spec.releaseId,scenarioReleaseId)
  assert.equal(spec.version,release.protocolEdition+'-'+personaId)
  assert.equal(spec.protocolSessionId,'express_relax_'+personaId)
  assert.equal(spec.voicePlan.durationSeconds,480)
  assert.equal(geminiOwnerPracticeWindow(program,courseSessionId,personaId,scenarioReleaseId),480)
  const transportSeconds=geminiOwnerTransportWindow(program,courseSessionId,personaId,scenarioReleaseId)
  assert.equal(transportSeconds,570)
  const expiresAtMs=now+transportSeconds*1000
  let calls=0,locked
  const fetcher=async(_url,options)=>{
   calls++
   const body=JSON.parse(options.body)
   assert.equal(Date.parse(body.expireTime),expiresAtMs)
   locked=body.bidiGenerateContentSetup
   return {ok:true,json:async()=>({name:credential})}
  }
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,program,expiresAtMs+1,{now,fetcher,transportSeconds}),/NATIVE_TOKEN_WINDOW_OVER_MAX/)
  assert.equal(calls,0)
  const token=await issueOwnerNativeDirectToken(project,selection,program,expiresAtMs,{now,fetcher,transportSeconds})
  assert.equal(calls,1)
  assert.equal(token.voiceName,lockedCoachSessionVoice(personaId,locale))
  assert.equal(token.scenarioReleaseId,scenarioReleaseId)
  assert.equal(token.sessionSeconds,480)
  assert.equal(token.transportSeconds,570)
  assert.deepEqual(locked.tools,[])
  assert.deepEqual(locked.contextWindowCompression,{slidingWindow:{}})
  const prompt=locked.systemInstruction.parts[0].text
  assert.match(prompt,/FIVE VERIFIED OPENING CHECKPOINTS/)
  assert.match(prompt,/LIVE RELAX\. Reply immediately in ordinary conversation without waiting for the application/)
  assert.match(prompt,/Only application cues authorize private rating prompts, exercise fragments and closure/)
  assert.doesNotMatch(prompt,/Hold until that cue|Listen until that cue|The application authorizes the next spoken turn/)
  assert.doesNotMatch(prompt,/STANDALONE ANTI-STRESS MINI|RELAX CHAT DELIVERY|Never wait for a Director cue|without waiting for a Director, tool or new app cue/)
  for(const handle of [null,'fixture-resume']){
   const {setup}=geminiOwnerPracticeSetup(token.model,token.voiceName,locale,program,courseSessionId,handle,null,personaId,null,null,token.scenarioReleaseId)
   for(const key of ['generationConfig','realtimeInputConfig','inputAudioTranscription','outputAudioTranscription','contextWindowCompression'])assert.deepEqual(setup[key],locked[key])
   assert.deepEqual(setup.sessionResumption,handle?{handle}:{})
  }
 }
})

test('guided release cannot expand other scopes, skip admission or change Caesar Mini history',async()=>{
 const {FRESH_EXPRESS_SCENARIO_RELEASE:scenarioReleaseId,ACTIVE_EXPRESS_SCENARIO_RELEASE}=await import('../lib/coaching/express-scenario-releases.mjs')
 const {CAESAR_MINI_PROTOCOL}=await import('../lib/coaching/caesar-mini-relax.mjs')
 const {ATTUNED_DEPTH_RELEASE}=await import('../lib/coaching/express-relax-attuned-depth.mjs')
 const program='anti-stress',courseSessionId='anti_stress_mini',now=Date.now()
 const entry={type:'hh_anti_stress_native_enter',accountId:'owner',adult:true,nonpersonalOnly:true,voiceConsent:true,personaId:'caesar',locale:'ru',courseSessionId,scenarioReleaseId}
 for(const patch of [{scenarioReleaseId:ACTIVE_EXPRESS_SCENARIO_RELEASE},{scenarioReleaseId:ATTUNED_DEPTH_RELEASE},{locale:'es'},{voiceConsent:false},{nonpersonalOnly:false},{adult:false},{courseSessionId:'anti_stress_ground'},{accountId:'other'},{personaId:'diana'},{personaId:'unknown'}]){
  assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,...patch}),'owner',program))
 }
 for(const persona of ['diana','unknown'])assert.throws(()=>geminiOwnerPracticeWindow(program,courseSessionId,persona,scenarioReleaseId))
 for(const personaId of ['dion','cleopatra','carmen']){
  for(const locale of ['ru','en']){
   const fresh={...entry,personaId,locale}
   assert.equal(readAntiStressNativeEntry(JSON.stringify(fresh),'owner',program).personaId,personaId)
   for(const patch of [{locale:'es'},{voiceConsent:false},{scenarioReleaseId:ACTIVE_EXPRESS_SCENARIO_RELEASE},{scenarioReleaseId:ATTUNED_DEPTH_RELEASE},{courseSessionId:'anti_stress_ground'}]){
    assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...fresh,...patch}),'owner',program))
   }
  }
  assert.equal(geminiOwnerPracticeWindow(program,courseSessionId,personaId,scenarioReleaseId),480)
 }
 assert.throws(()=>geminiOwnerPracticeWindow(program,'anti_stress_ground','caesar',scenarioReleaseId))
 for(const legacy of [undefined,CAESAR_MINI_PROTOCOL.version]){
  const selection=readAntiStressNativeEntry(JSON.stringify({...entry,scenarioReleaseId:legacy}),'owner',program)
  assert.equal(geminiOwnerPracticeWindow(program,courseSessionId,'caesar',legacy),180)
  assert.equal(geminiOwnerTransportWindow(program,courseSessionId,'caesar',legacy),270)
  let calls=0
  const fetcher=async(_url,options)=>{
   calls++
   const locked=JSON.parse(options.body).bidiGenerateContentSetup
   assert.equal(locked.contextWindowCompression,undefined)
   assert.doesNotMatch(locked.systemInstruction.parts[0].text,/FIVE VERIFIED OPENING CHECKPOINTS|APPLICATION-TIMED RELAX|LIVE RELAX\. Reply immediately/)
   return {ok:true,json:async()=>({name:credential})}
  }
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,program,now+390000,{now,fetcher,transportSeconds:390}),/NATIVE_TOKEN_WINDOW_OVER_MAX/)
  assert.equal(calls,0)
  const token=await issueOwnerNativeDirectToken(project,selection,program,now+270000,{now,fetcher,transportSeconds:270})
  assert.equal(calls,1)
  assert.equal(token.scenarioReleaseId,legacy)
  assert.equal(token.sessionSeconds,180)
 }
})

 test('session language rejects short capitalized ASR errors without inventing consent; corrected interim remains usable',async()=>{
  const {suspectSpokenLanguage}=await import('../lib/coaching/coach-speech-evidence.mjs')
  const {coachLiveSessionLanguageInstruction}=await import('../lib/coaching/coach-live-prompt.mjs')
  for(const [locale,wrong,right] of [['ru','No.','Нет.'],['ru','Now.','Ну.'],['ru','Yes.','Да.'],['ru','John','Джон'],['en','Да.','Yes.'],['en','Hola.','Hello.'],['es','Yes.','Sí.'],['es','Now.','Ahora.']]){
   assert.equal(suspectSpokenLanguage(wrong,locale),true)
   assert.equal(suspectSpokenLanguage(right,locale),false)
   assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:wrong,finished:true}},locale,{markRejected:true}),{inputRejected:true})
   assert.deepEqual(filterGeminiSessionInput({inputTranscription:{text:wrong,finished:false}},locale,{markRejected:true}),{})
   assert.equal(readGeminiLiveServerMessage(JSON.stringify({serverContent:{inputTranscription:{text:wrong,finished:true}}}),locale).inputRejected,true)
   assert.equal(readGeminiLiveServerMessage(JSON.stringify({serverContent:{inputTranscription:{text:right,finished:true}}}),locale).input,right)
   assert.match(coachLiveSessionLanguageInstruction(locale),/Only a new explicitly selected session changes it/)
  }
  for(const locale of ['en','es'])assert.equal(suspectSpokenLanguage('No.',locale),false)
  assert.equal(suspectSpokenLanguage('No.','ru','ru-RU'),true)
  assert.equal(suspectSpokenLanguage('Yes.','es','en-US'),true)
  assert.equal(suspectSpokenLanguage('7','ru'),false)
 })


test('Phase 0 only delivers a single verified invitation and acknowledgement, preserving an explicit choice',async()=>{
 const {createNativePhaseZeroSpeechGate}=await import('../lib/coaching/native-phase-zero-speech.mjs')
 const {resumeChoiceText,chooseResume,directResumeAcknowledgementText}=await import('../lib/coaching/native-resume-voice-choice.mjs')
 for(const locale of ['ru','en'])for(const coach of ['mira','harry','sofia','alex','merlin','genie','max','caesar']){
  for(const action of ['continue','restart']){
   const gate=createNativePhaseZeroSpeechGate()
   const invitation=resumeChoiceText(locale,coach,true,false,null)
   const ack=directResumeAcknowledgementText(locale,action)
   const phrase=locale==='ru'?(action==='restart'?'Да, давай заново.':'Давайте продолжим.'):(action==='restart'?'Yes, let’s start over.':'Continue please.')
   const send=(content,audio,opts={})=>gate.filter({content,audio},{locale,invitation,select:row=>chooseResume(row.text,locale,{humanSpeech:true}),now:1,...opts})
   const first=send({outputTranscription:{text:invitation}},['first'])
   assert.deepEqual(first.audio,[])
   assert.equal(first.content.outputTranscription,undefined)
   assert.deepEqual(send({turnComplete:true},['last']).audio,['first','last'])
   assert.deepEqual(send({turnComplete:true,outputTranscription:{text:invitation}},['repeat']).audio,[])
   const ambiguous=send({turnComplete:true,inputTranscription:{text:locale==='ru'?'Не знаю':'Not sure',finished:true},outputTranscription:{text:ack}},['false-ack'],{mode:'reply'})
   assert.equal(ambiguous.action,null);assert.deepEqual(ambiguous.audio,[])
   const duplicate=send({turnComplete:true,inputTranscription:{text:phrase,finished:true},outputTranscription:{text:ack+' '+invitation}},['duplicate'],{mode:'reply'})
   assert.equal(duplicate.action,action);assert.deepEqual(duplicate.audio,[])
   assert.equal(duplicate.content.outputTranscription,undefined)
   gate.retireInvitation()
   assert.deepEqual(send({turnComplete:true,outputTranscription:{text:invitation}},['late']).audio,[])
   assert.deepEqual(send({outputTranscription:{text:ack}},['buffer'],{mode:'ack',expectedAction:action}).audio,[])
   const blocked=send({turnComplete:true},['suppressed'],{mode:'ack',expectedAction:action,blocked:true})
   assert.deepEqual(blocked.audio,[])
   assert.equal(blocked.content.outputTranscription,undefined)
   assert.deepEqual(send({turnComplete:true,outputTranscription:{text:ack}},['ack'],{mode:'ack',expectedAction:action}).audio,['ack'])
   assert.deepEqual(send({turnComplete:true,outputTranscription:{text:ack}},['replay'],{mode:'ack',expectedAction:action}).audio,[])
   const sameTurn=createNativePhaseZeroSpeechGate()
   const native=sameTurn.filter({content:{turnComplete:true,inputTranscription:{text:phrase,finished:true},outputTranscription:{text:ack}},audio:['native']},{locale,mode:'reply',select:row=>chooseResume(row.text,locale,{humanSpeech:true}),now:1})
   assert.equal(native.action,action);assert.deepEqual(native.audio,['native'])
  }
 }
})

// Staged audition is an independent owner-only test; never public admission.
test('held Carmen, Cleopatra and Dion use exact source-owned voices only in staged audition',async()=>{
 const {readStagedCoachAuditionEntry,stagedCoachAuditionDescriptor,stagedCoachAuditionSetup,stagedCoachAuditionChoices}=await import('../lib/coaching/staged-coach-audition.mjs')
 const {COACH_MODULE_REGISTRY}=await import('../lib/coaching/coach-module-admission.mjs')
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 const {lockedCoachSessionVoice}=await import('../lib/coaching/gemini-voice-catalog.mjs')
 for(const [personaId,voiceName,presentationVersion,identity] of [['carmen','Despina','v15','vitality'],['cleopatra','Callirrhoe','v16','sovereignty'],['dion','Rasalgethi','v18','everyday vitality']]){
  if(COACH_MODULE_REGISTRY.isAdmitted(personaId))continue // already released: no staged audition
  assert.ok(!PUBLIC_COACH_PERSONA_IDS.includes(personaId))
  for(const locale of ['ru','en']){
   const entry={type:'hh_staged_coach_audition_enter',accountId:'owner',personaId,locale,adult:true,nonpersonalOnly:true,voiceConsent:true}
   assert.equal(lockedCoachSessionVoice(personaId,locale),null)
   assert.equal(stagedCoachAuditionDescriptor(personaId,locale).voiceName,voiceName)
   const selection=readStagedCoachAuditionEntry(JSON.stringify(entry),'owner')
   for(const patch of [{voiceConsent:false},{adult:false},{nonpersonalOnly:false},{locale:'es'},{accountId:'other'},{personaId:'caesar'},{personaId:'__proto__'},{personaId:'not-a-coach'},{voiceName:'Kore'}])assert.throws(()=>readStagedCoachAuditionEntry(JSON.stringify({...entry,...patch}),'owner'))
   assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,type:'hh_anti_stress_native_enter',courseSessionId:'acquaintance_public'}),'owner','acquaintance'))
   assert.throws(()=>stagedCoachAuditionSetup({...selection,voiceName:'Kore'}))
   const now=Date.now();let calls=0
   await assert.rejects(issueOwnerNativeDirectToken(project,selection,'acquaintance',now+180000,{now,fetcher:async()=>{throw Error('must not mint')}}))
   await assert.rejects(issueOwnerNativeDirectToken(project,selection,'acquaintance',now+180000,{now,stagedAudition:true,transcriptionVocabularyProfile:'hh-native-asr-vocabulary-v1',fetcher:async()=>{calls++;throw Error('unexpected provider')}}),/NATIVE_TOKEN_LOCAL_SETUP/)
   assert.equal(calls,0)
   const token=await issueOwnerNativeDirectToken(project,selection,'acquaintance',now+180000,{now,stagedAudition:true,fetcher:async(url,options)=>{
    calls++
    const body=JSON.parse(options.body),setup=body.bidiGenerateContentSetup
    assert.equal(body.uses,1);assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voiceName)
    assert.deepEqual(setup.tools,[]);assert.match(setup.systemInstruction.parts[0].text,new RegExp(identity,'i'))
    assert.match(setup.systemInstruction.parts[0].text,/49-skill profile/)
    assert.match(setup.systemInstruction.parts[0].text,/fictional|imaginary/i)
    assert.match(setup.systemInstruction.parts[0].text,/No personal protocol/)
    return {ok:true,json:async()=>({name:credential})}
   }})
   assert.equal(calls,1);assert.equal(token.voiceName,voiceName);assert.equal(token.voiceDelivery,null)
   assert.equal(token.audition.presentationVersion,presentationVersion);assert.equal(token.sessionSeconds,180)
   assert.equal(token.expressReview,undefined);assert.equal(token.transcriptionVocabularyProfile,undefined);assert.ok(!COACH_MODULE_REGISTRY.isAdmitted(personaId))
  }
 }
 assert.equal(stagedCoachAuditionDescriptor('mira','ru'),null)
 assert.equal(stagedCoachAuditionDescriptor('carmen','es'),null)
 assert.equal(stagedCoachAuditionDescriptor('dion','es'),null)
 assert.equal(stagedCoachAuditionDescriptor('caesar','ru'),null)
 assert.equal(stagedCoachAuditionDescriptor('__proto__','ru'),null)
 const {COACH_MODULE_PACKAGES}=await import('../lib/coaching/coach-modules/public-index.mjs')
 const {createCoachPackageIndex}=await import('../lib/coaching/coach-modules/package-contract.mjs')
 for(const locale of ['ru','en']){
  const expected=COACH_MODULE_PACKAGES.staged.filter(p=>p.ownerAudition===true&&!COACH_MODULE_REGISTRY.isAdmitted(p.id)&&p.admission.voices[locale]).map(p=>p.id)
  assert.deepEqual(stagedCoachAuditionChoices(locale).map(row=>row.personaId),expected)
 }
 assert.deepEqual(stagedCoachAuditionChoices('es'),[])
 const dion=COACH_MODULE_PACKAGES.get('dion')
 assert.throws(()=>createCoachPackageIndex(COACH_MODULE_PACKAGES.all.map(p=>p===dion?{...p,ownerAudition:'true'}:p)),/OWNER_AUDITION_INVALID/)
 assert.throws(()=>createCoachPackageIndex(COACH_MODULE_PACKAGES.all.map(p=>p.id==='caesar'?{...p,ownerAudition:true}:p)),/OWNER_AUDITION_INVALID/)
 assert.ok(Object.values(dion.admission.gates).every(v=>v===false))
})
test('staged audition route uses verified owner, exact mode and existing reservation',()=>{
 const route=readFileSync(new URL('../app/api/app/my-coach/native-live-token/route.js',import.meta.url),'utf8')
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 assert.match(route,/verifiedCoachingQuotaOwner\(actor\)/)
 assert.match(route,/search==='\?mode=coach-audition'/)
 assert.match(server,/const quotaOwner=verifiedCoachingQuotaOwner\(actor\)/)
 assert.match(server,/if\(\(audition\|\|serverOwned\)&&!quotaOwner\)throw new AppError\('NATIVE_TOKEN_OWNER_REQUIRED',403\)[\s\S]*?nativeCoachAccessReason\(config,actor,program\)[\s\S]*?readStagedCoachAuditionEntry\(JSON.stringify\(body\)/)
 assert.match(server,/if\(quotaOwner&&!audition&&process.env.HH_SIMLI_OWNER_DIALOGUE_PILOT/)
 assert.match(server,/const expressReview=!quotaOwner\|\|audition\?null:issueExpressReviewGrant/)
 assert.match(server,/if\(!audition\)\{/)
 assert.match(server,/audition\?null:issueExpressReviewGrant/)
 assert.match(server,/await reserve\(config,actor,project,program,transportSeconds\)/)
})


test('direct staged audition route preserves exact selected coach and owner boundary',async()=>{
 const {readStagedAuditionQuery,selectStagedAuditionPersona,stagedAuditionHref}=await import('../lib/coaching/staged-audition-navigation.mjs')
 const choices=['carmen','cleopatra','dion'].map(personaId=>({personaId}))
 for(const locale of ['ru','en']){
  assert.deepEqual(readStagedAuditionQuery({audition:'1'},locale),{personaId:null})
  for(const {personaId} of choices){
   assert.deepEqual(readStagedAuditionQuery({audition:'1',coach:personaId},locale),{personaId})
   assert.equal(selectStagedAuditionPersona(choices,personaId),personaId)
   assert.equal(stagedAuditionHref(locale,personaId),'/'+locale+'/coaching/sessions?audition=1&coach='+personaId)
  }
 }
 for(const query of [{audition:'0'},{audition:['1']},{audition:'1',coach:['dion']},{audition:'1',coach:'__proto__'},{audition:'1',coach:'constructor'},{audition:'1',coach:''},{audition:'1',coach:'dion',goalCourse:'x'}])assert.equal(readStagedAuditionQuery(query,'ru'),null)
 assert.equal(readStagedAuditionQuery({audition:'1'},'es'),null)
 assert.equal(selectStagedAuditionPersona(choices,'diana'),null)
 assert.equal(selectStagedAuditionPersona(choices,null),'carmen')
 assert.equal(selectStagedAuditionPersona([],'carmen'),null)
 assert.equal(stagedAuditionHref('es','carmen'),null)
 const page=readFileSync(new URL('../app/[locale]/coaching/sessions/page.jsx',import.meta.url),'utf8')
 const card=readFileSync(new URL('../components/my-coach-editorial-card.jsx',import.meta.url),'utf8')
 const audition=readFileSync(new URL('../components/staged-coach-audition.jsx',import.meta.url),'utf8')
 assert.ok(page.includes('stagedCoachAuditionDescriptor(audition.personaId,locale)'))
 assert.ok(page.includes('initialPersonaId={audition.personaId}'))
 assert.ok(card.includes('data?.accountId&&selectStagedAuditionPersona'))
 assert.ok(audition.includes('selectStagedAuditionPersona(choices,initialPersonaId)'))
 assert.ok(audition.includes('if(!consent||!selected||active.current)return'))
})


test('session language rejects untagged foreign Latin captions before UI and protocol (owner EN regression)',async()=>{
 const {suspectSpokenLanguage}=await import('../lib/coaching/coach-speech-evidence.mjs')
 const examples=[
 [
  "en",
  "Natürlich. Nicht wirklich.",
  true
 ],
 [
  "en",
  "Nicht wirklich.",
  true
 ],
 [
  "en",
  "Natürlich.",
  true
 ],
 [
  "en",
  "Ich bin müde.",
  true
 ],
 [
  "en",
  "Je suis vraiment fatigué.",
  true
 ],
 [
  "en",
  "No tengo ganas, estoy cansado.",
  true
 ],
 [
  "en",
  "Non proprio.",
  true
 ],
 [
  "en",
  "Não sei.",
  true
 ],
 [
  "en",
  "Niet echt.",
  true
 ],
 [
  "es",
  "Natürlich. Nicht wirklich.",
  true
 ],
 [
  "es",
  "Not really.",
  true
 ],
 [
  "es",
  "I feel really tired.",
  true
 ],
 [
  "es",
  "Je suis vraiment fatigué.",
  true
 ],
 [
  "ru",
  "Natürlich. Nicht wirklich.",
  true
 ],
 [
  "ru",
  "No.",
  true
 ],
 [
  "en",
  "Hello.",
  false
 ],
 [
  "en",
  "Not really.",
  false
 ],
 [
  "en",
  "Of course. Not really.",
  false
 ],
 [
  "en",
  "No.",
  false
 ],
 [
  "en",
  "I am thinking of my friend Wolfgang.",
  false
 ],
 [
  "en",
  "I work with Иван",
  false
 ],
 [
  "en",
  "I feel déjà vu.",
  false
 ],
 [
  "en",
  "7",
  false
 ],
 [
  "es",
  "No.",
  false
 ],
 [
  "es",
  "No realmente.",
  false
 ],
 [
  "es",
  "Estoy muy cansado.",
  false
 ],
 [
  "es",
  "Hablo con Ivan.",
  false
 ],
 [
  "es",
  "Gracias.",
  false
 ],
 [
  "ru",
  "Мне тяжело говорить с John",
  false
 ],
 [
  "ru",
  "Да, J’ai un",
  false
 ],
 [
  "ru",
  "7",
  false
 ]
]
 for(const [locale,text,rejected] of examples){
  assert.equal(suspectSpokenLanguage(text,locale),rejected,locale+': '+text)
  const caption={text,finished:true}
  const content={inputTranscription:caption}
  assert.deepEqual(filterGeminiSessionInput(content,locale,{markRejected:true}),rejected?{inputRejected:true}:content)
  const packet=readGeminiLiveServerMessage(JSON.stringify({serverContent:content}),locale)
  assert.equal(packet.inputRejected,rejected)
  assert.equal(packet.input,rejected?null:text)
  assert.deepEqual(filterGeminiSessionInput({interimInputTranscription:{text}},locale,{markRejected:true}),rejected?{}:{interimInputTranscription:{text}})
 }
 assert.equal(suspectSpokenLanguage('I feel tired','en','de-DE'),true)
 assert.equal(suspectSpokenLanguage('Natürlich. Nicht wirklich.','en','en-US'),true)
 assert.equal(suspectSpokenLanguage('No.','es','en-US'),true)
})
