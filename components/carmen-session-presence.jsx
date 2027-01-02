'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {createCarmenAnchorHandoff} from '@/lib/coaching/carmen-anchor-handoff.mjs'
import {coachPresentationMetadataMatches} from '@/lib/coaching/coach-reaction-v4-registry.mjs'
import {coachVideoSourceMatches} from '@/lib/coaching/coach-video-sources.mjs'
import styles from './my-coach-motion-media.module.css'

// Original two-layer stage and same-camera contextual packs use the same
// anchor controller. Each layer is permanently bound to one silent file.
// No microphone, audio, dialogue, camera selection or turn timing dependency.
export default function CarmenSessionPresence({idle,listening,clips:contextualClips,metadataMatches=coachPresentationMetadataMatches,desired,enabled,onReady,onVisible}){
  const refs=useRef({}),controllerRef=useRef(null)
  const clips=useMemo(()=>contextualClips||{idle,listening},[contextualClips,idle,listening])
  const latest=useRef({onReady,onVisible,desired,enabled})
  latest.current={onReady,onVisible,desired,enabled}
  const [paint,setPaint]=useState({active:null,outgoing:null})
  useEffect(()=>{
    const videos=Object.fromEntries(Object.keys(clips).map(role=>[role,refs.current[role]]))
    const tokens={},frameCallbacks={},retried=new Set()
    let dead=false,fadeTimer=null
    const valid=role=>coachVideoSourceMatches(videos[role],clips[role].src)&&metadataMatches(clips[role],videos[role])
    const tryPlay=role=>{
      const v=videos[role]
      if(dead||!latest.current.enabled||!tokens[role]||v.readyState<1||v.seeking||!valid(role))return
      const epoch=tokens[role]
      void v.play()?.catch(error=>{if(!dead&&tokens[role]===epoch&&error?.name==='NotSupportedError')controller.failed(role)})
    }
    const pause=role=>{delete tokens[role];videos[role].pause()}
    const controller=createCarmenAnchorHandoff({
      prepare(role,token){
        const v=videos[role];tokens[role]=token
        if(v.readyState>=1&&Math.abs(v.currentTime)>.01){try{v.currentTime=0}catch{controller.failed(role);return}}
        tryPlay(role)
      },
      cancel:pause,stop:pause,
      show(role,outgoing){
        clearTimeout(fadeTimer)
        setPaint({active:role,outgoing})
        latest.current.onVisible?.(clips[role].id)
        if(outgoing)fadeTimer=setTimeout(()=>{
          if(dead||controller.snapshot().active!==role)return
          pause(outgoing);setPaint({active:role,outgoing:null})
        },180)
      },
      onReady(value){
        if(!value){clearTimeout(fadeTimer);Object.keys(videos).forEach(pause);setPaint({active:null,outgoing:null})}
        latest.current.onReady(value)
      }
    })
    controllerRef.current=controller
    const handlers={}
    const observe=(role,time)=>{
      const v=videos[role]
      if(dead||v.paused||v.seeking||v.readyState<2||!valid(role))return
      const snap=controller.snapshot()
      if(snap.active===role)controller.frame(role,time,v.duration)
      else if(snap.pending?.role===role&&tokens[role]===snap.pending.token)controller.decoded(role,tokens[role],time)
    }
    for(const role of Object.keys(videos)){
      const v=videos[role]
      const metadata=()=>{if(!valid(role)){controller.failed(role);return};tryPlay(role)}
      const playback=()=>tryPlay(role)
      const error=()=>controller.failed(role)
      const time=()=>{if(typeof v.requestVideoFrameCallback!=='function')observe(role,v.currentTime)}
      handlers[role]={loadedmetadata:metadata,canplay:playback,seeked:playback,timeupdate:time,error}
      for(const [event,fn] of Object.entries(handlers[role]))v.addEventListener(event,fn)
      if(typeof v.requestVideoFrameCallback==='function'){
        const frame=(_,meta)=>{
          if(dead)return
          observe(role,meta?.mediaTime??v.currentTime)
          frameCallbacks[role]=v.requestVideoFrameCallback(frame)
        }
        frameCallbacks[role]=v.requestVideoFrameCallback(frame)
      }
    }
    const gesture=()=>Object.keys(tokens).forEach(tryPlay)
    const recover=()=>{
      if(!latest.current.enabled||document.visibilityState!=='visible'||!navigator.onLine)return
      for(const [role,v] of Object.entries(videos))if(v.error?.code===2&&!retried.has(role)){
        retried.add(role);v.load();controller.retry(role)
      }
      gesture()
    }
    window.addEventListener('pointerdown',gesture,{passive:true})
    window.addEventListener('online',recover);window.addEventListener('pageshow',recover)
    document.addEventListener('visibilitychange',recover)
    controller.request(latest.current.desired);controller.enable(latest.current.enabled)
    return()=>{
      dead=true;clearTimeout(fadeTimer);controllerRef.current=null
      window.removeEventListener('pointerdown',gesture);window.removeEventListener('online',recover);window.removeEventListener('pageshow',recover)
      document.removeEventListener('visibilitychange',recover)
      for(const [role,v] of Object.entries(videos)){
        for(const [event,fn] of Object.entries(handlers[role]))v.removeEventListener(event,fn)
        if(frameCallbacks[role]!==undefined)v.cancelVideoFrameCallback?.(frameCallbacks[role])
        v.pause()
      }
    }
  },[clips,metadataMatches])
  useEffect(()=>{
    const controller=controllerRef.current
    if(!controller)return
    controller.request(desired);controller.enable(enabled)
  },[enabled,desired])
  return <>
    {Object.entries(clips).map(([role,clip])=>
      <video key={role} ref={node=>{refs.current[role]=node}} className={[styles.video,styles.carmenLayer].join(' ')} src={clip.src}
        muted loop playsInline preload={enabled?(!contextualClips||role===desired||role==='idle'||role===paint.active||role===paint.outgoing?'auto':'metadata'):'none'} controls={false} disablePictureInPicture
        data-carmen-layer={role} data-carmen-active={enabled&&paint.active===role?'true':'false'} data-carmen-outgoing={enabled&&paint.outgoing===role?'true':'false'}/>)}
  </>
}
