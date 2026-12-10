import {PUBLIC_COACH_RAIL_IDS} from './persona-registry.mjs'
import {selectGeminiCoachVoice,coachLiveVocalDelivery} from './gemini-voice-catalog.mjs'
import {compileCoachLivePrompt,coachLiveSessionLanguageInstruction} from './coach-live-prompt.mjs'
import {expressInstruction,COACH_EXPRESS_SECONDS,COACH_EXPRESS_SETUP_SECONDS} from './coach-express-intro.mjs'
import {createAntiStressObservedTranscript,markMissingNativeCaption} from './anti-stress-observed-transcript.mjs'
import {geminiLiveTextMessage,base64ToPcmFloats,geminiLiveAudioRms,geminiLiveDuplexSetup,geminiLiveDirectorMessage,isGeminiLivePcmMessage,readGeminiLiveServerMessage} from './gemini-live-transport.mjs'

const invalid=()=>Error('EXPRESS_RELAY_UNAVAILABLE')
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
function decode(raw,maximum){
  if(typeof raw==='string'&&raw.length<=maximum)return raw
  if(Buffer.isBuffer(raw)&&raw.length<=maximum)return raw.toString('utf8')
  throw invalid()
}
export function readExpressEntry(raw){
  const value=JSON.parse(decode(raw,4096))
  if(!exact(value,['type','sessionId','personaId','locale','recoveryProof','consent'])||value.type!=='hh_express_enter'||
    value.consent!==true||!PUBLIC_COACH_RAIL_IDS.includes(value.personaId)||!['en','ru','es'].includes(value.locale)||
    typeof value.sessionId!=='string'||!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(value.sessionId)||
    typeof value.recoveryProof!=='string'||value.recoveryProof.length<1||value.recoveryProof.length>1024)throw invalid()
  return value
}

export function bindExpressRelay({client,provider,model,entry,binding,activate,release,durationSeconds=COACH_EXPRESS_SECONDS,instruction=null,voiceName=null,closingCue=true,voiceDeliveryProfile=null,onObservedTurn=null,now=Date.now,schedule=setTimeout,cancel=clearTimeout}){
  const {sessionId}=binding
  let deadlineAt=binding.deadlineAt
  const dreams=entry?.type==='hh_dreams_enter'
  if(dreams&&typeof onObservedTurn!=='function')throw invalid()
  if(durationSeconds!==((entry?.type==='hh_analysis_enter'||dreams)?720:COACH_EXPRESS_SECONDS)||!Number.isSafeInteger(deadlineAt)||deadlineAt<=now()||deadlineAt-now()>durationSeconds*1000||
     typeof provider?.terminate!=='function')throw invalid()
  const voice=voiceName||selectGeminiCoachVoice(entry.personaId,entry.locale)
  const setup=geminiLiveDuplexSetup(model,voice,entry.locale)
  delete setup.setup.sessionResumption
  setup.setup.systemInstruction={parts:[{text:instruction||compileCoachLivePrompt({personality:[],behavior:[],dialogue:[],speech:[coachLiveSessionLanguageInstruction(entry.locale),coachLiveVocalDelivery(entry.personaId,entry.locale,voice,'coaching',voiceDeliveryProfile,{fallbackSpeechStyle:true})],scenario:[expressInstruction(entry.personaId,entry.locale)],protocol:[],tools:[],guardrails:[],startFinish:[]})}]}
  let phase='connecting',closed=false,released=false,closing=false,activating=Promise.resolve()
  let lastSpeechAt=null,lastInputEnd=null,currentInputEnd=null,activeStartedAt=null,forcedStop=false,releaseDone=Promise.resolve()
  const capture=dreams?createAntiStressObservedTranscript():null
  let observedWork=Promise.resolve(),pendingObservations=0,observationEpoch=0,humanSpeech=false,hadModelAudio=false,lastHint=null
  const seenInputSegments=new Map()
  const timers=[]
  function send(socket,packet){
    if(socket.readyState!==1||socket.bufferedAmount>200000)throw invalid()
    socket.send(JSON.stringify(packet))
  }
  function releaseAfterClose(code){
    if(released)return
    released=true
    const observedEndMs=now()
    // Only a normal upstream close establishes an exact active-time receipt.
    // Termination, missing close codes and late/ambiguous callbacks retain the
    // transport slot; neither a browser stop nor setup time is active speech.
    const receipt=code===1000&&!forcedStop&&Number.isSafeInteger(observedEndMs)&&observedEndMs<=deadlineAt&&
      (activeStartedAt===null||observedEndMs>=activeStartedAt)?
      {elapsedMs:activeStartedAt===null?0:observedEndMs-activeStartedAt,observedEndMs}:null
    releaseDone=Promise.resolve().then(()=>dreams?observedWork:undefined).catch(()=>{}).then(()=>release(receipt)).catch(()=>{})
  }
  function stop(reason){
    if(closed)return
    closed=true
    for(const timer of timers)cancel(timer)
    // Stop upstream synchronously before any DB operation, client ACK or graceful close handshake.
    // A reconnect can claim this slot only after ws confirms the upstream socket closed.
    try{if(provider.readyState===3)releaseAfterClose();else{forcedStop=true;provider.terminate()}}catch{}
    try{
      if(reason==='time_limit')send(client,{type:'hh_express_ended',sessionId})
      if(reason==='unavailable')send(client,{type:'hh_express_unavailable'})
    }catch{}
    try{if(client.readyState<2)client.close(1000,'express ended')}catch{}
  }
  function live(){
    if(!closed&&now()>=deadlineAt)stop(phase==='active'?'time_limit':'unavailable')
    return !closed
  }
  function cue(){
    if(!live()||phase!=='active'||closing)return
    closing=true
    try{send(provider,geminiLiveDirectorMessage('Briefly thank the person and close without opening any new question.'))}catch{stop('unavailable')}
  }
  function opened(){
    if(!live())return
    try{if(phase!=='connecting')throw invalid();phase='setup';send(provider,setup)}catch{stop('unavailable')}
  }
  function fromProvider(raw){
    if(!live())return
    try{
      const frame=readGeminiLiveServerMessage(decode(raw,400000),entry.locale)
      if(frame.setupComplete){
        if(phase!=='setup')throw invalid()
        phase='activating'
        activating=Promise.resolve().then(activate).then(activeDeadline=>{
          if(!live())return
          if(!Number.isSafeInteger(activeDeadline)||activeDeadline<=now()||
             (binding.activated?activeDeadline!==binding.deadlineAt:activeDeadline>now()+durationSeconds*1000))throw invalid()
          for(const timer of timers.splice(0))cancel(timer)
          deadlineAt=activeDeadline
          activeStartedAt=now()
          phase='active'
          timers.push(schedule(()=>stop('time_limit'),Math.max(0,deadlineAt-now())))
          if(closingCue)timers.push(schedule(cue,Math.max(0,deadlineAt-now()-20000)))
          send(client,{type:'hh_express_active',sessionId,deadlineAt})
          send(provider,dreams?geminiLiveTextMessage('[APPLICATION START EVENT — NOT HUMAN SPEECH OR CONSENT] Begin or resume the authorized life-balance session according to the supplied stage guidance.'):geminiLiveDirectorMessage(instruction?'Begin the authorized personal intake according to the supplied stage guidance.':'Start the short welcome or resume the brief conversation, without making any claims about previous statements.'))
          if(closingCue&&now()>=deadlineAt-20000)cue()
        }).catch(()=>stop('unavailable'))
        return
      }
      if(frame.goAway)throw invalid()
      if(phase!=='active')return
      const content={}
      if(frame.audio.length)content.modelTurn={parts:frame.audio.map(data=>({inlineData:{mimeType:'audio/pcm;rate=24000',data}}))}
      // Use the shared microphone evidence threshold. Provider captions alone
      // cannot establish who spoke; retain offsets/language for client review.
      const hasClientAudio=lastSpeechAt!==null&&now()-lastSpeechAt<=8000
      // The watermark belongs to the previous completed turn, not the most
      // recently received segment. Within this turn, preserve reordered and
      // revised offsets. Only an exact repeated segment is a retransmission.
      const old=Number.isFinite(frame.inputEnd)&&Number.isFinite(lastInputEnd)&&frame.inputEnd<=lastInputEnd
      if(hasClientAudio&&frame.inputRejected)content.inputRejected=true
      if(hasClientAudio&&!old&&(frame.input||frame.interim)){
        const timed=Number.isFinite(frame.inputStart)&&Number.isFinite(frame.inputEnd)
        const key=timed?frame.inputStart+':'+frame.inputEnd:null
        const duplicate=Boolean(frame.input&&key!==null&&seenInputSegments.get(key)===frame.input)
        const tooLarge=(frame.input||'').length>4096||(frame.interim||'').length>4096
        if(tooLarge||frame.input&&key!==null&&!seenInputSegments.has(key)&&seenInputSegments.size>=512)content.inputRejected=true
        else{
          if(!duplicate)content.inputTranscription={text:frame.input||frame.interim,finished:Boolean(frame.input),
            ...(frame.inputLanguage?{languageCode:frame.inputLanguage.slice(0,64)}:{}),
            ...(Number.isFinite(frame.inputStart)?{startOffset:frame.inputStart+'s'}:{}),
            ...(Number.isFinite(frame.inputEnd)?{endOffset:frame.inputEnd+'s'}:{})}
          if(frame.input&&frame.interim)content.interimInputTranscription={text:frame.interim}
          if(frame.input&&key!==null)seenInputSegments.set(key,frame.input)
          if(frame.input&&Number.isFinite(frame.inputEnd))currentInputEnd=Math.max(currentInputEnd??0,frame.inputEnd)
        }
      }
      if(frame.output)content.outputTranscription={text:frame.output.slice(0,4096)}
      if(frame.turnComplete){
        content.turnComplete=true
        if(!frame.interrupted){
          if(Number.isFinite(currentInputEnd))lastInputEnd=Math.max(lastInputEnd??0,currentInputEnd)
          currentInputEnd=null
          seenInputSegments.clear()
        }
      }
      if(frame.interrupted)content.interrupted=true
      if(capture&&Object.keys(content).length){
        const epoch=++observationEpoch
        if(frame.audio.length)hadModelAudio=true
        const observed=markMissingNativeCaption(content,{humanSpeech,priorText:capture.snapshot().user})
        let rows=capture.observe(observed,now())
        if(frame.interrupted||frame.turnComplete&&rows.some(r=>r.role==='coach')&&!hadModelAudio){capture.reset();rows=[{role:'client',text:'',rejected:true}]}
        if(frame.turnComplete||frame.interrupted){humanSpeech=false;hadModelAudio=false;lastSpeechAt=null}
        if(rows.length){
          if(++pendingObservations>8)throw invalid()
          observedWork=observedWork.then(async()=>{
            const result=await onObservedTurn(rows)
            // A completed save never needs another question. Stale cues must
            // not interrupt new speech or resurrect a superseded field.
            const guidance=result?.guidance
            if(!closed&&phase==='active'&&epoch===observationEpoch&&guidance&&guidance!==lastHint){
              send(provider,geminiLiveDirectorMessage(guidance));lastHint=guidance
            }
          }).catch(()=>stop('unavailable')).finally(()=>{pendingObservations--})
        }
      }
      if(Object.keys(content).length)send(client,{serverContent:content})
    }catch{stop('unavailable')}
  }
  function fromClient(raw){
    if(!live())return
    try{
      const packet=JSON.parse(decode(raw,22500))
      if(phase!=='active'||!isGeminiLivePcmMessage(packet))throw invalid()
      send(provider,packet)
      if(geminiLiveAudioRms(base64ToPcmFloats(packet.realtimeInput.audio.data))>=0.013){lastSpeechAt=now();if(dreams){humanSpeech=true;observationEpoch++}}
    }catch{stop('unavailable')}
  }
  provider.on('close',code=>{releaseAfterClose(code);stop('unavailable')})
  provider.on('error',()=>stop('unavailable'));client.on('error',()=>stop('disconnected'))
  provider.on('message',fromProvider);client.on('message',fromClient);client.on('close',()=>stop('disconnected'))
  timers.push(schedule(()=>stop('unavailable'),Math.min(COACH_EXPRESS_SETUP_SECONDS*1000,Math.max(0,deadlineAt-now()))))
  if(provider.readyState===1)opened();else provider.once('open',opened)
  return {close:()=>stop('disconnected'),settled:()=>activating,released:()=>releaseDone}
}
