// Explicit owner-only preview of canonical saved measurements.
// Never a provider context packet, course-completion receipt or diagnosis.
import {verifiedHistoryView,verifiedPreviousResult} from '../assessments/verified-history.js'
import {gaugeChange} from '../assessments/dashboard-gauges.js'
import {getDefinitionById} from '../assessments/definitions.js'
import {assessmentHistoryTitle} from '../assessments/personal-guidance.js'
import {PERSONALITY_ASSESSMENT_V13_SLOTS} from '../app/personality-assessment-v13.mjs'
import {v13OwnedHistory} from '../app/personality-v13-journey.mjs'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const date=r=>Date.parse(r?.measurementAt)
const fail=()=>{throw Error('COACH_ASSESSMENT_REVIEW_UNAVAILABLE')}
const MAX_RESULTS=1000,MAX_TESTS=8,MAX_SCALES=12
export function projectCoachAssessmentReview(results,accountId,locale='en'){
 if(!UUID.test(accountId||'')||!Array.isArray(results)||results.length>MAX_RESULTS||
  results.some(r=>r?.accountId!==accountId||!UUID.test(r.id||'')||!Number.isFinite(date(r)))||
  new Set(results.map(r=>r.id)).size!==results.length)fail()
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 const view=verifiedHistoryView(results)
 const current=view.current.filter(r=>!results.some(other=>other.id!==r.id&&other.definitionKey===r.definitionKey&&date(other)===date(r)))
 const ordered=current.slice().sort((a,b)=>date(b)-date(a)||a.id.localeCompare(b.id))
 const items=ordered.slice(0,MAX_TESTS).map(r=>{
  const definition=getDefinitionById(r.definitionId)
  // Do not infer equality of administration conditions or age/mode inputs.
  const contextDependent=Boolean(definition.administration)||r.scoringKey==='cfpb-short-2017'
  const earlier=view.eligible.filter(p=>date(p)<date(r)&&p.id!==r.id)
  let prior=contextDependent?null:verifiedPreviousResult(r,earlier)
  if(prior&&earlier.some(p=>p.id!==prior.id&&p.definitionId===prior.definitionId&&date(p)===date(prior)))prior=null
  const dimensions=r.dimensions
  const rows=dimensions.slice(0,MAX_SCALES).map(d=>{
   if(![d.value,d.min,d.max].every(Number.isFinite)||d.value<d.min||d.value>d.max||d.min>=d.max)fail()
   const old=prior?.dimensions.find(p=>p.key===d.key)
   const change=old?gaugeChange(r,prior,d.key):null
   const comparable=Boolean(old&&change&&change.state!=='baseline'&&Number.isFinite(change.delta)&&Number.isFinite(old.value))
   return {key:d.key,label:d.sourceConstruct||d.key,value:d.value,min:d.min,max:d.max,unit:d.unit||'',
    prior:comparable?old.value:null,priorAt:comparable?prior.measurementAt:null,delta:comparable?change.delta:null}
  })
  return {resultId:r.id,title:assessmentHistoryTitle(r,lang),measuredAt:r.measurementAt,instrumentLocale:r.instrumentLocale,
   definitionVersion:r.definitionVersion,scoringVersion:r.scoringVersion,contextDependent,
   selfDiscoveryReference:v13OwnedHistory(PERSONALITY_ASSESSMENT_V13_SLOTS,[r],accountId,()=>true).length===1,
   totalScales:dimensions.length,scales:rows}
 })
 return {version:1,scope:'owner_private_preview',providerShareable:false,courseCompletionVerified:false,
  recorded:results.length,rejected:view.rejected.length,available:ordered.length,omitted:Math.max(0,ordered.length-items.length),
  ambiguous:current.length!==view.current.length,items}
}
export async function loadCoachAssessmentReview(fetcher,accountId,locale,signal){
 if(typeof fetcher!=='function'||!UUID.test(accountId||'')||signal?.aborted)fail()
 const boot=await fetcher('bootstrap',undefined,'GET',{accountId,signal})
 if(signal?.aborted||boot?.account?.id!==accountId||!Array.isArray(boot.results))fail()
 return projectCoachAssessmentReview(boot.results,accountId,locale)
}
