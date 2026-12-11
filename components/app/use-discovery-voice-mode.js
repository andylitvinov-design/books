'use client'
import {useCallback,useEffect,useState} from 'react'
// Non-sensitive, per-tab presentation setting only; no account or test data.
export default function useDiscoveryVoiceMode(scope,initial='text'){
 const key=typeof scope==='string'&&scope.length<=100?'hh-discovery-audio:'+scope:null
 const [mode,setMode]=useState(initial==='audio'?'audio':'text')
 useEffect(()=>{
  let saved=null
  if(key)try{saved=sessionStorage.getItem(key)}catch{}
  setMode(saved==='audio'||saved==='text'?saved:initial==='audio'?'audio':'text')
 },[key,initial])
 const change=useCallback(next=>{
  if(next!=='audio'&&next!=='text')return
  setMode(next)
  if(key)try{sessionStorage.setItem(key,next)}catch{}
 },[key])
 return [mode,change]
}
