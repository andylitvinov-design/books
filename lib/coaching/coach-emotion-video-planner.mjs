// Pure visual planning; no fetch, audio, timers or model calls.
export const EMOTION_VIDEO_PILOT_PERSONA='mira';
// The directed-release rollout still uses the pilot constant. Closed loops
// may be planned for every supported coach after explicit per-asset approval.
export const EMOTION_VIDEO_PERSONAS=Object.freeze(['mira','max','sofia','alex','merlin','harry','genie']);
// Publish only the reviewed playback fields here. The editorial inventory also
// contains unreleased source links and does not belong in the client bundle.
export const RELEASED_EMOTION_PILOT_LOOPS=Object.freeze([]);
export const INTENT_EMOTIONS=Object.freeze({presence:'E00',listening:'E00',speaking:'E00',greeting:'E01',interest:'E02',thinking:'E03',understanding:'E04',empathy:'E05',encouragement:'E06',farewell:'E00',closure:'E00'});
// Normalize contradictory visual hints before any one-shot selection: a
// distress scene must never retain a positive kind, and safety is a hard hold.
export function normalizeVisualIntent(intent) {
 if(!intent)return null;
 if(intent.kind==='hold'||intent.reason==='safety')return {...intent,kind:'hold'};
 if(intent.kind==='empathy'||intent.scene==='empathy')return {...intent,kind:'empathy',scene:'empathy'};
 return intent;
}
export function planEmotionVideo({assets=[],characterId,cameraGroup,currentAnchorId,intent,mode='coach',sessionActive=false,previousId=null}={}){
 intent=normalizeVisualIntent(intent);
 if(!sessionActive||!EMOTION_VIDEO_PERSONAS.includes(characterId)||!currentAnchorId||!intent||intent.kind==='hold'||intent.reason==='safety')return null;
 const emotion=INTENT_EMOTIONS[intent.kind];if(!emotion)return null;
 const distress=intent.kind==='empathy'||intent.scene==='empathy';
 const eligible=(Array.isArray(assets)?assets:[]).filter(a=>a&&a.runtimeCharacterId===characterId&&a.cameraGroup===cameraGroup&&a.runtimeApproved===true&&a.qualityStatus==='approved'&&a.anchorEvidence==='verified'&&/^[a-f0-9]{64}$/.test(a.playbackSha256||'')&&Array.isArray(a.emotionIds)&&a.emotionIds.length>0&&(!distress||!a.emotionIds.some(e=>['E01','E06','E07'].includes(e)))&&a.startAnchorId===currentAnchorId&&a.endAnchorId&&typeof a.permanentPlaybackUrl==='string'&&a.permanentPlaybackUrl.startsWith('https://')&&(a.startAnchorId===a.endAnchorId||(Array.isArray(a.allowedTransitionIds)&&a.allowedTransitionIds.includes(a.videoId))));
 const target=mode==='therapist'?1:mode==='friend'?3:2;
 const pick=e=>eligible.filter(a=>a.emotionIds.includes(e)).sort((a,b)=>Math.abs((a.intensity??2)-target)-Math.abs((b.intensity??2)-target)||Number(a.videoId===previousId)-Number(b.videoId===previousId)||a.videoId.localeCompare(b.videoId))[0];
 const a=pick(emotion)||pick('E00');return a?{videoId:a.videoId,src:a.restoredPlaybackUrl||a.permanentPlaybackUrl,startAnchorId:a.startAnchorId,endAnchorId:a.endAnchorId,emotionId:a.emotionIds.includes(emotion)?emotion:'E00'}:null;
}
export function completedEmotionAnchor(current,plan,completed){return completed===true&&plan?.startAnchorId===current?plan.endAnchorId:current;}
