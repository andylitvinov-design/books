import {V14_LOCALIZED_RU_PINS} from '../../data/assessments/v14-localized-pins.mjs'
import {V14_REUSED_RU_IDS} from '../../data/assessments/v14-reused-russian-editions.mjs'
// Existing-library entry only; course-level admission/persistence remains separate.
import {V14_COURSE_SLOTS as PERSONALITY_ASSESSMENT_V13_SLOTS,V14_COURSE_MANUAL_OPT_IN_IDS} from './personality-v14-course.mjs'
const locales=['en','ru','es']
const manualCourseOptInIds=new Set(['6b3e1ac6-397d-48a9-bfcd-29afec6f0410','7b4be9f3-7473-59e1-9d82-39aff2d669ac','a4b6a1c9-78de-4c57-a98b-52dd2e9f8190',...V14_COURSE_MANUAL_OPT_IN_IDS])
const pinMatches=(slot,pin,d)=>Boolean(d&&d.id===pin.id&&d.key===slot.definitionKey&&d.version===pin.version&&d.instrumentLocale===pin.locale&&d.translationVersion===pin.translationVersion&&d.scoringVersion===pin.scoringVersion&&d.contentHash===pin.contentHash&&d.questions?.length===pin.questionCount)
export const v13SourceQuery=(locale,lesson,audio=false)=>new URLSearchParams({from:'self-discovery',discoveryVersion:'13',discoveryLocale:locales.includes(locale)?locale:'en',...(Number.isInteger(lesson)&&lesson>=1&&lesson<=16?{discoveryLesson:String(lesson),...(audio?{discoveryAudio:'1'}:{})}:{})}).toString()
export function v13LibraryHref(slot,pin,locale,entries){
 if(slot.registryStatus!=='registered-reference'||!slot.pins.some(p=>p.id===pin.id&&p.locale===pin.locale))return null
 const e=entries.find(x=>x.key===slot.definitionKey)
 // Only this exact account-only PHQ-9 form may use the existing canonical runner's item-level safety flow.
 const managedPhq=slot.slotId==='v13.1-l01:phq-9'&&slot.definitionKey==='phq-9'&&(pin.id==='a251ab33-c65a-4eaf-a74c-43e4cb219c4c'&&pin.locale==='en'||pin.id===V14_LOCALIZED_RU_PINS['phq-9']?.id&&pin.locale==='ru')&&e?.guestEligible===false&&e?.managedSafety===true
 // Explicit test language, existing free/access/licensing rules, no safety or consent bypass.
 if(!e?.selectable||e.free!==true||e.rightsStatus!=='cleared'||(e.managedSafety&&!managedPhq)||(e.explicitOptIn&&!(manualCourseOptInIds.has(pin.id)&&e.guestEligible===false&&e.starterEligible===false))||!pinMatches(slot,pin,e.definition))return null
 if(V14_REUSED_RU_IDS.includes(pin.id))return '/ru/app/daybook/self-discovery?version=13&lesson='+slot.lesson+'&phase=practice'
 return '/'+pin.locale+'/app/tests?explore=1&test='+encodeURIComponent(slot.definitionKey)+'&'+v13SourceQuery(locale)
}
export function v13OwnedHistory(slots,results,accountId,verify){
 if(!accountId||typeof verify!=='function')return []
 return (Array.isArray(results)?results:[]).filter(r=>r?.accountId===accountId&&slots.some(s=>s.registryStatus==='registered-reference'&&s.definitionKey===r.definitionKey&&s.pins.some(p=>p.id===r.definitionId&&p.version===r.definitionVersion&&p.locale===r.instrumentLocale&&p.contentHash===r.contentHash&&p.translationVersion===r.translationVersion&&p.scoringVersion===r.scoringVersion))&&verify(r))
}
export function v13RetakeHref(id,locale,entriesByLocale){
 // The history control has a generic Retake label. Keep foreign-language history readable,
 // but use the lesson's explicit language-labelled control to start a different edition.
 for(const s of PERSONALITY_ASSESSMENT_V13_SLOTS)for(const p of s.pins)if(p.id===id&&p.locale===locale)return v13LibraryHref(s,p,locale,entriesByLocale[p.locale]||[])
 return null
}
