import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
// Edition adapter for the existing browser practicePacer. It owns no timer,
// socket or audio player. All events come from the admitted native attempt.
import {attunedRestDeliveryComplete} from './express-relax-attuned-depth.mjs'

const words=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/ё/gu,'е')
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim()

export function attunedPracticePacer({capture,scope,opening,bodyRows,plan,readHumanSpeech}){
 let current=null,quiet=null,ended=false,audioMs=0,quietMs=0
 const ids=[]
 const active=()=>!ended&&capture.canPractice()&&!!(current||quiet||ids.length)
 const isQuiet=()=>active()&&quiet!==null
 const quietRemainingMs=now=>isQuiet()?Math.max(0,quiet.afterMs-(now-quiet.from)):null
 function finish(interrupted,noTimeToStart=false){
  if(ended||!capture.canPractice())return
  ended=true
  const evidence={...scope,verified:true,paused:false,stopped:false,connected:true,interrupted,noTimeToStart,
   lastAudioDrained:!current&&ids.length>0,completedBeatIds:ids.slice(),actualAudioMs:audioMs,actualQuietMs:quietMs}
  if(!attunedRestDeliveryComplete(scope,opening,bodyRows,evidence))evidence.incompleteAcknowledged=true
  current=null;quiet=null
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
  if(!Number.isSafeInteger(now)||!current.audio||now<current.sentAt||current.start!==null){reset();return}
  current.start=now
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
 function observe(content){
  if(!active()||!content)return
  if(content.interrupted||content.inputRejected||content.inputTranscription?.text?.trim()||content.interimInputTranscription?.text?.trim()){reset();return}
  if(!current)return
  const row=current.transcript.observe(content,0).find(turn=>turn.role==='coach')
  if(!content.turnComplete)return
  if(!row||row.rejected||/[?¿？]/u.test(row.text)||words(row.text)!==words(current.beat.text)){reset();return}
  current.caption=true;complete()
 }
 function nextCue(now,elapsed,remaining){
  if(ended||!capture.canPractice()||!Number.isSafeInteger(now)||!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(remaining))return null
  const s=plan()
  const remainingMs=Math.floor(Math.min(s.timing.durationSeconds-elapsed,remaining)*1000)
  if(current){
   if(!current.audio&&now-current.sentAt>=12000)reset()
   return null
  }
  const gap=quiet?now-quiet.from:0
  if(quiet){
   if(gap<quiet.afterMs)return null
   if(gap>quiet.limitMs){reset();return capture.takeContinuation()}
   quietMs+=quiet.afterMs
   quiet=null
  }
  if(ids.length===s.beats.length){finish(false);return capture.takeContinuation()}
  const cue=capture.practiceCue(ids.length+1,{...scope,authorized:true,connected:true,stopped:false,paused:false,
   interrupted:false,checkInPending:false,admittedDurationSeconds:s.timing.durationSeconds,remainingMs,
   lastCompletedBeat:ids.length,previousAudioDrained:ids.length>0,previousQuietMs:gap})
  if(!cue){finish(true,ids.length===0);return capture.takeContinuation()}
  current={beat:s.beats[ids.length],sentAt:now,start:null,ms:0,drainedAt:null,caption:false,audio:false,transcript:createAntiStressObservedTranscript()}
  // The provider must receive only the wire message, never local timing or IDs.
  return {realtimeInput:cue.realtimeInput}
 }
 // Parked time is never credited. A new admission cannot resume a stale cue.
 return {observe,noteAudio,playbackStart,playbackEnd,nextCue,isActive:active,isQuiet,quietRemainingMs,
  // The legacy microphone also reports raw amplitude peaks. Only confirmed speech interrupts a cue.
  reset,cancelActive:()=>{if(active()&&(!readHumanSpeech||readHumanSpeech()))reset()},pauseAtBoundary:()=>false,finishParkedPlayback:reset,resumeAfterPause:()=>false}
}
