'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {profileMeditations} from '@/lib/coaching/coach-profile-meditations.mjs'
import {coachPortraitMode,coachPortraitCategory,coachPortraitModeHref,isCoachFeedOrigin} from '@/lib/coaching/coach-feed-navigation.mjs'
import {feedPracticeMatchesCategory} from '@/lib/coaching/coach-feed-categories.mjs'
let pending=null
const currentHref=()=>window.location.pathname+window.location.search+window.location.hash
export function useCoachPortraitPractice(enabled,personaId,locale){
 const [mode,setMode]=useState('coach'),[status,setStatus]=useState('idle'),[category,setCategory]=useState(null)
 const audio=useRef(null),run=useRef(0),source=useRef('')
 const track=enabled?profileMeditations(locale,personaId).find(item=>feedPracticeMatchesCategory(item,category))||null:null
 const audioHref=track?.audioHref||null
 const active=enabled&&mode==='practice'
 const stop=useCallback(()=>{
  run.current++
  const el=audio.current
  source.current=''
  if(el){el.pause();el.removeAttribute('src');el.load()}
  setStatus('idle')
 },[])
 const play=useCallback((cachedOnly=false)=>{
  const el=audio.current
  if(!el||!audioHref||document.visibilityState==='hidden')return
  const id=++run.current,href=audioHref+(cachedOnly?'&cached=1':'')
  if(!source.current||el.error||source.current!==href){source.current=href;el.src=href}
  if(!cachedOnly)setStatus('loading')
  try{
   const result=el.play()
   if(result?.catch)void result.catch(error=>{if(run.current===id&&!cachedOnly)setStatus(error?.name==='NotAllowedError'?'blocked':'unavailable')})
  }catch{if(run.current===id&&!cachedOnly)setStatus('unavailable')}
 },[audioHref])
 useEffect(()=>{
  if(!enabled){setMode('coach');setCategory(null);return}
  const sync=()=>{const href=currentHref();setMode(coachPortraitMode(href));setCategory(coachPortraitCategory(href))}
  sync();window.addEventListener('hashchange',sync)
  return()=>window.removeEventListener('hashchange',sync)
 },[enabled,personaId,locale])
 useEffect(()=>{
  if(!active)return
  const el=audio.current,next=pending
  setStatus('idle')
  if(next?.personaId===personaId&&next.locale===locale){
   pending=null
   if(next.expiresAt>Date.now()&&audioHref)play(true)
  }
  const visibility=()=>{if(document.visibilityState==='hidden')stop()}
  document.addEventListener('visibilitychange',visibility)
  return()=>{document.removeEventListener('visibilitychange',visibility);run.current++;source.current='';if(el){el.pause();el.removeAttribute('src');el.load()}}
 },[active,personaId,locale,audioHref,play,stop])
 function choose(next){
  if(!enabled||next===mode)return
  stop()
  pending=next==='practice'?{personaId,locale,expiresAt:Date.now()+15000}:null
  const href=currentHref()
  window.history.replaceState(window.history.state,'',coachPortraitModeHref(href,next,isCoachFeedOrigin(href),category))
  setMode(next)
 }
 function chooseCategory(next){
  if(!enabled||next===category)return
  stop();pending=null
  const href=currentHref()
  window.history.replaceState(window.history.state,'',coachPortraitModeHref(href,mode,isCoachFeedOrigin(href),next))
  setCategory(next)
 }
 function nextHref(href,nextId,nextMode=mode,nextCategory=category){
  stop()
  pending=nextMode==='practice'?{personaId:nextId,locale,expiresAt:Date.now()+15000}:null
  return coachPortraitModeHref(href,nextMode,isCoachFeedOrigin(currentHref()),nextCategory)
 }
 function toggle(){
  const el=audio.current
  if(!el||!audioHref)return
  if(status==='playing'){el.pause();setStatus('paused');return}
  if(status==='loading'){stop();return}
  if(status==='paused'&&source.current&&!el.error){
   const id=++run.current;setStatus('loading')
   try{const result=el.play();if(result?.catch)void result.catch(()=>{if(run.current===id)setStatus('blocked')})}catch{setStatus('blocked')}
   return
  }
  play(false)
 }
 const events={onPlaying:()=>{if(source.current)setStatus('playing')},onEnded:()=>{if(source.current)setStatus('ended')},onError:()=>{if(source.current&&!source.current.endsWith('&cached=1'))setStatus('unavailable')}}
 return {active,mode,category,track,status,audio,events,choose,chooseCategory,nextHref,toggle,stop}
}
