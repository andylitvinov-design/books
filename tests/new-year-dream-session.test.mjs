import test from 'node:test'
import assert from 'node:assert/strict'
import {newYearDreamScenario,newYearDreamInstruction,NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME} from '../lib/coaching/new-year-dream-session.mjs'
test('New Year Dream is a separate immutable localized 12-minute release',()=>{
 for(const lang of ['ru','en','es']){
  const s=newYearDreamScenario(lang)
  assert.equal(s.id,NEW_YEAR_DREAM_ID);assert.equal(s.release,NEW_YEAR_DREAM_RELEASE)
  assert.equal(s.stages[0].start,0);assert.equal(s.stages.at(-1).end,720)
  assert.ok(s.stages.every((r,i)=>r.end>r.start&&(i===0||r.start===s.stages[i-1].end)))
  assert.equal(new Set(s.fields.map(f=>f.id)).size,s.fields.length)
  assert.ok(s.fields.every(f=>s.stages.some(r=>r.id===f.stage)))
  assert.equal(s.fields.find(f=>f.id==='practice_consent').type,'consent')
  assert.ok(Object.isFrozen(s.stages[0]))
  assert.match(newYearDreamInstruction(lang),/authorized private provider/)
  assert.match(newYearDreamInstruction(lang),/Never import other Express answers/)
 }
 assert.deepEqual(NEW_YEAR_DREAM_TIME,{minimum:600,target:720,closureBy:780,maximum:900})
 assert.equal(newYearDreamScenario('xx'),null)
})

import {createNewYearDreamMusic,selectApprovedDreamMusic,findApprovedDreamMusic,loadDreamAcousticRecording,NEW_YEAR_DREAM_MUSIC as MUSIC} from '../lib/coaching/new-year-dream-music.mjs'
import {newYearDreamMusicMode} from '../lib/coaching/new-year-dream-session.mjs'
const RELEASE=NEW_YEAR_DREAM_RELEASE
const MUSIC_BYTES=MUSIC.bytes
function fakeContext(){
 const sources=[],gains=[];
 const context={state:"running",currentTime:10,destination:{},decodeAudioData:async()=>({duration:MUSIC.durationSeconds}),
 createGain(){const g={gain:{value:0,events:[],holds:[],cancelScheduledValues(){},setValueAtTime(v,time){this.value=v;this.holds.push([v,time])},linearRampToValueAtTime(v,t){this.value=v;this.events.push([v,t])}},connect(){},disconnect(){this.disconnected=true}};gains.push(g);return g},
 createBufferSource(){const s={start(){this.started=true},stop(t){this.stops=(this.stops||[]).concat(t)},connect(g){this.connectedTo=g},disconnect(){this.disconnected=true}};sources.push(s);return s}};
 return {context,sources,gains};
}
function check(ok,message){if(!ok)throw Error(message)}
async function checkMusic(){
 const {context,sources,gains}=fakeContext();let calls=0;
 const createAbortController=()=>({signal:{},abort(){}});
 const response=()=>({byteLength:MUSIC_BYTES});
 const loadRecording=async()=>{calls++;return response()};
 const a=createNewYearDreamMusic({context,sessionId:"attempt-1",release:RELEASE,enabled:true,loadRecording,createAbortController});
 const scope={sessionId:"attempt-1",release:RELEASE,authorizedPrivate:true,active:true,practiceConsent:true,safe:true};
 check(await a.prepare(),"prepare failed");check(calls===1&&sources.length===0,"preload played");
 a.setActivity("coach");a.updateStage({...scope,stageId:"clarify"});check(sources.length===0,"intro played");
 a.updateStage({...scope,stageId:"ground",practiceConsent:false});check(sources.length===0,"unconsented start");
 a.updateStage({...scope,stageId:"ground"});check(sources.length===0,"music played before guidance");
 a.setActivity("coach");check(sources.length===1&&sources[0].started,"ground did not start");
 check(gains[0].gain.value===MUSIC.coachGain,"wrong speech gain");
 a.setActivity("quiet");check(gains[0].gain.value===MUSIC.quietGain,"quiet gain");
 a.setActivity("client");check(gains[0].gain.value===0,"client not quiet");
 a.setActivity("coach");a.updateStage({...scope,stageId:"archetype"});check(sources.length===1,"duplicate track");
 a.setEnabled(false);check(sources[0].stops.includes(0),"manual mute did not cut");
 a.updateStage({...scope,stageId:"resource"});check(sources.length===1,"manual disable overridden");
 a.setEnabled(true);check(sources.length===2,"enable did not resume");
 a.updateStage({...scope,stageId:"close"});check(gains[3].gain.value===0&&sources[1].stops[0]>context.currentTime,"no fade");
 a.setActivity("coach");check(!sources[1].stops.includes(0),"closure speech cut fade");
 a.setActivity("client");check(sources[1].stops.includes(0),"client answer did not cut tail");
 a.updateStage({...scope,stageId:"future"});check(sources.length===2,"terminal return revived");
 a.dispose();check(calls===1,"repeated download");
 const b=fakeContext();let resolve;
 const c=createNewYearDreamMusic({context:b.context,sessionId:"attempt-1",release:RELEASE,enabled:true,loadRecording:()=>new Promise(r=>{resolve=r}),createAbortController});
 c.updateStage({...scope,stageId:"ground"});c.setActivity("coach");await Promise.resolve();
 c.pause();resolve(response());await Promise.resolve();await Promise.resolve();await Promise.resolve();
 c.updateStage({...scope,stageId:"ground"});c.setActivity("coach");
 check(b.sources.length===0,"late decode revived paused session");c.dispose();
 const d=fakeContext();const e=createNewYearDreamMusic({context:d.context,sessionId:"attempt-1",release:RELEASE,enabled:true,loadRecording:async()=>{throw Error("unavailable")},createAbortController});
 e.updateStage({...scope,stageId:"ground"});e.setActivity("coach");check(await e.prepare()===false&&d.sources.length===0,"asset failure not silent");e.dispose();
 const f=fakeContext();const g=createNewYearDreamMusic({context:f.context,sessionId:"attempt-1",release:RELEASE,enabled:true,loadRecording:async()=>response(),createAbortController});
 await g.prepare();g.updateStage({...scope,stageId:"ground"});g.setActivity("coach");
 g.updateStage({...scope,stageId:"ground",safe:false});check(f.sources[0].stops.includes(0),"safety did not stop");
 g.updateStage({...scope,stageId:"ground"});g.setActivity("coach");check(f.sources.length===1,"unsafe practice restarted");g.dispose();
}
test('New Year local music: explicit practice consent, guidance only, ducking, manual override, fade, late decode and failure isolation',checkMusic)
test('music is scoped to authored stages for every locale',()=>{
 for(const locale of ['ru','en','es']){
  const s=newYearDreamScenario(locale)
  for(const stage of s.stages)assert.equal(stage.music,newYearDreamMusicMode(stage.id))
  assert.equal(s.stages.find(x=>x.id==='ground').music,'ambient')
  assert.equal(s.stages.find(x=>x.id==='close').music,'fade-out')
 }
 assert.equal(createNewYearDreamMusic({context:fakeContext().context,sessionId:'other',release:'old'}),null)
})

import {createDreamGuidanceAudio} from '../lib/coaching/new-year-dream-guidance-audio.mjs'
async function checkGuidanceAudio(){
 const events=[],contexts=[];
 let available=true,shown=true,blocked=0,interrupted=0;
 const createContext=()=>{const c={state:"suspended",resume(){events.push("resume");this.state="running";return Promise.resolve()},close(){events.push("close");this.state="closed";return Promise.resolve()}};contexts.push(c);return c};
 const createMusic=options=>{events.push("create:"+options.runtime);return {updateStage(s){check(s.localGuided&&s.practiceConsent&&s.safe&&s.sessionId==="attempt","unverified scope");events.push("stage:"+s.stageId)},setActivity(a){events.push("activity:"+a)},prepare:async()=>available,setEnabled:v=>events.push("enabled:"+v),dispose:()=>events.push("dispose")}};
 const build=(enabled=true)=>createDreamGuidanceAudio({sessionId:"attempt",release:"v2",createContext,createMusic,visible:()=>shown,onUnavailable:()=>blocked++,onInterrupted:()=>interrupted++,enabled});
 const guide=stage=>({kind:"guide",stage});
 let a=build();
 check(!await a.enter({kind:"field",stage:"clarify"},true)&&contexts.length===0,"non-guidance created audio");
 check(!await a.enter(guide("ground"),false)&&contexts.length===0,"denied consent created audio");
 const start=a.enter(guide("ground"),true);
 check(events.includes("resume"),"resume not initiated inside gesture");
 check(await start,"automatic entry failed");
 check(events.includes("stage:ground")&&events.includes("activity:quiet"),"music did not start at first guidance");
 await a.enter(guide("resource"),true);check(contexts.length===1,"duplicated context");
 a.leave({kind:"field"},true);check(events.at(-1)==="activity:waiting","question not silent");
 await a.enter(guide("future"),true);
 a.leave({kind:"return"},true);check(events.at(-1)==="stage:close","normal return not faded");
 a.dispose();check(events.at(-1)==="close","context leaked");
 a=build(false);
 check(!await a.enter(guide("ground"),true)&&contexts.length===1,"opt-out created context");
 check(await a.setEnabled(true)&&contexts.length===2,"enable did not start active guidance");
 await a.setEnabled(false);check(events.at(-1)==="enabled:false","disable not immediate");
 a.silence();check(!await a.setEnabled(true),"music restarted during question");
 await a.enter(guide("ground"),true);contexts.at(-1).state="interrupted";contexts.at(-1).onstatechange();
 check(interrupted===1&&contexts.at(-1).state==="closed","audio interruption did not park");
 check(!await a.setEnabled(true),"auto-resumed after interruption");
 a.dispose();
 // Resolve an old resume after an explicit stop; it must not start audio.
 let resolveResume;const staleEvents=[];
 const b=createDreamGuidanceAudio({sessionId:"attempt",release:"v2",createContext:()=>({state:"suspended",resume:()=>new Promise(r=>{resolveResume=r}),close:()=>Promise.resolve()}),createMusic:()=>({updateStage:()=>staleEvents.push("played"),setActivity:()=>{},prepare:async()=>true,dispose:()=>{}})});
 const old=b.enter(guide("ground"),true);b.park();resolveResume();check(!await old&&staleEvents.length===0,"late resume revived stopped attempt");b.dispose();
 available=false;a=build();check(!await a.enter(guide("ground"),true)&&blocked===1&&contexts.at(-1).state==="closed","missing asset broke session");a.dispose();
 shown=false;a=build();const count=contexts.length;check(!await a.enter(guide("ground"),true)&&contexts.length===count,"hidden page created audio");a.dispose();
}
test('automatic local guide entry unlocks music in consent gesture; questions, opt-out, return, interruption and stale resume are fenced',checkGuidanceAudio)

import {createDreamLiveAudio} from '../lib/coaching/new-year-dream-live-audio.mjs'
function checkLive(ok,message){if(!ok)throw Error(message)}
async function exerciseDreamLiveAudio(){
 const events=[];
 const context={state:"running"};
 const binding={sessionId:"session",connectionId:"connection",courseSessionId:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,provider:"gemini_live",authorizedPrivate:true};
 let route=true,created=0,mirrored=0,ends=0,failures=0;
 const createMusic=()=>{created++;return {prepare:async()=>true,updateStage:s=>events.push("stage:"+s.stageId),setActivity:a=>events.push("activity:"+a),setMuted:m=>events.push("muted:"+m),setEnabled:m=>events.push("enabled:"+m),pause:()=>events.push("pause"),dispose:()=>events.push("dispose")}};
 const make=()=>createDreamLiveAudio({context,binding,createMusic,musicEnabled:true,routeAccepted:()=>route,onUnavailable:()=>failures++});
 const scope={sessionId:binding.sessionId,connectionId:binding.connectionId,release:binding.release,active:true,safe:true,practiceConsent:"accepted",consentTurnId:"consent"};
 const event=(revision,stageId,delivery,extra={})=>({...scope,revision,stageId,delivery,...extra});
 checkLive(createDreamLiveAudio({context,binding:{...binding,provider:"gemini_live_free"},createMusic})===null,"free provider accepted");
 checkLive(createDreamLiveAudio({context,binding:{...binding,authorizedPrivate:false},createMusic})===null,"unapproved voice accepted");
 let a=make();let currentTurn="ground-1";
 const cb=a.playerCallbacks({onScheduledPcm:()=>mirrored++,onEnd:()=>ends++},()=>currentTurn);
 checkLive(a.applyCheckpoint(event(0,"contact","waiting"))&&created===0,"greeting music");
 checkLive(!a.applyCheckpoint(event(1,"ground","guidance",{practiceConsent:"unknown",turnId:currentTurn}))&&created===0,"unknown consent accepted");
 checkLive(a.applyCheckpoint(event(2,"ground","guidance",{turnId:currentTurn}))&&created===1,"verified grounding not accepted");
 checkLive(events.at(-1)==="activity:waiting","checkpoint alone played music");
 cb.onScheduledPcm(new Float32Array(24),1,context);
 checkLive(events.at(-1)==="activity:coach"&&mirrored===1,"actual PCM did not activate speech duck");
 cb.onEnd();checkLive(events.at(-1)==="activity:waiting"&&ends===1,"drain became unapproved quiet");
 checkLive(a.applyCheckpoint(event(3,"ground","quiet",{afterTurnId:currentTurn}))&&events.at(-1)==="activity:quiet","verified quiet not audible");
 a.clientSpeech();checkLive(events.at(-1)==="activity:waiting","client speech not silenced");
 a.clientSpeech(false);checkLive(events.at(-1)==="activity:quiet","authorized quiet not restored");
 a.setOutputSuppressed(true);checkLive(events.at(-1)==="activity:client","mic probe did not suppress music");
 a.setOutputSuppressed(false);checkLive(events.at(-1)==="activity:quiet","probe restoration failed");
 a.setEnabled(false);checkLive(events.includes("enabled:false")&&events.at(-1)==="activity:waiting","opt-out");
 a.setEnabled(true);checkLive(events.at(-1)==="activity:quiet","opt-in");
 currentTurn="archetype-1";a.applyCheckpoint(event(4,"archetype","guidance",{turnId:currentTurn}));
 cb.onScheduledPcm(new Float32Array(24),2,context);checkLive(events.at(-1)==="activity:coach","next guidance");
 cb.onPlaybackClear();checkLive(events.at(-1)==="activity:client","interruption not silenced");
 cb.onScheduledPcm(new Float32Array(24),3,context);checkLive(events.at(-1)==="activity:client","interrupted stale voice revived audio");
 checkLive(!a.applyCheckpoint(event(3,"ground","quiet",{afterTurnId:"ground-1"})),"stale revision accepted");
 checkLive(!a.applyCheckpoint(event(5,"resource","guidance",{connectionId:"different",turnId:"other"})),"wrong connection accepted");
 a.applyCheckpoint(event(5,"resource","guidance",{turnId:"resource-1"}));currentTurn="resource-1";cb.onScheduledPcm(new Float32Array(24),4,context);
 a.applyCheckpoint(event(6,"close","return"));checkLive(events.at(-1)==="stage:close","return did not fade");
 a.dispose();checkLive(events.at(-1)==="dispose","teardown not disposed");
 a=make();route=false;
 a.applyCheckpoint(event(0,"ground","guidance",{turnId:"g"}));a.voiceScheduled("g");checkLive(events.at(-1)==="activity:waiting","unverified acoustic route played");
 a.routeChanged();checkLive(events.at(-1)==="dispose","route loss not terminal");a.dispose();
 route=true;a=make();a.applyCheckpoint(event(0,"ground","guidance",{turnId:"g"}));a.voiceScheduled("g");a.applyCheckpoint(event(1,"ground","stop",{safe:false}));checkLive(events.at(-1)==="dispose","safety did not stop");checkLive(!a.applyCheckpoint(event(2,"ground","guidance",{turnId:"g2"})),"unsafe attempt revived");
 checkLive(failures===0,"unexpected failure");
}
test('private Dream soundtrack requires admitted scope and exact scheduled PCM; silence, interruption, stale events and output-route loss are fenced',exerciseDreamLiveAudio)

function assertNarration(ok,message){if(!ok)throw Error(message)}
async function checkDreamNarration(){
 const ev=[],contexts=[],statuses=[],requests=[];
 const track={href:"/api/coaching/practice-audio/ru/mira/new-year-dream-ground?edition=new-year-dream-20261208-v2"};
 let pending=null;const deferred=()=>new Promise(resolve=>{pending=resolve});
 const makeResponse=()=>({ok:true,headers:{get:key=>key==="content-type"?"audio/mpeg":"2048"},arrayBuffer:async()=>({byteLength:2048})});
 const createContext=()=>{const c={state:"suspended",currentTime:1,destination:{},resume(){this.state="running";ev.push("resume");return Promise.resolve()},close(){this.state="closed";ev.push("close");return Promise.resolve()},decodeAudioData:async()=>({duration:15}),createGain:()=>({gain:{value:0},connect(){},disconnect(){}}),createBufferSource(){const source={connect(){},disconnect(){},start(){ev.push("voice:start")},stop(){ev.push("voice:stop")},onended:null};c.source=source;return source}};contexts.push(c);return c};
 const createMusic=()=>({updateStage:s=>ev.push("stage:"+s.stageId),setActivity:a=>ev.push("music:"+a),prepare:async()=>true,setEnabled:v=>ev.push("music-enabled:"+v),dispose:()=>ev.push("music:dispose")});
 const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
 const make=(enabled=true)=>createDreamGuidanceAudio({sessionId:"attempt",release:"v2",createContext,createMusic,enabled,narrationEnabled:true,narrationTrack:()=>track,onNarrationStatus:x=>statuses.push(x),fetcher:async href=>{requests.push(href);return deferred()},createAbortController:()=>({signal:{},abort:()=>ev.push("abort")})});
 const guide={kind:"guide",stage:"ground",text:"private wish must never be transmitted"};
 let p=make();
 assertNarration(!await p.enter(guide,false)&&requests.length===0,"unconsented narration");
 await p.enter(guide,true);assertNarration(requests[0]===track.href&&ev.includes("resume")&&ev.includes("music:coach"),"consented entry or fixed source missing");
 pending(makeResponse());await settle();assertNarration(statuses.at(-1)==="playing"&&ev.at(-1)==="voice:start"&&ev[ev.lastIndexOf("voice:start")-1]==="music:coach","coach did not duck music");
 await p.setEnabled(false);assertNarration(!ev.includes("voice:stop"),"music mute stopped narration");
 await p.setEnabled(true);assertNarration(requests.length===1,"music toggle duplicated voice");
 contexts[0].source.onended();assertNarration(statuses.at(-1)==="idle"&&ev.at(-1)==="music:quiet","voice end did not restore music");
 await p.enter({...guide,stage:"future"},true);const late=pending;p.leave({kind:"field"},true);late(makeResponse());await settle();assertNarration(ev.filter(x=>x==="voice:start").length===1,"late response played during a question");
 await p.enter(guide,true);pending(makeResponse());await settle();p.park();assertNarration(ev.includes("voice:stop")&&contexts[0].state==="closed","park leaked audio");p.dispose();
 p=make(false);await p.enter(guide,true);pending(makeResponse());await settle();assertNarration(statuses.at(-1)==="playing","narration depends on music preference");await p.setNarrationEnabled(false);assertNarration(statuses.at(-1)==="idle","narration disable failed");p.dispose();
 p=make();await p.enter(guide,true);pending({...makeResponse(),ok:false});await settle();assertNarration(statuses.at(-1)==="unavailable"&&ev.at(-1)==="music:quiet","missing archive blocked music");p.dispose();
}
test('recorded coach guidance and music share one context, use a fixed URL, duck, mute independently, and cancel stale audio',checkDreamNarration)


import {createDreamGuideClock,DREAM_NARRATION_LOAD_MS} from '../lib/coaching/new-year-dream-guidance-audio.mjs'
test('guide clock excludes voice loading and reserves 12 seconds after actual narration drains',()=>{
 let c=createDreamGuideClock(45,{startedAt:100,expectsVoice:true})
 assert.equal(c.snapshot(30100).remaining,45)
 assert.equal(c.snapshot(30100).busy,true)
 c.observe('playing',35100);assert.equal(c.snapshot(35100).remaining,45)
 assert.equal(c.snapshot(80100).busy,true)
 c.observe('idle',85100);assert.equal(c.snapshot(85100).remaining,12)
 assert.equal(c.snapshot(97100).remaining,0);assert.equal(c.snapshot(97100).busy,false)
 c=createDreamGuideClock(45,{startedAt:0,expectsVoice:true})
 assert.equal(c.snapshot(DREAM_NARRATION_LOAD_MS).loadingExpired,true)
 assert.equal(c.observe('unavailable',DREAM_NARRATION_LOAD_MS).remaining,45)
 assert.equal(c.snapshot(90000).remaining,0)
 c=createDreamGuideClock(45,{startedAt:0})
 assert.equal(c.snapshot(45000).remaining,0)
 assert.equal(c.observe('loading',46000).phase,'idle')
})
test('voice load deadline aborts only the stale narration and does not block the text/quiet fallback',async()=>{
 let fire,resolve,starts=0,statuses=[],aborted=0,cleared=0
 const ctx={state:'running',currentTime:1,destination:{},close:()=>Promise.resolve(),decodeAudioData:async()=>({duration:15}),createGain:()=>({gain:{value:0},connect(){},disconnect(){}}),createBufferSource:()=>({connect(){},disconnect(){},start(){starts++},stop(){}})}
 const a=createDreamGuidanceAudio({sessionId:'fixture',release:NEW_YEAR_DREAM_RELEASE,createContext:()=>ctx,enabled:false,narrationEnabled:true,narrationTrack:()=>({href:'/api/coaching/practice-audio/ru/mira/new-year-dream-ground'}),fetcher:()=>new Promise(r=>resolve=r),createAbortController:()=>({signal:{},abort(){aborted++}}),schedule:(fn,ms)=>{assert.equal(ms,45000);fire=fn;return 1},cancel:()=>{cleared++},onNarrationStatus:s=>statuses.push(s)})
 await a.enter({kind:'guide',stage:'ground'},true)
 assert.equal(statuses.at(-1),'loading');fire()
 assert.equal(statuses.at(-1),'unavailable');assert.equal(aborted,1);assert.equal(cleared,1)
 resolve({ok:true,headers:{get:k=>k==='content-type'?'audio/mpeg':'2048'},arrayBuffer:async()=>({byteLength:2048})})
 for(let i=0;i<12;i++)await Promise.resolve()
 assert.equal(starts,0);a.dispose()
})



test('Dream Zen track: only one owner-reviewed recording and its own signed object are accepted',async()=>{
 const id='00000000-0000-4000-8000-000000000001';
 const row={id,title:MUSIC.registryTitle,status:'published',reviewStage:'published',rightsConfirmed:true,qualityScore:5,category:'calm',mime:'audio/mpeg',bytes:MUSIC_BYTES}
 const bytes=new ArrayBuffer(MUSIC_BYTES),signed=MUSIC.origin+'/storage/v1/object/sign/hh-studio-music-library/originals/'+id+'.mp3?token=fixture.header.signature'
 const receipt={id,title:row.title,mime:row.mime,bytes:row.bytes,reviewStage:'published',url:signed}
 let calls=[];
 const fetcher=(data=receipt,items=[row],media={})=>async(url,options)=>{
  calls.push({url,options});
  if(url===MUSIC.asset&&options.method==='GET')return {ok:true,json:async()=>({items})};
  if(url===MUSIC.asset&&options.method==='POST')return {ok:true,json:async()=>data};
  return {ok:true,headers:{get:k=>k==='content-type'?'audio/mpeg':String(MUSIC_BYTES)},arrayBuffer:async()=>bytes,...media};
 }
 assert.deepEqual(selectApprovedDreamMusic([row]),{id,title:row.title,bytes:row.bytes});
 for(const invalid of [[],[row,row],[{...row,title:'Chopin'}],[{...row,status:'ready',reviewStage:'technical_preview'}],[{...row,rightsConfirmed:false}],[{...row,qualityScore:null}],[{...row,bytes:5}],[{...row,bytes:MUSIC_BYTES+1}],[{...row,mime:'audio/wav'}],[{...row,category:'energy'}],[{...row,id:'invalid'}]]){
  assert.equal(selectApprovedDreamMusic(invalid),null);
  calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(receipt,invalid)}));assert.equal(calls.length,1)
 }
 calls=[];assert.deepEqual(await findApprovedDreamMusic({fetcher:fetcher()}),{id,title:row.title,bytes:row.bytes});assert.equal(calls.length,1);
 const expectedDigest=Uint8Array.from(MUSIC.sha256.match(/../g),x=>parseInt(x,16)).buffer;
 let digestCalls=0;
 const subtle={digest:async(algorithm,input)=>{digestCalls++;assert.equal(algorithm,'SHA-256');assert.equal(input,bytes);return expectedDigest}};
 calls=[];assert.equal(await loadDreamAcousticRecording({fetcher:fetcher(),subtle}),bytes);
 assert.equal(digestCalls,1);
 assert.equal(calls.length,3);assert.equal(calls[0].options.method,'GET');assert.equal(calls[1].options.method,'POST');
 assert.deepEqual(JSON.parse(calls[1].options.body),{action:'open',assetId:id});
 assert.equal(calls[2].options.credentials,'omit');assert.equal(calls[2].options.referrerPolicy,'no-referrer');
 for(const bad of [{...receipt,url:'https://attacker.example/'+id},{...receipt,url:signed+'&extra=1'},{...receipt,url:MUSIC.origin+'/storage/v1/object/sign/other/private.mp3?token=fixture.header.signature'},{...receipt,reviewStage:'technical_preview'},{...receipt,id:'wrong'},{...receipt,title:'other'},{...receipt,bytes:5}]){
  calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(bad)}));assert.equal(calls.length,2)
 }
 calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(receipt,[row],{arrayBuffer:async()=>new ArrayBuffer(10)}),subtle}));assert.equal(calls.length,3);
 // Same size/approved name is not enough: the full acquired recording is pinned.
 calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(),subtle:{digest:async()=>new Uint8Array(32).buffer}}),/DREAM_RECORDING_BYTES_INVALID/);assert.equal(calls.length,3);
 calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(),subtle:null}),/DREAM_RECORDING_BYTES_INVALID/);assert.equal(calls.length,3);
 calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(),subtle:{digest:async()=>{throw Error('crypto failed')}}}),/DREAM_RECORDING_BYTES_INVALID/);assert.equal(calls.length,3);
 const abort={aborted:false};calls=[];await assert.rejects(loadDreamAcousticRecording({fetcher:fetcher(),signal:abort,subtle:{digest:async()=>{abort.aborted=true;return expectedDigest}}}),/DREAM_RECORDING_BYTES_INVALID/);assert.equal(calls.length,3);
 const {context,sources}=fakeContext();
 const a=createNewYearDreamMusic({context,sessionId:'selected',release:RELEASE,loadRecording:async()=>bytes,createAbortController:()=>({signal:{},abort(){}})})
 const scope={sessionId:'selected',release:RELEASE,authorizedPrivate:true,active:true,practiceConsent:true,safe:true,stageId:'ground'}
 a.updateStage(scope);a.setActivity('quiet');assert.equal(await a.prepare(),false);assert.equal(sources.length,0)
 a.setEnabled(true);assert.equal(await a.prepare(),true);assert.equal(sources.length,1);a.dispose()
 const wrong=fakeContext();wrong.context.decodeAudioData=async()=>({duration:218.873});
 const b=createNewYearDreamMusic({context:wrong.context,sessionId:'selected',release:RELEASE,enabled:true,loadRecording:async()=>bytes,createAbortController:()=>({signal:{},abort(){}})});
 b.updateStage(scope);b.setActivity('quiet');assert.equal(await b.prepare(),false);assert.equal(wrong.sources.length,0);b.dispose()
})

test('soft Dream start uses an independent six-second envelope and very quiet speech bed',async()=>{
 const {context,gains,sources}=fakeContext();
 const a=createNewYearDreamMusic({context,sessionId:'soft',release:RELEASE,enabled:true,loadRecording:async()=>({byteLength:MUSIC_BYTES}),createAbortController:()=>({signal:{},abort(){}})});
 a.updateStage({sessionId:'soft',release:RELEASE,authorizedPrivate:true,active:true,practiceConsent:true,safe:true,stageId:'ground'});
 a.setActivity('coach');assert.equal(await a.prepare(),true);
 assert.equal(sources.length,1);assert.equal(gains.length,2);
 assert.equal(MUSIC.coachGain,.06);assert.equal(MUSIC.quietGain,.16);
 assert.deepEqual(gains[1].gain.holds[0],[0,10]);
 assert.deepEqual(gains[1].gain.events,[[1,16]]);
 context.currentTime=11;a.setActivity('quiet');
 assert.deepEqual(gains[0].gain.events.at(-1),[.16,14]);
 context.currentTime=12;a.setActivity('coach');
 // No AudioParam.cancelAndHoldAtTime in this fixture: fallback must hold the
 // actual in-flight ramp value, not the previously scheduled target.
 assert.ok(Math.abs(gains[0].gain.holds.at(-1)[0]-(.06+.10/3))<1e-8);
 assert.deepEqual(gains[1].gain.events,[[1,16]]);
 const events=gains[0].gain.events.length;a.setActivity('coach');assert.equal(gains[0].gain.events.length,events);
 a.setActivity('waiting');assert.equal(gains[0].gain.value,0);
 assert.deepEqual(gains[1].gain.events,[[1,16]]);
 a.dispose();assert.ok(gains.every(n=>n.disconnected===true));assert.equal(sources.length,1);
})
