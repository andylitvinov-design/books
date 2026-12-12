// Stable navigation identifier, never an authorization credential.
import {isCoachFormatJournalSource,readCoachFormatJournalView} from '../coaching/coach-format-journal-contract.mjs'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const LANGS=new Set(['en','ru','es'])
export const PROTOCOL_PAGE_ORIGIN='https://holistichouse.vercel.app'
export function protocolPageId(value){return typeof value==='string'&&UUID.test(value)?value.toLowerCase():null}
export function protocolPageHref(locale,id){const key=protocolPageId(id);return LANGS.has(locale)&&key?'/'+locale+'/app/protocols/'+key:null}
export function protocolPageAuthPath(value,locale){
 if(typeof value!=='string')return false
 const match=value.match(/^\/(en|ru|es)\/app\/protocols\/([0-9a-f-]{36})$/)
 return Boolean(match&&match[1]===locale&&protocolPageHref(locale,match[2])===value)
}
export function protocolPageSelection(value,id,readNative=null){
 const key=protocolPageId(id)
 if(!key||!value||!['saved','draft','journal'].includes(value.kind))return null
 if(value.kind==='journal'){
  if(protocolPageId(value.entry?.id)!==key)return null
  if(isCoachFormatJournalSource(value.entry))return readCoachFormatJournalView(value.entry)?value:null
  return typeof readNative==='function'&&readNative(value.entry)?value:null
 }
 const record=value.kind==='saved'?value.protocol:value.draft?.protocol
 if(protocolPageId(record?.id)!==key||!LANGS.has(record.locale))return null
 if(value.kind==='saved'){
  if(record.provenance!=='client_reviewed_dialogue'||typeof record.savedAt!=='string'||!Number.isFinite(Date.parse(record.savedAt)))return null
  if(value.sourceDraft!==undefined){
   const source=value.sourceDraft,original=source?.protocol
   if(!protocolPageSelection({kind:'draft',draft:source},id)||original.personaId!==record.personaId||
    !Array.isArray(original.turns)||!Array.isArray(record.turns)||original.turns.length>record.turns.length||
    original.turns.some((turn,i)=>!turn||typeof turn.content!=='string'||turn.role!==record.turns[i]?.role||turn.content!==record.turns[i].content))return null
  }
 }else if(protocolPageId(value.draft?.id)!==key||record.provenance!=='client_autosaved_unreviewed_draft'||!Number.isSafeInteger(value.draft.revision)||value.draft.revision<1)return null
 return value
}
export function sameProtocolPageRevision(previous,next,id,readNative=null){
 const a=protocolPageSelection(previous,id,readNative),b=protocolPageSelection(next,id,readNative)
 if(!a||!b||a.kind!==b.kind)return false
 if(a.kind==='journal')return a.entry.revision===b.entry.revision&&a.entry.locale===b.entry.locale&&a.entry.text===b.entry.text&&JSON.stringify(a.entry.tags)===JSON.stringify(b.entry.tags)
 return a.kind==='saved'?a.protocol.savedAt===b.protocol.savedAt&&a.protocol.locale===b.protocol.locale&&a.sourceDraft?.revision===b.sourceDraft?.revision:a.draft.revision===b.draft.revision&&a.draft.protocol.locale===b.draft.protocol.locale
}
// Only call from an owner-scoped, consented delivery service. No transcript, token or personal data.
export function protocolPageNotice(locale,id){
 const path=protocolPageHref(locale,id)
 if(!path)return null
 const copy={en:{text:'Your session protocol is available. Open it to review your results.',button:'Open protocol'},ru:{text:'Ваш протокол сессии доступен. Откройте его, чтобы проверить результаты.',button:'Открыть протокол'},es:{text:'Tu protocolo de sesión está disponible. Ábrelo para revisar los resultados.',button:'Abrir protocolo'}}[locale]
 return {...copy,url:PROTOCOL_PAGE_ORIGIN+path,disablePreview:true}
}
