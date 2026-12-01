import {createLogicalCourseClockEngine} from './logical-course-clock-engine.mjs'
import {sessionBlueprint} from './session-blueprint.mjs'
import {clarityCourseDay} from './clarity-course.mjs'
import {coachOpeningProgress} from './coach-opening-protocol.mjs'
import {recoverPrivateOpeningScope} from '../personal-coaching/private-draft-resume.mjs'

// This adapter uses the existing logical clock and encrypted protocol draft.
// It is a presence ledger, never a provider, purchase or free-allowance grant.
export const COACH_DRAFT_CLOCK_INTERVAL_MS=30000
export const COACH_DRAFT_CLOCK_MAX_GAP_MS=45000
export const COACH_DRAFT_CLOCK_VERSION='hh-coach-draft-clock-v1'
const engines=new Map()
export function coachDraftClockEngine(value){
 const seconds=value?.policy?.budgetSeconds??value?.budgetSeconds
 if(!Number.isSafeInteger(seconds)||seconds<=0||seconds>7200)throw Error('MY_COACH_DRAFT_CLOCK_INVALID')
 if(!engines.has(seconds))engines.set(seconds,createLogicalCourseClockEngine({version:COACH_DRAFT_CLOCK_VERSION,
  limitMs:seconds*1000,prefix:'MY_COACH_DRAFT',maxGapMs:COACH_DRAFT_CLOCK_MAX_GAP_MS,dayCount:1}))
 return engines.get(seconds)
}

// Both historical and current authored editions are stable. A duration posted
// by a browser is deliberately absent from policy selection. Dedicated Clarity,
// Therapy and acquaintance clocks are outside this adapter.
export function coachDraftClockPolicy(value,template=null){
 const id=value?.courseSessionId??value?.protocol?.courseSessionId
 if(!id||clarityCourseDay(id)||value?.privateProfileV3Requested||value?.profileDirectorV3)return null
 const protocol=value.protocol??value
 const version=protocol.courseScenarioVersion??null
 const editions=[sessionBlueprint(id,'en',{expanded:false}),sessionBlueprint(id,'en',{expanded:true})].filter(Boolean)
 const blueprint=editions.find(item=>version===null||item.version===version)
 if(!blueprint)return null
 if(template&&(template.sessionId!==id||template.programType!=='coaching'||
   (version!==null&&template.schemaVersion!==version)))return null
 const templateVersion=template?.templateVersion??protocol.templateVersion??null
 // The encrypted pin retains a resolved historical duration even when a list
 // projection does not read the registry again. Raw client ledgers are stripped.
 const pinned=value.sessionClock?.policy
 const budgetSeconds=template?.durationSeconds??(templateVersion&&pinned?.templateVersion===templateVersion?pinned.budgetSeconds:blueprint.durationSeconds)
 if(!Number.isSafeInteger(budgetSeconds)||budgetSeconds<=0||budgetSeconds>7200)return null
 return {courseSessionId:id,scenarioVersion:version,templateVersion,budgetSeconds}
}
// The new-start S00 binding is checked by the owner transaction. First saving
// an old conversation cannot turn its unobserved history into exact zero.
export function coachDraftClockHistoryKnownAtEntry(value){
 const protocol=value?.protocol
 if(!protocol||protocol.durationSeconds!==null&&protocol.durationSeconds!==undefined&&protocol.durationSeconds!==0||
    value.traversal||protocol.courseFieldReview||protocol.profileCheckin||protocol.lifeBalanceCheckin||protocol.meaningAxesCheckin)return false
 const scope=recoverPrivateOpeningScope(protocol)
 if(!scope.matched)return false
 const opening=coachOpeningProgress({...scope,turns:protocol.turns,personaId:protocol.personaId,locale:protocol.locale})
 const finalClient=protocol.turns.filter(turn=>turn.role==='user'&&turn.interim!==true&&turn.unanswered!==true)
 return finalClient.length<=opening.consumedTurns
}
export function createCoachDraftClock(value,template,{historyKnown=false,consentRevision=null}={}){
 const policy=coachDraftClockPolicy(value,template)
 if(!policy)throw Error('MY_COACH_DRAFT_CLOCK_INVALID')
 return {version:COACH_DRAFT_CLOCK_VERSION,protocolId:value.protocol.id.toLowerCase(),policy,historyKnown,
  consentRevision,recoveryPending:false,clock:coachDraftClockEngine(policy).createClarityCourseClock(),lease:null,lastOperation:null}
}
export function validateCoachDraftClock(value,template){
 const ledger=value?.sessionClock
 const policy=coachDraftClockPolicy(value,template)
 if(!ledger||!policy||ledger.version!==COACH_DRAFT_CLOCK_VERSION||
   ledger.protocolId!==value.protocol.id.toLowerCase()||typeof ledger.historyKnown!=='boolean'||
   JSON.stringify(ledger.policy)!==JSON.stringify(policy))throw Error('MY_COACH_DRAFT_CLOCK_INVALID')
 coachDraftClockEngine(ledger).validateClarityCourseClock(ledger.clock)
 const day=ledger.clock.days[0]
 if(day.protocolId!==null&&day.protocolId!==ledger.protocolId)throw Error('MY_COACH_DRAFT_CLOCK_INVALID')
 return ledger
}
export function coachDraftLogicalTime(value,template=null){
 const policy=coachDraftClockPolicy(value,template)
 if(!policy)return null
 const unknown={historyKnown:false,elapsedSeconds:null,remainingSeconds:null,observedSeconds:0,budgetSeconds:policy.budgetSeconds,policy:{...policy},lastActivityAt:null,status:'unknown',revision:0}
 if(!value.sessionClock)return unknown
 try{
  const ledger=validateCoachDraftClock(value,template),day=ledger.clock.days[0]
  const seconds=Math.floor(day.elapsedMs/1000)
  return {historyKnown:ledger.historyKnown,elapsedSeconds:ledger.historyKnown?seconds:null,
   remainingSeconds:ledger.historyKnown?policy.budgetSeconds-seconds:null,observedSeconds:seconds,budgetSeconds:policy.budgetSeconds,
   policy:{...ledger.policy},lastActivityAt:day.segments.length?new Date(day.segments.at(-1).observedAt).toISOString():null,
   status:day.status,revision:ledger.clock.revision}
 }catch{return {...unknown,status:'unavailable'}}
}
// Stops never credit the unobserved tail. S00, a hidden/offline page and a lost
// heartbeat therefore retain only already committed, server-observed time.
export function pauseCoachDraftClock(value,atMs,{recoveryPending=false}={}){
 const ledger=validateCoachDraftClock(value)
 const next=structuredClone(ledger),day=next.clock.days[0]
 if(day.status==='active'){
  const segment=day.segments.at(-1)
  next.clock=coachDraftClockEngine(ledger).advanceClarityCourseClock(next.clock,{type:'pause',day:1,protocolId:ledger.protocolId,
   segmentId:segment.segmentId,connectionId:segment.connectionId,expectedRevision:next.clock.revision,
   atMs,evidence:'server_observed_stop'})
 }
 next.lease=null;next.lastOperation=null;next.recoveryPending=recoveryPending
 return next
}
