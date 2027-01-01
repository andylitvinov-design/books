// Optional local soundtrack, never sent to Gemini/Simli or a protocol record.
// Call from the existing unlocked AudioContext of the admitted New Year attempt.
import {NEW_YEAR_DREAM_RELEASE as RELEASE,newYearDreamMusicMode} from './new-year-dream-session.mjs'
// Only the exact, owner-reviewed meditation recording in the existing private
// music library. No runtime third-party hotlink or classical/generated fallback.
export const NEW_YEAR_DREAM_MUSIC=Object.freeze({
 registryTitle:'That-Zen-Moment-Kevin-MacLeod',
 title:'That Zen Moment',performer:'Kevin MacLeod (incompetech.com)',
 sourcePage:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2400001',
 license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
 asset:'/api/app/studio-music',origin:'https://shervdixkaxurnaecioe.supabase.co',
 durationSeconds:601.809,bytes:12038401,
 sha256:'d796b819607ebb2b9c04a5b5a838d0e167ed66b765ecacf9423fb6c0953853dc',
 profile:'dream-zen-v2',fadeIn:6,fadeOut:4,duckSeconds:.18,restoreSeconds:3,coachGain:.06,quietGain:.16
})
const MUSIC=NEW_YEAR_DREAM_MUSIC
const validSize=n=>Number.isSafeInteger(n)&&n===MUSIC.bytes;
async function matchesDreamDigest(bytes,subtle=globalThis.crypto?.subtle){
 if(!validSize(bytes?.byteLength)||!subtle||typeof subtle.digest!=='function')return false;
 try{
  const digest=new Uint8Array(await subtle.digest('SHA-256',bytes));
  return digest.length===32&&Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')===MUSIC.sha256;
 }catch{return false}
}
const validId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export function selectApprovedDreamMusic(items){
 if(!Array.isArray(items)||items.length>100)return null;
 // The upload UI derives title from the filename. Selection is unique and
 // owner approval (not source-verified technical preview) is mandatory.
 const matches=items.filter(row=>row?.title===MUSIC.registryTitle);
 if(matches.length!==1)return null;
 const row=matches[0];
 return row.status==='published'&&row.reviewStage==='published'&&row.rightsConfirmed===true&&
  [4,5].includes(row.qualityScore)&&row.category==='calm'&&row.mime==='audio/mpeg'&&validId(row.id)&&validSize(row.bytes)?
  Object.freeze({id:row.id,title:row.title,bytes:row.bytes}):null;
}
export async function findApprovedDreamMusic({fetcher=globalThis.fetch,signal}={}){
 const result=await fetcher(MUSIC.asset,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal});
 if(!result?.ok||signal?.aborted)return null;
 const data=await result.json();return signal?.aborted?null:selectApprovedDreamMusic(data?.items);
}
// Owner-approved private archive only. Match the acquired licensed MP3's
// exact bytes and SHA-256 before decode, not merely its title or duration.
export async function loadDreamAcousticRecording({fetcher=globalThis.fetch,signal,subtle=globalThis.crypto?.subtle}={}){
 const selected=await findApprovedDreamMusic({fetcher,signal});
 if(!selected||signal?.aborted)throw Error('DREAM_RECORDING_UNAVAILABLE');
 const receipt=await fetcher(MUSIC.asset,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',signal,
  headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'open',assetId:selected.id})});
 if(!receipt?.ok||signal?.aborted)throw Error('DREAM_RECORDING_UNAVAILABLE');
 const data=await receipt.json();
 if(data?.id!==selected.id||data.title!==selected.title||data.mime!=='audio/mpeg'||data.bytes!==selected.bytes||
    data.reviewStage!=='published'||typeof data.url!=='string')throw Error('DREAM_RECORDING_RECEIPT_INVALID');
 const prefix=MUSIC.origin+'/storage/v1/object/sign/hh-studio-music-library/originals/'+selected.id+'.mp3?token=';
 if(!data.url.startsWith(prefix)||!(/^[A-Za-z0-9_.-]{16,4096}$/).test(data.url.slice(prefix.length)))throw Error('DREAM_RECORDING_URL_INVALID');
 if(signal?.aborted)throw Error('DREAM_RECORDING_CANCELLED');
 const response=await fetcher(data.url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal});
 if(!response?.ok||String(response.headers?.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='audio/mpeg'||
    Number(response.headers?.get('content-length'))!==selected.bytes)throw Error('DREAM_RECORDING_BYTES_INVALID');
 const bytes=await response.arrayBuffer();
 if(signal?.aborted||bytes.byteLength!==selected.bytes||!await matchesDreamDigest(bytes,subtle)||signal?.aborted)throw Error('DREAM_RECORDING_BYTES_INVALID');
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
    if(disposed||!validSize(bytes?.byteLength))return false;
    const decoded=await context.decodeAudioData(bytes);
    if(disposed||!Number.isFinite(decoded?.duration)||Math.abs(decoded.duration-MUSIC.durationSeconds)>3)return false;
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
