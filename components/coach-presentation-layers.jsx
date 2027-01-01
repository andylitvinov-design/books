'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {coachPresentationMetadataMatches} from '@/lib/coaching/coach-reaction-v4-registry.mjs'
import {coachVideoDocumentOrigin,coachVideoSources,coachVideoSourceMatches,COACH_VIDEO_STARTUP_MS} from '@/lib/coaching/coach-video-sources.mjs'
import styles from './my-coach-motion-media.module.css'
import {createCoachPresenceNetworkRecovery} from '@/lib/coaching/coach-presence-network-recovery.mjs'
import {publicHeroLayerRequested} from '@/lib/public-coach-directory-media.mjs'

// Original welcome, measured same-camera return, then presence.
// Separate role identity allows two layers to reuse the same immutable MP4.
export default function CoachPresentationLayers({opening,returnClip,presence,openingActive,returnActive,enabled,pilotActivated=true,publicHero=false,publicGreeting=false,metadataMatches=coachPresentationMetadataMatches,onOpeningDone,onReturnDone,onReady}){
  const openingRef=useRef(null)
  const returnRef=useRef(null)
  const presenceRef=useRef(null)
  const activeRoleRef=useRef(null)
  const visibleRef=useRef(null)
  const visibleSourceRef=useRef(null)
  const failedRef=useRef({})
  const playbackEpoch=useRef(0)
  const progressRef=useRef(null)
  const returnStarted=useRef(false)
  const [localRetries,setLocalRetries]=useState({})
  const retryByClip=useRef(new Set())
  const presenceNetworkRecovery=useRef(null)
  if(!presenceNetworkRecovery.current)presenceNetworkRecovery.current=createCoachPresenceNetworkRecovery()
  const [presenceRetryGeneration,setPresenceRetryGeneration]=useState(0)
  const [mounted,setMounted]=useState(false)
  const [failed,setFailed]=useState({})
  const [visibleRole,setVisibleRole]=useState(null)
  const role=openingActive?'opening':returnActive?'return':'presence'
  const active=openingActive?opening:returnActive?returnClip:presence
  const renderLayers=enabled||mounted
  const origin=typeof window==='undefined'?'':coachVideoDocumentOrigin(window)
  function sourceFor(clip,videoRole){
    const {pilot,local,remote}=coachVideoSources(clip,origin)
    const visible=visibleRole===videoRole
    if(pilot&&(!pilotActivated||(!visible&&(!enabled||role!==videoRole))))return {src:null,external:false}
    if(visible&&visibleSourceRef.current?.role===videoRole)return visibleSourceRef.current
    if(publicHero&&!publicHeroLayerRequested({role,videoRole,visibleRole,hasReturn:Boolean(returnClip)}))return {src:null,external:false}
    // Once shown, leave the outgoing element on its own source. The next role
    // may switch it to local without remounting the outgoing frame.
    const useLocal=Boolean(localRetries[videoRole]||(!visible&&localRetries[local]))
    return {src:remote&&!useLocal?remote:local,external:Boolean(remote&&!useLocal)}
  }
  const currentSource=sourceFor(active,role).src
  const presenceSrc=presence?.src
  const watchdog=Boolean(currentSource&&coachVideoSources(active,origin).remote)
  useEffect(()=>{if(enabled)setMounted(true)},[enabled])

  const fail=useCallback((clip,video,failedRole)=>{
    const ref=failedRole==='opening'?openingRef:failedRole==='return'?returnRef:presenceRef
    if(!clip||!video||ref.current!==video)return
    if(video.getAttribute('crossorigin')==='anonymous'&&enabled&&
      activeRoleRef.current===failedRole&&visibleRef.current!==failedRole&&!retryByClip.current.has(clip.src)){
      retryByClip.current.add(clip.src)
      video.pause()
      if(failedRole==='return')returnStarted.current=false
      setLocalRetries(previous=>({...previous,[failedRole]:true,[clip.src]:true}))
      return
    }
    presenceNetworkRecovery.current.failed({src:clip.src,video,code:video.error?.code,
      presenceOnly:failedRole==='presence'&&!publicHero&&!opening&&!returnClip})
    video.pause()
    failedRef.current={...failedRef.current,[failedRole]:true}
    setFailed(previous=>previous[failedRole]?previous:{...previous,[failedRole]:true})
    if(visibleRef.current===failedRole){
      visibleRef.current=null
      visibleSourceRef.current=null
      setVisibleRole(null)
      onReady(false)
    }
    // Hidden return failure retains the outgoing frame, not an abrupt cut.
    // Never fall back to a previously shown lower-resolution greeting.
    if(failedRole==='opening'&&activeRoleRef.current!=='return'&&activeRoleRef.current!=='presence'){
      onReturnDone()
      onOpeningDone()
    }
    // A failed optional bridge must not freeze the public coach on the last opening frame.
    if(publicGreeting&&failedRole==='return'&&activeRoleRef.current==='return')onReturnDone()
  },[enabled,onOpeningDone,onReturnDone,onReady,publicGreeting,publicHero,opening,returnClip])

  // A network failure removes the active playback target, so its normal
  // visibility/gesture listeners no longer exist. Recover the exact same
  // presence once after a real visible/online return, not a timer or loop.
  useEffect(()=>{
    if(!enabled||publicHero||opening||returnClip||!presenceSrc)return
    const recoverFailedPresence=()=>{
      if(!presenceNetworkRecovery.current.recover({src:presenceSrc,video:presenceRef.current,
        enabled,visible:document.visibilityState==='visible',online:navigator.onLine}))return
      failedRef.current={...failedRef.current,presence:false}
      setFailed(previous=>({...previous,presence:false}))
      setPresenceRetryGeneration(previous=>previous+1)
    }
    document.addEventListener('visibilitychange',recoverFailedPresence)
    window.addEventListener('online',recoverFailedPresence)
    window.addEventListener('pageshow',recoverFailedPresence)
    // Also handle an enabled transition after the document's visibility event.
    recoverFailedPresence()
    return()=>{document.removeEventListener('visibilitychange',recoverFailedPresence);window.removeEventListener('online',recoverFailedPresence);window.removeEventListener('pageshow',recoverFailedPresence)}
  },[enabled,publicHero,opening,returnClip,presenceSrc])

  useEffect(()=>{
    const videos={opening:openingRef.current,return:returnRef.current,presence:presenceRef.current}
    const target=active&&currentSource&&!failed[role]?videos[role]:null
    const epoch=++playbackEpoch.current
    activeRoleRef.current=enabled&&target?role:null
    progressRef.current=null
    for(const video of Object.values(videos)){
      if(video&&(!enabled||video!==target))video.pause()
    }
    if(!enabled||!target||!active)return()=>{playbackEpoch.current++;activeRoleRef.current=null;progressRef.current=null}
    const timer=watchdog?setTimeout(()=>{if(current()&&visibleRef.current!==role)fail(active,target,role)},COACH_VIDEO_STARTUP_MS):null
    let cancelled=false
    const current=()=>!cancelled&&epoch===playbackEpoch.current&&activeRoleRef.current===role
    const presenceOnly=!publicHero&&role==='presence'&&!opening&&!returnClip
    const play=()=>{
      if(presenceOnly&&document.visibilityState!=='visible')return
      if(!current()||!coachVideoSourceMatches(target,currentSource)||target.seeking||target.readyState<1)return
      if(!metadataMatches(active,target)){fail(active,target,role);return}
      if(target.ended&&role!=='presence'){
        if(role==='opening')onOpeningDone()
        else onReturnDone()
        return
      }
      if(role==='return'&&!returnStarted.current){
        if(Math.abs(target.currentTime-active.startTime)>1/24){
          try{target.currentTime=active.startTime}catch{fail(active,target,role)}
          return
        }
        returnStarted.current=true
      }
      progressRef.current={video:target,epoch,start:target.currentTime}
      const attempt=target.play()
      if(attempt?.catch)void attempt.catch(error=>{
        if(current()&&error?.name==='NotSupportedError')fail(active,target,role)
      })
    }
    const retryOnGesture=()=>{if(target.paused)play()}
    // Voice-only module coaches use the same silent, presence-only layer
    // during dialogue. Let the existing Play gesture recover blocked autoplay
    // there as well, without touching a public hero or restarting a running clip.
    const retryFromGesture=publicGreeting||presenceOnly
    const recoverPresence=()=>{
      if(!current())return
      if(document.visibilityState!=='visible'){if(!target.paused)target.pause();return}
      retryOnGesture()
    }
    if(presenceOnly){
      document.addEventListener('visibilitychange',recoverPresence)
      window.addEventListener('pageshow',recoverPresence)
    }
    target.addEventListener('loadedmetadata',play)
    target.addEventListener('seeked',play)
    if(retryFromGesture){
      target.addEventListener('canplay',retryOnGesture)
      // iOS Low Power Mode can reject muted autoplay until a real gesture.
      window.addEventListener('pointerdown',retryOnGesture,{passive:true})
    }
    play()
    return()=>{
      if(timer!==null)clearTimeout(timer)
      cancelled=true;playbackEpoch.current++;activeRoleRef.current=null;progressRef.current=null
      target.removeEventListener('loadedmetadata',play)
      target.removeEventListener('seeked',play)
      if(retryFromGesture){target.removeEventListener('canplay',retryOnGesture);window.removeEventListener('pointerdown',retryOnGesture)}
      if(presenceOnly){document.removeEventListener('visibilitychange',recoverPresence);window.removeEventListener('pageshow',recoverPresence)}
      target.pause()
    }
  },[enabled,renderLayers,role,active,currentSource,watchdog,failed,fail,onOpeningDone,onReturnDone,publicGreeting,publicHero,opening,returnClip,presenceRetryGeneration,metadataMatches])

  function valid(video,clip,videoRole){
    if(!coachVideoSourceMatches(video,video.getAttribute('src')))return false
    if(metadataMatches(clip,video))return true
    fail(clip,video,videoRole)
    return false
  }
  function reveal(video,clip,videoRole,epoch=playbackEpoch.current,mediaTime=video.currentTime){
    if(epoch!==playbackEpoch.current||failedRef.current[videoRole]||visibleRef.current===videoRole)return
    if(activeRoleRef.current!==videoRole||video.paused||video.ended||video.seeking||video.readyState<2)return
    const ref=videoRole==='opening'?openingRef:videoRole==='return'?returnRef:presenceRef
    if(ref.current!==video||!valid(video,clip,videoRole))return
    if(videoRole==='return'&&(!returnStarted.current||mediaTime<clip.startTime-1/48))return
    visibleSourceRef.current={role:videoRole,src:video.getAttribute('src'),external:video.getAttribute('crossorigin')==='anonymous'}
    visibleRef.current=videoRole
    setVisibleRole(videoRole)
    onReady(true)
  }
  function playing(video,clip,videoRole){
    if(visibleRef.current===videoRole||!valid(video,clip,videoRole))return
    if(typeof video.requestVideoFrameCallback==='function'){
      const epoch=playbackEpoch.current
      video.requestVideoFrameCallback((_,metadata)=>reveal(video,clip,videoRole,epoch,metadata?.mediaTime??video.currentTime))
    }
  }
  function metadata(video,clip,videoRole){
    if(!valid(video,clip,videoRole))return
    // Pre-seek the hidden bridge to its verified frame while the original
    // is visible. Never rewind it on a visibility or reduced-motion change.
    if(videoRole==='return'&&!returnStarted.current&&!video.seeking&&Math.abs(video.currentTime-clip.startTime)>1/24){
      try{video.currentTime=clip.startTime}catch{fail(clip,video,videoRole)}
    }
  }
  function ended(video,videoRole){
    if(activeRoleRef.current!==videoRole||!video.ended)return
    if(videoRole==='opening')onOpeningDone()
    if(videoRole==='return')onReturnDone()
  }
  function layer(clip,videoRole,ref){
    if(!clip)return null
    const {src,external}=sourceFor(clip,videoRole)
    // Public hero video layers are transparent until a verified frame. Its
    // original outer img is the fallback; avoid redundant HD poster requests.
    return <video key={videoRole+':'+(src||clip.src)+(videoRole==='presence'?':'+presenceRetryGeneration:'')} ref={ref} className={[styles.video,styles.presentationLayer].join(' ')}
      data-coach-presentation-video={visibleRole===videoRole?'true':undefined}
      data-presentation-layer={videoRole} data-presentation-visible={visibleRole===videoRole?'true':'false'}
      crossOrigin={external?'anonymous':undefined} src={src||undefined} poster={publicHero?undefined:clip.poster} muted loop={videoRole==='presence'} playsInline preload={!src?'none':(videoRole==='opening'||publicGreeting&&videoRole===role)?'auto':'metadata'}
      controls={false} disablePictureInPicture
      onLoadedMetadata={event=>metadata(event.currentTarget,clip,videoRole)}
      onPlaying={event=>playing(event.currentTarget,clip,videoRole)}
      onTimeUpdate={event=>{
        const video=event.currentTarget
        const progress=progressRef.current
        if(progress?.video===video&&video.currentTime-progress.start>=.12)reveal(video,clip,videoRole,progress.epoch)
      }}
      onEnded={videoRole==='presence'?undefined:event=>ended(event.currentTarget,videoRole)}
      onError={event=>{const video=event.currentTarget;if(src&&video.error)fail(clip,video,videoRole)}} />
  }
  if(!renderLayers)return null
  return <>{layer(opening,'opening',openingRef)}{layer(returnClip,'return',returnRef)}{layer(presence,'presence',presenceRef)}</>
}
