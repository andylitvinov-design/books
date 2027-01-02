// Loaded only by the active, admitted session or private Emotion Studio.
import {EMOTION_VIDEO_PILOT_PERSONA} from './coach-emotion-video-planner.mjs'

export const EMOTION_VIDEO_SCHEMA='hh.coach.emotion-video.v2';
export const EMOTION_CODES=Object.freeze(['E00','E01','E02','E03','E04','E05','E06','E07']);
export const EMOTION_PERSONAS=Object.freeze(['mira','max','sofia','alex','merlin','harry','genie']);
export const EMOTION_MOTION_TYPES=Object.freeze(['CLOSED_SHORT','CLOSED_FULL','ENTRY','HOLD','TRANSITION','RETURN']);
const hash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const identifier=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9:_-]{0,119}$/.test(value);
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
export function emotionMediaPath(value,kind='video'){
 if(typeof value!=='string'||value.length>240)return false;
 const extension=kind==='image'?'(?:png|webp|jpg)':'mp4';
 return new RegExp('^/images/holistic-house/my-coach-motion/(?:[a-z0-9-]+/)*[a-z0-9-]+\\.'+extension+'$').test(value);
}

/** One versioned visual manifest, referring to the existing source inventory.
 * No source/editorial URLs, transcript, account, provider credentials or raw
 * personality cards may be put in this client projection. */
export function validateEmotionVideoDocument(document,{published=false,technicalPreview=false}={}){
 const errors=[];
 const fail=code=>{if(!errors.includes(code))errors.push(code);};
 if(!document||typeof document!=='object'||Array.isArray(document))return ['DOCUMENT_INVALID'];
 if(document.schema!==EMOTION_VIDEO_SCHEMA||!identifier(document.releaseId)||
   !EMOTION_PERSONAS.includes(document.personaId)||!['primary','alternate'].includes(document.cameraGroup))fail('RELEASE_IDENTITY');
 if(!Array.isArray(document.anchors)||document.anchors.length>4||!Array.isArray(document.assets)||document.assets.length>24)return [...errors,'CATALOG_BOUND'];
 const anchors=new Map();
 for(const a of document.anchors){
  if(!a||!identifier(a.id)||!['A0','A1','A2','A3'].includes(a.code)||anchors.has(a.id)||
    [...anchors.values()].some(previous=>previous.code===a.code)){fail('ANCHOR_IDENTITY');continue;}
  if(!a.id.startsWith(document.personaId+':'+document.cameraGroup+':'))fail('ANCHOR_SCOPE');
  if(published&&(!hash(a.frameHash)||!hash(a.referenceSha256)||!emotionMediaPath(a.poster,'image')||
     !integer(a.width,1080,4096)||!integer(a.height,1080,4096)||a.technicalApproved!==true||!technicalPreview&&a.artisticApproved!==true))fail('ANCHOR_UNREVIEWED');
  anchors.set(a.id,a);
 }
 const neutral=[...anchors.values()].find(a=>a.code==='A0');
 if(published&&(anchors.size<2||!neutral||!document.assets.length))fail('PILOT_ANCHORS_REQUIRED');
 const ids=new Set();
 for(const a of document.assets){
  if(!a||!identifier(a.videoId)||!identifier(a.inventoryId)||ids.has(a.videoId)){fail('ASSET_IDENTITY');continue;}
  ids.add(a.videoId);
  if(!Array.isArray(a.emotionIds)||!a.emotionIds.length||a.emotionIds.some(e=>!EMOTION_CODES.includes(e))||new Set(a.emotionIds).size!==a.emotionIds.length)fail('EMOTION_BINDING');
  if((published||a.motionType!=='unverified')&&!EMOTION_MOTION_TYPES.includes(a.motionType)||
    (published||a.intensity!==null)&&!integer(a.intensity,1,3)||!['core','restoration'].includes(a.libraryTier))fail('ASSET_CLASSIFICATION');
  const start=anchors.get(a.startAnchorId),end=anchors.get(a.endAnchorId);
  if((published||a.startAnchorId||a.endAnchorId)&&(!start||!end))fail('ASSET_ENDPOINT');
  if(['CLOSED_SHORT','CLOSED_FULL','HOLD'].includes(a.motionType)&&a.startAnchorId!==a.endAnchorId)fail('CLOSED_ENDPOINT');
  if(['ENTRY','RETURN','TRANSITION'].includes(a.motionType)&&a.startAnchorId===a.endAnchorId)fail('DIRECTED_ENDPOINT');
  if(a.motionType==='ENTRY'&&start?.code!=='A0'||a.motionType==='RETURN'&&end?.code!=='A0')fail('MOTION_ROLE');
  if(published&&(!emotionMediaPath(a.src)||!hash(a.sha256)||!hash(a.sourceSha256)||
     !Number.isFinite(a.duration)||a.duration<=0||a.duration>10.20||!integer(a.frames,1,244)||
     !integer(a.fps,1,60)||Math.abs(a.frames/a.fps-a.duration)>.06||a.audioTracks!==0||
     a.technicalApproved!==true||!technicalPreview&&a.artisticApproved!==true||a.fullDecode!==true||!technicalPreview&&a.browserSequence!==true||
     a.width!==start?.width||a.height!==start?.height||a.width!==end?.width||a.height!==end?.height||
     a.startFrameHash!==start?.frameHash||a.endFrameHash!==end?.frameHash))fail('ASSET_UNREVIEWED');
  if(a.safeCutPoints!==undefined&&(!Array.isArray(a.safeCutPoints)||a.safeCutPoints.length>8))fail('SAFE_CUT_INVALID');
  for(const cut of Array.isArray(a.safeCutPoints)?a.safeCutPoints:[]){
   const endpoint=anchors.get(cut?.anchorId);
   if(!cut||!integer(cut.frame,1,(a.frames||1)-2)||!endpoint||cut.frameHash!==endpoint.frameHash||cut.verified!==true)fail('SAFE_CUT_INVALID');
  }
 }
 const policy=document.policy||{};
 if(Object.keys(policy).some(k=>!['holdMs','brightCooldownMs','maximumHops'].includes(k))||
    policy.holdMs!==undefined&&!integer(policy.holdMs,0,120000)||
    policy.brightCooldownMs!==undefined&&!integer(policy.brightCooldownMs,0,120000)||
    policy.maximumHops!==undefined&&!integer(policy.maximumHops,1,3))fail('POLICY_INVALID');
 if(published&&neutral&&errors.length===0){
  // Traverse only structurally validated edges. Invalid published metadata
  // must fail closed rather than throw from graph sorting or traversal.
  // Every admitted physical endpoint must have a verified recovery route.
  for(const anchor of anchors.values())if(!emotionAnchorRoute(document.assets,anchor.id,neutral.id,3))fail('NO_SAFE_RETURN');
 }
 return errors;
}

/** Bounded breadth-first graph traversal; every edge carries a physical asset.
 * Camera/release and endpoint evidence is checked before entering this graph. */
export function emotionAnchorRoute(assets,from,to,maxHops=3){
 if(!identifier(from)||!identifier(to)||!Array.isArray(assets)||
    assets.some(a=>!a||!identifier(a.videoId)||!identifier(a.startAnchorId)||!identifier(a.endAnchorId)||
      !Number.isFinite(a.duration)||a.duration<=0))return null;
 if(from===to)return [];
 const queue=[{anchor:from,path:[],visited:new Set([from])}];
 while(queue.length){
  const current=queue.shift();
  if(current.path.length>=Math.min(3,Math.max(1,maxHops)))continue;
  for(const asset of assets.filter(a=>a.startAnchorId===current.anchor&&a.endAnchorId!==current.anchor)
    .sort((a,b)=>a.videoId.localeCompare(b.videoId))){
   if(current.visited.has(asset.endAnchorId))continue;
   const path=[...current.path,asset];
   if(path.reduce((sum,a)=>sum+a.duration,0)>20.4)continue;
   if(asset.endAnchorId===to)return path;
   queue.push({anchor:asset.endAnchorId,path,visited:new Set([...current.visited,asset.endAnchorId])});
  }
 }
 return null;
}

export function normalizeEmotionPlaybackRelease(value,{personaId,cameraGroup,initialFrameHash,now=Date.now(),technicalPreview=false}={}){
 const preview=technicalPreview===true&&value?.preview===true&&value.status==='draft'&&value.enabled===false;
 if(!value||(!preview&&(value.status!=='published'||value.enabled!==true||value.preview===true))||value.personaId!==personaId||
    value.cameraGroup!==cameraGroup||!integer(value.revision,1,100000)||!identifier(value.sessionId)||
    !integer(value.expiresAt,now+1,now+7200000)||!['friend','coach','therapist'].includes(value.mode)||
    (personaId!==EMOTION_VIDEO_PILOT_PERSONA&&value.rolloutStage!=='after_mira_pilot')||
    validateEmotionVideoDocument(value,{published:true,technicalPreview:preview}).length)return null;
 const neutral=value.anchors.find(a=>a.code==='A0');
 if(neutral.frameHash!==initialFrameHash)return null;
 return value;
}

/** Accept only a completed server-Director event for the pinned session.
 * Microphone/interim ASR/stream deltas are never authoritative emotion facts. */
export function acceptedEmotionDecision(value,release,previousSequence=-1){
 if(!value||value.schema!=='hh.coach.emotion-decision.v1'||value.source!=='server_director'||
    value.personaId!==release.personaId||value.sessionId!==release.sessionId||value.mode!==release.mode||
    !integer(value.sequence,0,100000)||value.sequence<previousSequence||!EMOTION_CODES.includes(value.emotionId)||
    !integer(value.intensity,1,3)||!['normal','distress','boundary','safety'].includes(value.priority))return null;
 const cap=release.mode==='therapist'?(value.explicitPositive===true?2:1):release.mode==='coach'?(value.explicitPositive===true?3:2):3;
 if(value.intensity>cap||value.priority!=='normal'&&['E01','E06','E07'].includes(value.emotionId))return null;
 return {schema:value.schema,source:value.source,personaId:value.personaId,sessionId:value.sessionId,
  mode:value.mode,sequence:value.sequence,emotionId:value.emotionId,intensity:value.intensity,
  priority:value.priority,explicitPositive:value.explicitPositive===true};
}

export function planEmotionRoute({release,currentAnchorId,decision,failed=[],previousId=null,now=0,lastBrightAt=null}={}){
 if(!release||!currentAnchorId||!decision||['safety','boundary'].includes(decision.priority))return null;
 const cap=release.mode==='therapist'?(decision.explicitPositive?2:1):release.mode==='coach'?(decision.explicitPositive?3:2):3;
 const eligible=release.assets.filter(a=>!failed.includes(a.videoId)&&a.intensity<=cap&&
  (decision.priority!=='distress'||!a.emotionIds.some(e=>['E01','E06','E07'].includes(e)))&&
  (!(a.intensity>=3)||lastBrightAt===null||now-lastBrightAt>=(release.policy?.brightCooldownMs||0)));
 const currentHold=eligible.find(a=>a.startAnchorId===currentAnchorId&&a.endAnchorId===currentAnchorId&&a.motionType==='HOLD');
 if(decision.emotionId==='E00'&&currentHold)return {route:[currentHold],emotionId:'E00'};
 const targets=eligible.filter(a=>a.emotionIds.includes(decision.emotionId)).sort((a,b)=>
  Number(a.startAnchorId!==currentAnchorId)-Number(b.startAnchorId!==currentAnchorId)||
  Math.abs(a.intensity-decision.intensity)-Math.abs(b.intensity-decision.intensity)||
  Number(a.videoId===previousId)-Number(b.videoId===previousId)||a.videoId.localeCompare(b.videoId));
 for(const target of targets){
  const route=emotionAnchorRoute(eligible,currentAnchorId,target.startAnchorId,release.policy?.maximumHops||3);
  if(route&&route.length+1<=(release.policy?.maximumHops||3)&&
    route.reduce((seconds,a)=>seconds+a.duration,0)+target.duration<=20.4&&
    !route.some(a=>a.videoId===target.videoId))return {route:[...route,target],emotionId:decision.emotionId};
 }
 // Stay at the actual physical endpoint if its reviewed hold exists. An
 // unavailable emotion never fabricates a camera switch or an arbitrary cut.
 const hold=eligible.find(a=>a.startAnchorId===currentAnchorId&&a.endAnchorId===currentAnchorId&&a.motionType==='HOLD');
 if(hold)return {route:[hold],emotionId:'E00'};
 const neutral=release.anchors.find(a=>a.code==='A0');
 const recovery=neutral&&emotionAnchorRoute(eligible,currentAnchorId,neutral.id,3);
 return recovery?.length?{route:recovery,emotionId:'E00'}:null;
}

/** State used by the existing two-buffer player. No media/audio/provider calls.
 * The planned endpoint may be used only for bounded preloading. The committed
 * endpoint changes on an actual completed active clip, never on load/start. */
export function createEmotionPlaybackState(media,{now=()=>Date.now(),technicalPreview=false}={}){
 const release=normalizeEmotionPlaybackRelease(media?.emotionRelease,{personaId:media?.coach,
  cameraGroup:media?.group||'primary',initialFrameHash:media?.anchorHash,now:now(),technicalPreview});
 if(!release)return null;
 const neutral=release.anchors.find(a=>a.code==='A0');
 if(neutral.width!==media.width||neutral.height!==media.height)return null;
 let flightSequence=-1,flightEmotion='E00',heldEmotionId='E00';
 let currentAnchorId=neutral.id,inFlight=null,lastBrightAt=null,poseEnteredAt=0,failedActive=false;
 let decision={schema:'hh.coach.emotion-decision.v1',source:'server_director',personaId:release.personaId,
  sessionId:release.sessionId,mode:release.mode,sequence:-1,emotionId:'E00',intensity:1,priority:'normal',explicitPositive:false};
 const consumed=new Set();
 const blocks=release.assets.map(a=>({...a,id:a.videoId,anchorHash:a.startFrameHash}));
 const lookup=new Map(release.assets.map(a=>[a.videoId,a]));
 function accept(next){
  const fresh=acceptedEmotionDecision(next?.emotionDecision,release,decision.sequence);
  if(fresh&&(fresh.sequence>decision.sequence||JSON.stringify(fresh)===JSON.stringify(decision)))decision=fresh;
 }
 function choose(next,{enabled,failed=[],previousId=null}={}){
  accept(next);
  if(!enabled||!canPlay()||!next||next.kind==='hold'||next.reason==='safety')return null;
  // Existing Director transport state, not microphone/ASR sentiment. It may
  // request a reviewed thinking take while preserving the accepted event.
  const requested=next.kind==='thinking'&&decision.priority==='normal'?{...decision,emotionId:'E03',intensity:1}:decision;
  const anchor=inFlight?.endAnchorId||currentAnchorId;
  const hold=release.policy?.holdMs||0;
  const mustHold=!inFlight&&poseEnteredAt&&now()-poseEnteredAt<hold&&requested.priority==='normal';
  const key=release.sessionId+':'+requested.sequence+':'+requested.emotionId+(requested!==decision?':phase':'');
  const consumedDecision=consumed.has(key);
  const preservePose=!inFlight&&anchor!==neutral.id&&requested.priority==='normal'&&heldEmotionId===requested.emotionId;
  const currentDecision=mustHold||consumedDecision?{...requested,emotionId:'E00',intensity:1}:requested;
  // Consumed emotional moments remain at their physical pose. Only a HOLD
  // at that pose may repeat; do not force a neutral-return after every reply.
  if(mustHold||consumedDecision||preservePose){
   const holdCandidate=planEmotionRoute({release,currentAnchorId:anchor,
    decision:{...requested,emotionId:'E00',intensity:1},failed,previousId,now:now(),lastBrightAt})?.route[0];
   const holdAsset=holdCandidate?.motionType==='HOLD'&&holdCandidate.startAnchorId===anchor&&
    holdCandidate.endAnchorId===anchor?holdCandidate:null;
   return holdAsset?{id:holdAsset.videoId,asset:holdAsset,once:false,key:null,emotionId:heldEmotionId}:null;
  }
  const plan=planEmotionRoute({release,currentAnchorId:anchor,decision:currentDecision,
   failed,previousId,now:now(),lastBrightAt});
  const asset=plan?.route[0];
  if(!asset)return null;
  const target=plan.route.length===1&&asset.emotionIds.includes(requested.emotionId);
  return {id:asset.videoId,asset,once:target&&asset.motionType!=='HOLD',key:target?key:null,emotionId:requested.emotionId};
 }
 function started(choice){
  const asset=lookup.get(choice?.id);
  if(!asset||inFlight||asset.startAnchorId!==currentAnchorId||failedActive)return false;
  inFlight=asset;flightSequence=decision.sequence;flightEmotion=choice.emotionId||decision.emotionId;
  if(choice.once&&choice.key){consumed.add(choice.key);if(consumed.size>120)consumed.delete(consumed.values().next().value);}
  if(asset.intensity>=3)lastBrightAt=now();
  return true;
 }
 function complete(id){
  if(!inFlight||inFlight.videoId!==id||failedActive)return false;
  currentAnchorId=inFlight.endAnchorId;
  if(currentAnchorId===neutral.id)heldEmotionId='E00';
  else if(inFlight.motionType!=='HOLD'&&inFlight.emotionIds.includes(flightEmotion))heldEmotionId=flightEmotion;
  if(inFlight.motionType!=='HOLD')poseEnteredAt=now();
  inFlight=null;return true;
 }
 function fail(id){if(inFlight?.videoId===id)failedActive=true;}
 function canPlay(){return !failedActive&&now()<release.expiresAt&&!['safety','boundary'].includes(decision.priority);}
 function safeCutAt(id,mediaTime){
  // Only a browser video-frame callback may call this. A future planned
  // endpoint, timer, seek request or rounded timeupdate is not a shown frame.
  if(!inFlight||inFlight.videoId!==id||!canPlay()||decision.sequence<=flightSequence||!Number.isFinite(mediaTime))return false;
  const exact=mediaTime*inFlight.fps,frame=Math.round(exact);
  if(Math.abs(exact-frame)>.1)return false;
  const cut=inFlight.safeCutPoints?.find(point=>point.frame===frame);
  if(!cut)return false;
  currentAnchorId=cut.anchorId;if(currentAnchorId===neutral.id)heldEmotionId='E00';
  inFlight=null;poseEnteredAt=0;return true;
 }
 function wakeDelay(){
  const remaining=(release.policy?.holdMs||0)-(now()-poseEnteredAt);
  return !inFlight&&poseEnteredAt&&canPlay()&&decision.priority==='normal'&&remaining>0?remaining:null;
 }
 return {release,blocks,choose,accept,started,complete,fail,canPlay,safeCutAt,wakeDelay,
  snapshot:()=>({currentAnchorId,plannedEndAnchorId:inFlight?.endAnchorId??null,
   currentEmotionId:decision.emotionId,sequence:decision.sequence,inFlight:inFlight?.videoId??null,
   failedActive,lastBrightAt,heldEmotionId,releaseId:release.releaseId})};
}
