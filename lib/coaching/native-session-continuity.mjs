import {isDeepRestSpec} from './express-deep-rest.mjs'
import {nativeConsentReplyText} from './native-consent-caption.mjs'
import {resumeChoiceInstruction} from './native-resume-voice-choice.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION} from './native-attuned-clarity.mjs'
import {attunedCoachingScenario,attunedOpeningStatement} from './coach-attuned-session-20261205.mjs'
import {validExpressRelaxCursor,expressRelaxResumeField,expressRelaxCursorStage,expressRelaxResumeReadiness,expressRelaxResumeCue} from './express-relax-resume.mjs'

// A cursor is only navigation through a published, nonpersonal rehearsal.
// No free-text history, rating, account, note ID, consent or provider handle.
const courseScopes=Object.freeze({'anti-stress':Object.freeze(['anti_stress_ground','anti_stress_calm','anti_stress_resource']),clarity:Object.freeze(['clarity_day_1','clarity_day_2','clarity_day_3']),acquaintance:Object.freeze(['acquaintance_public'])})
export const nativeCourseSessionIds=program=>courseScopes[program]||[]
export function nativeArchiveProgram(sessionId){return Object.keys(courseScopes).find(key=>courseScopes[key].includes(sessionId))||null}
const cursorPrefix='native-cursor-'
const coachPrefix='native-coach-'
export const validNativeResumeCoach=value=>PUBLIC_COACH_PERSONA_IDS.includes(value)
export const genericNativeResumeSpec=spec=>Boolean(spec?.mode!=='relax-preferences'&&validNativeResumeCoach(spec?.resumeCoachId)&&Array.isArray(spec.fields)&&spec.fields.length>0&&spec.fields.length<=64)
// Only the pinned Clarity author's explicit optional priorities relax coverage.
// Missing/unknown metadata, consent and every Relax checkpoint stay required.
export const nativeOptionalProtocolField=(spec,field)=>Boolean(spec?.program==='clarity'&&['optional','P2'].includes(field?.priority)&&!['consent','review'].includes(field?.kind)&&!/(?:consent|permission|readiness|completion|credit|approval)/iu.test(field?.id??''))
export const nativeContinuitySupported=spec=>Boolean(spec?.mode==='relax-preferences'&&spec.coachId||genericNativeResumeSpec(spec))
export const nativeInitialCursor=spec=>spec?.mode==='relax-preferences'?'start_permission':'intro'
export const validGenericCursorSyntax=value=>value==='intro'||value==='complete'||typeof value==='string'&&/^f(?:[0-9]|[1-5][0-9]|6[0-3])$/u.test(value)
export function validNativeCursor(spec,value){
 if(spec?.mode==='relax-preferences')return Boolean(spec.coachId)&&validExpressRelaxCursor(value)
 return genericNativeResumeSpec(spec)&&validGenericCursorSyntax(value)&&(value==='intro'||value==='complete'||Number(value.slice(1))<spec.fields.length)
}
export function nativeGenericTags(coachId,cursor){
 if(!validNativeResumeCoach(coachId)||!validGenericCursorSyntax(cursor))throw Error('NATIVE_CURSOR_INVALID')
 return [coachPrefix+coachId,cursorPrefix+cursor]
}
export function readNativeGenericTags(tags){
 if(!Array.isArray(tags))return null
 const coaches=tags.filter(tag=>typeof tag==='string'&&tag.startsWith(coachPrefix)),cursors=tags.filter(tag=>typeof tag==='string'&&tag.startsWith(cursorPrefix))
 if(coaches.length!==1||cursors.length!==1)return null
 const coachId=coaches[0].slice(coachPrefix.length),cursor=cursors[0].slice(cursorPrefix.length)
 return validNativeResumeCoach(coachId)&&validGenericCursorSyntax(cursor)?{coachId,cursor}:null
}
export function nativeResumeIndex(spec,cursor){
 if(!genericNativeResumeSpec(spec)||!validNativeCursor(spec,cursor)||cursor==='complete')throw Error('NATIVE_CURSOR_INVALID')
 return cursor==='intro'?0:Number(cursor.slice(1))
}
export function nativeContinueAt(spec,cursor){
 if(spec.mode==='relax-preferences')return expressRelaxResumeField(cursor,{compactExpress:spec.compactExpress===true,deepRest:isDeepRestSpec(spec)})
 if(spec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION&&cursor==='intro')return 'attuned_intro'
 return 'f'+nativeResumeIndex(spec,cursor)
}
export function nativeCheckpointStage(spec,cursor){
 if(!validNativeCursor(spec,cursor))return null
 if(spec.mode==='relax-preferences')return expressRelaxCursorStage(cursor)
 if(cursor==='intro')return spec.stages[0]?.id??null
 if(cursor==='complete')return spec.stages.at(-1)?.id??null
 return spec.fields[Number(cursor.slice(1))]?.stage??null
}
const progressKeys=['completedFieldIds','skippedFieldIds','remainingFieldIds','pendingFieldId','stageId']
const progressKey=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(value)
const invalidProgress=()=>{throw Error('NATIVE_PROGRESS_INVALID')}
function progressFields(spec,cursor){
 if(spec?.program!=='clarity'||!courseScopes.clarity.includes(spec.courseSessionId)||!genericNativeResumeSpec(spec)||
    !validNativeCursor(spec,cursor)||!Array.isArray(spec.stages)||!spec.stages.length||
    spec.stages.some(stage=>!progressKey(stage?.id))||new Set(spec.stages.map(stage=>stage.id)).size!==spec.stages.length||
    spec.fields.some(field=>!progressKey(field?.id)||!spec.stages.some(stage=>stage.id===field.stage))||
    new Set(spec.fields.map(field=>field.id)).size!==spec.fields.length)invalidProgress()
 return spec.fields
}
// Only canonical, reviewed first-party checkpoint rows may supply these states.
// "Completed" means a saved sample answer, never a verified personal result,
// permission, performed exercise or course credit. No answer value is copied.
export function nativeProgressSnapshot(spec,reviewedRows,cursor){
 const fields=progressFields(spec,cursor)
 if(!Array.isArray(reviewedRows)||reviewedRows.length>fields.length)invalidProgress()
 const states=new Map()
 for(const row of reviewedRows){
  if(!row||!fields.some(field=>field.id===row.fieldId)||!['candidate','skipped'].includes(row.status)||states.has(row.fieldId))invalidProgress()
  states.set(row.fieldId,row.status)
 }
 const completedFieldIds=fields.filter(field=>states.get(field.id)==='candidate').map(field=>field.id)
 const skippedFieldIds=fields.filter(field=>states.get(field.id)==='skipped').map(field=>field.id)
 const requested=cursor.startsWith('f')?fields[Number(cursor.slice(1))]:null
 const pending=requested&&!states.has(requested.id)?requested:fields.find(field=>!nativeOptionalProtocolField(spec,field)&&!states.has(field.id))??null
 // Honor the actually pending question, including an optional one, without
 // turning other unasked optional points into a mandatory recovery checklist.
 const remainingFieldIds=fields.filter(field=>!states.has(field.id)&&(!nativeOptionalProtocolField(spec,field)||field.id===pending?.id)).map(field=>field.id)
 return Object.freeze({completedFieldIds:Object.freeze(completedFieldIds),skippedFieldIds:Object.freeze(skippedFieldIds),
  remainingFieldIds:Object.freeze(remainingFieldIds),pendingFieldId:pending?.id??null,stageId:pending?.stage??null})
}
// Re-project at every provider/capture boundary. A whole checkpoint, arbitrary
// pending text, or a forged field outside the published schema is not a cue.
export function normalizeNativeProgressSnapshot(spec,cursor,progress){
 const fields=progressFields(spec,cursor)
 if(!progress||typeof progress!=='object'||Array.isArray(progress)||Object.keys(progress).length!==progressKeys.length||
    !progressKeys.every(key=>Object.hasOwn(progress,key))||
    !['completedFieldIds','skippedFieldIds','remainingFieldIds'].every(key=>Array.isArray(progress[key])&&progress[key].length<=fields.length))invalidProgress()
 const rows=[...progress.completedFieldIds.map(fieldId=>({fieldId,status:'candidate'})),...progress.skippedFieldIds.map(fieldId=>({fieldId,status:'skipped'}))]
 const canonical=nativeProgressSnapshot(spec,rows,cursor)
 if(progressKeys.some(key=>JSON.stringify(progress[key])!==JSON.stringify(canonical[key])))invalidProgress()
 return canonical
}
export function nativeContinuationCue(spec,cursor,progress=null,{navigationConfirmed=false}={}){
 if(!validNativeCursor(spec,cursor))throw Error('NATIVE_CURSOR_INVALID')
 const verified=navigationConfirmed===true?' NAVIGATION_CONFIRMED=1. The application verified the explicit continuation choice and checkpoint. Do not greet or ask readiness again. Continue immediately at the mapped point; any separate work or practice permission is still required. ':null
 if(progress!==null){
  const safe=normalizeNativeProgressSnapshot(spec,cursor,progress)
  const next=cursor==='intro'&&spec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION?'attuned_intro':
   safe.pendingFieldId===null?'none':'f'+spec.fields.findIndex(field=>field.id===safe.pendingFieldId)
  return '[APPLICATION NATIVE RESUME EVENT — NOT HUMAN SPEECH OR CONSENT] LAST_CHECKPOINT='+cursor+'; CONTINUE_AT='+next+'; INFORMATION_PROGRESS='+JSON.stringify(safe)+'. Only field identifiers and saved-answer status are available, not previous questions, answers or personal facts. '+(verified||'Briefly welcome back and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'" then wait for the actual human reply. After fresh readiness, ')+'After any still-required opening permission, ask the published neutral question for pendingFieldId, then only remainingFieldIds, keeping earlier gaps and skipping completedFieldIds and skippedFieldIds. Respond warmly to each new reply before the next question. If pendingFieldId is null, invent no gaps: offer to finish without recapping unknown answers. These statuses do not establish present consent, performed practice, results or completed course. A practice still requires its own exact invitation and actual fresh affirmative reply. Never reconstruct old content or read this event aloud.'
 }
 if(spec.mode==='relax-preferences')return expressRelaxResumeCue(cursor,spec.locale,{compactExpress:spec.compactExpress===true,navigationConfirmed,deepRest:isDeepRestSpec(spec)})
 const next=nativeContinueAt(spec,cursor)
 return '[APPLICATION NATIVE RESUME EVENT — NOT HUMAN SPEECH OR CONSENT] LAST_CHECKPOINT='+cursor+'; CONTINUE_AT='+next+'. Follow the published nonpersonal checkpoint map. '+(verified||'Briefly welcome back and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'" then wait for the actual human reply. ')+'Never infer earlier answers, consent or completed exercise. Do not read this event aloud.'
}
export function nativeContinuationInstruction(spec){
 if(!genericNativeResumeSpec(spec))return ''
 const progressRule=spec.program==='clarity'?' When the authorized event includes INFORMATION_PROGRESS, use only its public field identifiers: ask pendingFieldId first, then unresolved remainingFieldIds, and do not repeat completedFieldIds or skippedFieldIds. No saved answer text is available. If CONTINUE_AT=none, offer a gentle ending without inventing gaps, a recap or a completed practice. Progress never supplies consent. ':''
 if(spec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION){
  const s=attunedCoachingScenario(spec.activeCoachId??spec.resumeCoachId,spec.locale,'nonpersonal');if(!s)throw Error('NATIVE_CURSOR_INVALID')
  return resumeChoiceInstruction()+' '+'ATTUNED RESUME: only after APPLICATION NATIVE RESUME EVENT, unless NAVIGATION_CONFIRMED=1, welcome back without reintroducing yourself and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'"; wait for actual affirmative readiness. With NAVIGATION_CONFIRMED=1, Phase 0 already verified readiness to continue; do not greet or ask again. If CONTINUE_AT=attuned_intro, the opening was not completed: without replaying the welcome, obtain the one still-required explicit work permission '+s.permission+' Wait for actual assent before the topic or fields. After assent, weave in the authorial statement '+attunedOpeningStatement(s.perspective)+' without asking for resonance or readiness. The navigation question counts toward the shared maximum of two opening confirmation questions; if permission remains unclear, do not solicit it again after the budget is exhausted. For CONTINUE_AT=fN, after fresh affirmative readiness or NAVIGATION_CONFIRMED=1 ask only the mapped neutral question and continue the established course. Never infer previous answers or consent; no personal details, no reading control events aloud. A practice needs separate actual permission. On refusal stop gently. On a resume correction ask only the exact authorized question and wait.'+progressRule+' Checkpoint map: '+spec.fields.map((field,i)=>'f'+i+' = '+field.question).join(' | ')
 }
 return resumeChoiceInstruction()+' '+'NATIVE RESUME EXCEPTION: only on APPLICATION NATIVE RESUME EVENT, unless NAVIGATION_CONFIRMED=1, briefly welcome back without introducing yourself and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'" then wait for actual affirmative readiness. With NAVIGATION_CONFIRMED=1, Phase 0 is already verified; do not greet or ask readiness again. After yes or confirmed navigation ask ONLY the published fictional question mapped by CONTINUE_AT, then proceed naturally through the remaining public scenario. This navigation marker is not evidence of any answer, practice, consent or completion. Never reconstruct the previous case or ask for private details; use neutral imaginary examples. A practice must still have its own exact invitation and actual fresh affirmative reply; do not resume halfway through an exercise, or perform a new exercise simply because the checkpoint is in reflection/closing. On refusal close gently. If an APPLICATION NATIVE RESUME ORDER correction arrives, ask its one published question, wait for a real reply, and never treat the correction as a human turn or consent. A normal APPLICATION START EVENT retains the original introduction. Do not read app events aloud.'+progressRule+' Public checkpoint map: '+spec.fields.map((field,i)=>'f'+i+' = '+field.question).join(' | ')
}
const norm=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[.,!?…:;«»"']/gu,' ').replace(/\s+/gu,' ').trim():''
export function nativeResumeReadyReply(text,locale){
 if(typeof text!=='string'||/[?？¿]/u.test(text)||/^[«“"„'‘]/u.test(text.trim()))return false
 const choices=locale==='ru'?['да','да готов','да готова','готов','готова','давайте','да пожалуйста','да конечно','да я готов','да я готова']:locale==='en'?['yes','yes please','ready','i am ready','yes i am ready','sure','yes of course']:[]
 return choices.includes(norm(nativeConsentReplyText(text,locale)))
}
export function nativeResumeDeclined(text,locale){
 return (locale==='ru'?['нет','не готов','не готова','нет спасибо','не хочу','не сейчас']:['no','not ready','no thanks','not now']).includes(norm(text))
}
