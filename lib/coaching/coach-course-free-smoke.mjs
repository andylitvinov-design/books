import {randomUUID} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import speech from './fixtures/acquaintance-speech.json' with {type:'json'}
import {CLARITY_COURSE_IDS} from './clarity-course.mjs'
import {COACH_PROGRAM_GROUPS} from './coach-program-topics.mjs'
import {BUSINESS_DAYBOOK_COACH_IDS} from './business-daybook-coach-scenarios.mjs'
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {coachCourseLiveInstruction} from './coach-course-journey.mjs'
import {antiStressLiveInstruction} from './anti-stress-course.mjs'
import {lockedCoachSessionVoice,coachVocalDelivery} from './gemini-voice-catalog.mjs'
import {antiStressMiniVoice} from './anti-stress-mini.mjs'
import {geminiLiveDuplexSetup} from './gemini-live-transport.mjs'
import {openAcquaintanceFreeDuplex} from './acquaintance-free-duplex.mjs'
import {authorizedAcquaintanceFreeProject} from './gemini-unbilled-project.mjs'
import {mayRenderPublicGeminiAudio} from './gemini-public-audio-regions.mjs'
import {publicLivePracticeSelection} from './coach-public-live-catalog.mjs'

// A provider smoke, not a course run: the only inputs are public catalogue
// identifiers and two bundled synthetic speech samples. No real microphone,
// client memory, arbitrary prompt, protocol write or course-completion claim.
export const COURSE_FREE_SMOKE_IDS=Object.freeze([...CLARITY_COURSE_IDS,
  ...COACH_PROGRAM_GROUPS.find(g=>g.id==='goal').sessions.map(s=>s.id),
  ...BUSINESS_DAYBOOK_COACH_IDS,...ANTI_STRESS_SESSION_IDS])
export const isCourseFreeSmokeId=id=>typeof id==='string'&&COURSE_FREE_SMOKE_IDS.includes(id)
const failure='ACQUAINTANCE_FREE_UNAVAILABLE'
const keys=['country','locale','personaId','courseSessionId']
const turns=Object.freeze([['first','continuity'],['second','direction']])
const words=text=>text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]+/gu)||[]
function verifiedInput(actual,expected){
  if(typeof actual!=='string'||!actual.trim())return false
  const heard=new Set(words(actual)), expectedWords=words(expected).filter(w=>w.length>=3)
  return expectedWords.length>0&&heard.has(expectedWords.at(-1))&&expectedWords.filter(w=>heard.has(w)).length>=Math.ceil(expectedWords.length*.6)
}
export function buildCourseFreeSmokeSetup({courseSessionId,locale,personaId,model}){
  if(!isCourseFreeSmokeId(courseSessionId)||!['en','ru','es'].includes(locale)||!PUBLIC_COACH_PERSONA_IDS.includes(personaId))throw Error(failure)
  const therapy=ANTI_STRESS_SESSION_IDS.includes(courseSessionId),mode=therapy?'therapy':'coaching'
  // Spanish production voice identity is unapproved. Reuse the existing
  // explicitly synthetic-only audition map, never an English fallback.
  const voice=lockedCoachSessionVoice(personaId,locale)??(locale==='es'?antiStressMiniVoice(personaId,locale,{synthetic:true})?.voiceName:null)
  if(!voice)throw Error(failure)
  const {setup}=geminiLiveDuplexSetup(model,voice,locale,mode)
  const course=therapy?antiStressLiveInstruction(courseSessionId,locale):coachCourseLiveInstruction(courseSessionId,locale)
  return {setup:{...setup,systemInstruction:{parts:[{text:[
    course, 'TRAINING ONLY: the incoming audio is prerecorded fictional sample speech, not an actual client.',
    'Answer the current fictional utterance briefly and naturally, in the selected session language. Do not ask for real personal, sensitive or confidential information, do not request a profile, do not claim access to memory or a saved result. No clinical service or medical advice.',
    coachVocalDelivery(personaId,locale,voice,mode)
  ].join('\n')}]}}}
}
export function runCourseFreeSmoke(selection,options){
  return runCourseFreeAudio(selection,options,false)
}
export function runCoursePublicPractice(selection,options){
  return runCourseFreeAudio(selection,options,true)
}
function buildPublicPracticeSetup({practice,locale,personaId,model}){
  const voice=lockedCoachSessionVoice(personaId,locale)
  if(!voice)throw Error(failure)
  const mode=practice.relax?'therapy':'coaching'
  const {setup}=geminiLiveDuplexSetup(model,voice,locale,mode)
  return {setup:{...setup,systemInstruction:{parts:[{text:[
    'Public general educational practice, not a personal coaching or clinical session.',
    'Topic: '+practice.prompt+'. Respond in '+(locale==='ru'?'Russian':'English')+'.',
    'At most two short sentences. No personal questions, health questions, diagnosis, medical advice, trauma work, breath holding or forced breathing. Do not claim prior knowledge or a personal result. Keep eyes open and breathe naturally; all exercises are optional.',
    coachVocalDelivery(personaId,locale,voice,mode)
  ].join('\n')}]}}}
}
async function runCourseFreeAudio(selection,{
  env=process.env,getAccessToken,signal:callerSignal,deadlineAt:requestDeadline,
  reserveAttempt,reserveConnection,settleConnection,onEvent,now=Date.now,
  verifyProject=authorizedAcquaintanceFreeProject,openSession=openAcquaintanceFreeDuplex
}={},publicPractice=false){
  const practiceSelection=publicPractice&&selection?publicLivePracticeSelection({courseSessionId:selection.courseSessionId,commandId:selection.commandId}):null
  if(!selection||Object.keys(selection).length!==(publicPractice?5:4)||Object.keys(selection).some(k=>!keys.includes(k)&&!(publicPractice&&k==='commandId'))||
    (publicPractice?(!practiceSelection||!['en','ru'].includes(selection.locale)||!lockedCoachSessionVoice(selection.personaId,selection.locale)):!isCourseFreeSmokeId(selection.courseSessionId))||!PUBLIC_COACH_PERSONA_IDS.includes(selection.personaId)||
    !['en','ru','es'].includes(selection.locale)||!mayRenderPublicGeminiAudio(selection.country)||
    env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED!=='true'||
    typeof reserveAttempt!=='function'||typeof reserveConnection!=='function'||typeof settleConnection!=='function')throw Error(failure)
  const startedAt=now(),limit=publicPractice?60000:120000,deadlineAt=Math.min(requestDeadline??startedAt+limit,startedAt+limit)
  if(!Number.isSafeInteger(deadlineAt)||deadlineAt<=startedAt)throw Error(failure)
  const deadline=AbortSignal.timeout(deadlineAt-startedAt)
  const signal=callerSignal?AbortSignal.any([deadline,callerSignal]):deadline
  const {country,courseSessionId,personaId,locale}=selection
  signal.throwIfAborted()
  await reserveAttempt()
  const project=await verifyProject({env,country,getAccessToken,signal})
  const setup=publicPractice?buildPublicPracticeSetup({practice:practiceSelection.practice,locale,personaId,model:project.model}):
    buildCourseFreeSmokeSetup({courseSessionId,locale,personaId,model:project.model})
  signal.throwIfAborted()
  const maxSeconds=Math.min(limit/1000,Math.ceil((deadlineAt-now())/1000))
  if(maxSeconds<1)throw Error(failure)
  const binding=await reserveConnection({project,protocolId:randomUUID(),maxSeconds})
  if(!binding||!Number.isSafeInteger(binding.expiresAtMs)||!Number.isSafeInteger(binding.admissionExpiresAtMs)||
    !Number.isInteger(binding.reservedSeconds)||binding.reservedSeconds<1||binding.reservedSeconds>maxSeconds){
    if(binding)await settleConnection(binding,null)
    throw Error(failure)
  }
  const providerDeadline=Math.min(deadlineAt,binding.expiresAtMs)
  let session,settled=false,entered=false,settlementStarted=false
  const onClosed=async receipt=>{
    settlementStarted=true
    settled=await settleConnection(binding,receipt)===true
    return settled
  }
  const clock=active=>onEvent?.({type:'clock',remainingMs:Math.max(0,Math.min(providerDeadline,
    active?.deadlineAt??now()+binding.reservedSeconds*1000)-now()),dailyAllowance:{
    remainingSeconds:binding.remainingSeconds+binding.reservedSeconds,
    resetAt:binding.resetAt,timezone:binding.timezone,busy:true,active:Boolean(active)}})
  try{
    signal.throwIfAborted()
    if(providerDeadline<=now()||now()>binding.admissionExpiresAtMs)throw Error('ACQUAINTANCE_FREE_PROJECT_UNVERIFIED')
    entered=true
    session=await openSession({...project,setup,signal,deadlineAt:providerDeadline,admissionExpiresAtMs:binding.admissionExpiresAtMs,
      activeSeconds:binding.reservedSeconds,onClosed,onActive:clock})
    if(typeof session?.speak!=='function'||typeof session?.finish!=='function'||typeof session?.close!=='function')throw Error(failure)
    clock()
    if(publicPractice){
      onEvent?.({type:'stage',stageId:'practice'})
      const result=await session.speak({publicCommand:{courseSessionId,commandId:selection.commandId},signal,
        onAudio:audio=>onEvent?.({type:'audio',stageId:'practice',audio})})
      const outputBytes=typeof result?.audio?.data==='string'?Buffer.byteLength(result.audio.data,'base64'):0
      if(!result?.outputTranscript?.trim()||result.audio?.mimeType!=='audio/pcm;rate=24000'||outputBytes<4800||
        !Number.isSafeInteger(result.latencyMs)||result.latencyMs<0||result.latencyMs>60000)throw Error(failure)
      onEvent?.({type:'turn',stageId:'practice',outputTranscript:result.outputTranscript})
      if(!await session.finish()||!settled)throw Error(failure)
      return {provider:'gemini_live_free',model:project.model,courseSessionId,commandId:selection.commandId,
        scope:'public_practice',closed:true,outputBytes,latencyMs:result.latencyMs}
    }
    const receipts=[]
    for(const [stageId,fixtureId] of turns){
      signal.throwIfAborted()
      if(now()>=providerDeadline)throw Error(failure)
      const {phrase,pcmGzip}=speech[locale][fixtureId]
      const pcm=gunzipSync(Buffer.from(pcmGzip,'base64'),{maxOutputLength:256000})
      onEvent?.({type:'stage',stageId})
      const result=await session.speak({pcm,signal,
        directive:'Respond to the fictional sample in one short spoken sentence. Do not claim a course result.',
        onAudio:audio=>onEvent?.({type:'audio',stageId,audio})})
      const outputBytes=typeof result?.audio?.data==='string'?Buffer.byteLength(result.audio.data,'base64'):0
      if(!verifiedInput(result?.inputTranscript,phrase)||!result?.outputTranscript?.trim()||
        result.audio.mimeType!=='audio/pcm;rate=24000'||outputBytes<4800||
        !Number.isSafeInteger(result.latencyMs)||result.latencyMs<0||result.latencyMs>120000)throw Error(failure)
      receipts.push({stageId,inputVerified:true,outputVerified:true,latencyMs:result.latencyMs,outputBytes})
      onEvent?.({type:'turn',stageId,inputTranscript:result.inputTranscript,outputTranscript:result.outputTranscript})
    }
    if(!await session.finish()||!settled)throw Error(failure)
    return {provider:'gemini_live_free',model:project.model,courseSessionId,scope:'synthetic_transport_only',closed:true,turns:receipts}
  }catch(error){
    if(session&&!settlementStarted)await session.close()
    // If socket construction was entered but did not return a handle, only
    // its actual onClosed callback may release the reservation.
    else if(!entered&&!settlementStarted)await onClosed({elapsedMs:0,observedEndMs:Math.min(now(),binding.expiresAtMs)})
    throw error
  }
}
