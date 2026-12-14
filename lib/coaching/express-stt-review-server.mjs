// Optional owner-only neutral Express speech-review lane. Never authorizes
// private coaching, clinical use, arbitrary public uploads or Gemini Free audio.
// The free-account and ZDR attestations are operator evidence, not a billing API.
import {EXPRESS_RELAX_LIVE_TIMING} from './express-dialogue-timing.mjs'
import {createHmac,timingSafeEqual,randomUUID} from 'node:crypto'
import {isBoundedCoachReviewWav} from './coach-speech-review-wav.mjs'
import {coachWhisperReviewQuality} from './coach-stt-model.mjs'
const COACHES=new Set(['mira','harry','sofia','alex','merlin','genie','max'])
const MODEL='whisper-large-v3'
const MAX_AGE=86400000
const flags=['HH_EXPRESS_STT_REVIEW_ENABLED','HH_EXPRESS_STT_GROQ_FREE_CONFIRMED','HH_EXPRESS_STT_GROQ_ZDR_CONFIRMED','HH_EXPRESS_STT_NONCLINICAL_APPROVED']
export function expressReviewConfig(env=process.env,now=Date.now()){
 if(!Number.isSafeInteger(now)||!flags.every(k=>env[k]==='true'))return null
 const key=env.HH_EXPRESS_STT_GROQ_API_KEY,secret=env.HH_EXPRESS_STT_TICKET_SECRET
 const verified=Date.parse(env.HH_EXPRESS_STT_GROQ_VERIFIED_AT||'')
 if(typeof key!=='string'||!/^gsk_[A-Za-z0-9_-]{20,200}$/u.test(key)||typeof secret!=='string'||!/^[A-Za-z0-9_-]{43,128}$/u.test(secret)||!Number.isFinite(verified)||verified>now||now-verified>=MAX_AGE)return null
 return {key,secret,verifiedUntil:verified+MAX_AGE}
}
export function expressReviewEligible({program,courseSessionId,personaId,locale,country}={}){
 return program==='anti-stress'&&courseSessionId==='anti_stress_mini'&&COACHES.has(personaId)&&['ru','en'].includes(locale)&&['CA','US'].includes(country)
}
const sign=(encoded,secret)=>createHmac('sha256',secret).update('hh-express-stt-v1.'+encoded).digest('base64url')
export function issueExpressReviewGrant({owner,program,selection,country,expiresAtMs,env=process.env,now=Date.now()}={}){
 const config=expressReviewConfig(env,now)
 if(!config||!expressReviewEligible({...selection,program,country})||typeof owner!=='string'||!owner||owner.length>128||!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=now||expiresAtMs>now+EXPRESS_RELAX_LIVE_TIMING.durationSeconds*1000)return null
 const exp=Math.min(expiresAtMs,config.verifiedUntil)
 const claims={v:1,owner,program,courseSessionId:selection.courseSessionId,personaId:selection.personaId,locale:selection.locale,country,iat:now,exp,jti:randomUUID()}
 const encoded=Buffer.from(JSON.stringify(claims)).toString('base64url')
 return {model:MODEL,ticket:encoded+'.'+sign(encoded,config.secret),expiresAtMs:exp}
}
// The Live reservation includes a connection/recovery reserve beyond the
// five-minute dialogue. Keep the original review grant duration and policy:
// it may end earlier than the dialogue, but never outlive the Live token.
export function nativeExpressReviewDeadline(token,now=Date.now()){
 const seconds=EXPRESS_RELAX_LIVE_TIMING.durationSeconds
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(token?.expiresAtMs)||
    token.sessionSeconds!==seconds||token.expiresAtMs<=now)return null
 return Math.min(token.expiresAtMs,now+seconds*1000)
}
export function issueExpressReviewGrantForNativeToken({token,now=Date.now(),...scope}={}){
 const expiresAtMs=nativeExpressReviewDeadline(token,now)
 if(expiresAtMs===null)return null
 return issueExpressReviewGrant({...scope,now,expiresAtMs})
}
export function verifyExpressReviewGrant(ticket,{owner,country,env=process.env,now=Date.now()}={}){
 const config=expressReviewConfig(env,now)
 if(!config||typeof ticket!=='string'||ticket.length>1400||!owner||!country)return null
 try{
  const parts=ticket.split('.');if(parts.length!==2||!parts.every(s=>/^[A-Za-z0-9_-]+$/u.test(s)))return null
  const [encoded,signature]=parts,expected=Buffer.from(sign(encoded,config.secret))
  const actual=Buffer.from(signature)
  if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return null
  const c=JSON.parse(Buffer.from(encoded,'base64url').toString('utf8'))
  if(c?.v!==1||c.owner!==owner||c.country!==country||!expressReviewEligible(c)||!Number.isSafeInteger(c.iat)||!Number.isSafeInteger(c.exp)||c.iat>now||c.exp<=now||c.exp-c.iat>EXPRESS_RELAX_LIVE_TIMING.durationSeconds*1000||c.exp>config.verifiedUntil||!(/^[a-f0-9-]{36}$/u.test(c.jti)))return null
  return {key:config.key,claims:c}
 }catch{return null}
}
export function expressWhisperText(body,locale){
 if(!['ru','en'].includes(locale)||typeof body?.text!=='string'||body.text.length>1200||!Array.isArray(body.segments)||body.segments.length>100||!coachWhisperReviewQuality(body))return ''
 const text=body.text.trim(),lang=String(body.language||'').toLowerCase()
 if(lang&&!({ru:['ru','russian'],en:['en','english']}[locale]).includes(lang))return ''
 if(/\p{L}/u.test(text)&&[...text].some(ch=>/\p{L}/u.test(ch)&&!(locale==='ru'?/\p{Script=Cyrillic}/u:/\p{Script=Latin}/u).test(ch)))return ''
 return text
}
export async function transcribeExpressWhisper(wav,grant,{fetcher=globalThis.fetch,signal}={}){
 if(!grant?.key||!expressReviewEligible(grant.claims)||!isBoundedCoachReviewWav(wav)||signal?.aborted)throw Error('EXPRESS_STT_INVALID')
 const form=new FormData()
 form.set('file',new Blob([wav],{type:'audio/wav'}),'coach-review.wav')
 form.set('model',MODEL);form.set('language',grant.claims.locale);form.set('temperature','0');form.set('response_format','verbose_json')
 // Only the short audio and language cross the provider boundary. No profile,
 // course/coach metadata, ticket, history, personalized vocabulary or ratings.
 const response=await fetcher('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',cache:'no-store',redirect:'error',signal,headers:{Authorization:'Bearer '+grant.key},body:form})
 if(response.status===429)throw Error('EXPRESS_STT_QUOTA')
 if(!response.ok)throw Error('EXPRESS_STT_UNAVAILABLE')
 const text=expressWhisperText(await response.json(),grant.claims.locale)
 if(!text)throw Error('EXPRESS_STT_UNCERTAIN')
 return {model:MODEL,text}
}
