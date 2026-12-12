// Public editorial projection. Only already approved presentation/presence assets.
// Never read client sessions, paid orders, signed/private archives or provider IDs.
import {coachPresentationOpening,protectedCoachPresence} from './coach-reaction-v4-registry.mjs'
import {REACTION_V4_RELEASED} from './coach-reaction-v4-release.mjs'
import {qualityScreenedPublicPresence} from './coach-reaction-quality.mjs'
import {stagedV8Presentation} from './coach-reaction-v8.mjs'
import {coachModuleMotionMedia,coachModuleStaticMedia} from './coach-module-media.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {coachFeedScripts,narratedFeedAsset} from './coach-feed-editorial.mjs'
import {publicCoachContactPoster} from '../public-coach-directory-media.mjs'

const mediaRoot='/images/holistic-house/my-coach-motion/'
const firstParty=(path,ext)=>typeof path==='string'&&path.startsWith(mediaRoot)&&/^[a-z0-9_/-]+\.[a-z0-9]+$/i.test(path)&&path.endsWith(ext)
const videoPath=path=>firstParty(path,'.mp4')?path:null
const imagePath=path=>['.webp','.jpg','.jpeg','.png','.svg'].some(ext=>firstParty(path,ext))?publicCoachContactPoster(path):null
function entry(coachId,kind,clip,poster=null){
 return {id:coachId+':'+kind,coachId,kind,src:videoPath(clip?.src),poster:imagePath(clip?.poster)||imagePath(poster)}
}
// Script-first publishing: a textual story is never advertised as a video.
function withEditorial(clips,coachId,locale){
 const poster=clips.find(c=>c.poster)?.poster||null
 return [...clips,...coachFeedScripts(coachId).map(script=>({...script,poster,src:null,spoken:false, ...narratedFeedAsset(script,locale)}))]
}
export function coachFeedLibrary(coachId,preview=null,locale='en'){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(coachId)){
  if(!preview||preview.id!==coachId)return []
  const poster=preview.directoryPortrait||preview.portrait
  const clips=[entry(coachId,'presentation',{src:preview.motion?.opening,poster},poster)]
  if(videoPath(preview.motion?.listening)&&preview.motion.listening!==clips[0].src)clips.push(entry(coachId,'presence',{src:preview.motion.listening,poster}))
  return withEditorial(clips,coachId,locale)
 }
 const motionModule=coachModuleMotionMedia(coachId)
 const opening=motionModule?{src:motionModule.opening,poster:motionModule.poster}:coachPresentationOpening(coachId)
 const pinned=protectedCoachPresence(coachId,REACTION_V4_RELEASED)
 const presence=motionModule?{src:motionModule.listening,poster:motionModule.poster}:stagedV8Presentation(coachId,REACTION_V4_RELEASED,qualityScreenedPublicPresence(coachId,REACTION_V4_RELEASED,pinned))
 const fallback=coachModuleStaticMedia(coachId)?.poster||(coachId==='caesar'?mediaRoot+'caesar-emblem.svg':null)
 const primary=entry(coachId,'presentation',opening,opening?.poster||presence?.poster||fallback)
 const neutral=entry(coachId,'presence',presence,opening?.poster||fallback)
 return withEditorial(neutral.src&&neutral.src!==primary.src?[primary,neutral]:[primary],coachId,locale)
}
// Round-robin by coach, not by camera: each coach appears before a second take.
export function interleaveCoachFeed(libraries){
 const result=[]
 const seen=new Set()
 const max=Math.max(0,...libraries.map(list=>list.length))
 for(let i=0;i<max;i++)for(const list of libraries){
  const item=list[i]
  if(item&&!seen.has(item.id)){seen.add(item.id);result.push(item)}
 }
 return result
}
export function filterCoachFeed(items,{coachId='all',kind='all'}={}){
 return items.filter(item=>(coachId==='all'||item.coachId===coachId)&&(kind==='all'||item.kind===kind))
}
