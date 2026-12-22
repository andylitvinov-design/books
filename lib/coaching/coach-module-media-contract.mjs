// Only exact first-party, release-reviewed visual assets. No arbitrary URL fallback.
const own=(o,k)=>Object.hasOwn(o,k)
const mimeByExt=Object.freeze({jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',png:'image/png'})
function validAsset(asset,extensions){
 if(!asset||typeof asset!=='object'||Array.isArray(asset)||typeof asset.path!=='string'||typeof asset.sha256!=='string'||!/^[a-f0-9]{64}$/.test(asset.sha256))return false
 const match=/^\/images\/holistic-house\/my-coach-motion\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.([a-z0-9]+)$/.exec(asset.path)
 return Boolean(match&&extensions.includes(match[1]))
}
export function validCoachModuleMotionManifest(manifest){
 return Boolean(manifest&&typeof manifest==='object'&&!Array.isArray(manifest)&&Object.keys(manifest).length===3&&['poster','opening','listening'].every(k=>own(manifest,k))&&validAsset(manifest.poster,Object.keys(mimeByExt))&&validAsset(manifest.opening,['mp4'])&&validAsset(manifest.listening,['mp4'])&&manifest.opening.path!==manifest.listening.path&&manifest.opening.sha256!==manifest.listening.sha256)
}
export function projectCoachModuleMotion(registry,manifests){
 if(!manifests||Object.keys(manifests).length!==registry.ids.length||registry.ids.some(id=>!own(manifests,id)))throw Error('COACH_MODULE_MEDIA_ROSTER_INVALID')
 return Object.freeze(Object.fromEntries(registry.motionAdmittedIds.map(id=>{
  const m=manifests[id];if(!validCoachModuleMotionManifest(m))throw Error('COACH_MODULE_MEDIA_INVALID:'+id)
  return [id,Object.freeze({poster:m.poster.path,posterType:mimeByExt[m.poster.path.split('.').at(-1)],opening:m.opening.path,listening:m.listening.path})]
 })))
}

/** Choose only within an already admitted first-party motion package. */
export function coachModuleMotionSource(media,{sessionContext=false,presentationActive=false,openingDone=false,failed=[]}={}){
 if(!media)return null
 if((sessionContext||presentationActive)&&!openingDone&&media.opening&&!failed.includes(media.opening))return media.opening
 return media.listening&&!failed.includes(media.listening)?media.listening:null
}

// Abort, network interruption, and browser gesture policy do not prove that
// an immutable approved file is invalid. Only permanent format/decode failures
// retire that source for this mounted visual visit.
export function coachMotionSourceFailed(error){
 return error?.name==='NotSupportedError'||error?.code===3||error?.code===4
}
