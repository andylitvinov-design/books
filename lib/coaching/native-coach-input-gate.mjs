import {GEMINI_LIVE_SPEAKER_TAIL_MS} from './gemini-live-echo.mjs'
import {isCoachPlaybackPhrase,isCoachBargeEcho} from '../personal-coaching/coach-barge-in.mjs'
// Native Free Live: protect provider, captions, pacer and protocol from
// loudspeaker feedback. This is native audio turn-taking, not STT/TTS.
export class NativeCoachInputGate {
 constructor({tailMs=GEMINI_LIVE_SPEAKER_TAIL_MS,speechThreshold=.006,minSpeechMs=48}={}){
  this.tailMs=tailMs;this.speechThreshold=speechThreshold;this.minSpeechMs=minSpeechMs
  this.reset(-Infinity)
 }
 reset(now){
  this.coachPending=false;this.coachAudible=false;this.playing=false;this.resumeAt=now+this.tailMs
  this.voicedMs=0;this.userSpeech=false
 }
 beginCoachTurn(){this.coachPending=true}
 playbackStart(){this.playing=true;this.coachAudible=true}
 playbackEnd(now){
  this.playing=false
  this.resumeAt=Math.max(this.resumeAt,now+this.tailMs)
 }
 finishCoachTurn(){
  this.coachPending=false;this.coachAudible=false;this.voicedMs=0;this.userSpeech=false
 }
 canSend(now){return !this.coachPending&&!this.playing&&now>=this.resumeAt}
 // Call only after a successful PCM send; provider captions and app cues
 // cannot create human speech evidence.
 noteSentFrame(level,frameMs){
  if(this.userSpeech)return
  if(Number.isFinite(level)&&level>=this.speechThreshold){
   this.voicedMs+=Math.max(0,Math.min(100,frameMs))
   if(this.voicedMs>=this.minSpeechMs)this.userSpeech=true
  }else this.voicedMs=0
 }
 observedContent(content,coachText=''){
  if(!content)return content
  const {inputTranscription,interimInputTranscription,...safe}=content
  if(!this.userSpeech){delete safe.inputRejected;return safe}
  if(!this.coachPending||!this.coachAudible)return content
  // Late captions may still belong to the previous genuine user utterance.
  // Do not discard all of them: reject only substantial playback matches,
  // including when an old human-speech flag is still set on this turn.
  const echoes=caption=>{
   const text=caption?.text
   if(typeof text!=='string')return false
   const substantial=(text.match(/[\p{L}\p{N}]+/gu)||[]).length>=4
   return substantial&&[coachText,content.outputTranscription?.text].some(spoken=>isCoachPlaybackPhrase(text,spoken)||isCoachBargeEcho(text,spoken))
  }
  const inputEcho=echoes(inputTranscription),interimEcho=echoes(interimInputTranscription)
  if(!inputEcho&&!interimEcho)return content
  if(inputTranscription&&!inputEcho)safe.inputTranscription=inputTranscription
  if(interimInputTranscription&&!interimEcho)safe.interimInputTranscription=interimInputTranscription
  return safe
 }
}
