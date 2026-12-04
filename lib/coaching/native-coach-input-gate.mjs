import {GEMINI_LIVE_SPEAKER_TAIL_MS} from './gemini-live-echo.mjs'
// Native Free Live: protect provider, captions, pacer and protocol from
// loudspeaker feedback. This is native audio turn-taking, not STT/TTS.
export class NativeCoachInputGate {
 constructor({tailMs=GEMINI_LIVE_SPEAKER_TAIL_MS,speechThreshold=.006,minSpeechMs=48}={}){
  this.tailMs=tailMs;this.speechThreshold=speechThreshold;this.minSpeechMs=minSpeechMs
  this.reset(-Infinity)
 }
 reset(now){
  this.coachPending=false;this.playing=false;this.resumeAt=now+this.tailMs
  this.voicedMs=0;this.userSpeech=false
 }
 beginCoachTurn(){this.coachPending=true}
 playbackStart(){this.playing=true}
 playbackEnd(now){
  this.playing=false
  this.resumeAt=Math.max(this.resumeAt,now+this.tailMs)
 }
 finishCoachTurn(){
  this.coachPending=false;this.voicedMs=0;this.userSpeech=false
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
 observedContent(content){
  if(this.userSpeech||!content)return content
  const {inputTranscription,interimInputTranscription,...safe}=content
  return safe
 }
}
