import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {EventEmitter} from 'node:events'
import {smartStartLiveDirector,smartStartEntry} from '../lib/coaching/smart-start-live.mjs'
import {smartStartCatalog,smartStartOpeningProfile,smartStartIntroduction,smartStartSuggestion} from '../lib/coaching/smart-start-guide.mjs'
import {SMART_START_DESCRIPTOR as scenario,smartStartCopy} from '../lib/coaching/scenario-modules/smart-start.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'
import {ANTI_STRESS_NATIVE_MODEL as model,attachAntiStressNative,readAntiStressNativeEntry} from '../lib/coaching/anti-stress-free-native.mjs'
import {geminiLivePcmMessage,readGeminiLiveServerMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {inspectCoachLivePrompt} from '../lib/coaching/coach-live-prompt.mjs'
import {connectSmartStartRelay} from '../lib/coaching/smart-start-browser-relay.mjs'
function fixture(personaId='mira',locale='ru'){
 const auth={actor:{id:randomUUID(),claims:{session_id:randomUUID()}},key:randomUUID()}
 const sessionId=randomUUID()
 const scope={sessionId,personaId,courseSessionId:scenario.id,courseScenarioVersion:scenario.release}
 const {challenge}=prepareDirectCoachRecovery(scope,auth)
 const recoveryProof=confirmDirectCoachRecovery(scope,challenge,{...auth,confirmed:true})
 const entry={sessionId,personaId,locale,type:'hh_smart_start_enter',accountId:auth.actor.id,courseSessionId:scenario.id,
  scenarioReleaseId:scenario.release,recoveryProof,voiceConsent:true,adult:true,nonpersonalOnly:true,trainingUseConsent:true}
 return {entry,auth,select:changes=>smartStartEntry(JSON.stringify({...entry,...changes}),auth)}
}
test('Smart Start pins owner, release, consent and fresh S00 before admission, separate from any ordinary token',()=>{
 const {entry,select,auth}=fixture()
 assert.equal(select().courseSessionId,scenario.id)
 const limited=smartStartLiveDirector(select({omitLife:true}),model)
 assert.ok(!limited.setup.tools[0].functionDeclarations[0].parameters.properties.choice.enum.includes('life-coaching'))
 assert.equal(limited.handle({name:'show_session_choice',args:{choice:'life-coaching'}},true).choice,null)
 assert.throws(()=>select({omitLife:false}))
 for(const changes of [{adult:false},{voiceConsent:false},{nonpersonalOnly:false},{trainingUseConsent:false},
   {locale:'es'},{personaId:'max'},{sessionId:randomUUID()},{courseSessionId:'acquaintance_public'},
   {scenarioReleaseId:'v0'},{accountId:randomUUID()},{history:[]},{recoveryProof:'x'},{price:0},{tree:{}}])assert.throws(()=>select(changes))
 assert.throws(()=>smartStartEntry(JSON.stringify(entry),{...auth,actor:{...auth.actor,claims:{session_id:randomUUID()}}}))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(entry),auth.actor.id,'acquaintance'))
})
test('every eligible coach receives the actual localized tree and only open card keys, no private context',()=>{
 for(const locale of ['en','ru'])for(const id of PUBLIC_COACH_PERSONA_IDS){
  const {entry,select}=fixture(id,locale)
  const {setup,handle}=smartStartLiveDirector(select(),model)
  const prompt=setup.systemInstruction.parts[0].text
  assert.equal(inspectCoachLivePrompt(prompt).sectionCount,9)
  const profile=smartStartOpeningProfile(locale,id)
  assert.ok(profile.name&&profile.approach,id+' '+locale)
  assert.ok(prompt.includes('PUBLIC COACH PROFILE FOR INTRODUCTION:')&&prompt.includes(profile.name)&&prompt.includes(profile.approach))
  assert.ok(prompt.includes('then ask exactly: '+smartStartCopy(locale).intent)&&prompt.includes('Do not repeat the introduction on later turns'))
  assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,lockedCoachSessionVoice(id,locale))
  assert.equal(setup.inputAudioTranscription,undefined)
  assert.equal(setup.outputAudioTranscription,undefined)
  assert.equal(setup.sessionResumption,undefined)
  for(const secret of [entry.sessionId,entry.accountId,entry.recoveryProof,'?coach=','https://'])assert.equal(prompt.includes(secret),false)
  const {choices,tree}=smartStartCatalog(locale,id,null,{nativeOwner:true})
  for(const group of tree)for(const program of group.programs){
   assert.ok(prompt.includes(group.title)&&prompt.includes(program.title)&&prompt.includes(program.description))
   for(const section of program.sections)for(const lesson of section.lessons)assert.ok(prompt.includes(lesson.title))
  }
  const seasonal=choices.find(row=>row.id==='new-year-dream-session')
  assert.equal(seasonal.price.access,'free')
  assert.equal(seasonal.kind,'session')
  assert.equal(seasonal.sessionId,'module_new_year_dream_live_v1')
  assert.equal(seasonal.credits,0)
  assert.equal(seasonal.href,'/'+locale+'/coaching/sessions?coach='+id+'&goalCourse=module_new_year_dream_live_v1')
  assert.equal(smartStartSuggestion(choices,seasonal.sessionId),seasonal)
  assert.equal(smartStartSuggestion(choices,seasonal.id),null)
  assert.equal(smartStartSuggestion([{...seasonal,href:null,credits:null}],seasonal.sessionId),null)
  const [tool]=setup.tools[0].functionDeclarations
  for(const choice of choices){
   const key=choice.sessionId||choice.id
   const available=Boolean(choice.href)
   assert.ok(prompt.includes('key='+key)&&prompt.includes(choice.duration))
   assert.equal(tool.parameters.properties.choice.enum.includes(key),available)
   const call={id:'proposal',name:tool.name,args:{choice:key}}
   assert.equal(handle(call,false).choice,null)
   assert.equal(handle(call,true).choice,available?key:null)
   assert.equal(handle(call,true).response.response.started,false)
   for(const wrong of [{name:'start'},{args:{choice:key,href:'/fake'}},{args:{choice:'smart-start'}}])
    assert.equal(handle({...call,...wrong},true).choice,null)
   assert.equal(smartStartSuggestion([choice,choice],key),null)
  }
 }
})
test('every registered public coach has a localized, friendly written introduction matching the Live profile',()=>{
 for(const locale of ['ru','en','es'])for(const id of PUBLIC_COACH_PERSONA_IDS){
  const profile=smartStartOpeningProfile(locale,id),intro=smartStartIntroduction(locale,id)
  assert.ok(profile.name&&profile.approach,id+' '+locale)
  assert.ok(intro.startsWith(smartStartCopy(locale).welcome))
  assert.ok(intro.includes(profile.name)&&intro.includes(profile.approach))
  assert.ok(!intro.includes(smartStartCopy(locale).intent))
 }
 assert.notEqual(smartStartIntroduction('ru','mira'),smartStartIntroduction('ru','caesar'))
})
for(const timeout of [false,true])test('browser → authenticated relay → simulated Gemini → corrected choice → verified '+(timeout?'timeout':'stop')+' before independent course',async()=>{
 const {entry,auth}=fixture()
 const client=new EventEmitter(),upstream=new EventEmitter(),sent=[],states=[],heard=[],reservations=[]
 const channel={}
 let time=10000,closeCode,scheduled
 class Browser{
  constructor(url){assert.equal(url,'wss://test.local/api/app/my-coach/live-relay?mode=smart-start-native');channel.browser=this;this.readyState=1}
  send(frame){client.emit('message',frame)}
  close(){this.readyState=3}
 }
 client.readyState=1
 client.send=packet=>channel.browser.onmessage({data:packet})
 client.close=()=>{client.readyState=3}
 upstream.close=code=>{closeCode=code}
 const controller=attachAntiStressNative(client,{owner:auth.actor.id,program:'acquaintance',
  readSmartStart:frame=>smartStartEntry(frame,auth),uuid:randomUUID,now:()=>time,deadlineAt:time+192000,
  schedule:(callback,ms)=>{scheduled={callback,ms};return scheduled},cancel:()=>{},
  attempt:async()=>{},delivered:async()=>{},verifyProject:async()=>({model}),
  reserve:async grant=>{reservations.push(grant);return {startedAtMs:time,admissionExpiresAtMs:time+30000,expiresAtMs:time+192000,reservedSeconds:180}},
  settle:async(_,receipt)=>{states.push(['settled',receipt?.elapsedMs]);return Boolean(receipt)},
  openProvider:()=>({socket:upstream,send:packet=>sent.push(packet),close:()=>{}})})
 const relay=connectSmartStartRelay({entry,Socket:Browser,location:{href:'https://test.local/'},
  onReady:ms=>states.push(['ready',ms]),onChoice:key=>states.push(['suggestion',key]),
  onProvider:frame=>heard.push(readGeminiLiveServerMessage(frame,'ru')),
  onClosing:()=>states.push(['stopping']),onClosed:receipt=>states.push(['closed',receipt.terminalVerified])})
 const emit=packet=>upstream.emit('message',JSON.stringify(packet))
 channel.browser.onopen()
 await controller.settled()
 assert.equal(reservations.length,1)
 assert.notEqual(reservations[0].protocolId,entry.sessionId)
 upstream.emit('open')
 assert.ok(sent[0].setup.systemInstruction.parts[0].text.includes('SMART START'))
 emit({setupComplete:{}})
 await controller.settled()
 assert.equal(sent[1].clientContent.turnComplete,true)
 emit({serverContent:{modelTurn:{parts:[{inlineData:{data:'AAABAA==',mimeType:'audio/pcm;rate=24000'}}]},turnComplete:true}})
 assert.equal(heard[0].audio.length,1);assert.equal(heard[1].turnComplete,true)
 let i=0
 const propose=choice=>emit({toolCall:{functionCalls:[{name:'show_session_choice',id:'call'+(++i),args:{choice}}]}})
 assert.equal(relay.sendAudio(geminiLivePcmMessage(new Uint8Array(640))),true)
 propose('express-relax');propose('clear');propose('dreams-coaching');propose('module_tarot_session_v1')
 assert.deepEqual(states,[['ready',180000],['suggestion','express-relax'],['suggestion',null],['suggestion',null],['suggestion','module_tarot_session_v1']])
 if(timeout){
  assert.equal(scheduled.ms,180000)
  time+=180008 // A delayed callback must not leave the selector's voice reservation locked.
  scheduled.callback()
 }else{
  time+=95000
  assert.equal(relay.finish(),true)
  assert.equal(relay.finish(),false)
  assert.equal(relay.snapshot().canSendAudio,false)
  assert.deepEqual(states.at(-1),['stopping'])
 }
 assert.equal(closeCode,1000)
 upstream.emit('close',1000)
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(states.slice(-2),[['settled',timeout?180000:95000],['closed',true]])
 assert.equal(reservations.length,1)
})

test('seasonal Smart Start keeps locale and coach, and never creates Spanish voice admission',()=>{
 for(const locale of ['ru','en','es']){
  const {choices}=smartStartCatalog(locale,'mira',null,{nativeOwner:true})
  const row=choices.find(row=>row.id==='new-year-dream-session')
  assert.ok(row)
  if(locale==='es'){
   assert.equal(row.sessionId,null)
   assert.equal(row.kind,'guided-meditation')
   assert.match(row.href,/^\/es\/my-coach\/programs\/new-year-dream-session\?coach=mira$/)
  }else{
   const u=new URL(row.href,'https://fixture.invalid')
   assert.equal(u.pathname,'/'+locale+'/coaching/sessions')
   assert.equal(u.searchParams.get('coach'),'mira')
   assert.equal(u.searchParams.get('goalCourse'),row.sessionId)
   assert.equal(row.kind,'session')
  }
 }
})
