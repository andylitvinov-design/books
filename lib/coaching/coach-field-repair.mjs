// The existing Live Director consumes this advisory, not a new model or
// storage call. Questions are bound to registered fields; raw invalid
// replies never leave this module in the control instruction.
import {protocolAnswerClass} from './coach-protocol-validation-gate.mjs'
import {dialogueRepairReason,protocolFieldRepairReason,protocolFieldNeedsDetail} from './coach-dialogue-clarification.mjs'
import {coachProtocolEvidenceVeto,coachProtocolSessionControlUtterance} from './coach-protocol-relevance.mjs'
import {checkpointQuestionMatches,checkpointClarification,checkpointConfirmationMatches,checkpointLiveAnswerMismatch} from './coach-course-question-binding.mjs'
import {parseProtocolRating} from './protocol-rating.mjs'
const delivered=t=>t?.role==='assistant'&&t.interrupted!==true&&typeof t.content==='string'
const answered=t=>t?.role==='user'&&t.unanswered!==true&&t.interim!==true&&typeof t.content==='string'
const reasonGuide=Object.freeze({
 recognition:'Say you did not quite hear the answer; do not pretend to understand.',
 repeat:'Briefly explain the question in everyday terms, then clarify.',
 correction:'Thank the client for correcting you; withdraw the earlier interpretation.',
 mismatch:'Acknowledge their reply without treating it as the answer to this field.',
 format:'Ask for one answer in the exact requested format or scale; suggest no value.',
 insufficient:'Gently invite one concrete detail; do not turn this into an interview.',
 uncertain:'Accept that they may not know; narrow the question without pressure.',
 multiple:'Clarify which answer they mean; do not select one for them.',
 question:'If appropriate, address their question briefly without inventing an answer.'
})
export function courseFieldRepairCue(field,locale,reason,alreadyClarified=false){
 if(!field||typeof field.id!=='string'||!/^[A-Za-z0-9_.:-]{1,120}$/u.test(field.id)||!Object.hasOwn(reasonGuide,reason)||!['ru','en','es'].includes(locale))return null
 const prefix='FIELD_REPAIR '+field.id+' ('+reason+'). '
 if(alreadyClarified){
  const guidance=prefix+'One clarification was already attempted. Acknowledge warmly; leave this field unresolved. Do not ask it again, infer a value, claim a save or advance as if it were filled. Respect a voluntary skip, return later, stop and safety.'
  return {fieldId:field.id,reason,action:'leave_open',guidance}
 }
 const question=checkpointClarification(field,locale)
 const ending=' Then listen. Keep this field open; no next question, guessed value, save claim or inferred consent. Respect refusal and safety.'
 const instruction=prefix+reasonGuide[reason]+' Use a warm natural tone. Ask ONLY this registered clarification in the selected language: '
 // The live sideband has a hard 620-character limit. Never cut the question
 // or the instruction's consent/safety tail in half to fit it.
 const full=instruction+question+ending
 const guidance=full.length<=620?full:prefix+reasonGuide[reason]+' Gently ask only the same registered question once in the selected language, using its approved clarification wording.'+ending
 if(guidance.length>620)return null
 return {fieldId:field.id,reason,action:'clarify',guidance}
}
export function selectCourseFieldRepair({fields,turns,message,locale,template,isEligible=()=>true,conversationAct}={}){
 if(!Array.isArray(fields)||!Array.isArray(turns)||!['ru','en','es'].includes(locale)||typeof message!=='string')return null
 const kind=protocolAnswerClass(message),reason=dialogueRepairReason({text:message})
 // Boundaries and direct requests have priority. A denial of an exact echo
 // is a correction, not consent/refusal to the underlying course.
 if(kind==='skip'||reason==='stop'||coachProtocolSessionControlUtterance(message)||
   ['greeting','topic_shift','gratitude'].includes(conversationAct)||
   conversationAct==='question_to_coach'&&reason!=='repeat')return null
 const candidates=fields.filter(f=>f&&!f.requiresSeparateReview&&!f.requiresConsent&&!['consent','review'].includes(f.kind)&&isEligible(f))
 const matches=t=>delivered(t)?candidates.filter(f=>checkpointQuestionMatches(f,locale,t.content.trim())):[]
 const end=turns.length-1,last=turns[end]
 if(!delivered(last))return null
 let questionIndex=end,matched=matches(last),confirmation=false
 if(matched.length===0&&end>=2&&answered(turns[end-1])){
  const q=turns[end-2],a=turns[end-1]
  matched=matches(q).filter(f=>checkpointConfirmationMatches(f,q.content.trim(),a.content.trim(),locale,last.content.trim()))
  if(matched.length===1){confirmation=true;questionIndex=end-2}
 }
 if(matched.length!==1)return null
 const field=matched[0],question=turns[questionIndex].content.trim()
 if(!confirmation&&conversationAct==='negation'&&kind==='deny')return null
 const mismatch=!confirmation&&checkpointLiveAnswerMismatch(field.id,message,question,template)
 const invalidFormat=!confirmation&&field.kind==='rating'&&Number.isInteger(field.min)&&Number.isInteger(field.max)&&parseProtocolRating(message,{min:field.min,max:field.max})===null
 const invalidChoice=!confirmation&&field.kind==='choice'&&Array.isArray(field.options)&&field.options.every(v=>typeof v==='string')&&!field.options.includes(message.trim())
 const insufficient=!confirmation&&protocolFieldNeedsDetail(field.id,message)
 const bad=confirmation?kind!=='affirm'||coachProtocolEvidenceVeto(message):
  kind!=='candidate'||coachProtocolEvidenceVeto(message)||mismatch||invalidFormat||invalidChoice||insufficient
 if(!bad)return null
 const why=confirmation&&kind==='deny'?'correction':protocolFieldRepairReason({text:message,mismatch,formatMismatch:invalidFormat||invalidChoice||mismatch&&field.kind==='rating',incomplete:insufficient||kind==='affirm'||kind==='deny'})
 if(why==='stop')return null
 // A retry uses the existing exact registered clarification. Also count a
 // contiguous repeated original question, in case the model ignored wording.
 const already=question===checkpointClarification(field,locale)||
  questionIndex>=2&&answered(turns[questionIndex-1])&&matches(turns[questionIndex-2]).some(f=>f.id===field.id)
 return courseFieldRepairCue(field,locale,why,already)
}
