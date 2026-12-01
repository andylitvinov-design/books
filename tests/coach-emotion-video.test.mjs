import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {validateEmotionVideoDocument,normalizeEmotionPlaybackRelease,emotionAnchorRoute,acceptedEmotionDecision,createEmotionPlaybackState} from '../lib/coaching/coach-emotion-video-transitions.mjs'
import {createReactionPlayback} from '../lib/coaching/coach-reaction-playback.mjs'
import {coachDirectorEmotion,serverEmotionMode} from '../lib/coaching/coach-emotion-director.mjs'
import {COACH_EMOTION_DEFINITIONS,COACH_EMOTION_PASSPORTS} from '../lib/coaching/coach-emotion-passports.mjs'
import {geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {emotionDocument,emotionRelease,emotionMedia,emotionDecision,EMOTION_TEST_NOW} from './helpers/coach-emotion-fixtures.mjs'
const fresh=()=>{const release=emotionRelease();return {release,media:emotionMedia(release)}}
const start=(state,release,patch={})=>state.choose({kind:'speaking',emotionDecision:emotionDecision(release,patch)},{enabled:true})

test('two physical anchors admit a directed graph without requiring a closed loop',()=>{
 const doc=emotionDocument()
 assert.deepEqual(validateEmotionVideoDocument(doc,{published:true}),[])
 assert.notEqual(doc.assets[1].startFrameHash,doc.assets[1].endFrameHash)
 assert.deepEqual(emotionAnchorRoute(doc.assets,doc.anchors[1].id,doc.anchors[0].id).map(a=>a.videoId),['return'])
 assert.deepEqual(emotionAnchorRoute(doc.assets,doc.anchors[0].id,doc.anchors[0].id),[])
 assert.equal(emotionAnchorRoute(doc.assets,doc.anchors[0].id,'foreign:camera:A0'),null)
 const stranded=structuredClone(doc);stranded.assets=stranded.assets.filter(a=>a.videoId!=='return')
 assert.ok(validateEmotionVideoDocument(stranded,{published:true}).includes('NO_SAFE_RETURN'))
})

test('runtime rejects reserve, audio, missing evidence, wrong camera and forged physical endpoints',()=>{
 const mutations=[d=>d.assets[0].libraryTier='reserve',d=>d.assets[0].audioTracks=1,d=>d.assets[0].sourceSha256=null,
  d=>d.assets[0].fullDecode=false,d=>d.assets[0].browserSequence=false,d=>d.assets[0].artisticApproved=false,
  d=>d.anchors[0].id='max:primary:A0',d=>d.assets[1].endFrameHash=d.assets[1].startFrameHash,
  d=>d.assets[1].width=480,d=>d.assets[1].duration=11,d=>d.assets[1].frames=245,
  d=>d.assets[1].src='https://provider.invalid/clip.mp4',d=>d.assets[1].src='/images/holistic-house/my-coach-motion/../clip.mp4',
  d=>d.assets[1].safeCutPoints=[{frame:12,anchorId:d.anchors[0].id,frameHash:'bad',verified:true}],
  d=>d.assets[1].motionType='HOLD']
 for(const mutate of mutations){const d=emotionDocument();mutate(d);assert.ok(validateEmotionVideoDocument(d,{published:true}).length)}
})

test('preview cannot grant playback and session binding/expiry are checked before installing state',()=>{
 const {release,media}=fresh(),args={personaId:'mira',cameraGroup:'primary',initialFrameHash:media.anchorHash,now:EMOTION_TEST_NOW}
 assert.equal(normalizeEmotionPlaybackRelease(release,args),release)
 for(const patch of [{enabled:false},{status:'draft'},{preview:true},{personaId:'max'},{cameraGroup:'alternate'},
  {sessionId:''},{mode:'untrusted'},{expiresAt:EMOTION_TEST_NOW},{expiresAt:EMOTION_TEST_NOW+7200001}])
  assert.equal(normalizeEmotionPlaybackRelease({...release,...patch},args),null)
 const preview={...release,status:'draft',enabled:false,preview:true}
 assert.equal(normalizeEmotionPlaybackRelease(preview,args),null)
 assert.equal(normalizeEmotionPlaybackRelease(preview,{...args,technicalPreview:true}),preview)
 assert.equal(createEmotionPlaybackState({...media,width:480},{now:()=>EMOTION_TEST_NOW}),null)
})

test('server decision binds persona, session, sequence, mode and explicit positive intensity',()=>{
 const {release}=fresh(),valid=emotionDecision(release)
 assert.equal(acceptedEmotionDecision(valid,release).emotionId,'E02')
 for(const patch of [{source:'interim_asr'},{sessionId:'other'},{personaId:'max'},{mode:'friend'},
  {sequence:-1},{sequence:1.5},{emotionId:'E99'},{intensity:3},{priority:'distress',emotionId:'E07'}])
  assert.equal(acceptedEmotionDecision({...valid,...patch},release),null)
 assert.equal(acceptedEmotionDecision(valid,release,2),null)
 const therapist={...release,mode:'therapist'}
 assert.equal(acceptedEmotionDecision(emotionDecision(therapist,{intensity:2}),therapist),null)
 assert.ok(acceptedEmotionDecision(emotionDecision(therapist,{intensity:2,explicitPositive:true}),therapist))
})

test('planned endpoint is only for preload; actual completion commits it and the pose persists between turns',()=>{
 const {release,media}=fresh(),state=createEmotionPlaybackState(media,{now:()=>EMOTION_TEST_NOW})
 const entry=start(state,release);assert.equal(entry.id,'entry')
 assert.equal(state.snapshot().currentAnchorId,'mira:primary:A0')
 assert.equal(state.started(entry),true);assert.equal(state.started(entry),false)
 assert.equal(state.choose({kind:'presence'},{enabled:true}).id,'hold')
 assert.equal(state.snapshot().currentAnchorId,'mira:primary:A0')
 assert.equal(state.complete('foreign'),false);assert.equal(state.complete('entry'),true);assert.equal(state.complete('entry'),false)
 assert.equal(state.snapshot().currentAnchorId,'mira:primary:A1')
 assert.equal(start(state,release).id,'hold')
 state.accept({emotionDecision:emotionDecision(release,{sequence:0,emotionId:'E05',priority:'distress'})})
 assert.equal(state.snapshot().sequence,1)
 assert.equal(state.choose({kind:'speaking',emotionDecision:emotionDecision(release,{sequence:2,emotionId:'E05',priority:'distress'})},{enabled:true,failed:['hold']}).id,'return')
})

test('a verified new pose remains between replies when it has no additional HOLD take',()=>{
 const {release,media}=fresh();release.assets=release.assets.filter(a=>a.videoId!=='hold')
 const state=createEmotionPlaybackState(media,{now:()=>EMOTION_TEST_NOW})
 const entry=start(state,release);assert.equal(state.started(entry),true);assert.equal(state.complete('entry'),true)
 assert.equal(start(state,release,{sequence:2}),null,'do not fabricate return→entry just because another reply completed')
 assert.equal(state.snapshot().currentAnchorId,'mira:primary:A1')
 assert.equal(start(state,release,{sequence:3,emotionId:'E05',priority:'distress'}).id,'return')
})

test('only a real attested frame permits interruption; a timestamp near an anchor is not enough',()=>{
 const {release,media}=fresh(),entry=release.assets.find(a=>a.videoId==='entry')
 entry.safeCutPoints=[{frame:48,anchorId:'mira:primary:A0',frameHash:media.anchorHash,verified:true}]
 const state=createEmotionPlaybackState(media,{now:()=>EMOTION_TEST_NOW}),choice=start(state,release)
 state.started(choice)
 assert.equal(state.safeCutAt('entry',2),false,'same decision must not cut its own movement')
 state.accept({emotionDecision:emotionDecision(release,{sequence:2,emotionId:'E05',priority:'distress'})})
 for(const [id,time] of [['other',2],['entry',1.9],['entry',2.02],['entry',NaN]])assert.equal(state.safeCutAt(id,time),false)
 assert.equal(state.safeCutAt('entry',2),true)
 assert.equal(state.snapshot().inFlight,null)
 assert.equal(state.snapshot().currentAnchorId,'mira:primary:A0')
})

class Video{
 constructor(){this.listeners={};this.attrs={};this.callbacks=new Map();this.callbackSerial=0;this.readyState=0;this.currentSrc='';this._time=0;this.duration=NaN;this.ended=false;this.paused=true;this.playCount=0}
 addEventListener(n,f){(this.listeners[n]??=[]).push(f)}
 removeEventListener(n,f){this.listeners[n]=(this.listeners[n]||[]).filter(x=>x!==f)}
 emit(n){for(const f of [...this.listeners[n]||[]])f()}
 getAttribute(k){return this.attrs[k]||null} setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
 load(){this.currentSrc=this.attrs.src?'https://holistichouse.vercel.app'+this.attrs.src:'';this.readyState=0;this._time=0;this.ended=false;this.paused=true;this.videoWidth=0;this.videoHeight=0;this.duration=NaN}
 ready(){this.readyState=2;this.videoWidth=1080;this.videoHeight=1440;this.duration=5;this.emit('loadeddata')}
 pause(){this.paused=true} play(){this.paused=false;this.ended=false;this.playCount++;this.emit('playing');return Promise.resolve()}
 requestVideoFrameCallback(fn){const id=++this.callbackSerial;this.callbacks.set(id,fn);return id}
 cancelVideoFrameCallback(id){this.callbacks.delete(id)}
 frame(time=0){this._time=time;const pending=[...this.callbacks];for(const [id,fn]of pending){this.callbacks.delete(id);fn(0,{mediaTime:time})}}
 get currentTime(){return this._time}set currentTime(t){this._time=t;this.ended=false;this.emit('seeked')}
 end(){this._time=5;this.ended=true;this.paused=true;this.emit('ended')}
}
function playerFixture(patch=()=>{}){
 const {release,media}=fresh();patch(release)
 let now=EMOTION_TEST_NOW,visible=null,unavailable=0
 const states=[]
 const videos=[new Video(),new Video()],driver=createEmotionPlaybackState(media,{now:()=>now})
 const player=createReactionPlayback({media,videos,emotion:driver,onVisible:(_i,id)=>{visible=id},onUnavailable:()=>unavailable++,onState:state=>states.push(state)})
 return {release,media,videos,driver,player,states,visible:()=>visible,unavailable:()=>unavailable,setNow:v=>{now=v},update:p=>player.update({kind:'speaking',emotionDecision:emotionDecision(release,p)},true)}
}

test('real two-buffer protocol retains outgoing decoded frame through late preload and does not invent endpoints',()=>{
 const f=playerFixture();f.update();f.videos[0].ready()
 assert.equal(f.visible(),null,'loaded or playing does not prove a rendered frame')
 f.videos[0].frame();assert.equal(f.visible(),'entry')
 assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A0')
 assert.match(f.videos[1].getAttribute('src'),/hold.mp4$/)
 f.videos[0].end();assert.equal(f.visible(),'entry')
 assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A1')
 f.videos[1].ready();assert.equal(f.visible(),'entry')
 f.videos[1].frame();assert.equal(f.visible(),'hold')
 f.player.dispose();assert.ok(f.videos.every(v=>!v.getAttribute('src')&&v.callbacks.size===0))
})

test('a completed directed pose without a HOLD is a valid state, not an unavailable camera',()=>{
 const f=playerFixture(release=>{release.assets=release.assets.filter(a=>a.videoId!=='hold')})
 f.update();f.videos[0].ready();f.videos[0].frame();f.videos[0].end()
 assert.equal(f.visible(),'entry');assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A1')
 assert.equal(f.states.at(-1).currentAnchorId,'mira:primary:A1');assert.equal(f.states.at(-1).inFlight,null)
 assert.equal(f.unavailable(),0);assert.equal(f.player.snapshot().boundary,true)
 f.update({sequence:2});assert.equal(f.videos[1].getAttribute('src'),null);assert.equal(f.unavailable(),0)
 f.player.dispose()
})

test('hidden/resume retains movement progress; safety and expiry freeze the displayed frame without audio ownership',()=>{
 const f=playerFixture();f.update();f.videos[0].ready();f.videos[0].frame(1)
 const starts=f.videos[0].playCount
 f.player.update({kind:'speaking'},false)
 assert.equal(f.visible(),'entry');assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A0');assert.equal(f.videos[0].paused,true)
 f.player.update({kind:'speaking'},true);assert.equal(f.videos[0].playCount,starts+1);assert.equal(f.videos[0].currentTime,1)
 f.update({sequence:2,priority:'safety',emotionId:'E00'});assert.equal(f.videos[0].paused,true);assert.equal(f.visible(),'entry')
 f.update({sequence:3});assert.equal(f.videos[0].paused,false)
 f.setNow(f.release.expiresAt);f.videos[0].emit('timeupdate');assert.equal(f.videos[0].paused,true)
 assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A0');f.player.dispose()
})

test('safe-cut controller uses decoded frame callback, not timeupdate or predicted end, then discards stale preload',()=>{
 const f=playerFixture(release=>{release.assets[1].safeCutPoints=[{frame:48,anchorId:'mira:primary:A0',frameHash:'a'.repeat(64),verified:true}]})
 f.update();f.videos[0].ready();f.videos[0].frame(0)
 f.update({sequence:2,priority:'distress',emotionId:'E05'})
 f.videos[0]._time=2;f.videos[0].emit('timeupdate');assert.equal(f.driver.snapshot().inFlight,'entry')
 f.videos[0].frame(2);assert.equal(f.driver.snapshot().inFlight,null);assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A0')
 assert.equal(f.videos[0].paused,true);assert.equal(f.visible(),'entry')
 assert.match(f.videos[1].getAttribute('src'),/entry.mp4$/)
 f.player.dispose()
})

test('failed active media holds its last frame; a cross-origin same-path candidate is never displayed',()=>{
 const f=playerFixture();f.update();f.videos[0].ready();f.videos[0].frame(1)
 f.videos[0].emit('error');assert.equal(f.driver.snapshot().failedActive,true);assert.equal(f.visible(),'entry')
 f.update({sequence:2});assert.equal(f.videos[0].paused,true);assert.equal(f.driver.snapshot().currentAnchorId,'mira:primary:A0');f.player.dispose()
 const x=playerFixture();x.update();x.videos[0].currentSrc='https://foreign.invalid'+x.videos[0].getAttribute('src');x.videos[0].ready();x.videos[0].frame()
 assert.equal(x.visible(),null);assert.equal(x.videos[0].playCount,0);x.player.dispose()
})

test('Director projection follows completed safety/distress and keeps existing program modes',()=>{
 const base={personaId:'mira',sessionId:'session-1',sequence:2}
 assert.equal(serverEmotionMode({entryKind:'acquaintance'}),'friend')
 assert.equal(serverEmotionMode({}),'coach')
 assert.equal(coachDirectorEmotion({...base,result:{mode:'safety'}}).priority,'safety')
 assert.equal(coachDirectorEmotion({...base,result:{mode:'boundary'}}).priority,'boundary')
 const distressed=coachDirectorEmotion({...base,input:{message:'I am afraid, but I did it'},result:{mode:'ai',message:'You did it!'}})
 assert.equal(distressed.priority,'distress');assert.equal(distressed.explicitPositive,false)
 assert.equal(coachDirectorEmotion({...base,sequence:-1}),null)
})

test('the canonical passports bind all seven personas to eight authored assignments without admitting media',()=>{
 assert.equal(COACH_EMOTION_DEFINITIONS.length,8)
 assert.equal(Object.keys(COACH_EMOTION_PASSPORTS).length,7)
 const rows=Object.values(COACH_EMOTION_PASSPORTS).flat()
 assert.equal(rows.length,56);assert.equal(new Set(rows.map(row=>row.id)).size,56)
 assert.equal(COACH_EMOTION_PASSPORTS.mira.find(row=>row.emotionId==='E04').meaning,'Любящее принятие')
 assert.equal(COACH_EMOTION_PASSPORTS.genie.find(row=>row.emotionId==='E07').meaning,'Восторженное удивление')
 assert.equal(rows.some(row=>row.runtimeApproved||row.src),false)
})

test('E07 requires both explicit progress and joy plus an admitted individual take; distress and ambiguity veto it',()=>{
 const base={personaId:'mira',sessionId:'session-1',sequence:2,availableEmotionIds:['E00','E06','E07'],result:{message:'Well done, you managed it.'}}
 for(const message of ["I did it. I'm so happy!",'Я справилась! Я так рада!','Lo logré, estoy muy feliz.']){
  const result=coachDirectorEmotion({...base,input:{message}})
  assert.equal(result.emotionId,'E07');assert.equal(result.explicitPositive,true)
  assert.notEqual(coachDirectorEmotion({...base,input:{message},availableEmotionIds:['E00','E06']}).emotionId,'E07')
 }
 for(const message of ["I am happy.",'I did it.','I am afraid, but I did it. I am happy.',"Maybe I did it. I'm happy.","She said I did it. I'm happy."])
  assert.notEqual(coachDirectorEmotion({...base,input:{message}}).emotionId,'E07')
 for(const mode of ['safety','boundary'])assert.equal(coachDirectorEmotion({...base,input:{message:"I did it. I'm happy."},result:{...base.result,mode}}).emotionId,'E00')
})

test('a transport thinking cue uses an admitted E03 take without replacing the completed server decision',()=>{
 const {release,media}=fresh();release.assets.find(a=>a.videoId==='entry').emotionIds=['E03']
 const state=createEmotionPlaybackState(media,{now:()=>EMOTION_TEST_NOW})
 const next={kind:'thinking',emotionDecision:emotionDecision(release,{sequence:0})}
 const choice=state.choose(next,{enabled:true})
 assert.equal(choice.id,'entry');assert.equal(choice.emotionId,'E03')
 assert.equal(state.snapshot().sequence,0);assert.equal(state.snapshot().currentEmotionId,'E02')
 assert.equal(state.started(choice),true);assert.equal(state.complete(choice.id),true)
 assert.equal(state.snapshot().heldEmotionId,'E03')
 const distressed=state.choose({kind:'thinking',emotionDecision:emotionDecision(release,{sequence:1,emotionId:'E05',priority:'distress'})},{enabled:true})
 assert.equal(distressed.emotionId,'E05');assert.equal(state.snapshot().currentEmotionId,'E05')
})

test('a held pose cannot bypass the mode cap through an overly bright HOLD',()=>{
 const {release,media}=fresh();release.assets.find(a=>a.videoId==='hold').intensity=3
 const state=createEmotionPlaybackState(media,{now:()=>EMOTION_TEST_NOW})
 const entry=start(state,release);state.started(entry);state.complete(entry.id)
 assert.equal(start(state,release,{sequence:2}),null)
 assert.equal(state.snapshot().currentAnchorId,'mira:primary:A1')
})

test('HOLD completion preserves the original pose-arrival time so a queued decision can leave',()=>{
 const {release,media}=fresh();release.policy={holdMs:1000}
 let now=EMOTION_TEST_NOW
 const state=createEmotionPlaybackState(media,{now:()=>now})
 const entry=start(state,release);state.started(entry);now+=5000;state.complete(entry.id)
 const held=start(state,release,{sequence:2,emotionId:'E05'})
 assert.equal(held.id,'hold');state.started(held);now+=5000;state.complete(held.id)
 assert.equal(start(state,release,{sequence:2,emotionId:'E05'}).id,'return')
})

test('a finite dwell without HOLD wakes once and then follows the pending route; pause cancels it',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const f=playerFixture(release=>{release.policy={holdMs:1000};release.assets=release.assets.filter(a=>a.videoId!=='hold')})
 f.update();f.videos[0].ready();f.videos[0].frame();f.videos[0].end()
 f.update({sequence:2,emotionId:'E05'})
 assert.equal(f.videos[1].getAttribute('src'),null)
 f.setNow(EMOTION_TEST_NOW+1000);t.mock.timers.tick(1000)
 assert.match(f.videos[1].getAttribute('src'),/return.mp4$/)
 f.player.update({kind:'speaking'},false);f.setNow(EMOTION_TEST_NOW+2000);t.mock.timers.tick(1000)
 assert.ok(f.videos.every(v=>v.paused));f.player.dispose()
})

test('real native Live checkpoint output retains the existing safety and stop veto in visual projection',()=>{
 for(const [message,priority] of [['I may hurt myself.','safety'],['Please stop this conversation.','boundary']]){
  const input={personaId:'mira',locale:'en',settings:{},consent:true,voiceConsent:true,trainingUseConsent:true,
   message,turns:[],elapsedSeconds:50}
  const result=geminiFreeLiveCheckpoint(input)
  assert.equal(result.mode,undefined,'exercise actual checkpoint shape instead of a fabricated safety-mode response')
  const decision=coachDirectorEmotion({personaId:'mira',sessionId:'session-1',sequence:2,input,result})
  assert.equal(decision.priority,priority);assert.equal(decision.emotionId,'E00')
  const {release,media}=fresh();release.sessionId='session-1'
  const state=createEmotionPlaybackState(media,{now:()=>EMOTION_TEST_NOW})
  assert.equal(state.choose({kind:'speaking',emotionDecision:{...decision,mode:release.mode}},{enabled:true}),null)
 }
})

test('a delayed accepted method handshake cannot pin visuals after the current visit changes',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const apply=source.slice(source.indexOf('  function applyEmotionResponse('),source.indexOf('  useEffect(()=>{',source.indexOf('  function applyEmotionResponse(')))
 const ensure=source.slice(source.indexOf('  async function ensureCoachMethodSession('),source.indexOf('  async function rateCoachAnswer('))
 for(const change of ['method','ended','acquaintance','persona']){
  let answer,called=false,changes=0
  const methodSession={methodSessionId:'old-session',methodId:'grow',accountId:'owner'}
  const scope={current:{personaId:'mira',sessionId:'old-session',accountId:'owner'}},entry={current:null},pinned={current:null}
  const api=runInNewContext(apply+'\n'+ensure+'\n({ensureCoachMethodSession,applyEmotionResponse})',{
   personaId:'mira',methodSession,methodHandshake:{current:null},protocolOwnerRef:{current:'owner'},
   emotionMethodScope:scope,currentAcquaintanceEntry:entry,emotionReleaseRef:pinned,
   setEmotionRelease:()=>changes++,setEmotionDecision:()=>changes++,setEmotionSuspended:()=>changes++,
   selectedCourseId:'introductory',conversationalScenarioVersion:null,directRecoveryOrigin:{current:null},
   directRecovery:{current:{headers:async()=>({'X-HH-Coach-Recovery':'synthetic-proof'})}},
   AbortController,setTimeout,clearTimeout,fetch:()=>{called=true;return new Promise(resolve=>{answer=resolve})},
  })
  const pending=api.ensureCoachMethodSession()
  await new Promise(resolve=>setImmediate(resolve));assert.equal(called,true)
  if(change==='method')scope.current={...scope.current,sessionId:'new-session'}
  if(change==='ended')scope.current={...scope.current,sessionId:null}
  if(change==='acquaintance')entry.current={accountId:'owner',operationId:'new-visit'}
  if(change==='persona')scope.current={...scope.current,personaId:'harry'}
  const decision=emotionDecision(emotionRelease(undefined,{sessionId:'old-session'}))
  const result={...methodSession,started:true,emotionVideo:{personaId:'mira',sessionId:'old-session',releaseId:'pilot',revision:1,status:'published',enabled:true},
   emotionState:{enabled:true,releaseId:'pilot',sessionId:'old-session',decision}}
  answer({ok:true,json:async()=>result})
  assert.equal(await pending,true,'visual rejection must not rewrite the existing accepted handshake authority')
  assert.equal(pinned.current,null,change);assert.equal(changes,0,change)
  pinned.current={sessionId:change==='method'?'new-session':'current-visit'}
  api.applyEmotionResponse({emotionState:{enabled:false}})
  assert.equal(changes,0,'a late disabled response must not pause the replacement visit: '+change)
 }
})

test('current visit visual metadata is accepted; stale acquaintance/disabled responses cannot alter it',()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const body=source.slice(source.indexOf('  function applyEmotionResponse('),source.indexOf('  useEffect(()=>{',source.indexOf('  function applyEmotionResponse(')))
 const entry={accountId:'owner',operationId:'current'},current={current:entry},scope={current:{personaId:'mira',sessionId:null,accountId:null}}
 const pinned={current:null},owner={current:'owner'};let changes=0,suspended=null
 const apply=runInNewContext(body+'\napplyEmotionResponse',{
  personaId:'mira',emotionMethodScope:scope,currentAcquaintanceEntry:current,emotionReleaseRef:pinned,protocolOwnerRef:owner,
  setEmotionRelease:()=>changes++,setEmotionDecision:()=>changes++,setEmotionSuspended:v=>{suspended=v;changes++},
 })
 const result={emotionVideo:{personaId:'mira',sessionId:'encounter',releaseId:'pilot',revision:1,status:'published',enabled:true},
  emotionState:{enabled:true,releaseId:'pilot',sessionId:'encounter',decision:{personaId:'mira',sessionId:'encounter',sequence:1}}}
 apply(result,{initial:true,sessionId:'encounter',entry})
 assert.equal(pinned.current.sessionId,'encounter');assert.equal(suspended,false)
 changes=0
 apply({emotionState:{enabled:false}},{entry:{...entry}})
 assert.equal(changes,0);assert.equal(suspended,false)
 apply({emotionState:{enabled:false}},{entry})
 assert.equal(suspended,true)
 changes=0;owner.current='another-owner'
 apply(result,{initial:true,sessionId:'encounter',entry})
 assert.equal(changes,0)
})
