// Director validates first-party evidence; Gemini owns ordinary speech.
export const COACH_LIVE_BACKGROUND_INSTRUCTION='LIVE DIALOGUE OWNERSHIP: respond directly to actual human speech in your own voice, without waiting for a Director, tool or new app cue for ordinary conversation. Choose natural wording, fitting humor, reflection and the next relevant question within the agreed scenario. When asking a published protocol checkpoint, keep its exact question and required consent proposal intact; freely phrase the surrounding reaction and discussion. Background checkpoints are occasional advisory context, not spoken instructions or new turns. Ignore stale cues; never interrupt or repeat an answered question for a cue. Explicit consent, safe exercise boundaries, refusal, safety and verified protocol evidence remain mandatory.'
const fieldId=s=>typeof s==='string'&&/^[A-Za-z0-9_.:-]{1,120}$/u.test(s)?s:null
// Only fixed reason codes and published field IDs enter the provider cue.
const repairFocus=Object.freeze({
 recognition:'Check what was heard.', repeat:'Make the question clearer.', uncertain:'Allow time to think.',
 vague:'Ask for one concrete detail.', multiple:'Clarify which meaning applies.',
 correction:'Welcome the correction.', question:'Respond to the question first.',
 other:'Seek the intended meaning.', mismatch:'Return to the same topic.',
 format:'Clarify the required format.', insufficient:'Ask for the missing detail.',
 out_of_order:'Return to the outstanding point.', variant_declined:'Invite a different neutral choice.'
})
const fixField=(id,leaveOpen=false,reason=null)=>{
 if(!id||reason==='stop')return null
 if(leaveOpen)return 'Leave unresolved field '+id+' open; do not repeat, infer an answer or claim a save.'
 const focus=Object.hasOwn(repairFocus,reason)?repairFocus[reason]+' ':''
 return 'Unresolved protocol field '+id+'. '+focus+'Clarify the same published point once if welcome; leave open if unclear. Never infer consent.'
}
export function buildCoachBackgroundAccent({directive,drift,fieldRepair,focusRecovery=false,terminal=false}={}){
 if(terminal)return null
 const d=directive||{}
 const boundary=[d.repairRequested||d.interventionId==='repair_misunderstanding'?'Acknowledge the misunderstanding; do not erase the agreed focus.':'',d.noQuestions?'No questions until invited.':'',d.noAdvice?'No unsolicited advice or exercise.':'',d.listeningRequested?'Listen; give space.':''].filter(Boolean).join(' ')
 if(boundary)return boundary
 if(fieldRepair?.action==='clarify'||fieldRepair?.action==='leave_open')return fixField(fieldId(fieldRepair.fieldId),fieldRepair.action==='leave_open',fieldRepair.reason)
 if(focusRecovery)return 'Acknowledge the latest reply to the spoken focus. Clarify only an unresolved required opening gate if necessary.'
 if(drift?.signal==='red'){
  if(drift.persistentRepeat||drift.codes?.includes('possible_repeated_question'))return 'Avoid repeating answered questions. Reconnect naturally to the outstanding protocol point only if needed.'
  if(drift.codes?.includes('possible_off_stage_question')){
   if(d.courseStage?.recentReply)return 'Respect the latest answer or skip. Do not repeat the question or confirmation, or infer a save.'
   const id=fieldId((d.courseStage??d.businessStage)?.fieldId)
   const objective=d.businessStage?'business objective':'course objective'
   return id?'Respond to the client first. Return to the unresolved '+objective+' '+id+' before moving on. Respect new answers, skips, refusal and safety.':'At a natural transition, return to the agreed scenario; do not force the topic or interrupt.'
  }
  if(drift.codes?.includes('possible_unsolicited_exit'))return 'Do not suggest an unsolicited exit; follow the actual client request.'
  return 'Keep one relevant question at most. Respond to the person before the next checkpoint.'
 }
 return null
}
export function readCoachBackgroundAccent(checkpoint){
 const value=checkpoint?.backgroundAccent
 return typeof value==='string'&&value.length<=280&&value.trim()===value&&value.length>0&&!/[\u0000-\u001f\u007f]/u.test(value)?value:null
}
// Keep protocol evidence unresolved. Only a client-requested review warrants
// a distinct app question; normal clarification belongs to the live dialogue.
export function nativeBackgroundAccent(cue){
 const text=cue?.realtimeInput?.text
 if(typeof text!=='string')return null
 if(text.startsWith('[APPLICATION PROTOCOL REVIEW')&&/The client explicitly request/u.test(text))return {explicitReview:true}
 // Only known, application-authored correction envelopes are interpreted.
 if(!/^\[APPLICATION (?:RELAX ORDER|NATIVE RESUME ORDER|PROTOCOL REVIEW)(?: — NOT HUMAN SPEECH OR CONSENT)?\]/u.test(text))return null
 const id=fieldId(text.match(/(?:^| )Field: ([A-Za-z0-9_.:-]{1,120})\./u)?.[1])
 const reason=text.match(/(?:^| )Repair reason: ([a-z_]+)\./u)?.[1]
 if(!id||reason==='stop')return null
 if(id==='neutral_anchor'&&reason==='variant_declined')
  return {fieldId:id,text:'Required neutral_anchor is unresolved. Acknowledge the declined suggestion; do not repeat or defend it. Invite a different explicit neutral choice once if welcome. Yes alone is not a choice. Leave open if declined; never infer permission or begin practice.'}
 if(['start_permission','resume_readiness','practice_permission','neutral_anchor'].includes(id))
  return {fieldId:id,text:'Required '+id+' is unresolved. No inferred permission or exercise; clarify only if welcome.'}
 if(id==='practice_feedback')return {fieldId:id,text:'Exercise feedback is unresolved. Acknowledge the actual comment (including duration) without classifying it as comfort or improvement; clarify the neutral feedback once only if welcome. Leave it open if declined.'}
 // The reducer has already rejected an answer or detected a missing field.
 // Do not drop that signal simply because the field is informational.
 if(text.includes('One informational point remains unresolved')||Object.hasOwn(repairFocus,reason))
  return {fieldId:id,text:fixField(id,false,reason)}
 return null
}

// The disabled private Mini relay retains its server-verified practice and
// safety transitions, but no longer streams routine lists of questions.
export function miniBackgroundAccent(guidance,{recognitionFailed=false}={}){
 if(typeof guidance!=='string')return null
 const repair=guidance.match(/^FIELD_REPAIR ([A-Za-z0-9_.:-]{1,120}) \(([a-z_]+)\)\./u)
 if(repair){
  if(repair[2]==='stop')return null
  return {key:'repair:'+repair[1]+':'+repair[2],text:fixField(repair[1],guidance.includes('already attempted'),repair[2])}
 }
 const prefix='Mini180 application cue, not a human utterance or consent: '
 if(!guidance.startsWith(prefix)||guidance.length>620)return null
 let d
 try{d=JSON.parse(guidance.slice(prefix.length))}catch{return null}
 const action=d?.action
 if(recognitionFailed&&['listen-and-reflect','gentle-integration','invite-practice-consent','guide-one-cue-and-wait'].includes(action))
  return {key:'recognition',text:'The preceding reply was not reliably transcribed. Do not infer an answer or permission; clarify naturally only if needed.'}
 if(!['existing-safety-path','stop-with-support','gentle-close','hold','assess-safety','stop-practice-and-offer-support','invite-explicit-start','respect-skip','invite-practice-consent','guide-one-cue-and-wait'].includes(action))return null
 return {key:action+':'+(fieldId(d.stage)||'stage'),text:guidance}
}
