'use client'
import {useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {isNativeHolisticHouse,openExternalNativeUrl} from '@/lib/native/client'
import {coachChatPath} from '@/lib/app/coach-chat-navigation.mjs'
import styles from './personal-chats.module.css'

const COPY={
 ru:['Войти через Google','Открываем вход…','Не удалось открыть вход. Попробуйте ещё раз.'],
 en:['Continue with Google','Opening sign-in…','Could not open sign-in. Please try again.'],
 es:['Continuar con Google','Abriendo el acceso…','No se pudo iniciar sesión. Inténtalo de nuevo.']
}
export default function CoachChatSignIn({locale,coachId=null}){
 const [phase,setPhase]=useState('idle')
 const pending=useRef(false)
 const returnPath=coachChatPath(locale,coachId)
 if(!returnPath)return null
 const [label,loading,error]=COPY[locale]
 async function signIn(){
  if(pending.current)return
  pending.current=true
  setPhase('busy')
  try{
   const native=isNativeHolisticHouse()
   const result=await appFetch('auth/start',{locale,continueTo:'my-coach-action',provider:'google',returnPath,
    ...(native?{native:true}:{})},'POST')
   const url=new URL(result.redirectUrl)
   if(url.protocol!=='https:')throw Error('AUTH_START')
   if(native){
    await openExternalNativeUrl(url.href)
    setPhase('idle')
   }else window.location.assign(url.href)
  }catch{setPhase('error')}
  finally{pending.current=false}
 }
 return <>
  <button className={styles.chatSignIn} type="button" data-coach-chat-login disabled={phase==='busy'} onClick={signIn}>
   {phase==='busy'?loading:label}
  </button>
  {phase==='error'&&<span role="alert">{error}</span>}
 </>
}
