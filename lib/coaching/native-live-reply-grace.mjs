// A slow reply is not proof of a broken connection. Wait once, briefly,
// only for ordinary conversation with a completed microphone caption.
export const NATIVE_LIVE_REPLY_GRACE_MS=3000
export function nativeLiveReplyGrace(current,context){
 const {now,reason,socketOpen,ordinary,finalCaption,settledInput,turnActive,audioProgress}=context
 if(reason!=='recover'||!socketOpen||!ordinary||!turnActive||(settledInput!==true&&(typeof finalCaption!=='string'||!finalCaption.trim()))||!Number.isFinite(now))
   return {hold:false,since:null}
 const since=Number.isFinite(current)?current:now
 // Advancing an actual audible reply ends the grace for this stall.
 if(audioProgress===true)return {hold:false,since:null}
 return {hold:now-since<NATIVE_LIVE_REPLY_GRACE_MS,since}
}
