import {parseTensionRating} from './relax-tension-rating.mjs'
// Never fall back to network dictation for this private self-rating.
export function localTensionRecognition(windowLike=globalThis){
 const Speech=windowLike.SpeechRecognition
 return typeof Speech==='function'&&typeof Speech.available==='function'&&'processLocally' in Speech.prototype?Speech:null
}
let activeRecognition=null
export async function choosePrivateTensionVoice({Speech,locale,current,onDraft,onState,signal}){
 const lang={ru:'ru-RU',en:'en-US'}[locale]
 const inScope=()=>{try{return !signal?.aborted&&typeof current==='function'&&current()===true}catch{return false}}
 const notify=state=>{if(!inScope())return false;try{onState?.(state);return true}catch{return false}}
 if(!inScope())return null
 if(!lang||!Speech){notify('unavailable');return null}
 if(activeRecognition){notify('unavailable');return null}
 const reservation={}
 activeRecognition=reservation
 let recognition,finished=false,timer
 const release=()=>{
  if(finished)return false
  finished=true;clearTimeout(timer)
  signal?.removeEventListener('abort',onAbort)
  // Release capture before invoking a UI callback. Native abort may fire onend
  // synchronously; finished fences those events and any subsequent result.
  try{recognition?.abort()}catch{}
  if(activeRecognition===reservation)activeRecognition=null
  return true
 }
 const finish=state=>{if(release())notify(state)}
 const onAbort=()=>finish('idle')
 signal?.addEventListener('abort',onAbort,{once:true})
 try{
  if(signal?.aborted){finish('idle');return null}
  timer=setTimeout(()=>finish('retry'),8000)
  if(await Speech.available({langs:[lang],processLocally:true})!=='available'||finished||!inScope()){
   finish('unavailable');return null
  }
  recognition=new Speech()
  recognition.lang=lang
  recognition.processLocally=true
  if(recognition.processLocally!==true){finish('unavailable');return null}
  recognition.continuous=false
  recognition.interimResults=false
  recognition.maxAlternatives=1
  recognition.onresult=event=>{
   if(finished)return
   let value
   try{
    // Only a single final local utterance is a measurement. Do not derive
    // a score from one segment of a split or contradictory recognition result.
    const rows=event?.results
    if(rows?.length!==1||event.resultIndex!==0){finish('retry');return}
    const row=rows[0]
    // The native event contract includes the actual alternative count and a
    // Boolean finality flag. If a malformed event has more alternatives
    // than requested, never select its first guess from a competing result.
    if(row?.length!==1||typeof row.isFinal!=='boolean'){finish('retry');return}
    if(row.isFinal===false)return
    value=parseTensionRating(row[0]?.transcript,locale)
   }catch{finish('retry');return}
   if(!inScope()||value===null){finish('retry');return}
   if(!release()||!inScope())return
   try{onDraft(value)}catch{notify('retry');return}
   notify('confirm')
  }
  recognition.onerror=()=>finish('unavailable')
  recognition.onend=()=>finish('retry')
  clearTimeout(timer)
  timer=setTimeout(()=>finish('retry'),8000)
  if(!notify('listening')||finished||!inScope()){finish('idle');return null}
  recognition.start()
  return ()=>finish('idle')
 }catch{finish('unavailable');return null}
}
