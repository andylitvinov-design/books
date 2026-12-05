// Neutral, explicitly sent consent; opening a URL is never proof of consent.
export const ANALYSIS_CHANNELS=Object.freeze(['telegram','whatsapp'])
export const ANALYSIS_WA_CONSENT=Object.freeze({
 ru:'HHANALYSIS_RU — Хочу продолжить бесплатный личный анализ. Согласен на сохранение этого обращения в CRM Holistic House и личный ответ Андрея в WhatsApp. Без рассылок.',
 en:'HHANALYSIS_EN — I want to continue my free personal review. I consent to saving this enquiry in the Holistic House CRM and a personal WhatsApp reply from Andrey. No marketing.',
 es:'HHANALYSIS_ES — Quiero continuar mi revisión personal gratuita. Acepto guardar esta solicitud en el CRM de Holistic House y recibir una respuesta personal de Andrey por WhatsApp. Sin publicidad.'
})
export function analysisWaConsentLocale(text){
 if(typeof text!=='string'||text.length>400)return null
 return Object.keys(ANALYSIS_WA_CONSENT).find(lang=>ANALYSIS_WA_CONSENT[lang]===text.trim())||null
}
export function analysisWaConsentUrl(locale,number){
 if(!Object.hasOwn(ANALYSIS_WA_CONSENT,locale)||typeof number!=='string'||!/^[1-9][0-9]{7,14}$/.test(number))return null
 return 'https://wa.me/'+number+'?text='+encodeURIComponent(ANALYSIS_WA_CONSENT[locale])
}
export function analysisDrawingReference(value){
 if(typeof value!=='string'||value.length>1200)return null
 const found=[...new Set(value.match(/\bHH-[A-F0-9]{12}\b/g)||[])]
 return found.length===1?found[0]:null
}
// Explicit public, non-pilot continuation; actual provider/identity checks stay server-side.
export function analysisWaContinuationEnabled(env){
 return env.HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED==='true'&&
  env.HH_MY_COACH_EXPRESS_ANALYSIS_WHATSAPP_ENABLED==='true'&&
  env.HH_CRM_WA_ACCOUNT_LINK_PUBLIC_ENABLED==='true'&&
  env.HH_CRM_MSG_PRODUCTION_APPROVED==='true'&&
  env.HH_CRM_WA_ACCOUNT_LINK_PILOT_ENABLED!=='true'&&
  env.HH_CRM_MSG_WHATSAPP_PILOT_ENABLED!=='true'&&
  env.HH_CRM_WA_DIAGNOSTIC_ENABLED==='true'&&
  env.HH_CRM_WA_DIAGNOSTIC_PUBLIC_ENABLED==='true'&&
  env.HH_CRM_MSG_WHATSAPP_ENABLED==='true'
}
