// Compact public-safe projection of the 29 owner-selected editorial entries.
// Selection is NOT a media release. Keep reserve and the deferred HAR-03A
// outside this map; missing sources stay null. Never publish provider URLs.
import {coachApprovedOriginalEligible} from './coach-reaction-quality.mjs'
import {INTENT_EMOTIONS} from './coach-emotion-video-planner.mjs'

export const OWNER_SELECTED_VIDEO_BINDINGS=Object.freeze([
  {"videoId":"mira:Natural-Calm:v2","coach":"mira","group":"primary","emotionIds":["E00"],"catalogVideoId":null,"sha256":null,"src":"/images/holistic-house/my-coach-motion/mira-natural-calm-v2.mp4"},
  {"videoId":"mira:MIR-01:v4","coach":"mira","group":"primary","emotionIds":["E02"],"catalogVideoId":"MIR-01:v4","sha256":"b864efd8bfa0051c09c8bf17ab516b26c45df9888c72fbef1d07f16bb3d24752","src":"/images/holistic-house/my-coach-motion/reaction-v4/mir-01-reaction-v4.mp4"},
  {"videoId":"mira:MIR-02:v8","coach":"mira","group":"primary","emotionIds":["E02"],"catalogVideoId":"MIR-02:v8","sha256":"32fcab74c24607975398669764f84fd674751be2f0c175698765cec6d58586c4","src":"/images/holistic-house/my-coach-motion/reaction-v8/mir-02-exact-v8.mp4"},
  {"videoId":"samir:SAM-01:v4","coach":"genie","group":"primary","emotionIds":["E00"],"catalogVideoId":"SAM-01:v4","sha256":"8f492fb262fb4c099dd100040f8305e6a2e54a7a9da422f1c042b856f8dd67c4","src":"/images/holistic-house/my-coach-motion/reaction-v4/sam-01-reaction-v4.mp4"},
  {"videoId":"samir:SAM-02:v4","coach":"genie","group":"primary","emotionIds":["E03","E05"],"catalogVideoId":"SAM-02:v4","sha256":"505d3e08ac264b64ccd34168bc876312262a53075a83c7e41f32c0a92fb21088","src":"/images/holistic-house/my-coach-motion/reaction-v4/sam-02-reaction-v4.mp4"},
  {"videoId":"samir:SAM-03B:v5","coach":"genie","group":"primary","emotionIds":["E06"],"catalogVideoId":"SAM-03B:v5","sha256":"b081b19a049420d137bb27013cc580495842b870bd46d7db28ad11a74b54ec40","src":"/images/holistic-house/my-coach-motion/reaction-v4/sam-03b-reaction-v5.mp4"},
  {"videoId":"harry:HAR-01:v4","coach":"harry","group":"primary","emotionIds":["E05"],"catalogVideoId":"HAR-01:v4","sha256":"b8ae194f79980a0b547a36da0fe7e11da5f4c8142b96b651d9cac82817089672","src":"/images/holistic-house/my-coach-motion/reaction-v4/har-01-reaction-v4.mp4"},
  {"videoId":"harry:HAR-02:v4","coach":"harry","group":"primary","emotionIds":["E06"],"catalogVideoId":"HAR-02:v4","sha256":"244710c91d780e4716601d87f3fc132c547ae34c881e94fc5581a1757ef1a523","src":"/images/holistic-house/my-coach-motion/reaction-v4/har-02-reaction-v4.mp4"},
  {"videoId":"harry:HAR-03B:v5","coach":"harry","group":"primary","emotionIds":["E07"],"catalogVideoId":"HAR-03B:v5","sha256":"e2294afcf4eea2e1f27c8517a1b9060f958130b4846cb0af5688814faaf5e782","src":"/images/holistic-house/my-coach-motion/reaction-v4/har-03b-reaction-v5.mp4"},
  {"videoId":"harry:Attentive-Calm:original","coach":"harry","group":"primary","emotionIds":["E03","E00"],"catalogVideoId":null,"sha256":"48df31118d74cb202dc988e1c44cb4173bf84b9bbb04df6284583daf87d6dfe6","src":null},
  {"videoId":"merlin:MER-01:v8","coach":"merlin","group":"primary","emotionIds":["E01"],"catalogVideoId":"MER-01:v8","sha256":"63cb9ef1c4d6ac36a5faca24a2c21cd0ece45961dcc758012691c6b8cd0ae921","src":"/images/holistic-house/my-coach-motion/reaction-v8/mer-01-exact-v8.mp4"},
  {"videoId":"merlin:MER-N02:v8","coach":"merlin","group":"primary","emotionIds":["E07"],"catalogVideoId":"MER-N02:v8","sha256":"f9c2f026e42278c861f11cbc198824c6782c3d5b63dca8a47b02125f965c1324","src":"/images/holistic-house/my-coach-motion/reaction-v8/mer-n02-exact-v8.mp4"},
  {"videoId":"merlin:MER-A01:v4","coach":"merlin","group":"alternate","emotionIds":["E00","E05"],"catalogVideoId":"MER-A01:v4","sha256":"4f794c7bfbe5e5dd7794ecf2a6be06e291425141f9b79f6708bd8396f5cd314f","src":"/images/holistic-house/my-coach-motion/reaction-v4/mer-a01-reaction-v4.mp4"},
  {"videoId":"alex:ALX-01:v4","coach":"alex","group":"primary","emotionIds":["E00"],"catalogVideoId":"ALX-01:v4","sha256":"32c24d52335509c217a12e9511f0de7aef8fc34cb24db7fc4bb3501c35c66f19","src":"/images/holistic-house/my-coach-motion/reaction-v4/alx-01-reaction-v4.mp4"},
  {"videoId":"alex:ALX-02:v9","coach":"alex","group":"primary","emotionIds":["E02"],"catalogVideoId":"ALX-02:v9","sha256":"841e6639501b09f178d33252835b670679a84ab13df01bc6fe52cec9f3f5ff2c","src":"/images/holistic-house/my-coach-motion/reaction-v8/alx-02-exact-v9.mp4"},
  {"videoId":"alex:ALX-02:v4","coach":"alex","group":"primary","emotionIds":["E04","E07"],"catalogVideoId":"ALX-02:v4","sha256":"a7905cf92c81a92902e349920dc261c74cd9e88f617f7b1d2f42b0b14277375c","src":"/images/holistic-house/my-coach-motion/reaction-v4/alx-02-reaction-v4.mp4"},
  {"videoId":"alex:ALX-A01:v4","coach":"alex","group":"alternate","emotionIds":["E05"],"catalogVideoId":"ALX-A01:v4","sha256":"af2805c07b425f096634b33e1ee6dda9774fec2cadd5ccfdf579fbf33f220c44","src":"/images/holistic-house/my-coach-motion/reaction-v4/alx-a01-reaction-v4.mp4"},
  {"videoId":"alex:ALX-A02:v4","coach":"alex","group":"alternate","emotionIds":["E06"],"catalogVideoId":"ALX-A02:v4","sha256":"06d605eae9202b7a3e3cd466037089105f2dd1162424a859ec9858ddd941751f","src":"/images/holistic-house/my-coach-motion/reaction-v4/alx-a02-reaction-v4.mp4"},
  {"videoId":"max:MAX-01:v4","coach":"max","group":"primary","emotionIds":["E00"],"catalogVideoId":"MAX-01:v4","sha256":"b7026b3673b0ea7e12b83cd63a8c4ec1035f26da7d8f884af112dfa8abecc289","src":"/images/holistic-house/my-coach-motion/reaction-v4/max-01-reaction-v4.mp4"},
  {"videoId":"max:MAX-02:v4","coach":"max","group":"primary","emotionIds":["E05"],"catalogVideoId":"MAX-02:v4","sha256":"55aa5837f4b57f42212c7a0b41a6794450b23ae48f39e1d06794baa64452adf3","src":"/images/holistic-house/my-coach-motion/reaction-v4/max-02-reaction-v4.mp4"},
  {"videoId":"max:Same-Max:original","coach":"max","group":"alternate","emotionIds":["E06"],"catalogVideoId":null,"sha256":"a8f6ca8bd2bd878bc5b2e448d5ca3def1e7613ceaf624ccfce58b3789d4a2e15","src":null},
  {"videoId":"max:MAX-A02:v9","coach":"max","group":"alternate","emotionIds":["E03"],"catalogVideoId":null,"sha256":"7e968991dc1ef7e1fbc670497123e39e5b410a7437913a45444e23739aeb0054","src":null},
  {"videoId":"max:MAX-A02:v4","coach":"max","group":"alternate","emotionIds":["E04"],"catalogVideoId":"MAX-A02:v4","sha256":"a368c2787cfca4f774324cb506889ac2149e45058429afeabcc4911d84b13633","src":"/images/holistic-house/my-coach-motion/reaction-v4/max-a02-reaction-v4.mp4"},
  {"videoId":"sofia:SOF-02:v4","coach":"sofia","group":"primary","emotionIds":["E04"],"catalogVideoId":"SOF-02:v4","sha256":"36d3b1f0b688b5bc1b69e3573ede9805a9fbf26568aa56f7d203816f2ed1de35","src":"/images/holistic-house/my-coach-motion/reaction-v4/sof-02-reaction-v4.mp4"},
  {"videoId":"sofia:SOF-A01:v4","coach":"sofia","group":"alternate","emotionIds":["E04","E06"],"catalogVideoId":"SOF-A01:v4","sha256":"d89d7a93281c0395e218c87f8f880d55f5bb5916e2e571765623e3d36ebd3d79","src":"/images/holistic-house/my-coach-motion/reaction-v4/sof-a01-reaction-v4.mp4"},
  {"videoId":"sofia:Anchor-Listening-ALT:original","coach":"sofia","group":"alternate","emotionIds":["E04"],"catalogVideoId":null,"sha256":null,"src":null},
  {"videoId":"sofia:SOF-A02:v4","coach":"sofia","group":"alternate","emotionIds":["E06"],"catalogVideoId":"SOF-A02:v4","sha256":"27efbfad4f93cd8a36863a21aefdc5474c0b70e76b891d8cba558a9b066617bd","src":"/images/holistic-house/my-coach-motion/reaction-v4/sof-a02-reaction-v4.mp4"},
  {"videoId":"sofia:SOF-01:v4","coach":"sofia","group":"primary","emotionIds":["E02"],"catalogVideoId":"SOF-01:v4","sha256":"5986fab85aad4f13234dfeaea97f7469af2f09036067b80f5eecc51fb5b1ea91","src":"/images/holistic-house/my-coach-motion/reaction-v4/sof-01-reaction-v4.mp4"},
  {"videoId":"sofia:Return-B01:original","coach":"sofia","group":"alternate","emotionIds":["E00"],"catalogVideoId":null,"sha256":"9ce8c9e69f932f4fac82212492b97b2c835849d8f7071ce0144a32b9835a73fb","src":null}
].map(row=>Object.freeze({...row,emotionIds:Object.freeze(row.emotionIds)})))

const moments=new Set(['greeting','farewell','encouragement','understanding','closure'])
const bright=new Set(['E01','E06','E07'])
const identity=(row,block,media)=>row.coach===media.coach&&row.group===media.group&&
  row.sha256===block.sha256&&row.src===block.src&&
  row.catalogVideoId?.split(':')[0]===(block.roleId||block.id)&&
  block.anchorHash===media.anchorHash

// Historical camera groups already released by the owner may reuse their
// previously playable exact originals under the editorial emotion map.
// Do not promote an unused original, a remaster, or an unreviewed directed
// edge here: these must pass their separate explicit release admission.
export function chooseBoundLegacyReaction({media,intent,available,profile,used=[],previousId=null}={}){
  if(!media?.ownerOriginalsRestored||!profile||!intent||intent.kind==='hold'||intent.reason==='safety')return null
  const allowed=new Set(available||[])
  const historicallyPlayable=new Set(Object.values(profile).flat())
  const original=media.blocks.filter(b=>allowed.has(b.id)&&historicallyPlayable.has(b.id)&&coachApprovedOriginalEligible(b,media))
  const bound=original.flatMap(block=>{const row=OWNER_SELECTED_VIDEO_BINDINGS.find(row=>identity(row,block,media));return row?[{block,row}]:[]})
  const distress=intent.kind==='empathy'||intent.scene==='empathy'
  const requested=distress?'E05':INTENT_EMOTIONS[intent.kind]
  const safe=bound.filter(({row})=>!distress||!row?.emotionIds.some(e=>bright.has(e)))
  const turn=Number.isSafeInteger(intent.turnKey)&&intent.turnKey>=0?intent.turnKey:0
  const oneShot=moments.has(intent.kind)
  const key=oneShot?media.coach+':'+intent.kind+':'+(['greeting','farewell'].includes(intent.kind)?'session':turn):null
  const consumed=oneShot&&used.includes(key)
  // A one-shot farewell is consumed, not the active video session. Return to baseline.
  // Exact emotional match first. In particular do not use the old ALX-02
  // understanding take as the new ALX-02 interest take or HAR-03B as E06.
  let candidates=consumed||!requested?[]:safe.filter(({row})=>row?.emotionIds.includes(requested))
  let exact=candidates.length>0
  // Preserve the separate explicitly released greeting/farewell roles when
  // a matching emotional take has not been released. They are never distress fallback.
  if(!exact&&!consumed&&!distress&&['greeting','farewell'].includes(intent.kind)){
    candidates=safe.filter(({block})=>(profile[intent.kind]||[]).includes(block.id))
    exact=candidates.length>0
  }
  // Missing/unavailable emotion: use the historical same-camera neutral
  // presence, not arbitrary listening/speaking or a positive reaction.
  if(!candidates.length)candidates=safe.filter(({block})=>(profile.presence||[]).includes(block.id))
  if(!candidates.length)return null
  const once=Boolean(exact&&oneShot&&!consumed)
  const index=candidates.findIndex(({block})=>block.id===previousId)
  const choice=candidates[once?turn%candidates.length:(index+1)%candidates.length]
  return {id:choice.block.id,once,key:once?key:null,matchedEmotion:exact}
}
