import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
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
 return directResumeAcknowledgementMatches(row,locale,action)||(shortAck[locale]?.[action]??[]).some(v=>norm(v)===norm(row.text))
}
function declarative(row){
 if(!row||row.rejected===true||typeof row.text!=='string'||!row.text.trim()||row.text.length>420||/[?？¿]/u.test(row.text))return false
 return !/(?:хотите|подтвердите|выберите|скажите|желаете|готовы|начн[её]|начать|заново|продолж|restart|resume|continue|start (?:again|over)|would you|do you|are you|please (?:choose|confirm|say)|let.s)/iu.test(row.text)
}
export function createNativePhaseZeroSpeechGate(){
 const evidence=createAntiStressObservedTranscript()
 let held=[],size=0,overflow=false,invitationRetired=false,ackDelivered=false
 function resetTurn(){evidence.reset();held=[];size=0;overflow=false}
 function retireInvitation(){invitationRetired=true;resetTurn()}
 function filter(reply,{mode='invite',invitation='',locale='ru',expectedAction=null,select=()=>null,blocked=false,now=Date.now()}={}){
  const content=reply?.content
  if(!content)return {content,audio:[],action:null}
  const {outputTranscription,modelTurn,...input}=content
  if(content.interrupted){if(mode==='invite')invitationRetired=true;resetTurn();return {content:input,audio:[],action:null}}
  const rows=evidence.observe(content,now)
  if(blocked){overflow=true;held=[]}
  for(const chunk of reply.audio??[]){
   size+=chunk.length
   if(size>1536000||held.length>=2048){overflow=true;held=[]}
   if(!overflow)held.push(chunk)
  }
  if(!content.turnComplete)return {content:input,audio:[],action:null}
  const client=rows.find(v=>v.role==='client'&&!v.rejected)
  const coach=rows.find(v=>v.role==='coach'&&!v.rejected)
  const action=mode==='reply'&&client?select(client):null
  let allowed=false
  if(mode==='invite'){
   allowed=!invitationRetired&&Boolean(invitation)&&Boolean(coach)&&norm(coach.text)===norm(invitation)
   invitationRetired=true
  }else if(mode==='ack'||action){
   const choice=mode==='ack'?expectedAction:action
   allowed=!ackDelivered&&['continue','restart'].includes(choice)&&matchesAck(coach,locale,choice)
  }else if(mode==='reply'&&client)allowed=declarative(coach)
  const audio=allowed&&!overflow&&held.length&&coach?.text?held:[]
  if(audio.length&&(mode==='ack'||action))ackDelivered=true
  resetTurn()
  return {content:audio.length?{...input,outputTranscription:{text:coach.text}}:input,audio,action}
 }
 // A stalled model output is not a completed model turn. Only a literal,
 // explicitly finalized microphone command can survive a transport reset.
 // Never infer a choice from a semantic tool proposal, audio or interim ASR.
 function stalledChoice(locale,{humanSpeech=false,allowContinue=false}={}){
  const text=humanSpeech&&!overflow?evidence.explicitFinalInput():null
  if(!text)return null
  const action=chooseResume(text,locale,{humanSpeech:true,allowContinue:true,continueOffered:false})
  return action&&(action!=='continue'||allowContinue)?{action,text}:null
 }
 return {filter,resetTurn,retireInvitation,stalledChoice}
}
