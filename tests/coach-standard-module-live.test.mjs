import test from 'node:test'
import assert from 'node:assert/strict'
import {STANDARD_SCENARIO_TOPICS} from '../lib/coaching/standard-scenario-public.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry-public.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachModuleVoiceLocaleAllowed} from '../lib/coaching/coach-module-admission.mjs'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'
import {EventEmitter} from 'node:events'
import {authoredStandardScenarioTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {attachAntiStressNative,ANTI_STRESS_NATIVE_MODEL} from '../lib/coaching/anti-stress-free-native.mjs'
import {standardModuleLiveSetup,readStandardModuleEntry,standardModuleProviderPacket,standardModuleTextPacket,STANDARD_MODULE_SEGMENT_SECONDS,STANDARD_MODULE_LIVE_SECONDS} from '../lib/coaching/standard-module-live.mjs'
const actor={id:'a',claims:{session_id:'s'}}
const key=Buffer.alloc(32,7)
const protocolId='01234567-1234-4123-8123-123456789abc',sessionId='01234567-1234-4123-8123-123456789abd'
function entry(personaId,locale,courseSessionId){
 const courseScenarioVersion=thematicScenarioVersion(courseSessionId)
 const scope={personaId,courseSessionId,courseScenarioVersion,protocolId,sessionId,mode:'start'}
 const {challenge}=prepareDirectCoachRecovery(scope,{actor,key})
 const recoveryProof=confirmDirectCoachRecovery(scope,challenge,{actor,key,confirmed:true})
 return {type:'hh_standard_module_enter',accountId:actor.id,personaId,locale,courseSessionId,courseScenarioVersion,templateVersion:'published-template',protocolId,sessionId,recoveryProof,adult:true,nonpersonalOnly:true,voiceConsent:true,trainingUseConsent:true}
}
test('all published scenarios derive exact entry across admitted coach voices, reject missing consent, bad version, foreign scope and injected data',()=>{
 let accepted=0
 for(const {id} of STANDARD_SCENARIO_TOPICS)for(const persona of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es']){
  const row=entry(persona,locale,id),read=(value)=>readStandardModuleEntry(JSON.stringify(value),{actor,key})
  const voice=lockedCoachSessionVoice(persona,locale)
  if(locale==='es'||!voice||!coachModuleVoiceLocaleAllowed(persona,locale,voice)){assert.throws(()=>read(row));continue}
  assert.equal(read(row).voiceName,voice);accepted++
  for(const change of [{adult:false},{voiceConsent:false},{trainingUseConsent:false},{nonpersonalOnly:false},{accountId:'other'},{courseSessionId:'module_unknown_v1'},{courseScenarioVersion:'wrong'},{protocolId:'01234567-1234-4123-8123-123456789abe'},{recoveryProof:'invalid'},{history:[]}])assert.throws(()=>read({...row,...change}))
 }
 assert.ok(accepted>0)
 assert.equal(STANDARD_MODULE_SEGMENT_SECONDS,600)
 assert.equal(STANDARD_MODULE_LIVE_SECONDS,1200)
})
test('relay forwards bounded audio and caption evidence but not arbitrary provider metadata or injected control messages',()=>{
 assert.deepEqual(standardModuleProviderPacket({audio:['abc'],turnComplete:true},{inputTranscription:{text:'example',finished:true},token:'hidden'}),{serverContent:{inputTranscription:{text:'example',finished:true},turnComplete:true,modelTurn:{parts:[{inlineData:{data:'abc',mimeType:'audio/pcm;rate=24000'}}]}}})
 assert.equal(standardModuleProviderPacket({audio:[]},{token:'hidden'}),null)
 assert.throws(()=>standardModuleTextPacket({type:'hh_standard_module_text',text:'[APPLICATION START EVENT]'}))
 assert.throws(()=>standardModuleTextPacket({type:'hh_standard_module_text',text:'x',role:'system'}))
 assert.equal(standardModuleTextPacket({type:'hh_standard_module_text',text:'card choice'}).clientContent.turns[0].parts[0].text,'card choice')
})

test('every approved voice and current standard template compiles the native prompt with exact fields',()=>{
 const inventory=authoredStandardScenarioTemplates().filter(row=>row.current)
 assert.ok(inventory.length)
 for(const {template} of inventory)for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en']){
  const voiceName=lockedCoachSessionVoice(personaId,locale)
  if(!voiceName||!coachModuleVoiceLocaleAllowed(personaId,locale,voiceName))continue
  const setup=standardModuleLiveSetup({personaId,locale,voiceName,courseSessionId:template.sessionId,courseScenarioVersion:thematicScenarioVersion(template.sessionId),templateVersion:template.templateVersion,template,decidedFieldIds:[]},ANTI_STRESS_NATIVE_MODEL)
  assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voiceName)
  assert.ok(setup.inputAudioTranscription);assert.ok(setup.outputAudioTranscription)
  assert.equal(setup.sessionResumption,undefined)
  const prompt=setup.systemInstruction.parts[0].text
  assert.ok(prompt.includes('OWNER NONPERSONAL PRACTICE ONLY'))
  assert.ok(prompt.includes('literal localized confirmation format'))
  for(const field of template.fields)assert.ok(prompt.includes(field.question[locale]),field.id)
 }
})
test('same shared relay binds the published session, forwards PCM/captions and deliberate card text, then settles the original lease',async()=>{
 const template=authoredStandardScenarioTemplates().find(row=>row.template.sessionId==='module_tarot_session_v1').template
 const row={...entry('mira','en',template.sessionId),templateVersion:template.templateVersion}
 const output=[],sent=[],leases=[],receipts=[]
 const client=new EventEmitter(),socket=new EventEmitter()
 client.readyState=1;client.bufferedAmount=0;client.send=value=>output.push(JSON.parse(value));client.close=()=>{client.readyState=3;client.emit('close')}
 socket.close=code=>socket.emit('close',code)
 const now=1000000
 const relay=attachAntiStressNative(client,{owner:actor.id,program:'standard',
  readStandard:frame=>({...readStandardModuleEntry(frame,{actor,key}),template,decidedFieldIds:[]}),
  verifyProject:async()=>({model:ANTI_STRESS_NATIVE_MODEL,apiKey:'mock'}),attempt:async()=>{},delivered:async()=>{},
  reserve:async request=>{leases.push(request);return {startedAtMs:now,expiresAtMs:now+612000,admissionExpiresAtMs:now+30000,reservedSeconds:request.maxSeconds}},
  settle:async(binding,receipt)=>{receipts.push(receipt);return true},
  openProvider:()=>({socket,send:value=>sent.push(value),close:()=>{}}),uuid:()=>{throw Error('must use exact protocol ID')},
  deadlineAt:now+612000,now:()=>now,schedule:()=>1,cancel:()=>{}})
 client.emit('message',JSON.stringify(row))
 await relay.settled()
 assert.equal(leases.length,1);assert.equal(leases[0].protocolId,protocolId);assert.equal(leases[0].maxSeconds,600)
 socket.emit('open');assert.ok(sent[0]?.setup?.systemInstruction)
 socket.emit('message',JSON.stringify({setupComplete:{}}));await relay.settled()
 assert.equal(output[0]?.type,'hh_anti_stress_native_ready')
 assert.equal(sent.length,2)
 socket.emit('message',JSON.stringify({serverContent:{inputTranscription:{text:'A fictional question',finished:false}}}))
 assert.equal(output.at(-1)?.packet.serverContent.inputTranscription.finished,false)
 socket.emit('message',JSON.stringify({serverContent:{inputTranscription:{finished:true}}}))
 assert.deepEqual(output.at(-1)?.packet,{serverContent:{inputTranscription:{finished:true}}})
 const captions={inputTranscription:{text:'A fictional question',finished:true},outputTranscription:{text:'Choose a card'},modelTurn:{parts:[{inlineData:{data:'AAAA',mimeType:'audio/pcm;rate=24000'}}]},turnComplete:true}
 socket.emit('message',JSON.stringify({serverContent:captions}))
 assert.equal(output.at(-1)?.type,'hh_standard_module_provider')
 assert.equal(output.at(-1)?.packet.serverContent.inputTranscription.text,'A fictional question')
 assert.equal(output.at(-1)?.packet.serverContent.modelTurn.parts[0].inlineData.data,'AAAA')
 client.emit('message',JSON.stringify({type:'hh_standard_module_text',text:'I choose the Sun in the first position.'}))
 assert.equal(sent.at(-1)?.clientContent.turns[0].parts[0].text,'I choose the Sun in the first position.')
 client.emit('message',JSON.stringify({type:'hh_anti_stress_native_stop'}))
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(receipts.length,1);assert.equal(receipts[0].elapsedMs,0)
 assert.equal(output.at(-1)?.type,'hh_anti_stress_native_end');assert.equal(output.at(-1)?.verified,true)
})


test('restored standard voice requires the exact stored decision and signed same-draft recovery scope',()=>{
 const fresh=entry('mira','en','module_tarot_session_v1')
 const decision='server-owned-recovery-decision'
 for(const mode of ['continue','restart']){
  const scope={personaId:fresh.personaId,courseSessionId:fresh.courseSessionId,courseScenarioVersion:fresh.courseScenarioVersion,protocolId,sessionId,draftId:protocolId,mode}
  const {challenge}=prepareDirectCoachRecovery(scope,{actor,key,decision})
  const recoveryProof=confirmDirectCoachRecovery(scope,challenge,{actor,key,decision,confirmed:true})
  const restored={...fresh,draftId:protocolId,recoveryMode:mode,recoveryProof}
  const read=(row,stored=decision)=>readStandardModuleEntry(JSON.stringify(row),{actor,key,decision:stored})
  assert.equal(read(restored).recoveryMode,mode)
  assert.throws(()=>read(restored,null));assert.throws(()=>read(restored,'different decision'))
  for(const bad of [{recoveryProof:fresh.recoveryProof},{draftId:sessionId},{recoveryMode:mode==='continue'?'restart':'continue'},{history:['private']},{nonpersonalOnly:false},{sessionId:protocolId}])assert.throws(()=>read({...restored,...bad}))
  const {draftId,recoveryMode,...downgrade}=restored
  assert.throws(()=>readStandardModuleEntry(JSON.stringify(downgrade),{actor,key}))
 }
})

test('standard server distinguishes the provider lease deadline from an upstream loss',async()=>{
 const template=authoredStandardScenarioTemplates().find(row=>row.template.sessionId==='module_tarot_session_v1').template
 const row={...entry('mira','en',template.sessionId),templateVersion:template.templateVersion}
 for(const mode of ['deadline','provider-drop']){
  const output=[],receipts=[],client=new EventEmitter(),socket=new EventEmitter()
  let time=1000000,timer
  client.readyState=1;client.bufferedAmount=0;client.send=value=>output.push(JSON.parse(value))
  client.close=()=>{client.readyState=3;client.emit('close')}
  socket.close=code=>socket.emit('close',code)
  const relay=attachAntiStressNative(client,{owner:actor.id,program:'standard',
   readStandard:frame=>({...readStandardModuleEntry(frame,{actor,key}),template,decidedFieldIds:[]}),
   verifyProject:async()=>({model:ANTI_STRESS_NATIVE_MODEL,apiKey:'fake'}),attempt:async()=>{},delivered:async()=>{},
   reserve:async req=>({startedAtMs:time,expiresAtMs:time+612000,admissionExpiresAtMs:time+30000,reservedSeconds:req.maxSeconds}),
   settle:async(_,receipt)=>{receipts.push(receipt);return Boolean(receipt)},
   openProvider:()=>({socket,send:()=>{},close:()=>{}}),uuid:()=>assert.fail('unexpected protocol'),
   deadlineAt:time+612000,now:()=>time,schedule:(fn,ms)=>(timer={fn,ms}),cancel:()=>{}})
  client.emit('message',JSON.stringify(row));await relay.settled();socket.emit('open')
  socket.emit('message',JSON.stringify({setupComplete:{}}));await relay.settled()
  if(mode==='deadline'){time+=timer.ms;timer.fn()}else socket.emit('close',1006)
  await new Promise(resolve=>setImmediate(resolve))
  if(mode==='provider-drop')assert.deepEqual(output.at(-2),{type:'hh_anti_stress_native_error',reason:'provider_disconnected'})
  assert.equal(receipts.length,1)
  assert.equal(receipts[0]?.elapsedMs,mode==='deadline'?600000:undefined)
  assert.deepEqual(output.at(-1),{type:'hh_anti_stress_native_end',verified:mode==='deadline',...(mode==='deadline'?{reason:'time_limit'}:{})})
 }
})

test('standard relay returns a fixed admission failure before opening Gemini and does not echo internal error details',async()=>{
 const client=new EventEmitter(),output=[]
 client.readyState=1;client.bufferedAmount=0;client.send=value=>output.push(JSON.parse(value))
 client.close=()=>{client.readyState=3;client.emit('close')}
 const forbidden=()=>assert.fail('Denied entry cannot allocate time, record usage or open Gemini')
 const relay=attachAntiStressNative(client,{owner:actor.id,program:'standard',
  readStandard:async()=>{throw Error('internal recovery detail')},
  verifyProject:forbidden,attempt:forbidden,delivered:forbidden,
  reserve:forbidden,settle:forbidden,openProvider:forbidden,uuid:forbidden,
  deadlineAt:1612000,now:()=>1000000,schedule:()=>1,cancel:()=>{}})
 client.emit('message',JSON.stringify(entry('carmen','en','module_tarot_session_v1')))
 await relay.settled()
 assert.deepEqual(output,[{type:'hh_anti_stress_native_error',reason:'session_not_admitted'}])
 assert.equal(client.readyState,3)
})

test('standard speech relay retains an empty upstream finalization marker for its own buffered ASR',async()=>{
 const {readGeminiLiveServerMessage}=await import('../lib/coaching/gemini-live-transport.mjs')
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 for(const [locale,text] of [['ru','Ну давай'],['en','Yes please']]){
  const observed=createAntiStressObservedTranscript()
  const upstream=[{inputTranscription:{text,finished:false}},{inputTranscription:{finished:true,unexpected:'never forward'}},{turnComplete:true}]
  let at=0,rows=[]
  for(const content of upstream){
   const event=readGeminiLiveServerMessage(JSON.stringify({serverContent:content}),locale)
   const packet=standardModuleProviderPacket(event,content)
   assert.ok(packet,'missing event '+JSON.stringify(content))
   assert.ok(!JSON.stringify(packet).includes('unexpected'))
   const frame=readGeminiLiveServerMessage(JSON.stringify(packet),locale)
   if(at===1)assert.equal(frame.inputFinished,true)
   rows=observed.observe(packet.serverContent,++at)
  }
  assert.deepEqual(rows,[{role:'client',text,atMs:3}])
 }
})
test('standard relay preserves marker-only unfinished state and does not expose rejected input text',()=>{
 const packet=standardModuleProviderPacket({audio:[]},{inputTranscription:{finished:false}})
 assert.deepEqual(packet,{serverContent:{inputTranscription:{finished:false}}})
 const reject=standardModuleProviderPacket({audio:[],inputRejected:true,turnComplete:true},{inputTranscription:{text:'invalid caption',finished:true},interimInputTranscription:{text:'invalid hypothesis'},outputTranscription:{text:'Please try again'}})
 assert.deepEqual(reject,{serverContent:{outputTranscription:{text:'Please try again'},inputRejected:true,turnComplete:true}})
 // A separate interim hypothesis remains only a preview, not a final answer.
 assert.equal(standardModuleProviderPacket({audio:[]},{interimInputTranscription:{finished:true}}),null)
 assert.equal(standardModuleProviderPacket({audio:[]},{inputTranscription:{finished:true,text:{injected:true}}}),null)
})

test('integrated browser and server relay retain two real-format synthetic mic turns for each registered standard topic and every admitted public coach',async()=>{
 const {connectSmartStartRelay}=await import('../lib/coaching/smart-start-browser-relay.mjs')
 const {readGeminiLiveServerMessage,geminiLivePcmMessage}=await import('../lib/coaching/gemini-live-transport.mjs')
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 let exercised=0
 for(const {id:selected} of STANDARD_SCENARIO_TOPICS)for(const persona of new Set([...PUBLIC_COACH_PERSONA_IDS,'diana']))for(const locale of ['ru','en']){
  const voice=lockedCoachSessionVoice(persona,locale)
  if(!voice||!coachModuleVoiceLocaleAllowed(persona,locale,voice)){assert.equal(persona,'diana');continue}
  const template=authoredStandardScenarioTemplates().find(row=>row.template.sessionId===selected).template
  const row={...entry(persona,locale,selected),templateVersion:template.templateVersion}
  const state={browser:null},sent=[],receipts=[],outcomes=[],observed=createAntiStressObservedTranscript(),captured=[]
  const client=new EventEmitter(),socket=new EventEmitter()
  let now=1000000,ready=0
  client.readyState=1;client.bufferedAmount=0;client.send=packet=>state.browser.onmessage({data:packet})
  client.close=()=>{client.readyState=3;client.emit('close')}
  socket.close=code=>socket.emit('close',code)
  class Browser {
   constructor(){state.browser=this;this.readyState=1;this.bufferedAmount=0}
   send(frame){client.emit('message',frame)}
   close(){this.readyState=3}
  }
  const server=attachAntiStressNative(client,{owner:actor.id,program:'standard',
   readStandard:frame=>({...readStandardModuleEntry(frame,{actor,key}),template,decidedFieldIds:[]}),
   verifyProject:async()=>({model:ANTI_STRESS_NATIVE_MODEL,apiKey:'mock'}),attempt:async()=>{},delivered:async()=>{},
   reserve:async req=>({startedAtMs:now,expiresAtMs:now+612000,admissionExpiresAtMs:now+30000,reservedSeconds:req.maxSeconds}),
   settle:async(_,receipt)=>{receipts.push(receipt);return true},
   openProvider:()=>({socket,send:packet=>sent.push(packet),close:()=>{}}),uuid:()=>assert.fail('unexpected fresh identity'),
   deadlineAt:now+612000,now:()=>now,schedule:()=>1,cancel:()=>{}})
  const browser=connectSmartStartRelay({mode:'standard',entry:row,Socket:Browser,location:{href:'https://test.local/'},onReady:()=>ready++,onClosing(){},onClosed:r=>outcomes.push(r),
   onProvider:packet=>{const frame=readGeminiLiveServerMessage(packet,locale)
    if(frame.audio.length)assert.equal(frame.audio.length,1)
    captured.push(...observed.observe(JSON.parse(packet).serverContent,++now))
   }})
  state.browser.onopen();await server.settled();socket.emit('open')
  socket.emit('message',JSON.stringify({setupComplete:{}}));await server.settled()
  assert.equal(ready,1);assert.equal(sent[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
  for(const [i,data] of [[1,'AQACAA=='],[2,'AwAEAA==']]){
   const mic=geminiLivePcmMessage(new Uint8Array([i,0,i+1,0]))
   assert.equal(browser.sendAudio(mic),true);assert.deepEqual(sent.at(-1),mic)
   const text=locale==='ru'?'Пример '+i:'Example '+i
   const reply=locale==='ru'?'Ответ '+i:'Reply '+i
   socket.emit('message',JSON.stringify({serverContent:{inputTranscription:{text,finished:false}}}))
   socket.emit('message',JSON.stringify({serverContent:{inputTranscription:{finished:true}}}))
   socket.emit('message',JSON.stringify({serverContent:{outputTranscription:{text:reply},modelTurn:{parts:[{inlineData:{data,mimeType:'audio/pcm;rate=24000'}}]},turnComplete:true}}))
   assert.deepEqual(captured.slice(-2).map(t=>[t.role,t.text]),[['client',text],['coach',reply]])
  }
  assert.equal(browser.finish(),true);await new Promise(resolve=>setImmediate(resolve))
  assert.equal(receipts.length,1);assert.deepEqual(outcomes,[{terminalVerified:true,status:'closed',reason:null}])
  exercised++
 }
 assert.equal(exercised,STANDARD_SCENARIO_TOPICS.length*PUBLIC_COACH_PERSONA_IDS.length*2)
})
