// In-memory explicit text action only. Account, coach, locale and route
// binding are navigation protection, not provider consent.
export function writtenChatSendScope({owner,coachId,locale,draftId=null}){
 return owner&&coachId&&locale?[owner,coachId,locale,draftId]:null
}
function sameScope(a,b){return Boolean(a&&b&&a.length===b.length&&a.every((part,i)=>part===b[i]))}
export function writtenChatSendIntent(scope,raw){
 const message=typeof raw==='string'?raw.trim():''
 return scope&&message&&message.length<=1200?{scope,message,connectionShown:false}:null
}
export function writtenChatSendDecision(pending,{scope,draft,blocked,ready}){
 if(!pending||!sameScope(pending.scope,scope)||pending.message!==draft.trim())return 'drop'
 if(blocked)return 'wait'
 return ready?'send':'consent'
}
