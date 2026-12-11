import {validPaidWalletQuote,paidCourseRuntimeHref} from './paid-course-entry-funding.mjs'
const stages=new Set(['presentation','history-choice','blocked','payment','ready','declined'])
export function readPaidCourseEntryView(value,accountId,locale){
 if(!value||value.accountId!==accountId||typeof value.attemptId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value.attemptId)||
  !stages.has(value.stage)||!['new','active','previous','completed','unavailable'].includes(value.history))throw Error('PAID_COURSE_ENTRY_UNAVAILABLE')
 const needsProof=['presentation','history-choice','blocked','payment'].includes(value.stage)
 if(needsProof?(typeof value.proof!=='string'||!value.proof.length||value.proof.length>8000):value.proof!==null)throw Error('PAID_COURSE_ENTRY_UNAVAILABLE')
 if(value.stage==='payment'?!validPaidWalletQuote(value.walletQuote):value.walletQuote!==undefined)throw Error('PAID_COURSE_ENTRY_UNAVAILABLE')
 if(value.stage==='ready'?!(locale?paidCourseRuntimeHref(value.launchHref,locale):['ru','en','es'].some(l=>paidCourseRuntimeHref(value.launchHref,l))):value.launchHref!==undefined)throw Error('PAID_COURSE_ENTRY_UNAVAILABLE')
 return {stage:value.stage,history:value.history,attemptId:value.attemptId,proof:value.proof,reason:typeof value.reason==='string'?value.reason:null,...(value.stage==='payment'?{walletQuote:value.walletQuote}:{}),...(value.stage==='ready'?{launchHref:value.launchHref}:{})}
}
