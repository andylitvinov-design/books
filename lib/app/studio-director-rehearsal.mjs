import {previewRegisteredMenuEntry} from '../coaching/my-coach-course-menu.mjs'
import {smartStartNavigationOptions} from '../coaching/scenario-modules/smart-start.mjs'
import {smartStartProgramTree} from '../coaching/scenario-modules/smart-start-program-tree.mjs'
import {randomUUID} from 'node:crypto'
import {readActiveStudioScenarioInTransaction} from './studio-dynamic-scenario-release-core.mjs'
import {bindResolvedStandardTemplate} from '../coaching/standard-scenario-runtime.mjs'
import {resolveCoachDialogueCourseContract} from '../coaching/coach-course-protocol-schema.mjs'
import {coachSessionDirective} from '../coaching/coach-session-director.mjs'
import {PUBLIC_COACH_PERSONA_IDS,getCoachPersona} from '../coaching/persona-registry.mjs'
import {lockedCoachSessionVoice} from '../coaching/gemini-voice-catalog.mjs'
import {admittedCoachLiveVoiceProfile} from '../coaching/coach-live-voice-profiles.mjs'
import {coachModuleVoiceLocaleAllowed} from '../coaching/coach-module-admission.mjs'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'

const reject=()=>{throw Error('STUDIO_REHEARSAL_UNAVAILABLE')}

// Only called inside a verified owner transaction. No microphone, provider,
// persisted answers or admission. The rehearsal proof cannot start a live session.
async function resolve(db,actor,selection,key,runId){
 const {slug,releaseId,revision,activeRevision,sessionId,templateVersion,locale,personaId}=selection
 if(!actor?.id||actor.claims?.sub!==actor.id||!actor.claims.session_id||key?.length!==32||
    !['ru','en'].includes(locale)||!PUBLIC_COACH_PERSONA_IDS.includes(personaId)||
    typeof runId!=='string'||!(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(runId))reject()
 const voice=lockedCoachSessionVoice(personaId,locale)
 if(!voice||!admittedCoachLiveVoiceProfile(personaId,locale,voice)||!coachModuleVoiceLocaleAllowed(personaId,locale,voice))reject()
 const current=await readActiveStudioScenarioInTransaction(db,actor,slug)
 if(!current||current.releaseId!==releaseId||current.revision!==revision||current.activeRevision!==activeRevision||
    current.sessionId!==sessionId||current.templateVersion!==templateVersion||current.topic.slug!==slug)reject()
 const template=bindResolvedStandardTemplate(current,locale)
 const contract=resolveCoachDialogueCourseContract(sessionId,locale,template.schemaVersion,null,template)
 if(contract.kind!=='course-ready'||contract.schema.templateVersion!==templateVersion)reject()
 const binding=['studio-director-rehearsal-v1',actor.id,actor.claims.session_id,runId,current.sourceId,
  slug,releaseId,revision,activeRevision,sessionId,templateVersion,template.schemaVersion,locale,personaId,voice]
 return {binding,contract,topic:current.topic}
}

export async function prepareStudioRehearsal(db,actor,selection,key){
 const runId=randomUUID()
 const {binding}=await resolve(db,actor,selection,key,runId)
 return {runId,proof:issueCoachRecoveryProof(key,binding,Date.now()),admitted:false}
}

// Read-only retries return the same result for the same run. Re-resolve the
// active pointer even on retries, including rollback to a previous release.
export async function runStudioRehearsal(db,actor,selection,key,{runId,proof}){
 const {binding,contract,topic}=await resolve(db,actor,selection,key,runId)
 if(!verifyCoachRecoveryProof(key,binding,proof,Date.now()))reject()
 const {locale,personaId,sessionId}=selection
 // Project only the pinned owner selection. Never feed a private title
 // or description to the public navigator or a provider prompt.
 const entry=previewRegisteredMenuEntry(locale,topic)
 if(!entry||entry.id!==sessionId||entry.href!==null||entry.price!==null)reject()
 const entries=[entry]
 const options=smartStartNavigationOptions({locale,coachId:personaId,entries,contextScenarioId:sessionId})
 const groups=smartStartProgramTree(locale,entries,options)
 const program=groups[0]?.programs[0],option=program?.options[0]
 if(program?.id!==sessionId||option?.sessionId!==sessionId||option.title!==entry.title||
    option.href!==null||option.credits!==null||option.price.access!=='unknown')reject()
 const discovery={title:entry.title,duration:entry.duration,category:groups[0].title}
 const persona={personaId,allowedMethods:getCoachPersona(personaId).methods}
 const input={locale,courseSessionId:sessionId,courseScenarioVersion:contract.scenarioVersion,
  courseTemplate:contract.template,decidedFieldIds:[],turns:[],message:''}
 const opening=coachSessionDirective(input,persona)
 if(!opening.courseScenarioFirst||opening.courseScenarioActive||opening.courseStage)reject()
 // Fixed fictional test dialogue. Never consume user answers or record consent.
 const openingHistory=locale==='ru'?['да','Анна','цель','спокойно','да']:['yes','Anna','goal','calm','yes']
 const turn=coachSessionDirective({...input,openingHistory,
  message:locale==='ru'?'Я хочу лучше планировать своё время.':'I want to plan my time better.'},persona)
 const first=contract.schema.checkpoints[0]
 if(!turn.courseScenarioActive||!first||turn.courseStage?.fieldId!==first.id)reject()
 return {runId,admitted:false,personaId,locale,sessionId,releaseId:selection.releaseId,
  activeRevision:selection.activeRevision,templateVersion:selection.templateVersion,
  discovery,directorVersion:turn.version,fieldId:first.id,question:first.question}
}
