// Synthetic metadata only: no paid media, user content or production admission.
import inventory from '../../lib/coaching/coach-emotion-video-registry.json' with {type:'json'}
export const EMOTION_TEST_NOW=1800000000000
export const emotionHash=char=>char.repeat(64)
export function emotionDocument({personaId='mira',releaseId='synthetic-emotion-v1',cameraGroup='primary',authored=false}={}){
 const source=inventory.assets.find(a=>a.runtimeCharacterId===personaId&&a.cameraGroup===cameraGroup&&a.libraryTier==='core')
 if(!source)throw Error('No existing source fixture')
 const a0=personaId+':'+cameraGroup+':A0',a1=personaId+':'+cameraGroup+':A1'
 const anchors=[{id:a0,code:'A0',frameHash:emotionHash('a')},{id:a1,code:'A1',frameHash:emotionHash('b')}].map(a=>
  ({...a,referenceSha256:emotionHash('c'),poster:'/images/holistic-house/my-coach-motion/emotion-test/'+a.code.toLowerCase()+'.png',width:1080,height:1440,technicalApproved:true,artisticApproved:true}))
 const base={inventoryId:source.videoId,catalogVideoId:source.catalogVideoId,sourceSha256:source.sourceSha256||emotionHash('d'),
  sha256:emotionHash('e'),width:1080,height:1440,duration:5,frames:120,fps:24,audioTracks:0,libraryTier:source.libraryTier,
  technicalApproved:true,artisticApproved:true,fullDecode:true,browserSequence:true,safeCutPoints:[]}
 const assets=[
  ['neutral','HOLD',a0,a0,['E00'],1],
  ['entry','ENTRY',a0,a1,source.emotionIds.length?source.emotionIds:['E02'],source.intensity??1],
  ['hold','HOLD',a1,a1,[...new Set(['E00',...source.emotionIds])],1],
  ['return','RETURN',a1,a0,authored?['E00']:['E05'],1],
 ].map(([videoId,motionType,startAnchorId,endAnchorId,emotionIds,intensity])=>({...base,videoId,motionType,startAnchorId,endAnchorId,
  emotionIds,intensity,src:'/images/holistic-house/my-coach-motion/emotion-test/'+videoId+'.mp4',
  startFrameHash:anchors.find(a=>a.id===startAnchorId).frameHash,endFrameHash:anchors.find(a=>a.id===endAnchorId).frameHash}))
 return {schema:'hh.coach.emotion-video.v2',releaseId,personaId,cameraGroup,anchors,assets,policy:{},
  acceptance:{technicalReceipt:'https://github.com/andylitvinov-design/books/issues/6017'}}
}
export function emotionRelease(document=emotionDocument(),{now=EMOTION_TEST_NOW,mode='coach',sessionId='synthetic-session'}={}){
 return {...document,status:'published',enabled:true,revision:1,mode,sessionId,expiresAt:now+3600000,rolloutStage:'mira_pilot'}
}
export function emotionMedia(release=emotionRelease()){
 const a=release.anchors.find(a=>a.code==='A0')
 return {coach:release.personaId,group:release.cameraGroup,anchorHash:a.frameHash,width:a.width,height:a.height,blocks:[],emotionRelease:release}
}
export function emotionDecision(release,{sequence=1,emotionId='E02',intensity=1,priority='normal',explicitPositive=false}={}){
 return {schema:'hh.coach.emotion-decision.v1',source:'server_director',personaId:release.personaId,sessionId:release.sessionId,
  mode:release.mode,sequence,emotionId,intensity,priority,explicitPositive}
}
