import {REACTION_V4_BLOCKS,REACTION_V4_ROOT,reactionV4File} from './coach-reaction-v4-registry.mjs'

const PILOT_IDS=Object.freeze(['MIR-01','SAM-01'])
export const COACH_VIDEO_STARTUP_MS=4000
export const COACH_VIDEO_CACHE_CONTROL='public, max-age=31536000, immutable'

export function coachVideoPilotAssets(){
  return PILOT_IDS.map(id=>{
    const {sha256,size}=REACTION_V4_BLOCKS[id],file=reactionV4File(id)
    return {id,sha256,size,src:REACTION_V4_ROOT+file,key:'my-coach/reaction-v4/'+sha256+'/'+file}
  })
}
const assets=new Map(coachVideoPilotAssets().map(asset=>[asset.id,asset]))

// Deployment-owned dedicated public host only; never infer it from the request
// or put a signed URL, bucket API endpoint, or credentials in public config.
export function coachVideoR2Origin(value){
  if(typeof value!=='string'||!/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}\/?$/.test(value))return ''
  try{
    const {hostname,origin}=new URL(value)
    if(/(?:^|\.)(r2\.dev|cloudflarestorage\.com|vercel\.app|localhost|local|internal|test|invalid)$/.test(hostname))return ''
    return origin
  }catch{return ''}
}
export function coachVideoPilotPath(pathname){
  return /^\/(en|ru|es)\/(?:my-coach(?:\/programs\/[a-z0-9-]+)?|coaching\/sessions)\/?$/.test(pathname)
}
export function configuredCoachVideoOrigin(enabled=process.env.NEXT_PUBLIC_HH_COACH_VIDEO_R2_ENABLED,origin=process.env.NEXT_PUBLIC_HH_COACH_VIDEO_R2_ORIGIN){
  return enabled==='true'?coachVideoR2Origin(origin):''
}
// A client navigation does not replace the original document's CSP. Avoid
// a guaranteed CSP error (and a wasted attempt) on unrelated entry documents.
export function coachVideoDocumentOrigin(browser){
  if(!browser||!coachVideoPilotPath(browser.location.pathname))return ''
  const navigation=browser.performance?.getEntriesByType?.('navigation')?.[0]?.name
  if(navigation){
    try{if(!coachVideoPilotPath(new URL(navigation).pathname))return ''}
    catch{return ''}
  }
  return configuredCoachVideoOrigin()
}
export function coachVideoSources(clip,origin=''){
  const id=clip?.sourceId&&clip.id===clip.sourceId+'-return'?clip.sourceId:clip?.id
  const asset=assets.get(id)
  const pilot=Boolean(asset&&clip.src===asset.src&&clip.sha256===asset.sha256)
  const cdn=pilot?coachVideoR2Origin(origin):''
  return {pilot,local:clip?.src||null,remote:cdn?cdn+'/'+asset.key:null}
}
export function coachVideoSourceMatches(video,expected){
  if(!expected||!video.currentSrc||video.getAttribute('src')!==expected)return false
  const base=video.ownerDocument?.baseURI||'https://reaction.invalid/'
  try{return new URL(video.currentSrc,base).href===new URL(expected,base).href}
  catch{return false}
}
