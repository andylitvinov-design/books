// Archive-only semantic review. The server selects a literal reviewed answer;
// no browser-supplied quote, mode, question or score is accepted.
import {coachCourseProtocolRows,coachReviewScenarioVersion} from '../coaching/coach-course-protocol-schema.mjs'
import {prepareSupervisorCandidate,SUPERVISOR_VERSION} from '../coaching/coach-supervisor.mjs'
import {supervisorSourceTurnsEligible,validatedBoundSupervisorReview} from '../coaching/coach-live-supervisor-binding.mjs'
import {observeCoachDialogueQuality,coachDeliveryFeedback} from './coach-quality-rubric.mjs'
import {coachProtocolEvidenceAudit} from './protocol-evidence-audit.mjs'
const coachingIds=new Set(['clarity_discover','clarity_understand','clarity_support','clarity_direction','goal_result','goal_motivation','goal_plan','goal_resources','goal_obstacles','goal_possibilities','goal_acceleration','goal_integration','life_direction','inner_compass','main_vector','strengths_resources','obstacles_patterns','new_possibilities','actions_steps','integration','business_strategy','business_design','business_transformation','business_execution'])
export {ARCHIVE_REVIEW_SCOPE} from './protocol-archive.mjs'
export const ARCHIVE_QUALITY_VERSION='hh-coach-archive-quality-v1'
const versionedClarityIds=new Set(['clarity_day_1','clarity_day_2','clarity_day_3'])
const verdicts=new Set(['MATCH','PARTIAL','MISMATCH','AMBIGUOUS','CONTRADICTION'])
// Archived question binding is not proof of server delivery. The independent
// assessment is advisory; it never changes the client's reviewed protocol.
export function archivedSupervisorCandidate(protocol,fieldId,reviewId){
 if(protocol?.provenance!=='client_reviewed_dialogue'||!Array.isArray(protocol.turns))return null
 const scoped=versionedClarityIds.has(protocol.courseSessionId)
 if(!scoped&&!coachingIds.has(protocol.courseSessionId))return null
 const reviewVersion=coachReviewScenarioVersion(protocol.courseFieldReview)
 const scenarioVersion=protocol.courseScenarioVersion??reviewVersion
 if(scoped&&(!scenarioVersion||reviewVersion!==scenarioVersion))return null
 const scenario=scoped?{courseSessionId:protocol.courseSessionId,version:scenarioVersion}:undefined
 const dialogueRelease=protocol.dialogueRelease??null
 let row
 try{row=coachCourseProtocolRows(protocol.courseSessionId,protocol.turns,protocol.courseFieldReview,protocol.locale,{scenarioVersion,dialogueRelease}).find(r=>r.id===fieldId)}catch{return null}
 if(row?.status!=='confirmed'||row.source!=='client_reviewed_quote'||!Number.isInteger(row.revision)||row.revision<1||!Number.isInteger(row.turnIndex)||!Number.isInteger(row.questionTurnIndex)||!Number.isInteger(row.confirmationTurnIndex)||row.questionTurnIndex!==row.turnIndex-1||row.confirmationTurnIndex!==row.turnIndex+2)return null
 const q=protocol.turns[row.questionTurnIndex],a=protocol.turns[row.turnIndex],e=protocol.turns[row.turnIndex+1],c=protocol.turns[row.confirmationTurnIndex]
 if(!supervisorSourceTurnsEligible(q,a,e,c)||q?.role!=='assistant'||q.interrupted===true||a?.role!=='user'||a.unanswered===true||a.content?.trim()!==row.quote||c?.role!=='user')return null
 const input={reviewId,sessionId:protocol.id,questionId:'q:'+row.questionTurnIndex,candidateId:fieldId+':'+row.revision,turnId:'t:'+row.turnIndex,revision:row.revision,locale:protocol.locale,mode:'coaching',fieldId,question:q.content,quote:row.quote,role:'user',final:true,context:[],...(scoped?{scenario}:{})}
 if(!prepareSupervisorCandidate(input))return null
 return {input,source:{protocolId:protocol.id,courseSessionId:protocol.courseSessionId,locale:protocol.locale,fieldId,revision:row.revision,question:q.content,quote:row.quote,confirmation:c.content,questionTurnIndex:row.questionTurnIndex,turnIndex:row.turnIndex,confirmationTurnIndex:row.confirmationTurnIndex,...(scoped?{scenarioVersion,dialogueRelease,reviewVersion:protocol.courseFieldReview.version}:{})}}
}

// Descriptive product QA for the existing owner-only archive, not semantic
// empathy scoring. Do not expose text, evidence snippets or emotion profiles.
// Exclude private recall, interrupted, rejected or unfinished turns even if
// the older stored format contains those optional restriction markers.
export function archiveDialogueObservations(protocol){
 const empty={version:'hh-archive-dialogue-observations-v1',status:'not_assessed',scope:'recent_saved_caption_pairs',eligiblePairs:0,possibleMultipleQuestions:0,possibleRepeatedQuestions:0,questionOnlyStreaks:0,genericAcknowledgments:0,possibleIgnoredBoundaries:0,semanticStatus:'not_assessed',overallScore:null}
 if(protocol?.provenance!=='client_reviewed_dialogue'||!Array.isArray(protocol.turns))return empty
 const turns=protocol.turns.slice(-200).map(r=>r&&typeof r.content==='string'&&r.content.trim()&&r.content.length<=4000&&['assistant','user'].includes(r.role)&&r.interrupted!==true&&r.unanswered!==true&&r.requestedSavedContext!==true&&r.privateGreetingPrefix!==true&&r.rejected!==true&&r.final!==false?{role:r.role,content:r.content}:null)
 const observed=observeCoachDialogueQuality(turns)
 if(!observed.eligiblePairs)return empty
 let questionOnlyStreaks=0,genericAcknowledgments=0,possibleIgnoredBoundaries=0
 for(let i=1;i<turns.length;i++){
  if(turns[i]?.role!=='assistant'||turns[i-1]?.role!=='user')continue
  const {flags}=coachDeliveryFeedback(turns.slice(Math.max(0,i-11),i+1))
  if(flags.includes('question_only_streak'))questionOnlyStreaks++
  if(flags.includes('generic_acknowledgment'))genericAcknowledgments++
  if(flags.includes('client_boundary_ignored'))possibleIgnoredBoundaries++
 }
 return {...empty,status:'observed_only',eligiblePairs:observed.eligiblePairs,possibleMultipleQuestions:observed.questionOverload.length,possibleRepeatedQuestions:observed.possibleRepeatedQuestions.length,questionOnlyStreaks,genericAcknowledgments,possibleIgnoredBoundaries}
}

// The archive report is independent of Session Results and course progress.
// It includes statuses only, not copied quotes, diagnosis or inferred grades.
export function archiveQualityProjection(protocol,reviews=[],enabled=false){
 const audit=coachProtocolEvidenceAudit(protocol)
 const fields=audit.fields.map(f=>{
  const eligible=Boolean(archivedSupervisorCandidate(protocol,f.fieldId,'preview'))
  const row=reviews.find(r=>r.fieldId===f.fieldId)
  const semanticStatus=!eligible?'not_performed':row?.state==='reviewed'&&verdicts.has(row.verdict)?row.verdict:row?.state==='revoked'?'revoked':row?.state==='reserved'?'pending':row?.state==='unavailable'?'unavailable':'not_performed'
  return {fieldId:f.fieldId,label:f.label,evidenceStatus:f.status,semanticStatus,eligible,sourceTurnIndex:f.sourceTurnIndex,questionTurnIndex:f.questionTurnIndex,confirmationTurnIndex:f.confirmationTurnIndex,flags:f.flags}
 })
 return {version:ARCHIVE_QUALITY_VERSION,protocolId:protocol.id,source:'saved_client_reviewed_dialogue',auditStatus:audit.status,unavailableReason:audit.reason??null,reviewEnabled:audit.status==='audited'&&enabled===true,fields,evidenceCounts:audit.counts,evidenceCoverage:audit.evidenceCoverage??null,semanticReviewed:fields.filter(f=>verdicts.has(f.semanticStatus)).length,semanticEligible:fields.filter(f=>f.eligible).length,dialogueObservations:archiveDialogueObservations(protocol),qualityScore:null,rubricStatus:'not_assessed',serverReceiptReview:'not_performed',empathyReview:'not_performed',personalityReview:'not_performed',safetyReview:'not_performed',privacyReview:'not_performed'}
}
export function archiveReviewStoredVerdict(candidate,review){
 const checked=validatedBoundSupervisorReview(candidate?.input,review)
 // The first archive slice does not transmit earlier context, so a model
 // cannot establish a contradiction with a different prior source.
 if(!checked||checked.verdict==='CONTRADICTION')return null
 return {version:SUPERVISOR_VERSION,verdict:checked.verdict,informationType:checked.informationType,reasonCode:checked.reasonCode,sourceTurnIndex:candidate.source.turnIndex}
}
