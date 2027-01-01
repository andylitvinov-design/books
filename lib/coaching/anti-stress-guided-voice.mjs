import {VARIED_REST_RELEASE,variedRestCoursePractice,singlePracticeAffirmatives} from './express-relax-varied-practices.mjs'
import {DEEP_REST_TIMING,deepRestBudget,deepRestScript,deepRestCoachIds} from './express-deep-rest.mjs'
import {expressPracticeBudget,expressQuietPauseMs,expressTimingForCoach,isFiveMinuteExpressCoach} from './express-dialogue-timing.mjs'
import {nativeMiniRelaxLesson,expressRelaxProposal} from './express-relax.mjs'
import {livePracticeBudget} from './express-live-practice-quality.mjs'
import {expressAttunementInvitation} from './express-relax-attunement.mjs'
// Runtime-only public practice timing. Do not rewrite published protocol editions,
// change entitlement, infer a clinical result or certify private course progress.
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {nativePracticePermissionAliases} from './native-consent-caption.mjs'
const windows=Object.freeze({
 anti_stress_mini:{ids:['contact','state','need','resource','ground','integration'],bounds:[0,20,45,70,105,150,180],practice:'ground',min:30,max:45,aim:40,method:'Guide one neutral contact-with-chair or external orientation exercise.'},
 anti_stress_ground:{ids:['contact','checkin','need','resources','practice','transfer'],bounds:[0,120,240,360,540,780,900],practice:'practice',min:180,max:300,aim:240,method:'Guide a grounding meditation using a fictional neutral supportive image or a simple nonvisual external anchor; no personal disclosure.'},
 anti_stress_calm:{ids:['contact','checkin','prepare','practice','reflect','transfer'],bounds:[0,120,240,360,600,780,900],practice:'practice',min:180,max:300,aim:240,method:'Guide gentle relaxation using unforced natural breathing, comfortable shoulders or a neutral external focus; no breath holds.'},
 anti_stress_resource:{ids:['contact','checkin','prepare','practice','reflect','transfer'],bounds:[0,120,240,360,600,780,900],practice:'practice',min:180,max:300,aim:240,method:'Guide a supportive resource meditation using an ordinary neutral anchor or fictional supportive phrase, followed by one optional small everyday reminder.'}
})
const invites={en:'Would you like me to guide this general practice now?',ru:'Хотите, чтобы я сейчас провёл эту общую практику?'}
const practiceInvite=(sessionId,locale,coachId,releaseId)=>releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(coachId,locale)?.permission:invites[locale]&&(sessionId==='anti_stress_mini'&&nativeMiniRelaxLesson(coachId)?(expressAttunementInvitation(coachId,locale)||expressRelaxProposal(coachId,locale)+' '+invites[locale]):invites[locale])
const affirm={en:new Set(['yes','yes please','yes i would','sure','please do']),ru:new Set(['да','да пожалуйста','да хочу','давайте','согласен','согласна'])}
const expressAffirm={en:new Set([...affirm.en,'ready','i am ready','yes i am ready','yes ready','yes of course']),ru:new Set([...affirm.ru,'готов','готова','да готов','да готова','да я готов','да я готова','да конечно','да давайте'])}
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[«»“”"']/gu,'').replace(/[.,!?…:;]/gu,' ').replace(/\s+/gu,' ').trim():''
function voiceWindow(sessionId,coachId,deepRest=false){
 if(deepRest&&(sessionId!=='anti_stress_mini'||!deepRestCoachIds.includes(coachId)))throw Error('ANTI_STRESS_GUIDED_VOICE_INVALID')
 const w=windows[sessionId],p=deepRest?DEEP_REST_TIMING:expressTimingForCoach(coachId)
 return sessionId==='anti_stress_mini'&&nativeMiniRelaxLesson(coachId)?{...w,bounds:p.stageBounds,min:p.minPracticeSeconds,max:p.maxPracticeSeconds,aim:p.targetPracticeSeconds}:w
}
export function antiStressGuidedVoicePlan(scenario,coachId=null,{deepRest=false}={}){
 const w=voiceWindow(scenario?.sessionId,coachId,deepRest)
 if(!w||(!(isFiveMinuteExpressCoach(coachId)&&scenario.sessionId==='anti_stress_mini'&&scenario.durationSeconds===180)&&scenario.durationSeconds!==w.bounds.at(-1))||scenario.stages?.length!==6||scenario.stages.some((s,i)=>s.id!==w.ids[i]))throw Error('ANTI_STRESS_GUIDED_VOICE_INVALID')
 return {sessionId:scenario.sessionId,durationSeconds:w.bounds.at(-1),practiceStage:w.practice,minPracticeSeconds:w.min,maxPracticeSeconds:w.max,targetPracticeSeconds:w.aim,stages:scenario.stages.map((stage,i)=>({...stage,from:w.bounds[i],to:w.bounds[i+1]}))}
}
export function antiStressGuidedVoiceStage(plan,elapsedSeconds){
 if(!plan||!Number.isFinite(elapsedSeconds)||elapsedSeconds<0)return null
 return plan.stages.find(s=>elapsedSeconds>=s.from&&elapsedSeconds<s.to)?.id??(elapsedSeconds>=plan.durationSeconds?plan.stages.at(-1).id:null)
}
export function antiStressGuidedVoiceInstruction(scenario,locale,personaId=null,{deepRest=false,releaseId}={}){
 const p=antiStressGuidedVoicePlan(scenario,personaId,{deepRest}),w=windows[p.sessionId],invite=practiceInvite(p.sessionId,locale,personaId,releaseId)
 const method=p.sessionId==='anti_stress_mini'?nativeMiniRelaxLesson(personaId)?.cue||w.method:w.method
 const reflection=p.sessionId==='anti_stress_mini'&&nativeMiniRelaxLesson(personaId)?'one optional neutral feedback question, a response to the feedback, then the separate mandatory readiness-to-finish question and a warm closing only after explicit confirmation':p.sessionId==='anti_stress_mini'?'brief neutral feedback on the exercise, followed by the closing preference if time permits, without personal or health details':'an optional fictional reflection'
 if(!invite)throw Error('ANTI_STRESS_GUIDED_VOICE_INVALID')
 if(deepRest)return 'GUIDED AUDIO PRACTICE: spoken live, not a description, three distinct authored blocks, slowly, one block per audio turn with quiet space, not a summary. Before the first quiet space explain that you will return automatically; do not ask the client to say continue. Wait for a real affirmative reply to the separate practice invitation; no practice on silence or refusal. Do not return or ask feedback before application return cue after 120 seconds unless the person interrupts or stops. Reserve time for separate feedback and explicit readiness-to-finish turns; optional private self-rating stays in first-party UI. '+deepRestScript(personaId,locale,releaseId).join(' | ')
 return 'GUIDED AUDIO PRACTICE: '+method+' The exercise is spoken live, not a description, article, separate recording or text meditation. Target '+p.minPracticeSeconds+'–'+p.maxPracticeSeconds+' seconds including comfortable quiet pauses; do not rush or extend the session. Respond to the client first, then ask exactly this one separate invitation with no other question, in the selected language: '+invite+' Wait for a real affirmative reply; no practice on silence or refusal. After permission, give one brief gentle spoken cue and explain once that you will return to guide them after a comfortable quiet pause. Do not ask them to say continue. Allow interruption or stopping. The application may send a fixed nonhuman pacing cue only after an explicit yes and completed audio playback; do not read that cue aloud or treat it as human speech or evidence. A continuation cue means speak one short next instruction, then allow silence; a return cue means gently orient to the room and invite '+reflection+'. Respond to actual human speech before any pacing cue. If uncomfortable, stop; no forcing or personal disclosures. Leave time for safe closure. Never mark a practice successful or saved based on a timer.'
}
// A sent pacing cue is not evidence of audible guidance. Only retry a
// completed, audio-free reply; an unresolved provider turn must never be
// duplicated on the same socket. This guard belongs to the admitted run.
export function createNativePracticeCueWatchdog({timeoutMs=12000,retryDelayMs=800}={}){
 let pending=null
 const cancel=()=>{pending=null}
 function arm(cue,now){pending={cue,deadline:now+timeoutMs,retryAt:null,retried:false,receivedAudio:false}}
 function noteAudio(){if(pending)pending.receivedAudio=true}
 function complete(now){
  if(pending&&!pending.receivedAudio&&!pending.retried&&pending.retryAt===null)pending.retryAt=now+retryDelayMs
 }
 function poll(now,canRetry=false){
  if(!pending)return null
  if(now>=pending.deadline){cancel();return {kind:'stalled'}}
  if(canRetry&&pending.retryAt!==null&&now>=pending.retryAt&&!pending.receivedAudio){
   pending.retried=true;pending.retryAt=null;pending.deadline=now+timeoutMs
   return {kind:'retry',cue:pending.cue}
  }
  return null
 }
 return {arm,noteAudio,complete,poll,cancel,audible:cancel,isPending:()=>pending!==null}
}
// Browser-only public nonpersonal rehearsal. Exact invitation and unambiguous
// reply; no consent from a clock, model claim, partial caption or control cue.
// Any actual speech/interruption, mute or reconnect cancels automatic pacing.
// A visibility pause may retain a fully delivered cue boundary on the same
// admitted socket. Time spent parked never advances the practice clock.
// All returned text is constant app control data, never a personal record.
export function createAntiStressGuidedVoicePacer(sessionId,locale,{canStart=()=>sessionId!=='anti_stress_mini',coachId=null,resuming=false,qualityRuntime=false,deepRest=false,releaseId}={}){
 const w=voiceWindow(sessionId,coachId,deepRest),express=sessionId==='anti_stress_mini'&&Boolean(nativeMiniRelaxLesson(coachId)),invite=practiceInvite(sessionId,locale,coachId,releaseId),answers=sessionId==='anti_stress_mini'&&nativeMiniRelaxLesson(coachId)?expressAffirm[locale]:affirm[locale]
 if(!w||!invite||!answers)throw Error('ANTI_STRESS_GUIDED_VOICE_INVALID')
 const singleInvite=releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(coachId,locale)?.singleInvitation:null
 const matchesInvite=(text,question)=>Boolean(question)&&(norm(text)===norm(question)||(express&&text.trim().endsWith('?')&&[...text.matchAll(/[.!…]\s+/gu)].some(b=>{const i=b.index+b[0].length;return !/[?？¿«»“”"]/u.test(text.slice(0,i))&&norm(text.slice(i))===norm(question)})))
 const timing=deepRest?DEEP_REST_TIMING:expressTimingForCoach(coachId)
 const transcript=createAntiStressObservedTranscript()
 const idx=w.ids.indexOf(w.practice),earliest=express?0:w.bounds[1],to=w.bounds[idx+1]
 const pauseMs=deepRest?timing.quietPauseMs:express?expressQuietPauseMs(coachId):w.max===45?14000:26000
 let offered=false,singleOffered=false,active=false,completeAudio=false,turnAudio=false,playing=false,playedAt=null,finishAt=null,startedAt=null,turnPlaybackAt=null,issued=1,pausedAt=null,replayPending=false
 const reset=()=>{offered=false;singleOffered=false;active=false;completeAudio=false;turnAudio=false;playing=false;playedAt=null;finishAt=null;startedAt=null;turnPlaybackAt=null;issued=1;pausedAt=null;replayPending=false;transcript.reset()}
 const cancelActive=()=>{if(active)reset()}
 // Only a fully captioned and audio-backed model turn can be retained.
 // If scheduled playback was cut, replay its instruction, not its next cue.
 function pauseAtBoundary(now){
  if(!active||pausedAt!==null||!completeAudio||(!playing&&playedAt===null)||!Number.isSafeInteger(now))return false
  pausedAt=now
  if(playing){replayPending=true;playing=false;completeAudio=false;playedAt=null}
  transcript.reset()
  return true
 }
 // The existing PCM queue drained without another provider response while
 // parked. Keep the quiet interval frozen until the client explicitly resumes.
 function finishParkedPlayback(){
  if(!active||pausedAt===null||!replayPending)return false
  replayPending=false;completeAudio=true;playing=false;playedAt=pausedAt
  return true
 }
 function resumeAfterPause(now){
  if(pausedAt===null||!Number.isSafeInteger(now)||now<pausedAt||now-pausedAt>600000){reset();return false}
  const delta=now-pausedAt
  if(finishAt!==null)finishAt+=delta
  if(playedAt!==null)playedAt+=delta
  if(startedAt!==null)startedAt+=delta
  if(turnPlaybackAt!==null)turnPlaybackAt+=delta
  pausedAt=null
  return active
 }
 function observe(content,now,elapsed,effectiveRemaining=timing.durationSeconds-elapsed,verifiedPracticeConsent=false,awaitingPracticeCue=false){
  if(!content||pausedAt!==null||!Number.isSafeInteger(now)||!Number.isFinite(elapsed))return
  if(content.interrupted===true){reset();return}
  if(active&&(content.inputRejected===true||typeof content.inputTranscription?.text==='string'&&content.inputTranscription.text.trim())){reset();return}
  const rows=transcript.observe(content,now)
  let coachTurn=false
  for(const row of rows){
   if(row.role==='client'){
    // Reuse fresh question-bound permission; never infer agreement from silence.
    const direct=typeof row.text==='string'&&!/[?？¿]/u.test(row.text)&&!/^\s*[«“"'‘]/u.test(row.text)&&
     (answers.has(norm(row.text))||singleOffered&&singlePracticeAffirmatives[locale]?.includes(norm(row.text))||(nativePracticePermissionAliases[locale]||[]).some(a=>norm(a)===norm(row.text)))
    if(row.rejected!==true&&(verifiedPracticeConsent===true||offered&&direct)&&elapsed>=earliest&&elapsed<to&&canStart()===true){
     const remaining=(to-elapsed)*1000
     const seconds=express?(deepRest?deepRestBudget(elapsed,effectiveRemaining):(qualityRuntime?livePracticeBudget:expressPracticeBudget)(elapsed,effectiveRemaining,coachId)):remaining>=w.min*1000?Math.min(w.aim,remaining/1000):null
     if(seconds!==null){active=true;issued=1;startedAt=deepRest?turnPlaybackAt:null;finishAt=now+seconds*1000}
    }
    offered=false;singleOffered=false
   }else if(row.role==='coach'){
    coachTurn=true
    singleOffered=matchesInvite(row.text,singleInvite)&&turnAudio
    if((matchesInvite(row.text,invite)||singleOffered)&&turnAudio){active=false;offered=true;finishAt=null}
    else offered=false
   }
  }
  if(content.turnComplete===true){
   const hadAudio=turnAudio
   completeAudio=hadAudio&&(coachTurn||active)
   turnAudio=false;turnPlaybackAt=null
   if(!rows.length&&!hadAudio&&!awaitingPracticeCue){active=false;offered=false;singleOffered=false}
  }
 }
 function noteAudio(){if(!turnAudio){playedAt=null;turnPlaybackAt=null}turnAudio=true;completeAudio=false}
 function playbackStart(now){playing=true;playedAt=null;if(deepRest&&Number.isSafeInteger(now)){if(turnAudio&&turnPlaybackAt===null)turnPlaybackAt=now;if(active&&startedAt===null)startedAt=now}}
 function playbackEnd(now){playing=false;playedAt=Number.isSafeInteger(now)?now:null}
 function nextCue(now,elapsed,effectiveRemaining=(express?timing.durationSeconds:w.bounds.at(-1))-elapsed){
  if(!active||pausedAt!==null||!Number.isSafeInteger(now)||!Number.isFinite(elapsed))return null
  if(elapsed<earliest||!Number.isFinite(effectiveRemaining)||effectiveRemaining<=10||(express&&elapsed>=timing.durationSeconds-10)){reset();return null}
  if(replayPending){
   if(!Number.isFinite(effectiveRemaining)||effectiveRemaining<=timing.closingReserveSeconds+10){reset();return null}
   replayPending=false
   return {realtimeInput:{text:'[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] The previously authorized meditation audio was interrupted by a technical screen pause. Repeat ONLY the current unfinished short instruction, from its beginning, in the selected language. '+(deepRest?'Use authored block '+issued+' of 3: '+deepRestScript(coachId,locale,releaseId)[issued-1]+' ':'Do not advance to the next instruction. ')+'Then allow the usual quiet pause. No new question, greeting, consent, or claim of completion. Do not read this control event aloud.'}}
  }
  if(!completeAudio||playing||playedAt===null)return null
  const pause=pauseMs
  const lead=express?timing.returnLeadMs:10000
  const minimumMet=!deepRest||startedAt!==null&&now-startedAt>=120000
  const reserveReached=deepRest&&(elapsed>=to||effectiveRemaining<=timing.closingReserveSeconds)
  const closing=deepRest?(reserveReached||minimumMet&&now>=finishAt):qualityRuntime&&express&&isFiveMinuteExpressCoach(coachId)?now>=finishAt:now>=finishAt||elapsed>=to||finishAt-now<=lead||(express&&(elapsed>=to-lead/1000||effectiveRemaining<=timing.closingReserveSeconds+lead/1000))
  // A depleted practice window is not a completed exercise. Return gently
  // while the closing reserve is still available, rather than silently
  // resetting and leaving the listener waiting for the next instruction.
  const incomplete=deepRest&&closing&&(!minimumMet||issued<3)
  if(!closing&&(now-playedAt<pause||(express&&issued>=3)))return null
  const cueNumber=issued+1
  if(closing)reset()
  else{issued++;completeAudio=false;playedAt=null}
  return {realtimeInput:{text:closing?
   '[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] '+(incomplete?'The planned practice is incomplete; acknowledge that it ended early without claiming success or improvement. ':'')+'Gently speak a brief return-to-the-room cue now; then leave space and invite '+(deepRest?'the authored feedback question alone; wait for the actual answer and acknowledge it. Private self-rating is handled separately by first-party UI. Ask readiness to finish only in a later standalone turn, and never close without its own confirmation.':express?'one optional neutral feedback question. Respond to the answer, then ask the separate readiness-to-finish question and wait for explicit confirmation before closing.':sessionId==='anti_stress_mini'?'brief neutral feedback on the exercise before the closing preference, without personal or health details.':'an optional fictional reflection.')+' Do not read this control event aloud.':
   '[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] If still welcome, '+(deepRest?'speak only authored block '+cueNumber+' of 3 for the chosen variant slowly, no new question: '+deepRestScript(coachId,locale,releaseId)[cueNumber-1]+' ':express?'speak only authored cue '+cueNumber+' of 3 for the chosen variant. No new question. ':'speak one short next cue for the current general practice. ')+'Then allow a quiet pause. Do not read this control event aloud.'}}
 }
 function quietRemainingMs(now,elapsed,effectiveRemaining){
  if(!active||pausedAt!==null||!completeAudio||playing||playedAt===null||!Number.isFinite(now)||!Number.isFinite(elapsed)||!Number.isFinite(effectiveRemaining))return null
  const lead=express?timing.returnLeadMs:10000
  const reserve=deepRest?Math.max(0,120000-(now-(startedAt??now))):0
  const untilReturn=deepRest?Math.min(Math.max(reserve,finishAt-now),(to-elapsed)*1000,(effectiveRemaining-timing.closingReserveSeconds)*1000):qualityRuntime&&express&&isFiveMinuteExpressCoach(coachId)?finishAt-now:Math.min(finishAt-now-lead,(to-elapsed)*1000,express?(effectiveRemaining-timing.closingReserveSeconds)*1000-lead:Infinity)
  const untilCue=express&&issued>=3?Infinity:playedAt+pauseMs-now
  return Math.max(0,Math.min(untilReturn,untilCue))
 }
 return {observe,noteAudio,playbackStart,playbackEnd,cancelActive,reset,nextCue,pauseAtBoundary,finishParkedPlayback,resumeAfterPause,isActive:()=>active,isQuiet:()=>active&&pausedAt===null&&completeAudio&&!playing&&playedAt!==null,quietRemainingMs}
}
