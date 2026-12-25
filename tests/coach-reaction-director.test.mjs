import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {initialCoachMicActivity,stepCoachMicActivity,classifyClientReactionText,coachReactionIntent,chooseCoachReaction,coachReactionCanStart,COACH_REACTION_PROFILES,coachExplicitFarewell,selectCoachReactionCameraGroup} from '../lib/coaching/coach-reaction-director.mjs'
import {createReactionPlayback} from '../lib/coaching/coach-reaction-playback.mjs'
import {REACTION_V4_ANCHORS,REACTION_V4_BLOCKS,REACTION_V4_ROOT,REACTION_V5_ALL_BLOCKS,reactionCameraGroup,MAX_COACH_REACTION_FRAMES,coachReactionDurationAllowed,reactionV4File,reactionV4Poster,releasedReactionMedia,COACH_PRESENTATION_LOOPS,isCoachPresentationContext,releasedCoachPresentationLoop,coachPresentationMetadataMatches,coachPresentationOpening,HARRY_PRESENTATION_OPENING,COACH_ORIGINAL_OPENINGS,COACH_PROTECTED_PRESENCE,protectedCoachPresence} from '../lib/coaching/coach-reaction-v4-registry.mjs'
import {REACTION_V4_RELEASED,REACTION_V5_CAMERA_GROUPS} from '../lib/coaching/coach-reaction-v4-release.mjs'
import {COACH_REACTION_QUALITY_AUDIT,coachReactionQualityEligible,qualityScreenedReactionMedia,qualityScreenedPresentation,qualityScreenedPublicPresence,coachPresentationReturn,COACH_PUBLIC_RETURN_PLAN} from '../lib/coaching/coach-reaction-quality.mjs'
import {planEmotionVideo,RELEASED_EMOTION_PILOT_LOOPS} from '../lib/coaching/coach-emotion-video-planner.mjs'

test('speech activity: open microphone alone is not a client turn; hysteresis and expiry',()=>{
 let s=initialCoachMicActivity()
 s=stepCoachMicActivity(s,.20,0,'listening');assert.equal(s.active,false)
 s=stepCoachMicActivity(s,.20,130,'listening');assert.equal(s.active,true)
 s=stepCoachMicActivity(s,.10,150,'listening');assert.equal(s.active,true)
 s=stepCoachMicActivity(s,.02,200,'listening')
 s=stepCoachMicActivity(s,.02,600,'listening');assert.equal(s.active,true)
 s=stepCoachMicActivity(s,.02,660,'listening');assert.equal(s.active,false)
 s=stepCoachMicActivity(s,.20,800,'listening')
 s=stepCoachMicActivity(s,.20,940,'listening');assert.equal(s.active,true)
 assert.equal(stepCoachMicActivity(s,.2,2000,'listening').active,false)
 assert.equal(stepCoachMicActivity(s,1,950,'speaking').active,false)
})
test('visual intent follows actual speaker, not stale coach text or an open microphone',()=>{
 assert.deepEqual(coachReactionIntent({phase:'listening',coachScene:'encourage'}),{kind:'presence',speaker:'none',scene:'calm',reason:'open-mic-silence',turnKey:0})
 assert.equal(coachReactionIntent({phase:'listening',micActive:true,coachScene:'encourage'}).kind,'listening')
 assert.equal(coachReactionIntent({phase:'listening',micActive:true,clientText:'Мне интересно, почему?'}).kind,'interest')
 assert.equal(coachReactionIntent({phase:'speaking',micActive:true}).speaker,'coach')
 assert.equal(coachReactionIntent({phase:'thinking',micActive:true}).kind,'thinking')
 assert.equal(coachReactionIntent({phase:'loading'}).kind,'thinking')
 assert.equal(coachReactionIntent({phase:'speaking',paused:true}).kind,'hold')
})
test('distress and safety take precedence over positive cues in supported languages',()=>{
 for(const text of ['Мне страшно, но у меня получилось','I am afraid, but I did it','Tengo miedo, pero lo logré']){
  assert.equal(classifyClientReactionText(text),'distress')
  assert.equal(coachReactionIntent({phase:'speaking',clientText:text,coachScene:'encourage'}).kind,'empathy')
 }
 assert.equal(coachReactionIntent({phase:'speaking',stage:'safety',coachScene:'encourage'}).kind,'hold')
 assert.equal(coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:'I did it'}).kind,'encouragement')
 assert.equal(coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:'I am not happy'}).kind,'empathy')
 assert.equal(coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:'Maybe'}).kind,'speaking')
})
test('approved persona blocks only; no synthetic empathy, cross-camera, or repeated greeting',()=>{
 const ids=['HAR-01','HAR-02','HAR-03A']
 const smile=coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:'I did it',turnKey:4})
 const p=chooseCoachReaction('harry',smile,ids)
 assert.equal(p.id,'HAR-02');assert.equal(p.once,true)
 assert.equal(chooseCoachReaction('harry',smile,ids,[p.key]).id,'HAR-01')
 assert.equal(chooseCoachReaction('harry',smile,['HAR-A01','HAR-01']).id,'HAR-01')
 assert.equal(chooseCoachReaction('harry',coachReactionIntent({phase:'speaking',stage:'safety'}),ids),null)
 const welcome=chooseCoachReaction('merlin',coachReactionIntent({phase:'greeting'}),['MER-01'])
 assert.equal(welcome.id,'MER-01')
 assert.equal(chooseCoachReaction('merlin',coachReactionIntent({phase:'greeting',turnKey:9}),['MER-01'],[welcome.key]),null)
 assert.equal(chooseCoachReaction('merlin',coachReactionIntent({phase:'listening',micActive:true}),['MER-01']),null)
 assert.equal(chooseCoachReaction('caesar',smile,ids),null)
 assert.equal(chooseCoachReaction('sofia',coachReactionIntent({phase:'thinking'}),['SOF-01','SOF-02']).id,'SOF-02')
 assert.equal(chooseCoachReaction('genie',smile,['SAM-01','SAM-02','SAM-03B']).id,'SAM-03B')
 assert.equal(coachReactionCanStart({playing:true,ready:true,sameAnchor:true}),false)
 assert.equal(coachReactionCanStart({playing:true,atBoundary:true,ready:true,sameAnchor:true}),true)
 assert.equal(coachReactionCanStart({ready:true,sameAnchor:false}),false)
})
class FakeVideo{
 constructor(){this.listeners={};this.attrs={};this.videoWidth=0;this.videoHeight=0;this.readyState=0;this.duration=NaN;this.currentSrc='';this._time=0;this.ended=false;this.playCount=0;this.pauseCount=0}
 addEventListener(n,f){(this.listeners[n]??=[]).push(f)}
 removeEventListener(n,f){this.listeners[n]=(this.listeners[n]||[]).filter(x=>x!==f)}
 emit(n){if(n==='error')this.error={code:4};for(const f of [...(this.listeners[n]||[])])f()}
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]||null}
 removeAttribute(k){delete this.attrs[k]}
 load(){this.error=null;this.currentSrc=this.attrs.src||'';this.readyState=0;this.duration=NaN;this.videoWidth=0;this.videoHeight=0;this._time=0;this.ended=false}
 ready(w=1080,h=1890,duration=5){this.videoWidth=w;this.videoHeight=h;this.duration=duration;this.readyState=2;this.emit('loadeddata')}
 pause(){this.pauseCount++}
 play(){this.playCount++;this.ended=false;this.emit('playing');return Promise.resolve()}
 get currentTime(){return this._time}
 set currentTime(t){this._time=t;this.ended=false;this.emit('seeked')}
 end(){this._time=5;this.ended=true;this.emit('ended')}
}
function fixture(){
 const videos=[new FakeVideo(),new FakeVideo()]
 let visible=null
 const media={coach:'harry',width:1080,height:1890,anchorHash:'hash',
   blocks:['HAR-01','HAR-02','HAR-03A'].map(id=>({id,src:'/media/'+id+'.mp4',width:1080,height:1890,anchorHash:'hash',duration:5}))}
 const player=createReactionPlayback({media,videos,onVisible:(_,id)=>{visible=id}})
 return {player,videos,visible:()=>visible}
}
const listening=()=>coachReactionIntent({phase:'listening',micActive:true})
const smile=()=>coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:'I did it',turnKey:1})
test('double buffer: retain outgoing frame until current clip ends and candidate is ready',()=>{
 const {player,videos,visible}=fixture()
 player.update(listening(),true)
 assert.equal(videos[0].getAttribute('src'),'/media/HAR-01.mp4');assert.equal(visible(),null)
 videos[0].ready();assert.equal(visible(),'HAR-01')
 player.update(smile(),true);assert.equal(videos[1].getAttribute('src'),'/media/HAR-02.mp4')
 videos[0].end();assert.equal(visible(),'HAR-01')
 videos[1].ready();assert.equal(visible(),'HAR-02')
 videos[1].end();videos[0].ready();assert.equal(visible(),'HAR-01')
 player.update(smile(),true);assert.equal(player.snapshot().used.length,1)
 player.dispose();assert.ok(videos.every(v=>v.getAttribute('src')===null))
})
test('opt-in emotion playback requires the exact verified first-party source, digest and closed loop',()=>{
 const src='/media/mira-neutral.mp4',sha256='a'.repeat(64)
 const block={id:'MIRA-NEUTRAL',src,sha256,width:1080,height:1512,anchorHash:'contact',duration:5}
 const verified={videoId:'mira:neutral:v2',runtimeCharacterId:'mira',cameraGroup:'primary',runtimeApproved:true,
  qualityStatus:'approved',anchorEvidence:'verified',startAnchorId:'contact',endAnchorId:'contact',
  permanentPlaybackUrl:'https://holistichouse.vercel.app'+src,playbackSha256:sha256,emotionIds:['E00']}
 for(const patch of [null,{playbackSha256:'b'.repeat(64)},{restoredPlaybackUrl:'https://example.com'+src},
  {endAnchorId:'other'},{cameraGroup:'alternate'},{runtimeApproved:false}]){
  const videos=[new FakeVideo(),new FakeVideo()]
  const player=createReactionPlayback({videos,media:{coach:'mira',blocks:[block],emotionAssets:[{...verified,...patch}],
   width:block.width,height:block.height,anchorHash:block.anchorHash}})
  player.update(listening(),true)
  assert.equal(videos[0].getAttribute('src'),patch===null?src:null)
  if(patch===null){
   videos[0].ready(block.width,block.height,block.duration)
   assert.equal(videos[0].playCount,1)
  }
  player.dispose()
 }
})
test('preloaded media does not cut a current action; stale request is discarded at the boundary',()=>{
 const {player,videos,visible}=fixture()
 player.update(listening(),true);videos[0].ready()
 player.update(smile(),true);videos[1].ready()
 assert.equal(visible(),'HAR-01');assert.equal(videos[1].playCount,0)
 player.update({...listening(),turnKey:2},true);videos[0].end()
 assert.equal(visible(),'HAR-01');assert.equal(videos[1].playCount,0)
 videos[1].ready();assert.equal(visible(),'HAR-01')
 player.dispose()
})
test('distress retains neutral motion; hidden tab and invalid resolution hold without restarting audio',()=>{
 const {player,videos,visible}=fixture()
 player.update(listening(),true);videos[0].ready()
 player.update(coachReactionIntent({phase:'listening',micActive:true,clientText:'I am afraid'}),true)
 assert.equal(visible(),'HAR-01');assert.equal(player.snapshot().active,'HAR-01')
 videos[1].ready();videos[0].end();assert.equal(visible(),'HAR-01');assert.equal(player.snapshot().active,'HAR-01')
 player.update(listening(),true);assert.equal(visible(),'HAR-01')
 player.update(listening(),false);assert.equal(visible(),null)
 player.dispose()
 const z=fixture();z.player.update(listening(),true);z.videos[0].ready(480,672)
 assert.equal(z.visible(),null);assert.ok(z.player.snapshot().failed.includes('HAR-01'))
 z.player.dispose()
})
test('canonical V5 registry: eighteen blocks in seven independently verified original-camera groups',()=>{
 assert.equal(Object.keys(REACTION_V4_ANCHORS).length,7)
 assert.equal(Object.keys(REACTION_V4_BLOCKS).length,18)
 for(const [id,b] of Object.entries(REACTION_V4_BLOCKS)){
  const a=REACTION_V4_ANCHORS[b.coach]
  assert.equal(b.anchorHash,a.hash);assert.equal(a.width,1080)
  assert.equal(b.sha256.length,64);assert.ok(b.size>0)
  assert.ok(reactionV4File(id).endsWith('.mp4'));assert.ok(Number.isInteger(b.frames)&&b.frames<=MAX_COACH_REACTION_FRAMES);assert.ok(coachReactionDurationAllowed(b.frames/24))
 }
 assert.equal(releasedReactionMedia('harry',[]),null)
 assert.equal(releasedReactionMedia('caesar',['caesar']),null)
 const m=releasedReactionMedia('harry',['harry'])
 assert.equal(m.blocks.length,5);assert.ok(m.blocks.every(b=>b.src.startsWith(REACTION_V4_ROOT)&&b.anchorHash===m.anchorHash))
})
test('10.20-second cap rejects archived or oversized reaction metadata before display',()=>{
 assert.equal(MAX_COACH_REACTION_FRAMES,244)
 assert.equal(coachReactionDurationAllowed(244/24),true)
 assert.equal(coachReactionDurationAllowed(245/24),false)
 assert.equal(coachReactionDurationAllowed(Infinity),false)
 assert.equal(reactionV4File('HAR-03'),null)
 assert.equal(reactionV4File('SAM-03'),null)
 const z=fixture();z.player.update(listening(),true);z.videos[0].ready(1080,1890,10.21)
 assert.equal(z.visible(),null);assert.ok(z.player.snapshot().failed.includes('HAR-01'));z.player.dispose()
 const ids=['HAR-01','HAR-02','HAR-03A','HAR-03B','HAR-03C']
 const base=coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:'I did it'})
 assert.deepEqual([0,1,2].map(turnKey=>chooseCoachReaction('harry',{...base,turnKey},ids).id),['HAR-02','HAR-03B','HAR-02'])
 assert.deepEqual([0,1].map(turnKey=>chooseCoachReaction('genie',{...base,turnKey},['SAM-01','SAM-02','SAM-03A','SAM-03B']).id),['SAM-03B','SAM-03B'])
})
test('enabled V4 groups have all byte-verified first-party media and anchors, not provider links',()=>{
 const root=new URL('../public'+REACTION_V4_ROOT,import.meta.url)
 const verify=(name,sha,size)=>{
  const file=new URL(name,root)
  assert.ok(existsSync(file),'missing released media '+name)
  const data=readFileSync(file)
  if(size)assert.equal(data.length,size)
  assert.equal(createHash('sha256').update(data).digest('hex'),sha,name)
 }
 for(const token of REACTION_V4_RELEASED){
  const [group,coach]=token.includes(':')?token.split(':'):['primary',token]
  const selected=reactionCameraGroup(coach,group);assert.ok(selected)
  verify(reactionV4Poster(coach,group),selected.anchor.pngSha256)
  for(const [id,b] of selected.entries)verify(reactionV4File(id),b.sha256,b.size)
 }
})
test('canonical session wires the sole admitted Live engine to the local director without another voice owner',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const session=read('components/my-coach-live-dialogue.jsx')
 const motion=read('components/my-coach-motion-media.jsx')
 const player=read('components/coach-reaction-director-media.jsx')
 assert.equal((session.match(/reactionActivity\.observe\(level\)/g)||[]).length,1)
 assert.match(session,/liveVoiceSelected&&liveVoiceReady\?<MyCoachGeminiLive/)
 assert.doesNotMatch(session,/<MyCoachSpeechLoop\b|import MyCoachSpeechLoop/)
 assert.ok(session.includes('reactionIntent={reactionIntent}'))
 assert.equal((session.match(/onVoiceStateChange=\{handleVoiceStateChange\}/g)||[]).length,1)
 assert.match(session,/function handleVoiceStateChange\(next\)\{[\s\S]*?setVoiceState\(next\)/)
 assert.match(session,/function handleVoiceStateChange\(next\)\{[\s\S]*?freezeActiveClock\(\)/)
 assert.ok(session.includes('turnKey:turns.filter(turn=>turn.role==='))
 assert.ok(motion.includes('releasedReactionMedia(personaId,REACTION_V4_RELEASED,cameraGroup)'))
 assert.ok(motion.includes('data-coach-reaction-mode'))
 assert.ok(player.includes('createReactionPlayback'))
 assert.ok(player.includes('muted playsInline preload="none"'))
 assert.doesNotMatch(player,/getUserMedia|fetch\(|speechSynthesis|AudioContext/)
})

test('mapped video roles stay camera-scoped and rejected takes remain outside active routing',()=>{
 const covered=new Set()
 for(const [group,profiles] of Object.entries(COACH_REACTION_PROFILES)){
  for(const [coach,profile] of Object.entries(profiles)){
   const media=releasedReactionMedia(coach,[group+':'+coach],group)
   assert.ok(media)
   const ids=new Set(media.blocks.map(b=>b.id))
   for(const kind of ['presence','listening','speaking','greeting','farewell','thinking','interest','understanding','encouragement','closure']){
    assert.ok(Array.isArray(profile[kind]),coach+':'+kind)
    for(const id of profile[kind]){
     assert.ok(ids.has(id),group+':'+coach+':'+id)
     covered.add(id)
    }
   }
  }
 }
 assert.equal(Object.keys(REACTION_V5_ALL_BLOCKS).length,31)
 for(const id of ['HAR-03A','HAR-03C','SAM-03A','MIR-A01','MIR-A02','SAM-A01','SAM-A02']){
  assert.equal(covered.has(id),false,id)
 }
 assert.deepEqual(COACH_REACTION_PROFILES.primary.max.empathy,[])
 assert.deepEqual(COACH_REACTION_PROFILES.primary.harry.thinking,[])
 assert.deepEqual(COACH_REACTION_PROFILES.primary.harry.interest,[])
 assert.equal(releasedReactionMedia('harry',['primary:harry'],'alternate'),null)
})
test('Mira pilot keeps all 43 unreviewed versions out of playback and leaves other coaches on vetted neutral or hold',()=>{
 const inventory=JSON.parse(readFileSync(new URL('../lib/coaching/coach-emotion-video-registry.json',import.meta.url))).assets
 assert.equal(new Set(inventory.map(a=>a.videoId)).size,43)
 assert.equal(inventory.filter(a=>a.runtimeApproved).length,0)
 assert.deepEqual(RELEASED_EMOTION_PILOT_LOOPS,[])
 for(const asset of inventory){
  const request={assets:[asset],characterId:asset.runtimeCharacterId,cameraGroup:asset.cameraGroup,
   currentAnchorId:asset.startAnchorId,intent:{kind:'presence'},sessionActive:true}
  assert.equal(planEmotionVideo(request),null,asset.videoId)
 }
 const empathy={kind:'empathy',speaker:'client'}
 assert.equal(chooseCoachReaction('max',empathy,['MAX-01','MAX-02']).id,'MAX-01')
 assert.equal(chooseCoachReaction('max',empathy,['MAX-02']),null)
 assert.equal(chooseCoachReaction('merlin',{kind:'presence'},['MER-N02','MER-01']),null)
 assert.equal(chooseCoachReaction('alex',{kind:'encouragement'},['ALX-A02'],[],{group:'alternate'}),null)
 assert.equal(chooseCoachReaction('sofia',{kind:'interest'},['SOF-01']),null)
 assert.equal(chooseCoachReaction('mira',{kind:'interest'},['MIR-02','MIR-02~exact-v8']),null)
 assert.equal(chooseCoachReaction('mira',{kind:'interest'},['MIR-01','MIR-02']).id,'MIR-01')
 const nonPilot={videoId:'alex:test:v1',runtimeCharacterId:'alex',cameraGroup:'primary',runtimeApproved:true,
  qualityStatus:'approved',anchorEvidence:'verified',startAnchorId:'a',endAnchorId:'a',emotionIds:['E00'],
  permanentPlaybackUrl:'https://holistichouse.vercel.app/media/verified.mp4'}
 assert.equal(planEmotionVideo({assets:[nonPilot],characterId:'alex',cameraGroup:'primary',currentAnchorId:'a',
  intent:{kind:'presence'},sessionActive:true}),null)
})
test('fallback depends on speech ownership; opening and farewell are explicit and one-shot',()=>{
 const ids=['HAR-01','HAR-02','HAR-03A','HAR-03B','HAR-03C']
 const intents=[coachReactionIntent({phase:'listening',micActive:true}),coachReactionIntent({phase:'speaking'}),coachReactionIntent({phase:'greeting'}),coachReactionIntent({phase:'speaking',coachText:'Спасибо за разговор. До встречи!'})]
 assert.deepEqual(intents.map(x=>x.kind),['listening','speaking','greeting','farewell'])
 assert.deepEqual(intents.map(x=>chooseCoachReaction('harry',x,ids).id),['HAR-01','HAR-01','HAR-01','HAR-02'])
 assert.equal(coachReactionIntent({phase:'speaking',coachScene:'closure'}).kind,'closure')
 assert.equal(coachReactionIntent({phase:'speaking',closing:true}).kind,'farewell')
 for(const text of ['Goodbye.','До свидания!','Hasta luego.'])assert.ok(coachExplicitFarewell(text))
 assert.equal(coachExplicitFarewell('What does goodbye mean?'),false)
 const farewell=chooseCoachReaction('harry',intents[3],ids)
 assert.equal(chooseCoachReaction('harry',intents[3],ids,[farewell.key]),null)
})
test('short farewell remains queued after coach audio ends, but never delays audio or cuts the current take',()=>{
 const {player,videos,visible}=fixture()
 player.update({...listening(),turnKey:4},true);videos[0].ready()
 const close=coachReactionIntent({phase:'speaking',coachText:'Goodbye.',turnKey:4})
 player.update(close,true);videos[1].ready()
 assert.equal(player.snapshot().queued,'farewell')
 player.update(coachReactionIntent({phase:'idle',turnKey:4}),true)
 assert.equal(visible(),'HAR-01');assert.equal(videos[1].playCount,0)
 videos[0].end();assert.equal(visible(),'HAR-02')
 assert.equal(player.snapshot().queued,null);player.dispose()
})
test('repeated neutral blocks preload on the hidden layer, ordinary discomfort continues neutral motion',()=>{
 const {player,videos,visible}=fixture();player.update(listening(),true);videos[0].ready()
 assert.equal(videos[1].getAttribute('src'),'/media/HAR-01.mp4')
 videos[1].ready()
 assert.equal(videos[1].playCount,0)
 videos[0].end();assert.equal(videos[1].playCount,1);assert.equal(visible(),'HAR-01')
 player.update(coachReactionIntent({phase:'speaking',coachScene:'empathy'}),true)
 assert.equal(visible(),'HAR-01');videos[0].ready();videos[1].end();assert.equal(visible(),'HAR-01')
 player.dispose()
})
test('hard safety hold overrides a queued celebration immediately',()=>{
 const {player,videos,visible}=fixture();player.update(listening(),true);videos[0].ready();player.update(smile(),true)
 player.update(coachReactionIntent({phase:'speaking',stage:'safety'}),true)
 assert.equal(visible(),null);assert.equal(player.snapshot().queued,null);player.dispose()
})

test('every public presentation uses one released, short, contact-sealed MP4 with matching poster',()=>{
 const coaches=['mira','alex','sofia','max','merlin','harry','genie']
 for(const group of ['primary','alternate']){
  assert.equal(Object.keys(COACH_PRESENTATION_LOOPS[group]).length,7)
  for(const coach of coaches){
   const released=[group+':'+coach]
   const m=releasedCoachPresentationLoop(coach,released,group)
   const b=REACTION_V5_ALL_BLOCKS[m.id]
   assert.equal(b.coach,coach)
   assert.equal(m.anchorHash,b.anchorHash)
   assert.equal(m.anchorHash,reactionCameraGroup(coach,group).anchor.hash)
   assert.equal(m.poster,REACTION_V4_ROOT+reactionV4Poster(coach,group))
   assert.ok(m.src.startsWith(REACTION_V4_ROOT)&&m.src.endsWith('.mp4'))
   assert.ok(coachReactionDurationAllowed(m.duration))
   assert.ok(coachPresentationMetadataMatches(m,{videoWidth:m.width,videoHeight:m.height,duration:m.duration+.001}))
   assert.equal(coachPresentationMetadataMatches(m,{videoWidth:480,videoHeight:672,duration:m.duration}),false)
   assert.equal(coachPresentationMetadataMatches(m,{videoWidth:m.width,videoHeight:m.height,duration:10.21}),false)
   assert.equal(releasedCoachPresentationLoop(coach,[],group),null)
  }
 }
 assert.equal(releasedCoachPresentationLoop('merlin',['primary:merlin']).id,'MER-01')
 assert.equal(releasedCoachPresentationLoop('caesar',['primary:caesar']),null)
 assert.equal(releasedCoachPresentationLoop('merlin',['alternate:merlin'],'primary'),null)
})
test('presentation contexts use a stable source independent of greeting audio and fail closed',()=>{
 assert.ok(isCoachPresentationContext('greeting'))
 assert.ok(isCoachPresentationContext('hero'))
 assert.ok(isCoachPresentationContext('avatar',true))
 assert.equal(isCoachPresentationContext('avatar'),false)
 assert.equal(isCoachPresentationContext('card'),false)
 assert.equal(isCoachPresentationContext('session',true),false)
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const motion=read('components/my-coach-motion-media.jsx')
 const gate=read('components/my-coach-greeting-gate.jsx')
 const catalog=read('components/my-coach-catalog.jsx')
 assert.ok(gate.includes('phase="greeting" context="greeting"'))
 assert.ok(catalog.includes('phase="greeting" context="hero"'))
 assert.ok(catalog.includes('phase="greeting" context="avatar" presentationLoop'))
 assert.ok(motion.includes("const isModuleMotion=Boolean(moduleMotion)"))
 assert.ok(motion.includes('const moduleSource=coachModuleMotionSource(moduleMotion,{sessionContext,presentationActive,openingDone:openingDone===personaId,failed:failedLegacy})'))
 assert.ok(motion.includes('const src=isModuleMotion?moduleSource:presentationActive?(activePresentation?.src||null):reserveSrc'))
 assert.ok(motion.includes('[presentationActive,personaId]'))
 const layers=read('components/coach-presentation-layers.jsx')
 const css=read('components/my-coach-motion-media.module.css')
 assert.ok(motion.includes('presentationActive?<CoachPresentationLayers key={personaId}'))
 assert.ok(layers.includes("loop={videoRole==='presence'} playsInline preload={!src?'none':(videoRole==='opening'||publicGreeting&&videoRole===role)?'auto':'metadata'}"))
 assert.ok(layers.includes('onLoadedMetadata={event=>metadata(event.currentTarget,clip,videoRole)}'))
 assert.ok(layers.includes("layer(opening,'opening',openingRef)"))
 assert.ok(layers.includes("layer(presence,'presence',presenceRef)"))
 assert.ok(layers.includes('requestVideoFrameCallback'))
 assert.ok(layers.includes('activeRoleRef.current!==videoRole'))
 assert.ok(layers.includes('video.readyState<2'))
 assert.ok(css.includes('.media .video.presentationLayer{opacity:0;transition:none;will-change:auto}'))
 assert.ok(css.includes(".media .video.presentationLayer[data-presentation-visible='true']{opacity:1}"))
 assert.ok(motion.includes('!presentationActive&&!sessionContext&&!released&&!protectedHold'))
 assert.ok(motion.includes('presentationActive?(openingActive?opening?.poster||presentation?.poster||pinnedPresentation?.poster:presentation?.poster||pinnedPresentation?.poster||opening?.poster)'))
 assert.ok(motion.includes("presentationActive?personaId+'-presentation'"))
 assert.ok(motion.includes("const modulePlaybackRetry=isModuleMotion?phaseState+':'+Boolean(pilotActivated):null"))
 assert.ok(motion.includes('},[shouldPlay,src,presentationActive,sessionContext,isModuleMotion,personaId,modulePlaybackRetry])'))
})

test('shared personality empathy veto prevents cheerful reaction to explicit shame, anger, exhaustion or mixed progress',()=>{
 for(const text of ["I feel ashamed.","I am furious.","I feel drained.","Мне стыдно.","Я злюсь.","Я выжат.","Me da vergüenza.","Estoy enojado.","Me siento agotado.","I did it, but I feel ashamed.","Я справился, но мне стыдно.","Lo logré, pero estoy enojado."]){
  assert.equal(classifyClientReactionText(text),'distress',text)
  const intent=coachReactionIntent({phase:'speaking',coachScene:'encourage',clientText:text})
  assert.equal(intent.kind,'empathy',text)
  assert.equal(chooseCoachReaction('harry',intent,['HAR-02','HAR-01']).id,'HAR-01')
 }
 for(const text of ["If I did it?","Maybe I did it.","She said I did it.","I never said I did it.","Я думал, что у меня получилось.","Может быть, я справился.","Она сказала: «Я справилась».","Quizá lo logré.","Si yo lo logré.","Dijo que lo logré."])assert.notEqual(classifyClientReactionText(text),'progress',text)
 for(const text of ["I did it","Я справился","Lo logré","У меня получилось","I made it"])assert.equal(classifyClientReactionText(text),'progress',text)
})


test('Harry plays only the exact original greeting once then the calm primary loop',()=>{
 const loop=releasedCoachPresentationLoop('harry',['primary:harry'])
 assert.equal(loop.id,'HAR-01')
 const opening=coachPresentationOpening('harry',loop)
 assert.equal(opening,HARRY_PRESENTATION_OPENING)
 assert.match(opening.src,/harry-greeting-real-v2\.mp4$/)
 assert.ok(coachPresentationMetadataMatches(opening,{videoWidth:768,videoHeight:1344,duration:5.25}))
 assert.equal(coachPresentationOpening('harry',null),opening)
 assert.equal(coachPresentationOpening('harry',releasedCoachPresentationLoop('harry',['alternate:harry'],'alternate')),opening)
 assert.equal(coachPresentationOpening('mira',loop),COACH_ORIGINAL_OPENINGS.mira)
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('openingActive?opening:returnActive?returnClip:presentation'))
 const layers=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('onOpeningDone={finishPresentationOpening}'))
 assert.ok(layers.includes("if(videoRole==='opening')onOpeningDone()"))
 assert.ok(layers.includes("loop={videoRole==='presence'}"))
 assert.ok(layers.includes('const renderLayers=enabled||mounted'))
 assert.ok(source.includes('[personaId,presentationActive]'))
})


test('all public personas have protected original or explicit neutral-only/still policy; immutable original bytes',()=>{
 const coaches=['mira','max','sofia','alex','merlin','harry','genie','caesar']
 const pinned=['mira','max','sofia','alex','merlin','harry']
 assert.deepEqual(Object.keys(COACH_ORIGINAL_OPENINGS),pinned)
 const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
 for(const coach of coaches){
  const original=coachPresentationOpening(coach)
  const presence=protectedCoachPresence(coach,REACTION_V4_RELEASED)
  if(pinned.includes(coach)){
   assert.ok(Object.isFrozen(original))
   for(const [path,hash] of [[original.src,original.videoBlob],[original.poster,original.posterBlob]]){
    const bytes=readFileSync(new URL('../public'+path,import.meta.url))
    assert.equal(blob(bytes),hash,coach+' protected original replaced')
   }
   assert.equal(original.duration,124/24)
   for(const duration of [124/24,5.166667,5.25])assert.ok(coachPresentationMetadataMatches(original,{videoWidth:original.width,videoHeight:original.height,duration}),coach+':'+duration)
   for(const duration of [5,5.2,5.4,10.08])assert.equal(coachPresentationMetadataMatches(original,{videoWidth:original.width,videoHeight:original.height,duration}),false)
   assert.equal(coachPresentationMetadataMatches(original,{videoWidth:1080,videoHeight:1512,duration:124/24}),false)
  }else assert.equal(original,null)
  if(coach==='caesar'){assert.equal(presence,null);continue}
  assert.equal(presence.id,COACH_PROTECTED_PRESENCE[coach].id)
  assert.equal(protectedCoachPresence(coach,[]),null)
  assert.doesNotMatch(presence.id,/HAR-02|HAR-03|MER-01|SAM-03/)
 }
 assert.equal(protectedCoachPresence('merlin',['primary:merlin']),null)
 assert.equal(protectedCoachPresence('harry',['alternate:harry']),null)
 assert.equal(coachPresentationOpening('unknown'),null)
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('protectedCoachPresence(personaId,REACTION_V4_RELEASED)'))
 assert.ok(source.includes('const opening=presentationActive?coachPresentationOpening(personaId):null'))
 assert.ok(source.includes('openingDone!==personaId'))
 assert.ok(source.includes('setOpeningDone(personaId)'))
})

test('Merlin uses a released conversation-capable camera during dialogue',()=>{
 const group=REACTION_V5_CAMERA_GROUPS.merlin
 assert.equal(group,'alternate')
 const media=releasedReactionMedia('merlin',REACTION_V4_RELEASED,group)
 const presentation=releasedCoachPresentationLoop('merlin',REACTION_V4_RELEASED,group)
 assert.ok(media&&presentation)
 assert.equal(media.anchorHash,presentation.anchorHash)
 const ids=media.blocks.map(b=>b.id)
 for(const phase of ['idle','listening','thinking','speaking']){
  const intent=coachReactionIntent({phase,micActive:phase==='listening'})
  assert.ok(chooseCoachReaction('merlin',intent,ids,[],{group}),phase)
 }
 assert.equal(chooseCoachReaction('merlin',coachReactionIntent({phase:'speaking',stage:'safety'}),ids,[],{group}),null)
 assert.equal(chooseCoachReaction('merlin',coachReactionIntent({phase:'speaking',coachScene:'empathy'}),ids,[],{group}).id,'MER-A01')
})
test('mobile microphone meter uses capture input only, not Gemini player output; dock fits the bars',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const live=read('components/my-coach-gemini-live.jsx')
 const capture=live.slice(live.indexOf('function capture(r,chunk)'),live.indexOf('async function installCapture(r)'))
 assert.match(capture,/onMicLevel\?\.\(Math\.max\(0,Math\.min\(1,micLevel\*4\)\)\)/)
 const player=live.slice(live.indexOf('r.player=new GeminiLivePcmPlayer'),live.indexOf('runtime.current=r',live.indexOf('r.player=new GeminiLivePcmPlayer')))
 assert.ok(player.length>0)
 assert.doesNotMatch(player,/onMicLevel/)
 const css=read('components/my-coach-live-dialogue.module.css')
 assert.ok(css.includes('var(--coach-mic-level,0) * var(--wave-gain,1) * 4'))
 assert.ok(css.includes('grid-template-rows:60px 17px'))
 assert.ok(css.includes('flex:1 1 2px;min-width:1px;max-width:3px'))
})

test('all seven released coaches choose exact or neutral scene, never another persona or camera',()=>{
 for(const coach of ['mira','alex','sofia','max','merlin','harry','genie']){
  const group=selectCoachReactionCameraGroup(coach,REACTION_V4_RELEASED,'primary')
  assert.ok(group,coach)
  const media=releasedReactionMedia(coach,REACTION_V4_RELEASED,group)
  const ids=media.blocks.map(b=>b.id)
  const profile=COACH_REACTION_PROFILES[group][coach]
  const neutral=new Set([...profile.presence,...profile.listening])
  const empathyTakes=new Set(profile.empathy?.length?profile.empathy:neutral)
  for(const speaker of ['none','client','coach']){
   const missing=chooseCoachReaction(coach,{kind:'future_unmapped_stage',speaker},ids,[],{group})
   assert.ok(missing&&ids.includes(missing.id),coach+':'+speaker)
   const empathy=chooseCoachReaction(coach,{kind:'empathy',speaker},ids,[],{group})
   assert.ok(empathy&&empathyTakes.has(empathy.id),coach)
  }
  assert.equal(chooseCoachReaction(coach,{kind:'hold',speaker:'none'},ids,[],{group}),null)
 }
 assert.equal(selectCoachReactionCameraGroup('merlin',REACTION_V4_RELEASED,'primary'),'alternate')
 assert.equal(selectCoachReactionCameraGroup('merlin',REACTION_V4_RELEASED,'primary',['alternate']),null)
 assert.equal(selectCoachReactionCameraGroup('harry',REACTION_V4_RELEASED,'primary',['primary']),null)
 assert.equal(selectCoachReactionCameraGroup('caesar',REACTION_V4_RELEASED),null)
})
test('missing or failed stage falls back to same-camera presence; report exhaustion only once',()=>{
 const {player,videos,visible}=fixture()
 player.update(smile(),true)
 assert.equal(videos[0].getAttribute('src'),'/media/HAR-02.mp4')
 videos[0].emit('error')
 assert.equal(videos[0].getAttribute('src'),'/media/HAR-01.mp4')
 videos[0].ready()
 assert.equal(visible(),'HAR-01')
 player.dispose()
 const v=[new FakeVideo(),new FakeVideo()]
 let unavailable=0
 const p=createReactionPlayback({media:{coach:'harry',width:1080,height:1890,anchorHash:'hash',blocks:[{id:'HAR-01',src:'/media/HAR-01.mp4',width:1080,height:1890,anchorHash:'hash',duration:5}]},videos:v,onUnavailable:()=>unavailable++})
 p.update(listening(),true);v[0].emit('error')
 p.update(listening(),true)
 assert.equal(unavailable,1)
 p.dispose()
})

test('digest-bound visual review holds severe flags and rejects unaudited or SD media',()=>{
 assert.equal(Object.keys(COACH_REACTION_QUALITY_AUDIT).length,31)
 let held=0
 for(const token of REACTION_V4_RELEASED){
  const [group,coach]=token.split(':')
  const m=releasedReactionMedia(coach,[token],group)
  const safe=qualityScreenedReactionMedia(m)
  for(const b of m.blocks){
   assert.equal(COACH_REACTION_QUALITY_AUDIT[b.id].sha256,b.sha256)
   const ok=coachReactionQualityEligible(b)
   assert.equal(safe.blocks.includes(b),ok)
   assert.equal(coachReactionQualityEligible({...b,sha256:'0'.repeat(64)}),false)
   assert.equal(coachReactionQualityEligible({...b,width:480}),false)
   if(!ok)held++
  }
  assert.equal(safe.anchorHash,m.anchorHash);assert.equal(safe.poster,m.poster)
 }
 assert.equal(held,10)
 const mira=protectedCoachPresence('mira',REACTION_V4_RELEASED)
 const safe=qualityScreenedPresentation(mira,releasedReactionMedia('mira',REACTION_V4_RELEASED,'primary'))
 assert.equal(safe.id,'MIR-01');assert.equal(safe.anchorHash,mira.anchorHash)
 assert.equal(qualityScreenedPresentation(mira,releasedReactionMedia('mira',REACTION_V4_RELEASED,'alternate')),null)
 for(const coach of ['alex','sofia','max','merlin','harry','genie']){
  const p=protectedCoachPresence(coach,REACTION_V4_RELEASED)
  assert.equal(qualityScreenedPresentation(p,releasedReactionMedia(coach,REACTION_V4_RELEASED,p.group)),p)
 }
})
test('dialogue waits for a rendered frame, cancels stale callbacks and rejects wrong duration',()=>{
 const {player,videos,visible}=fixture()
 const callbacks=new Map();let count=0
 for(const v of videos){
  v.requestVideoFrameCallback=fn=>{callbacks.set(++count,fn);return count}
  v.cancelVideoFrameCallback=id=>callbacks.delete(id)
 }
 player.update(listening(),true);videos[0].ready()
 assert.equal(visible(),null);assert.equal(callbacks.size,1)
 ;[...callbacks.values()][0]();assert.equal(visible(),'HAR-01')
 player.update(smile(),true);videos[1].ready()
 videos[0].end();assert.equal(visible(),'HAR-01')
 const old=[...callbacks.values()][0]
 player.update({kind:'hold',speaker:'none'},true)
 assert.equal(callbacks.size,0);old();assert.equal(visible(),null)
 player.dispose()
 const invalid=fixture();invalid.player.update(listening(),true)
 invalid.videos[0].ready(1080,1890,5.4)
 assert.equal(invalid.visible(),null);assert.ok(invalid.player.snapshot().failed.includes('HAR-01'))
 invalid.player.dispose()
})
test('quality hold retains the HD camera and does not return to legacy video',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const src=read('components/my-coach-motion-media.jsx')
 const pres=read('components/coach-presentation-layers.jsx')
 assert.ok(src.includes('qualityScreenedReactionMedia(releasedReactionMedia('))
 assert.ok(src.includes('qualityScreenedPublicPresence(personaId,REACTION_V4_RELEASED,pinnedPresentation)'))
 assert.ok(src.includes(':!sessionContext&&shouldPlay&&'))
 assert.ok(src.includes('if(!isModuleMotion&&(presentationActive||sessionContext))return'))
 assert.ok(src.includes('const isModuleMotion=Boolean(moduleMotion)'))
 assert.ok(src.includes('const src=isModuleMotion?moduleSource:presentationActive?(activePresentation?.src||null):reserveSrc'))
 assert.doesNotMatch(src,/setFailedCameras|failedCameras\[personaId\]/)
 assert.ok(src.includes("sessionContext?(released?.poster||sessionPoster)"))
 assert.ok(pres.includes('Never fall back to a previously shown lower-resolution greeting.'))
})


test('restore all six original greetings before the current HD presence, irrespective of source resolution',()=>{
 const src=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.ok(src.includes('const opening=presentationActive?coachPresentationOpening(personaId):null'))
 assert.doesNotMatch(src,/Math\.min\(originalOpening\.width/)
 assert.ok(src.includes('openingActive?opening:returnActive?returnClip:presentation'))
 assert.ok(src.includes('qualityScreenedPublicPresence(personaId,REACTION_V4_RELEASED,pinnedPresentation)'))
 for(const [coach,id] of Object.entries({mira:'MIR-01',sofia:'SOF-02',max:'MAX-01',alex:'ALX-01',merlin:'MER-A01',harry:'HAR-01'})){
  const original=coachPresentationOpening(coach)
  assert.ok(original?.videoBlob&&original?.posterBlob)
  assert.ok(coachPresentationMetadataMatches(original,{videoWidth:original.width,videoHeight:original.height,duration:124/24}))
  const hd=qualityScreenedPublicPresence(coach,REACTION_V4_RELEASED,protectedCoachPresence(coach,REACTION_V4_RELEASED))
  assert.equal(hd.id,id)
  assert.ok(hd.width>=1080)
  assert.notEqual(original.src,hd.src)
 }
 assert.equal(coachPresentationOpening('genie'),null)
 assert.equal(coachPresentationOpening('caesar'),null)
})


test('Harry catalog preserves its approved native source and full-width centered mobile crop',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const css=read('components/my-coach-mira-landing.module.css')
 const media=read('components/my-coach-motion-media.jsx')
 const original=coachPresentationOpening('harry')
 assert.equal(original.width,768)
 assert.equal(original.height,1344)
 assert.match(original.src,/harry-greeting-real-v2\.mp4$/)
 assert.ok(css.includes(".heroStage[data-my-coach-hero='harry'] .heroPortrait[data-persona='harry']"))
 const fullWidth=css.split('/* Owner-approved Harry-only mobile full-bleed crop; keep the shared CTA strip. */')[1]||''
 assert.match(fullWidth,/@media\(max-width:540px\)\s*\{/)
 assert.ok(fullWidth.includes('width:100%!important;max-width:none!important;'))
 assert.ok(fullWidth.includes('background-size:cover!important;background-position:50% 12%!important;'))
 assert.ok(fullWidth.includes('object-fit:cover;object-position:50% 12%;'))
 assert.ok(fullWidth.includes('object-position:50% 20%'))
 assert.doesNotMatch(css,/width:min\(100%,256px\)!important;max-width:256px!important;/)
 const designGuard=read('scripts/verify-my-coach-design.mjs')
 assert.ok(designGuard.includes('await verifyHarryFullWidth(page, root, id)'))
 assert.ok(designGuard.includes('old 256px cap must fail the Harry full-width contract'))
 assert.ok(css.includes("background-image:url('/images/holistic-house/my-coach-motion/harry-greeting-real-v2.webp')!important"))
 assert.ok(media.includes("const harryOriginalPoster=MEDIA_ROOT+'harry-greeting-real-v2.webp'"))
 assert.ok(media.includes('preferredPoster!==missingPoster?preferredPoster:largeHarryFallback'))
})


test('presentation waits for current playback progress and cannot reveal a failed or stale layer',()=>{
 const src=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 assert.ok(src.includes('epoch!==playbackEpoch.current||failedRef.current[videoRole]'))
 assert.ok(src.includes('video.requestVideoFrameCallback((_,metadata)=>reveal(video,clip,videoRole,epoch,metadata?.mediaTime??video.currentTime))'))
 assert.ok(src.includes('video.currentTime-progress.start>=.12'))
 assert.ok(src.includes('progress?.video===video'))
 assert.doesNotMatch(src,/else reveal\(video,clip\)/)
 assert.ok(src.includes('if(visibleRef.current===failedRole){'))
 assert.doesNotMatch(src,/visibleRef.current===clip.src\|\|clip.src===presence/)
})


test('public presentation selects a stable reviewed neutral camera without changing session policy',()=>{
 const expected={mira:'MIR-01',max:'MAX-01',alex:'ALX-01',sofia:'SOF-02',merlin:'MER-A01',harry:'HAR-01',genie:'SAM-01'}
 for(const [coach,id] of Object.entries(expected)){
  const pinned=protectedCoachPresence(coach,REACTION_V4_RELEASED)
  const clip=qualityScreenedPublicPresence(coach,REACTION_V4_RELEASED,pinned)
  assert.equal(clip.id,id)
  assert.ok(coachReactionQualityEligible(clip))
  assert.equal(clip.poster,releasedReactionMedia(coach,REACTION_V4_RELEASED,clip.group).poster)
 }
 assert.equal(qualityScreenedPublicPresence('mira',['primary:mira'],protectedCoachPresence('mira',['primary:mira'])).id,'MIR-01')
 assert.equal(qualityScreenedPublicPresence('caesar',REACTION_V4_RELEASED,null),null)
 assert.equal(REACTION_V5_CAMERA_GROUPS.merlin,'alternate')
 assert.equal(protectedCoachPresence('mira',REACTION_V4_RELEASED).id,'MIR-02')
})

test('measured original returns are one-shot same-camera tails, never a held full dialogue take',()=>{
 const expected={mira:['MIR-01',128],max:['MAX-01',120],sofia:['SOF-01',120],alex:['ALX-01',119],harry:['HAR-03B',79]}
 for(const [coach,[id,frame]] of Object.entries(expected)){
  const opening=coachPresentationOpening(coach)
  const presence=qualityScreenedPublicPresence(coach,REACTION_V4_RELEASED,protectedCoachPresence(coach,REACTION_V4_RELEASED))
  const ret=coachPresentationReturn(coach,REACTION_V4_RELEASED,presence,opening)
  assert.equal(ret.sourceId,id);assert.equal(ret.startTime,frame/24)
  assert.equal(ret.anchorHash,presence.anchorHash);assert.equal(ret.group,'primary')
  assert.equal(ret.sha256,REACTION_V5_ALL_BLOCKS[id].sha256)
  assert.ok(ret.duration>ret.startTime&&ret.duration<=10.2)
  assert.ok(COACH_PUBLIC_RETURN_PLAN[coach].entryMae<5)
  assert.equal(coachPresentationReturn(coach,[],presence,opening),null)
  assert.equal(coachPresentationReturn(coach,REACTION_V4_RELEASED,{...presence,anchorHash:'bad'},opening),null)
  assert.equal(coachPresentationReturn(coach,REACTION_V4_RELEASED,presence,{...opening,videoBlob:'bad'}),null)
 }
 assert.equal(coachPresentationReturn('merlin',REACTION_V4_RELEASED,null,coachPresentationOpening('merlin')),null)
 const original= releasedReactionMedia('sofia',REACTION_V4_RELEASED,'primary')
 const screened=qualityScreenedReactionMedia(original)
 assert.equal(screened.blocks.some(b=>b.id==='SOF-01'),false)
 assert.equal(screened.heldBlocks.some(b=>b.id==='SOF-01'),true)
 assert.equal(screened.blocks.length+screened.heldBlocks.length,original.blocks.length)
 const src=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
 assert.ok(src.includes("layer(returnClip,'return',returnRef)"))
 assert.ok(src.includes("target.addEventListener('seeked',play)"))
 assert.ok(src.includes("target.removeEventListener('seeked',play)"))
 assert.ok(src.includes("mediaTime<clip.startTime-1/48"))
 assert.ok(src.includes("if(videoRole==='return')onReturnDone()"))
 // Network recovery may remount presence, but measured one-shot returns
 // and openings must retain their source identity even across retries.
 const keyExpression=src.match(/<video key=\{([^}]+)\}/)?.[1]
 assert.ok(keyExpression)
 const key=new Function('videoRole','src','clip','presenceRetryGeneration','return '+keyExpression)
 const clip={src:'/original.mp4'}
 for(const role of ['return','opening']){
  assert.equal(key(role,'/actual.mp4',clip,0),role+':/actual.mp4')
  assert.equal(key(role,'/actual.mp4',clip,1),role+':/actual.mp4')
  assert.equal(key(role,'',clip,1),role+':/original.mp4')
 }
 assert.notEqual(key('presence','/actual.mp4',clip,0),key('presence','/actual.mp4',clip,1))
})

test('V8 restoration requires exact staged digests and complete Merlin primary pair',async()=>{
 const {COACH_REACTION_V8_MANIFEST}=await import('../lib/coaching/coach-reaction-v8-manifest.mjs')
 const {withStagedV8Reactions,stagedV8CameraGroup,stagedV8Presentation,stagedV8Return}=await import('../lib/coaching/coach-reaction-v8.mjs')
 const flags=Object.fromEntries(COACH_REACTION_V8_MANIFEST.map(x=>[x.id,x.sha256]))
 const released=REACTION_V4_RELEASED
 const mira=qualityScreenedReactionMedia(releasedReactionMedia('mira',released,'primary'))
 assert.equal(withStagedV8Reactions(mira,{}),mira)
 const restored=withStagedV8Reactions(mira,flags)
 assert.ok(restored.blocks.some(b=>b.id==='MIR-02'&&b.revision==='exact-v8'&&b.anchorHash===mira.anchorHash))
 assert.ok(restored.heldBlocks.some(b=>b.id==='MIR-02'))
 assert.equal(withStagedV8Reactions(mira,{'MIR-02':'bad'}),mira)
 const merlin=qualityScreenedReactionMedia(releasedReactionMedia('merlin',released,'primary'))
 assert.equal(stagedV8CameraGroup('merlin',released,{'MER-01':flags['MER-01']}),null)
 assert.equal(stagedV8CameraGroup('merlin',released,flags),'primary')
 assert.equal(stagedV8CameraGroup('merlin',[],flags),null)
 const both=withStagedV8Reactions(merlin,flags)
 assert.deepEqual(both.blocks.map(b=>b.id),['MER-01','MER-N02'])
 assert.equal(chooseCoachReaction('merlin',{kind:'presence',speaker:'none'},both.blocks.map(b=>b.id),[],{group:'primary'}),null)
 assert.equal(chooseCoachReaction('merlin',{kind:'greeting',speaker:'none'},both.blocks.map(b=>b.id),[],{group:'primary'}).id,'MER-01')
 const fallback=qualityScreenedPublicPresence('merlin',released,protectedCoachPresence('merlin',released))
 assert.equal(stagedV8Presentation('merlin',released,fallback,{}),fallback)
 assert.equal(stagedV8Presentation('merlin',released,null,flags),null)
 const presence=stagedV8Presentation('merlin',released,fallback,flags)
 assert.equal(presence.id,'MER-N02');assert.equal(presence.group,'primary')
 const opening=coachPresentationOpening('merlin'),ret=stagedV8Return('merlin',released,presence,opening,flags)
 assert.equal(ret.startTime,121/24);assert.equal(ret.anchorHash,presence.anchorHash)
 assert.equal(stagedV8Return('merlin',released,{...presence,sha256:'bad'},opening,flags),null)
 assert.equal(stagedV8Return('merlin',released,presence,opening,{'MER-N02':flags['MER-N02']}),null)
 const {validV8Bytes}=await import('../scripts/prepare-coach-reaction-v8.mjs')
 assert.equal(validV8Bytes(Buffer.alloc(20),COACH_REACTION_V8_MANIFEST[0]),false)
})

test('V9 verifies restored bytes independently of the approved reaction assignment',async()=>{
 const {COACH_REACTION_V8_MANIFEST}=await import('../lib/coaching/coach-reaction-v8-manifest.mjs')
 const {withStagedV8Reactions}=await import('../lib/coaching/coach-reaction-v8.mjs')
 const flags=Object.fromEntries(COACH_REACTION_V8_MANIFEST.map(x=>[x.id,x.sha256]))
 for(const [coach,id,role] of [['alex','ALX-02','interest'],['harry','HAR-03A','greeting']]){
  const source=releasedReactionMedia(coach,REACTION_V4_RELEASED,'primary')
  const screened=qualityScreenedReactionMedia(source)
  const original=source.blocks.find(b=>b.id===id)
  assert.ok(original)
  assert.equal(withStagedV8Reactions(screened,{}),screened)
  const updated=withStagedV8Reactions(screened,flags)
  const restored=updated.blocks.find(b=>b.id===id)
  assert.equal(restored.revision,'exact-v9')
  assert.equal(restored.anchorHash,original.anchorHash)
  assert.notEqual(restored.sha256,original.sha256)
  assert.match(restored.src,/exact-v9\.mp4$/)
  assert.equal(restored.duration,126/24)
  assert.ok(updated.heldBlocks.includes(original))
  const selection=chooseCoachReaction(coach,{kind:role,speaker:'none'},updated.blocks.map(b=>b.id),[],{group:'primary'})
  assert.equal(selection.id,coach==='alex'?id:'HAR-01')
  assert.equal(withStagedV8Reactions(screened,{[id]:'bad'}),screened)
  assert.equal(withStagedV8Reactions({...screened,group:'alternate'},flags).blocks,screened.blocks)
  assert.ok(coachPresentationOpening(coach).videoBlob)
 }
})

test('historical originals retain source and anchor integrity independently of current routing',async()=>{
 const {coachApprovedOriginalEligible}=await import('../lib/coaching/coach-reaction-quality.mjs')
 const {ownerSessionCameraPreference}=await import('../lib/coaching/coach-reaction-director.mjs')
 const {withStagedV8Reactions}=await import('../lib/coaching/coach-reaction-v8.mjs')
 const {COACH_REACTION_V8_MANIFEST}=await import('../lib/coaching/coach-reaction-v8-manifest.mjs')
 const flags=Object.fromEntries(COACH_REACTION_V8_MANIFEST.map(x=>[x.id,x.sha256]))
 const originalIds=new Set(),reviewIds=new Set()
 for(const token of REACTION_V4_RELEASED){
  const [group,coach]=token.split(':')
  const raw=releasedReactionMedia(coach,REACTION_V4_RELEASED,group)
  const media=qualityScreenedReactionMedia(raw,{restoreApprovedOriginals:true})
  assert.equal(media.blocks.length,raw.blocks.length)
  assert.equal(media.heldBlocks.length,0)
  const upgraded=withStagedV8Reactions(media,flags)
  for(const b of raw.blocks){
   originalIds.add(b.id)
   assert.ok(upgraded.blocks.includes(b))
   assert.ok(coachApprovedOriginalEligible(b,raw))
   assert.equal(coachApprovedOriginalEligible({...b,sha256:'bad'},raw),false)
   assert.equal(coachApprovedOriginalEligible({...b,src:'/wrong.mp4'},raw),false)
   assert.equal(coachApprovedOriginalEligible({...b,anchorHash:'bad'},raw),false)
   assert.equal(coachApprovedOriginalEligible({...b,duration:b.duration+.01},raw),false)
   assert.equal(coachApprovedOriginalEligible({...b,width:480},raw),false)
   const roles=Object.entries(COACH_REACTION_PROFILES[group][coach]).filter(([,ids])=>ids.includes(b.id))
   if(roles.length){
    assert.ok(roles.some(([role])=>chooseCoachReaction(coach,{kind:role,speaker:'none'},[b.id],[],{group})?.id===b.id))
   }else{
    for(const role of Object.keys(COACH_REACTION_PROFILES[group][coach])){
     assert.equal(chooseCoachReaction(coach,{kind:role,speaker:'none'},[b.id],[],{group}),null)
    }
   }
  }
  for(const b of media.reviewBlocks)reviewIds.add(b.id)
 }
 assert.equal(originalIds.size,31)
 assert.equal(reviewIds.size,10)
 assert.equal(ownerSessionCameraPreference('primary',0),'primary')
 assert.equal(ownerSessionCameraPreference('primary',1),'alternate')
 assert.equal(ownerSessionCameraPreference('alternate',0),'alternate')
 assert.equal(ownerSessionCameraPreference('alternate',1),'primary')
 const original=qualityScreenedReactionMedia(releasedReactionMedia('mira',REACTION_V4_RELEASED,'primary'),{restoreApprovedOriginals:true})
 const upgraded=withStagedV8Reactions(original,flags)
 const ids=upgraded.blocks.map(b=>b.id)
 assert.ok(ids.includes('MIR-02'));assert.ok(ids.includes('MIR-02~exact-v8'))
 assert.equal(chooseCoachReaction('mira',{kind:'interest',speaker:'client'},ids,[],{previousId:'MIR-02'}).id,'MIR-01')
 assert.equal(chooseCoachReaction('mira',{kind:'interest',speaker:'client'},['MIR-01~exact-v8']),null)
 const rendered=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.ok(rendered.includes('{restoreApprovedOriginals:true}'))
 assert.ok(rendered.includes('if(cameraVisitRef.current?.persona===personaId)return'))
})

test('R2 pilot checks immutable clip identity, exact source and localized scope',async()=>{
 const {coachVideoPilotAssets,coachVideoSources,coachVideoSourceMatches,coachVideoPilotPath,coachVideoR2Origin}=await import('../lib/coaching/coach-video-sources.mjs')
 const origin='https://media.example.com'
 for(const asset of coachVideoPilotAssets()){
  const {id,src,sha256,key}=asset
  assert.equal(coachVideoSources({id,src,sha256},origin).remote,origin+'/'+key)
  assert.equal(coachVideoSources({id:id+'-return',sourceId:id,src,sha256},origin).remote,origin+'/'+key)
  assert.deepEqual(coachVideoSources({id,src,sha256}),{pilot:true,local:src,remote:null})
  assert.equal(coachVideoSources({id,src,sha256:'other'},origin).remote,null)
  assert.equal(coachVideoSources({id,src:'/another.mp4',sha256},origin).remote,null)
  const video={currentSrc:origin+'/'+key,getAttribute:()=>origin+'/'+key}
  assert.equal(coachVideoSourceMatches(video,origin+'/'+key),true)
  video.currentSrc='https://wrong.example.com/'+key
  assert.equal(coachVideoSourceMatches(video,origin+'/'+key),false)
 }
 for(const bad of ['https://media.example.com/a','https://media.example.com?x','https://user@media.example.com','http://media.example.com','https://media.example.com:8443','https://pub-example.r2.dev','https://account.r2.cloudflarestorage.com']){
  assert.equal(coachVideoR2Origin(bad),'',bad)
 }
 assert.deepEqual(['/en/my-coach','/ru/coaching/sessions','/es/my-coach/programs/anti-stress','/en/app/messages','/api/app/my-coach','/en/my-coach/real/someone','/en/app/report','/admin/coaching'].map(coachVideoPilotPath),[true,true,true,false,false,false,false,false])
})

async function r2Fixture(startupMs=4000){
 const {coachVideoPilotAssets}=await import('../lib/coaching/coach-video-sources.mjs')
 const asset=coachVideoPilotAssets().find(a=>a.id==='SAM-01')
 const media=releasedReactionMedia('genie',['genie'],'primary')
 const videos=[new FakeVideo(),new FakeVideo()]
 const origin='https://media.example.com'
 let shown=null,unavailable=0
 const player=createReactionPlayback({media:{...media,blocks:media.blocks.filter(b=>b.id===asset.id)},videos,origin,startupMs,onVisible:(_,id)=>shown=id,onUnavailable:()=>unavailable++})
 return {player,videos,asset,shown:()=>shown,unavailable:()=>unavailable,remote:origin+'/'+asset.key}
}
const idle=()=>coachReactionIntent({phase:'idle'})
test('R2 loads no bytes before activation and only the current slot until first frame',async()=>{
 const {player,videos,asset,shown,remote}=await r2Fixture()
 player.update(idle(),false)
 assert.ok(videos.every(v=>v.getAttribute('src')===null))
 player.update(idle(),true)
 assert.equal(videos[0].getAttribute('src'),remote)
 assert.equal(videos[0].getAttribute('crossorigin'),'anonymous')
 assert.equal(videos[1].getAttribute('src'),null)
 videos[0].currentSrc='https://other.example.com/'+asset.key
 videos[0].ready(1080,1350,193/24)
 assert.equal(shown(),null)
 videos[0].currentSrc=remote
 videos[0].ready(1080,1350,193/24)
 assert.equal(shown(),asset.id)
 player.dispose()
 assert.ok(videos.every(v=>v.getAttribute('src')===null))
})
test('R2 load error retries same approved clip locally only once; double failure holds the still',async()=>{
 const {player,videos,asset,shown,unavailable}=await r2Fixture()
 player.update(idle(),true)
 videos[0].emit('error')
 assert.equal(videos[0].getAttribute('src'),asset.src)
 assert.equal(videos[0].getAttribute('crossorigin'),null)
 videos[0].emit('error')
 assert.equal(shown(),null)
 assert.equal(unavailable(),1)
 assert.ok(videos.every(v=>v.getAttribute('src')===null))
 player.update(idle(),true)
 assert.equal(unavailable(),1)
 player.dispose()
})
test('R2 first-frame deadline falls back locally; hidden/disposed attempts do not',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const a=await r2Fixture(12)
 a.player.update(idle(),true)
 t.mock.timers.tick(13)
 assert.equal(a.videos[0].getAttribute('src'),a.asset.src)
 a.videos[0].ready(1080,1350,193/24)
 assert.equal(a.shown(),a.asset.id)
 a.player.dispose()
 const b=await r2Fixture(12)
 b.player.update(idle(),true);b.player.update(idle(),false)
 t.mock.timers.tick(13)
 assert.ok(b.videos.every(v=>v.getAttribute('src')===null))
 b.player.dispose()
})
test('R2 autoplay rejection does not create a Vercel retry',async()=>{
 const {player,videos,shown}=await r2Fixture()
 videos[0].play=()=>Promise.reject(Object.assign(new Error('autoplay'),{name:'NotAllowedError'}))
 player.update(idle(),true)
 videos[0].ready(1080,1350,193/24)
 await Promise.resolve()
 assert.equal(shown(),null)
 assert.ok(videos.every(v=>v.getAttribute('src')===null))
 player.dispose()
})


test('public R2 upload is inert without an explicit fresh protected-production window',async()=>{
 const {productionPilotUploadAllowed}=await import('../scripts/upload-coach-video-r2-pilot.mjs')
 const now=Date.parse('2026-12-01T12:00:00Z')
 const env={VERCEL:'1',VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'codex/public-book-library',HH_COACH_R2_UPLOAD_UNTIL:'2026-12-01T13:00:00Z'}
 assert.equal(productionPilotUploadAllowed(env,now),true)
 for(const changes of [{VERCEL:''},{VERCEL_ENV:'preview'},{VERCEL_GIT_COMMIT_REF:'other'},{HH_COACH_R2_UPLOAD_UNTIL:''},{HH_COACH_R2_UPLOAD_UNTIL:'invalid'},{HH_COACH_R2_UPLOAD_UNTIL:'2026-12-01T12:00:00Z'},{HH_COACH_R2_UPLOAD_UNTIL:'2026-12-02T12:00:01Z'}])assert.equal(productionPilotUploadAllowed({...env,...changes},now),false)
 assert.equal(productionPilotUploadAllowed({},now),false)
 const prepare=readFileSync(new URL('../scripts/prepare-my-coach-natural-mp4.mjs',import.meta.url),'utf8')
 assert.ok(prepare.includes("await runCoachVideoPilotUpload(['--production-build'])"))
})

test('owner-selected visual inventory is exactly the 29 versioned editorial candidates, not a release',async()=>{
 const {OWNER_SELECTED_VIDEO_BINDINGS}=await import('../lib/coaching/coach-emotion-video-bindings.mjs')
 const inventory=JSON.parse(readFileSync(new URL('../lib/coaching/coach-emotion-video-registry.json',import.meta.url))).assets
 const selected=inventory.filter(a=>a.libraryTier!=='reserve'&&a.videoId!=='harry:HAR-03A:v5')
 assert.equal(OWNER_SELECTED_VIDEO_BINDINGS.length,29)
 assert.equal(new Set(OWNER_SELECTED_VIDEO_BINDINGS.map(a=>a.coach)).size,7)
 assert.deepEqual(OWNER_SELECTED_VIDEO_BINDINGS.map(a=>a.videoId),selected.map(a=>a.videoId))
 for(const row of OWNER_SELECTED_VIDEO_BINDINGS){
  const source=selected.find(a=>a.videoId===row.videoId)
  assert.deepEqual(row.emotionIds,source.emotionIds)
  assert.equal(row.sha256,source.sourceSha256)
  assert.equal(row.catalogVideoId,source.catalogVideoId)
  assert.equal(row.group,source.cameraGroup)
  assert.equal(row.coach,source.runtimeCharacterId)
  assert.ok(row.src===null||row.src.startsWith('/images/holistic-house/my-coach-motion/'))
  assert.equal(Object.hasOwn(row,'runtimeApproved'),false)
 }
})
test('seven historical cameras use exact owner-mapped acting, never a similarly named remaster',async()=>{
 const {chooseBoundLegacyReaction}=await import('../lib/coaching/coach-emotion-video-bindings.mjs')
 const cases=[
  ['mira','primary','interest','MIR-01'],
  ['alex','primary','understanding','ALX-02'],
  ['alex','primary','interest','ALX-01'],
  ['sofia','primary','understanding','SOF-02'],
  ['max','primary','empathy','MAX-01'],
  ['merlin','alternate','empathy','MER-A01'],
  ['harry','primary','empathy','HAR-01'],
  ['harry','primary','encouragement','HAR-02'],
  ['genie','primary','empathy','SAM-02'],
  ['genie','primary','thinking','SAM-02'],
  ['genie','primary','encouragement','SAM-03B']
 ]
 for(const [coach,group,kind,expected] of cases){
  const media=qualityScreenedReactionMedia(releasedReactionMedia(coach,REACTION_V4_RELEASED,group),{restoreApprovedOriginals:true})
  const params={media,profile:COACH_REACTION_PROFILES[group][coach],intent:{kind,speaker:'coach',turnKey:1},available:media.blocks.map(b=>b.id)}
  const choice=chooseBoundLegacyReaction(params)
  assert.equal(choice?.id,expected,[coach,group,kind].join(':'))
  assert.equal(chooseBoundLegacyReaction({...params,intent:{kind:'hold'}}),null)
  assert.equal(chooseBoundLegacyReaction({...params,available:[]}),null)
  assert.notEqual(chooseBoundLegacyReaction({...params,available:params.available.filter(id=>id!==expected)})?.id,expected)
  assert.notEqual(chooseBoundLegacyReaction({...params,media:{...media,blocks:media.blocks.map(b=>b.id===expected?{...b,sha256:'bad'}:b)}})?.id,expected)
  if(choice.once&&['ALX-02','HAR-02','SAM-03B'].includes(expected))assert.notEqual(chooseBoundLegacyReaction({...params,used:[choice.key]})?.id,expected)
 }
 const media=qualityScreenedReactionMedia(releasedReactionMedia('harry',REACTION_V4_RELEASED,'primary'),{restoreApprovedOriginals:true})
 const request={media,profile:COACH_REACTION_PROFILES.primary.harry,intent:{kind:'encouragement',speaker:'coach'},available:['HAR-03B','HAR-01']}
 assert.equal(chooseBoundLegacyReaction(request).id,'HAR-01')
 assert.equal(chooseBoundLegacyReaction({...request,available:['HAR-03A','HAR-03C']}),null)
 const alt=qualityScreenedReactionMedia(releasedReactionMedia('sofia',REACTION_V4_RELEASED,'alternate'),{restoreApprovedOriginals:true})
 assert.equal(chooseBoundLegacyReaction({media:alt,profile:COACH_REACTION_PROFILES.alternate.sofia,intent:{kind:'empathy'},available:alt.blocks.map(b=>b.id)}),null)
})
test('explicitly approved closed loops are admitted for each of the seven coaches, with digest and scope checks',()=>{
 for(const coach of ['mira','max','sofia','alex','merlin','harry','genie']){
  const base={videoId:coach+':interest:v9',runtimeCharacterId:coach,cameraGroup:'primary',
   runtimeApproved:true,qualityStatus:'approved',anchorEvidence:'verified',startAnchorId:'anchor',endAnchorId:'anchor',
   permanentPlaybackUrl:'https://holistichouse.vercel.app/media/verified.mp4',playbackSha256:'a'.repeat(64),emotionIds:['E02']}
  const p={assets:[base],characterId:coach,cameraGroup:'primary',currentAnchorId:'anchor',intent:{kind:'interest'},sessionActive:true}
  assert.equal(planEmotionVideo(p)?.videoId,base.videoId,coach)
  for(const patch of [{runtimeApproved:false},{playbackSha256:'invalid'},{cameraGroup:'alternate'},{startAnchorId:'wrong'},{runtimeCharacterId:'caesar'}])
   assert.equal(planEmotionVideo({...p,assets:[{...base,...patch}]}),null)
  assert.equal(planEmotionVideo({...p,intent:{kind:'hold'}}),null)
  assert.equal(planEmotionVideo({...p,intent:{kind:'empathy'},assets:[{...base,emotionIds:['E00','E06']}]}),null)
 }
})
test('real released Harry camera: matching progress reaction changes only at the next video boundary',()=>{
 const media=qualityScreenedReactionMedia(releasedReactionMedia('harry',REACTION_V4_RELEASED,'primary'),{restoreApprovedOriginals:true})
 const videos=[new FakeVideo(),new FakeVideo()]
 let visible=null
 const player=createReactionPlayback({media,videos,onVisible:(_,id)=>{visible=id}})
 const ready=(slot,id)=>{const block=media.blocks.find(b=>b.id===id);videos[slot].ready(block.width,block.height,block.duration)}
 player.update(listening(),true);ready(0,'HAR-01')
 assert.equal(visible,'HAR-01')
 player.update(smile(),true);ready(1,'HAR-02')
 assert.equal(visible,'HAR-01')
 videos[0].end()
 assert.equal(visible,'HAR-02')
 player.dispose()
})

test('production staged V8 presentation must not select an unplayable dialogue camera',async()=>{
 const {COACH_REACTION_V8_MANIFEST}=await import('../lib/coaching/coach-reaction-v8-manifest.mjs')
 const {withStagedV8Reactions,stagedV8CameraGroup}=await import('../lib/coaching/coach-reaction-v8.mjs')
 const {ownerSessionCameraPreference}=await import('../lib/coaching/coach-reaction-director.mjs')
 const {chooseBoundLegacyReaction}=await import('../lib/coaching/coach-emotion-video-bindings.mjs')
 const flags=Object.fromEntries(COACH_REACTION_V8_MANIFEST.map(x=>[x.id,x.sha256]))
 // The production prep step may stage all five assets, but that is not a dialogue release.
 assert.equal(stagedV8CameraGroup('merlin',REACTION_V4_RELEASED,flags),'primary')
 for(const coach of ['mira','max','sofia','alex','merlin','harry','genie']){
  for(const visit of [0,1]){
   const preference=ownerSessionCameraPreference(REACTION_V5_CAMERA_GROUPS[coach]||'primary',visit)
   const group=selectCoachReactionCameraGroup(coach,REACTION_V4_RELEASED,preference)
   assert.ok(group,coach+':'+visit)
   const media=withStagedV8Reactions(qualityScreenedReactionMedia(releasedReactionMedia(coach,REACTION_V4_RELEASED,group),{restoreApprovedOriginals:true}),flags)
   const choice=chooseBoundLegacyReaction({media,profile:COACH_REACTION_PROFILES[group][coach],
     intent:{kind:'presence',speaker:'none'},available:media.blocks.map(b=>b.id)})
   assert.ok(choice,coach+':'+visit+':'+group)
   assert.ok(media.blocks.some(b=>b.id===choice.id&&b.anchorHash===media.anchorHash))
   if(coach==='merlin'){
    assert.equal(group,'alternate')
    assert.equal(choice.id,'MER-A01')
   }
  }
 }
 const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 assert.ok(source.includes("const preferredGroup=REACTION_V5_CAMERA_GROUPS[personaId]||'primary'"))
 assert.ok(source.includes('selectCoachReactionCameraGroup(personaId,REACTION_V4_RELEASED,requestedGroup)'))
 assert.doesNotMatch(source,/stagedV8CameraGroup/)
 // Presentation remains independent; do not alter the opening, audio, or protocol.
 assert.ok(source.includes('stagedV8Presentation(personaId,REACTION_V4_RELEASED,'))
 assert.ok(source.includes('stagedV8Return(personaId,REACTION_V4_RELEASED,'))
})

test('every admitted active dialogue has a moving baseline even when the emotion is missing',async()=>{
 const {chooseBoundLegacyReaction}=await import('../lib/coaching/coach-emotion-video-bindings.mjs')
 const baseline={mira:'MIR-01',max:'MAX-01',sofia:'SOF-02',alex:'ALX-01',merlin:'MER-A01',harry:'HAR-01',genie:'SAM-01'}
 const kinds=['presence','listening','speaking','thinking','greeting','interest','understanding','empathy','encouragement','closure','farewell','future_unknown']
 for(const coach of Object.keys(baseline)){
  for(const preferred of ['primary','alternate']){
   const group=selectCoachReactionCameraGroup(coach,REACTION_V4_RELEASED,preferred)
   assert.ok(group,coach+':'+preferred)
   if(coach==='sofia')assert.equal(group,'primary')
   const media=qualityScreenedReactionMedia(releasedReactionMedia(coach,REACTION_V4_RELEASED,group),{restoreApprovedOriginals:true})
   const profile=COACH_REACTION_PROFILES[group][coach],available=media.blocks.map(b=>b.id)
   const base=group==='alternate'&&coach==='alex'?'ALX-A01':baseline[coach]
   for(const kind of kinds){
    const intent={kind,speaker:'coach',turnKey:4}
    const picked=chooseBoundLegacyReaction({media,profile,available,intent})
    assert.ok(picked,coach+':'+group+':'+kind)
    if(!picked.matchedEmotion)assert.equal(picked.id,base)
    const videos=[new FakeVideo(),new FakeVideo()]
    let visible=null
    const player=createReactionPlayback({media,videos,onVisible:(_,id)=>{visible=id}})
    player.update(intent,true)
    assert.equal(player.snapshot().wanted,picked.id)
    const b=media.blocks.find(x=>x.id===picked.id)
    videos[0].ready(b.width,b.height,b.duration)
    assert.equal(visible,picked.id,coach+':'+kind)
    player.dispose()
   }
   const videos=[new FakeVideo(),new FakeVideo()]
   let visible=null
   const player=createReactionPlayback({media,videos,onVisible:(_,id)=>{visible=id}})
   player.update(null,true)
   assert.equal(player.snapshot().wanted,base)
   const b=media.blocks.find(x=>x.id===base)
   videos[0].ready(b.width,b.height,b.duration)
   assert.equal(visible,base)
   player.dispose()
   const farewell={kind:'farewell',speaker:'coach',turnKey:4}
   const used=[coach+':farewell:session']
   assert.equal(chooseBoundLegacyReaction({media,profile,available,intent:farewell,used}).id,base)
  }
 }
})
test('stalled first-party contextual video starts the selected baseline instead of leaving a poster',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const media=qualityScreenedReactionMedia(releasedReactionMedia('harry',REACTION_V4_RELEASED,'primary'),{restoreApprovedOriginals:true})
 const videos=[new FakeVideo(),new FakeVideo()]
 let visible=null,unavailable=0
 const player=createReactionPlayback({media,videos,startupMs:12,onVisible:(_,id)=>{visible=id},onUnavailable:()=>unavailable++})
 player.update(smile(),true)
 assert.equal(player.snapshot().wanted,'HAR-02')
 t.mock.timers.tick(13)
 assert.equal(player.snapshot().wanted,'HAR-01')
 assert.ok(player.snapshot().failed.includes('HAR-02'))
 const b=media.blocks.find(x=>x.id==='HAR-01')
 videos[0].ready(b.width,b.height,b.duration)
 assert.equal(visible,'HAR-01')
 assert.equal(unavailable,0)
 player.dispose()
})
test('native dialogue supplies reply scene and stable client turn context to the reaction engine',async()=>{
 const {selectCoachVisualScene}=await import('../lib/coaching/coach-visual-cues.mjs')
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.ok(source.includes("coachScene:phase==='speaking'?(active.current?.turnDirector?.activeScene()||selectCoachVisualScene({phase,text:coachText})):selectCoachVisualScene({phase,text:coachText})"))
 assert.ok(source.includes("turnKey:turns.filter(turn=>turn.role==='user').length"))
 assert.ok(source.includes("reverse().find(turn=>turn.role==='user')"))
 for(const [client,reply,kind] of [
  ['У меня получилось','У вас получилось!','encouragement'],
  ['I did it','Well done','encouragement'],
  ['Lo logré','Lo has logrado','encouragement'],
  ['Я боюсь','Понимаю, как тяжело','empathy'],
  ['I am afraid','That sounds difficult','empathy'],
  ['Tengo miedo','Es difícil','empathy'],
  ['','Что вы заметили?','understanding'],
  ['','What do you think?','interest']
 ]){
  const phase='speaking'
  assert.equal(coachReactionIntent({phase,clientText:client,coachText:reply,coachScene:selectCoachVisualScene({phase,text:reply})}).kind,kind,client+':'+reply)
 }
})

test('active sessions retain screened HD presence on unavailable reaction playback and detect stalls',()=>{
 const src=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
 const player=readFileSync(new URL('../lib/coaching/coach-reaction-playback.mjs',import.meta.url),'utf8')
 assert.ok(src.includes("sessionContext||inViewport"))
 assert.ok(src.includes("approved-reserve-loop"))
 assert.ok(src.includes("screened?.group===cameraGroup&&screened?.anchorHash===released?.anchorHash"))
 assert.ok(src.includes(":reserveActive?<CoachPresentationLayers"))
 assert.ok(player.includes("function armStall(i)"))
 assert.ok(player.includes("armStall(i);playPrepared(i,token)"))
 assert.ok(player.includes("fail(i,slot.id,{slot})"))
 assert.ok(player.includes("clearStall();clearPending()"))
})
