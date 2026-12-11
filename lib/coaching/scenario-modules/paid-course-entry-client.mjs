const stages=new Set(['presentation','history-choice','blocked','declined'])
export function readPaidCourseEntryView(value,accountId){
 if(!value||value.accountId!==accountId||typeof value.attemptId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value.attemptId)||
  !stages.has(value.stage)||!['new','active','previous','completed','unavailable'].includes(value.history))throw Error('PAID_COURSE_ENTRY_UNAVAILABLE')
 const needsProof=['presentation','history-choice'].includes(value.stage)
 if(needsProof?(typeof value.proof!=='string'||!value.proof.length||value.proof.length>8000):value.proof!==null)throw Error('PAID_COURSE_ENTRY_UNAVAILABLE')
 return {stage:value.stage,history:value.history,attemptId:value.attemptId,proof:value.proof,reason:typeof value.reason==='string'?value.reason:null}
}
