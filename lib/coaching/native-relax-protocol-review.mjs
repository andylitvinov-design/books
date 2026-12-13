import {isDeepRestSpec} from './express-deep-rest.mjs'
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {dialogueRepairReason} from './coach-dialogue-clarification.mjs'
import {expressRelaxResumeCue,expressRelaxResumeField,expressRelaxResumeReadiness} from './express-relax-resume.mjs'

// Runtime navigation around the same immutable authored reducer. A correction
// is never an answer or permission. Re-enter through its existing readiness
// gate, retaining the session identity, release, clock and reviewed history.
export function createNativeRelaxProtocolReview({spec,capture,resume,resolveReview,matchQuestion,initialResumeCursor=null}){
 if(!spec.coachId)return capture
 let active=capture,retained=new Map(),selecting=false,cue=null,suspended=false,reviewing=false
 let questionIndex=null,previousIndex=null,resumeCursor=initialResumeCursor,pendingField=null,exhaustedField=null
 const failedAttempts=new Map()
 const transcript=createAntiStressObservedTranscript()
 const snapshot=()=>{
  const current=active.snapshot(),rows=new Map(retained)
  for(const row of current.rows)rows.set(row.fieldId,row)
  return {...current,rows:spec.fields.filter(field=>rows.has(field.id)).map(field=>rows.get(field.id))}
 }
 const request=text=>resolveReview(text,spec,{currentIndex:questionIndex,previousIndex})
 const follow=text=>resolveReview((spec.locale==='ru'?'вернемся к ':'go back to ')+text,spec)??
  resolveReview((spec.locale==='ru'?'вернемся к пункту ':'go back to field ')+text,spec)
 const cancel=text=>/^(?:отмена|не надо|передумал[аи]?|cancel|never mind|i changed my mind)[.!]?$/iu.test(text.trim())
 const control=text=>({realtimeInput:{text}})
 // Runtime delivery repair, not a scenario edition. Keep the exact published
 // topic + consent suffix already recognized by the native matcher. Do not
 // send a full identity/welcome again when the initial answer is unresolved.
 const opening=spec.compactExpress===true?spec.fields.find(field=>field.id==='start_permission')?.question:null
 const boundaries=typeof opening==='string'?[...opening.matchAll(/[.!…]\s+/gu)]:[]
 const requiredSentences=spec.coachId==='caesar'?3:2
 const boundary=boundaries.length>=requiredSentences?boundaries.at(-requiredSentences):null
 const topicConsent=boundary?opening.slice(boundary.index+boundary[0].length):null
 const validTopicConsent=topicConsent&&/[?？]$/u.test(opening)&&
  (topicConsent.match(/[?？]/gu)||[]).length===1&&matchQuestion(spec,topicConsent)?.id==='start_permission'
 function withoutOpeningReplay(instruction){
  if(!validTopicConsent||typeof instruction!=='string'||!instruction.includes(opening))return instruction
  return instruction.split(opening).join(topicConsent)+' This is the same session. Never greet, introduce yourself, repeat the opening or return to an earlier phase. Ask only the exact unresolved topic and consent; wait for the actual answer. Do not infer consent or restart practice.'
 }
 function repairCue(value){
  const text=value?.realtimeInput?.text
  const instruction=withoutOpeningReplay(text)
  return instruction===text?value:{...value,realtimeInput:{...value.realtimeInput,text:instruction}}
 }

 function choose(index){
  pendingField=null;exhaustedField=null;failedAttempts.clear()
  active.resetBoundary()
  if(index===null){
   selecting=true;reviewing=true
   cue=control('[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] The client wants to revise a point, but its identity is unresolved. Pause the exercise. Acknowledge warmly and ask once which published point or number they mean. Do not guess, record an answer, infer consent or resume practice. Never read this event aloud.')
   return
  }
  const field=spec.fields[index]
  // All targets remain within the pinned schema. In particular, rechecking
  // practice permission reselects the anchor before a fresh separate consent.
  const cursor=field.id
  expressRelaxResumeField(cursor,{compactExpress:spec.compactExpress===true,deepRest:isDeepRestSpec(spec)})
  retained=new Map(snapshot().rows.map(row=>[row.fieldId,row]))
  active=resume(cursor);resumeCursor=cursor;selecting=false;suspended=false;reviewing=true
  questionIndex=null
  cue=control(expressRelaxResumeCue(cursor,spec.locale,{compactExpress:spec.compactExpress===true,deepRest:isDeepRestSpec(spec)})+
   ' This is an explicit correction within the SAME session and time budget. Thank the client for clarifying. Keep earlier entries as history until a new answer is explicitly reviewed. A new variant requires fresh separate practice consent. Do not claim a save.')
 }
 function observe(content,atMs){
  const turns=transcript.observe(content,atMs)
  if(content?.interrupted===true||content?.turnComplete===true&&!turns.length)pendingField=null
  let attempted=null,deliveredQuestion
  for(const turn of turns){
   if(turn.role==='coach'){
    const field=matchQuestion(spec,turn.text)??(resumeCursor?matchQuestion({...spec,fields:spec.fields.map(value=>value.id==='start_permission'?{...value,question:expressRelaxResumeReadiness(spec.locale)}:value)},turn.text):null)
    if(field)questionIndex=spec.fields.findIndex(value=>value.id===field.id)
    deliveredQuestion=field?.id??null
    continue
   }
   if(turn.role!=='client')continue
   if(pendingField)attempted={fieldId:pendingField,stop:dialogueRepairReason({text:turn.text,rejected:turn.rejected===true})==='stop'}
   pendingField=null
   if(turn.rejected===true)continue
   if(dialogueRepairReason({text:turn.text})==='stop'&&(selecting||reviewing||suspended)){
    // Ordinary dialogue keeps the authored stop/verified-continuation path.
    // Navigation also stops that reducer, then emits one closure for a pending
    // review callback instead of losing it behind the suspension guard.
    active.observe(content,atMs)
    selecting=false;suspended=true;reviewing=false
    cue=control('[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop. Close kindly without another question, exercise or result claim. Never read this control event aloud.')
    active.resetBoundary();return null
   }
   const target=request(turn.text)
   if(target){choose(target.index);return snapshot()}
   if(reviewing&&cancel(turn.text)){
    selecting=false;reviewing=false;suspended=true;active.resetBoundary()
    cue=control('[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] Respect the cancelled correction. Keep earlier entries unchanged. Do not resume an interrupted practice, ask another question, infer consent or claim a save. Wait for the client or close gently. Never read this event aloud.')
    return null
   }
   if(selecting){
    const selected=follow(turn.text)
    if(selected?.index!==null&&selected?.index!==undefined)choose(selected.index)
    return null
   }
  }
  if(selecting||suspended)return null
  const changed=active.observe(content,atMs)
  const current=active.snapshot()
  if(deliveredQuestion!==undefined)pendingField=deliveredQuestion===(active.checkpointCursor()??'start_permission')||deliveredQuestion==='start_permission'&&!current.rows.some(row=>row.fieldId==='start_permission')?deliveredQuestion:null
  if(attempted&&!attempted.stop){
   if(current.rows.some(row=>row.fieldId===attempted.fieldId)){
    failedAttempts.delete(attempted.fieldId)
    if(exhaustedField===attempted.fieldId)exhaustedField=null
   }
   else{
    const count=(failedAttempts.get(attempted.fieldId)||0)+1
    failedAttempts.set(attempted.fieldId,count)
    // Count completed replies to delivered questions, never an ASR preview.
    // This also covers non-held fields when a plausible preview becomes invalid.
    if(count>=2)exhaustedField=attempted.fieldId
   }
  }
  if(changed){
   const row=changed.rows.findLast(row=>spec.fields.findIndex(field=>field.id===row.fieldId)===questionIndex)
   if(row){previousIndex=questionIndex;if(row.fieldId!=='start_permission')reviewing=false}
   return snapshot()
  }
  return null
 }
 const nextCorrection=()=>{
  if(cue){const result=cue;cue=null;return result}
  return selecting||suspended||exhaustedField?null:repairCue(active.nextCorrection())
 }
 return {
  snapshot,observe,nextCorrection,
  resetBoundary(options){if(!options?.preserveQuestion)pendingField=null;transcript.reset();active.resetBoundary(options)},
  checkpointCursor:()=>active.checkpointCursor()??resumeCursor,
  canPractice:()=>!selecting&&!suspended&&!exhaustedField&&!cue&&active.canPractice(),
  stageId:()=>active.stageId(),dialogueStageId:()=>active.dialogueStageId(),
  noteApplicationCue(value){if(!selecting&&!suspended)active.noteApplicationCue(value)},
  planHumanReply(text,options={}){
   if(selecting||!options.rejected&&(request(text)||reviewing&&cancel(text)))return {
    holdAudio:true,awaitVerification:'protocol_review',
    instruction:'Wait silently for the application to verify the requested protocol correction. Do not record the request as an answer, start or continue an exercise, infer permission or ask a new question.'}
   if(suspended)return {scene:'calm',instruction:'Respect the pause or cancelled correction. Do not start or continue practice, infer a new answer or permission. Wait for the client or close gently.'}
   if(exhaustedField&&!pendingField)return {scene:'calm',instruction:'The clarification remains unresolved. Do not repeat or reopen the unanswered question, start or continue practice, infer a new answer or permission. The client may explicitly ask to revisit the point. Wait for the client or close gently without another question.'}
   const plan=active.planHumanReply(text,options)
   const instruction=withoutOpeningReplay(plan?.instruction)
   return instruction===plan?.instruction?plan:{...plan,instruction}
  },
  verifiedContinuation(fieldId){
   if(fieldId==='protocol_review'||suspended)return nextCorrection()
   if(selecting)return null
   const result=repairCue(active.verifiedContinuation(fieldId))
   // The pinned reducer's first repair is RELAX ORDER. A verified closure
   // without a new row means unresolved/stop, even if retained history has one.
   if(result?.realtimeInput?.text.startsWith('[APPLICATION VERIFIED CONTINUATION —')&&!active.snapshot().rows.some(row=>row.fieldId===fieldId)){
    exhaustedField=fieldId
    return control(result.realtimeInput.text+' Use the no-question closure option now. Keep the point open without automatically asking it again. The client may explicitly ask to revisit it.')
   }
   return result
  },
 }
}
