'use client'

import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createReactionPlayback} from '@/lib/coaching/coach-reaction-playback.mjs'
import {coachVideoDocumentOrigin} from '@/lib/coaching/coach-video-sources.mjs'
import styles from './my-coach-motion-media.module.css'
import {coachNativeMediaBounds,useCoachNativeRatio} from '@/lib/coaching/coach-native-display.mjs'

// Separate visual-only renderer for the verified V4 original-camera group.
// Two fixed video elements retain the outgoing endpoint until the incoming
// video is ready. The live audio owner and the legacy card player are untouched.
export default function CoachReactionDirectorMedia({media,intent,enabled,onReady,onUnavailable}){
  const pixelRatio=useCoachNativeRatio()
  const firstRef=useRef(null),secondRef=useRef(null)
  const controller=useRef(null)
  const latest=useRef({intent,enabled})
  latest.current={intent,enabled}
  const readyRef=useRef(onReady)
  readyRef.current=onReady
  const unavailableRef=useRef(onUnavailable)
  unavailableRef.current=onUnavailable
  const [visible,setVisible]=useState(null)
  const [activeBlock,setActiveBlock]=useState(null)
  useLayoutEffect(()=>{
    const a=firstRef.current,b=secondRef.current
    if(!a||!b||!media)return
    setVisible(null);setActiveBlock(null);readyRef.current?.(false)
    let cancelled=false,player=null
    const install=emotion=>{
      if(cancelled)return
      player=createReactionPlayback({
        media,videos:[a,b],emotion,origin:coachVideoDocumentOrigin(window),
        onVisible:(slot,id)=>{setVisible(slot);setActiveBlock(id)},
        onReady:value=>readyRef.current?.(value),
        onUnavailable:()=>unavailableRef.current?.()
      })
      controller.current=player
      player.update(latest.current.intent,latest.current.enabled)
    }
    // The 43-row editorial inventory never enters this bundle. Load the
    // directed planner only for a server-admitted, active session manifest.
    if(media.emotionRelease)void import('@/lib/coaching/coach-emotion-video-transitions.mjs')
      .then(module=>install(module.createEmotionPlaybackState(media))).catch(()=>install(null))
    else install(null)
    return ()=>{cancelled=true;controller.current=null;player?.dispose()}
  },[media])
  useEffect(()=>{
    controller.current?.update(intent,enabled)
  },[media,intent,enabled])
  return [firstRef,secondRef].map((ref,index)=>
    <video key={index} ref={ref}
      className={[styles.video,styles.reactionLayer].join(' ')}
      style={coachNativeMediaBounds(media,pixelRatio)}
      data-coach-reaction-layer={index}
      data-reaction-visible={visible===index?'true':'false'}
      data-coach-reaction-block={visible===index?activeBlock:undefined}
      muted playsInline preload="none" controls={false}
      disablePictureInPicture aria-hidden="true"/>
  )
}
