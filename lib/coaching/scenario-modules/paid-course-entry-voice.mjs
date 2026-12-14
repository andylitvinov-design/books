import {createAntiStressObservedTranscript} from '../anti-stress-observed-transcript.mjs'
import {paidCourseTextChoice} from './paid-course-entry.mjs'
// Exact pre-lesson navigation. No account data, private history, provider
// guesses, implicit payment authorization or practice consent is included.
export const PAID_ENTRY_VOICE_VERSION='hh-paid-course-entry-voice-v1'
const words={
 ru:{ask:'Хотели бы вы начать сессию?',choose:'Продолжим или начнём заново?',restart:'Скажите «начать заново» или «не сейчас».',intro:'Здравствуйте! Я',free:'Это бесплатное знакомство с программой',accept:'Хорошо. Проверим доступ.',continue:'Хорошо. Проверим доступ.',again:'Хорошо. Начнём с нового знакомства.',no:'Хорошо. Спасибо за разговор.',unavailable:'Сейчас доступ к платной программе недоступен. Списаний не было.',payment:'Чтобы продолжить, можно воспользоваться открывшейся формой пополнения кошелька.'},
 en:{ask:'Would you like to start the session?',choose:'Would you like to continue or start again?',restart:'Please say start again or not now.',intro:'Hello! I am',free:'This is a free introduction to the programme',accept:'All right. Let us check access.',continue:'All right. Let us check access.',again:'All right. Let us start with a new introduction.',no:'All right. Thank you for talking.',unavailable:'Access to the paid programme is currently unavailable. No charge has been made.',payment:'To continue, you can use the wallet top-up form on your screen.'}
}
const normalized=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/ё/gu,'е').match(/[\p{L}\p{N}]+/gu)?.join(' ')||''
const textOK=(v,max)=>typeof v==='string'&&Boolean(v.trim())&&v.length<=max&&!/[\u0000-\u001f\u007f]/u.test(v)
export function paidEntryVoiceDescriptor({scope,stage,history,courseTitle,description,coachName,approach}={}){
 const t=Object.hasOwn(words,scope?.locale)?words[scope.locale]:null
 if(!t||!['presentation','history-choice'].includes(stage)||!['attemptId','programId','variant','coachId'].every(k=>textOK(scope[k],160))||
    !textOK(courseTitle,180)||!textOK(description,700)||!textOK(coachName,100)||!textOK(approach,700))throw Error('PAID_ENTRY_VOICE_INVALID')
 const active=stage==='history-choice'&&history==='active'
 if(stage==='history-choice'&&!['active','previous','completed'].includes(history))throw Error('PAID_ENTRY_VOICE_INVALID')
 const presentationOpening=[t.intro+' '+coachName+'.',approach,t.free+' '+courseTitle+'.',description,t.ask].join(' ')
 const opening=stage==='presentation'?presentationOpening:active?t.choose:t.restart
 const acknowledgements=stage==='presentation'?{accept:t.accept,decline:t.no}:active?{continue:t.continue,restart:t.again,decline:t.no}:{restart:t.again,decline:t.no}
 return Object.freeze({version:PAID_ENTRY_VOICE_VERSION,attemptId:scope.attemptId,programId:scope.programId,variant:scope.variant,coachId:scope.coachId,locale:scope.locale,stage,opening,presentationOpening,accessUnavailable:t.unavailable,paymentInvitation:t.payment,presentationAcknowledgements:Object.freeze({accept:t.accept,decline:t.no}),acknowledgements:Object.freeze(acknowledgements)})
}
export function paidEntryVoiceReceiptMatches(value,expected){
 if(!value||value.version!==PAID_ENTRY_VOICE_VERSION||!['ru','en'].includes(value.locale)||!['presentation','history-choice'].includes(value.stage)||
  !['attemptId','programId','variant','coachId','locale','stage'].every(k=>textOK(value[k],160)&&value[k]===expected?.[k])||
  !textOK(value.opening,2100)||!textOK(value.presentationOpening,2100)||!textOK(value.accessUnavailable,240)||!textOK(value.paymentInvitation,240))return false
 const validAcks=(a,keys)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===keys.length&&keys.every(k=>textOK(a[k],160))
 const a=value.acknowledgements
 return validAcks(value.presentationAcknowledgements,['accept','decline'])&&
  (value.stage==='presentation'?value.opening===value.presentationOpening&&validAcks(a,['accept','decline']):validAcks(a,Object.hasOwn(a||{},'continue')?['continue','restart','decline']:['restart','decline']))
}
export function paidEntryVoiceAfterRestart(descriptor){
 if(!paidEntryVoiceReceiptMatches(descriptor,descriptor)||descriptor.stage!=='history-choice'||!Object.hasOwn(descriptor.acknowledgements,'restart'))throw Error('PAID_ENTRY_VOICE_INVALID')
 return Object.freeze({...descriptor,stage:'presentation',opening:descriptor.presentationOpening,acknowledgements:descriptor.presentationAcknowledgements})
}
// These control events contain no account, course-history or payment details.
export function paidEntryVoiceControlMessage(kind){
 const text={start:'Speak the exact first invitation in your locked entry instructions, then listen.',restart:'The application has verified restart. Speak the exact new-course presentation specified in your locked entry instructions, then listen.',blocked:'The application has verified that access is unavailable. Say only the exact unavailable-access line in your locked instructions. End without a question.',payment:'The application has opened the funding form. Say only the exact funding-form invitation in your locked instructions. End without a question.'}[kind]
 if(!text)throw Error('PAID_ENTRY_VOICE_INVALID')
 return {clientContent:{turns:[{role:'user',parts:[{text:'[APPLICATION PAID ENTRY CONTROL — NOT HUMAN SPEECH OR CONSENT] '+text+' Never read this event aloud.'}]}],turnComplete:true}}
}
// Reuses the native final observed-caption reducer. Only actual forwarded
// microphone evidence AFTER the one verified audible invitation can choose.
// No generated tool call or interim ASR can change the stage.
export function createPaidEntryVoiceGate(descriptor,{noticeOnly=false}={}){
 if(!paidEntryVoiceReceiptMatches(descriptor,descriptor))throw Error('PAID_ENTRY_VOICE_INVALID')
 const captions=createAntiStressObservedTranscript(),locale=descriptor.locale,opening=noticeOnly==='payment'?descriptor.paymentInvitation:noticeOnly?descriptor.accessUnavailable:descriptor.opening
 let phase='invite',held=[],size=0,overflow=false
 const reset=()=>{captions.reset();held=[];size=0;overflow=false}
 function observe(content,audio,{humanSpeech=false,now=Date.now()}={}){
  const none={audio:[],action:null,failed:false}
  if(!content||phase==='closed'||phase==='failed'||phase==='invite-playback'||phase==='decision')return none
  if(content.interrupted===true){
   if(phase==='invite')phase='failed'
   reset();return {...none,failed:phase==='failed'}
  }
  const rows=captions.observe(content,now)
  for(const chunk of audio||[]){
   if(typeof chunk!=='string'||size+chunk.length>2000000||held.length>=2048){overflow=true;held=[];break}
   size+=chunk.length;if(!overflow)held.push(chunk)
  }
  if(content.turnComplete!==true)return none
  const coach=rows.find(r=>r.role==='coach'&&!r.rejected),client=rows.find(r=>r.role==='client'&&!r.rejected)
  if(phase==='invite'){
   const ok=!overflow&&!humanSpeech&&!client&&held.length>0&&normalized(coach?.text)===normalized(opening)
   const output=ok?held:[];phase=ok?'invite-playback':'failed';reset()
   return {audio:output,action:null,failed:!ok}
  }
  const action=humanSpeech===true&&client?paidCourseTextChoice(client.text,locale,descriptor.stage==='presentation'?'decision':'history-choice',Object.hasOwn(descriptor.acknowledgements,'continue')?'active':'previous'):null
  if(!action||!Object.hasOwn(descriptor.acknowledgements,action)){reset();return none}
  const output=!overflow&&normalized(coach?.text)===normalized(descriptor.acknowledgements[action])?held:[]
  phase='decision';reset()
  return {audio:output,action,failed:false}
 }
 return {observe,phase:()=>phase,invitationDrained(){if(phase==='invite-playback')phase=noticeOnly?'closed':'listening'},close(){phase='closed';reset()}}
}
