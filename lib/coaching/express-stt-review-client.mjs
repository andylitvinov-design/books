// Optional, in-memory, review-only capture from the existing sent PCM stream.
// No second mic, no persistence, no automatic retry or provider switch.
// Independent text never changes protocol rows, model input or course credit.
import {createSpeechReviewBuffer,speechReviewWav} from './coach-speech-review.mjs'
const normalize=text=>typeof text==='string'?text.normalize('NFKC').toLowerCase().replace(/[.,!…:;]+/gu,' ').replace(/\s+/gu,' ').trim():''
export function compareExpressReview(native,independent){
 if(typeof independent!=='string'||!independent.trim()||independent.length>1200)return {kind:'unavailable'}
 if(!normalize(native))return {kind:'candidate',text:independent.trim()}
 if(normalize(native)===normalize(independent))return {kind:'match'}
 return {kind:'different',text:independent.trim()}
}
export function createExpressReviewCapture({grant,notify,fetcher=globalThis.fetch,now=Date.now}={}){
 if(grant?.model!=='whisper-large-v3'||typeof grant.ticket!=='string'||!Number.isSafeInteger(grant.expiresAtMs)||typeof notify!=='function')return null
 const buffer=createSpeechReviewBuffer()
 let frozen=false,clip=null,requests=0,controller=null,generation=0,voiced=false
 function discard(){
  generation++;controller?.abort();controller=null;buffer.clear();clip=null;frozen=false;voiced=false
 }
 function reset(){discard();notify(null)}
 function append(pcm,speech){
  if(now()>=grant.expiresAtMs||requests>=6||frozen)return
  if(speech&&!voiced){
   generation++;controller?.abort();controller=null;voiced=true;notify(null)
  }
  buffer.append(pcm,speech,now())
 }
 function freeze(){
  if(frozen)return
  frozen=true;clip=voiced?buffer.takeClip(now()):null
  buffer.clear()
 }
 async function complete(rows,humanSpeech){
  if(!frozen)freeze()
  const sample=clip;clip=null;frozen=false;voiced=false;buffer.clear()
  if(!humanSpeech||!sample||requests>=6||now()>=grant.expiresAtMs)return
  controller?.abort();const own=new AbortController();controller=own
  const epoch=++generation;requests++
  const native=rows?.find?.(row=>row.role==='client'&&!row.rejected)?.text||''
  const timer=setTimeout(()=>own.abort(),7500)
  notify({kind:'checking'})
  try{
   const body=speechReviewWav(sample.parts)
   const response=await fetcher('/api/coaching/express-speech-review',{method:'POST',credentials:'same-origin',cache:'no-store',signal:own.signal,
    headers:{'Content-Type':'audio/wav','x-hh-express-review-ticket':grant.ticket,'x-hh-express-review-consent':'neutral-owner-practice'},body})
   if(!response.ok)throw Error('REVIEW_UNAVAILABLE')
   const data=await response.json()
   if(data?.model!=='whisper-large-v3'||data.candidateOnly!==true)throw Error('REVIEW_UNAVAILABLE')
   if(epoch===generation&&!own.signal.aborted&&now()<grant.expiresAtMs)notify(compareExpressReview(native,data.text))
  }catch{if(epoch===generation&&!own.signal.aborted)notify({kind:'unavailable'})}
  finally{clearTimeout(timer);if(controller===own){controller=null;if(own.signal.aborted&&epoch===generation)notify({kind:'unavailable'})}}
 }
 return {append,freeze,complete,reset}
}
