import {parseTensionRating} from './relax-tension-rating.mjs'
// Never fall back to network dictation for this private self-rating.
export function localTensionRecognition(windowLike=globalThis){
 const Speech=windowLike.SpeechRecognition
 return typeof Speech==='function'&&typeof Speech.available==='function'&&'processLocally' in Speech.prototype?Speech:null
}
let activeRecognition=null
export async function choosePrivateTensionVoice({Speech,locale,current,onDraft,onState,signal}){
 const lang={ru:'ru-RU',en:'en-US'}[locale]
 if(signal?.aborted||typeof current!=='function'||!current())return null
 if(!lang||!Speech){onState?.('unavailable');return null}
 if(activeRecognition){onState?.('unavailable');return null}
 const reservation={}
 activeRecognition=reservation
 let recognition,finished=false,timer
 const finish=state=>{
  if(finished)return
  finished=true;clearTimeout(timer)
  signal?.removeEventListener('abort',onAbort)
  try{recognition?.abort()}catch{}
  if(activeRecognition===reservation)activeRecognition=null
  onState?.(state)
 }
 const onAbort=()=>finish('idle')
 signal?.addEventListener('abort',onAbort,{once:true})
 try{
  if(signal?.aborted){finish('idle');return null}
  timer=setTimeout(()=>finish('retry'),8000)
  if(await Speech.available({langs:[lang],processLocally:true})!=='available'||finished||!current()){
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
   const row=event.results?.[event.resultIndex??0]
   if(!row?.isFinal)return
   const value=parseTensionRating(row[0]?.transcript,locale)
   if(!current()||value===null){finish('retry');return}
   onDraft(value);finish('confirm')
  }
  recognition.onerror=()=>finish('unavailable')
  recognition.onend=()=>finish('retry')
  clearTimeout(timer)
  timer=setTimeout(()=>finish('retry'),8000)
  onState?.('listening')
  recognition.start()
  return ()=>finish('idle')
 }catch{finish('unavailable');return null}
}
