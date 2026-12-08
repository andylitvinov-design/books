import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {dialogueRepairReason} from './coach-dialogue-clarification.mjs'
import {expressRelaxResumeCue,expressRelaxResumeField} from './express-relax-resume.mjs'

// Runtime navigation around the same immutable authored reducer. A correction
// is never an answer or permission. Re-enter through its existing readiness
// gate, retaining the session identity, release, clock and reviewed history.
export function createNativeRelaxProtocolReview({spec,capture,resume,resolveReview,matchQuestion}){
 if(!spec.coachId)return capture
 let active=capture,retained=new Map(),selecting=false,cue=null,suspended=false,reviewing=false
 let questionIndex=null,previousIndex=null,resumeCursor=null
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
 function choose(index){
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
  expressRelaxResumeField(cursor,{compactExpress:spec.compactExpress===true})
  retained=new Map(snapshot().rows.map(row=>[row.fieldId,row]))
  active=resume(cursor);resumeCursor=cursor;selecting=false;suspended=false;reviewing=true
  questionIndex=null
  cue=control(expressRelaxResumeCue(cursor,spec.locale,{compactExpress:spec.compactExpress===true})+
   ' This is an explicit correction within the SAME session and time budget. Thank the client for clarifying. Keep earlier entries as history until a new answer is explicitly reviewed. A new variant requires fresh separate practice consent. Do not claim a save.')
 }
 function observe(content,atMs){
  const turns=transcript.observe(content,atMs)
  for(const turn of turns){
   if(turn.role==='coach'){
    const field=matchQuestion(spec,turn.text)
    if(field)questionIndex=spec.fields.indexOf(field)
    continue
   }
   if(turn.role!=='client'||turn.rejected===true)continue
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
  if(changed){
   const row=changed.rows.findLast(row=>spec.fields.findIndex(field=>field.id===row.fieldId)===questionIndex)
   if(row){previousIndex=questionIndex;if(row.fieldId!=='start_permission')reviewing=false}
   return snapshot()
  }
  return null
 }
 const nextCorrection=()=>{
  if(cue){const result=cue;cue=null;return result}
  return selecting||suspended?null:active.nextCorrection()
 }
 return {
  snapshot,observe,nextCorrection,
  resetBoundary(options){transcript.reset();active.resetBoundary(options)},
  checkpointCursor:()=>active.checkpointCursor()??resumeCursor,
  canPractice:()=>!selecting&&!suspended&&!cue&&active.canPractice(),
  stageId:()=>active.stageId(),dialogueStageId:()=>active.dialogueStageId(),
  noteApplicationCue(value){if(!selecting&&!suspended)active.noteApplicationCue(value)},
  planHumanReply(text,options={}){
   if(selecting||!options.rejected&&(request(text)||reviewing&&cancel(text)))return {
    holdAudio:true,awaitVerification:'protocol_review',
    instruction:'Wait silently for the application to verify the requested protocol correction. Do not record the request as an answer, start or continue an exercise, infer permission or ask a new question.'}
   if(suspended)return {scene:'calm',instruction:'Respect the pause or cancelled correction. Do not start or continue practice, infer a new answer or permission. Wait for the client or close gently.'}
   return active.planHumanReply(text,options)
  },
  verifiedContinuation(fieldId){return fieldId==='protocol_review'||suspended?nextCorrection():selecting?null:active.verifiedContinuation(fieldId)},
 }
}
