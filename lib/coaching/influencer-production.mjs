// VID-001, owner editorial production policy. No paid calls; trusted asset evidence is supplied by the owner workflow.
function createInfluencerPolicy(){
 const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
 const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=4000
 const positive=x=>Number.isFinite(x)&&x>0
 const money=x=>Number.isSafeInteger(x)&&x>=0
 const modes=Object.freeze({
  CINEMATIC_ACTION:Object.freeze(['happywan-i2v','happywan-r2v','kling-turbo','wan-motion','wan-animate']),
  CINEMATIC_REACTION:Object.freeze(['happywan-i2v','happywan-r2v','kling-turbo']),
  CAMERA_MOTION:Object.freeze(['happywan-i2v','happywan-r2v','kling-turbo']),
  MOTION_TRANSFER:Object.freeze(['wan-motion']),
  CHARACTER_REPLACE:Object.freeze(['wan-animate']),
  SPEECH_CLOSEUP:Object.freeze(['lip-sync']),
  COACH_PRESENTATION:Object.freeze(['talking-avatar']),
  BROLL_REUSE:Object.freeze(['reuse']),
  STILL:Object.freeze(['still'])
 })
 const actionTypes=['CINEMATIC_ACTION','CINEMATIC_REACTION','CAMERA_MOTION','MOTION_TRANSFER','CHARACTER_REPLACE']
 const reviewKeys=['identity','ageAppearance','lookContinuity','anatomy','naturalMotion','requestedAction','camera','audio','fullPlayback']
 const masterKeys=['continuity','narrative','captionsSafe','audioMix','rights','aiDisclosure','fullPlayback']
 function approvedAsset(registry,id,kind){
  if(!text(id)||!registry||!Object.hasOwn(registry,id))return null
  const a=registry[id]
  return a&&a.kind===kind&&digest(a.sha256)&&a.rightsApproved===true&&a.reviewStatus==='approved'?a:null
 }
 function inspectInfluencerShot(s,p,assets,{budgetCents=0,reservedCents=0,jobState=null,reviewOnly=false}={}){
  if(!s||typeof s!=='object'||!p||typeof p!=='object')return {ok:false,state:'blocked',errors:['INVALID_PLAN'],recommendedEngines:[]}
  const errors=[], engines=Object.hasOwn(modes,s.intent)?modes[s.intent]:[]
  const reject=c=>{if(!errors.includes(c))errors.push(c)}
  if(!engines.includes(s.engine))reject('VID-001_WRONG_ENGINE')
  if(s.cameraMotionRequired===true&&!modes.CAMERA_MOTION.includes(s.engine))reject('VID-001_CAMERA_ENGINE')
  if(!text(s.id)||!positive(s.durationSeconds)||s.durationSeconds>45||s.fallbackPolicy!=='none')reject('INVALID_SHOT')
  if(!text(p.id)||!Number.isInteger(p.expectedAge)||p.expectedAge<18||s.characterId!==p.id||s.identityAnchor!==p.anchorId||s.expectedAge!==p.expectedAge)reject('IDENTITY_PASSPORT_MISMATCH')
  const anchor=approvedAsset(assets,p.anchorId,'identity')
  if(!anchor||anchor.characterId!==p.id)reject('IDENTITY_ANCHOR_UNVERIFIED')
  const validLook=Array.isArray(p.lookIds)&&p.lookIds.includes(s.lookId)
  if(!validLook)reject('LOOK_UNVERIFIED')
  const linked=(a)=>a&&a.identityAnchor===p.anchorId&&a.lookId===s.lookId
  if(actionTypes.includes(s.intent)){
   if(!text(s.requestedAction)||!text(s.cameraStart)||!text(s.cameraEnd))reject('DIRECTOR_BRIEF_INCOMPLETE')
   if(s.intent==='CAMERA_MOTION'&&s.cameraMotionRequired!==true)reject('CAMERA_MOTION_REQUIRED')
   if(!linked(approvedAsset(assets,s.sourceId,'still')))reject('FIRST_FRAME_UNVERIFIED')
   if(['wan-motion','wan-animate'].includes(s.engine)){
    const m=approvedAsset(assets,s.motionId,'motion')
    if(!m||!positive(m.durationSeconds)||Math.abs(m.durationSeconds-s.durationSeconds)>0.15)reject('DRIVING_VIDEO_UNVERIFIED')
   }
   if(!['none','voiceover'].includes(s.voiceMode)||s.audioSegment!=null)reject('VID-001_AUDIO_ON_ACTION')
  }else if(s.intent==='SPEECH_CLOSEUP'){
   const clip=approvedAsset(assets,s.sourceId,'clip')
   if(s.voiceMode!=='lipsync'||!linked(clip)||!positive(clip?.durationSeconds)||clip.durationSeconds<s.durationSeconds-0.05)reject('APPROVED_MOVING_CLIP_REQUIRED')
   const a=approvedAsset(assets,s.audioSegment?.id,'audio')
   if(!a||s.audioSegment?.exactSegment!==true||!positive(a.durationSeconds)||a.durationSeconds>3||a.durationSeconds>s.durationSeconds+0.05||s.durationSeconds>3)reject('VID-001_AUDIO_SEGMENT')
  }else if(s.intent==='COACH_PRESENTATION'){
   const a=approvedAsset(assets,s.audioSegment?.id,'audio')
   if(!linked(approvedAsset(assets,s.sourceId,'still'))||s.voiceMode!=='lipsync'||!a||!positive(a.durationSeconds)||a.durationSeconds>s.durationSeconds+0.05||s.audioSegment?.exactSegment!==true)reject('PRESENTATION_INPUTS_UNVERIFIED')
  }else if(s.intent==='BROLL_REUSE'||s.intent==='STILL'){
   const a=approvedAsset(assets,s.sourceId,s.intent==='STILL'?'still':'clip')
   if(!linked(a)||s.intent==='BROLL_REUSE'&&(!positive(a.durationSeconds)||s.durationSeconds>a.durationSeconds+0.05))reject('REUSE_NOT_APPROVED')
   if(!['none','voiceover'].includes(s.voiceMode)||s.audioSegment!=null)reject('UNEXPECTED_AUDIO')
  }
  if(['reuse','still'].includes(s.engine)){
   if(s.quoteCents!==0)reject('REUSE_MUST_BE_FREE')
  }else{
   if(!money(s.quoteCents)||s.quoteCents===0||(!reviewOnly&&(!money(budgetCents)||!money(reservedCents)||s.quoteCents>budgetCents-reservedCents)))reject('BUDGET_BLOCKED')
   if(s.costApproved!==true)reject('COST_NOT_APPROVED')
  }
  if(!reviewOnly&&jobState!=null)reject('RECONCILE_EXISTING_JOB')
  return {ok:errors.length===0,state:errors.length?'blocked':(reviewOnly?'reviewable':(['reuse','still'].includes(s.engine)?'ready_for_reuse':'ready_for_explicit_submission')),errors,recommendedEngines:[...engines]}
 }
 function inspectInfluencerClip(s,receipt){
  const errors=[]
  if(!s||!receipt||receipt.shotId!==s.id||receipt.identityAnchor!==s.identityAnchor||receipt.lookId!==s.lookId||receipt.intent!==s.intent||receipt.engine!==s.engine||receipt.sourceId!==s.sourceId||!Object.hasOwn(modes,s.intent)||!modes[s.intent].includes(s.engine)||!digest(receipt.sha256))errors.push('CLIP_RECEIPT_MISMATCH')
  if(receipt?.providerState!==(s?.intent==='STILL'?'local':s?.intent==='BROLL_REUSE'?'reused':'completed')||receipt?.reviewStatus!=='approved'||!text(receipt?.reviewer)||receipt?.fullDecode!==true||receipt?.hasVideo!==true||!positive(receipt?.durationSeconds)||!positive(s?.durationSeconds)||Math.abs(receipt.durationSeconds-s.durationSeconds)>0.25)errors.push('CLIP_NOT_TECHNICALLY_ACCEPTED')
  if(!reviewKeys.every(k=>receipt?.visualReview?.[k]===true))errors.push('CLIP_VISUAL_REVIEW_REQUIRED')
  if(actionTypes.includes(s?.intent)&&receipt?.actualActionVerified!==true)errors.push('VID-001_ACTION_NOT_VERIFIED')
  if(s?.cameraMotionRequired===true&&receipt?.actualCameraMotionVerified!==true)errors.push('VID-001_CAMERA_NOT_VERIFIED')
  return {ok:errors.length===0,state:errors.length?'QA_REVIEW':'APPROVED_CLIP',errors}
 }
 function inspectInfluencerMaster(shots,receipts,master){
  const errors=[]
  if(!Array.isArray(shots)||!shots.length||!Array.isArray(receipts)||receipts.length!==shots.length||new Set(shots.map(s=>s?.id)).size!==shots.length||!shots.every((s,i)=>inspectInfluencerClip(s,receipts[i]).ok))errors.push('UNAPPROVED_CLIPS')
  if(!master||!digest(master.sha256)||master.fullDecode!==true||master.width!==1080||master.height!==1920||master.videoCodec!=='h264'||master.audioCodec!=='aac'||!positive(master.durationSeconds)||!Array.isArray(shots)||Math.abs((shots||[]).reduce((sum,s)=>sum+(positive(s?.durationSeconds)?s.durationSeconds:0),0)-master.durationSeconds)>0.5||!Array.isArray(master.clipHashes)||master.clipHashes.length!==receipts?.length||!master.clipHashes.every((h,i)=>h===receipts[i]?.sha256)||master.reviewStatus!=='approved'||!text(master.reviewer)||!masterKeys.every(k=>master.review?.[k]===true))errors.push('MASTER_REVIEW_REQUIRED')
  if(master?.publishApproved!==true)errors.push('PUBLISH_APPROVAL_REQUIRED')
  return {ok:errors.length===0,state:errors.length?'blocked':'PUBLISH_APPROVED',errors}
 }
 function assertQuickVideoIntent(model,intent){
  // Short quick-tool source library consists of portrait-motion references, not driving footage for a cinematic story.
  const allowed={'wan-motion':['MOTION_TRANSFER'],'wan-animate':['CHARACTER_REPLACE'],'kling-turbo':['CINEMATIC_ACTION','CINEMATIC_REACTION','CAMERA_MOTION']}
  if(!Object.hasOwn(allowed,model)||!allowed[model].includes(intent))throw Error('VID_001_WRONG_ENGINE')
  return intent
 }
 return {inspectInfluencerShot,inspectInfluencerClip,inspectInfluencerMaster,assertQuickVideoIntent}
}
export const {inspectInfluencerShot,inspectInfluencerClip,inspectInfluencerMaster,assertQuickVideoIntent}=createInfluencerPolicy()
