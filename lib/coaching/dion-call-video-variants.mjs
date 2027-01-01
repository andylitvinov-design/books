// Local release manifest. Populate only with approved, decoded, silent clips,
// shipped atomically with their content-addressed source and thumbnail.
export const DION_CALL_VIDEO_RELEASES=Object.freeze([
 {
  "style": "seated",
  "id": "dion-listening",
  "width": 630,
  "height": 840,
  "duration": 10,
  "approved": true,
  "sha256": "8536577727731ba67d63c8f9bc3b962d04a01d5611e0e4129245bb0cd584469a",
  "posterSha256": "b6429de1fa682bb29b7f193aaf98b943cdb50d30274fc03a10de79855f3a26ff",
  "src": "/images/holistic-house/my-coach-motion/dion-listening-85365777-v1.mp4",
  "poster": "/images/holistic-house/my-coach-motion/dion-listening-85365777-v1.webp"
 },
 {
  "style": "standing",
  "id": "dion-standing",
  "width": 600,
  "height": 900,
  "duration": 383/24,
  "approved": true,
  "sha256": "7fafc0da5cc4fd86ba9985a7475def92f68a2eb183a2c7f3c20fa0db911877d3",
  "posterSha256": "b714deed1b1f9920e9348979b3c9c6e6ab1ca46e48ed29681ed13ae176f4d0d0",
  "src": "/images/holistic-house/my-coach-motion/dion-standing-7fafc0da-v1.mp4",
  "poster": "/images/holistic-house/my-coach-motion/dion-standing-7fafc0da-v1.webp"
 }
].map(Object.freeze))
const SHAS=/^[0-9a-f]{64}$/
const ROOT='/images/holistic-house/my-coach-motion/'
const EXPECTED=Object.freeze({seated:{stem:'dion-listening',width:630,height:840,duration:240/24},standing:{stem:'dion-standing',width:600,height:900,duration:383/24}})
export function dionCallVideoOptions(personaId,releases=DION_CALL_VIDEO_RELEASES){
 if(personaId!=='dion'||!Array.isArray(releases)||releases.length!==2)return []
 const clips=['seated','standing'].map(style=>{
  const item=releases.find(entry=>entry?.style===style)
  const expected=EXPECTED[style]
  if(!item||item.approved!==true||!SHAS.test(item.sha256)||!SHAS.test(item.posterSha256)||
      item.width!==expected.width||item.height!==expected.height||item.duration!==expected.duration||
      item.id!==expected.stem||item.src!==ROOT+expected.stem+'-'+item.sha256.slice(0,8)+'-v1.mp4'||
      item.poster!==ROOT+expected.stem+'-'+item.sha256.slice(0,8)+'-v1.webp')return null
  return item
 })
 return clips.every(Boolean)?clips:[]
}
export function dionCallVideoChoice(options,selected){
 return options.find(option=>option.style===selected)||options[0]||null
}

// The longer, explicitly approved standing loop is not a reaction clip.
// Only its own exact release descriptor may exceed the shared reaction limit.
export function dionStandingVideoMetadataMatches(clip,video){
 const approved=dionCallVideoOptions('dion').find(item=>item.style==='standing')
 return Boolean(approved&&clip===approved&&video&&video.videoWidth===approved.width&&video.videoHeight===approved.height&&Number.isFinite(video.duration)&&Math.abs(video.duration-approved.duration)<=1/24)
}
