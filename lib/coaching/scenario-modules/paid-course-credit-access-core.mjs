import {validPaidWalletQuote,paidCourseRuntimeHref,paidCourseRuntimeSelection} from './paid-course-entry-funding.mjs'
// Source-owned exact variant registration. The existing wallet service and
// actual course runtime must be reviewed and connected together. No tariff is
// inferred from preview EUR prices, video XP, flags or client-supplied data.
function registered(catalog,scope){
 const matches=catalog.filter(a=>a.programId===scope.programId&&a.variant===scope.variant&&a.releaseId===scope.releaseId)
 const a=matches.length===1?matches[0]:null
 return a?.reviewed===true&&a.currency==='CAD'&&Number.isSafeInteger(a.amountMinor)&&a.amountMinor>=100&&a.amountMinor<=100000&&
  ['readWallet','authorize','readAdmission','renderRun'].every(k=>typeof a[k]==='function')?a:null
}
function scopeMatches(r,actor,state){
 const s=state.scope
 return r&&r.accountId===actor.id&&['attemptId','programId','variant','releaseId','coachId','locale'].every(k=>r[k]===s[k])&&
  ['intent','runId','checkpointId'].every(k=>r[k]===state[k])
}
function admitted(r,actor,state){
 const s=state.scope
 return scopeMatches(r,actor,state)&&r.status==='authorized'&&typeof r.authorizationId==='string'&&r.authorizationId.length>0&&
  typeof r.admittedRunId==='string'&&typeof r.admittedProtocolId==='string'&&
  (state.intent!=='resume'||(r.admittedRunId===state.runId&&r.admittedProtocolId===state.checkpointId))&&
  paidCourseRuntimeHref(r.launchHref,s.locale,{runId:r.admittedRunId,protocolId:r.admittedProtocolId,programId:s.programId,variant:s.variant,releaseId:s.releaseId,coachId:s.coachId})
}
export function createPaidCoachCreditAccess({catalog=[],uuid=()=>globalThis.crypto.randomUUID()}={}){
 return async function creditAccess(config,actor,state,{templates}={}){
  const scope=state?.scope,base={scope,intent:state?.intent,runId:state?.runId,checkpointId:state?.checkpointId,status:'unavailable'}
  if(!scope||!actor||actor.id!==scope.accountId||state.stage!=='access'||!Array.isArray(templates)||!templates.length)return {...base,reason:'CREDIT_SCOPE_INVALID'}
  const entry=registered(catalog,scope)
  if(!entry)return {...base,reason:'CREDIT_ADAPTER_UNAVAILABLE'}
  // No quote until the actual registered renderer/runtime has independently
  // verified that this exact account, release and run can be delivered.
  const admission=await entry.readAdmission(config,actor,state,{templates})
  if(admission?.available!==true||!scopeMatches(admission,actor,state))return {...base,reason:'RUNTIME_NOT_ADMITTED'}
  if(admission.authorizationId){
   return admitted(admission,actor,state)?{...base,status:'authorized',authorizationId:admission.authorizationId,launchHref:admission.launchHref}:{...base,reason:'COURSE_AUTHORIZATION_UNAVAILABLE'}
  }
  const wallet=await entry.readWallet(config,actor)
  if(wallet?.enabled!==true||wallet.currency!=='CAD'||!Number.isSafeInteger(wallet.balanceMinor)||wallet.balanceMinor<0)return {...base,reason:'WALLET_UNAVAILABLE'}
  const balance=wallet.balanceMinor,required=entry.amountMinor
  if(balance<required){
   const quote={id:uuid(),currency:'CAD',requiredMinor:required,balanceMinor:balance,topupMinor:Math.max(100,required-balance),providers:Array.isArray(wallet.providers)?wallet.providers.filter(p=>['paypal_personal','square_api'].includes(p)):[]}
   if(!validPaidWalletQuote(quote))return {...base,reason:'WALLET_PURCHASE_UNAVAILABLE'}
   return {...base,status:'insufficient',purchaseAvailable:true,quoteId:quote.id,requiredCredits:required,balanceCredits:balance,walletQuote:quote}
  }
  // The actual registered authorizer must recheck the published template,
  // accepted tariff/terms, current verified wallet, reversals and exact
  // run/checkpoint atomically; replay of attemptId must never debit twice.
  const receipt=await entry.authorize(config,actor,state,{templates,amountMinor:required,currency:'CAD'})
  if(!admitted(receipt,actor,state))return {...base,reason:'COURSE_AUTHORIZATION_UNAVAILABLE'}
  return {...base,status:'authorized',authorizationId:receipt.authorizationId,launchHref:receipt.launchHref}
 }
}
// This dispatch stays on the existing sessions page. A URL never supplies
// authorization: the registered renderer must authenticate the current
// account and read the exact paid run + protocol/entitlement again. Empty
// registry => null/notFound, not a public brochure or legacy fallback.
export async function renderPaidCoachRun(catalog,locale,query){
 const scope=paidCourseRuntimeSelection(locale,query)
 if(!scope)return null
 const entry=registered(catalog,scope)
 return entry?entry.renderRun(scope):null
}
