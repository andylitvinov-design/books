// Measure only immutable, fixed editorial MP3s, never a session recording.
// No synthesis, storage write, provider request or microphone data.
import {coachIntroAudioPath} from '../personal-coaching/direct-coach-intro-audio.mjs'
const MAX_BYTES=1024*1024
const references=new Map()
export function greetingSpeechRms(samples,rate){
 if(!samples?.length||!Number.isFinite(rate)||rate<8000||rate>192000)return null
 const width=Math.round(rate*.025),energies=[]
 let peak=0
 for(let i=0;i+width<=samples.length;i+=width){
  let sum=0
  for(let j=i;j<i+width;j++){const v=samples[j];if(!Number.isFinite(v))return null;sum+=v*v}
  const rms=Math.sqrt(sum/width);energies.push(rms);peak=Math.max(peak,rms)
 }
 const active=energies.filter(v=>v>=Math.max(.012,peak*.12))
 if(active.length<8)return null
 const rms=Math.sqrt(active.reduce((sum,v)=>sum+v*v,0)/active.length)
 return rms>=.025&&rms<=.5?rms:null
}
export async function archivedCoachReferenceRms(context,personaId,locale,fetcher=globalThis.fetch){
 if(!['ru','en'].includes(locale)||!context?.decodeAudioData||typeof fetcher!=='function')return null
 const path=coachIntroAudioPath(personaId,locale)
 if(!path)return null
 if(references.has(path))return references.get(path)
 try{
  const response=await fetcher(path+'&archive=1',{credentials:'same-origin',cache:'force-cache',redirect:'error',signal:AbortSignal.timeout(5000)})
  if(!response.ok||!/^audio\/mpeg\b/i.test(response.headers.get('content-type')||''))return null
  const size=Number(response.headers.get('content-length'))
  if(!Number.isFinite(size)||size<=0||size>MAX_BYTES)return null
  const bytes=await response.arrayBuffer()
  if(bytes.byteLength!==size||bytes.byteLength>MAX_BYTES)return null
  const audio=await context.decodeAudioData(bytes)
  if(audio.numberOfChannels!==1||audio.duration>60)return null
  const rms=greetingSpeechRms(audio.getChannelData(0),audio.sampleRate)
  if(rms!==null)references.set(path,rms)
  return rms
 }catch{return null}
}
