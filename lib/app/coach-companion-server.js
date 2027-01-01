import 'server-only'
import {readMyPageCourses} from './my-page-courses-server.js'
import {listClarityRuns} from './clarity-course-runs.js'
import {summarizeClarityRuns} from './my-page-courses.mjs'
import {listMyCoachProtocols} from './personal-coaching.js'
import {createAppRepository} from './repository.js'
import {getDefinitionById} from '../assessments/definitions.js'
import {verifiedHistoryResult} from '../assessments/verified-history.js'
import {buildAssessmentResultReport} from '../assessments/result-report.js'
import {buildTestResultDiscussion} from '../assessments/test-result-discussion.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {companionPreview,companionTestTopic} from './coach-companion.mjs'

// Process only authenticated owner data, after a one-time explicit request.
// Never serialize the source archive, result, score, ID, or clinical notice.
async function recentProtocols(config,actor,now){
 const protocols=[]
 let cursor
 for(let page=0;page<5;page++){
  const value=await listMyCoachProtocols(config,actor,cursor||{})
  if(!Array.isArray(value?.protocols))throw Error('COMPANION_ARCHIVE_UNAVAILABLE')
  protocols.push(...value.protocols)
  const last=value.protocols.at(-1)
  if(!value.hasMore||last&&Date.parse(last.savedAt)<now-90*86400000)return {protocols,partial:false}
  cursor=value.nextCursor
  if(!cursor)return {protocols,partial:true}
 }
 return {protocols,partial:true}
}

function latestSafeTopic(history,accountId,locale){
 if(!Array.isArray(history?.results))throw Error('COMPANION_HISTORY_UNAVAILABLE')
 // Do not bypass a newer unverified/risky result by looking further back.
 const latest=history.results.filter(r=>r?.accountId===accountId&&Number.isFinite(Date.parse(r.measurementAt)))
  .sort((a,b)=>Date.parse(b.measurementAt)-Date.parse(a.measurementAt)||String(b.id).localeCompare(String(a.id)))[0]
 if(!latest||!verifiedHistoryResult(latest))return null
 const definition=getDefinitionById(latest.definitionId)
 if(!Array.isArray(definition?.questions)||definition.questions.some(q=>q?.safety))return null
 const report=buildAssessmentResultReport(latest,locale)
 const discussion=buildTestResultDiscussion({result:latest,report,locale})
 const topic=companionTestTopic(definition,report,discussion)
 return topic?{topic,sourceId:latest.id,at:Date.parse(latest.measurementAt)}:null
}

export async function collectCoachCompanion(config,actor,{locale,coachId}){
 const now=Date.now()
 // Limit DB fan-out: read the existing repositories in sequence, while
 // preserving independent failures. No new database or background tasks.
 const results=[]
 for(const run of [
  ()=>coachId?Promise.resolve({protocols:[],partial:false}):recentProtocols(config,actor,now),
  ()=>readMyPageCourses(config,actor,{enrollmentsOnly:true}),
  ()=>listClarityRuns(config,actor,{optionalSchema:true}),
  ()=>createAppRepository(config).discoveryAssessmentHistory(actor)
 ]){
  try{results.push({ok:true,value:await run()})}catch{results.push({ok:false,value:null})}
 }
 const [archive,course,clarity,history]=results.map(r=>r.value)
 let latestTest=null,testFailed=false
 if(history)try{latestTest=latestSafeTopic(history,actor.id,locale)}catch{testFailed=true}
 const courses=[...(Array.isArray(course?.courses)?course.courses:[]),...summarizeClarityRuns(clarity?.runs)]
 const courseCoverageComplete=results[1].ok&&Array.isArray(course?.courses)&&course.courseHistoryIncomplete===false&&!course.therapyNextCursor&&!course.businessNextCursor&&results[2].ok&&!clarity?.nextCursor
 const preview=companionPreview({
  locale,coachId,allowedIds:PUBLIC_COACH_PERSONA_IDS,now,protocols:archive?.protocols,courses,testTopic:latestTest?.topic,
  partial:results.some(r=>!r.ok)||archive?.partial===true||!courseCoverageComplete||testFailed
 })
 // Internal only; the HTTP preview must never include result IDs or source records.
 return {preview,courses,latestTest,courseCoverageComplete}
}
export async function readCoachCompanion(config,actor,selection){
 const {preview}=await collectCoachCompanion(config,actor,selection)
 return {accountId:actor.id,...preview}
}
