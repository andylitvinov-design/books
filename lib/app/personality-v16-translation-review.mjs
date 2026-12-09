// Offline source-pinned translation compiler. Preserve legacy source fingerprints; also verify a full canonical source digest.
import {canonicalJSON} from '../assessments/contracts.js'
export function translateV16Definition(source,candidate,sourcePin,makeId,digest,sourceCanonicalHash=sourcePin.contentHash){
 const check=(ok,reason)=>{if(!ok)throw Error(reason)}
 check(candidate?.status==='review-only'&&['ru','es'].includes(candidate.locale),'V16_TRANSLATION_REVIEW_ONLY')
 check(canonicalJSON(candidate.sourcePin)===canonicalJSON(sourcePin),'V16_TRANSLATION_PIN_MISMATCH')
 check(source&&source.id===sourcePin.id&&source.key===candidate.key&&source.version===sourcePin.version&&source.instrumentLocale==='en'&&sourcePin.locale==='en'&&source.translationVersion===sourcePin.translationVersion&&source.scoringVersion===sourcePin.scoringVersion&&source.contentHash===sourcePin.contentHash&&source.questions.length===sourcePin.questionCount,'V16_TRANSLATION_SOURCE_CHANGED')
 const {contentHash,...original}=source
 check(typeof sourceCanonicalHash==='string'&&/^sha256:[a-f0-9]{64}$/.test(sourceCanonicalHash)&&digest(canonicalJSON(original))===sourceCanonicalHash,'V16_TRANSLATION_SOURCE_HASH')
 check(candidate.items.length===source.questions.length&&candidate.title.trim(),'V16_TRANSLATION_ITEM_COUNT')
 check((candidate.responseAnchors?.length??0)===(source.responseAnchors?.length??0)&&Boolean(candidate.instructions)===Boolean(source.instructions),'V16_TRANSLATION_TEXT_SHAPE')
 const questions=source.questions.map((q,i)=>{
  const t=candidate.items[i]
  check(t.id===q.id&&typeof t.text==='string'&&t.text.trim()&&(t.responseAnchors?.length??0)===(q.responseAnchors?.length??0)&&!q.anchors&&!q.instructions,'V16_TRANSLATION_ITEM_SHAPE')
  return {...q,text:t.text,...(q.responseAnchors?{responseAnchors:t.responseAnchors}:{})}
 })
 const languageNote=candidate.locale==='ru'?'Перевод Holistic House. Независимая психометрическая валидация этой языковой версии не подтверждена.':'Traducción de Holistic House. No se ha confirmado la validación psicométrica independiente de esta versión lingüística.'
 const payload={...original,id:makeId(sourcePin,candidate.locale),title:candidate.title,instrumentLocale:candidate.locale,translationVersion:'hh-'+candidate.locale+'-v16-v1-unvalidated',questions,...(source.responseAnchors?{responseAnchors:candidate.responseAnchors}:{}),...(source.instructions?{instructions:candidate.instructions}:{}),source:{...source.source,translationSourceDefinitionId:source.id,translationSourceContentHash:contentHash,translationStatus:'hh-forward-translation-unvalidated',languageNote,translationBasis:'V16 exact source-pinned forward translation; review required before admission',translationReleaseReview:candidate.releaseReview}}
 return {...payload,contentHash:digest(canonicalJSON(payload))}
}
