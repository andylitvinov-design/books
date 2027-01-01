// Presentation-only review of a canonical, free Smart Start option.
// This module has no provider, microphone, timeout or navigation side effect.
const active=new Set(['listening','speaking','thinking'])
export function resolveSmartStartReview(options,choice){
 if(!Array.isArray(options)||!choice||typeof choice.id!=='string'||typeof choice.href!=='string')return null
 const matches=options.filter(row=>row.id===choice.id&&(row.sessionId??null)===(choice.sessionId??null)&&row.href===choice.href&&row.credits===0)
 return matches.length===1?matches[0]:null
}
export function makeSmartStartReview(options,choice,{trusted,phase,deadlineAt,revision,scope,now,blocked=false}={}){
 if(trusted!==true||blocked||!active.has(phase)||!Number.isFinite(deadlineAt)||!Number.isFinite(now)||deadlineAt<=now||!Number.isSafeInteger(revision)||typeof scope!=="string"||!scope)return null
 const row=resolveSmartStartReview(options,choice)
 return row?{id:row.id,sessionId:row.sessionId??null,href:row.href,deadlineAt,revision,scope}:null
}
export function confirmSmartStartReview(options,snapshot,current,{trusted,phase,deadlineAt,revision,scope,now,blocked=false}={}){
 if(!snapshot||current!==snapshot||snapshot.deadlineAt!==deadlineAt||snapshot.revision!==revision||snapshot.scope!==scope)return null
 return makeSmartStartReview(options,snapshot,{trusted,phase,deadlineAt,revision,scope,now,blocked})?resolveSmartStartReview(options,snapshot):null
}
