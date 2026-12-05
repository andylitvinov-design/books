// A short opaque Telegram /start reference, never a credential for the report.
import {createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto'
const START='bc8_',VIEW='br8_',LANGS=['en','ru','es']
const TTL={start:15*60,view:7*24*60*60}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const codePattern=/^[A-Za-z0-9_-]{60}$/
function key(config,kind){
 if(!Buffer.isBuffer(config?.encryptionKey)||config.encryptionKey.length!==32||!Object.hasOwn(TTL,kind))throw Error('REPORT_LINK_UNAVAILABLE')
 return createHmac('sha256',config.encryptionKey).update('hh:basic-goal-report:'+kind+':v1').digest()
}
const prefix=kind=>kind==='start'?START:VIEW
const aad=kind=>Buffer.from('hh:basic-goal-report:'+kind+':v1')
export function issueBasicGoalReportCode({id,locale},config,kind='start',now=Date.now()){
 if(!UUID.test(id||'')||!LANGS.includes(locale)||!Number.isFinite(now))throw Error('INVALID_REPORT_REFERENCE')
 const expires=Math.floor(now/1000)+TTL[kind]
 if(!Number.isSafeInteger(expires)||expires<1||expires>0xffffffff)throw Error('INVALID_REPORT_REFERENCE')
 const payload=Buffer.alloc(21)
 Buffer.from(id.replace(/-/g,''),'hex').copy(payload,0)
 payload.writeUInt32BE(expires,16);payload[20]=LANGS.indexOf(locale)
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',key(config,kind),iv,{authTagLength:12})
 cipher.setAAD(aad(kind))
 const data=Buffer.concat([cipher.update(payload),cipher.final()])
 return prefix(kind)+Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url')
}
export function readBasicGoalReportCode(raw,config,kind='start',now=Date.now()){
 try{
  if(!Object.hasOwn(TTL,kind)||typeof raw!=='string'||!raw.startsWith(prefix(kind))||!codePattern.test(raw.slice(4)))return null
  const bytes=Buffer.from(raw.slice(4),'base64url')
  if(bytes.length!==45||bytes.toString('base64url')!==raw.slice(4))return null
  const decipher=createDecipheriv('aes-256-gcm',key(config,kind),bytes.subarray(0,12),{authTagLength:12})
  decipher.setAAD(aad(kind));decipher.setAuthTag(bytes.subarray(12,24))
  const data=Buffer.concat([decipher.update(bytes.subarray(24)),decipher.final()])
  const expires=data.readUInt32BE(16),seconds=Math.floor(now/1000)
  if(!Number.isFinite(seconds)||expires<=seconds||expires>seconds+TTL[kind]||!LANGS[data[20]])return null
  const h=data.subarray(0,16).toString('hex'),id=[h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-')
  return UUID.test(id)?{id,locale:LANGS[data[20]]}:null
 }catch{return null}
}
export function isBasicGoalTelegramCommand(update){
 return typeof update?.message?.text==='string'&&/^\/start(?:@[A-Za-z0-9_]{5,32})?\s+bc8_/u.test(update.message.text.trim())
}
export function parseBasicGoalTelegramRequest(update,now=Date.now()){
 const m=update?.message
 if(!isBasicGoalTelegramCommand(update)||!Number.isSafeInteger(update.update_id)||m.chat?.type!=='private'||m.from?.is_bot!==false||
  !Number.isSafeInteger(m.chat.id)||m.chat.id<=0||m.from?.id!==m.chat.id||!Number.isSafeInteger(m.date)||
  now-m.date*1000>10*60*1000||m.date*1000-now>2*60*1000)return null
 const code=m.text.trim().match(/^\/start(?:@[A-Za-z0-9_]{5,32})?\s+(bc8_[A-Za-z0-9_-]{60})$/u)?.[1]
 return code?{code,chatId:String(m.chat.id),updateId:update.update_id}:null
}
export function basicGoalTelegramStartUrl(username,code){
 if(typeof username!=='string'||!/^[A-Za-z][A-Za-z0-9_]{1,28}bot$/i.test(username)||!/^bc8_[A-Za-z0-9_-]{60}$/.test(code||''))return null
 return 'https://t.me/'+username+'?start='+code
}
export function basicGoalReportNotice(locale,code){
 if(!LANGS.includes(locale)||!/^br8_[A-Za-z0-9_-]{60}$/.test(code||''))return null
 const copy={
  ru:['Holistic House: протокол-отчёт по вашей сессии готов. Откройте его в личном кабинете под своим аккаунтом. Ссылка действует 7 дней.','Открыть протокол'],
  en:['Holistic House: your session report is ready. Open it in your private account. The link is valid for 7 days.','Open report'],
  es:['Holistic House: tu informe de sesión está listo. Ábrelo en tu cuenta privada. El enlace es válido durante 7 días.','Abrir informe']
 }[locale]
 return {text:copy[0],button:copy[1],url:'https://holistichouse.vercel.app/'+locale+'/app/my-coach-report/'+code}
}
