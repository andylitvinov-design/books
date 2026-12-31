'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {emptyCatalogPreferences,guestCatalogPreferences} from '@/lib/personal-coaching/coach-catalog-preferences.mjs'
import {createCatalogPreferenceSession} from '@/lib/personal-coaching/coach-catalog-preference-session.mjs'

const endpoint='my-coach/catalog-preferences'
const favoritesKey='hh-my-coach-favorites-v1',courseKey='hh-my-coach-course-choice-v1'
function readGuest(){
 let favorites=[],courseId=null
 try{favorites=JSON.parse(window.localStorage.getItem(favoritesKey)||'[]')}catch{}
 try{courseId=window.sessionStorage.getItem(courseKey)}catch{}
 return guestCatalogPreferences(favorites,courseId)
}
function writeGuest(value){
 try{window.localStorage.setItem(favoritesKey,JSON.stringify(value.favorites))}catch{}
 try{if(value.courseId)window.sessionStorage.setItem(courseKey,value.courseId);else window.sessionStorage.removeItem(courseKey)}catch{}
}
export default function useCoachCatalogPreferences(){
 const [view,setView]=useState(()=>({status:'loading',...emptyCatalogPreferences()}))
 const session=useRef(null)
 useEffect(()=>{
  const controller=createCatalogPreferenceSession({
   request:(body,accountId,signal)=>appFetch(endpoint,body,body?'POST':'GET',{accountId,signal}),
   readGuest,writeGuest,publish:setView,
  })
  session.current=controller
  const refresh=()=>{if(document.visibilityState!=='hidden')void controller.refresh()}
  const visibility=()=>{if(document.visibilityState==='hidden')controller.suspend();else refresh()}
  const restored=event=>{if(event.persisted)refresh()}
  const hidden=()=>controller.suspend()
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('focus',refresh)
  window.addEventListener('pageshow',restored)
  window.addEventListener('pagehide',hidden)
  refresh()
  return ()=>{
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('focus',refresh)
   window.removeEventListener('pageshow',restored)
   window.removeEventListener('pagehide',hidden)
   controller.dispose()
   if(session.current===controller)session.current=null
  }
 },[])
 const write=useCallback(action=>session.current?.write(action),[])
 return {...view,write,reload:()=>session.current?.refresh()}
}
