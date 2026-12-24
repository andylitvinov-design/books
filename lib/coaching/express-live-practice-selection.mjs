import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_PACING} from './express-relax-guided-immersion.mjs'
import {attunedExpressProtocolIdentity} from './express-relax-protocol-identity.mjs'
import {practiceHistoryVetoes} from './practice-intelligence-core.mjs'
import {expressPracticeBudget,expressTimingForCoach} from './express-dialogue-timing.mjs'
// Controlled owner-only Express pilot. Private history stays in the authenticated browser.
import {registeredPractice,choosePractice,expressPracticeMemoryFromProgress} from './practice-intelligence.mjs'
import {expressRelaxJournalProgress} from './express-relax.mjs'
import {expressPracticeView} from '../app/intelligent-daybook-express.mjs'
import {collectJournalExport} from '../app/daybook-journal-export.mjs'
import {relaxChatPreferenceSpec} from './relax-chat-preferences.mjs'
import {relaxChatPreferenceSpec as previousRelaxChatPreferenceSpec} from './relax-chat-preferences-v20261206.mjs'
import {PREVIOUS_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from './express-scenario-releases.mjs'
import {VARIED_REST_RELEASE,variedRestCoursePractice} from './express-relax-varied-practices.mjs'
import {deepRestBudget,isDeepRestRelease} from './express-deep-rest.mjs'
import {mergeAssignedExpressPracticeMemory} from './express-assigned-practice-memory.mjs'
function verifiedOption(spec,snapshot,id){
 const fields=spec.fields.filter(f=>f.id===id),rows=snapshot.rows.filter(r=>r.fieldId===id)
 if(fields.length!==1||rows.length!==1||!Array.isArray(fields[0].options)||rows[0].label!==fields[0].label||rows[0].status!=="candidate")return -1
 const matches=fields[0].options.map((o,i)=>o.value===rows[0].value?i:-1).filter(i=>i>=0)
 return matches.length===1?matches[0]:-1
}
// Bind the controlled pilot to the exact admitted scenario, not a similarly
// numbered Daybook variant. Historical scripts and registry identity stay intact.
function livePracticeView(spec,snapshot,variant,resource,practiceView){
 if(snapshot.releaseId!==spec.releaseId)return null
 const release=spec.releaseId===undefined?null:resolveExpressScenarioRelease(spec.coachId,spec.locale,spec.releaseId)
 if(spec.releaseId!==undefined&&(!release||spec.compactExpress!==true||
   spec.version!==release.protocolEdition+'-'+spec.coachId||
   [spec,snapshot].some(value=>value.protocolCourseId!=='express-relax'||value.protocolSessionId!=='express_relax_'+spec.coachId)))return null
 if(spec.releaseId===VARIED_REST_RELEASE){
  const authored=variedRestCoursePractice(spec.coachId,spec.locale)
  const anchor=spec.fields.find(f=>f.id==='neutral_anchor'),start=spec.fields.find(f=>f.id==='start_permission'),permission=spec.fields.find(f=>f.id==='practice_permission')
  if(!authored||!Array.isArray(resource.instructions?.[spec.locale])||resource.instructions[spec.locale].length!==3||
    anchor?.question!==authored.desired||start?.question!==authored.welcome||permission?.question!==authored.permission||
    anchor.options?.length!==authored.anchors.length||anchor.options.some((option,i)=>option.value!==authored.anchors[i]))return null
  return {variant:authored.anchors[variant],steps:authored.blocks.slice()}
 }
 if(spec.coachId!=='harry')return practiceView({coachId:spec.coachId,version:1,variant},spec.locale)
 const authored=(spec.releaseId===PREVIOUS_EXPRESS_SCENARIO_RELEASE?previousRelaxChatPreferenceSpec:relaxChatPreferenceSpec)(
  {program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale},spec.coachId,{compactExpress:spec.compactExpress===true})
 if(spec.version!==authored.version||spec.compactExpress===true&&
   [spec,snapshot].some(value=>value.protocolCourseId!==authored.protocolCourseId||value.protocolSessionId!==authored.protocolSessionId))return null
 const expected=authored.fields.find(f=>f.id==='neutral_anchor')?.options
 const actual=spec.fields.find(f=>f.id==='neutral_anchor')?.options
 if(!expected||!actual||actual.length!==expected.length||actual.some((option,i)=>option.value!==expected[i].value))return null
 const steps=resource.instructions?.[spec.locale]
 return Array.isArray(steps)?{variant:expected[variant]?.value,steps:steps.slice()}:null
}
export function resolveExpressLiveSelection({spec,snapshot,memory,elapsedSeconds,remainingSeconds,resolveResource,select,practiceView,canPractice}={}){
 if(canPractice!==true||spec?.mode!=="relax-preferences"||spec.program!=="anti-stress"||spec.courseSessionId!=="anti_stress_mini"||!["en","ru"].includes(spec.locale)||!Array.isArray(spec.fields)||
 !snapshot||snapshot.mode!==spec.mode||snapshot.program!==spec.program||snapshot.courseSessionId!==spec.courseSessionId||snapshot.locale!==spec.locale||snapshot.version!==spec.version||snapshot.coachId!==spec.coachId||!Array.isArray(snapshot.rows))return null
 if((isDeepRestRelease(spec.releaseId)?deepRestBudget(elapsedSeconds,remainingSeconds):expressPracticeBudget(elapsedSeconds,remainingSeconds,spec.coachId))===null)return null
 if(verifiedOption(spec,snapshot,"start_permission")!==0||verifiedOption(spec,snapshot,"practice_permission")!==0)return null
 const variant=verifiedOption(spec,snapshot,"neutral_anchor")
 if(variant<0||variant>2)return null
 const id="express_relax_"+spec.coachId,r=resolveResource(id)
 if(!r||r.resourceId!==id||r.practiceId!==id||!r.coachIds?.includes(spec.coachId)||!r.courseIds?.includes("express-relax")||!r.languages?.includes(spec.locale)||typeof r.version!=="string")return null
 // Current compatible broad goal, or the expressly accepted method-specific goal.
 const focus=verifiedOption(spec,snapshot,"support_focus"),requested=[["quiet"],["calm"],["grounding","resource"]][focus]||[]
 const goal=requested.find(g=>r.goals.includes(g))||r.primaryGoal
 const result=select({courseId:"express-relax",locale:spec.locale,mode:"live-neutral",stage:"ground",risk:"no-alert",goal,coachId:spec.coachId,sessionResourceId:id,remainingSeconds:Math.min(remainingSeconds,expressTimingForCoach(spec.coachId).durationSeconds-elapsedSeconds),memory})
 if(result?.status!=="ready"||result.startsPractice!==false||result.requiresSeparateConsent!==true||result.primary?.resourceId!==id||result.primary.practiceId!==id||result.primary.version!==r.version||result.primary.coachId!==spec.coachId)return null
 const view=livePracticeView(spec,snapshot,variant,r,practiceView)
 const choice=spec.fields.find(f=>f.id==="neutral_anchor").options[variant]?.value
 if(!view||view.variant!==choice||!Array.isArray(view.steps)||view.steps.length!==3||view.steps.some(x=>typeof x!=="string"||!x.trim()||x.length>600))return null
 return {practiceId:id,version:r.version,variant,steps:view.steps.slice(),...(spec.releaseId===VARIED_REST_RELEASE?{scenarioReleaseId:spec.releaseId}:{})}
}
export function makeExpressLiveCue(selection){
 if(!selection||!Array.isArray(selection.steps)||selection.steps.length!==3)return null
 if(selection.scenarioReleaseId===VARIED_REST_RELEASE)return {realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — NOT HUMAN SPEECH OR CONSENT] The selected neutral variant and separate permission are verified. Use only that variant. Speak ONLY authored block 1 slowly now; allow genuine quiet and wait for the application before block 2 or 3. No new question or forced movement, breathing, posture or imagery. Stop if interrupted or uncomfortable. Authored sequence: '+selection.steps.map(step=>JSON.stringify(step)).join(' | ')+'. Never read this control event aloud.'}}
 return {realtimeInput:{text:"[APPLICATION VERIFIED PRACTICE START — NOT HUMAN SPEECH OR CONSENT] The application has verified the selected neutral exercise and separate permission. Use only this chosen general variant. Start with ONE short cue from the following authored steps, adapted to the verified neutral choice already established in the dialogue. Leave real quiet space and use later steps only on application pacing cues. Never ask questions during guidance. Never add a different focus, personal question, forced breathing, movement or imagery. Stop if interrupted or uncomfortable. Authored sequence: "+selection.steps.map(s=>JSON.stringify(s)).join(" | ")+". Never read this control event aloud."}}
}
export async function loadExpressLivePracticeMemory({fetcher,accountId,signal,isCurrent}){
 if(typeof fetcher!=='function'||typeof isCurrent!=='function'||!isCurrent()||signal?.aborted)return null
 const current=()=>isCurrent()&&!signal?.aborted
 try{
  const {entries}=await collectJournalExport((path,body,method,options)=>fetcher(path,body,method,{...options,accountId,signal}),accountId,current)
  if(!current())return null
  const memory=await mergeAssignedExpressPracticeMemory({entries,accountId,memory:expressPracticeMemoryFromProgress(expressRelaxJournalProgress(entries,{complete:true})),isCurrent:current})
  return current()?memory:null
 }catch{return null}
}
export function createExpressLivePracticeGate({spec,capture,memory}){
 return timing=>{
  if(capture?.canPractice?.()!==true)return null
  if(timing?.guidedCue){
   const {guidedCue,remainingSeconds,elapsedSeconds}=timing
   const snapshot=capture.snapshot()
   if(spec?.releaseId!==GUIDED_IMMERSION_RELEASE||spec.program!=='anti-stress'||spec.courseSessionId!=='anti_stress_mini'||
    spec.mode!=='relax-preferences'||spec.compactExpress!==true||!['en','ru'].includes(spec.locale)||
    !['mode','program','courseSessionId','version','locale','coachId','releaseId','protocolCourseId','protocolSessionId'].every(k=>snapshot?.[k]===spec[k])||
    capture.practicePacer?.ownsCue?.(guidedCue)!==true||!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||!Number.isFinite(remainingSeconds))return null
   // An already assigned, focus-bound voice cue belongs to the current
   // release. It must not require a historical self-guided Daybook lesson
   // or silently pick a different coach from that older catalogue.
   const release=resolveExpressScenarioRelease(spec.coachId,spec.locale,spec.releaseId)
   const identity=attunedExpressProtocolIdentity(spec.coachId,spec.releaseId)
   const {durationSeconds,minPracticeSeconds,closingReserveSeconds}=GUIDED_IMMERSION_PACING
   if(!release||!identity||identity.lessonId!==spec.protocolSessionId||identity.courseId!==spec.protocolCourseId||
    identity.version!==spec.version||spec.voicePlan?.durationSeconds!==durationSeconds||
    Math.min(remainingSeconds,durationSeconds-elapsedSeconds)<minPracticeSeconds+closingReserveSeconds)return null
   const blocked=practiceHistoryVetoes(memory,id=>release.coachIds.some(coach=>'express_relax_'+coach===id))
   if(!blocked||blocked.has(identity.lessonId))return null
   return guidedCue
  }
  return makeExpressLiveCue(resolveExpressLiveSelection({...timing,spec,snapshot:capture.snapshot(),memory,canPractice:true,resolveResource:registeredPractice,select:choosePractice,practiceView:expressPracticeView}))
 }
}
