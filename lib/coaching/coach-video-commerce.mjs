// Server-authoritative draft catalog; prices are CAD for existing Square Canada.
export const packs=Object.freeze({"mini":{"credits":300,"cadMinor":699},"standard":{"credits":650,"cadMinor":1399},"premium":{"credits":1400,"cadMinor":2799}});
export const formats=Object.freeze({"reaction":{"credits":15,"seconds":5,"mode":"i2v","providerEstimateCents":11},"support":{"credits":30,"seconds":5,"mode":"s2v","providerEstimateCents":10},"personal":{"credits":60,"seconds":10,"mode":null},"practice":{"credits":120,"seconds":20,"mode":null}});
export const phrases=Object.freeze({"ru":{"rest":"Дайте себе немного отдыха.","courage":"У вас получится сделать шаг.","celebrate":"Поздравляю! Вы отлично справились."},"en":{"rest":"Give yourself a little time to rest.","courage":"You can take one small step.","celebrate":"Congratulations! Well done."},"es":{"rest":"Date un momento para descansar.","courage":"Puedes dar un pequeño paso.","celebrate":"¡Enhorabuena! Lo has hecho muy bien."}});
export function normalizeOrder(body,allowed){
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['action','operationId','coachId','format','locale','topic','consent'].includes(k))||body.action!=='order'||!['operationId','coachId','format','locale','topic'].every(k=>typeof body[k]==='string')||!uuid.test(body.operationId||'')||!allowed.includes(body.coachId)||!Object.hasOwn(formats,body.format)||!formats[body.format].mode||!Object.hasOwn(phrases,body.locale)||!Object.hasOwn(phrases[body.locale],body.topic)||body.consent!==true)throw Error('COACH_VIDEO_INVALID_ORDER')
 return {operationId:body.operationId.toLowerCase(),coachId:body.coachId,format:body.format,locale:body.locale,topic:body.topic,...formats[body.format],text:body.format==='support'?phrases[body.locale][body.topic]:null}
}
export function paidAvailable(granted,spent){
 if(!Number.isSafeInteger(granted)||granted<0||!Number.isSafeInteger(spent)||spent<0)throw Error('COACH_VIDEO_LEDGER_INVALID')
 return Math.max(0,granted-spent)
}
export function approvedPair(env,coach,mode){
 return typeof env.HH_COACH_VIDEO_APPROVED_PAIRS==='string'&&env.HH_COACH_VIDEO_APPROVED_PAIRS.split(',').map(s=>s.trim()).includes(coach+':'+mode)
}
export function pilotAccountAllowed(env,accountId){
 if(typeof accountId!=='string'||!accountId)return false
 return env.HH_COACH_VIDEO_PUBLIC_APPROVED==='true'||String(env.HH_COACH_VIDEO_PILOT_ACCOUNTS||'').split(',').map(x=>x.trim()).includes(accountId)
}
export function productGate(env,now=Date.now()){
 const expires=Date.parse(env.HH_COACH_VIDEO_RATE_VERIFIED_UNTIL||'')
 return env.HH_COACH_VIDEO_SCHEMA_APPROVED==='true'&&env.HH_COACH_VIDEO_COMMERCE_ENABLED==='true'&&env.HH_COACH_VIDEO_BUDGET_APPROVED==='true'&&env.HH_COACH_VIDEO_TERMS_APPROVED==='true'&&env.HH_COACH_VIDEO_STORAGE_APPROVED==='true'&&env.HH_COACH_VIDEO_RECOVERY_APPROVED==='true'&&env.HH_COACH_VIDEO_PRIVACY_APPROVED==='true'&&Number.isFinite(expires)&&expires>now&&expires<=now+7*86400000
}
