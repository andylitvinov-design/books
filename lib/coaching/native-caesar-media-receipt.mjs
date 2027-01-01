// Owner-only, in-memory timing receipt. No session ID, transcript, PCM,
// provider payload, wall-clock time or credential may enter this object.
const STAGES=new Set(['sdk','token','transport','frame','geminiScheduled','simliSent','simliSpeaking'])
const FAILURES=new Set(['SIMLI_SDK_TIMEOUT','SIMLI_ADMISSION_TIMEOUT','SIMLI_FIRST_FRAME_TIMEOUT','SIMLI_MUTE_LOCK_UNAVAILABLE','SIMLI_TRANSPORT_CLOSED','SIMLI_PCM_CLOCK','SIMLI_PCM_SCOPE_LOST','SIMLI_PCM_QUEUE','SIMLI_PCM_SEND_FAILED','VIDEO_FRAME_UNAVAILABLE','RATE_LIMITED','OWNER_VOICE_WINDOW_REQUIRED','ACCESS_DENIED','FREE_PILOT_DISABLED','AVATAR_UNAVAILABLE'])
export function createNativeCaesarMediaReceipt({now=()=>performance.now(),onChange=()=>{}}={}){
 const began=now(),timings={}
 let stopped=false,invalidated=false,recovering=false
 const emit=(status,extra={})=>{
  try{onChange(Object.freeze({...timings,status,...extra}))}catch{}
 }
 const mark=(stage,at=now())=>{
  if(stopped||!STAGES.has(stage)||Object.hasOwn(timings,stage))return
  const ms=Math.round(at-began)
  if(!Number.isFinite(ms)||ms<0||ms>180000)return
  if(stage==='simliSpeaking'&&(invalidated||!Object.hasOwn(timings,'simliSent')))return
  timings[stage]=ms
  emit(recovering?'recovering':Object.hasOwn(timings,'frame')?'live':'connecting')
 }
 emit('connecting')
 return {
  mark,
  // A past first frame is not proof of current motion. Only the existing
  // decoded-frame watchdog may enter or leave this recovery phase.
  setRecovering(value){
   if(stopped||!Object.hasOwn(timings,'frame')||typeof value!=='boolean'||recovering===value)return
   recovering=value
   emit(recovering?'recovering':'live')
  },
  scheduled(start,ctx){
   if(!Number.isFinite(start)||!Number.isFinite(ctx?.currentTime)||ctx.state!=='running')return
   const delay=start-ctx.currentTime
   if(delay<-.25||delay>2.6)return
   mark('geminiScheduled',now()+delay*1000)
  },
  clear(){if(!Object.hasOwn(timings,'simliSpeaking')&&Object.hasOwn(timings,'geminiScheduled'))invalidated=true},
  finish(status,reason){
   if(stopped)return
   stopped=true
   // A local stop is not a provider-confirmed close.
   emit(status==='failed'?'failed':'stopped',{...(status==='failed'?{reason:FAILURES.has(reason)?reason:'AVATAR_UNAVAILABLE'}:{})})
  }
 }
}
