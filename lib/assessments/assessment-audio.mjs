// Presentation only. Never pass responses, results, account IDs or free text.
export const VOICE_MODES=['text','audio']
export const VOICE_SPEEDS=[0.75,1,1.25,1.5]
export function speechLocale(locale) {
  return ['en','ru','es'].includes(locale)?locale:null
}
export function localVoice(voices,locale) {
  const lang=speechLocale(locale)
  return lang?(Array.isArray(voices)?voices:[]).find(v=>v.localService===true&&String(v.lang).toLowerCase().split(/[-_]/)[0]===lang)||null:null
}
export function validAudioItem(item) {
  return Boolean(item&&typeof item.id==='string'&&item.id.length>0&&item.id.length<=220&&speechLocale(item.locale)&&typeof item.text==='string'&&item.text.trim()&&item.text.length<=2500)
}
export async function audioTextHash(text,subtle=globalThis.crypto?.subtle) {
  if(!subtle)return null
  const bytes=await subtle.digest('SHA-256',new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function recordingFor(manifest,item,hash=audioTextHash) {
  if(!validAudioItem(item)||!Array.isArray(manifest))return null
  const matches=manifest.filter(a=>a.id===item.id&&a.locale===item.locale&&a.reviewed===true&&/^[a-f0-9]{64}$/.test(a.textHash||'')&&/^[a-f0-9]{64}$/.test(a.fileHash||'')&&a.src==='/assessment-audio/'+a.fileHash+'.mp3')
  if(matches.length!==1)return null
  return matches[0].textHash===await hash(item.text)?matches[0]:null
}
export function assessmentAudioItem(def,question) {
  if(!def||!question||!def.questions?.some(q=>q.id===question.id&&q.text===question.text))return null
  const item={id:def.id+':'+question.id,locale:def.instrumentLocale,text:question.text}
  return validAudioItem(item)?item:null
}
