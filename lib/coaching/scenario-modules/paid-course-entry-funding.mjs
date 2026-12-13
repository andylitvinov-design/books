import {COACH_CREDIT_TARIFF} from '../coach-credit-tariff.mjs'
// CAD wallet minor units are not video XP. No implicit FX conversion.
const providers=['paypal_personal','square_api']
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,160}$/u.test(v)
const positive=v=>Number.isSafeInteger(v)&&v>0
// No implicit settlement currency or conversion from old catalogue prices.
export function paidSessionCreditTerms(policy=COACH_CREDIT_TARIFF){
 const p=COACH_CREDIT_TARIFF
 if(!policy||policy.settlementCurrency!=='CAD'||policy.revision!==p.revision||
  policy.creditsPerDollar!==p.creditsPerDollar||policy.paidSessionCredits!==p.paidSessionCredits||
  policy.recommendedMonthlyCredits!==p.recommendedMonthlyCredits||policy.recommendedMonthlyDollars!==p.recommendedMonthlyDollars)return null
 const minorPerCredit=100/p.creditsPerDollar
 if(!Number.isSafeInteger(minorPerCredit)||minorPerCredit<=0)return null
 return {currency:'CAD',tariffRevision:p.revision,minorPerCredit,requiredCredits:p.paidSessionCredits,requiredMinor:p.paidSessionCredits*minorPerCredit,topupCredits:p.recommendedMonthlyCredits,topupMinor:p.recommendedMonthlyCredits*minorPerCredit}
}
export function validPaidWalletQuote(q){
 // Validation of server quote denomination does not activate settlement.
 const p=paidSessionCreditTerms({...COACH_CREDIT_TARIFF,settlementCurrency:'CAD'})
 return Boolean(p&&q&&q.currency===p.currency&&id(q.id)&&q.tariffRevision===p.tariffRevision&&
  q.requiredCredits===p.requiredCredits&&q.requiredMinor===p.requiredMinor&&
  Number.isSafeInteger(q.balanceMinor)&&q.balanceMinor>=0&&q.balanceMinor<q.requiredMinor&&q.balanceCredits===Math.floor(q.balanceMinor/p.minorPerCredit)&&
  q.topupMinor===p.topupMinor&&q.topupCredits===p.topupCredits&&
  Array.isArray(q.providers)&&q.providers.length>0&&new Set(q.providers).size===q.providers.length&&q.providers.every(p=>providers.includes(p)))
}
export function paidCourseWalletQuote(receipt,quote){
 const q=receipt?.walletQuote
 if(!validPaidWalletQuote(q)||!quote||q.id!==quote.id||q.requiredCredits!==quote.requiredCredits||q.balanceCredits!==quote.balanceCredits)return null
 return {id:q.id,currency:q.currency,tariffRevision:q.tariffRevision,requiredCredits:q.requiredCredits,balanceCredits:q.balanceCredits,topupCredits:q.topupCredits,requiredMinor:q.requiredMinor,balanceMinor:q.balanceMinor,topupMinor:q.topupMinor,providers:[...q.providers]}
}
// A reserved, exact paid runtime scope. This is not a public session
// brochure, a course preview, a provider redirect or an admission proof.
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(v)
const runtimeKeys=['paidRun','protocol','paidCourse','variant','release','coach']
export function paidCourseRuntimeSelection(locale,query){
 if(!['ru','en','es'].includes(locale)||!query||typeof query!=='object'||Array.isArray(query)||
  Object.keys(query).length!==runtimeKeys.length||runtimeKeys.some(k=>!Object.hasOwn(query,k)||typeof query[k]!=='string')||
  !uuid(query.paidRun)||!uuid(query.protocol)||!runtimeKeys.slice(2).every(k=>id(query[k])))return null
 return {locale,runId:query.paidRun,protocolId:query.protocol,programId:query.paidCourse,variant:query.variant,releaseId:query.release,coachId:query.coach}
}
export function paidCourseRuntimeHref(value,locale,expected){
 if(typeof value!=='string'||value.length>600||!value.startsWith('/'+locale+'/coaching/sessions?')||/[\\%#]/u.test(value))return false
 try{
  const u=new URL(value,'https://holistichouse.vercel.app')
  if(u.pathname!=='/'+locale+'/coaching/sessions'||u.origin!=='https://holistichouse.vercel.app'||new Set(u.searchParams.keys()).size!==[...u.searchParams.keys()].length)return false
  const s=paidCourseRuntimeSelection(locale,Object.fromEntries(u.searchParams))
  return Boolean(s&&(!expected||Object.keys(expected).every(k=>s[k]===expected[k])))
 }catch{return false}
}
const walletStatuses=['pending','checkout_ready','reported','credited','rejected','reversed']
export function paidWalletOrderView(topup,expected){
 if(!topup||!uuid(topup.id)||topup.currency!=='CAD'||!providers.includes(topup.provider)||
  !Number.isSafeInteger(topup.amountMinor)||topup.amountMinor<100||topup.amountMinor>100000||!walletStatuses.includes(topup.status)||
  !expected||topup.provider!==expected.provider||topup.amountMinor!==expected.amountMinor||(expected.id&&topup.id!==expected.id))return null
 return {id:topup.id,provider:topup.provider,amountMinor:topup.amountMinor,status:topup.status}
}
export const paidWalletOrderTerminal=status=>['credited','rejected','reversed'].includes(status)
export function paidWalletAmount(minor){
 if(!Number.isSafeInteger(minor)||minor<100||minor>100000)throw Error('WALLET_AMOUNT_INVALID')
 return (minor/100).toFixed(2)
}
export function paidWalletPaymentUrl(provider,value,amountMinor){
 if(typeof value!=='string'||value.length>500)return null
 try{
  const u=new URL(value)
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||u.origin+u.pathname!==value)return null
  if(provider==='paypal_personal'&&u.hostname==='paypal.me'&&u.pathname==='/psitrends/'+paidWalletAmount(amountMinor)+'CAD')return value
  if(provider==='square_api'&&((u.hostname==='square.link'&&/^\/u\/[A-Za-z0-9_-]{5,120}$/u.test(u.pathname))||(u.hostname==='checkout.square.site'&&/^\/[A-Za-z0-9_-]{5,120}$/u.test(u.pathname))))return value
 }catch{}
 return null
}
