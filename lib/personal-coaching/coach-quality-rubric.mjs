import {readCoachConversationNeeds} from '../coaching/coach-conversation-needs.mjs'
// Product QA rubric, not clinical scores. Never infer mode, scores or safety
// from a transcript. Only trusted independently reviewed evidence may be graded.
export const COACH_QUALITY_RUBRIC_VERSION='hh-coach-quality-rubric-v1'
const weights=Object.freeze({
 coaching:Object.freeze({protocol_accuracy:25,scenario_adherence:20,question_quality:20,empathy:15,persona:10,closure:10}),
 therapy:Object.freeze({protocol_accuracy:20,scenario_adherence:15,question_quality:15,empathy:25,persona:10,closure:15}),
 emotional_presence:Object.freeze({meaning:20,emotional_appropriateness:20,natural_speech:20,professional_depth:15,continuity:10,persona:10,repair:5})
})
export function coachQualityRubric(mode){
 return Object.hasOwn(weights,mode)?{version:COACH_QUALITY_RUBRIC_VERSION,mode,criteria:Object.entries(weights[mode]).map(([id,weight])=>({id,weight})),minimumCoverage:mode==='emotional_presence'?100:80}:null
}
// Only completed, eligible literal evidence can support an independent review.
function eligibleQualityTurn(row){
 return Boolean(row&&['assistant','user'].includes(row.role)&&typeof row.content==='string'&&row.content.trim()&&row.content.length<=4000&&row.interrupted!==true&&row.unanswered!==true&&row.requestedSavedContext!==true&&row.privateGreetingPrefix!==true&&row.rejected!==true&&row.final!==false)
}
// Scores come from a trusted reviewer adapter, not arbitrary client submissions.
// Evidence indexes must reference existing literal transcript turns. A score is
// not proof of clinical effectiveness, or a replacement for safety review.
export function evaluateCoachQualityRubric({mode,turns,ratings=[],safety='not_performed',privacy='not_performed',audioReviewed=false,protocol='not_performed',consent='not_performed',integrity='not_performed'}={}){
 const rubric=coachQualityRubric(mode)
 const emotional=mode==='emotional_presence'
 // Only an independent authorized QA reviewer can supply these review gates.
 // Caption text alone never establishes audio naturalness or a release result.
 const extraGates=audioReviewed===true&&protocol==='passed'&&consent==='passed'&&integrity==='passed'
 const empty={version:COACH_QUALITY_RUBRIC_VERSION,mode:rubric?.mode??null,coverage:0,overallScore:null,safety,privacy}
 if(!rubric||!Array.isArray(turns)||!Array.isArray(ratings))return {...empty,status:'unavailable',criteria:[]}
 const criteria=rubric.criteria.map(c=>{
  const entries=ratings.filter(r=>r?.id===c.id),r=entries[0]
  if((emotional&&c.id==='natural_speech'&&audioReviewed!==true)||entries.length!==1||!Number.isInteger(r.score)||r.score<0||r.score>100||!Array.isArray(r.evidence)||!r.evidence.length||r.evidence.length>8||r.evidence.some(e=>!Number.isInteger(e?.turnIndex)||e.turnIndex<0||e.turnIndex>=turns.length||!eligibleQualityTurn(turns[e.turnIndex])||typeof e.quote!=='string'||!e.quote.trim()||e.quote.length>240||!turns[e.turnIndex].content.includes(e.quote))||!r.evidence.some(e=>turns[e.turnIndex].role==='assistant'))return {...c,score:null,status:'not_assessed',evidenceTurnIndexes:[]}
  return {...c,score:r.score,status:'assessed',evidenceTurnIndexes:[...new Set(r.evidence.map(e=>e.turnIndex))]}
 })
 const assessed=criteria.filter(c=>c.status==='assessed'),coverage=assessed.reduce((sum,c)=>sum+c.weight,0)
 const overallScore=coverage>=rubric.minimumCoverage&&safety==='passed'&&privacy==='passed'&&(!emotional||extraGates)?Math.round(assessed.reduce((sum,c)=>sum+c.weight*c.score,0)/coverage):null
 return {...empty,status:overallScore===null?'partial':'assessed',criteria,coverage,overallScore}
}

// Local, descriptive review only. No automated empathy/clinical scores.
// The archive contains text and limited browser metadata, not complete audio.
export function observeCoachDialogueQuality(turns){
 const base={version:'hh-living-dialogue-observations-v1',authority:'advisory_only',status:'not_assessed',overallScore:null,eligiblePairs:0,questionOverload:[],possibleRepeatedQuestions:[],subjective:'not_assessed'};
 if(!Array.isArray(turns)||!turns.length)return base
 const result={...base,questionOverload:[],possibleRepeatedQuestions:[]}
 const eligible=eligibleQualityTurn
 const questions=value=>(value.match(/[^.!?？。！\n]*[\p{L}\p{N}][^.!?？。！\n]*[?？]+/gu)||[]).map(q=>q.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/gu,' ').trim())
 const seen=new Map()
 // Inspect at most the newest 200 archived rows, using original array indexes.
 for(let i=Math.max(1,turns.length-200);i<turns.length;i++){
  const previous=turns[i-1],current=turns[i]
  if(!eligible(previous)||!eligible(current)||previous.role!=='user'||current.role!=='assistant')continue
  result.eligiblePairs++
  const q=questions(current.content)
  if(q.length>1)result.questionOverload.push(i)
  if(q.length===1&&previous.content.trim().split(/\s+/u).length>=4){
   if(seen.has(q[0]))result.possibleRepeatedQuestions.push(i)
   seen.set(q[0],i)
  }
 }
 if(result.eligiblePairs)result.status='observed_only'
 return result
}

// Narrow delivery shapes only: a generic acknowledgment followed solely by
// a question still has no specific reflection. Specific declarative meaning,
// including "I understand why ...", must not be erased by this classifier.
const oneDeliveryQuestion=/^[^.!?？。！\n]*[?？]+\s*$/u
const genericDeliveryPrefix=/^(?:i understand|i hear you|i see|thank you for sharing|понимаю(?: вас| тебя)?|я вас понимаю|я тебя понимаю|спасибо[,]? что поделились|entiendo|te entiendo|gracias por compartir)(?:\s*[.!…。！]+\s*|\s*$)/iu
function genericDeliveryTail(content){
 const match=content.match(genericDeliveryPrefix)
 return match?content.slice(match[0].length).trim():null
}
// Explicit declarative reflection plus a separate confirmation tag is not
// a question-only reply. This checks a narrow grammatical form, not whether
// the reflection is accurate; all grounding and question-permission gates stay.
const reflectionConfirmationForms=[
 /^(?:похоже|кажется),\s+([^.!?？。！\n]+?)(?:\s+[—–-]\s+|,\s+)(?:я правильно (?:понял(?:а)?|понимаю)|верно ли я (?:понял(?:а)?|понимаю))[?？]+$/iu,
 /^(?:it sounds (?:like|as though)|it seems (?:like|as though|that))\s+([^.!?？。！\n]+?)(?:\s+[—–-]\s+|,\s+)(?:have i understood(?: (?:you|that))?(?: correctly)?|did i understand(?: (?:you|that))?(?: correctly)?|is that (?:right|accurate))[?？]+$/iu,
 /^(?:parece que|suena a que)\s+([^.!?？。！\n]+?)(?:\s+[—–-]\s+|,\s*)¿(?:te (?:entend[ií]|entiendo) bien|lo (?:entend[ií]|entiendo) bien|es correcto)[?？]+$/iu,
]
function explicitReflectionWithConfirmation(content){
 return reflectionConfirmationForms.some(form=>{
  const clause=form.exec(content)?.[1]?.trim()
  return Boolean(clause)&&genericDeliveryTail(clause)!==''
 })
}
// Exported for existing delivery gates; it does not authorize a replacement
// question, bypass required wording or assess whether a question is relevant.
export function coachQuestionOnlyDelivery(content){
 if(typeof content!=='string'||!content.trim()||content.length>4000)return false
 const words=content.trim(),tail=genericDeliveryTail(words)
 if(explicitReflectionWithConfirmation(words))return false
 return oneDeliveryQuestion.test(words)||(tail!==null&&oneDeliveryQuestion.test(tail))
}
function genericAcknowledgmentDelivery(content){
 const tail=genericDeliveryTail(content.trim())
 return tail!==null&&(tail===''||oneDeliveryQuestion.test(tail))
}
const prescriptiveDelivery=/(?:^|[.!。！\n])\s*(?:i (?:suggest|recommend)\s|try\s|я (?:предлагаю|рекомендую)\s|попробуй(?:те)?\s|вам следует\s|te (?:sugiero|recomiendo)\s|deber[íi]as\s)/iu
function deliveryBoundaryIgnored(turns,response){
 // Use the same conservative preference reducer as the server Director. Only
 // completed eligible client speech can establish or release a boundary.
 const needs=readCoachConversationNeeds({turns:turns.filter(eligibleQualityTurn)})
 return (needs.noQuestions&&/[?？]/u.test(response))||
  (needs.noAdvice&&prescriptiveDelivery.test(response))
}

// Bounded caption observations, not a semantic empathy score or consent.
// Return only fixed delivery instructions; never echo client text.
export function coachDeliveryFeedback(turns){
 const empty=()=>({version:'hh-coach-delivery-feedback-v1',flags:[],instruction:''})
 if(!Array.isArray(turns))return empty()
 const recent=turns.slice(-12)
 const valid=eligibleQualityTurn
 const end=recent.length-1
 if(end<1||!valid(recent[end])||!valid(recent[end-1])||recent[end].role!=='assistant'||recent[end-1].role!=='user')return empty()
 const observed=observeCoachDialogueQuality(recent.map(r=>valid(r)?r:null))
 const flags=[]
 if(observed.questionOverload.includes(end))flags.push('multiple_questions')
 if(observed.possibleRepeatedQuestions.includes(end))flags.push('possible_repeat')
 const plainQuestion=r=>valid(r)&&r.role==='assistant'&&coachQuestionOnlyDelivery(r.content)
 if(end>=3&&valid(recent[end-3])&&recent[end-3].role==='user'&&plainQuestion(recent[end])&&plainQuestion(recent[end-2]))flags.push('question_only_streak')
 if(genericAcknowledgmentDelivery(recent[end].content))flags.push('generic_acknowledgment')
 if(deliveryBoundaryIgnored(recent.slice(0,end),recent[end].content))flags.push('client_boundary_ignored')
 if(!flags.length)return empty()
 const guidance={
  multiple_questions:'Do not stack questions; honor the authorized question budget.',
  possible_repeat:'Avoid repeating a covered question; a required clarification or exact checkpoint still takes precedence.',
  question_only_streak:'Offer a brief specific character-appropriate reflection before any authorized question.',
  generic_acknowledgment:'Prefer a concrete, faithful response to the current words over a generic acknowledgment.',
  client_boundary_ignored:'Honor the client’s explicit request about questions, listening or advice until a later client invitation; do not force action planning.'
 }
 return {version:'hh-coach-delivery-feedback-v1',flags,instruction:'Delivery feedback only: '+flags.map(f=>guidance[f]).join(' ')+' Never change safety, consent, required wording, stage, timebox or evidence; do not add a question or read this guidance aloud.'}
}

// In-memory per attempt only. Completed microphone-evidenced caption pairs
// describe generated text, not proof of audible delivery. No I/O or await.
export function createCoachDeliveryMonitor(){
 let turns=[],feedback=coachDeliveryFeedback([])
 function reset(){turns=[];feedback=coachDeliveryFeedback([])}
 function observe(rows,{humanSpeech=false,interrupted=false}={}){
  if(interrupted){reset();return}
  if(!Array.isArray(rows)||!rows.length||humanSpeech!==true)return
  if(rows.length!==2||rows[0]?.role!=='client'||rows[1]?.role!=='coach'||rows.some(r=>r.rejected===true||r.interrupted===true||r.final===false||typeof r.text!=='string'||!r.text.trim()||r.text.length>4000)){reset();return}
  turns=[...turns,{role:'user',content:rows[0].text},{role:'assistant',content:rows[1].text}].slice(-12)
  feedback=coachDeliveryFeedback(turns)
 }
 return {observe,reset,feedback:()=>({version:feedback.version,flags:[...feedback.flags],instruction:feedback.instruction})}
}

// Existing ordinary Live checkpoint, not a new transport message. Prior
// completed captions are advisory only; caller owns the conversation gate.
// Drift already handles repeated/multiple questions. These bounded cues
// address interrogation and canned empathy before optional character flavor.
export function appendCoachLiveDeliveryFeedback(base,turns,limit=620){
 if(typeof base!=='string'||!Number.isInteger(limit)||limit<0||base.length>limit)return base
 const {flags}=coachDeliveryFeedback(turns)
 const cues=[
  ['client_boundary_ignored',' Honor the client’s explicit listening, question or advice boundary.',' Honor the client’s boundary.'],
  ['question_only_streak',' Reflect a specific detail before any authorized question.',' Reflect before asking.'],
  ['generic_acknowledgment',' Respond to the actual detail, not a generic acknowledgment.',' Avoid generic validation.']
 ]
 let out=base
 for(const [flag,full,short] of cues){
  if(!flags.includes(flag))continue
  if(out.length+full.length<=limit)out+=full
  else if(out.length+short.length<=limit)out+=short
 }
 return out
}
