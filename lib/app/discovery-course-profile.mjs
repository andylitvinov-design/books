// Shared course passport. Native score ranges are never averaged, ranked or treated as job suitability.
import {matchesV16Measurement} from './personality-v16-modular.mjs'

const strings=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()):[]
const text=v=>typeof v==='string'&&v.trim()?v:null
const localized=(value,locale)=>typeof value==='string'?value:text(value?.[locale])
function uniqueMap(rows,key){
 const out=new Map(),duplicates=new Set()
 for(const row of rows||[]){
  const id=row?.[key]
  if(typeof id!=='string'||!id)continue
  if(out.has(id))duplicates.add(id)
  out.set(id,row)
 }
 for(const id of duplicates)out.delete(id)
 return out
}
function count(activities){
 const tests=activities.filter(a=>a.kind==='assessment'),practices=activities.filter(a=>a.kind!=='assessment')
 return {activities:activities.length,completedActivities:activities.filter(a=>a.completed).length,
  tests:tests.length,measured:tests.filter(a=>a.completed).length,availableTests:tests.filter(a=>a.available).length,
  unavailableTests:tests.filter(a=>!a.available&&!a.completed).length,unfinishedTests:tests.filter(a=>a.available&&!a.completed).length,
  practices:practices.length,confirmedPractices:practices.filter(a=>a.completed).length}
}
function actualBand(model,value){
 const b=model?.currentBand
 if(!b||!Number.isFinite(b.from)||!Number.isFinite(b.to)||b.from>b.to||value<b.from||value>b.to||!text(b.label))return null
 return {from:b.from,to:b.to,label:b.label}
}
function scaleView(result,dimension,locale,resolve){
 if(!dimension||!text(dimension.key)||!Number.isFinite(dimension.value)||!Number.isFinite(dimension.min)||!Number.isFinite(dimension.max)||dimension.max<=dimension.min||dimension.value<dimension.min||dimension.value>dimension.max)return null
 let model=null
 if(typeof resolve==='function')try{model=resolve(result,dimension,locale)}catch{}
 const verified=model?.verified===true&&['descriptive','published-reference','screening'].includes(model.basis)&&Boolean(text(model.meaning))
 return {key:dimension.key,value:dimension.value,min:dimension.min,max:dimension.max,
  // Position on THIS scale, not percentage performance or percentile.
  position:(dimension.value-dimension.min)/(dimension.max-dimension.min),
  interpretation:verified?{construct:text(model.construct),label:text(model.label),meaning:model.meaning,
    actions:strings(model.actions),limitations:strings(model.limitations),basis:model.basis,
    band:actualBand(model,dimension.value),source:model.registrySource==='database'?'database':'code',
    interpretationVersion:text(model.interpretationVersion)}:null}
}
export function buildDiscoveryCourseProfile({course,courseId,release,locale,owner,progress,results,battery,verifyResult,resolveInterpretation}){
 if(!owner||!courseId||!release||!['ru','en','es'].includes(locale)||!Number.isSafeInteger(course?.number)||!Array.isArray(course.modules)||
    course.courseId&&course.courseId!==courseId||battery?.revision!==course.number||battery?.catalogRelease!==release||battery?.locale!==locale||typeof verifyResult!=='function')throw Error('DISCOVERY_PROFILE_SCOPE_INVALID')
 const byProgress=uniqueMap(progress,'placementId'),byResult=uniqueMap(results,'id')
 const batteryTests=uniqueMap((battery.modules||[]).flatMap(m=>(m.lessons||[]).flatMap(l=>l.tests||[])),'placementId')
 const modules=course.modules.map(m=>{
  const lessons=m.lessons.map(l=>{
   const activities=(l.activities||l.tests||[]).map(p=>{
    const method=p.method,kind=method.kind||'assessment',record=byProgress.get(p.id)
    const base={placementId:p.id,title:localized(method.labels,locale)||localized(method.title,locale)||p.key,kind,tier:p.tier}
    if(kind!=='assessment')return {...base,available:true,completed:record?.completed===true,retakeInProgress:false,result:null,scales:[]}
    const test=batteryTests.get(p.id),available=Boolean(test?.requestedLanguageAvailable&&test.preferredEditionId&&test.editions?.some(e=>e.status==='available'&&e.locale===locale&&e.definitionId===test.preferredEditionId&&method.pins?.some(pin=>pin.id===e.definitionId&&pin.locale===locale)))
    const linked=record?.linkedResult,result=linked&&byResult.get(linked.id)
    const pins=method.pins?.filter(pin=>pin.locale===locale)||[]
    let verified=false
    if(result&&method.sourceReview!=='held'&&result.runId===linked.runId&&result.definitionId===linked.definitionId&&result.runStatus==='completed'&&result.sourceVersionId===result.definitionId&&Array.isArray(result.dimensions)&&result.dimensions.length>0){
     try{verified=matchesV16Measurement({...p,method:{...method,pins}},result,owner,verifyResult)}catch{}
    }
    const scales=verified?result.dimensions.map(d=>scaleView(result,d,locale,resolveInterpretation)).filter(Boolean):[]
    // A malformed dimension array is not a completed assessment.
    const measured=verified&&scales.length===result.dimensions.length&&new Set(scales.map(s=>s.key)).size===scales.length
    return {...base,available,completed:measured,retakeInProgress:Boolean(record?.currentRunId),result:measured?{id:result.id,measurementAt:result.measurementAt,definitionId:result.definitionId}:null,scales:measured?scales:[]}
   })
   return {id:l.id,number:l.number,title:localized(l.title,locale),coverage:count(activities),activities}
  })
  return {id:m.id,title:localized(m.title,locale),coverage:count(lessons.flatMap(l=>l.activities)),lessons}
 })
 const all=modules.flatMap(m=>m.lessons.flatMap(l=>l.activities))
 return {schema:'hh.discovery.profile.v1',courseId,release,revision:course.number,locale,coverage:count(all),modules}
}
