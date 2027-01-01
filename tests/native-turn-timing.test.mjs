import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeTurnTiming} from '../lib/coaching/native-turn-timing.mjs'
test('local timing distinguishes ASR, provider audio, audible scheduling and microphone reopen',()=>{
 const t=createNativeTurnTiming()
 t.begin(100);t.voiced(400);t.finalAsr(700);t.voiced(900);t.providerAudio(1100);t.gateRelease(1200);t.playbackStart(1300);t.providerComplete(2200);t.playbackEnd(2500)
 assert.deepEqual(t.micEligible(2900),{voiceToFinalAsrMs:300,voiceToProviderAudioMs:700,providerAudioToGateMs:100,gateToPlaybackMs:100,providerAudioToPlaybackMs:200,playbackToMicMs:400,providerCompleteToMicMs:700,voiceToPlaybackMs:900})
 assert.equal(t.micEligible(3000),null)
 assert.equal(t.snapshot().length,1)
})
test('late ASR and provider completion may precede or follow audio, without guessing missing values',()=>{
 const t=createNativeTurnTiming()
 t.begin(100);t.voiced(300);t.providerAudio(400);t.playbackStart(500);t.playbackEnd(800);t.providerComplete(900);t.finalAsr(950)
 assert.equal(t.micEligible(1000).voiceToFinalAsrMs,650)
 t.begin(1100);t.providerAudio(1200);t.playbackStart(1300);t.playbackEnd(1400);t.providerComplete(1500)
 assert.equal(t.micEligible(1600).voiceToFinalAsrMs,null)
})
test('multiple playback segments use the actual final drain, never an early gap',()=>{
 const t=createNativeTurnTiming()
 t.begin(100);t.providerAudio(200);t.playbackStart(300);t.playbackEnd(400);t.playbackStart(450);t.providerComplete(500)
 assert.equal(t.micEligible(550),null);t.playbackEnd(700)
 assert.equal(t.micEligible(900).playbackToMicMs,200)
})
test('interruption or wrong boundary does not create a receipt or share audio or text',()=>{
 const t=createNativeTurnTiming()
 t.begin(10);t.providerAudio(20);t.playbackStart(30);t.providerComplete(40);t.discard();t.playbackEnd(50)
 assert.equal(t.micEligible(60),null);assert.deepEqual(t.snapshot(),[])
 t.begin(100);t.providerAudio(120);t.playbackStart(130);t.playbackEnd(140);t.providerComplete(180)
 assert.equal(t.micEligible(170),null)
 assert.ok(t.micEligible(200))
 assert.ok(Object.values(t.snapshot()[0]).every(x=>x===null||Number.isInteger(x)))
})
test('bounded receipts, detached snapshots, and invalid input do not produce new records',()=>{
 const t=createNativeTurnTiming({limit:2})
 assert.equal(t.begin(NaN),false)
 for(let i=0;i<3;i++){const a=100*i;t.begin(a);t.providerAudio(a+10);t.playbackStart(a+20);t.playbackEnd(a+30);t.providerComplete(a+40);t.micEligible(a+50)}
 assert.equal(t.snapshot().length,2)
 const copy=t.snapshot();copy[0].voiceToPlaybackMs=1234
 assert.equal(t.snapshot()[0].voiceToPlaybackMs,20)
})
import {readFileSync} from 'node:fs'
const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
test('the real native send-path instrumentation follows successful PCM and existing speech evidence',()=>{
 const start=host.indexOf('if(pcm.length){const alreadyVoiced=r.inputGate.userSpeech;')
 const end=host.indexOf('if(r.pendingRecovery&&frame.level>=r.inputGate.speechThreshold)',start)
 assert.ok(start>=0&&end>start)
 const run=new Function('r','pcm','frame','performance','geminiLivePcmMessage',host.slice(start,end)+'}')
 let now=100, sent=0, snapshots=[]
 const t=createNativeTurnTiming(),r={entryReady:true,pendingRecovery:null,outputMuted:false,turnTiming:t,
  socket:{send(){sent++}},inputGate:{userSpeech:false,speechThreshold:.006,noteSentFrame(level,_ms){if(level>.006)this.userSpeech=true}},
  presentation:{},view:{setters:{turnTiming:rows=>snapshots.push(rows)}}}
 const tick=(at,level)=>{now=at;run(r,[1],{level,ms:64},{now:()=>now},()=>({synthetic:true}))}
 tick(100,.02);tick(300,.02)
 t.finalAsr(400);t.providerAudio(500);t.playbackStart(600);t.providerComplete(700);t.playbackEnd(800)
 r.inputGate.userSpeech=false;tick(900,0)
 assert.equal(sent,3);assert.equal(snapshots.length,1)
 assert.equal(snapshots[0][0].voiceToPlaybackMs,300)
 assert.equal(snapshots[0][0].playbackToMicMs,100)
 r.pendingRecovery={};tick(1000,.02);t.providerAudio(1100);t.playbackStart(1200);t.providerComplete(1300);t.playbackEnd(1400)
 r.pendingRecovery=null;r.inputGate.userSpeech=false;tick(1500,0)
 assert.equal(snapshots.length,1,'Phase 0 navigation is not recorded')
 r.socket.send=()=>{throw Error('synthetic send failure')}
 assert.throws(()=>tick(1600,.02),/synthetic send failure/)
 t.providerAudio(1700);t.playbackStart(1800);t.playbackEnd(1900);t.providerComplete(2000)
 assert.equal(t.micEligible(2100),null,'failed PCM cannot open a timing turn')
})
test('actual provider and playback hooks are local, fenced, and separate from recovery and private assessment',()=>{
 const start=host.indexOf('// Numeric local diagnostics only:')
 const end=host.indexOf('const reconciled=r.inputGate.reconcileInputCompletion',start)
 assert.ok(start>=0&&end>start)
 const run=new Function('r','packet','e','performance',host.slice(start,end))
 const t=createNativeTurnTiming(),r={entryReady:true,pendingRecovery:null,parked:false,micMuted:false,outputMuted:false,inputGate:{userSpeech:true},turnTiming:t}
 t.begin(100);run(r,{audio:['synthetic']},{},{now:()=>200})
 t.playbackStart(300);t.playbackEnd(400);run(r,{audio:[],turnComplete:true},{},{now:()=>450})
 assert.equal(t.micEligible(500).voiceToProviderAudioMs,100)
 t.begin(600);run(r,{audio:[],interrupted:true},{},{now:()=>700})
 t.providerAudio(800);t.playbackStart(900);t.playbackEnd(1000);t.providerComplete(1100)
 assert.equal(t.micEligible(1200),null)
 assert.match(host,/r\.turnTiming\.discard\(\);r\.duplex\.reset\(\);resampler=new GeminiLivePcmResampler/)
 assert.match(host,/r\.turnTiming\?\.discard\(\);clearSemanticNavigation\(r\);r\.recoveryAck\?\.abort\(\);const preserveQuestion=r\.inputGate\.resetTransport/)
 assert.match(host,/onScheduledPcm:\(samples,startAt,context\)=>\{[\s\S]*?r\.turnTiming\.playbackStart\(performance\.now\(\)\)/)
 assert.match(host,/for\(const data of reply.audio\)\{[\s\S]*?r\.turnTiming\.gateRelease\(performance\.now\(\)\)[\s\S]*?r\.player.append\(data\)/)
 assert.match(host,/onEnd:.*r\.turnTiming\.playbackEnd\(performance\.now\(\)\)/)
 assert.match(host,/onPlaybackClear:\(\)=>\{r\.turnTiming\.discard\(\)/)
 assert.match(host,/r\.turnTiming\.finalAsr\(performance\.now\(\)\)/)
 assert.match(host,/data-native-turn-timing aria-label=/)
 assert.doesNotMatch(host.slice(host.indexOf('if(!alreadyVoiced&&r.turnTiming.micEligible'),host.indexOf('if(r.pendingRecovery&&frame.level>=r.inputGate.speechThreshold)',host.indexOf('if(!alreadyVoiced&&r.turnTiming.micEligible'))),/fetch\(|socket\.send|console\.|localStorage|sessionStorage/)
})

 test('released audio held by a suspended player does not falsely count as scheduled playback',()=>{
 const t=createNativeTurnTiming();t.begin(10);t.providerAudio(20);t.gateRelease(30);t.providerComplete(40);assert.equal(t.micEligible(50),null);t.playbackStart(400);t.playbackEnd(500);const row=t.micEligible(600);assert.equal(row.providerAudioToGateMs,10);assert.equal(row.gateToPlaybackMs,370)
})
