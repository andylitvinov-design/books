// Optional local soundtrack, never sent to Gemini/Simli or a protocol record.
// Call from the existing unlocked AudioContext of the admitted New Year attempt.
import {NEW_YEAR_DREAM_RELEASE as RELEASE,newYearDreamMusicMode} from './new-year-dream-session.mjs'
// Pinned genuine acoustic performance; no synthetic substitute.
export const NEW_YEAR_DREAM_MUSIC=Object.freeze({"id":"c6781928-abc3-4921-9f03-6fc149eac567","asset":"/api/app/studio-music","title":"Chopin · Cello Sonata, Op. 65 — III. Largo","performer":"Christopher Harding (piano), Yeonjin Kim (cello)","sourcePage":"https://commons.wikimedia.org/wiki/File:Chopin_-_Cello_Sonata_in_G_minor,_Op._65_-_III._Largo_(Christopher_Harding,_Yeonjin_Kim).flac","license":"PDM-1.0","origin":"https://shervdixkaxurnaecioe.supabase.co","objectPath":"/storage/v1/object/sign/hh-studio-music-library/originals/c6781928-abc3-4921-9f03-6fc149eac567.mp3","bytes":5467026,"sha256":"34e753a3fc8960c12c9a326121de0024544f43e0d276348cdab242c8e093b185","durationSeconds":218.873,"profile":"dream-acoustic-largo-v2","fadeIn":6,"fadeOut":4,"duckSeconds":0.18,"restoreSeconds":3,"coachGain":0.06,"quietGain":0.16})

const MUSIC=NEW_YEAR_DREAM_MUSIC
async function matchesDreamDigest(bytes){
 const subtle=globalThis.crypto?.subtle;
 if(!subtle)return false;
 const digest=new Uint8Array(await subtle.digest('SHA-256',bytes));
 return Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')===MUSIC.sha256;
}
// Existing endpoint only admits published recordings or specifically selected
// source-verified previews. The fixed object, MIME, size and hash are pinned.
export async function loadDreamAcousticRecording({fetcher=globalThis.fetch,signal,verifySha256=matchesDreamDigest}={}){
 const receipt=await fetcher(MUSIC.asset,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',signal,
  headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'open',assetId:MUSIC.id})});
 if(!receipt?.ok)throw Error('DREAM_RECORDING_UNAVAILABLE');
 const data=await receipt.json();
 if(data?.id!==MUSIC.id||data.mime!=='audio/mpeg'||data.bytes!==MUSIC.bytes||
    !['technical_preview','published'].includes(data.reviewStage)||typeof data.url!=='string')throw Error('DREAM_RECORDING_RECEIPT_INVALID');
 const prefix=MUSIC.origin+MUSIC.objectPath+'?token=';
 if(!data.url.startsWith(prefix)||!(/^[A-Za-z0-9_.-]{16,4096}$/).test(data.url.slice(prefix.length)))throw Error('DREAM_RECORDING_URL_INVALID');
 if(signal?.aborted)throw Error('DREAM_RECORDING_CANCELLED');
 const response=await fetcher(data.url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal});
 if(!response?.ok||String(response.headers?.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='audio/mpeg'||
    Number(response.headers?.get('content-length'))!==MUSIC.bytes)throw Error('DREAM_RECORDING_BYTES_INVALID');
 const bytes=await response.arrayBuffer();
 if(signal?.aborted||bytes.byteLength!==MUSIC.bytes||!await verifySha256(bytes)||signal?.aborted)throw Error('DREAM_RECORDING_BYTES_INVALID');
 return bytes;
}
export function createNewYearDreamMusic({context,sessionId,release,fetcher=globalThis.fetch,enabled=false,runtime='private-voice',createAbortController=()=>new AbortController(),loadRecording=loadDreamAcousticRecording}={}) {
 // Accept only the admitted private runtime's own verified stage snapshot.
 // Never infer a transition or consent from model speech or elapsed time.
 if(!context||typeof context.createGain!=="function"||typeof context.createBufferSource!=="function"||
    typeof context.decodeAudioData!=="function"||typeof sessionId!=="string"||!sessionId||
    release!==RELEASE||!['private-voice','local-guided'].includes(runtime)||typeof fetcher!=="function"||typeof loadRecording!=="function")return null;
 let abort;
 try{abort=createAbortController()}catch{return null}
 let buffer=null,loading=null,failed=false,disposed=false,source=null,gain=null,envelope=null;
 let stage=null,activity="waiting",wanted=Boolean(enabled),muted=false,closing=false;
 const tails=new Set(),ramps=new WeakMap();
 function cut(node,at) {
  try{node.source.stop(at)}catch{}
  if(at===0){try{node.source.disconnect()}catch{}try{node.gain.disconnect()}catch{}try{node.envelope?.disconnect()}catch{}}
 }
 function halt() {
  if(source){cut({source,gain,envelope},0);source=null;gain=null;envelope=null;}
  for(const node of tails)cut(node,0);
  tails.clear();
 }
 // Two independent gains: speech ducking must not cancel the soft-entry
 // envelope. Use the scheduled interpolation rather than AudioParam.value
 // on Safari, where value may reflect a stale target during automation.
 function ramp(node,target,seconds) {
  if(!node)return;
  const p=node.gain,now=context.currentTime,prior=ramps.get(p);
  if(prior?.to===target)return;
  const from=prior?prior.from+(prior.to-prior.from)*Math.max(0,Math.min(1,(now-prior.start)/(prior.end-prior.start))):p.value;
  p.cancelScheduledValues(now);p.setValueAtTime(from,now);
  p.linearRampToValueAtTime(target,now+seconds);
  ramps.set(p,{from,to:target,start:now,end:now+seconds});
 }
 function target() {
  if(muted||!wanted||activity==="waiting"||activity==="client")return 0;
  return activity==="coach"?MUSIC.coachGain:activity==="quiet"?MUSIC.quietGain:0;
 }
 function eligible() {
  return !disposed&&!failed&&!closing&&wanted&&!muted&&stage!==null&&
   newYearDreamMusicMode(stage)==="ambient"&&context.state==="running";
 }
 function reconcile(seconds=MUSIC.restoreSeconds) {
  if(closing)return;
  if(!eligible()){halt();return}
  const volume=target();
  if(!source&&volume===0)return;
  if(!buffer){void prepare();return}
  if(!source) {
   try{
    gain=context.createGain();envelope=context.createGain();source=context.createBufferSource();
    gain.gain.value=volume;envelope.gain.value=0;
    gain.connect(envelope);envelope.connect(context.destination);
    source.buffer=buffer;source.loop=true;source.connect(gain);
    source.start();
    ramp(envelope,1,MUSIC.fadeIn);
   }catch{failed=true;halt();try{gain?.disconnect()}catch{}try{envelope?.disconnect()}catch{}gain=null;envelope=null}
  }else{
   try{ramp(gain,volume,seconds)}catch{failed=true;halt()}
  }
 }
 function prepare() {
  if(disposed||failed||!wanted||closing)return Promise.resolve(false);
  if(buffer)return Promise.resolve(true);
  if(loading)return loading;
  loading=Promise.resolve().then(async()=>{
   try{
    const bytes=await loadRecording({fetcher,signal:abort.signal});
    if(disposed||bytes?.byteLength!==MUSIC.bytes)return false;
    const decoded=await context.decodeAudioData(bytes);
    if(disposed||!Number.isFinite(decoded?.duration)||Math.abs(decoded.duration-MUSIC.durationSeconds)>1.5)return false;
    buffer=decoded;
    reconcile();
    return !failed;
   }catch{return false}
  }).then(ok=>{if(!ok&&!disposed)failed=true;return ok});
  return loading;
 }
 function exitPractice() {
  stage=null;
  if(closing)return;
  closing=true;
  if(!source)return;
  try{
   ramp(envelope,0,MUSIC.fadeOut);
   const tail={source,gain,envelope};
   tails.add(tail);
   source.onended=()=>{tails.delete(tail);try{tail.source.disconnect()}catch{}try{tail.gain.disconnect()}catch{}try{tail.envelope.disconnect()}catch{}};
   source.stop(context.currentTime+MUSIC.fadeOut+.02);
   source=null;gain=null;envelope=null;
  }catch{halt()}
 }
 function updateStage(snapshot) {
  if(disposed)return;
  if(snapshot?.sessionId!==sessionId||snapshot?.release!==release||
     (runtime==='private-voice'?snapshot.authorizedPrivate!==true:snapshot.localGuided!==true)||snapshot.active!==true||snapshot.practiceConsent!==true||snapshot.safe!==true){
   if(stage!==null||closing){closing=true}
   stage=null;activity="waiting";halt();return;
  }
  if(closing)return;
  const mode=newYearDreamMusicMode(snapshot.stageId);
  if(mode==="fade-out"){exitPractice();return}
  if(mode!=="ambient"){if(stage!==null)closing=true;stage=null;activity="waiting";halt();return}
  stage=snapshot.stageId;
  reconcile();
 }
 function setActivity(next) {
  if(disposed)return;
  if(!["coach","quiet","client","waiting"].includes(next))next="waiting";
  activity=next;
  if(closing){if(next==="client"||next==="waiting")halt();return}
  reconcile(next==="coach"||next==="client"||next==="waiting"?MUSIC.duckSeconds:MUSIC.restoreSeconds);
 }
 // A reconnect needs a fresh controller and fresh verified practice consent.
 function pause(){closing=true;stage=null;activity="waiting";halt();}
 function setEnabled(value){wanted=value===true;if(!wanted)halt();else reconcile();}
 function setMuted(value){muted=value===true;if(muted)halt();else reconcile();}
 function dispose(){if(disposed)return;disposed=true;try{abort.abort()}catch{}pause();buffer=null;}
 return Object.freeze({prepare,updateStage,setActivity,setEnabled,setMuted,pause,dispose});
}
