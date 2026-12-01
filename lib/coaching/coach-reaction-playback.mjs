// Double-buffered first-party V4 reaction playback, independent from dialogue/audio.
import {chooseCoachReaction,coachReactionCanStart} from './coach-reaction-director.mjs'
import {coachVideoSources,coachVideoSourceMatches,COACH_VIDEO_STARTUP_MS} from './coach-video-sources.mjs'
import {coachReactionDurationAllowed,coachPresentationMetadataMatches} from './coach-reaction-v4-registry.mjs'

export function createReactionPlayback({media,videos,origin='',startupMs=COACH_VIDEO_STARTUP_MS,onVisible=()=>{},onReady=()=>{},onUnavailable=()=>{}}){
  // Exactly two visual layers. This controller never obtains or mutates audio,
  // microphone state, transport, session timer, conversation text or model state.
  if(!media||!Array.isArray(videos)||videos.length!==2)throw new Error('Invalid reaction media')
  const blocks=new Map(media.blocks.filter(b=>b.anchorHash===media.anchorHash&&b.width===media.width&&b.height===media.height&&Math.min(b.width,b.height)>=1080&&coachReactionDurationAllowed(b.duration)).map(b=>[b.id,b]))
  const slots=videos.map(()=>({id:null,ready:false}))
  const fallbackUsed=new Set()
  const failed=new Set(),used=new Set(),listeners=[]
  let enabled=false,intent=null,latestIntent=null,queuedMoment=null,active=null,pending=null,boundary=true,disposed=false,serial=0,lastPlayed=null,unavailableReported=false
  const safePause=v=>{try{v.pause()}catch{}}
  function pick(){return chooseCoachReaction(media.coach,intent,[...blocks.keys()].filter(id=>!failed.has(id)),[...used],{group:media.group||'primary',previousId:lastPlayed})}
  function allowed(){return !disposed&&enabled&&intent&&intent.kind!=='hold'}
  const momentKinds=new Set(['greeting','farewell','encouragement','understanding','closure'])
  function chooseFor(next){
    return chooseCoachReaction(media.coach,next,[...blocks.keys()].filter(id=>!failed.has(id)),[...used],{group:media.group||'primary',previousId:lastPlayed})
  }
  function updateIntent(next,playAllowed){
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
  function clearPending(){
    if(!pending)return
    const old=pending,i=old.slot;pending=null;serial++
    if(old.frameCallback!=null&&typeof videos[i].cancelVideoFrameCallback==='function')videos[i].cancelVideoFrameCallback(old.frameCallback)
    if(i!==active||boundary)safePause(videos[i])
  }
  function clearStartup(slot){
    if(slot.timer!=null){clearTimeout(slot.timer);slot.timer=null}
  }
  function reset(i){
    const v=videos[i]
    clearStartup(slots[i])
    slots[i]={id:null,ready:false}
    safePause(v);v.removeAttribute('src');v.removeAttribute('crossorigin');v.preload='none'
    try{v.load()}catch{}
  }
  function showAnchor(){
    clearPending()
    for(const [i,video] of videos.entries()){
      if(slots[i].pilot&&slots[i].expected)reset(i)
      else safePause(video)
    }
    active=null;boundary=true;onVisible(null,null);onReady(false)
  }
  function matches(i){
    const slot=slots[i],b=blocks.get(slot.id),v=videos[i]
    return Boolean(b&&coachVideoSourceMatches(v,slot.expected)&&v.readyState>=2&&coachPresentationMetadataMatches(b,v))
  }
  function armStartup(i){
    const slot=slots[i]
    if(!slot.watch||slot.shown||slot.timer!=null)return
    slot.timer=setTimeout(()=>{
      slot.timer=null
      if(slots[i]===slot&&allowed()&&pick()?.id===slot.id&&(active===null||boundary))fail(i,slot)
    },startupMs)
  }
  function prepare(i,id,reload=false){
    const b=blocks.get(id);if(!b)return
    if(slots[i].id===id&&!reload)return
    if(active!==null&&!boundary&&(i===active||fallbackUsed.has(id)))return
    if(pending?.slot===i)clearPending()
    clearStartup(slots[i])
    const v=videos[i];safePause(v)
    const {pilot,local,remote}=coachVideoSources(b,origin)
    const useRemote=Boolean(remote&&!fallbackUsed.has(id))
    const slot={id,pilot,expected:useRemote?remote:local,remote:useRemote,watch:Boolean(remote),ready:false,shown:false,timer:null}
    slots[i]=slot
    v.muted=true;v.playsInline=true;v.loop=false;v.preload='auto'
    if(useRemote)v.setAttribute('crossorigin','anonymous')
    else v.removeAttribute('crossorigin')
    v.setAttribute('src',slot.expected)
    if(active===null||boundary)armStartup(i)
    try{v.load()}catch{fail(i,slot)}
  }
  function fail(i,slot,{retry=true}={}){
    const {id}=slot
    if(disposed||!id||slots[i]!==slot)return
    clearStartup(slot)
    if(retry&&!slot.shown&&slot.remote&&!fallbackUsed.has(id)&&allowed()){
      fallbackUsed.add(id)
      if(active!==null&&!boundary){reset(i);return} // wait until this clip is wanted, not speculative fallback bytes
      prepare(i,id,true)
      return
    }
    failed.add(id);slots[i].ready=false
    if(pending?.slot===i)clearPending()
    if(active===i){active=null;boundary=true;onVisible(null,null);onReady(false)}
    safePause(videos[i])
    if(slot.pilot)reset(i)
    reconcile()
  }
  function present(i,token){
    if(disposed||!pending||pending.slot!==i||pending.token!==token)return
    const p=pending,v=videos[i],choice=pick()
    if(!allowed()||choice?.id!==p.choice.id||!matches(i)||v.paused===true||v.ended){
      clearPending();reconcile();return
    }
    if(p.frameCallback!=null&&typeof v.cancelVideoFrameCallback==='function')v.cancelVideoFrameCallback(p.frameCallback)
    clearStartup(slots[i]);slots[i].shown=true
    const old=active;active=i;boundary=false;pending=null;lastPlayed=p.choice.id
    if(p.choice.once&&p.choice.key){used.add(p.choice.key);if(used.size>200)used.delete(used.values().next().value);queuedMoment=null;intent=latestIntent}
    onVisible(i,p.choice.id);onReady(true)
    if(old!==null&&old!==i)safePause(videos[old])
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
        try{v.currentTime=0}catch{fail(i,slots[i])}
      }
      return
    }
    p.started=true
    const slot=slots[i]
    try{
      const attempt=v.play()
      if(attempt?.catch)void attempt.catch(error=>{
        if(pending?.token===token)fail(i,slot,{retry:error?.name!=='NotAllowedError'&&error?.name!=='AbortError'})
      })
    }catch(error){fail(i,slot,{retry:error?.name!=='NotAllowedError'&&error?.name!=='AbortError'})}
  }
  function reconcile(){
    if(disposed)return
    if(!allowed()){showAnchor();return}
    const choice=pick()
    if(!choice){
      if(active!==null&&!boundary)return // finish the current action before a normal anchor hold
      showAnchor()
      if(!unavailableReported&&intent.kind!=='farewell'){
        unavailableReported=true;onUnavailable()
      }
      return
    }
    unavailableReported=false
    for(const [i,slot] of slots.entries()){
      if(slot.id===choice.id)continue
      clearStartup(slot)
      if(i!==active&&slot.pilot&&!slot.shown){if(pending?.slot===i)clearPending();reset(i)}
    }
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
    armStartup(i)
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
        if(b&&coachVideoSourceMatches(v,slots[i].expected)&&v.videoWidth>0&&v.videoHeight>0&&(v.videoWidth!==b.width||v.videoHeight!==b.height||(v.readyState>=1&&!coachPresentationMetadataMatches(b,v))))fail(i,slots[i])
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
      if(p?.slot!==i||!p.started||!matches(i))return
      p.playing=true
      if(typeof v.requestVideoFrameCallback==='function'){
        if(p.frameCallback==null)p.frameCallback=v.requestVideoFrameCallback(()=>present(i,p.token))
      }else present(i,p.token)
    })
    // Safari may defer a hidden layer's callback. Require real progress.
    listen(i,'timeupdate',()=>{
      const p=pending
      if(p?.slot===i&&p.playing&&v.currentTime>=.12&&v.readyState>=2)present(i,p.token)
    })
    listen(i,'ended',()=>{if(active!==i||disposed||!v.ended||!coachVideoSourceMatches(v,slots[i].expected))return;boundary=true;reconcile()})
    listen(i,'error',()=>{if(slots[i].id&&v.error&&(!v.currentSrc||coachVideoSourceMatches(v,slots[i].expected)))fail(i,slots[i])})
  })
  return {
    update(next,playAllowed){if(disposed)return;updateIntent(next,playAllowed);reconcile()},
    snapshot(){return {active:active===null?null:slots[active].id,pending:pending?.choice.id??null,boundary,wanted:pick()?.id??null,queued:queuedMoment?.kind??null,lastPlayed,failed:[...failed],used:[...used]}},
    dispose(){if(disposed)return;disposed=true;clearPending();for(const remove of listeners)remove();for(const i of videos.keys())reset(i)}
  }
}
