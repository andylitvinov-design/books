// Double-buffered first-party V4 reaction playback, independent from dialogue/audio.
import {EMOTION_VIDEO_PILOT_PERSONA,RELEASED_EMOTION_PILOT_LOOPS,planEmotionVideo} from './coach-emotion-video-planner.mjs'
import {chooseCoachReaction,coachReactionCanStart} from './coach-reaction-director.mjs'
import {coachReactionDurationAllowed,coachPresentationMetadataMatches} from './coach-reaction-v4-registry.mjs'

export function createReactionPlayback({media,videos,emotion=null,onVisible=()=>{},onReady=()=>{},onUnavailable=()=>{},onState=()=>{}}){
  // Exactly two visual layers. This controller never obtains or mutates audio,
  // microphone state, transport, session timer, conversation text or model state.
  if(!media||!Array.isArray(videos)||videos.length!==2)throw new Error('Invalid reaction media')
  const blocks=new Map((emotion?emotion.blocks:media.blocks.filter(b=>b.anchorHash===media.anchorHash)).filter(b=>b.width===media.width&&b.height===media.height&&Math.min(b.width,b.height)>=1080&&coachReactionDurationAllowed(b.duration)).map(b=>[b.id,b]))
  const slots=videos.map(()=>({id:null,ready:false}))
  const frameWatches=[null,null]
  const failed=new Set(),used=new Set(),listeners=[]
  let enabled=false,intent=null,latestIntent=null,queuedMoment=null,active=null,pending=null,boundary=true,disposed=false,serial=0,lastPlayed=null,unavailableReported=false
  let wakeTimer=null
  const reportState=()=>{if(emotion)onState(emotion.snapshot())}
  function clearWake(){if(wakeTimer!==null)clearTimeout(wakeTimer);wakeTimer=null}
  function scheduleWake(){
    const delay=emotion?.wakeDelay?.()
    if(wakeTimer===null&&allowed()&&Number.isFinite(delay)&&delay>0)
      wakeTimer=setTimeout(()=>{wakeTimer=null;reconcile()},delay)
  }
  const safePause=v=>{try{v.pause()}catch{}}
  // Only opt-in assets whose verified source and digest match a local
  // first-party block may reach this closed-loop renderer.
  const pilotAssets=media.emotionAssets??RELEASED_EMOTION_PILOT_LOOPS
  const approvedLoops=media.coach===EMOTION_VIDEO_PILOT_PERSONA&&Array.isArray(pilotAssets)&&pilotAssets.length?pilotAssets.flatMap(asset=>{
    if(!asset||asset.startAnchorId!==media.anchorHash||asset.endAnchorId!==media.anchorHash||
       typeof asset.playbackSha256!=='string'||!/^[a-f0-9]{64}$/.test(asset.playbackSha256))return []
    const source=asset.restoredPlaybackUrl||asset.permanentPlaybackUrl
    const block=[...blocks.values()].find(b=>b.sha256===asset.playbackSha256&&
      source==='https://holistichouse.vercel.app'+b.src)
    return block?[{...asset,blockId:block.id}]:[]
  }):null
  function allowed(){return !disposed&&enabled&&intent&&intent.kind!=='hold'&&(!emotion||emotion.canPlay())}
  const momentKinds=new Set(['greeting','farewell','encouragement','understanding','closure'])
  function chooseFor(next){
    if(emotion)return emotion.choose(next,{enabled,failed:[...failed],previousId:lastPlayed})
    // V2 closed-loop rollout only. Directed edges need a separately verified
    // endpoint-aware renderer; never pass them into the legacy loop controller.
    if(approvedLoops){
      const candidates=approvedLoops.filter(asset=>!failed.has(asset.blockId))
      const previousId=approvedLoops.find(asset=>asset.blockId===lastPlayed)?.videoId
      const plan=planEmotionVideo({assets:candidates,characterId:media.coach,cameraGroup:media.group||'primary',
        currentAnchorId:media.anchorHash,intent:next,mode:media.emotionMode||'coach',sessionActive:enabled,previousId})
      if(!plan)return null
      const once=momentKinds.has(next.kind)
      const key=once?media.coach+':'+next.kind+':'+(['greeting','farewell'].includes(next.kind)?'session':next.turnKey??0):null
      if(key&&used.has(key))return null
      return {id:candidates.find(asset=>asset.videoId===plan.videoId&&
        (asset.restoredPlaybackUrl||asset.permanentPlaybackUrl)===plan.src).blockId,once,key}
    }
    return chooseCoachReaction(media.coach,next,[...blocks.keys()].filter(id=>!failed.has(id)),[...used],{group:media.group||'primary',previousId:lastPlayed})
  }
  function updateIntent(next,playAllowed){
    if(emotion){emotion.accept(next);latestIntent=next;intent=next;enabled=Boolean(playAllowed);queuedMoment=null;return}
    latestIntent=next
    enabled=Boolean(playAllowed)
    if(!enabled||!next||['hold','empathy'].includes(next.kind)){
      queuedMoment=null;intent=next;return
    }
    // A meaningful short utterance can end before the active video does.
    // Retain at most one relevant one-shot event, not a backlog of old emotions.
    if(queuedMoment&&(queuedMoment.turnKey!==next.turnKey||
       (next.speaker==='client'&&queuedMoment.speaker!=='client')||
       !chooseFor(queuedMoment)?.once))queuedMoment=null
    if(momentKinds.has(next.kind)&&chooseFor(next)?.once){
      if(!queuedMoment||queuedMoment.kind!=='farewell'||next.kind==='farewell')queuedMoment=next
    }
    intent=queuedMoment||latestIntent
  }
  function pick(){return chooseFor(intent)}
  function clearPending(){
    if(!pending)return
    const old=pending,i=old.slot;pending=null;serial++
    if(old.frameCallback!=null&&typeof videos[i].cancelVideoFrameCallback==='function')videos[i].cancelVideoFrameCallback(old.frameCallback)
    if(i!==active||boundary)safePause(videos[i])
  }
  function cancelFrameWatch(i){
    if(frameWatches[i]!=null&&typeof videos[i].cancelVideoFrameCallback==='function')videos[i].cancelVideoFrameCallback(frameWatches[i])
    frameWatches[i]=null
  }
  function watchActiveFrame(i){
    const v=videos[i],id=slots[i].id
    if(!emotion||active!==i||boundary||!allowed()||frameWatches[i]!=null||
      typeof v.requestVideoFrameCallback!=='function'||!blocks.get(id)?.safeCutPoints?.length)return
    frameWatches[i]=v.requestVideoFrameCallback((_,metadata)=>{
      frameWatches[i]=null
      if(disposed||active!==i||slots[i].id!==id||boundary)return
      if(!allowed()){showAnchor();return}
      if(emotion.safeCutAt(id,metadata?.mediaTime)){
        safePause(v);boundary=true;clearPending();reportState();reconcile();return
      }
      watchActiveFrame(i)
    })
  }
  function showAnchor(){
    clearWake()
    for(let i=0;i<2;i++)cancelFrameWatch(i)
    clearPending();for(const video of videos)safePause(video)
    // A directed edge may be between anchors when paused, hidden or denied.
    // Keep its last decoded frame and physical state. Only disposal clears it.
    if(emotion&&active!==null){
      const other=1-active;slots[other]={id:null,ready:false}
      videos[other].removeAttribute('src');videos[other].preload='none'
      try{videos[other].load()}catch{}
      return
    }
    active=null;boundary=true;onVisible(null,null);onReady(false)
  }
  function matches(i){
    const slot=slots[i],b=blocks.get(slot.id),v=videos[i]
    const base=globalThis.location?.origin||'https://holistichouse.vercel.app'
    let source;try{source=new URL(v.currentSrc,base)}catch{return false}
    return Boolean(b&&v.getAttribute('src')===b.src&&v.currentSrc&&source.pathname===b.src&&
      (!emotion||(source.origin===base&&!source.search&&!source.hash))&&
      v.readyState>=2&&coachPresentationMetadataMatches(b,v))
  }
  function prepare(i,id){
    const b=blocks.get(id);if(!b)return
    if(slots[i].id===id)return
    if(i===active&&!boundary)return
    if(pending?.slot===i)clearPending()
    const v=videos[i];safePause(v)
    slots[i]={id,ready:false}
    v.muted=true;v.playsInline=true;v.loop=false;v.preload='auto'
    v.setAttribute('src',b.src)
    try{v.load()}catch{fail(i,id)}
  }
  function fail(i,id){
    if(disposed||!id||slots[i].id!==id)return
    failed.add(id);slots[i].ready=false
    if(emotion&&active===i){emotion.fail(id);cancelFrameWatch(i);clearWake();safePause(videos[i]);reportState();onUnavailable();return}
    if(pending?.slot===i)clearPending()
    if(active===i){active=null;boundary=true;onVisible(null,null);onReady(false)}
    safePause(videos[i])
    reconcile()
  }
  function present(i,token){
    if(disposed||!pending||pending.slot!==i||pending.token!==token)return
    const p=pending,v=videos[i],choice=pick()
    if(!allowed()||choice?.id!==p.choice.id||!matches(i)||v.paused===true||v.ended){
      clearPending();reconcile();return
    }
    if(p.frameCallback!=null&&typeof v.cancelVideoFrameCallback==='function')v.cancelVideoFrameCallback(p.frameCallback)
    if(emotion&&!emotion.started(p.choice)){clearPending();return}
    const old=active;active=i;boundary=false;pending=null;lastPlayed=p.choice.id
    if(p.choice.once&&p.choice.key){used.add(p.choice.key);if(used.size>200)used.delete(used.values().next().value);queuedMoment=null;intent=latestIntent}
    onVisible(i,p.choice.id);onReady(true);reportState()
    if(old!==null&&old!==i){cancelFrameWatch(old);safePause(videos[old])}
    watchActiveFrame(i)
    reconcile() // preload the latest permitted next take, never cut the active one
  }
  function playPrepared(i,token){
    if(disposed||!pending||pending.slot!==i||pending.token!==token)return
    const v=videos[i],p=pending
    if(!allowed()||pick()?.id!==p.choice.id){clearPending();reconcile();return}
    if(!matches(i))return
    if(p.started)return
    if(v.currentTime>0.025||v.ended){
      if(!p.seeking){
        p.seeking=true
        try{v.currentTime=0}catch{fail(i,p.choice.id)}
      }
      return
    }
    p.started=true
    try{
      const attempt=v.play()
      if(attempt?.catch)void attempt.catch(()=>{
        if(pending?.token===token)fail(i,p.choice.id)
      })
    }catch{fail(i,p.choice.id)}
  }
  function reconcile(){
    if(disposed)return
    clearWake()
    if(!allowed()){showAnchor();return}
    if(emotion&&active!==null&&!boundary&&!emotion.snapshot().failedActive&&videos[active].paused===true){
      const slot=active,id=slots[slot].id
      try{const resume=videos[slot].play();if(resume?.catch)void resume.catch(()=>fail(slot,id))}catch{fail(slot,id)}
      watchActiveFrame(slot)
    }
    const choice=pick()
    if(!choice){
      if(active!==null&&!boundary)return // finish the current action before a normal anchor hold
      showAnchor()
      // A verified physical pose can be held without another encoded HOLD.
      // No candidate is not a media failure and must not disable the camera.
      if(emotion){scheduleWake();return}
      if(!unavailableReported&&intent.kind!=='farewell'){
        unavailableReported=true;onUnavailable()
      }
      return
    }
    unavailableReported=false
    if(pending){
      if(pending.choice.id===choice.id)return
      clearPending()
    }
    if(active!==null&&!boundary){
      prepare(1-active,choice.id) // also preload repeats; retain outgoing last frame
      return
    }
    let i=active===null?(slots.findIndex(s=>s.id===choice.id)>=0?slots.findIndex(s=>s.id===choice.id):0):
      1-active
    if(slots[i].id!==choice.id){prepare(i,choice.id);return}
    if(!slots[i].ready||!matches(i))return // outgoing last frame remains visible until ready
    if(!coachReactionCanStart({enabled:allowed(),playing:active!==null&&!boundary,atBoundary:boundary,ready:true,sameAnchor:true}))return
    const token=++serial
    pending={slot:i,choice,token,seeking:false,started:false,playing:false,frameCallback:null}
    playPrepared(i,token)
  }
  function listen(i,name,fn){const v=videos[i];v.addEventListener(name,fn);listeners.push(()=>v.removeEventListener(name,fn))}
  videos.forEach((v,i)=>{
    v.muted=true;v.playsInline=true;v.loop=false;v.preload='none'
    const ready=()=>{
      if(disposed||!slots[i].id)return
      if(!matches(i)){
        // loadedmetadata/loadeddata may precede a usable frame. Wrong actual dimensions are fatal.
        const b=blocks.get(slots[i].id)
        if(b&&v.videoWidth>0&&v.videoHeight>0&&(v.videoWidth!==b.width||v.videoHeight!==b.height||(v.readyState>=1&&!coachPresentationMetadataMatches(b,v))))fail(i,slots[i].id)
        return
      }
      slots[i].ready=true
      if(pending?.slot===i&&!pending.seeking)playPrepared(i,pending.token)
      else reconcile()
    }
    listen(i,'loadedmetadata',ready);listen(i,'loadeddata',ready);listen(i,'canplay',ready)
    listen(i,'seeked',()=>{if(pending?.slot===i){pending.seeking=false;playPrepared(i,pending.token)}})
    listen(i,'playing',()=>{
      const p=pending
      if(p?.slot!==i||!p.started)return
      p.playing=true
      if(typeof v.requestVideoFrameCallback==='function'){
        if(p.frameCallback==null)p.frameCallback=v.requestVideoFrameCallback(()=>present(i,p.token))
      }else present(i,p.token)
    })
    // Safari may defer a hidden layer's callback. Require real progress.
    listen(i,'timeupdate',()=>{
      if(emotion&&active===i&&!allowed()){showAnchor();return}
      const p=pending
      if(p?.slot===i&&p.playing&&v.currentTime>=.12&&v.readyState>=2)present(i,p.token)
    })
    listen(i,'ended',()=>{if(active!==i||disposed||boundary)return;if(emotion&&!emotion.complete(slots[i].id))return;cancelFrameWatch(i);boundary=true;reportState();reconcile()})
    listen(i,'error',()=>{if(slots[i].id)fail(i,slots[i].id)})
  })
  return {
    update(next,playAllowed){if(disposed)return;updateIntent(next,playAllowed);reconcile()},
    snapshot(){return {active:active===null?null:slots[active].id,pending:pending?.choice.id??null,boundary,wanted:pick()?.id??null,queued:queuedMoment?.kind??null,lastPlayed,failed:[...failed],used:[...used],...(emotion?{emotion:emotion.snapshot()}:{})}},
    dispose(){if(disposed)return;disposed=true;clearWake();clearPending();for(let i=0;i<2;i++)cancelFrameWatch(i);for(const remove of listeners)remove();for(const v of videos){safePause(v);v.removeAttribute('src');try{v.load()}catch{}}}
  }
}
