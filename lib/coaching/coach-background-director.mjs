// Director validates first-party evidence; Gemini owns ordinary speech.
export const COACH_LIVE_BACKGROUND_INSTRUCTION='LIVE DIALOGUE OWNERSHIP: respond directly to actual human speech in your own voice, without waiting for a Director, tool or new app cue for ordinary conversation. Choose natural wording, fitting humor, reflection and the next relevant question within the agreed scenario. When asking a published protocol checkpoint, keep its exact question and required consent proposal intact; freely phrase the surrounding reaction and discussion. Background checkpoints are occasional advisory context, not spoken instructions or new turns. Ignore stale cues; never interrupt or repeat an answered question for a cue. Explicit consent, safe exercise boundaries, refusal, safety and verified protocol evidence remain mandatory.'
const fieldId=s=>typeof s==='string'&&/^[A-Za-z0-9_.:-]{1,120}$/u.test(s)?s:null
const fixField=(id,leaveOpen=false)=>id?(leaveOpen?'Leave unresolved field '+id+' open; do not repeat, infer an answer or claim a save.':'Unresolved protocol field '+id+'. At a natural transition, clarify once if welcome; do not infer an answer or consent.'):null
export function buildCoachBackgroundAccent({directive,drift,fieldRepair,focusRecovery=false,terminal=false}={}){
 if(terminal)return null
 const d=directive||{}
 const boundary=[d.repairRequested||d.interventionId==='repair_misunderstanding'?'Acknowledge the misunderstanding; do not erase the agreed focus.':'',d.noQuestions?'No questions until invited.':'',d.noAdvice?'No unsolicited advice or exercise.':'',d.listeningRequested?'Listen; give space.':''].filter(Boolean).join(' ')
 if(boundary)return boundary
 if(fieldRepair?.action==='clarify'||fieldRepair?.action==='leave_open')return fixField(fieldId(fieldRepair.fieldId),fieldRepair.action==='leave_open')
 if(focusRecovery)return 'Acknowledge the latest reply to the spoken focus. Clarify only an unresolved required opening gate if necessary.'
 if(drift?.signal==='red'){
  if(drift.persistentRepeat||drift.codes?.includes('possible_repeated_question'))return 'Avoid repeating answered questions. Reconnect naturally to the outstanding protocol point only if needed.'
  if(drift.codes?.includes('possible_off_stage_question'))return 'At a natural transition, return to the agreed scenario; do not force the topic or interrupt.'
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
 const id=fieldId(text.match(/(?:^| )Field: ([A-Za-z0-9_.:-]{1,120})\./u)?.[1])
 if(!id)return null
 if(['start_permission','resume_readiness','practice_permission','neutral_anchor'].includes(id))
  return {text:'Required '+id+' is unresolved. No inferred permission or exercise; clarify only if welcome.'}
 if(id==='practice_feedback')return {text:'Exercise feedback is unresolved. Acknowledge the actual comment (including duration) without classifying it as comfort or improvement; clarify the neutral feedback once only if welcome. Leave it open if declined.'}
 if(text.includes('One informational point remains unresolved')||text.includes('Repair reason: out_of_order.'))
  return {text:fixField(id)}
 return null
}

// The disabled private Mini relay retains its server-verified practice and
// safety transitions, but no longer streams routine lists of questions.
export function miniBackgroundAccent(guidance,{recognitionFailed=false}={}){
 if(typeof guidance!=='string')return null
 const repair=guidance.match(/^FIELD_REPAIR ([A-Za-z0-9_.:-]{1,120}) \(([a-z_]+)\)\./u)
 if(repair){
  if(repair[2]==='stop')return null
  return {key:'repair:'+repair[1]+':'+repair[2],text:fixField(repair[1],guidance.includes('already attempted'))}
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
