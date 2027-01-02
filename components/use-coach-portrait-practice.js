'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {coachPracticeVideos} from '@/lib/coaching/coach-practice-videos.mjs'
import {coachPortraitMode,coachPortraitCategory,coachPortraitModeHref,isCoachFeedOrigin} from '@/lib/coaching/coach-feed-navigation.mjs'
import {feedPracticeMatchesCategory} from '@/lib/coaching/coach-feed-categories.mjs'

const currentHref=()=>window.location.pathname+window.location.search+window.location.hash
export function useCoachPortraitPractice(enabled,personaId,locale){
 const [mode,setMode]=useState('coach'),[status,setStatus]=useState('idle'),[category,setCategory]=useState(null)
 const [selected,setSelected]=useState(null)
 const video=useRef(null),run=useRef(0),source=useRef(''),loadTimer=useRef(null)
 const clearLoad=useCallback(()=>{if(loadTimer.current!==null){clearTimeout(loadTimer.current);loadTimer.current=null}},[])
 const tracks=enabled?coachPracticeVideos(locale,personaId).filter(item=>feedPracticeMatchesCategory(item,category)): []
 const trackScope=JSON.stringify([personaId,locale,category])
 const chosen=selected?.scope===trackScope?tracks.findIndex(item=>item.id===selected.id):-1
 const trackIndex=tracks.length?Math.max(0,chosen):-1
 const track=tracks[trackIndex]||null
 const src=track?.src||null,active=enabled&&mode==='practice'
 const stop=useCallback(()=>{
  run.current++;clearLoad()
  const el=video.current,hadSource=Boolean(source.current)
  source.current=''
  if(el&&hadSource){el.pause();el.removeAttribute('src');el.load()}
  setStatus('idle')
 },[clearLoad])
 useEffect(()=>{
  if(!enabled){setMode('coach');setCategory(null);setSelected(null);return}
  const sync=()=>{const href=currentHref();setMode(coachPortraitMode(href));setCategory(coachPortraitCategory(href))}
  sync();window.addEventListener('hashchange',sync)
  return()=>window.removeEventListener('hashchange',sync)
 },[enabled,personaId,locale])
 useEffect(()=>{
  if(!active)return
  const el=video.current
  setStatus('idle')
  const visibility=()=>{if(document.visibilityState==='hidden')stop()}
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',visibility)
  return()=>{
   window.removeEventListener('pagehide',stop)
   document.removeEventListener('visibilitychange',visibility)
   run.current++;clearLoad()
   const hadSource=Boolean(source.current)
   source.current=''
   if(el&&hadSource){el.pause();el.removeAttribute('src');el.load()}
  }
 },[active,personaId,locale,src,stop,clearLoad])
 function choose(next){
  if(!enabled||next===mode)return
  stop()
  window.history.replaceState(window.history.state,'',coachPortraitModeHref(currentHref(),next,isCoachFeedOrigin(currentHref()),category))
  setMode(next)
 }
 function chooseCategory(next){
  if(!enabled||next===category)return
  stop()
  window.history.replaceState(window.history.state,'',coachPortraitModeHref(currentHref(),mode,isCoachFeedOrigin(currentHref()),next))
  setCategory(next);setSelected(null)
 }
 function nextHref(href,_nextId,nextMode=mode,nextCategory=category){
  stop()
  return coachPortraitModeHref(href,nextMode,isCoachFeedOrigin(currentHref()),nextCategory)
 }
 function moveTrack(direction){
  if(!active||![-1,1].includes(direction)||trackIndex<0)return false
  const next=tracks[trackIndex+direction]
  if(!next)return false
  stop()
  setSelected({scope:trackScope,id:next.id})
  return true
 }
 function toggle(){
  const el=video.current
  if(!active||!el||!src||document.visibilityState==='hidden')return
  if(status==='playing'&&!el.paused){el.pause();setStatus('paused');return}
  if(status==='loading'){stop();return}
  const id=++run.current;clearLoad()
  if(source.current!==src||el.error){source.current=src;el.src=src}
  el.muted=false
  setStatus('loading')
  const current=()=>run.current===id&&source.current===src&&video.current===el
  const failed=error=>{
   if(!current())return
   if(error?.name==='NotAllowedError'){clearLoad();setStatus('blocked')}
   else{stop();setStatus('unavailable')}
  }
  // A hung CDN/media connection cannot leave the portrait loading forever.
  // Cancel only this explicit attempt; never auto-fetch or switch language.
  loadTimer.current=setTimeout(()=>{if(current()){stop();setStatus('unavailable')}},12000)
  try{void el.play()?.catch(failed)}
  catch(error){failed(error)}
 }
 const ownedEvent=event=>active&&source.current===src&&Boolean(src)&&event.currentTarget===video.current&&
  (!event.currentTarget.currentSrc||event.currentTarget.currentSrc===src)
 const events={
  // A retry of the same immutable URL can still receive a queued media event.
  // Require the actual element state, not just its matching source.
  onPlaying:event=>{if(ownedEvent(event)&&!event.currentTarget.paused){clearLoad();setStatus('playing')}},
  // OS audio focus, hardware controls and Safari can pause playback.
  // Never auto-start sound. Reflect the real state and let a single tap resume.
  onPause:event=>{if(ownedEvent(event)&&status==='playing'&&event.currentTarget.paused&&!event.currentTarget.ended)setStatus('paused')},
  onEnded:event=>{if(ownedEvent(event)&&event.currentTarget.ended){clearLoad();setStatus('ended')}},
  onError:event=>{if(ownedEvent(event)&&event.currentTarget.error){stop();setStatus('unavailable')}},
 }
 return {active,mode,category,track,trackIndex,trackCount:tracks.length,status,video,events,choose,chooseCategory,nextHref,moveTrack,toggle,stop}
}
