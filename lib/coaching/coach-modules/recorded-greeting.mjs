// New modules may only replay or record their own fixed, version-pinned greeting.
// These helpers never authorize provider use, a live session, or new client text.
import {getCoachModulePackage} from './public-index.mjs'
export const isModuleGreetingVersion=version=>typeof version==='string'&&/^v(?:1[5-9]|[2-9][0-9]|[1-9][0-9]{2,3})$/.test(version)
export function coachModuleGreetingIdentity(id,locale,version){
 const p=getCoachModulePackage(id)
 if(p?.kind!=='new'||!['ru','en','es'].includes(locale)||version!==p.admission.presentationVersion||!p.admission.voices[locale])return null
 return Object.freeze({personaId:id,locale,version,voiceName:p.admission.voices[locale]})
}
export function isCoachModuleEditorialGreeting(input){
 const p=getCoachModulePackage(input?.personaId)
 const identity=p?.kind==='new'?coachModuleGreetingIdentity(p.id,input.locale,p.admission.presentationVersion):null
 return Boolean(identity&&input.provider==='gemini_tts_free'&&input.preview!==true&&input.voiceName===identity.voiceName&&input.text===p.presentation(identity.locale)?.text)
}
export function moduleIntroPath(id,locale){
 const p=getCoachModulePackage(id)
 const identity=p?.kind==='new'?coachModuleGreetingIdentity(id,locale,p.admission.presentationVersion):null
 return identity?'/api/coaching/intro/'+locale+'/'+id+'?v='+identity.version.slice(1):null
}
export function isModuleIntroPath(path){
 if(typeof path!=='string')return false
 const m=/^\/api\/coaching\/intro\/(ru|en|es)\/([a-z][a-z0-9-]{1,63})\?v=([1-9][0-9]{0,3})$/.exec(path)
 return Boolean(m&&coachModuleGreetingIdentity(m[2],m[1],'v'+m[3]))
}
export function moduleArchivePath(id,locale){
 const p=getCoachModulePackage(id)
 const identity=p?.kind==='new'?coachModuleGreetingIdentity(id,locale,p.admission.presentationVersion):null
 return identity?'/api/coaching/intro/'+locale+'/'+id+'-'+identity.version:null
}
export function parseModuleArchivePath(pathname){
 if(typeof pathname!=='string')return null
 const m=/^\/api\/coaching\/intro\/(ru|en|es)\/([a-z][a-z0-9-]{1,63})-(v[1-9][0-9]{0,3})\/?$/.exec(pathname)
 const identity=m?coachModuleGreetingIdentity(m[2],m[1],m[3]):null
 return identity?{locale:identity.locale,personaId:identity.personaId,version:identity.version}:null
}
