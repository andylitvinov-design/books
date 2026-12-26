import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
// Edition adapter for the existing browser practicePacer. It owns no timer,
// socket or audio player. All events come from the admitted native attempt.
import {attunedRestDeliveryComplete} from './express-relax-attuned-depth.mjs'

const words=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/ё/gu,'е')
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim()

// The local Director may have consumed the completed answer already. A
// continuation, correction and paced fragment must never share a turn.
export function nextAttunedRelaxCue(capture,director,now,elapsedSeconds,remainingSeconds){
 const timing={elapsedSeconds,remainingSeconds}
 const reply=director?.nextContinuation(timing)||capture.takeContinuation()||capture.nextCorrection()
 if(reply)return reply
 const pacer=capture.practicePacer
 const cue=pacer.nextCue(now,elapsedSeconds,remainingSeconds)
 if(!director||!pacer.ownsCue(cue)||director.authorizeGuidedCue(cue,timing))return cue
 // The assignment is unavailable. Return without credit or a second offer.
 pacer.reset()
 return capture.takeContinuation()
}

export function attunedPracticePacer({capture,scope,opening,bodyRows,plan,readHumanSpeech}){
 let current=null,quiet=null,parkedAt=null,ended=false,audioMs=0,quietMs=0,checkInGap=null
 const ids=[]
 const active=()=>!ended&&capture.canPractice()&&!!(current||quiet||ids.length)
 const isQuiet=()=>parkedAt===null&&active()&&quiet!==null
 const quietRemainingMs=now=>isQuiet()?Math.max(0,quiet.afterMs-(now-quiet.from)):null
 function finish(interrupted,noTimeToStart=false){
  if(ended||!capture.canPractice())return
  ended=true
  const evidence={...scope,verified:true,paused:false,stopped:false,connected:true,interrupted,noTimeToStart,
   checkInContinued:capture.practiceCheckIn()==='continued',lastAudioDrained:!current&&ids.length>0,completedBeatIds:ids.slice(),actualAudioMs:audioMs,actualQuietMs:quietMs}
  if(!attunedRestDeliveryComplete(scope,opening,bodyRows,evidence))evidence.incompleteAcknowledged=true
  current=null;quiet=null;parkedAt=null
  capture.recordPracticeDelivery(evidence)
 }
 function reset(){
  if(active()||capture.canPractice())finish(true)
  current=null;quiet=null
 }
 function noteAudio(){
  if(current){current.audio=true;current.drainedAt=null}
  else if(quiet)reset()
  else capture.noteAudio()
 }
 function playbackStart(now){
  if(!current){if(!quiet)capture.playbackStart();return}
  if(!Number.isSafeInteger(now)||!current.audio||now<current.sentAt||current.start!==null&&now<current.start){reset();return}
  // GeminiLivePcmPlayer can schedule many source nodes for one utterance.
  // Its single onEnd drains the queue. Repeated starts do not restart timing.
  if(current.start===null)current.start=now
 }
 function playbackEnd(now){
  if(!current){if(!quiet)capture.playbackEnd();return}
  if(current.start===null||!Number.isSafeInteger(now)||now<=current.start){reset();return}
  current.ms+=now-current.start;current.start=null;current.drainedAt=now;complete()
 }
 function complete(){
  if(!current||!current.caption||!current.audio||current.start!==null||current.drainedAt===null)return
  const b=current.beat
  ids.push(b.id);audioMs+=current.ms
  quiet={from:current.drainedAt,afterMs:b.quietAfterMs,limitMs:b.maxQuietAfterMs}
  current=null
 }
 function observe(content,now,elapsed,remaining,consent,awaitingPracticeCue=false){
  if(!active()||!content)return
  if(checkInGap!==null){if(content.interrupted)reset();return}
  if(content.interrupted||content.inputRejected||content.inputTranscription?.text?.trim()||content.interimInputTranscription?.text?.trim()){reset();return}
  if(!current)return
  const row=current.transcript.observe(content,0).find(turn=>turn.role==='coach')
  if(!content.turnComplete)return
  // The shared watchdog alone owns a retry. Never advance, count silence
  // as delivery or let a caption-only first attempt authenticate the retry.
  if(awaitingPracticeCue&&!current.audio&&!current.retried&&(!row||!row.rejected&&!/[?¿？]/u.test(row.text)&&words(row.text)===words(current.beat.text))){
   current.transcript.reset();current.caption=false;current.silent=true
   return
  }
  if(!row||row.rejected||/[?¿？]/u.test(row.text)||words(row.text)!==words(current.beat.text)){reset();return}
  current.caption=true;complete()
 }
 function nextCue(now,elapsed,remaining){
  if(ended||parkedAt!==null||!capture.canPractice()||!Number.isSafeInteger(now)||!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(remaining))return null
  const s=plan()
  const remainingMs=Math.floor(Math.min(s.timing.durationSeconds-elapsed,remaining)*1000)
  if(current){
   if(!current.audio&&now-current.sentAt>=12000)reset()
   return null
  }
  if(checkInGap!==null&&capture.practiceCheckIn()!=='continued'){
   if(remainingMs<=s.timing.closingReserveSeconds*1000+15000){finish(true);return capture.takeContinuation()}
   return null
  }
  const gap=checkInGap??(quiet?now-quiet.from:0)
  if(quiet){
   if(gap<quiet.afterMs)return null
   if(gap>quiet.limitMs){reset();return capture.takeContinuation()}
   quietMs+=quiet.afterMs
   quiet=null
  }
  if(ids.length===s.checkIn.afterBeat&&capture.practiceCheckIn()===null){
   checkInGap=gap
   const cue=capture.beginPracticeCheckIn()
   if(cue)return cue
   finish(true);return capture.takeContinuation()
  }
  checkInGap=null
  if(ids.length===s.beats.length){finish(false);return capture.takeContinuation()}
  const evidence={...scope,authorized:true,connected:true,stopped:false,paused:false,
   interrupted:false,checkInPending:false,admittedDurationSeconds:s.timing.durationSeconds,remainingMs,
   lastCompletedBeat:ids.length,checkInContinued:capture.practiceCheckIn()==='continued',previousAudioDrained:ids.length>0,previousQuietMs:gap}
  const cue=capture.practiceCue(ids.length+1,evidence)
  if(!cue){finish(true,ids.length===0);return capture.takeContinuation()}
  current={beat:s.beats[ids.length],evidence,silent:false,retried:false,sentAt:now,start:null,ms:0,drainedAt:null,caption:false,audio:false,transcript:createAntiStressObservedTranscript()}
  // The provider must receive only the wire message, never local timing or IDs.
  current.wire=Object.freeze({realtimeInput:Object.freeze(cue.realtimeInput)})
  return current.wire
 }
 // Retain a drained boundary on the same admitted socket only. No new
 // utterance while hidden. Offline time cannot count toward a pause.
 function pauseAtBoundary(now){
  if(!isQuiet()||!Number.isSafeInteger(now)||now<quiet.from||now-quiet.from>quiet.limitMs)return false
  parkedAt=now
  return true
 }
 function resumeAfterPause(now){
  if(!active()||!quiet||parkedAt===null)return false
  if(!Number.isSafeInteger(now)||now<parkedAt||now-parkedAt>=600000){reset();return false}
  quiet.from+=now-parkedAt;parkedAt=null
  return true
 }
 // Bind the Director to this exact, current wire object. A matching string
 // or a stale retry cannot authorize another practice.
 const ownsCue=cue=>active()&&parkedAt===null&&!!current&&current.wire===cue&&!current.audio
 // A watchdog retry is another send on the same socket. A cancelled beat,
 // an incomplete response or a newly exhausted time budget revokes it.
 function retryAuthorized(cue,elapsed,remaining){
  if(!ownsCue(cue)||!current.silent||current.retried||!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(remaining))return false
  const remainingMs=Math.floor(Math.min(current.evidence.admittedDurationSeconds-elapsed,remaining)*1000)
  const approved=capture.practiceCue(current.beat.id,{...current.evidence,remainingMs})
  if(!approved||approved.realtimeInput.text!==cue.realtimeInput.text){finish(true,ids.length===0);return false}
  current.retried=true;current.silent=false
  return true
 }

 return {observe,noteAudio,playbackStart,playbackEnd,nextCue,isActive:active,isQuiet,quietRemainingMs,
  // The legacy microphone also reports raw amplitude peaks. Only confirmed speech interrupts a cue.
  reset,cancelActive:()=>{if(active()&&!capture.midpointAnswerReady()&&(!readHumanSpeech||readHumanSpeech()))reset()},ownsCue,retryAuthorized,pauseAtBoundary,finishParkedPlayback:reset,resumeAfterPause}
}
