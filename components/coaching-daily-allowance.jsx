'use client'

import {useEffect,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {coachingAllowancePresentation} from '@/lib/coaching/coaching-allowance-presentation.mjs'
import styles from './coaching-daily-allowance.module.css'

export function useCoachingDailyAllowance(accountId,locale){
 const [snapshot,setSnapshot]=useState(null)
 useEffect(()=>{
  if(!accountId)return
  let request,timer
  function refresh(){
   request?.abort()
   clearTimeout(timer)
   const current=new AbortController()
   request=current
   void appFetch('my-coach/free-allowance',undefined,'GET',{accountId,signal:current.signal})
    .then(value=>{
     if(current.signal.aborted)return
     setSnapshot(value)
     const delay=Date.parse(value?.resetAt)-Date.now()
     if(value?.accountId===accountId&&value.available===true&&delay>0&&delay<=26*3600000)
      timer=setTimeout(refresh,delay+500)
    })
    .catch(()=>{if(!current.signal.aborted)setSnapshot(null)})
  }
  function visible(){if(document.visibilityState==='visible')refresh()}
  function restored(event){if(event.persisted)refresh()}
  refresh()
  document.addEventListener('visibilitychange',visible)
  window.addEventListener('pageshow',restored)
  return ()=>{
   request?.abort()
   clearTimeout(timer)
   document.removeEventListener('visibilitychange',visible)
   window.removeEventListener('pageshow',restored)
  }
 },[accountId])
 return coachingAllowancePresentation(snapshot,accountId,locale)
}

export default function CoachingDailyAllowance({value}){
 if(!value)return null
 return <div className={styles.allowance} data-coach-free-allowance={value.level} role="status">
  <span>{value.label} <strong>{value.remaining}</strong></span>
  {!value.unlimited&&<span>{value.reset} <time dateTime={value.resetAt}>{value.resetLabel}</time></span>}
  {value.notice&&<span className={styles.notice}>{value.notice}</span>}
 </div>
}
