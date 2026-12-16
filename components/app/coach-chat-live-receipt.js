'use client'
import {useEffect,useRef} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
export function useCoachChatLiveReceipt({enabled,accountId,coachId,draftId,turns}){
 const ref=useRef(null),last=useRef(null)
 const index=turns.findLastIndex(t=>t.role==='assistant'&&t.interrupted!==true&&t.interim!==true&&t.privateGreetingPrefix!==true&&typeof t.content==='string'&&t.content.trim())
 const turn=turns[index],content=turn?.content
 useEffect(()=>{
  if(!enabled||!accountId||!draftId||!content||index<0||!ref.current||!globalThis.crypto?.subtle||typeof IntersectionObserver==='undefined')return
  const scope=JSON.stringify([coachId,draftId.toLowerCase(),index,'assistant',content])
  const identity=JSON.stringify([accountId,scope])
  if(last.current===identity)return
  const element=ref.current;let active=true,inFlight=false
  const send=async()=>{
   if(!active||inFlight||document.visibilityState!=='visible')return
   inFlight=true
   try{
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(scope))
    if(!active)return
    const key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
    const receipt=await appFetch('my-coach/chats',{coachId,key,draftId},'POST',{accountId})
    if(active&&receipt?.accountId===accountId&&receipt.saved===true)last.current=identity
   }catch{}finally{inFlight=false}
  }
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=0.1))void send()},{threshold:0.1})
  observer.observe(element)
  return()=>{active=false;observer.disconnect()}
 },[enabled,accountId,coachId,draftId,index,content])
 return {ref,index}
}
