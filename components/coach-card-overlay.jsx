'use client'
import {useEffect,useRef} from 'react'
import {cardCoverQuad,cardCssMatrix,cardHomography,cardTrackAt} from '@/lib/coaching/coach-card-overlay.mjs'
// Mount inside the same positioned viewport as the *currently visible* muted video.
// Host is responsible for admitted matching clip/hash/camera, interrupt/stop and approved tracking.
export default function CoachCardOverlay({video,viewport,track,asset,active=false,clipKey,positionX=.5,positionY=.5}){
 const ref=useRef(null)
 useEffect(()=>{
  const image=ref.current
  if(!image||!video||!viewport||!active||!clipKey||!asset)return
  let dead=false,frame=null
  const native=typeof video.requestVideoFrameCallback==='function'&&typeof video.cancelVideoFrameCallback==='function'
  const hide=()=>{image.style.visibility='hidden'}
  const tick=()=>{
   if(dead)return
   const visible=video.getAttribute('data-coach-reaction-layer')!==null&&video.getAttribute('data-reaction-visible')==='true'&&video.getAttribute('data-coach-reaction-block')===clipKey&&!video.ended&&!video.seeking
   const q=visible&&video.videoWidth&&video.videoHeight&&image.complete&&image.naturalWidth?cardTrackAt(track,video.currentTime):null
   const mapped=q&&cardCoverQuad(q,{sourceWidth:video.videoWidth,sourceHeight:video.videoHeight,viewportWidth:viewport.clientWidth,viewportHeight:viewport.clientHeight,positionX,positionY})
   const h=mapped&&cardHomography(120,180,mapped),matrix=h&&cardCssMatrix(h)
   if(matrix&&document.visibilityState==='visible'){image.style.transform=matrix;image.style.visibility='visible'}else hide()
   frame=native?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick)
  }
  hide();const observer=new MutationObserver(()=>{if(video.getAttribute('data-reaction-visible')!=='true'||video.getAttribute('data-coach-reaction-block')!==clipKey)hide()});observer.observe(video,{attributes:true,attributeFilter:['data-reaction-visible','data-coach-reaction-block']});video.addEventListener('seeking',hide);video.addEventListener('emptied',hide);video.addEventListener('ended',hide);document.addEventListener('visibilitychange',hide);tick()
  return()=>{dead=true;hide();observer.disconnect();video.removeEventListener('ended',hide);if(frame!==null){if(native)video.cancelVideoFrameCallback(frame);else cancelAnimationFrame(frame)}video.removeEventListener('seeking',hide);video.removeEventListener('emptied',hide);document.removeEventListener('visibilitychange',hide)}
 },[video,viewport,track,asset,active,clipKey,positionX,positionY])
 return active&&asset?<img ref={ref} src={asset} alt="" aria-hidden="true" style={{position:'absolute',left:0,top:0,width:120,height:180,transformOrigin:'0 0',visibility:'hidden',pointerEvents:'none',objectFit:'fill'}}/>:null
}
