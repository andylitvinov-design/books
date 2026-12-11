// Session-owned local playback of the existing original Holistic House score.
// No external provider, microphone mix or separate clock; a failed asset must
// never block the Director or its next spoken instruction.
export const NATIVE_PRACTICE_MUSIC_URL='/audio/holistic-house-soft-melody-gentle-waves-96s.wav'
export function createNativePracticeMusic(context,{fetcher=(...args)=>fetch(...args)}={}){
 let disposed=false,wanted=false,loading=false,failed=false,buffer=null,source=null,gain=null,offset=0,startedAt=0
 const controller=new AbortController()
 function stop(){
  if(!source)return
  if(buffer?.duration>0)offset=(offset+Math.max(0,context.currentTime-startedAt))%buffer.duration
  const old=source,oldGain=gain;source=null;gain=null
  try{old.stop()}catch{}
  try{old.disconnect()}catch{}
  try{oldGain?.disconnect()}catch{}
 }
 function play(){
  if(disposed||failed||!wanted||!buffer||source||context.state!=='running')return
  try{
   const node=context.createBufferSource(),volume=context.createGain()
   source=node;gain=volume;node.buffer=buffer;node.loop=true
   // The original score is already quiet. Web Audio gain works independently
   // of iOS HTML audio volume; coach and microphone are not routed through it.
   volume.gain.value=0.16
   node.connect(volume);volume.connect(context.destination)
   startedAt=context.currentTime;node.start(0,offset)
  }catch{stop();failed=true}
 }
 async function prepare(){
  if(disposed||failed||buffer||loading)return
  loading=true
  try{
   const res=await fetcher(NATIVE_PRACTICE_MUSIC_URL,{signal:controller.signal,credentials:'same-origin'})
   if(!res.ok)throw Error('PRACTICE_MUSIC_UNAVAILABLE')
   const bytes=await res.arrayBuffer()
   if(disposed)return
   const decoded=await context.decodeAudioData(bytes)
   if(disposed)return
   if(!Number.isFinite(decoded.duration)||decoded.duration<=0)throw Error('PRACTICE_MUSIC_INVALID')
   buffer=decoded;play()
  }catch{if(!disposed)failed=true}
  finally{loading=false}
 }
 function sync(quiet,authorized){
  if(disposed)return
  wanted=quiet===true&&authorized===true
  if(!wanted){stop();if(!authorized)offset=0}
  if(authorized===true&&!buffer&&!failed)void prepare()
  if(wanted)play()
 }
 function dispose(){
  if(disposed)return
  disposed=true;wanted=false;controller.abort();stop();buffer=null
 }
 return {sync,dispose,isPlaying:()=>source!==null}
}
