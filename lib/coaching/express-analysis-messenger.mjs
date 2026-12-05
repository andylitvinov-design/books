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
// Exact typed captions distinguish image roles; legacy single-reference captions
// remain drawings and do not imply consent to a durable private copy.
export function analysisMediaCaption(value){
 const ref=analysisDrawingReference(value)
 if(!ref)return {reference:null,kind:'drawing',archive:false}
 const exact=value.trim().match(/^(HH-[A-F0-9]{12}) (DRAWING|PORTRAIT)$/)
 return {reference:ref,kind:exact?.[2]==='PORTRAIT'?'portrait':'drawing',archive:Boolean(exact)}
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


// A reference in ordinary text is never proof of a drawing or of ownership.
// Only a signed provider photo with a single public reference enters the
// request-specific path. The DB rechecks the exact account/peer/thread.
export function analysisDrawingEnvelope(channel,event,now){
 if(!ANALYSIS_CHANNELS.includes(channel)||event?.type!=='incoming'||event.stop===true||event.callbackId||
    !Number.isSafeInteger(now)||!Number.isSafeInteger(event.sentAt)||
    event.sentAt<=0||event.sentAt>now+60_000||now-event.sentAt>10*60_000||
    typeof event.analysisDrawingReference!=='string'||!/^HH-[A-F0-9]{12}$/.test(event.analysisDrawingReference)||
    typeof event.photoFileId!=='string'||typeof event.userId!=='string')return null
 if(channel==='telegram'){
  if(event.analysisDirectPeer!==true||!/^\d{1,25}$/.test(event.userId)||
     !/^tg:\d+$/.test(event.eventId||'')||!/^tg:\d{1,25}:\d+$/.test(event.messageId||'')||
     !event.messageId.startsWith('tg:'+event.userId+':')||
     !/^[A-Za-z0-9_-]{10,256}$/.test(event.photoFileId)||
     (event.photoBytes!==null&&event.photoBytes!==undefined&&(!Number.isSafeInteger(event.photoBytes)||event.photoBytes<1||event.photoBytes>5*1024*1024)))return null
 }else if(!/^[1-9][0-9]{7,14}$/.test(event.userId)||!/^\d{5,25}$/.test(event.accountId||'')||
   !/^wa:[A-Za-z0-9._:=+/-]{10,256}$/.test(event.eventId||'')||event.messageId!==event.eventId||
   event.waProviderSentAt!==event.sentAt||!/^\d{10,40}$/.test(event.photoFileId))return null
 if(event.analysisMediaKind!==undefined&&!['drawing','portrait'].includes(event.analysisMediaKind))return null
 const kind=event.analysisMediaKind||'drawing'
 if(kind==='portrait'&&event.analysisMediaArchive!==true)return null
 return {reference:event.analysisDrawingReference,sentAt:new Date(event.sentAt).toISOString(),kind,archive:event.analysisMediaArchive===true}
}

// This checks bytes returned by the existing authenticated provider reader,
// not just webhook media metadata. No full image decode or durable storage is claimed.
export function verifiedExpressAnalysisDrawing(image){
 const b=image?.bytes
 if(!(b instanceof Uint8Array)||b.length<128||b.length>5*1024*1024)return false
 return image.contentType==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255||
  image.contentType==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)
}
