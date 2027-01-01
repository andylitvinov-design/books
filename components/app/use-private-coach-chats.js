'use client'
import {useEffect,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'

// Discard private messages on app switch. Returning from Telegram requires
// a fresh account-scoped read, including a page restored from browser cache.
export function usePrivateCoachChats(accountId,coachId,revision){
 const [state,setState]=useState(null)
 useEffect(()=>{
  if(!accountId)return
  let current,channel,locked=false
  const clear=()=>{current?.abort();current=null;setState(null)}
  function read(){
   if(locked||current||document.visibilityState==='hidden')return
   const request=new AbortController()
   current=request
   const path='my-coach/chats'+(coachId?'?coach='+encodeURIComponent(coachId):'')
   appFetch(path,undefined,'GET',{accountId,signal:request.signal}).then(value=>{
    if(value?.accountId!==accountId||(coachId?value.coachId!==coachId:
     !Array.isArray(value.coaches)||!Array.isArray(value.courses)))throw Error('INVALID_RESPONSE')
    if(current===request)setState({accountId,coachId,revision,value})
   }).catch(()=>{if(current===request)setState({accountId,coachId,revision,error:true})})
  }
  const visibility=()=>document.visibilityState==='hidden'?clear():read()
  const logout=()=>{locked=true;clear();setState({accountId,coachId,revision,error:true})}
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')logout()}}catch{}
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',clear)
  window.addEventListener('pageshow',read)
  setState(null);read()
  return ()=>{
   locked=true;current?.abort();current=null;channel?.close()
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',clear)
   window.removeEventListener('pageshow',read)
  }
 },[accountId,coachId,revision])
 return accountId&&state?.accountId===accountId&&state.coachId===coachId&&state.revision===revision?state:null
}
