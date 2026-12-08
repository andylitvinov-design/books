import {expressPracticeBudget,expressTimingForCoach} from './express-dialogue-timing.mjs'
// Controlled owner-only Express pilot. Private history stays in the authenticated browser.
import {registeredPractice,choosePractice,expressPracticeMemoryFromProgress} from './practice-intelligence.mjs'
import {expressRelaxJournalProgress} from './express-relax.mjs'
import {expressPracticeView} from '../app/intelligent-daybook-express.mjs'
import {collectJournalExport} from '../app/daybook-journal-export.mjs'
import {mergeAssignedExpressPracticeMemory} from './express-assigned-practice-memory.mjs'
function verifiedOption(spec,snapshot,id){
 const fields=spec.fields.filter(f=>f.id===id),rows=snapshot.rows.filter(r=>r.fieldId===id)
 if(fields.length!==1||rows.length!==1||!Array.isArray(fields[0].options)||rows[0].label!==fields[0].label||rows[0].status!=="candidate")return -1
 const matches=fields[0].options.map((o,i)=>o.value===rows[0].value?i:-1).filter(i=>i>=0)
 return matches.length===1?matches[0]:-1
}
export function resolveExpressLiveSelection({spec,snapshot,memory,elapsedSeconds,remainingSeconds,resolveResource,select,practiceView,canPractice}={}){
 if(canPractice!==true||spec?.mode!=="relax-preferences"||spec.program!=="anti-stress"||spec.courseSessionId!=="anti_stress_mini"||!["en","ru"].includes(spec.locale)||!Array.isArray(spec.fields)||
 !snapshot||snapshot.mode!==spec.mode||snapshot.program!==spec.program||snapshot.courseSessionId!==spec.courseSessionId||snapshot.locale!==spec.locale||snapshot.version!==spec.version||snapshot.coachId!==spec.coachId||!Array.isArray(snapshot.rows))return null
 if(expressPracticeBudget(elapsedSeconds,remainingSeconds,spec?.coachId)===null)return null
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
 const view=practiceView({coachId:spec.coachId,version:1,variant},spec.locale)
 const choice=spec.fields.find(f=>f.id==="neutral_anchor").options[variant]?.value
 if(!view||view.variant!==choice||!Array.isArray(view.steps)||view.steps.length!==3||view.steps.some(x=>typeof x!=="string"||!x.trim()||x.length>600))return null
 return {practiceId:id,version:r.version,variant,steps:view.steps.slice()}
}
export function makeExpressLiveCue(selection){
 if(!selection||!Array.isArray(selection.steps)||selection.steps.length!==3)return null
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
  return makeExpressLiveCue(resolveExpressLiveSelection({...timing,spec,snapshot:capture.snapshot(),memory,canPractice:true,resolveResource:registeredPractice,select:choosePractice,practiceView:expressPracticeView}))
 }
}
