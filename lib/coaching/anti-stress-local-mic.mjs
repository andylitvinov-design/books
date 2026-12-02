// Local-only, fail-closed microphone adapter for public, nonclinical
// relaxation practice. Raw audio and transcripts never leave this module.
// An intent is editorial navigation, not a claim about a person's condition.
const LANGS=Object.freeze({en:'en-US',ru:'ru-RU'})
export function publicRelaxationSpeechIntent(locale,value){
 if(!Object.hasOwn(LANGS,locale)||typeof value!=='string'||value.length>240)return null
 const text=value.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\s]/gu,' ').replace(/\s+/g,' ').trim()
 if(!text)return null
 if(locale==='ru'){
  if(/(?:^| )(?:стоп|остановись|остановите|хватит|закончим|заверши|прекрати|достаточно)(?: |$)/u.test(text))return 'stop'
  if(/(?:^| )(?:проще|попроще|понятнее|простыми словами)(?: |$)/u.test(text))return 'simpler'
  if(/(?:^| )(?:пример|примеры|например)(?: |$)/u.test(text))return 'example'
  if(/(?:^| )(?:дальше|продолжим|продолжай|следующий шаг|что потом|что теперь)(?: |$)/u.test(text))return 'next'
  if(/(?:^| )(?:объясни|объясните|расскажи|расскажите|покажи|покажите|как делать|как выполнять|как начать|что такое|в чем смысл)(?: |$)/u.test(text))return 'explain'
 }else{
  if(/\b(?:stop|end|finish|enough|quit)\b/u.test(text))return 'stop'
  if(/\b(?:simpler|simplify|more simply|plain language)\b/u.test(text))return 'simpler'
  if(/\b(?:example|examples|for instance)\b/u.test(text))return 'example'
  if(/\b(?:continue|next step|what next|what now|go on|next)\b/u.test(text))return 'next'
  if(/\b(?:explain|describe|show me|how to|how do|how should|what is|what does)\b/u.test(text))return 'explain'
 }
 return null
}
function localConstructor(environment){
 const R=environment?.SpeechRecognition
 return typeof R==='function'&&typeof R.available==='function'&&R.prototype&&'processLocally' in R.prototype?R:null
}
export async function localRelaxationMicAvailable(locale,environment=globalThis){
 const R=localConstructor(environment),lang=LANGS[locale]
 if(!R||!lang)return false
 try{return await R.available({langs:[lang],processLocally:true,quality:'command'})==='available'}catch{return false}
}
// Only the neutral intent enum crosses this adapter's boundary. No
// webkitSpeechRecognition/cloud fallback, recording, storage or telemetry.
export function startLocalRelaxationMic(locale,{environment=globalThis,onIntent,onError}={}){
 const R=localConstructor(environment),lang=LANGS[locale]
 if(!R||!lang||typeof onIntent!=='function')throw Error('LOCAL_MIC_UNAVAILABLE')
 const recognition=new R()
 recognition.processLocally=true
 if(recognition.processLocally!==true)throw Error('LOCAL_MIC_UNAVAILABLE')
 recognition.lang=lang
 recognition.continuous=false
 recognition.interimResults=false
 recognition.maxAlternatives=1
 let closed=false,finalIntent=null,finalSeen=false
 const detach=()=>{recognition.onresult=null;recognition.onend=null;recognition.onerror=null}
 recognition.onresult=event=>{
  if(closed)return
  // Never submit an interim hypothesis or a fragment of an unfinished turn.
  let final=''
  for(let i=event.resultIndex??0;i<event.results.length;i++){
   const result=event.results[i]
   if(!result?.isFinal)return
   final+=' '+String(result[0]?.transcript??'')
  }
  finalSeen=Boolean(final.trim())
  finalIntent=finalSeen?publicRelaxationSpeechIntent(locale,final):null
 }
 recognition.onerror=()=>{
  if(closed)return
  closed=true;detach()
  try{recognition.abort()}catch{}
  onError?.('LOCAL_MIC_UNAVAILABLE')
 }
 recognition.onend=()=>{
  if(closed)return
  closed=true;detach();onIntent(finalSeen?finalIntent:null)
 }
 try{recognition.start()}catch(error){closed=true;detach();throw error}
 return ()=>{if(!closed){closed=true;detach();try{recognition.abort()}catch{}}}
}
