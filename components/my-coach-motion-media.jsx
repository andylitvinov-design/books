'use client'
import {dionCallVideoOptions,dionCallVideoChoice,dionStandingVideoMetadataMatches} from '@/lib/coaching/dion-call-video-variants.mjs'
import {coachGreetingLoop,coachSessionPortrait} from '@/lib/coaching/coach-greeting-loops.mjs'
import {coachModuleMotionMedia,coachModuleStaticMedia} from '@/lib/coaching/coach-module-media.mjs'
import {coachModuleMotionSource} from '@/lib/coaching/coach-module-media-contract.mjs'
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {coachVisualClip,normalizeCoachVisualScene} from '@/lib/coaching/coach-visual-cues.mjs'
import {coachNaturalTake,coachNaturalVideoPath,coachVideoPosterPath} from '@/lib/coaching/coach-natural-motion.mjs'
import styles from './my-coach-motion-media.module.css'
import {hasDirectoryArtwork,observeDirectoryMedia,publicHeroPoster,coachMotionRequested} from '@/lib/public-coach-directory-media.mjs'
import SamirMotionVideos from './samir-motion-videos'
import {samirMotionTake} from '@/lib/coaching/samir-motion.mjs'
import {releasedReactionMedia,protectedCoachPresence,isCoachPresentationContext,coachPresentationOpening,releasedCoachPresentationLoop} from '@/lib/coaching/coach-reaction-v4-registry.mjs'
import {REACTION_V4_RELEASED,REACTION_V5_CAMERA_GROUPS} from '@/lib/coaching/coach-reaction-v4-release.mjs'
import dynamic from 'next/dynamic'
// Session-only playback stays outside the public card/homepage critical chunk.
const loadReactionDirector=()=>import('./coach-reaction-director-media')
const CoachReactionDirectorMedia=dynamic(()=>import('./coach-reaction-director-media'),{ssr:false})
import CoachPresentationLayers from './coach-presentation-layers'
const CarmenSessionPresence=dynamic(()=>import('./carmen-session-presence'),{ssr:false})
import {coachContextualPresence,contextualPresenceRole,contextualPresenceMetadataMatches} from '@/lib/coaching/coach-contextual-presence.mjs'
import {selectCoachReactionCameraGroup,ownerSessionCameraPreference} from '@/lib/coaching/coach-reaction-camera.mjs'
import {qualityScreenedReactionMedia,qualityScreenedPublicPresence,coachPresentationReturn} from '@/lib/coaching/coach-reaction-quality.mjs'
import {caesarPresentation} from '@/lib/coaching/caesar-greeting-video.mjs'
import {withStagedV8Reactions,stagedV8Presentation,stagedV8Return} from '@/lib/coaching/coach-reaction-v8.mjs'
import {withBalancedReactions} from '@/lib/coaching/coach-balanced-reactions.mjs'

// Samir has a calm, silent cinematic loop. Keep the original six videos and do not connect decorative motion to TTS or client microphone audio.
// Merlin and Harry have welcoming smiles, with Harry's existing attentive loop retained.
const VIDEO_PERSONAS=new Set(['mira','max','sofia','alex','merlin','harry','genie'])
const PHASES=new Set(['greeting','idle','listening','speaking','thinking'])
const MEDIA_ROOT='/images/holistic-house/my-coach-motion/'
// Samir's third, no-speech MP4 is owner-approved, not the rejected talking clip.

// Decorative silent video. Never synthesizes facial movement or reads audio.
export default function MyCoachMotionMedia({personaId,phase='idle',context='card',className='',scene,reactionIntent,emotionRelease=null,presentationLoop=false,pilotActivated=context!=='hero',deferDirectoryPoster=false,deferHiddenHeroMedia=false,dionVideoStyle}){
  const containerRef=useRef(null)
  const videoRef=useRef(null)
  const modulePlayRef=useRef(null)
  const moduleMotion=coachModuleMotionMedia(personaId)
  const moduleStatic=coachModuleStaticMedia(personaId)
  // A symbol is already renderable without a network request or an observer.
  const deferPoster=context==='card'&&deferDirectoryPoster&&hasDirectoryArtwork(moduleStatic,moduleMotion)
  const [directoryRequested,setDirectoryRequested]=useState(false)
  const requestPoster=!deferPoster||directoryRequested
  useEffect(()=>{
    if(!deferPoster||directoryRequested||!containerRef.current)return
    return observeDirectoryMedia(containerRef.current,()=>setDirectoryRequested(true))
  },[deferPoster,directoryRequested])
  const [motionAllowed,setMotionAllowed]=useState(false)
  const [inViewport,setInViewport]=useState(false)
  const [pageVisible,setPageVisible]=useState(true)
  const [videoReady,setVideoReady]=useState(false)
  const [missingPoster,setMissingPoster]=useState(null)
  const [unavailableCamera,setUnavailableCamera]=useState(null)
  const [failedLegacy,setFailedLegacy]=useState([])
  const [openingDone,setOpeningDone]=useState(null)
  const [returnDone,setReturnDone]=useState(null)
  const cameraVisitRef=useRef(null)
  const [sessionCamera,setSessionCamera]=useState(null)
  const supported=PUBLIC_COACH_PERSONA_IDS.includes(personaId)
  const isGenie=personaId==='genie'
  const selectedDion=Boolean(dionVideoStyle)&&context==='session'&&coachSessionPortrait(personaId,context)?dionCallVideoChoice(dionCallVideoOptions(personaId),dionVideoStyle):null
  const isModuleMotion=Boolean(moduleMotion)&&!selectedDion
  const greetingLoop=coachGreetingLoop(personaId,context)
  const sessionContext=context==='session'
  const directorActive=sessionContext&&Boolean(reactionIntent)
  const phaseState=PHASES.has(phase)?phase:'idle'
  const state=directorActive&&phaseState==='listening'&&reactionIntent.speaker==='none'?'idle':phaseState
  // Carmen's verified portrait pair stays mounted across voice phases.
  const carmenSession=sessionContext&&personaId==='carmen'
  const [carmenClip,setCarmenClip]=useState(null)
  const dionSeated=selectedDion?.style==='seated'
  const sessionPortrait=selectedDion?.style==='standing'?selectedDion:coachSessionPortrait(personaId,context,carmenSession||dionSeated?'idle':state)
  const carmenListeningPortrait=carmenSession?coachSessionPortrait(personaId,context,'listening'):null
  const contextualPack=coachContextualPresence(personaId,context,selectedDion?.style)
  const contextualRole=contextualPresenceRole(contextualPack,reactionIntent,state)
  const hasVideo=VIDEO_PERSONAS.has(personaId)||isModuleMotion||Boolean(greetingLoop||sessionPortrait||contextualPack)
  // Warm only the selected coach's call renderer, not the public directory.
  // The actual MP4 is still selected by the verified camera controller.
  useEffect(()=>{if(sessionContext||context==='greeting')void loadReactionDirector().catch(()=>{})},[sessionContext,context])
  const presentationActive=isCoachPresentationContext(context,presentationLoop)
  const pinnedPresentation=useMemo(()=>presentationActive?protectedCoachPresence(personaId,REACTION_V4_RELEASED):null,[presentationActive,personaId])
  const presentation=useMemo(()=>presentationActive?stagedV8Presentation(personaId,REACTION_V4_RELEASED,qualityScreenedPublicPresence(personaId,REACTION_V4_RELEASED,pinnedPresentation)):null,[presentationActive,pinnedPresentation,personaId])||greetingLoop
  // Owner 2026-11-28: original acting is additive, never replaced by HD.
  // Play the exact approved opening once, then the current screened HD loop.
  // Native resolution is not an eligibility criterion for a pinned original.
  // Existing decoded-layer handoff retains the outgoing frame; media-level
  // pose/color matching is a separate remaster, not a crossfade of faces.
  const opening=presentationActive?coachPresentationOpening(personaId):null
  const openingActive=Boolean(opening&&openingDone!==personaId)
  const returnClip=useMemo(()=>opening&&presentation?(stagedV8Return(personaId,REACTION_V4_RELEASED,presentation,opening)||coachPresentationReturn(personaId,REACTION_V4_RELEASED,presentation,opening)):null,[personaId,presentation,opening])
  const returnActive=Boolean(!openingActive&&returnClip&&returnDone!==personaId)
  const activePresentation=openingActive?opening:returnActive?returnClip:presentation
  // Lock the released HD camera for the whole session. Exhaustion holds its
  // verified anchor, never switches camera or falls back to legacy SD.
  // Presentation restoration and byte staging do not admit a dialogue camera.
  // Merlin's staged primary greeting has no approved neutral dialogue loop.
  const preferredGroup=REACTION_V5_CAMERA_GROUPS[personaId]||'primary'
  // A device-local, non-personal alternating preference makes both original
  // camera groups reachable across distinct visual visits. Lock on mount,
  // including StrictMode effect replay. No mid-dialogue camera switching.
  useLayoutEffect(()=>{
    if(!sessionContext){cameraVisitRef.current=null;setSessionCamera(null);return}
    if(cameraVisitRef.current?.persona===personaId)return
    let visit=0
    try{
      const key='hh-coach-motion-visit-v1:'+personaId
      visit=localStorage.getItem(key)==='1'?1:0
      localStorage.setItem(key,visit?'0':'1')
    }catch{}
    const choice={persona:personaId,group:ownerSessionCameraPreference(preferredGroup,visit)}
    cameraVisitRef.current=choice
    setSessionCamera(choice)
  },[sessionContext,personaId,preferredGroup])
  // Card and hero renders use their own media, never the dialogue camera.
  const requestedGroup=sessionContext&&!selectedDion&&sessionCamera?.persona===personaId?sessionCamera.group:null
  const cameraGroup=useMemo(()=>!requestedGroup?null:selectCoachReactionCameraGroup(personaId,REACTION_V4_RELEASED,requestedGroup),[personaId,requestedGroup])
  const released=useMemo(()=>{
    const original=sessionContext&&cameraGroup?withBalancedReactions(withStagedV8Reactions(qualityScreenedReactionMedia(releasedReactionMedia(personaId,REACTION_V4_RELEASED,cameraGroup),{restoreApprovedOriginals:true}))):null
    return original&&emotionRelease?.personaId===personaId&&emotionRelease.cameraGroup===cameraGroup?
      {...original,emotionRelease}:original
  },[sessionContext,personaId,cameraGroup,emotionRelease])
  const sessionReserve=useMemo(()=>{
    if(!sessionContext)return null
    if(selectedDion)return sessionPortrait
    if(cameraGroup){
      const same=releasedCoachPresentationLoop(personaId,REACTION_V4_RELEASED,cameraGroup)
      // Only a screened neutral presence from the locked camera is eligible.
      const screened=qualityScreenedPublicPresence(personaId,REACTION_V4_RELEASED,same)
      if(screened?.group===cameraGroup&&screened?.anchorHash===released?.anchorHash)return screened
    }
    // With no admitted dialogue camera, a separately approved presence clip
    // is preferable to silently claiming a still portrait is video.
    if(cameraGroup)return null
    if(personaId==='carmen'&&sessionPortrait)return sessionPortrait
    return qualityScreenedPublicPresence(personaId,REACTION_V4_RELEASED,protectedCoachPresence(personaId,REACTION_V4_RELEASED))??sessionPortrait
  },[sessionContext,personaId,cameraGroup,released,sessionPortrait,selectedDion])
  const sessionPoster=useMemo(()=>sessionContext?(contextualPack&&!cameraGroup?contextualPack.poster:selectedDion?sessionPortrait.poster:carmenSession&&!cameraGroup&&sessionReserve&&sessionReserve===sessionPortrait?sessionPortrait.poster:protectedCoachPresence(personaId,REACTION_V4_RELEASED)?.poster):null,[sessionContext,personaId,carmenSession,cameraGroup,sessionReserve,sessionPortrait,selectedDion,contextualPack])
  function failCamera(group=cameraGroup){setUnavailableCamera(personaId+':'+group)}
  const fallbackScene=state==='greeting'?'welcome':state==='listening'?'attentive':'calm'
  const visualScene=directorActive?normalizeCoachVisualScene(reactionIntent.scene,fallbackScene):
    state==='speaking'?normalizeCoachVisualScene(scene,'explain'):fallbackScene
  const protectedHold=directorActive&&reactionIntent.kind==='hold'
  const neutralOnly=directorActive&&reactionIntent.kind==='empathy'
  const clip=personaId==='harry'?coachVisualClip(state,visualScene):coachNaturalTake(state,visualScene)
  const samirTake=isGenie?(neutralOnly?'idle':samirMotionTake(state,visualScene)):null
  const fallbackPoster=isModuleMotion?moduleMotion.poster:moduleStatic?(context==='card'?moduleStatic.directoryPortrait:moduleStatic.poster):supported?(personaId==='harry'?MEDIA_ROOT+'harry-soft-still.webp':isGenie?MEDIA_ROOT+'genie-natural-opening-v2.webp':personaId==='caesar'?(caesarPresentation(personaId)?.poster||MEDIA_ROOT+'caesar-emblem.svg'):MEDIA_ROOT+personaId+'-still.webp'):null
  const harryClip=state==='listening'?'attentive':'calm'
  const greetingSrc=state==='greeting'&&(personaId==='merlin'||personaId==='harry')
    ?MEDIA_ROOT+personaId+'-greeting-real-v2.mp4':null
  const legacySrc=supported&&hasVideo&&!isGenie?(greetingSrc||(
    personaId==='merlin'?MEDIA_ROOT+'merlin-greeting-real-v2.mp4':
    personaId==='harry'?MEDIA_ROOT+'harry-soft-'+harryClip+'.mp4':
    coachNaturalVideoPath(personaId,state,visualScene))):null

  // Only the protected one-shot visual opening can advance to the calm loop.
  // Audio, speech phase and Play/Replay never restart the visual greeting.
  const calmSrc=personaId==='harry'?MEDIA_ROOT+'harry-soft-calm.mp4':coachNaturalVideoPath(personaId,'idle','calm')
  const attentiveSrc=personaId==='harry'?MEDIA_ROOT+'harry-soft-attentive.mp4':coachNaturalVideoPath(personaId,'listening','attentive')
  const reserveSrc=[neutralOnly||(directorActive&&personaId==='merlin'&&state!=='greeting')?calmSrc:legacySrc,calmSrc,attentiveSrc].find(path=>path&&!failedLegacy.includes(path))||null
  const moduleSource=coachModuleMotionSource(moduleMotion,{sessionContext,presentationActive,openingDone:openingDone===personaId,failed:failedLegacy})
  const src=isModuleMotion?moduleSource:presentationActive?(activePresentation?.src||null):reserveSrc
  const framePoster = presentationActive?null:coachVideoPosterPath(src)
  const currentPoster=presentationActive?(openingActive?opening?.poster||presentation?.poster||pinnedPresentation?.poster:presentation?.poster||pinnedPresentation?.poster||opening?.poster):sessionContext?(released?.poster||sessionPoster):framePoster
  // Keep the initial public poster while a verified video covers it. Error
  // and reduced-motion states still receive the existing camera fallback.
  const preferredPoster=publicHeroPoster({context,deferHiddenHeroMedia,motionAllowed,videoReady,openingPoster:opening?.poster,currentPoster})
  // Large Harry surfaces must not reveal the old tiny rail poster on error.
  const harryOriginalPoster=MEDIA_ROOT+'harry-greeting-real-v2.webp'
  const largeHarryFallback=personaId==='harry'&&(presentationActive||sessionContext)
    ? (preferredPoster===harryOriginalPoster?(pinnedPresentation?.poster||sessionPoster||harryOriginalPoster):harryOriginalPoster):fallbackPoster
  const poster=isModuleMotion?moduleMotion.poster:preferredPoster&&preferredPoster!==missingPoster?preferredPoster:largeHarryFallback
  const mediaIdentity=selectedDion?selectedDion.sha256:isModuleMotion?src:presentationActive?personaId+'-presentation':released?.anchorHash||(carmenSession&&!cameraGroup?sessionPortrait?.id||src:src)

  useLayoutEffect(()=>{
    if(!requestPoster)return
    const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const sync=()=>setMotionAllowed(!preference?.matches)
    sync()
    if(preference?.addEventListener)preference.addEventListener('change',sync)
    else preference?.addListener?.(sync)
    return()=>{
      if(preference?.removeEventListener)preference.removeEventListener('change',sync)
      else preference?.removeListener?.(sync)
    }
  },[requestPoster])
  useEffect(()=>{
    if(!requestPoster)return
    const onVisibility=()=>setPageVisible(document.visibilityState!=='hidden')
    onVisibility()
    document.addEventListener('visibilitychange',onVisibility)
    return()=>document.removeEventListener('visibilitychange',onVisibility)
  },[requestPoster])
  useLayoutEffect(()=>{
    if(!requestPoster)return
    const node=containerRef.current
    if(!node)return
    // Avoid waiting for the first asynchronous IntersectionObserver callback
    // when the immersive call is already on screen.
    if(sessionContext||context==='greeting'){const rect=node.getBoundingClientRect();setInViewport(rect.width>0&&rect.height>0&&rect.bottom>0&&rect.right>0&&rect.top<window.innerHeight&&rect.left<window.innerWidth)}
    if(typeof IntersectionObserver==='undefined'){
      setInViewport(true)
      return
    }
    const observer=new IntersectionObserver(entries=>{
      setInViewport(entries.some(entry=>entry.isIntersecting))
    },{rootMargin:'60px',threshold:0.05})
    observer.observe(node)
    return()=>observer.disconnect()
  },[personaId,supported,sessionContext,context,requestPoster])
  useEffect(()=>{setVideoReady(false)},[mediaIdentity,personaId])
  useEffect(()=>{setOpeningDone(null);setReturnDone(null);setUnavailableCamera(null)},[personaId,presentationActive])
  const reserveActive=sessionContext&&!protectedHold&&Boolean(sessionReserve||contextualPack)&&(!released||unavailableCamera===personaId+':'+cameraGroup)
  const contextualActive=reserveActive&&!cameraGroup&&!isModuleMotion&&Boolean(contextualPack)
  const contextualVisible=videoReady&&contextualRole&&Object.values(contextualPack?.clips||{}).some(x=>x.id===carmenClip)?carmenClip:'still'
  const dionPair=reserveActive&&dionSeated&&Boolean(sessionPortrait)
  const carmenPair=reserveActive&&carmenSession&&!cameraGroup&&sessionReserve===sessionPortrait&&Boolean(carmenListeningPortrait)
  const shouldPlay=requestPoster&&supported&&hasVideo&&motionAllowed&&(sessionContext||inViewport)&&pageVisible&&
    coachMotionRequested(context,pilotActivated)&&
    (isModuleMotion?Boolean(src):presentationActive?Boolean(opening||presentation):sessionContext?Boolean(released||reserveActive):(!protectedHold&&(isGenie||Boolean(src))))
  const modulePlaybackRetry=isModuleMotion?phaseState+':'+Boolean(pilotActivated):null
  useEffect(()=>{
    if(!isModuleMotion&&(presentationActive||sessionContext))return
    const video=videoRef.current
    if(!video){modulePlayRef.current=null;return}
    if(!shouldPlay){modulePlayRef.current=null;video.pause();setVideoReady(false);return}
    // Keep a pending play attempt across phase changes on this exact module
    // element. A later transient rejection may consume one already-requested
    // phase retry, but may never create a perpetual retry loop.
    if(isModuleMotion){
      const prior=modulePlayRef.current
      if(prior?.video===video&&prior.src===src&&prior.personaId===personaId){
        prior.active=true
        if(prior.phase!==modulePlaybackRetry){prior.phase=modulePlaybackRetry;prior.retry=true}
        return()=>{prior.active=false}
      }
      modulePlayRef.current=null
      if(!video.paused)return
      const pending={video,src,personaId,phase:modulePlaybackRetry,retry:false,active:true}
      modulePlayRef.current=pending
      const current=()=>modulePlayRef.current===pending&&pending.active&&videoRef.current===video
      function start(){
        const attempt=video.play()
        if(!attempt?.then){if(modulePlayRef.current===pending)modulePlayRef.current=null;return}
        void attempt.then(()=>{if(modulePlayRef.current===pending)modulePlayRef.current=null},error=>{
          if(!current()){if(modulePlayRef.current===pending)modulePlayRef.current=null;return}
          if(['NotAllowedError','AbortError'].includes(error?.name)){
            if(video.paused){setVideoReady(false);if(pending.retry){pending.retry=false;start();return}}
            modulePlayRef.current=null;return
          }
          modulePlayRef.current=null;setVideoReady(false)
          if(src)setFailedLegacy(previous=>previous.includes(src)?previous:[...previous,src])
          if(src===moduleMotion.opening)setOpeningDone(personaId)
        })
      }
      start()
      return()=>{pending.active=false}
    }
    modulePlayRef.current=null
    let obsolete=false
    const attempt=video.play()
    if(attempt?.catch)void attempt.catch(error=>{
      if(obsolete||videoRef.current!==video)return
      setVideoReady(false)
      if(!presentationActive&&src)setFailedLegacy(previous=>previous.includes(src)?previous:[...previous,src])
    })
    return()=>{obsolete=true}
  },[shouldPlay,src,presentationActive,sessionContext,isModuleMotion,personaId,modulePlaybackRetry])
  const finishPresentationOpening=useCallback(()=>setOpeningDone(personaId),[personaId])
  const finishPresentationReturn=useCallback(()=>setReturnDone(personaId),[personaId])
  if(!supported)return null
  return <span ref={containerRef} className={[styles.media,className].filter(Boolean).join(' ')}
    data-coach-motion-media={personaId} data-coach-motion-context={context}
    data-coach-directory-poster={deferPoster?(requestPoster?'requested':'deferred'):undefined}
    data-coach-directory-poster-src={deferPoster?poster:undefined}
    data-dion-selected-video={selectedDion?.style} data-coach-motion-state={state} data-coach-motion-clip={isModuleMotion?(src===moduleMotion.opening?personaId+'-greeting':src===moduleMotion.listening?personaId+'-listening':'still'):presentationActive?(activePresentation?.id||'still'):contextualActive?contextualVisible:(carmenPair||dionPair)?(carmenClip||sessionPortrait.id):selectedDion?selectedDion.id:released?'reaction-v4':isGenie?samirTake:hasVideo?(greetingSrc||personaId==='merlin'?'greeting-real-v2':personaId==='harry'?harryClip:clip):'still'}
    data-coach-reaction-mode={isModuleMotion?(src?personaId+'-silent-presence':'hd-anchor'):presentationActive?(openingActive?'presentation-original':returnActive?'presentation-return':presentation?'presentation-loop':'presentation-still'):sessionContext?(reserveActive?'approved-reserve-loop':released?'v4':'hd-anchor'):undefined}
    data-coach-quality-hold={sessionContext&&unavailableCamera===personaId+':'+cameraGroup?'true':undefined}
    data-coach-presentation-loop={presentation?.id}
    data-coach-presentation-opening={openingActive?opening.id:undefined}
    data-coach-presentation-return={returnActive?returnClip.sourceId:undefined}
    data-coach-presentation-anchor={presentation?.anchorHash}
    data-coach-reaction-group={released?.group||presentation?.group}
    data-coach-contextual-presence={contextualActive?contextualRole||'hold':undefined}
    data-coach-reaction-kind={directorActive?reactionIntent.kind:undefined}
    data-coach-reaction-speaker={directorActive?reactionIntent.speaker:undefined}
    data-coach-natural-performance={presentationActive?(openingActive?'protected-original':returnActive?'matched-return':presentation?'reaction-v4-presentation':'still'):released?'reaction-v4':isGenie?'samir-three-state-v1':hasVideo&&(personaId!=='harry'||Boolean(greetingSrc))?'v1':'still'}
    data-coach-motion-scene={visualScene} data-coach-motion-ready={videoReady?'true':'false'}
    aria-hidden="true">
    {requestPoster&&poster&&<img src={poster} className={styles.poster} alt="" draggable={false} loading={context==='hero'||context==='greeting'?'eager':'lazy'} decoding="async" fetchPriority={context==='hero'||context==='greeting'?'high':deferPoster?'low':undefined}
      onError={poster===preferredPoster?()=>setMissingPoster(preferredPoster):undefined} />}
    {requestPoster&&!poster&&moduleStatic&&<span style={{position:'absolute',inset:0,display:'grid',placeItems:'center',fontSize:'clamp(32px,8vw,84px)'}}>{moduleStatic.symbol}</span>}
    {deferPoster&&poster&&<noscript><img src={poster} className={styles.poster} alt="" draggable={false} loading="lazy" decoding="async" fetchPriority="low"/></noscript>}
    {isModuleMotion?shouldPlay&&<video key={src} ref={videoRef} className={styles.video} src={src} poster={poster} muted loop={src===moduleMotion.listening} playsInline autoPlay preload={context==='greeting'?'auto':'metadata'} controls={false} disablePictureInPicture onPlaying={()=>setVideoReady(true)} onEnded={()=>{if(src===moduleMotion.opening)finishPresentationOpening()}} onError={()=>{setVideoReady(false);if(src)setFailedLegacy(prev=>prev.includes(src)?prev:[...prev,src]);if(src===moduleMotion.opening)finishPresentationOpening()}} />:presentationActive?<CoachPresentationLayers key={personaId} opening={opening} returnClip={returnClip} presence={presentation}
        openingActive={openingActive} returnActive={returnActive} enabled={shouldPlay} pilotActivated={pilotActivated} publicHero={context==='hero'&&deferHiddenHeroMedia||context==='greeting'} publicGreeting={context==='greeting'} onOpeningDone={finishPresentationOpening} onReturnDone={finishPresentationReturn} onReady={setVideoReady} />:contextualActive?<CarmenSessionPresence key={personaId+':contextual:'+contextualPack.clips.idle.id} clips={contextualPack.clips} metadataMatches={contextualPresenceMetadataMatches} desired={contextualRole||'idle'} enabled={shouldPlay&&inViewport&&Boolean(contextualRole)} onReady={setVideoReady} onVisible={setCarmenClip}/>:dionPair?<CarmenSessionPresence key={personaId+':seated-presence-pair'} idle={sessionPortrait} listening={selectedDion} desired={phaseState==='listening'?'listening':'idle'} enabled={shouldPlay&&inViewport} onReady={setVideoReady} onVisible={setCarmenClip}/>:carmenPair?<CarmenSessionPresence key={personaId+':presence-pair'} idle={sessionPortrait} listening={carmenListeningPortrait} desired={state==='listening'?'listening':'idle'} enabled={shouldPlay&&inViewport} onReady={setVideoReady} onVisible={setCarmenClip} />:reserveActive?<CoachPresentationLayers key={personaId+':reserve:'+sessionReserve.id} opening={null} returnClip={null} presence={sessionReserve} metadataMatches={selectedDion?.style==='standing'?dionStandingVideoMetadataMatches:undefined} openingActive={false} returnActive={false} enabled={shouldPlay} onReady={setVideoReady} />:released?<CoachReactionDirectorMedia key={personaId+':'+released.anchorHash} media={released} intent={reactionIntent} enabled={shouldPlay} onReady={value=>{setVideoReady(value);if(value)setUnavailableCamera(null)}} onUnavailable={failCamera} />:!sessionContext&&shouldPlay&&(isGenie
      ? <SamirMotionVideos take={samirTake} cycle={!neutralOnly&&(state==='idle'||state==='greeting')} onReady={setVideoReady} />
      : <video key={src} ref={videoRef} className={styles.video}
          src={src} poster={poster} muted loop playsInline autoPlay preload="metadata"
          controls={false} disablePictureInPicture
          onPlaying={()=>setVideoReady(true)} onError={()=>{setVideoReady(false);if(src)setFailedLegacy(previous=>previous.includes(src)?previous:[...previous,src])}} />)}
    {requestPoster&&(!deferPoster||inViewport)&&motionAllowed&&hasVideo&&!presentationActive&&!sessionContext&&!released&&!protectedHold&&(isGenie||!['greeting','session','hero'].includes(context))&&<span className={styles.sceneGraphics}>
      <span className={styles.sceneHalo}/><span className={styles.sceneArc}/>
      <span className={styles.scenePoint}/>
    </span>}
  </span>
}
