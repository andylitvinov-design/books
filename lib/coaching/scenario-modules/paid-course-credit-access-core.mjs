import {COACH_CREDIT_TARIFF} from '../coach-credit-tariff.mjs'
import {validPaidWalletQuote,paidCourseRuntimeHref,paidCourseRuntimeSelection,paidSessionCreditTerms} from './paid-course-entry-funding.mjs'
// Source-owned exact variant registration. The existing wallet service and
// actual course runtime must be reviewed and connected together. No tariff is
// inferred from preview EUR prices, video XP, flags or client-supplied data.
function registered(catalog,scope,terms){
 const matches=catalog.filter(a=>a.programId===scope.programId&&a.variant===scope.variant&&a.releaseId===scope.releaseId)
 const a=matches.length===1?matches[0]:null
 return terms&&a?.reviewed===true&&a.unit==='session'&&a.tariffRevision===terms.tariffRevision&&a.currency===terms.currency&&a.amountMinor===terms.requiredMinor&&
  ['readWallet','authorize','readAdmission','renderRun'].every(k=>typeof a[k]==='function')?a:null
}
function scopeMatches(r,actor,state){
 const s=state.scope
 return r&&r.accountId===actor.id&&['attemptId','programId','variant','releaseId','coachId','locale'].every(k=>r[k]===s[k])&&
  ['intent','runId','checkpointId'].every(k=>r[k]===state[k])
}
function admitted(r,actor,state,terms,sessionId){
 const s=state.scope
 return scopeMatches(r,actor,state)&&r.sessionId===sessionId&&r.tariffRevision===terms.tariffRevision&&r.status==='authorized'&&typeof r.authorizationId==='string'&&r.authorizationId.length>0&&
  typeof r.admittedRunId==='string'&&typeof r.admittedProtocolId==='string'&&
  (state.intent!=='resume'||(r.admittedRunId===state.runId&&r.admittedProtocolId===state.checkpointId))&&
  paidCourseRuntimeHref(r.launchHref,s.locale,{runId:r.admittedRunId,protocolId:r.admittedProtocolId,programId:s.programId,variant:s.variant,releaseId:s.releaseId,coachId:s.coachId})
}
export function createPaidCoachCreditAccess({catalog=[],uuid=()=>globalThis.crypto.randomUUID(),policy=COACH_CREDIT_TARIFF,now=Date.now}={}){
 return async function creditAccess(config,actor,state,{templates}={}){
  const scope=state?.scope,base={scope,intent:state?.intent,runId:state?.runId,checkpointId:state?.checkpointId,status:'unavailable'}
  if(!scope||!actor||actor.id!==scope.accountId||state.stage!=='access'||!Array.isArray(templates)||!templates.length)return {...base,reason:'CREDIT_SCOPE_INVALID'}
  const terms=paidSessionCreditTerms(policy)
  if(!terms)return {...base,reason:'CREDIT_SETTLEMENT_UNAPPROVED'}
  const entry=registered(catalog,scope,terms)
  if(!entry)return {...base,reason:'CREDIT_ADAPTER_UNAVAILABLE'}
  // No quote until the actual registered renderer/runtime has independently
  // verified that this exact account, release and run can be delivered.
  const admission=await entry.readAdmission(config,actor,state,{templates})
  if(admission?.available!==true||!scopeMatches(admission,actor,state)||typeof admission.sessionId!=='string'||!templates.some(t=>t.sessionId===admission.sessionId))return {...base,reason:'RUNTIME_NOT_ADMITTED'}
  if(admission.authorizationId){
   return admitted(admission,actor,state,terms,admission.sessionId)?{...base,status:'authorized',authorizationId:admission.authorizationId,launchHref:admission.launchHref}:{...base,reason:'COURSE_AUTHORIZATION_UNAVAILABLE'}
  }
  // Broad course acceptance is not permission to buy a specific session.
  // Require a distinct affirmative choice bound to a server-sealed exact
  // session quote. Current entry does not issue that proof: remain held.
  const q=state.acceptedSessionQuote,stamp=now()
  if(!q||q.accepted!==true||typeof q.id!=='string'||!q.id||!scopeMatches(q,actor,state)||q.sessionId!==admission.sessionId||q.tariffRevision!==terms.tariffRevision||q.currency!==terms.currency||q.requiredCredits!==terms.requiredCredits||q.requiredMinor!==terms.requiredMinor||!Number.isSafeInteger(stamp)||!Number.isSafeInteger(q.expiresAt)||q.expiresAt<=stamp)return {...base,reason:'CREDIT_SESSION_QUOTE_REQUIRED'}
  const wallet=await entry.readWallet(config,actor)
  if(wallet?.enabled!==true||wallet.currency!=='CAD'||!Number.isSafeInteger(wallet.balanceMinor)||wallet.balanceMinor<0)return {...base,reason:'WALLET_UNAVAILABLE'}
  const balance=wallet.balanceMinor,required=terms.requiredMinor
  if(balance<required){
   const quote={id:uuid(),currency:terms.currency,tariffRevision:terms.tariffRevision,requiredMinor:required,balanceMinor:balance,topupMinor:terms.topupMinor,requiredCredits:terms.requiredCredits,balanceCredits:Math.floor(balance/terms.minorPerCredit),topupCredits:terms.topupCredits,providers:Array.isArray(wallet.providers)?wallet.providers.filter(p=>['paypal_personal','square_api'].includes(p)):[]}
   if(!validPaidWalletQuote(quote))return {...base,reason:'WALLET_PURCHASE_UNAVAILABLE'}
   return {...base,status:'insufficient',purchaseAvailable:true,quoteId:quote.id,requiredCredits:quote.requiredCredits,balanceCredits:quote.balanceCredits,walletQuote:quote}
  }
  // The actual registered authorizer must recheck the published template,
  // accepted tariff/terms, current verified wallet, reversals and exact
  // run/checkpoint atomically; replay of attemptId must never debit twice.
  const receipt=await entry.authorize(config,actor,state,{templates,sessionId:admission.sessionId,quoteId:q.id,tariffRevision:terms.tariffRevision,credits:terms.requiredCredits,amountMinor:required,currency:terms.currency})
  if(!admitted(receipt,actor,state,terms,admission.sessionId))return {...base,reason:'COURSE_AUTHORIZATION_UNAVAILABLE'}
  return {...base,status:'authorized',authorizationId:receipt.authorizationId,launchHref:receipt.launchHref}
 }
}
// This dispatch stays on the existing sessions page. A URL never supplies
// authorization: the registered renderer must authenticate the current
// account and read the exact paid run + protocol/entitlement again. Empty
// registry => null/notFound, not a public brochure or legacy fallback.
export async function renderPaidCoachRun(catalog,locale,query,policy=COACH_CREDIT_TARIFF){
 const scope=paidCourseRuntimeSelection(locale,query)
 if(!scope)return null
 const entry=registered(catalog,scope,paidSessionCreditTerms(policy))
 return entry?entry.renderRun(scope):null
}
