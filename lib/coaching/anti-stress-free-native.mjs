// Owner-only rehearsal for deliberate nonpersonal speech. Native PCM, not
// anonymization or personal coaching. No transcript, profile or history relay.
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,MY_GROUND_TEMPLATE_VERSION,antiStressScenario,antiStressMiniScenario} from './anti-stress-course.mjs'
import {CLARITY_COURSE_IDS} from './clarity-course.mjs'
import {CLARITY_NATIVE_SEGMENT_SECONDS} from './clarity-native-progress.mjs'
import {lockedCoachSessionVoice,coachVocalDelivery} from './gemini-voice-catalog.mjs'
import {geminiLiveDuplexSetup,isGeminiLivePcmMessage,readGeminiLiveServerMessage} from './gemini-live-transport.mjs'
export const ANTI_STRESS_NATIVE_MODEL='gemini-3.1-flash-live-preview'
export const ANTI_STRESS_NATIVE_TOPICS=Object.freeze([ANTI_STRESS_MINI_SESSION_ID,...ANTI_STRESS_SESSION_IDS])
export const CLARITY_NATIVE_TOPICS=Object.freeze([...CLARITY_COURSE_IDS])
export const ACQUAINTANCE_NATIVE_TOPICS=Object.freeze(['acquaintance_public'])
const programTopics=program=>program==='anti-stress'?ANTI_STRESS_NATIVE_TOPICS:program==='clarity'?CLARITY_NATIVE_TOPICS:program==='acquaintance'?ACQUAINTANCE_NATIVE_TOPICS:[]
const topics=Object.freeze({
 anti_stress_ground:'general optional grounding, attention to the chair and surroundings',
 anti_stress_calm:'general optional relaxation and ordinary natural breathing without breath control',
 anti_stress_resource:'general examples of ordinary pleasant activities and rest',
 anti_stress_mini:'a short general nonclinical relaxation exercise',
 acquaintance_public:'a friendly general conversation about coaching methods and what an imaginary first conversation could be like; no personal profile or real-world private facts',
 clarity_day_1:'a fictional learner explores a life balance framework and general examples of values and needs',
 clarity_day_2:'a fictional learner compares development directions and nonpersonal examples of resources and support',
 clarity_day_3:'a fictional learner formulates a realistic goal and chooses a small practical first step'
})
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const fail=()=>{throw Error('ANTI_STRESS_NATIVE_UNAVAILABLE')}
export function readAntiStressNativeEntry(value,owner,program='anti-stress'){
 if(typeof value!=='string'||value.length>1024)fail()
 const row=JSON.parse(value)
 if(!exact(row,['type','accountId','personaId','locale','courseSessionId','adult','nonpersonalOnly','voiceConsent'])||
   row.type!=='hh_anti_stress_native_enter'||row.accountId!==owner||!owner||
   row.adult!==true||row.nonpersonalOnly!==true||row.voiceConsent!==true||
   !programTopics(program).includes(row.courseSessionId)||!['en','ru'].includes(row.locale)||
   !lockedCoachSessionVoice(row.personaId,row.locale))fail()
 return {personaId:row.personaId,locale:row.locale,courseSessionId:row.courseSessionId}
}
export function antiStressNativeSetup(selection,program='anti-stress'){
 const {personaId,locale,courseSessionId}=selection,voice=lockedCoachSessionVoice(personaId,locale)
 if(!voice||!['en','ru'].includes(locale)||!programTopics(program).includes(courseSessionId)||!Object.hasOwn(topics,courseSessionId))fail()
 const coaching=program!=='anti-stress',mode=coaching?'coaching':'therapy'
 const scenario=program!=='anti-stress'?null:courseSessionId===ANTI_STRESS_MINI_SESSION_ID?antiStressMiniScenario(locale):antiStressScenario(courseSessionId,locale,{version:courseSessionId===ANTI_STRESS_SESSION_IDS[0]?MY_GROUND_TEMPLATE_VERSION:undefined})
 if(program==='anti-stress'&&!scenario)fail()
 const {setup}=geminiLiveDuplexSetup(ANTI_STRESS_NATIVE_MODEL,voice,locale,mode)
 delete setup.inputAudioTranscription;delete setup.outputAudioTranscription;delete setup.sessionResumption
 setup.systemInstruction={parts:[{text:[
   program==='acquaintance'?'You are an AI coach introducing your general coaching approach in a nonpersonal practice conversation. Discuss hypothetical examples; do not ask for the speaker’s name, profile, life story, actual circumstances or private facts.':coaching?'You are an AI coach for a fictional, nonpersonal goal-clarity rehearsal, not a personal adviser. Use imaginary cases and general coaching methods; never ask the speaker for their own goals, circumstances or personal profile.':'You are an AI guide for a general, nonclinical relaxation rehearsal, not a therapist or medical professional.',
   'Topic: '+topics[courseSessionId]+'. Speak in '+(locale==='ru'?'Russian':'English')+'.',
   ...(scenario?['Authored public rehearsal roadmap: '+scenario.title+' ('+scenario.version+', '+scenario.durationSeconds+' seconds). Demonstrate the existing stages in order using ONLY a fictional learner, never ask the speaker to disclose their real state or experience. Advisory stage windows: '+scenario.stages.map(s=>s.label+' '+s.from+'–'+s.to+' s').join('; ')+'. General skill: '+scenario.skill+'. No clinical use or personal protocol, and never claim course completion.']:[]),
   'Respond naturally to general nonpersonal speech. Never ask for names, identity, personal circumstances, symptoms, health history, trauma or confidential material. If someone starts sharing such details, ask them not to share further and stop the personal discussion. Do not diagnose or give medical advice. Keep exercises optional, allow stopping, eyes open if preferred, and natural breathing. No breath holding or forced breathing. Do not claim a personal result. Keep answers short and allow interruption.',
   coachVocalDelivery(personaId,locale,voice,mode)
 ].join('\n')}]}
 return setup
}
export function attachAntiStressNative(client,{owner,program='anti-stress',verifyProject,reserve,settle,attempt,delivered,openProvider,uuid,deadlineAt,now=Date.now,schedule=setTimeout,cancel=clearTimeout}){
 if(client?.readyState!==1||!owner||!programTopics(program).length||!Number.isSafeInteger(deadlineAt)||
   [verifyProject,reserve,settle,attempt,delivered,openProvider,uuid].some(fn=>typeof fn!=='function'))fail()
 let started=false,setupSeen=false,ready=false,ended=false,provider=null,binding=null,opening=false,
   activeAt=null,activeDeadline=null,bytes=0,closeSeen=false,settled=false,forced=false,stoppedAt=null,
   timer=null,closeTimer=null,work=Promise.resolve()
 const abort=new AbortController()
 const send=packet=>{if(client.readyState!==1||Number(client.bufferedAmount??0)>=256000)fail();client.send(JSON.stringify(packet))}
 const rearm=(ms,fn)=>{if(timer!==null)cancel(timer);timer=schedule(fn,Math.max(0,ms))}
 async function finishReceipt(observed,code){
   if(settled||!binding)return
   settled=true
   if(closeTimer!==null)cancel(closeTimer)
   const end=program==='clarity'?Math.min(stoppedAt??now(),activeDeadline??binding.expiresAtMs,binding.expiresAtMs,deadlineAt):stoppedAt??now()
   let receipt=null
   if(observed&&(activeAt===null||code===1000&&!forced)&&Number.isSafeInteger(end)&&end>=binding.startedAtMs&&end<=binding.expiresAtMs&&
     (activeAt===null||end>=activeAt&&end-activeAt<=binding.reservedSeconds*1000))
     receipt={elapsedMs:activeAt===null?0:end-activeAt,observedEndMs:end}
   let verified=false
   try{verified=await settle(binding,receipt)===true}catch{}
   try{send({type:'hh_anti_stress_native_end',verified})}catch{}
   try{client.close(1000,'practice ended')}catch{}
 }
 function stop(error=false){
   if(ended)return
   ended=true;ready=false;stoppedAt=now()
   if(timer!==null)cancel(timer)
   if(error)try{send({type:'hh_anti_stress_native_error'})}catch{}
   if(!provider){
     if(!opening&&binding)void finishReceipt(true,1000)
     else if(!opening)try{client.close(1000,'practice ended')}catch{}
     abort.abort();return
   }
   try{provider.socket.close(1000,'practice ended')}catch{forced=true;provider.close()}
   if(!closeSeen)closeTimer=schedule(()=>{forced=true;provider.close();void finishReceipt(false,null);abort.abort()},2000)
 }
 function onProvider(raw){
   if(ended)return
   try{
     if(now()>=(activeDeadline??Math.min(deadlineAt,binding.expiresAtMs))){stop();return}
     const frame=typeof raw==='string'?raw:raw.toString('utf8')
     if(frame.length>600000)fail()
     const value=JSON.parse(frame)
     if(value.error||value.toolCall){stop(true);return}
     const event=readGeminiLiveServerMessage(frame)
     if(event.setupComplete){
       if(setupSeen){stop(true);return}
       setupSeen=true
       work=work.then(async()=>{
         await delivered()
         if(ended||now()>=binding.admissionExpiresAtMs||now()>=binding.expiresAtMs){stop(true);return}
         const remainingMs=Math.min(binding.reservedSeconds*1000,deadlineAt-now(),binding.expiresAtMs-now())
         if(remainingMs<=0)fail()
         ready=true
         send({type:'hh_anti_stress_native_ready',remainingMs})
         rearm(Math.min(deadlineAt,binding.expiresAtMs)-now(),()=>stop())
       }).catch(()=>stop(true))
       return
     }
     if(!ready){if(event.audio.length)stop(true);return}
     if(event.goAway){stop();return}
     if(event.interrupted)send({type:'hh_anti_stress_native_interrupted'})
     for(const data of event.audio)send({type:'hh_anti_stress_native_audio',data})
   }catch{stop(true)}
 }
 async function initialize(frame){
   opening=true
   try{
     const selection=readAntiStressNativeEntry(frame,owner,program)
     // The historical 180-second relay is not the extended direct practice.
     // Fail before admission/reservation rather than silently truncate a lesson.
     if(program==='anti-stress'&&selection.courseSessionId!==ANTI_STRESS_MINI_SESSION_ID)fail()
     await attempt()
     const project=await verifyProject({signal:abort.signal})
     if(ended)return
     const maxSeconds=Math.min(program==='clarity'?CLARITY_NATIVE_SEGMENT_SECONDS:180,Math.floor((deadlineAt-now()-12000)/1000))
     if(maxSeconds<1)fail()
     binding=await reserve({project,protocolId:uuid(),maxSeconds,...(program==='clarity'?{courseSessionId:selection.courseSessionId}:{})})
     if(!binding||!Number.isSafeInteger(binding.startedAtMs)||!Number.isSafeInteger(binding.expiresAtMs)||
       !Number.isSafeInteger(binding.admissionExpiresAtMs)||!Number.isInteger(binding.reservedSeconds)||
       binding.reservedSeconds<1||binding.reservedSeconds>maxSeconds)fail()
     if(ended){stoppedAt=now();await finishReceipt(true,1000);return}
     if(now()>=binding.admissionExpiresAtMs||now()>=binding.expiresAtMs||project.model!==ANTI_STRESS_NATIVE_MODEL)fail()
     const setup=antiStressNativeSetup(selection,program)
     provider=openProvider({apiKey:project.apiKey,signal:abort.signal})
     provider.socket.on('open',()=>{if(!ended)try{provider.send({setup})}catch{stop(true)}})
     provider.socket.on('message',onProvider)
     provider.socket.on('error',()=>stop(true))
     provider.socket.on('unexpected-response',(_request,response)=>{stop(true);try{response.destroy()}catch{}})
     provider.socket.on('close',code=>{
       closeSeen=true
       if(!ended){ended=true;ready=false;stoppedAt=now();if(timer!==null)cancel(timer)}
       void finishReceipt(true,code);abort.abort()
     })
     rearm(Math.min(12000,deadlineAt-now(),binding.expiresAtMs-now()),()=>stop(true))
   }catch{
     if(binding&&!provider){stoppedAt=now();await finishReceipt(true,1000)}
     stop(true)
   }finally{opening=false;if(ended&&!provider&&!binding)try{client.close(1000,'practice ended')}catch{}}
 }
 function onClient(raw){
   if(ended)return
   try{
     const frame=typeof raw==='string'?raw:raw.toString('utf8')
     if(!started){started=true;rearm(30000,()=>stop(true));work=initialize(frame);return}
     if(frame.length>23000)fail()
     const value=JSON.parse(frame)
     if(exact(value,['type'])&&value.type==='hh_anti_stress_native_stop'){stop();return}
     if(!ready||!isGeminiLivePcmMessage(value))fail()
     const at=now()
     if(at>=Math.min(deadlineAt,binding.expiresAtMs,activeDeadline??Infinity)){stop();return}
     const s=value.realtimeInput.audio.data
     const size=s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0)
     if(bytes+size>32000*((at-(activeAt??at))/1000+1))fail()
     provider.send(value);bytes+=size
     if(activeAt===null){
       activeAt=at;activeDeadline=Math.min(deadlineAt,binding.expiresAtMs,at+binding.reservedSeconds*1000)
       rearm(activeDeadline-now(),()=>stop())
     }
   }catch{stop(true)}
 }
 client.on('message',onClient);client.on('close',()=>stop());client.on('error',()=>stop(true))
 rearm(10000,()=>stop(true))
 return {close:()=>stop(),settled:()=>work}
}
