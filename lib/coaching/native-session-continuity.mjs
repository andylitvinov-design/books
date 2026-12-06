import {resumeChoiceInstruction} from './native-resume-voice-choice.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION} from './native-attuned-clarity.mjs'
import {attunedCoachingScenario} from './coach-attuned-session-20261205.mjs'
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
 if(spec.mode==='relax-preferences')return expressRelaxResumeField(cursor,{compactExpress:spec.compactExpress===true})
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
export function nativeContinuationCue(spec,cursor){
 if(!validNativeCursor(spec,cursor))throw Error('NATIVE_CURSOR_INVALID')
 if(spec.mode==='relax-preferences')return expressRelaxResumeCue(cursor,spec.locale,{compactExpress:spec.compactExpress===true})
 const next=nativeContinueAt(spec,cursor)
 return '[APPLICATION NATIVE RESUME EVENT — NOT HUMAN SPEECH OR CONSENT] LAST_CHECKPOINT='+cursor+'; CONTINUE_AT='+next+'. Follow the published nonpersonal checkpoint map. Briefly welcome back and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'" then wait for the actual human reply. Never infer earlier answers, consent or completed exercise. Do not read this event aloud.'
}
export function nativeContinuationInstruction(spec){
 if(!genericNativeResumeSpec(spec))return ''
 if(spec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION){
  const s=attunedCoachingScenario(spec.resumeCoachId,spec.locale,'nonpersonal');if(!s)throw Error('NATIVE_CURSOR_INVALID')
  return resumeChoiceInstruction()+' '+'ATTUNED RESUME: only after APPLICATION NATIVE RESUME EVENT, welcome back without reintroducing yourself and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'"; wait for actual affirmative readiness. If CONTINUE_AT=attuned_intro, the opening was not completed: offer the separate authorial perspective '+s.perspective+' Wait and respond in character, then obtain separate explicit work permission '+s.permission+' Wait before the topic or fields. For CONTINUE_AT=fN, after fresh affirmative readiness ask only the mapped neutral question and continue the established course. Never infer previous answers or consent; no personal details, no reading control events aloud. A practice needs separate actual permission. On refusal stop gently. On a resume correction ask only the exact authorized question and wait. Checkpoint map: '+spec.fields.map((field,i)=>'f'+i+' = '+field.question).join(' | ')
 }
 return resumeChoiceInstruction()+' '+'NATIVE RESUME EXCEPTION: only on APPLICATION NATIVE RESUME EVENT, briefly welcome back without introducing yourself and ask exactly "'+expressRelaxResumeReadiness(spec.locale)+'" then wait for actual affirmative readiness. After yes ask ONLY the published fictional question mapped by CONTINUE_AT, then proceed naturally through the remaining public scenario. This navigation marker is not evidence of any answer, practice, consent or completion. Never reconstruct the previous case or ask for private details; use neutral imaginary examples. A practice must still have its own exact invitation and actual fresh affirmative reply; do not resume halfway through an exercise, or perform a new exercise simply because the checkpoint is in reflection/closing. On refusal close gently. If an APPLICATION NATIVE RESUME ORDER correction arrives, ask its one published question, wait for a real reply, and never treat the correction as a human turn or consent. A normal APPLICATION START EVENT retains the original introduction. Do not read app events aloud. Public checkpoint map: '+spec.fields.map((field,i)=>'f'+i+' = '+field.question).join(' | ')
}
const norm=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[.,!?…:;«»"']/gu,' ').replace(/\s+/gu,' ').trim():''
export function nativeResumeReadyReply(text,locale){
 const choices=locale==='ru'?['да','да готов','да готова','готов','готова','давайте','да пожалуйста','да конечно','да я готов','да я готова']:locale==='en'?['yes','yes please','ready','i am ready','yes i am ready','sure','yes of course']:[]
 return choices.includes(norm(text))
}
export function nativeResumeDeclined(text,locale){
 return (locale==='ru'?['нет','не готов','не готова','нет спасибо','не хочу','не сейчас']:['no','not ready','no thanks','not now']).includes(norm(text))
}
