import assert from 'node:assert/strict'
import {test} from 'node:test'
import {gunzipSync} from 'node:zlib'
import {runAcquaintanceFreePilot} from '../lib/coaching/acquaintance-free-pilot.mjs'
import fixtures from '../lib/coaching/fixtures/acquaintance-speech.json' with {type:'json'}
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {ACQUAINTANCE_STAGES,acquaintanceStageQuestions,acquaintanceDialogueProgress} from '../lib/coaching/coach-acquaintance.mjs'

const selection = {personaId:'mira',locale:'en',country:'CA'}
function fakeLive(locale, overrides={}) {
  let now = 100000, index = 0, verifications = 0, attempts = 0, closes = 0
  const connections = [], events = []
  const options = {
    env:{HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'true'}, now:() => now,
    wait:async ms => {now += ms}, reserveAttempt:async () => {attempts++},
    reserveConnection:async({maxSeconds})=>({expiresAtMs:now+(maxSeconds+12)*1000,admissionExpiresAtMs:now+30000,reservedSeconds:maxSeconds,remainingSeconds:2700-maxSeconds,
      resetAt:'1970-01-02T00:00:00.000Z',timezone:'UTC'}),
    settleConnection:async()=>true,
    verifyProject:async () => {verifications++; return {apiKey:'fixture',model:'gemini-3.1-flash-live-preview'}},
    openSession:async ({setup,handle,onClosed,onActive,deadlineAt,activeSeconds}) => {
      connections.push({setup,handle})
      let activeAt=null,finished=false,closure
      const finish=()=>{
        if(finished)return closure
        finished=true;closes++
        return closure=onClosed({elapsedMs:activeAt===null?0:now-activeAt,observedEndMs:now})
      }
      return {close:finish,finish,closed:finish,speak:async ({pcm,interrupt,onAudio,onInterrupted}) => {
        if(activeAt===null){activeAt=now;onActive?.({startedAt:now,deadlineAt:Math.min(deadlineAt,now+activeSeconds*1000)})}
        const stage=ACQUAINTANCE_STAGES[index++]
        const sample=fixtures[locale][stage.id]
        const isBarge=stage.id==='support'
        assert.equal(Boolean(interrupt),isBarge)
        assert.deepEqual(interrupt || pcm,gunzipSync(Buffer.from(sample.pcmGzip,'base64')))
        const audio={data:Buffer.alloc(4800,10).toString('base64'),mimeType:'audio/pcm;rate=24000'}
        onAudio(audio)
        if (isBarge) onInterrupted()
        now+=500
        const field=acquaintanceStageQuestions(stage.id)[0]?.field
        const proposals=field?[{field,evidenceQuote:sample.phrase,normalizedValue:stage.id==='contact'?
          {en:'Amber',ru:'Янтарь',es:'Ámbar'}[locale]:sample.phrase}]:[]
        return {proposals,inputTranscript:sample.phrase,outputTranscript:stage.id==='review'?{en:'Tomatoes.',ru:'Помидоры.',es:'Tomates.'}[locale]:'Synthetic response.',audio,
          interrupted:isBarge,handle:'test-resume',latencyMs:100,...overrides}
      }}
    },
    onEvent:event => events.push(event)
  }
  return {options,events,connections,counts:() => ({verifications,attempts,closes})}
}

test('all eight coaches and three UI locales complete the six existing stages with fixture-only speech and one resume', async () => {
  for (const personaId of PUBLIC_COACH_PERSONA_IDS) for (const locale of ['en','ru','es']) {
    const fixture = fakeLive(locale)
    const receipt=await runAcquaintanceFreePilot({...selection,personaId,locale},fixture.options)
    assert.equal(receipt.deadlineAt-receipt.startedAt,180000)
    assert.equal(receipt.stages.length,6)
    assert.equal(receipt.resumed,true)
    assert.equal(fixture.connections[1].handle,'test-resume')
    assert.deepEqual(fixture.counts(),{attempts:2,verifications:2,closes:2})
    assert.ok(fixture.connections[0].setup.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName)
    const clocks=fixture.events.filter(e=>e.type==='clock')
    assert.equal(clocks[0].dailyAllowance.active,false,'Setup cannot start the daily display meter')
    assert.equal(clocks[1].dailyAllowance.active,true,'Only the first PCM activation starts its display')
    assert.equal(clocks[0].dailyAllowance.remainingSeconds,2700,'Reservation hold is not an active debit')
    assert.deepEqual(Object.keys(clocks[0].dailyAllowance).sort(),['active','busy','remainingSeconds','resetAt','timezone'])
    const turns=fixture.events.filter(e=>e.type==='turn')
    assert.deepEqual(turns.map(e=>e.stageId),ACQUAINTANCE_STAGES.map(s=>s.id))
    for (const {protocol,stageId} of turns) {
      assert.equal(protocol.scenarioVersion,'hh-coach-acquaintance-v5')
      const contract=resolveSessionContract({entryKind:'acquaintance',locale,scenarioVersion:protocol.scenarioVersion,resume:true})
      assert.equal(acquaintanceDialogueProgress(contract,{protocol},locale).position.rows.find(row=>row.active)?.id,stageId)
    }
    const answers=turns.at(-1).protocol.answers
    assert.deepEqual(answers.map(answer=>answer.questionId),['Q01','Q04','Q07','Q11','Q14'])
    assert.deepEqual(answers.map(answer=>answer.evidenceQuote),turns.slice(0,5).map(turn=>turn.inputTranscript))
    assert.equal(new Set(answers.map(answer=>answer.sourceTurnId)).size,5)
    assert.ok(answers.every(answer=>answer.volunteered && answer.status==='not_shared_by_client'))
    assert.equal(fixture.events.filter(e=>e.type==='interrupted').length,1)
    assert.equal(fixture.events.filter(e=>e.type==='audio').length,6)
  }
})

test('private input, unauthenticated configuration or disallowed location never reaches a provider', async () => {
  for (const body of [{...selection,profile:{}},{...selection,pcm:'...'}, {...selection,country:'FR'},
    {...selection,locale:'constructor'},{...selection,personaId:'nonexistent'}]) {
    const fixture=fakeLive('en')
    await assert.rejects(runAcquaintanceFreePilot(body,fixture.options),/ACQUAINTANCE_FREE_UNAVAILABLE/)
    assert.equal(fixture.connections.length,0)
  }
  const fixture=fakeLive('en')
  await assert.rejects(runAcquaintanceFreePilot(selection,{...fixture.options,env:{}}),/UNAVAILABLE/)
  await assert.rejects(runAcquaintanceFreePilot(selection,{...fixture.options,deadlineAt:99000}),/EXPIRED/)
})

test('wrong input transcript, missing resume handle, failed interruption or quota cannot create a success receipt', async () => {
  for (const [override,error] of [[{inputTranscript:'wrong words'},/SPEECH_MISMATCH/],
    [{handle:null},/RESUMPTION_UNVERIFIED/],[{interrupted:false},/TURN_UNVERIFIED/]]) {
    const fixture=fakeLive('en',override)
    await assert.rejects(runAcquaintanceFreePilot(selection,fixture.options),error)
    assert.ok(fixture.counts().closes>0)
  }
  const fixture=fakeLive('en')
  await assert.rejects(runAcquaintanceFreePilot(selection,{...fixture.options,reserveAttempt:async()=>{throw Error('quota')}}),/quota/)
  assert.equal(fixture.connections.length,0)
})

test('a resumed model must recall evidence from before the disconnect', async () => {
  const fixture=fakeLive('en',{outputTranscript:'Thanks for sharing.'})
  await assert.rejects(runAcquaintanceFreePilot(selection,fixture.options),/RESUMPTION_UNVERIFIED/)
  assert.deepEqual(fixture.counts(),{attempts:2,verifications:2,closes:2})
})

test('a proven closed connection resumes only the uncommitted turn under the same server deadline', async () => {
  const fixture=fakeLive('en')
  const original=fixture.options.openSession
  let failed=false,turnCount=0
  fixture.options.openSession=async args=>{
    const socket=await original(args)
    const speak=socket.speak
    socket.speak=async turn=>{
      if (++turnCount===2 && !failed) {failed=true;throw Error('GEMINI_LIVE_RECONNECT_REQUIRED')}
      return speak(turn)
    }
    return socket
  }
  const receipt=await runAcquaintanceFreePilot(selection,fixture.options)
  assert.equal(receipt.stages.length,6)
  assert.equal(fixture.connections[1].handle,'test-resume')
  assert.deepEqual(fixture.counts(),{attempts:3,verifications:3,closes:3})
  assert.equal(fixture.events.filter(e=>e.type==='turn').length,6)
})

test('a successful speech transcript alone cannot create an introduction protocol fact',async () => {
  for (const proposals of [[], [{field:'preferred_name',evidenceQuote:'Call me Amber.',normalizedValue:'Call me Amber.'}],
    [{field:'preferred_name',evidenceQuote:'Call me Red.',normalizedValue:'Red'}],
    [{field:'priorities',evidenceQuote:'Call me Amber.',normalizedValue:'Call me Amber.'}]]) {
    const fixture = fakeLive('en',{proposals})
    await assert.rejects(runAcquaintanceFreePilot(selection,fixture.options), /EVIDENCE_UNVERIFIED/)
    assert.equal(fixture.events.filter(event => event.type==='turn').length,0)
    assert.equal(fixture.counts().attempts,1)
  }
})

test('missing ledger admission and an unclosed previous connection never open another upstream',async()=>{
 const missing=fakeLive('en')
 await assert.rejects(()=>runAcquaintanceFreePilot(selection,{...missing.options,reserveConnection:undefined}),/UNAVAILABLE/)
 assert.equal(missing.connections.length,0)
 const unknown=fakeLive('en')
 unknown.options.settleConnection=async()=>false
 await assert.rejects(()=>runAcquaintanceFreePilot(selection,unknown.options),/UNAVAILABLE/)
 assert.equal(unknown.connections.length,1)
 assert.equal(unknown.counts().verifications,1)
})

test('project verification precedes account reservation and every subsequent socket',async()=>{
 const fixture=fakeLive('en'),order=[]
 const verify=fixture.options.verifyProject,reserve=fixture.options.reserveConnection,open=fixture.options.openSession
 fixture.options.verifyProject=async options=>{order.push('verify');return verify(options)}
 fixture.options.reserveConnection=async options=>{order.push('reserve');assert.ok(options.protocolId);return reserve(options)}
 fixture.options.openSession=async options=>{order.push('socket');return open(options)}
 await runAcquaintanceFreePilot(selection,fixture.options)
 assert.deepEqual(order,['verify','reserve','socket','verify','reserve','socket'])
 const denied=fakeLive('en')
 denied.options.verifyProject=async()=>{throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')}
 denied.options.reserveConnection=()=>assert.fail('unverified project reserved daily minutes')
 await assert.rejects(()=>runAcquaintanceFreePilot(selection,denied.options),/PROJECT_UNVERIFIED/)
 assert.equal(denied.connections.length,0)
})

test('account exhaustion and a failed schema admission cannot open an unmetered Free socket',async()=>{
 for(const code of ['COACHING_FREE_DAILY_LIMIT','COACHING_FREE_DAY_UNAVAILABLE']){
  const fixture=fakeLive('en')
  fixture.options.reserveConnection=async()=>{throw Error(code)}
  await assert.rejects(()=>runAcquaintanceFreePilot(selection,fixture.options),{message:code})
  assert.equal(fixture.connections.length,0)
 }
})

import './acquaintance-free-allowance.test.mjs'


test('a proof that expires after the reservation commits cannot construct an upstream',async()=>{
 const fixture=fakeLive('en'),receipts=[]
 const reserve=fixture.options.reserveConnection
 fixture.options.reserveConnection=async options=>({...await reserve(options),admissionExpiresAtMs:fixture.options.now()-1})
 fixture.options.settleConnection=async(_binding,receipt)=>{receipts.push(receipt);return true}
 await assert.rejects(()=>runAcquaintanceFreePilot(selection,fixture.options),/PROJECT_UNVERIFIED/)
 assert.equal(fixture.connections.length,0)
 assert.deepEqual(receipts,[{elapsedMs:0,observedEndMs:fixture.options.now()}])
})

import {COURSE_FREE_SMOKE_IDS,buildCourseFreeSmokeSetup,runCourseFreeSmoke} from '../lib/coaching/coach-course-free-smoke.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {antiStressMiniVoice} from '../lib/coaching/anti-stress-mini.mjs'

test('course smoke uses registered scenarios and locked audio setup for all eight coaches and three languages',()=>{
  assert.equal(COURSE_FREE_SMOKE_IDS.length,22)
  for(const courseSessionId of COURSE_FREE_SMOKE_IDS)for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['en','ru','es']){
    const {setup}=buildCourseFreeSmokeSetup({courseSessionId,personaId,locale,model:'gemini-3.1-flash-live-preview'})
    assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
    const voice=setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName
    if(locale==='es'){
      assert.equal(lockedCoachSessionVoice(personaId,locale),null)
      assert.equal(voice,antiStressMiniVoice(personaId,locale,{synthetic:true}).voiceName)
      assert.equal(antiStressMiniVoice(personaId,locale),null)
    }else assert.equal(voice,lockedCoachSessionVoice(personaId,locale))
    assert.match(setup.systemInstruction.parts[0].text,/TRAINING ONLY/)
  }
})
test('course smoke reuses the same verified project, PCM transport, allowance and actual close receipt',async()=>{
  const events=[]
  let count=0,closed=0,verified=0,reserved=0
  const selection={country:'CA',locale:'en',personaId:'mira',courseSessionId:'clarity_day_1'}
  const now=()=>100000
  const options={env:{HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'true'},now,reserveAttempt:async()=>{},
    verifyProject:async()=>{verified++;return {apiKey:'fake',model:'gemini-3.1-flash-live-preview'}},
    reserveConnection:async({maxSeconds})=>{reserved++;return {expiresAtMs:now()+132000,admissionExpiresAtMs:now()+30000,reservedSeconds:maxSeconds,remainingSeconds:2700-maxSeconds,resetAt:'1970-01-02T00:00:00.000Z',timezone:'UTC'}},
    settleConnection:async()=>{closed++;return true},
    openSession:async({onClosed,onActive,deadlineAt})=>{
      const finish=()=>onClosed({elapsedMs:1000,observedEndMs:now()+1000})
      return {finish,close:finish,speak:async({pcm,onAudio})=>{
        if(count===0)onActive({deadlineAt})
        const sample=fixtures.en[['continuity','direction'][count++]]
        assert.deepEqual(pcm,gunzipSync(Buffer.from(sample.pcmGzip,'base64')))
        const audio={data:Buffer.alloc(4800,16).toString('base64'),mimeType:'audio/pcm;rate=24000'}
        onAudio(audio)
        return {audio,inputTranscript:sample.phrase,outputTranscript:'Fictional sample response.',latencyMs:100}
      }}
    },onEvent:e=>events.push(e)}
  const result=await runCourseFreeSmoke(selection,options)
  assert.equal(result.scope,'synthetic_transport_only')
  assert.equal(result.closed,true)
  assert.equal(result.courseSessionId,'clarity_day_1')
  assert.equal(result.turns.length,2)
  assert.deepEqual([verified,reserved,count,closed],[1,1,2,1])
  for(const bad of [{...selection,profile:{}},{...selection,pcm:'x'},{...selection,courseSessionId:'unknown'}, {...selection,country:'FR'}])
    await assert.rejects(runCourseFreeSmoke(bad,options),/ACQUAINTANCE_FREE_UNAVAILABLE/)
  assert.deepEqual([verified,reserved,count,closed],[1,1,2,1])
  assert.deepEqual(events.filter(e=>e.type==='clock').map(e=>e.dailyAllowance.active),[false,true])
})

import {PUBLIC_LIVE_PRACTICES,PUBLIC_LIVE_COMMANDS,publicLiveCommandText} from '../lib/coaching/coach-public-live-catalog.mjs'
import {runCoursePublicPractice} from '../lib/coaching/coach-course-free-smoke.mjs'
test('public relaxation practice has four topics and rejects arbitrary extra content',()=>{
 assert.equal(PUBLIC_LIVE_PRACTICES.length,4)
 for(const practice of PUBLIC_LIVE_PRACTICES)for(const command of PUBLIC_LIVE_COMMANDS){
  const text=publicLiveCommandText({courseSessionId:practice.id,commandId:command.id})
  assert.ok(text.includes(practice.prompt))
 }
 for(const bad of [{courseSessionId:'clarity_day_1',commandId:'secret'}, {courseSessionId:'clarity_day_1',commandId:'next',memory:'secret'}])
  assert.equal(publicLiveCommandText(bad),null)
})
test('private fields and unapproved Spanish voices fail before any provider attempt',async()=>{
 let calls=0
 const options={env:{HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'true'},reserveAttempt:async()=>calls++,reserveConnection:async()=>{},settleConnection:async()=>{}}
 const value={country:'CA',locale:'en',personaId:'mira',courseSessionId:'anti_stress_mini',commandId:'next'}
 for(const bad of [{...value,memory:'private'},{...value,commandId:'secret'},{...value,locale:'es'}])
  await assert.rejects(runCoursePublicPractice(bad,options),/ACQUAINTANCE_FREE_UNAVAILABLE/)
 assert.equal(calls,0)
})

import {publicRelaxationSpeechIntent,localRelaxationMicAvailable,startLocalRelaxationMic} from '../lib/coaching/anti-stress-local-mic.mjs'
test('local relaxation voice produces only public navigation intents, never a transcript',()=>{
 for(const [locale,phrase,intent] of [
 ['ru','Объясни, пожалуйста, как делать это упражнение','explain'],
 ['ru','Можно привести пример?','example'],['ru','Что дальше?','next'],
 ['ru','Расскажи простыми словами','simpler'],['ru','Стоп, хватит','stop'],
 ['en','Could you explain how to do this exercise?','explain'],
 ['en','Can you give an example?','example'],['en','What is the next step?','next'],
 ['en','Could you explain it more simply?','simpler'],['en','Stop please','stop']]){
   assert.equal(publicRelaxationSpeechIntent(locale,phrase),intent)
 }
 for(const phrase of ['My name is a private name','My phone number is 123456','У меня сегодня личная проблема','Мой адрес'])assert.equal(publicRelaxationSpeechIntent(/[а-я]/iu.test(phrase)?'ru':'en',phrase),null)
})
test('local microphone refuses remote fallback and delivers only a final editorial intent',async()=>{
 assert.equal(await localRelaxationMicAvailable('ru',{}),false)
 assert.equal(await localRelaxationMicAvailable('ru',{webkitSpeechRecognition:class{}}),false)
 let instance,checks=[]
 class R{
  static async available(options){checks.push(options);return 'available'}
  constructor(){instance=this;this._local=false}
  get processLocally(){return this._local}
  set processLocally(value){this._local=value}
  start(){assert.equal(this.processLocally,true)}
  abort(){this.aborted=true}
 }
 assert.equal(await localRelaxationMicAvailable('ru',{SpeechRecognition:R}),true)
 assert.deepEqual(checks,[{langs:['ru-RU'],processLocally:true,quality:'command'}])
 const intents=[]
 const cancel=startLocalRelaxationMic('ru',{environment:{SpeechRecognition:R},onIntent:id=>intents.push(id)})
 const result=(text,isFinal)=>Object.assign([{transcript:text}],{isFinal})
 instance.onresult({resultIndex:0,results:[result('Объясни',false)]})
 assert.deepEqual(intents,[])
 instance.onresult({resultIndex:0,results:[result('Объясни, пожалуйста, упражнение',true)]})
 assert.deepEqual(intents,[])
 instance.onend()
 assert.deepEqual(intents,['explain'])
 cancel()
 const stop=startLocalRelaxationMic('ru',{environment:{SpeechRecognition:R},onIntent:id=>intents.push(id)})
 stop();assert.equal(instance.aborted,true);assert.equal(instance.onresult,null)
 assert.deepEqual(intents,['explain'])
})
