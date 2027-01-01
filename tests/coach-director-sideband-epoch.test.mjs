import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const transport=readFileSync(new URL('../lib/coaching/gemini-live-transport.mjs',import.meta.url),'utf8')
const extract=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)}
const code=extract(source,'  function pauseSession(','  function releasePausedCapture(')+
 extract(source,'  function sendSocket(','  function preserveUnconfirmedInput(')+
 extract(source,source.includes('  function invalidateDirectorSideband(')?'  function invalidateDirectorSideband(':'  function canSendSideband(','  // A generated/queued assistant')+
 extract(source,'  function connect(r,','  function scheduleReconnect(')+
 extract(transport,'export function geminiLiveDirectorMessage','export function geminiLiveTextMessage').replace('export function','function')
function harness(){
 const packets=[],timers=new Map();let sequence=0,resolve
 const deferred=new Promise(r=>resolve=r)
 class Socket{
  constructor(){this.readyState=1;this.bufferedAmount=0}
  send(value){packets.push({socket:this,packet:JSON.parse(value)})}
 }
 const runtime={current:null}
 const r={socket:new Socket(),ended:false,paused:false,ready:true,lastAssistantTurnFinished:true,liveTurnEpoch:1,pauseEpoch:0,speechEpoch:1,
  pendingDirectorHint:'',latestDirectorHint:'',lastSentDirectorHint:'',lastHumanAudioAt:0,sidebandTimer:null,
  bargeDetector:{userActive:false},player:{playing:false,setVolume(){},setVoicePreferences(){}},pendingAudio:[],
  history:[],openingHistory:[],characterSeenIds:[],checkpointSerial:0,abort:new AbortController(),courseSessionId:null}
 runtime.current=r
 const scope={runtime,propsRef:{current:{personaId:'mira',locale:'en',settings:{},onDirectorProgress(){}}},WebSocket:Socket,
  Date:{now:()=>1000},TextEncoder,fetch:()=>deferred,clearTimeout:id=>timers.delete(id),
  setTimeout:fn=>{const id=++sequence;timers.set(id,fn);return id},
  geminiLiveSocketUrl:()=> 'wss://synthetic.invalid',audioTranscription:x=>x,clarityCourseDay:()=>false,coachCharacterObservedIds:()=>[],
  readCoachBackgroundAccent:()=> 'Bounded synthetic reviewed guidance',notify(){},phaseChange(){},t:{},
  stop(){r.ended=true},releasePausedCapture(){},setAudioNeedsGesture(){},retainFinalizedInput(){},ordinaryIdleParkedTurn:()=>true,
  GeminiLiveBargeDetector:class{constructor(){this.userActive=false}},LIVE_START_TIMEOUT_MS:5000}
 const methods=runInNewContext(code+'\n({checkpoint,flushSideband,pauseSession,connect})',scope)
 const response={ok:true,json:async()=>({schema:'HH_GEMINI_LIVE_DIRECTOR_V1',source:'director-client-evidence',sessionProgress:{source:'director-client-evidence'}})}
 return{r,methods,packets,timers,resolve:()=>resolve(response)}
}
test('queued optional cue and retry timer expire on pause; same socket resume cannot replay it',()=>{
 const h=harness()
 h.r.pendingDirectorHint=h.r.latestDirectorHint='Old queued guidance'
 h.r.lastHumanAudioAt=900
 h.methods.flushSideband(h.r);assert.ok(h.r.sidebandTimer);assert.equal(h.packets.length,0)
 h.methods.pauseSession()
 assert.equal(h.r.pendingDirectorHint,'');assert.equal(h.r.latestDirectorHint,'');assert.equal(h.r.sidebandTimer,null);assert.equal(h.timers.size,0)
 h.r.paused=false;h.r.lastHumanAudioAt=0;h.methods.flushSideband(h.r)
 assert.equal(h.packets.length,0)
})
test('old checkpoint response cannot steer a replacement connection even when no new client turn exists',async()=>{
 const h=harness(),pending=h.methods.checkpoint(h.r,'synthetic client turn',[])
 const old=h.r.socket
 h.methods.connect(h.r,{token:'synthetic'}, {resume:false})
 assert.notEqual(h.r.socket,old);h.r.ready=true
 h.resolve();await pending
 assert.equal(h.packets.length,0);assert.equal(h.r.pendingDirectorHint,'')
})
test('already queued guidance expires when a new direct socket is allocated',()=>{
 const h=harness()
 h.r.pendingDirectorHint=h.r.latestDirectorHint='Old queued guidance'
 h.methods.connect(h.r,{token:'synthetic'},{resume:false})
 h.r.ready=true;h.methods.flushSideband(h.r)
 assert.equal(h.packets.length,0);assert.equal(h.r.pendingDirectorHint,'')
})
test('current reviewed guidance uses the existing non-triggering packet only at idle',async()=>{
 const h=harness(),p=h.methods.checkpoint(h.r,'synthetic client turn',[])
 h.r.humanTurnPending=true;h.resolve();await p
 assert.equal(h.packets.length,0)
 h.r.humanTurnPending=false;h.methods.flushSideband(h.r)
 assert.equal(h.packets.length,1)
 assert.equal(h.packets[0].packet.clientContent.turnComplete,false)
 assert.match(h.packets[0].packet.clientContent.turns[0].parts[0].text,/NOT HUMAN SPEECH OR CONSENT/)
 h.methods.flushSideband(h.r);assert.equal(h.packets.length,1)
})
test('newer speech or pause already invalidates an in-flight cue on the same socket',async()=>{
 for(const change of [r=>r.liveTurnEpoch++,r=>{r.pauseEpoch++;r.paused=true}]){
  const h=harness(),p=h.methods.checkpoint(h.r,'synthetic client turn',[])
  change(h.r);h.resolve();await p
  assert.equal(h.packets.length,0);assert.equal(h.r.pendingDirectorHint,'')
 }
})
