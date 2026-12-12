import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {dialogueRepairReason} from './coach-dialogue-clarification.mjs'
import {chooseResume,directResumeAcknowledgementMatches} from './native-resume-voice-choice.mjs'

// Only Phase 0 is buffered; rejected audio never reaches the player or
// dialogue transcript. Ordinary coaching retains its streaming behavior.
const norm=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[’']/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const shortAck={
 ru:{restart:['Хорошо, начнём заново.','Хорошо, тогда начнём заново.','Хорошо, начнём сначала.','Хорошо, тогда начнём сначала.','Хорошо, давайте начнём сначала.','Хорошо, тогда начинаем заново.'],continue:['Хорошо, продолжаем.','Хорошо, тогда продолжаем.','Хорошо, давайте продолжим.','Хорошо, продолжим.']},
 en:{restart:["Okay, let's start again.","Okay, let's start over.","Of course, let's start over."],continue:["Okay, let's continue.","Of course, let's continue.","Okay, we'll continue where we left off."]}
}
function matchesAck(row,locale,action){
 if(!row||row.rejected===true||typeof row.text!=='string'||/[?？¿]/u.test(row.text))return false
 if(directResumeAcknowledgementMatches(row,locale,action)||(shortAck[locale]?.[action]??[]).some(v=>norm(v)===norm(row.text)))return true
 // The user's action was independently selected. Reuse a single natural
 // matching acknowledgement instead of requiring a second generation
 // merely because Gemini used different harmless words.
 if(row.text.length>120)return false
 const prefix=locale==='ru'?/^(?:хорошо|ладно|конечно|отлично)[,.! ]+(?:тогда )?/iu:/^(?:okay|ok|all right|alright|of course|sure|great)[,.! ]+(?:then )?/iu
 const command=row.text.trim().replace(prefix,'')
 if(command===row.text.trim()||/[«“"„]/u.test(command))return false
 return chooseResume(command,locale,{humanSpeech:true,allowContinue:true})===action
}
function declarative(row){
 if(!row||row.rejected===true||typeof row.text!=='string'||!row.text.trim()||row.text.length>420||/[?？¿]/u.test(row.text))return false
 return !/(?:хотите|подтвердите|выберите|скажите|желаете|готовы|начн[её]|начать|заново|продолж|restart|resume|continue|start (?:again|over)|would you|do you|are you|please (?:choose|confirm|say)|let.s)/iu.test(row.text)
}
export function createNativePhaseZeroSpeechGate(){
 const evidence=createAntiStressObservedTranscript()
 let held=[],size=0,overflow=false,invitationRetired=false,ackDelivered=false
 let generated=false,played=null
 function resetTurn(){evidence.reset();held=[];size=0;overflow=false;generated=false;played=null}
 function retireInvitation(){invitationRetired=true;resetTurn()}
 function filter(reply,{mode='invite',invitation='',locale='ru',expectedAction=null,select=()=>null,blocked=false,now=Date.now()}={}){
  const content=reply?.content
  if(!content)return {content,audio:[],action:null,delivered:Boolean(played)}
  const {outputTranscription,modelTurn,...input}=content
  if(content.interrupted){if(mode==='invite')invitationRetired=true;resetTurn();return {content:input,audio:[],action:null}}
  // Gemini sends all output captions before generationComplete. It may then
  // wait for real-time playback before turnComplete. Only the latter settles
  // the microphone turn and allows the host to commit a navigation decision.
  const complete=content.turnComplete===true
  const rows=evidence.observe(content,now)
  if(blocked||content.inputRejected){overflow=true;held=[]}
  if(!generated)for(const chunk of reply.audio??[]){
   size+=chunk.length
   if(size>1536000||held.length>=2048){overflow=true;held=[]}
   if(!overflow)held.push(chunk)
  }
  if(content.generationComplete===true&&held.length)generated=true
  if(!complete&&!generated)return {content:input,audio:[],action:null,delivered:false}
  // Input transcription can arrive after generation. Do not infer a final
  // utterance from output, a provisional hypothesis or a semantic tool.
  const snapshot=complete?null:evidence.snapshot()
  const finalInput=complete?null:evidence.explicitFinalInput()
  // Older responses omit finished on completed segments. Only an exact
  // explicit command plus its matching short ACK qualifies on this path.
  // Never use such a segment to commit a choice or survive a transport reset.
  const literal=!complete&&mode==='reply'&&!finalInput&&evidence.inputSettled()?
   chooseResume(snapshot.user,locale,{humanSpeech:true,allowContinue:true,continueOffered:false,allowBilingual:true}):null
  const text=finalInput||(literal?snapshot.user:null)
  const client=complete?rows.find(v=>v.role==='client'&&!v.rejected):text?{role:'client',text,atMs:now}:null
  const coach=complete?rows.find(v=>v.role==='coach'&&!v.rejected):{role:'coach',text:snapshot.assistant}
  const action=mode==='reply'&&client?select(client):null
  let allowed=false
  if(mode==='invite'){
   allowed=!invitationRetired&&Boolean(invitation)&&Boolean(coach)&&norm(coach.text)===norm(invitation)
   if(complete)invitationRetired=true
  }else if(mode==='ack'||action){
   const choice=mode==='ack'?expectedAction:action
   allowed=!ackDelivered&&['continue','restart'].includes(choice)&&matchesAck(coach,locale,choice)
  }else if(mode==='reply'&&client)allowed=!literal&&dialogueRepairReason(client)!=='recognition'&&declarative(coach)
  // Never emit a second copy on an empty boundary, a duplicated generation
  // marker or a late transcript correction. Recheck the final action as well.
  const key=mode==='ack'?expectedAction:action
  const valid=allowed&&(!literal||literal===action)&&!overflow&&Boolean(coach?.text)
  const cancelled=Boolean(played&&(!valid||played.mode!==mode||played.key!==key||norm(played.text)!==norm(coach.text)))
  if(cancelled){overflow=true;played=null}
  const audio=valid&&!played&&held.length?held:[]
  if(audio.length){played={mode,key,text:coach.text};held=[]}
  const delivered=Boolean(played)
  if(complete){
   if(delivered&&(mode==='ack'||action))ackDelivered=true
   resetTurn()
  }
  return {content:complete&&delivered?{...input,outputTranscription:{text:coach.text}}:input,audio,action:complete?action:null,delivered,cancelled}
 }
 // A stalled model output is not a completed model turn. Only a literal,
 // explicitly finalized microphone command can survive a transport reset.
 // Never infer a choice from a semantic tool proposal, audio or interim ASR.
 function stalledChoice(locale,{humanSpeech=false,allowContinue=false}={}){
  const text=humanSpeech&&!overflow?evidence.explicitFinalInput():null
  if(!text)return null
  const action=chooseResume(text,locale,{humanSpeech:true,allowContinue:true,continueOffered:false,allowBilingual:true})
  return action&&(action!=='continue'||allowContinue)?{action,text}:null
 }
 return {filter,resetTurn,retireInvitation,stalledChoice}
}
