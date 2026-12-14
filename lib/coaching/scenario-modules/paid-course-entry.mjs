// Shared entry modules precede, but never alter, an authored lesson timeline.
// Pure Director contract. Authoritative reads must originate in authenticated
// server adapters. Never expose this reducer as an unrestricted event API.
export const PAID_COURSE_ENTRY_VERSION='hh-paid-course-entry-v1'
export const PAID_COURSE_ENTRY_MODULES=Object.freeze([
 Object.freeze({id:'course_history',order:1,authority:'verified-course-history'}),
 Object.freeze({id:'course_presentation_access',order:2,authority:'explicit-client-choice-and-server-access'})
])
export const paidCourseEntryModules=()=>PAID_COURSE_ENTRY_MODULES
const fields=['accountId','programId','variant','attemptId','coachId','locale','releaseId']
const nonempty=v=>typeof v==='string'&&v.length>0&&v.length<=160
const exact=(s,v)=>v&&fields.every(k=>s[k]===v[k])
const changed=(s,patch)=>Object.freeze({...s,...patch})
export function createPaidCourseEntry(scope){
 if(!scope||!['programId','variant','attemptId','coachId','releaseId'].every(k=>nonempty(scope[k]))||!['en','ru','es'].includes(scope.locale)||!(scope.accountId===null||nonempty(scope.accountId)))throw Error('PAID_COURSE_ENTRY_SCOPE_INVALID')
 return Object.freeze({version:PAID_COURSE_ENTRY_VERSION,scope:Object.freeze(Object.fromEntries(fields.map(k=>[k,scope[k]]))),stage:'history',history:null,runId:null,checkpointId:null,intent:null,quote:null})
}
// Only the existing authenticated course repository may produce history.
// Missing/incomplete history is not evidence of a new customer.
export function resolvePaidCourseHistory(state,receipt){
 if(state.stage!=='history'||!exact(state.scope,receipt?.scope))return state
 const status=receipt.status
 if(status==='unavailable'||!state.scope.accountId)return changed(state,{stage:'presentation',history:'unavailable',intent:'preview'})
 if(status==='new')return changed(state,{stage:'presentation',history:'new',intent:'start'})
 if(['active','completed','previous'].includes(status)&&nonempty(receipt.runId)&&(status!=='active'||nonempty(receipt.checkpointId)))return changed(state,{stage:'history-choice',history:status,runId:receipt.runId,checkpointId:status==='active'?receipt.checkpointId:null})
 return state
}
// The caller must supply a FINAL explicit human choice, not a model guess,
// provisional ASR, silence, or a generated tool argument. No balance read here.
export function paidCourseHumanChoice(state,choice){
 if(choice==='decline'&&!['ready','declined'].includes(state.stage))return changed(state,{stage:'declined',quote:null})
 if(state.stage==='history-choice'){
  if(choice==='continue'&&state.history==='active')return changed(state,{stage:'access',intent:'resume'})
  if(choice==='restart')return changed(state,{stage:'presentation',intent:'restart',runId:null,checkpointId:null})
 }
 if(state.stage==='decision'&&choice==='accept')return changed(state,{stage:'access'})
 return state
}
export function paidCoursePresentationDelivered(state){
 return state.stage==='presentation'?changed(state,{stage:'decision'}):state
}
// Access must cover the exact offer/variant and run intent. A wallet balance
// alone is not an admission receipt; only an already granted/reserved access
// operation may return 'authorized'. No debit is performed by this module.
export function resolvePaidCourseAccess(state,receipt){
 if(state.stage!=='access'||!exact(state.scope,receipt?.scope)||receipt.intent!==state.intent||receipt.runId!==state.runId||receipt.checkpointId!==state.checkpointId)return state
 if(receipt.status==='unavailable'||state.history==='unavailable'||!state.scope.accountId)return changed(state,{stage:'blocked',quote:null})
 if(receipt.status==='authorized'&&nonempty(receipt.authorizationId))return changed(state,{stage:'ready',authorizationId:receipt.authorizationId,quote:null})
 if(receipt.status==='insufficient'&&receipt.purchaseAvailable===true&&nonempty(receipt.quoteId)&&Number.isSafeInteger(receipt.requiredCredits)&&Number.isSafeInteger(receipt.balanceCredits)&&receipt.requiredCredits>0&&receipt.balanceCredits>=0&&receipt.balanceCredits<receipt.requiredCredits){
  return changed(state,{stage:'payment',quote:Object.freeze({id:receipt.quoteId,requiredCredits:receipt.requiredCredits,balanceCredits:receipt.balanceCredits})})
 }
 return changed(state,{stage:'blocked',quote:null})
}
// Verified server receipt (not a return URL or payment-provider UI success)
// permits a fresh authorization check only. It cannot unlock the lesson.
export function paidCoursePaymentVerified(state,receipt){
 if(state.stage!=='payment'||!exact(state.scope,receipt?.scope)||receipt.quoteId!==state.quote?.id||receipt.status!=='verified'||!nonempty(receipt.paymentId))return state
 return changed(state,{stage:'access',quote:null})
}
export function paidCourseEntryDirective(state){
 switch(state.stage){
  case 'history':return 'read_history'
  case 'history-choice':return state.history==='active'?'ask_continue_or_restart_once':'ask_restart_or_decline_once'
  case 'presentation':return 'present_free_course'
  case 'decision':return 'ask_continue_once'
  case 'access':return 'check_authoritative_access'
  case 'payment':return 'offer_credit_purchase_and_show_form'
  case 'ready':return 'enter_verified_course'
  case 'declined':return 'close_without_charge'
  default:return 'explain_unavailable_without_claiming_zero_balance'
 }
}
// The existing paid products have no registered fulfillment/credit adapter.
// The public preview must not manufacture history or balance. This function
// gives the UI the same two modules with an explicitly unavailable read.
export function createPaidCoursePreview(programId,variant='standard',locale='en',coachId='unassigned'){
 const state=createPaidCourseEntry({accountId:null,programId,variant,attemptId:'public-preview',coachId,locale,releaseId:'public-preview'})
 return resolvePaidCourseHistory(state,{scope:state.scope,status:'unavailable'})
}
export function confirmPaidCoursePreview(state){
 const accepted=paidCourseHumanChoice(paidCoursePresentationDelivered(state),'accept')
 return resolvePaidCourseAccess(accepted,{scope:accepted.scope,intent:accepted.intent,runId:accepted.runId,checkpointId:accepted.checkpointId,status:'unavailable'})
}

export function paidCourseTextChoice(text,locale,stage,history=null){
 if(typeof text!=='string'||text.length>160||/[?¿？]|^[«“"„']/u.test(text.trim()))return null
 const s=text.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[.!¡,;…]/gu,' ').replace(/\s+/gu,' ').trim()
 const startOnly={en:['yes start','i want to start','start','let\'s start','yes let\'s start'],ru:['да хочу начать','хочу начать','да начнем','давайте начнем','да давайте начнем','начать','начнем','да начать'],es:['sí empezar','quiero empezar','empecemos']}[locale]||[]
 const words={
  en:{yes:['yes','yes please','yes continue','i want to continue','continue','sure','of course'],no:['no','not now','no thanks','stop','cancel'],restart:['restart','start over','start again']},
  ru:{yes:['да','да хочу','да продолжим','да давайте продолжим','да продолжить','хочу продолжить','продолжить','продолжим','давайте продолжим','конечно'],no:['нет','не сейчас','нет спасибо','остановимся','отмена'],restart:['заново','сначала','начать заново','начнем сначала','давайте начнем заново','начать новый курс','новое прохождение','новая сессия','начать новую сессию','давайте новую сессию']},
  es:{yes:['sí','si','sí continuar','sí quiero continuar','continuar','continuemos','claro'],no:['no','ahora no','no gracias','cancelar','parar'],restart:['empezar de nuevo','reiniciar','comenzar de nuevo']}
 }[locale]
 if(!words||!['decision','history-choice'].includes(stage))return null
 if(words.no.includes(s))return 'decline'
 if(stage==='history-choice')return words.restart.includes(s)?'restart':history==='active'&&words.yes.includes(s)&&!['yes','yes please','да','да хочу','sí','si','sure','конечно','claro','of course'].includes(s)?'continue':null
 return words.yes.includes(s)||startOnly.includes(s)?'accept':null
}

// Only a previously server-sealed affirmative entry can be rechecked. A
// redirect, balance display, or client receipt cannot itself unlock a lesson.
export function recheckPaidCourseAccess(state){
 if(!state||!['payment','blocked'].includes(state.stage)||!['start','restart','resume','preview'].includes(state.intent))return state
 return changed(state,{stage:'access',quote:null,walletQuote:null})
}
