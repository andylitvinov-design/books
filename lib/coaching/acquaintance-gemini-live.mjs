import WebSocket from 'ws'
import {geminiCoachLiveConfig} from './gemini-live-provider.mjs'
import {lockedCoachSessionVoice,coachVocalDelivery} from './gemini-voice-catalog.mjs'
import {geminiLiveDirectorMessage,geminiLivePcmMessage,appendGeminiLiveTranscript,readGeminiLiveServerMessage} from './gemini-live-transport.mjs'

const endpoint='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent'
export function privateAcquaintanceGeminiConfig(env={}){
 if(env.HH_COACH_ACQUAINTANCE_ENABLED!=='true')return null
 const config=geminiCoachLiveConfig(env)
 if(!config||config.apiKey===env.HH_GEMINI_FREE_API_KEY)return null
 return config
}
const inputMime='audio/pcm;rate=16000'
export function decodeAcquaintancePcm(input){
 if(!input||input.mimeType!==inputMime||Object.keys(input).length!==2||typeof input.data!=='string'||
    !input.data.length||input.data.length>853336||input.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/u.test(input.data))throw Error('GEMINI_LIVE_PCM_INVALID')
 const bytes=Buffer.from(input.data,'base64')
 if(bytes.length<2||bytes.length>640000||bytes.length%2!==0||bytes.toString('base64')!==input.data)throw Error('GEMINI_LIVE_PCM_INVALID')
 return bytes
}
const checkName='check_acquaintance_answer'
const answerProperties=Object.fromEntries(['questionId','field','status','confidence','evidenceQuote','normalizedValue','clarificationQuestion']
 .map(key=>[key,{type:'STRING'}]))
const checkTool={functionDeclarations:[{name:checkName,description:'Propose a check of the latest human response against the issued checkpoint. Never confirms or stores a fact.',
 parameters:{type:'OBJECT',properties:{...answerProperties,
  additionalFacts:{type:'ARRAY',items:{type:'OBJECT',properties:{questionId:{type:'STRING'},evidenceQuote:{type:'STRING'},normalizedValue:{type:'STRING'},confidence:{type:'STRING'}},required:['questionId','evidenceQuote','normalizedValue','confidence']}},
  followUpQuestionId:{type:'STRING'}},required:Object.keys(answerProperties)}}]}
const defaultConnect=(url,options)=>new WebSocket(url,options)
export async function acquaintanceGeminiLiveTurn(config,{messages,checkpoint,personaId,locale,audio,signal,authorizeTransport,connectGemini=defaultConnect}){
 if(config?.provider!=='gemini_live'||signal?.aborted||messages.at(-1)?.role!=='user')throw Error('GEMINI_LIVE_UNAVAILABLE')
 const voice=lockedCoachSessionVoice(personaId,locale)
 if(audio&&!voice)throw Error('GEMINI_LIVE_VOICE_UNAVAILABLE')
 const user=messages.at(-1).content
 const instructions=messages.filter(m=>m.role==='system').map(m=>m.content)
 if(voice)instructions.push(coachVocalDelivery(personaId,locale,voice,'coaching'))
 if(checkpoint)instructions.push('Speak naturally to the client. Never speak JSON or procedure. Use '+checkName+' exactly once to check the latest answer. Wait for the tool response before speaking. A tool acknowledgement never confirms a profile fact.')
 else instructions.push('Speak naturally to the client. No checkpoint is pending; do not call a tool or extract facts on this turn.')
 const setup={model:'models/'+config.model,generationConfig:{responseModalities:['AUDIO'],
  ...(voice?{speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}}}:{})},
  systemInstruction:{parts:[{text:instructions.join('\n')}]},tools:checkpoint?[checkTool]:[],
  historyConfig:{initialHistoryInClientContent:true},inputAudioTranscription:{},outputAudioTranscription:{},...(audio?{realtimeInputConfig:{automaticActivityDetection:{disabled:true}}}:{})}
 const history=messages.slice(0,-1).filter(m=>m.role!=='system')
  .map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}))
 const socket=connectGemini(endpoint,{headers:{'x-goog-api-key':config.apiKey},followRedirects:false,perMessageDeflate:false,maxPayload:600000,handshakeTimeout:6000})
 return new Promise((resolve,reject)=>{
  let ready=false,finished=false,answerCheck=null,submitted=false,input='',output='',audioBytes=0,rawSize=0,turnComplete=false
  const outputAudio=[]
  const fail=()=>finish(null)
  const finish=value=>{
   if(finished)return
   finished=true;signal?.removeEventListener('abort',fail)
   try{socket.terminate()}catch{}
   if(value)resolve(value);else reject(Error('GEMINI_LIVE_UNAVAILABLE'))
  }
  const send=frame=>socket.send(JSON.stringify(frame))
  signal?.addEventListener('abort',fail,{once:true})
  socket.on('error',fail);socket.on('close',fail)
  socket.on('open',()=>{try{if(!finished&&!signal?.aborted)send({setup});else fail()}catch{fail()}})
  socket.on('message',async raw=>{
   if(finished||signal?.aborted)return fail()
   try{
    const text=typeof raw==='string'?raw:raw.toString('utf8')
    rawSize+=Buffer.byteLength(text)
    if(rawSize>3_000_000)return fail()
    const event=readGeminiLiveServerMessage(text),frame=JSON.parse(text)
    if(frame.error||event.interrupted||event.goAway||frame.toolCallCancellation)return fail()
    if(event.setupComplete){
     if(ready)return fail()
     ready=true
     if(authorizeTransport)await authorizeTransport()
     if(finished||signal?.aborted)return fail()
     const director=geminiLiveDirectorMessage(checkpoint?'Current acquaintance checkpoint '+checkpoint.id+' ('+checkpoint.field+'). React in character and ask at most one authorized question':'No profile checkpoint is pending. Respond to the client without extracting profile facts')
     // Finish the initial (non-generating) history before sending the actual human input.
     send({clientContent:{turns:[...history,...director.clientContent.turns],turnComplete:true}})
     if(audio){
      send({realtimeInput:{activityStart:{}}})
      for(let offset=0;offset<audio.length;offset+=12800)send(geminiLivePcmMessage(audio.subarray(offset,offset+12800)))
      send({realtimeInput:{activityEnd:{}}})
     }else send({realtimeInput:{text:user}})
     submitted=true;return
    }
    if(!submitted)return fail()
    if(frame.toolCall){
     const calls=frame.toolCall.functionCalls
     if(!checkpoint||answerCheck||!Array.isArray(calls)||calls.length!==1||calls[0].name!==checkName||
       typeof calls[0].id!=='string'||!calls[0].id||calls[0].id.length>256||!calls[0].args||typeof calls[0].args!=='object')return fail()
     answerCheck=calls[0].args
     send({toolResponse:{functionResponses:[{id:calls[0].id,name:checkName,response:{received:true,clientConfirmed:false}}]}})
    }
    if(event.input){input=appendGeminiLiveTranscript(input,event.input);if(input.length>600)return fail()}
    if(event.output){output=appendGeminiLiveTranscript(output,event.output);if(output.length>700)return fail()}
    if(voice)for(const chunk of event.audio){const bytes=Buffer.from(chunk,'base64');audioBytes+=bytes.length
     if(!bytes.length||bytes.length%2||audioBytes>1_440_000)return fail()
     outputAudio.push(bytes)}
    if(event.turnComplete)turnComplete=frame.serverContent.interactionStatus!=='IN_PROGRESS'
    // The provider's committed inputTranscription can follow turnComplete. Interim input never becomes evidence.
    if(turnComplete&&output.trim()&&(!audio||input.trim())){
     finish({provider:'gemini_live',outputText:output.trim(),text:JSON.stringify({message:output.trim(),answerCheck}),inputText:audio?input.trim():user,
      ...(outputAudio.length?{audio:{mimeType:'audio/pcm;rate=24000',data:Buffer.concat(outputAudio).toString('base64')}}:{})})
    }
   }catch{fail()}
  })
  if(signal?.aborted)fail()
 })
}
