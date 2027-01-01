import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
// Signed, non-authorizing locator, NEVER an account login or sharing token.
import {createHmac,timingSafeEqual} from 'node:crypto'
const locales=['ru','en','es'],coaches=PUBLIC_COACH_PERSONA_IDS
const ORIGIN='https://holistichouse.vercel.app'
const PREFIX='eap1_',TTL=86400
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
// Preserve the seven original eap1_ byte slots. Bind new slots to their
// public ID so a later roster change cannot redirect a signed locator.
const legacySlots=['mira','max','sofia','alex','merlin','harry','genie']
const slots=[...legacySlots,...coaches.filter(id=>!legacySlots.includes(id))]
function mac(raw,key){
 const h=createHmac('sha256',key).update('hh-express-analysis-protocol-link-v1:').update(raw)
 if(raw[17]>=legacySlots.length)h.update(':'+slots[raw[17]])
 return h.digest().subarray(0,12)
}
export function analysisProtocolPath({attemptId,personaId,locale}){
 if(!uuid.test(attemptId||'')||!coaches.includes(personaId)||!locales.includes(locale))throw Error('ANALYSIS_PROTOCOL_LINK_INVALID')
 return '/'+locale+'/coaching/intake?express=1&coach='+personaId+'&attempt='+attemptId.toLowerCase()
}
export function analysisProtocolUrl(scope){return ORIGIN+analysisProtocolPath(scope)}
export function createAnalysisProtocolToken(scope,key,now=Date.now()){
 analysisProtocolPath(scope)
 const seconds=Math.floor(now/1000),revision=scope.revision
 if(!Number.isSafeInteger(seconds)||seconds<1||seconds+TTL>0xffffffff||!Number.isSafeInteger(revision)||revision<1||revision>0xffffffff)throw Error('ANALYSIS_PROTOCOL_LINK_INVALID')
 const raw=Buffer.alloc(26)
 Buffer.from(scope.attemptId.replaceAll('-',''),'hex').copy(raw)
 raw[16]=locales.indexOf(scope.locale);raw[17]=slots.indexOf(scope.personaId)
 if(slots[raw[17]]!==scope.personaId)throw Error('ANALYSIS_PROTOCOL_LINK_INVALID')
 raw.writeUInt32BE(revision,18);raw.writeUInt32BE(seconds,22)
 return PREFIX+Buffer.concat([raw,mac(raw,key)]).toString('base64url')
}
export function readAnalysisProtocolToken(token,key,now=Date.now()){
 try{
  if(typeof token!=='string'||!/^eap1_[A-Za-z0-9_-]{51}$/.test(token))return null
  const bytes=Buffer.from(token.slice(PREFIX.length),'base64url')
  if(bytes.length!==38||PREFIX+bytes.toString('base64url')!==token)return null
  const raw=bytes.subarray(0,26)
  if(!timingSafeEqual(bytes.subarray(26),mac(raw,key)))return null
  const issued=raw.readUInt32BE(22),seconds=Math.floor(now/1000),revision=raw.readUInt32BE(18)
  if(!Number.isSafeInteger(seconds)||!issued||issued>seconds+60||seconds-issued>TTL||!revision)return null
  const hex=raw.subarray(0,16).toString('hex')
  const scope={attemptId:[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-'),
   locale:locales[raw[16]],personaId:slots[raw[17]],revision}
  analysisProtocolPath(scope)
  return scope
 }catch{return null}
}
// Reserved prefix is always handled by this flow, including expired links.
// Private direct sender, no forwarded command or callback can request a reply.
export function analysisProtocolTelegramRequest(update,now=Date.now()){
 const m=update?.message,text=typeof m?.text==='string'?m.text.trim():''
 if(!/^\/start(?:@holistichouse_bot)?\s+eap1_/i.test(text))return null
 const match=/^\/start(?:@holistichouse_bot)? (eap1_[A-Za-z0-9_-]{51})$/i.exec(text)
 if(!match||m.chat?.type!=='private'||m.from?.is_bot!==false||
    String(m.chat.id)!==String(m.from.id)||!/^[1-9][0-9]{0,24}$/.test(String(m.from.id))||
    m.forward_origin||m.is_automatic_forward||!Number.isSafeInteger(update.update_id)||update.update_id<0||
    !Number.isSafeInteger(m.message_id)||m.message_id<1||!Number.isSafeInteger(m.date)||m.date<1||now-m.date*1000>600000||m.date*1000-now>60000)return {handled:true}
 return {handled:true,token:match[1],chatId:String(m.from.id),updateId:update.update_id}
}
export function analysisProtocolTelegramReply(scope){
 const intro={ru:'Ваш протокол сессии. Откройте ссылку и войдите в тот же аккаунт Holistic House, в котором проходили сессию.',
 en:'Your session protocol. Open the link and sign in to the same Holistic House account you used for the session.',
 es:'Tu protocolo de sesión. Abre el enlace e inicia sesión con la misma cuenta de Holistic House.'}[scope.locale]
 return intro+'\n'+analysisProtocolUrl(scope)
}
