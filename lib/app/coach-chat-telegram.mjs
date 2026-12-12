import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {coachChannelHref} from '../coaching/goal-entry-link.mjs'
import {protocolPageId,protocolPageNotice,PROTOCOL_PAGE_ORIGIN} from './my-coach-protocol-page.mjs'

// The only transferable data are fixed copy and an allowlisted navigation
// target. A protocol link is restricted to the account's verified bot chat.
const COPY={
 ru:['Вернуться к переписке в My Coach','Открыть чат','Мои чаты в My Coach','Открыть чаты'],
 en:['Continue your conversation in My Coach','Open chat','Your conversations in My Coach','Open chats'],
 es:['Continúa la conversación en My Coach','Abrir chat','Tus conversaciones en My Coach','Abrir chats']
}
export function coachTelegramNotice({locale,coachId=null,protocolId=null}={}){
 if(typeof locale!=='string'||!Object.hasOwn(COPY,locale))return null
 if(protocolId!==null)return coachId===null&&protocolPageId(protocolId)===protocolId?protocolPageNotice(locale,protocolId):null
 if(coachId!==null&&!PUBLIC_COACH_PERSONA_IDS.includes(coachId))return null
 const path=coachId?coachChannelHref('/'+locale+'/coaching/sessions?coach='+encodeURIComponent(coachId)):
  '/'+locale+'/app/messages?section=chats'
 const [chat,open,inbox,all]=COPY[locale]
 return path?{text:coachId?chat:inbox,button:coachId?open:all,url:PROTOCOL_PAGE_ORIGIN+path,disablePreview:true}:null
}
export function coachTelegramShare(locale,coachId=null){
 const notice=coachTelegramNotice({locale,coachId})
 return notice?'https://t.me/share/url?'+new URLSearchParams({url:notice.url,text:notice.text}):null
}
export function validCoachTelegramRequest(value){
 return Boolean(value&&Object.keys(value).sort().join(',')==='coachId,consent,locale,protocolId,verifiedAt'&&
  value.consent===true&&typeof value.verifiedAt==='string'&&Number.isFinite(Date.parse(value.verifiedAt))&&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(value.verifiedAt)&&coachTelegramNotice(value))
}
export function coachTelegramState(view,protocol=false){
 const channel=view?.channels?.telegram
 if(!channel||typeof view.verificationAvailable!=='boolean'||typeof view.sendingEnabled!=='boolean')return 'error'
 if(!view.verificationAvailable)return 'unavailable'
 if(channel.status==='pending'||channel.reconnectPending)return 'pending'
 if(channel.status!=='connected')return 'disconnected'
 if(!view.sendingEnabled)return 'paused'
 if(channel.topics?.[protocol?'reports':'messages']!==true)return protocol?'reportsOff':'messagesOff'
 return typeof channel.verifiedAt==='string'&&Number.isFinite(Date.parse(channel.verifiedAt))?'ready':'error'
}
