// Extend the existing locked camera with exact first-party closed loops.
// The verified per-persona source descriptors are independent of the live
// audio transport. No new cue classifier or arbitrary cross-camera fallback.
import {BALANCED_REACTION_ASSETS} from './coach-balanced-reaction-assets.mjs'
import {OWNER_SELECTED_VIDEO_BINDINGS} from './coach-emotion-video-bindings.mjs'
import {coachApprovedOriginalEligible} from './coach-reaction-quality.mjs'

const restored=Object.freeze(['sofia:SOF-01:v4','max:MAX-02:v4'])
function descriptor(block,coach,group,emotionIds){
 return {videoId:block.id,runtimeCharacterId:coach,cameraGroup:group,runtimeApproved:true,
  qualityStatus:'approved',anchorEvidence:'verified',startAnchorId:block.anchorHash,endAnchorId:block.anchorHash,
  permanentPlaybackUrl:'https://holistichouse.vercel.app'+block.src,playbackSha256:block.sha256,
  emotionIds,intensity:2}
}
export function withBalancedReactions(media){
 if(!media?.ownerOriginalsRestored||!media.anchorHash)return media
 const {coach,group}=media
 const added=BALANCED_REACTION_ASSETS.filter(a=>a.coach===coach&&a.group===group&&a.anchorHash===media.anchorHash&&
  a.width===media.width&&a.height===media.height&&a.duration===10&&a.frames===240&&Math.min(a.width,a.height)>=1080)
 const existing=restored.flatMap(id=>{
  const row=OWNER_SELECTED_VIDEO_BINDINGS.find(x=>x.videoId===id&&x.coach===coach&&x.group===group)
  const block=row&&media.blocks.find(b=>b.sha256===row.sha256&&b.src===row.src&&coachApprovedOriginalEligible(b,media))
  return block?[descriptor(block,coach,group,row.emotionIds)]:[]
 })
 if(!added.length&&!existing.length)return media
 const blocks=added.map(a=>({...a,poster:media.poster}))
 const next=[...existing,...blocks.map(b=>descriptor(b,coach,group,[b.emotionId]))]
 return {...media,blocks:[...media.blocks,...blocks],emotionAssets:[...(media.emotionAssets||[]),...next]}
}
