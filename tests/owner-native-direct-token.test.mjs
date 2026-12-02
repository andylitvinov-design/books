import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
import {geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiLiveSocketUrl,readGeminiLiveServerMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {readAntiStressNativeEntry} from '../lib/coaching/anti-stress-free-native.mjs'
const project={apiKey:'AIza'+ 'f'.repeat(36),model:'gemini-3.1-flash-live-preview'}
const credential='auth_tokens/fixture-only-token'
const samples=[['anti-stress','anti_stress_mini',180],['acquaintance','acquaintance_public',180],['clarity','clarity_day_1',1200],['clarity','clarity_day_2',1200],['clarity','clarity_day_3',1200]]
for(const [program,courseSessionId,seconds] of samples)test('direct owner Gemini '+program+' '+courseSessionId+' locks the November transport and actual expiry',async()=>{
 const entry={type:'hh_anti_stress_native_enter',accountId:'owner',personaId:'merlin',locale:'en',courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true}
 const selection=readAntiStressNativeEntry(JSON.stringify(entry),'owner',program)
 const now=Date.now();let called=0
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
  assert.deepEqual(setup.inputAudioTranscription,{})
  assert.deepEqual(setup.outputAudioTranscription,{})
  assert.deepEqual(setup.tools,[])
  assert.match(setup.systemInstruction.parts[0].text,/nonpersonal|nonclinical/)
  assert.ok(!JSON.stringify(body).includes(project.apiKey))
  assert.ok(body.fieldMask.includes('systemInstruction'))
  assert.ok(body.fieldMask.includes('tools'))
  assert.equal(Boolean(setup.sessionResumption),program==='clarity')
  return {ok:true,json:async()=>({name:credential})}
 }})
 assert.equal(called,1)
 assert.equal(token.token,credential)
 assert.ok(!JSON.stringify(token).includes(project.apiKey))
 assert.match(geminiLiveSocketUrl(token.token),/BidiGenerateContentConstrained\?access_token=/)
 const {setup}=geminiOwnerPracticeSetup(token.model,token.voiceName,'en',program)
 assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
 assert.deepEqual(setup.inputAudioTranscription,{})
 assert.deepEqual(setup.outputAudioTranscription,{})
 assert.equal(geminiOwnerPracticeWindow(program),seconds)
 if(program==='clarity')assert.deepEqual(geminiOwnerPracticeSetup(token.model,token.voiceName,'en',program,'fixture-resume').setup.sessionResumption,{handle:'fixture-resume'})
 for(const key of ['adult','nonpersonalOnly','voiceConsent'])assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,[key]:false}),'owner',program))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,accountId:'other'}),'owner',program))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify({...entry,history:['private']}),'owner',program))
})
test('provider refusal is classified; ambiguous errors never authorize a refund or retry',async()=>{
 const selection={personaId:'merlin',locale:'en',courseSessionId:'anti_stress_mini'}
 for(const [status,code] of [[400,'NATIVE_TOKEN_SETUP'],[403,'NATIVE_TOKEN_AUTH'],[404,'NATIVE_TOKEN_MODEL'],[429,'NATIVE_TOKEN_QUOTA'],[503,'NATIVE_TOKEN_UNAVAILABLE']]){
  let calls=0
  await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+160000,{fetcher:async()=>{calls++;return {status,ok:false}}}),error=>error.message===code&&Boolean(error.definitive)===(status<500))
  assert.equal(calls,1)
 }
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+160000,{fetcher:async()=>{throw Error('network')}}),error=>error.message==='NATIVE_TOKEN_NETWORK'&&!error.definitive)
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+160000,{fetcher:async()=>({ok:true,json:async()=>({name:project.apiKey})})}),/NATIVE_TOKEN_INVALID/)
 let calls=0
 await assert.rejects(issueOwnerNativeDirectToken(project,selection,'anti-stress',Date.now()+181000,{fetcher:async()=>{calls++}}),/NATIVE_TOKEN_UNAVAILABLE/)
 assert.equal(calls,0)
})
test('direct socket retains actual binary audio and transcript parsing',()=>{
 const bytes=new TextEncoder().encode(JSON.stringify({setupComplete:{},serverContent:{inputTranscription:{text:'hello'},outputTranscription:{text:'hi'},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAAA'}}]}}}))
 const frame=readGeminiLiveServerMessage(bytes.buffer)
 assert.equal(frame.setupComplete,true);assert.equal(frame.input,'hello');assert.equal(frame.output,'hi');assert.deepEqual(frame.audio,['AAAA'])
})
test('private ordinary mint stays closed; new owner direct route uses same-origin, ledger and exact consent',()=>{
 const source=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const legacy=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8')
 assert.match(legacy,/const eligibleTrainingEntry=false/)
 for(const word of ['requireSameOrigin(request,config)','practitionerEmailAllowed(actor)','readAntiStressNativeEntry','consumeNativeOwnerDirectAdmission','reserveTrustedFreeCoachingTime','lockCourseOwner','directCoachingWindowActive','quota.attempts','quota.successful'])assert.ok(source.includes(word),word)
 assert.doesNotMatch(source,/clarityNativeProtocolIds|authorizedCoachNativeFreeProject|googleFreeProjectReader/)
 assert.match(panel,/new WebSocket\(geminiLiveSocketUrl\(r.token.token\)\)/)
 assert.match(panel,/socket.binaryType='arraybuffer'/)
 assert.match(panel,/getUserMedia/)
 assert.match(panel,/data-coach-live-transcript/)
 assert.match(panel,/MyCoachMotionMedia/)
 assert.match(panel,/if\(!current\(\)\|\|!r.ready/)
 assert.doesNotMatch(panel,/localStorage|sessionStorage|live-checkpoint|hh_anti_stress_native_ready|new WebSocket\(url\)/)
})
