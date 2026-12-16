'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {coachPracticeVideos} from '@/lib/coaching/coach-practice-videos.mjs'
import {coachPortraitMode,coachPortraitCategory,coachPortraitModeHref,isCoachFeedOrigin} from '@/lib/coaching/coach-feed-navigation.mjs'
import {feedPracticeMatchesCategory} from '@/lib/coaching/coach-feed-categories.mjs'

const currentHref=()=>window.location.pathname+window.location.search+window.location.hash
export function useCoachPortraitPractice(enabled,personaId,locale){
 const [mode,setMode]=useState('coach'),[status,setStatus]=useState('idle'),[category,setCategory]=useState(null)
 const video=useRef(null),run=useRef(0),source=useRef('')
 const track=enabled?coachPracticeVideos(locale,personaId).find(item=>feedPracticeMatchesCategory(item,category))||null:null
 const src=track?.src||null,active=enabled&&mode==='practice'
 const stop=useCallback(()=>{
  run.current++
  const el=video.current
  if(el&&source.current){el.pause();el.removeAttribute('src');el.load()}
  source.current=''
  setStatus('idle')
 },[])
 useEffect(()=>{
  if(!enabled){setMode('coach');setCategory(null);return}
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
   run.current++
   if(el&&source.current){el.pause();el.removeAttribute('src');el.load()}
   source.current=''
  }
 },[active,personaId,locale,src,stop])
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
  setCategory(next)
 }
 function nextHref(href,_nextId,nextMode=mode,nextCategory=category){
  stop()
  return coachPortraitModeHref(href,nextMode,isCoachFeedOrigin(currentHref()),nextCategory)
 }
 function toggle(){
  const el=video.current
  if(!active||!el||!src||document.visibilityState==='hidden')return
  if(status==='playing'){el.pause();setStatus('paused');return}
  if(status==='loading'){stop();return}
  const id=++run.current
  if(source.current!==src||el.error){source.current=src;el.src=src}
  el.muted=false
  setStatus('loading')
  try{void el.play()?.catch(error=>{if(run.current===id)setStatus(error?.name==='NotAllowedError'?'blocked':'unavailable')})}
  catch{if(run.current===id)setStatus('unavailable')}
 }
 const events={
  onPlaying:()=>{if(source.current)setStatus('playing')},
  onEnded:()=>{if(source.current)setStatus('ended')},
  onError:()=>{if(source.current)setStatus('unavailable')},
 }
 return {active,mode,category,track,status,video,events,choose,chooseCategory,nextHref,toggle,stop}
}
