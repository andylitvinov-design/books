// Immutable editorial source evidence, 2026-12-07. Not public persona admission.
// Owner Drive PNG master and HeyGen delivered JPEG have separate byte identities.
export const CARMEN_REVIEW_ROOT='/images/holistic-house/my-coach-motion/carmen-review-v1/'
export const CARMEN_MASTER_PORTRAIT_SHA256='51f865d22f92d2ecaf2780027307478959765e6ba00a29e38b7153fbfdd3f2e5'
export const CARMEN_RECORDED_GREETINGS=Object.freeze(Object.fromEntries(Object.entries({
  "ru": {
    "voice": "Despina",
    "version": "v15",
    "objectKey": "v15/ru/carmen.mp3",
    "bytes": 250892,
    "sha256": "4d256dfab0be21369f402049e8ef37e1fe75a124d7371c1a685cced3349c11bf",
    "durationSeconds": 20.88,
    "meanDb": -18.6,
    "peakDb": -2,
    "status": "RECORDED_ARCHIVED_DECODED_REPLAY_IDENTICAL"
  },
  "en": {
    "voice": "Despina",
    "version": "v15",
    "objectKey": "v15/en/carmen.mp3",
    "bytes": 250316,
    "sha256": "c02077548bcdd841420026e47c4c65ab51c3a9e8b402d126bfefc38537f3d477",
    "durationSeconds": 20.83,
    "meanDb": -16.9,
    "peakDb": -1.9,
    "status": "RECORDED_ARCHIVED_DECODED_REPLAY_IDENTICAL"
  }
}).map(([locale,row])=>[locale,Object.freeze(row)])))
export const CARMEN_REVIEW_MEDIA=Object.freeze([
  {
    "id": "anchor",
    "kind": "image",
    "assetId": "c48f20d03ea94e9aa45592ae527587ea",
    "file": "carmen-anchor.jpg",
    "mime": "image/jpeg",
    "size": 238227,
    "sha256": "1fb7026047fa640f2a96ccad0810dae547fd00536a17da26e66121401cf783c8",
    "width": 1254,
    "height": 1254
  },
  {
    "id": "listening",
    "kind": "video",
    "assetId": "5df432c700dd40709b3c0d9ec1052682",
    "sourceVideoId": "d74c5d1048a24bdeac1500cf16d53caf",
    "file": "carmen-listening-silent.mp4",
    "size": 5943622,
    "sha256": "7d3ceaa66ed835d90e36639e015354ca0888b65be72e98308ff61377330fc250",
    "width": 1080,
    "height": 1080,
    "frames": 243,
    "fps": 24,
    "durationSeconds": 10.125,
    "audioStreams": 0,
    "endpointMeanAbsoluteDifference": 1.842
  },
  {
    "id": "greeting",
    "kind": "video",
    "assetId": "cd85a4fa0d4543c69f20253643c3354a",
    "sourceVideoId": "62755c5741dc4ec499e0bba926b2be7d",
    "file": "carmen-greeting-silent.mp4",
    "size": 2909273,
    "sha256": "777d7c480de70eac9bc817c4a9c41f5ab29a563d50814522c426ef019c600df5",
    "width": 1080,
    "height": 1080,
    "frames": 124,
    "fps": 24,
    "durationSeconds": 5.166667,
    "audioStreams": 0,
    "endpointMeanAbsoluteDifference": 1.846
  }
].map(Object.freeze))
export const CARMEN_RELEASE_QA=Object.freeze({
 status:'TECHNICALLY_VERIFIED_ARTISTIC_AND_PUBLIC_ADMISSION_HOLD',
 date:'2026-12-07',recordedGreetingProvider:'gemini_tts_free',
 archivedGreetingsVerified:true,replayBytesIdentical:true,
 acousticVoiceAndNativeDictionReviewed:false,videoDecoded:true,
 audioTracksRemovedByVideoStreamCopy:true,videoHashesVerifiedAfterHeyGenAssetUpload:true,
 fiveLoopDecodeVerified:true,sampledClosedLipsReviewFps:8,sampledClosedLipsReviewPassed:true,
 fullSpeedVisualAndDeviceAcceptance:false,publicPersonaAdmission:false,
 rejectedSourceVideoId:'bcdff6030991430aa7083424e5545432',
})
export function carmenReviewSource(item){
 if(!CARMEN_REVIEW_MEDIA.includes(item))return null
 return item.kind==='image'
  ?'https://dynamic.heygen.ai/image/'+item.assetId+'/original.png'
  :'https://resource2.heygen.ai/video/'+item.assetId+'/original.mp4'
}
