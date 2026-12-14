// Test-only module hook. Never imported by app or release code. Production evidence remains unchanged.
import {registerHooks} from 'node:module'
registerHooks({load(url,context,nextLoad){
 const loaded=nextLoad(url,context)
 if(url.endsWith('/lib/coaching/carmen-release-evidence.mjs')){
  let source=String(loaded.source)
  for(const field of ['publicPersonaAdmission','fullSpeedVisualAndDeviceAcceptance','acousticVoiceAndNativeDictionReviewed']){
   if(!source.includes(field+':false'))throw Error('Carmen test fixture expects held release evidence')
   source=source.replace(field+':false',field+':true')
  }
  return {...loaded,source}
 }
 if(url.endsWith('/lib/coaching/carmen-media-staged.mjs'))return {...loaded,source:'export const CARMEN_MEDIA_STAGED=true'}
 return loaded
}})
