import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {appendObservedCaption} from './gemini-caption-assembly.mjs'
import {createCoachDeliveryMonitor} from '../personal-coaching/coach-quality-rubric.mjs'
import {dialogueRepairReason,isExplicitReflectionRequest} from './coach-dialogue-clarification.mjs'
import {GEMINI_LIVE_SPEAKER_TAIL_MS} from './gemini-live-echo.mjs'
import {advanceCoachConversationNeeds} from './coach-conversation-needs.mjs'
import {isCoachPlaybackPhrase,isCoachBargeEcho} from '../personal-coaching/coach-barge-in.mjs'
// Native Free Live: protect provider, captions, pacer and protocol from
// loudspeaker feedback. This is native audio turn-taking, not STT/TTS.
// Only a genuine session-opening greeting is eligible for replay suppression.
// Normalize the authored introduction rather than only a few salutation patterns.
// In particular curly apostrophes / contractions are common Gemini captions.
const openingWords=text=>String(text??'').normalize('NFKC').toLocaleLowerCase().replace(/ё/gu,'е').replace(/[’‘]/gu,"'").replace(/\bi'm\b/gu,'i am').replace(/\bwe've\b/gu,'we have').match(/[\p{L}\p{N}]+/gu)||[]
function openingSignature(text){
 const words=openingWords(text),line=words.join(' ')
 // Actual native Express greetings include Caesar, Sofia, Merlin, Alex/Max
 // and Samir; an explicit AI-coach introduction also covers other personas.
 const greeting=/^(?:рад(?:а)? (?:нашей встрече|вас видеть|нашей беседе|что (?:мы встретились|у нас есть эти несколько минут|вы здесь))|здравствуйте|добрый (?:день|вечер)|доброе утро|добро пожаловать|привет|hello|hi|welcome|good (?:morning|afternoon|evening|to meet you)|(?:i am )?(?:glad|happy|pleased) (?:to (?:meet|see) you|we have met|we have this little time together|our paths have met))(?: |$)/u.test(line)
 const identity=/(?:^| )(?:i am|my name is) [\p{L}]+ (?:your|an) ai coach(?: |$)|(?:^| )я [\p{L}]+ (?:ваш|ваша) ии коуч(?: |$)/u.test(words.slice(0,32).join(' '))
 // Spanish sessions use the same opening replay guard as RU/EN. Match
 // only an actual greeting or AI coach introduction, not general empathy.
 const spanishGreeting=/^(?:hola|bienvenid[oa]s?|buenos d[ií]as|buenas (?:tardes|noches)|(?:me alegra|me da gusto) (?:mucho )?(?:verte|conocerte|encontrarnos|que est[eé]s aqu[ií])|encantad[oa] de (?:verte|conocerte))(?: |$)/u
 const spanishIdentity=/(?:^| )(?:soy|me llamo) [\p{L}]+ (?:tu|su|un|una) coach (?:de ia|de inteligencia artificial)(?: |$)/u
 if(!greeting&&!identity&&!spanishGreeting.test(line)&&!spanishIdentity.test(words.slice(0,32).join(' ')))return null
 const first=openingWords(String(text).split(/[.!?。！？]/u)[0])
 return first.length>=3?first.slice(0,6):words.length>=5?words.slice(0,5):null
}
export class NativeCoachInputGate {
 constructor({tailMs=GEMINI_LIVE_SPEAKER_TAIL_MS,speechThreshold=.006,minSpeechMs=48,streamOrdinaryAudio=false}={}){
  this.streamOrdinaryAudio=streamOrdinaryAudio===true;this.tailMs=tailMs;this.speechThreshold=speechThreshold;this.minSpeechMs=minSpeechMs
  this.reset(-Infinity)
 }
 reset(now){
  this.coachPending=false;this.coachAudible=false;this.playing=false;this.resumeAt=now+this.tailMs
  this.resetSpeechCandidate();this.userSpeech=false;this.bargeCoachText='';this.bargeReply=false
this.conversationNeeds=advanceCoachConversationNeeds(null,'')
  this.pendingQuestion=null;this.reminding=false;this.reflecting=false;this.deliveryMonitor=createCoachDeliveryMonitor();this.openingObserved=false;this.openingPrefix=null;this.resetReply()
 }
 // Transport interruption is not a new coaching encounter. Keep only a
 // completed, unanswered question at a clean turn boundary; never keep
 // unfinished speech or a pending coach reply as consent/evidence.
 resetTransport(now){
  const preserve=!this.coachPending&&!this.playing&&!this.userSpeech&&!this.voicedMs&&!this.unsolicited
  const question=preserve&&this.pendingQuestion?{...this.pendingQuestion,askedAt:now}:null
  const reflecting=preserve&&this.reflecting
  const deliveryMonitor=preserve?this.deliveryMonitor:null
  const openingObserved=this.openingObserved,openingPrefix=this.openingPrefix
  const conversationNeeds=this.conversationNeeds
  this.reset(now)
  this.conversationNeeds=conversationNeeds
  this.openingObserved=openingObserved;this.openingPrefix=openingPrefix
  if(deliveryMonitor)this.deliveryMonitor=deliveryMonitor
  this.pendingQuestion=question;this.reflecting=Boolean(reflecting)
  return preserve
 }
 resetReply(){
  this.replyProgressAt=null;this.stalledAwaitInput=false
  this.completionEvidence=createAntiStressObservedTranscript();this.pendingInputCompletion=null
  this.unsolicited=false;this.replyRejected=false;this.replyEvidence=createAntiStressObservedTranscript();this.replyConfirmed=false;this.replyAudio=[];this.replyAudioSize=0;this.replyText=''
  this.navigationAudioSent=false;this.navigationChoiceSeen=false;this.phaseZeroProgressAt=null
  this.openingReplayState='checking';this.openingReplayAudio=[];this.openingReplaySize=0;this.openingReplayText=''
 }
 // Gemini input transcription is independent of model turn completion. Keep
 // the actual completion boundary briefly when its microphone-proven input is
 // still pending. Never turn an interim caption or a timeout into an answer.
 reconcileInputCompletion(content,now,coachText=''){
  if(!content||!this.userSpeech)return content
  if(content.interrupted===true){
   if(!this.awaitingInputCompletion()){this.completionEvidence.reset();return content}
   // The provider has closed the reply. Local barge-in clears the held
   // boundary synchronously. Keep independent late ASR on the same packet.
   content={...content}
   delete content.interrupted
   delete content.modelTurn
   delete content.outputTranscription
  }
  const observed=this.observedContent(content,coachText)
  this.completionEvidence.observe({inputTranscription:observed.inputTranscription,interimInputTranscription:observed.interimInputTranscription,inputRejected:observed.inputRejected},0)
  const settled=this.completionEvidence.inputSettled()
  if(this.pendingInputCompletion!==null){
   if(settled){this.pendingInputCompletion=null;return {...content,turnComplete:true}}
   const held={...content};delete held.turnComplete
   return held
  }
  if(content.turnComplete===true&&!settled){
   this.pendingInputCompletion=now+1200
   const held={...content};delete held.turnComplete
   return held
  }
  return content
 }
 awaitingInputCompletion(){return this.pendingInputCompletion!==null}
  // Late final ASR must not make already audible speech uninterruptible.
  canProbeInterruption(playing){return !this.awaitingInputCompletion()||playing===true}
 inputCompletionWait(now){return this.pendingInputCompletion===null?null:Math.max(0,this.pendingInputCompletion-now)}
 // Extra grace is spent only underneath already audible ordinary speech.
 // Never move the original deadline or turn silence into evidence.
 audibleInputCompletionGrace(now){
  if(this.pendingInputCompletion===null||!this.userSpeech||!this.streamOrdinaryAudio||
     !this.playing||!this.coachAudible||!Number.isFinite(now)||now<this.pendingInputCompletion)return 0
  return Math.max(0,this.pendingInputCompletion+800-now)
 }
 expireInputCompletion(now){
  if(this.pendingInputCompletion===null||now<this.pendingInputCompletion)return null
  this.pendingInputCompletion=null
  this.completionEvidence.observe({inputRejected:true},0)
  return {turnComplete:true,inputRejected:true}
 }
 // A provider-only turn is neither an answer nor a new question. Ignore its
 // full boundary so it cannot clear the pending protocol question.
 rejectUnsolicited(packet){
  // The provider may report a late interruption after it has already
  // closed the turn. The remaining local playback belongs to that closed
  // turn. A real microphone cut is applied synchronously by the duplex gate.
  if(packet.interrupted&&!this.userSpeech&&!this.coachPending&&this.playing)return true
  if(!this.unsolicited&&!this.coachPending&&!this.userSpeech&&(packet.audio.length||packet.output||packet.turnComplete))this.unsolicited=true
  if(!this.unsolicited)return false
  if(packet.turnComplete||packet.interrupted)this.finishCoachTurn()
  else this.beginCoachTurn()
  return true
 }
 // Native VAD may fire on room noise. In uncontrolled Live, do not let the
 // provider play or record its response before a real final ASR caption.
 // Hold only until final evidence; keep the ordinary low-latency path when
 // the caption precedes audio. Rejected/interim-only input unlocks no reply.
 filterHumanReply(content,audio,now){
  if(!this.userSpeech||!content)return {content,audio}
  const {outputTranscription,modelTurn,...input}=content
  const rows=this.replyEvidence.observe(input,now)
  const final=rows.find(row=>row.role==='client'&&!row.rejected)?.text
  const caption=input.inputTranscription
  // Native captions with omitted `finished` are accepted as completed segments
  // by the shared transcript assembler. Release audible reply on that same
  // evidence instead of buffering until turnComplete. Protocol finalization
  // remains at turnComplete, and explicit interim/rejected input stays blocked.
  // A textless finished:true can finalize the provider's own buffered input
  // segment. Trust the shared reducer's settled state, not the marker's text.
  // The separate interim hypothesis is never promoted by that marker.
  const explicitFinal=this.replyEvidence.inputSettled()&&!input.interimInputTranscription?.text&&!input.inputRejected&&
   (caption?.finished===true||(caption?.finished===undefined&&typeof caption?.text==='string'&&caption.text.trim()))?this.replyEvidence.snapshot().user:''
  const recognized=final||explicitFinal
  if(input.turnComplete)this.replyConfirmed=Boolean(final&&dialogueRepairReason({text:final})!=='recognition')
  else if(recognized&&dialogueRepairReason({text:recognized})!=='recognition')this.replyConfirmed=true
  if(input.inputRejected||input.interrupted||rows.some(row=>row.role==='client'&&row.rejected)){this.replyConfirmed=false;this.replyRejected=true}
  if(input.interrupted){this.resetReply();return {content:input,audio:[]}}
  // Ordinary non-practice dialogue: actual microphone evidence admits native
  // Gemini audio immediately; asynchronous ASR still owns protocol evidence.
  // Never use this for recovery/verified-practice navigation. A known rejected
  // caption remains blocked. Missing final input is still rejected below.
  if(this.streamOrdinaryAudio&&!this.replyRejected&&!input.turnComplete)return {content,audio}
  if(this.replyConfirmed&&!this.replyRejected){
   const buffered=this.replyAudio;const prefix=this.replyText
   this.replyAudio=[];this.replyAudioSize=0;this.replyText=''
   if(prefix){
    const next=outputTranscription?.text||''
    const text=next.startsWith(prefix)?next:prefix.endsWith(next)?prefix:(prefix+' '+next).trim()
    return {content:{...content,outputTranscription:{...outputTranscription,text}},audio:[...buffered,...audio]}
   }
   return {content,audio:[...buffered,...audio]}
  }
  if(input.turnComplete){this.resetReply();return {content:{...input,inputRejected:true},audio:[]}}
  for(const chunk of audio){this.replyAudioSize+=chunk.length;if(this.replyAudioSize>3840000)throw Error('NATIVE_REPLY_BUFFER_LIMIT');this.replyAudio.push(chunk)}
  const next=outputTranscription?.text?.trim()||''
  if(next&&!this.replyText.endsWith(next))this.replyText=next.startsWith(this.replyText)?next:(this.replyText+' '+next).trim()
  if(this.replyText.length>8000)throw Error('NATIVE_REPLY_BUFFER_LIMIT')
  return {content:input,audio:[]}
 }
 // Navigation is not a substantive protocol turn. Stream a genuine non-choice
 // response on explicit final ASR, or at the real completion boundary when
 // the provider omits the final flag. Keep an explicit choice silent for the
 // separate authoritative acknowledgement; never convert output into consent.
 filterNavigationReply(content,audio,now,select,{streamDirect=false}={}){
  if(!this.userSpeech||!content||typeof select!=='function')return {content,audio:[],delivered:false,played:false}
  const {outputTranscription,modelTurn,...input}=content
  const rows=this.replyEvidence.observe(input,now)
  if(input.interrupted){this.resetReply();return {content:input,audio:[],delivered:false,played:false}}
  const caption=input.inputTranscription
  const final=rows.find(row=>row.role==='client'&&!row.rejected)?.text
  const explicit=caption?.finished===true&&this.replyEvidence.inputSettled()&&!input.interimInputTranscription?.text&&!input.inputRejected
  const recognized=input.turnComplete?final:explicit?this.replyEvidence.snapshot().user:''
  // Direct Phase 0 is a conversation, not a consent or protocol field.
  // Native microphone evidence permits provisional speech; only the final
  // independently validated human row can authorize navigation in the host.
  if(streamDirect){
   const played=this.navigationAudioSent
   if(input.inputRejected||rows.some(row=>row.role==='client'&&row.rejected))this.replyRejected=true
   const validFinal=Boolean(final&&dialogueRepairReason({text:final})!=='recognition')
   if(this.replyRejected||(input.turnComplete&&!validFinal))return {content:input,audio:[],delivered:false,played,rejected:true}
   if(audio.length)this.navigationAudioSent=true
   return {content,audio,delivered:this.navigationAudioSent,played:this.navigationAudioSent}
  }
  if(input.turnComplete||explicit){
   const decision=recognized?select(recognized):null
   if(decision)this.navigationChoiceSeen=true
   this.replyConfirmed=Boolean(recognized&&!decision&&!this.navigationChoiceSeen&&dialogueRepairReason({text:recognized})!=='recognition')
  }else if(caption?.text||input.interimInputTranscription?.text||caption?.finished===false)this.replyConfirmed=false
  if(input.inputRejected||rows.some(row=>row.role==='client'&&row.rejected))this.replyConfirmed=false
  const played=this.navigationAudioSent
  if(input.turnComplete&&!this.replyConfirmed){
   this.replyAudio=[];this.replyAudioSize=0;this.replyText=''
   return {content:input,audio:[],delivered:false,played}
  }
  const next=outputTranscription?.text||''
  if(next)this.replyText=appendObservedCaption(this.replyText,next)
  if(this.replyText.length>8000)throw Error('NATIVE_REPLY_BUFFER_LIMIT')
  for(const chunk of audio){this.replyAudioSize+=chunk.length;if(this.replyAudioSize>3840000)throw Error('NATIVE_REPLY_BUFFER_LIMIT');this.replyAudio.push(chunk)}
  if(this.replyConfirmed&&(this.replyAudio.length||played)){
   const ready=this.replyAudio,text=this.replyText
   this.replyAudio=[];this.replyAudioSize=0;this.replyText=''
   if(ready.length)this.navigationAudioSent=true
   return {content:text?{...input,outputTranscription:{...outputTranscription,text}}:input,audio:ready,delivered:this.navigationAudioSent,played:this.navigationAudioSent}
  }
  if(input.turnComplete){this.replyAudio=[];this.replyAudioSize=0;this.replyText=''}
  return {content:input,audio:[],delivered:false,played}
 }
 // Hold only the leading audio of a subsequent turn until its caption rules
 // out the exact previously delivered greeting. No replay enters the pacer,
 // protocol, transcript or PCM player. Keep real microphone evidence intact.
 filterOpeningReplay(content,audio){
  if(!this.openingPrefix||!content||this.openingReplayState==='allowed')return {content,audio}
  const {outputTranscription,modelTurn,...rest}=content
  if(content.interrupted||(this.streamOrdinaryAudio&&content.inputRejected)){this.openingReplayAudio=[];this.openingReplaySize=0;this.openingReplayText='';return {content:rest,audio:[]}}
  if(this.openingReplayState==='blocked')return {content:rest,audio:[]}
  this.openingReplayText=appendObservedCaption(this.openingReplayText,outputTranscription?.text)
  for(const chunk of audio){this.openingReplayAudio.push(chunk);this.openingReplaySize+=chunk.length}
  const words=openingWords(this.openingReplayText),prefix=this.openingPrefix
  // The final word may still be a partial streamed caption.
  const mismatch=words.some((word,i)=>i<prefix.length&&word!==prefix[i]&&(i!==words.length-1||!prefix[i].startsWith(word)||content.turnComplete))
  const replay=!mismatch&&words.length>=prefix.length&&prefix.every((word,i)=>word===words[i])
  if(replay){this.openingReplayState='blocked';this.openingReplayAudio=[];this.openingReplayText='';return {content:rest,audio:[]}}
  // A verified practice reply can also arrive before its output captions.
  // Use the ordinary ~500 ms PCM budget only while no greeting words have
  // arrived. Keep the longer check for a possible replay or app-only cue.
  // The Director already checked mayOutput before this filter and does
  // not call filterHumanReply. Its finalized microphone caption lives in
  // completionEvidence. Only change buffering of already authorized PCM.
  const inspectMic=this.userSpeech&&!this.replyRejected&&!content.inputRejected&&!words.length
  const finalized=inspectMic&&this.completionEvidence.explicitFinalInput()
  const verifiedUncaptioned=inspectMic&&(
   (this.replyConfirmed&&this.replyEvidence.inputSettled())||
   (finalized&&dialogueRepairReason({text:finalized})!=='recognition'))
  const replayBufferLimit=this.streamOrdinaryAudio||this.bargeReply||verifiedUncaptioned?32000:256000
  if(mismatch||content.turnComplete||this.openingReplaySize>=replayBufferLimit){
   this.openingReplayState='allowed'
   const held=this.openingReplayAudio,text=this.openingReplayText
   this.openingReplayAudio=[];this.openingReplayText=''
   return {content:text?{...content,outputTranscription:{...outputTranscription,text}}:content,audio:held}
  }
  return {content:rest,audio:[]}
 }
 noteCompletedRows(rows,now){
  if(!this.openingObserved){
   const first=rows.find(row=>row.role==='coach'&&!row.rejected&&row.text)
   if(first){this.openingObserved=true;this.openingPrefix=openingSignature(first.text)}
  }
  this.deliveryMonitor.observe(rows,{humanSpeech:this.userSpeech&&!this.unsolicited})
  for(const row of rows){
   if(row.role==='client'){
    const reason=dialogueRepairReason({text:row.text,rejected:row.rejected})
    if(this.userSpeech&&!this.unsolicited&&reason!=='recognition'){
     this.conversationNeeds=advanceCoachConversationNeeds(this.conversationNeeds,row.text)
     const current=advanceCoachConversationNeeds(null,row.text)
     if(current.noAdvice||current.noQuestions||current.listeningRequested||current.repairRequested){
      // A delivery boundary is not an answer or a failed recognition attempt.
      // Preserve the same pending question without scheduling a retry.
      this.reminding=false;continue
     }
    }
    if(reason!=='recognition'&&isExplicitReflectionRequest(row.text)){
     this.reflecting=true;this.reminding=false;continue
    }
    if(this.reflecting){
     if(reason==='recognition')continue
     this.reflecting=false
     if(this.pendingQuestion)this.pendingQuestion.askedAt=now
    }
    if(!['recognition','repeat','correction','question'].includes(reason))this.pendingQuestion=null
    else if(this.pendingQuestion){this.pendingQuestion.attempted=true;this.pendingQuestion.attemptedAt=now}
   }else if(!this.reflecting&&!this.questionsBlocked()&&row.role==='coach'&&/[?？][»”"']?\s*$/u.test(row.text)){
    const repeated=this.reminding&&this.pendingQuestion?.repeated===true
    this.pendingQuestion={askedAt:now,repeated,attempted:false,question:(row.text.match(/[^.!?。！？]+[?？][»”"']?\s*$/u)?.[0]||'').trim()}
    this.reminding=false
   }
  }
 }
 deliveryFeedback(){return this.deliveryMonitor.feedback()}
 isReflecting(){return this.reflecting===true}
 questionsBlocked(){return this.conversationNeeds.noQuestions||this.conversationNeeds.listeningRequested||this.conversationNeeds.repairRequested}
 waitingForAnswer(){return this.isReflecting()||this.conversationNeeds.listeningRequested||Boolean(this.pendingQuestion)}
 mayRepairQuestion(){return !this.isReflecting()&&!this.questionsBlocked()&&(!this.pendingQuestion||this.pendingQuestion.attempted===true)}
 nextQuestionReminder(now){
  const q=this.pendingQuestion
  // Quiet reflection is not failed recognition. Only a real attempted reply
  // needing repair may trigger the existing one-shot reminder.
  if(this.isReflecting()||this.questionsBlocked()||!q||!q.attempted||q.repeated||this.userSpeech||!this.canSend(now)||now-Math.max(q.askedAt,q.attemptedAt??q.askedAt,this.resumeAt)<15000)return null
  q.repeated=true;this.reminding=true
  return {realtimeInput:{text:'[APPLICATION QUESTION REMINDER — NOT HUMAN SPEECH OR CONSENT] No confirmed answer was received. Gently repeat or rephrase ONLY the last unanswered question in the selected language. Do not acknowledge an answer, change topic, ask whether to continue, infer consent or advance a phase. Then wait silently for a real reply. Never read this event aloud. This is a continuation, not a new session: do not greet, introduce yourself, restart the script or repeat previous instructions.'+(q.question?' Repeat only this last question: '+JSON.stringify(q.question.slice(0,500))+'.':'')+(this.deliveryFeedback().flags.includes('multiple_questions')?' Repeat only one short authorized question, never the additional questions.':'')}}
 }
 beginCoachTurn(now=performance.now()){
  if(!this.coachPending)this.noteReplyProgress(now)
  this.coachPending=true
 }
 noteReplyProgress(now){
  if(Number.isFinite(now))this.replyProgressAt=Math.max(this.replyProgressAt??now,now)
 }
 // Only an outstanding turn can expire. The normal turnComplete clears
 // this clock even when minutes of quiet practice or reflection follow.
 stalledReply(now){
  if((!this.coachPending&&!this.userSpeech)||this.playing||this.awaitingInputCompletion()||
     this.replyProgressAt===null||!Number.isFinite(now)||now-this.replyProgressAt<(this.bargeReply?5000:8000))return null
  if(this.unsolicited)return 'discard'
  const text=this.completionEvidence.explicitFinalInput()
  if(text&&(isExplicitReflectionRequest(text)||advanceCoachConversationNeeds(null,text).listeningRequested))return 'quiet'
  // A short unrecognized mic impulse is not grounds for a reconnect.
  return this.coachPending||this.bargeReply||this.completionEvidence.snapshot().user?'recover':'discard'
 }
 playbackStart(){this.playing=true;this.coachAudible=true}
 playbackEnd(now){
  this.playing=false
  if(this.coachPending)this.noteReplyProgress(now)
  this.resumeAt=Math.max(this.resumeAt,now+this.tailMs)
 }
 finishCoachTurn(){
  this.coachPending=false;this.coachAudible=false;this.resetSpeechCandidate();this.userSpeech=false;this.bargeCoachText='';this.bargeReply=false;this.resetReply()
 }
 beginHumanInterruption(now,coachText=''){
  // A held turnComplete means Gemini has already closed this turn. Only the
  // local ASR reducer is waiting. Asking the fence for another cancellation
  // boundary would swallow the whole response to the interruption.
  const pending=this.coachPending&&!this.awaitingInputCompletion()
  this.finishCoachTurn();this.playing=false;this.resumeAt=now;this.bargeCoachText=String(coachText).slice(0,8000);this.bargeReply=true
  return pending
 }
 canSend(now){return !this.awaitingInputCompletion()&&!this.coachPending&&!this.playing&&now>=this.resumeAt}
 // Phase 0 only: bound actual microphone-to-reply inactivity, never quiet
 // reflection or the initial question. Only sent voiced PCM, accepted reply
 // PCM and its drain move this monotonic deadline; tool/ASR metadata does not.
 notePhaseZeroProgress(now){
  if(this.userSpeech&&Number.isFinite(now))this.phaseZeroProgressAt=Math.max(this.phaseZeroProgressAt??now,now)
 }
 phaseZeroReplyStalled(now){
  return this.userSpeech&&!this.playing&&!this.awaitingInputCompletion()&&this.phaseZeroProgressAt!==null&&Number.isFinite(now)&&now-this.phaseZeroProgressAt>=8000
 }
 // Call only after a successful PCM send; provider captions and app cues
 // cannot create human speech evidence.
 noteSentFrame(level,frameMs,now=performance.now()){
  const voiced=Number.isFinite(level)&&level>=this.speechThreshold
  if(this.userSpeech){
   // Once the provider has finalized a genuine microphone answer, residual
   // loudspeaker/room energy is not evidence that a reply is progressing.
   // A real interruption creates a new turn via beginHumanInterruption.
   if(voiced&&!this.completionEvidence.explicitFinalInput())this.noteReplyProgress(now)
   return
  }
  // Natural short words can contain a tiny unvoiced consonant or gap. Count
  // only actually sent voiced PCM; allow at most 32 ms of total quiet/missing
  // time within this candidate, never combine two separated noise impulses.
  const ms=Number.isFinite(frameMs)?Math.max(0,Math.min(100,frameMs)):0
  if(!ms||!Number.isFinite(now)){this.resetSpeechCandidate();return}
  if(this.voicedMs>0&&this.speechCandidateAt!==null){
   const elapsed=now-this.speechCandidateAt
   if(elapsed<0){this.resetSpeechCandidate()}
   else{
    this.speechCandidateQuietMs+=Math.max(0,elapsed-ms)
    if(this.speechCandidateQuietMs>32)this.resetSpeechCandidate()
   }
  }
  if(voiced){
   this.voicedMs+=ms;this.speechCandidateAt=now
   if(this.voicedMs>=this.minSpeechMs){this.userSpeech=true;this.noteReplyProgress(now)}
  }else if(this.voicedMs>0){
   this.speechCandidateAt=now;this.speechCandidateQuietMs+=ms
   if(this.speechCandidateQuietMs>32)this.resetSpeechCandidate()
  }
 }
 resetSpeechCandidate(){this.voicedMs=0;this.speechCandidateQuietMs=0;this.speechCandidateAt=null}
 observedContent(content,coachText=''){
  if(!content)return content
  const {inputTranscription,interimInputTranscription,...safe}=content
  if(!this.userSpeech){delete safe.inputRejected;return safe}
  if(!this.bargeCoachText&&(!this.coachPending||!this.coachAudible))return content
  // Late captions may still belong to the previous genuine user utterance.
  // Substantial playback matches are always rejected. An exact short coach
  // clause can also be an echo after the existing client's final input was
  // settled, while the old userSpeech flag remains set. Only discard that
  // short overlap if the current coach is audible and no fresh barge-in
  // was confirmed; never veto a client's first short answer or repeated final.
  const settled=this.completionEvidence.explicitFinalInput()
  const echoedShort=Boolean(settled&&this.coachPending&&this.coachAudible&&!this.bargeReply)
  const echoes=caption=>{
   const text=caption?.text
   if(typeof text!=='string')return false
   const words=openingWords(text)
   const substantial=(text.match(/[\p{L}\p{N}]+/gu)||[]).length>=4
   const spoken=[coachText,this.bargeCoachText,content.outputTranscription?.text]
   if(substantial)return spoken.some(item=>isCoachPlaybackPhrase(text,item)||isCoachBargeEcho(text,item))
   return echoedShort&&words.length>0&&words.join(' ')!==openingWords(settled).join(' ')&&spoken.some(item=>isCoachPlaybackPhrase(text,item))
  }
  const inputEcho=echoes(inputTranscription),interimEcho=echoes(interimInputTranscription)
  if(!inputEcho&&!interimEcho)return content
  if(inputTranscription&&!inputEcho)safe.inputTranscription=inputTranscription
  if(interimInputTranscription&&!interimEcho)safe.interimInputTranscription=interimInputTranscription
  return safe
 }
}
