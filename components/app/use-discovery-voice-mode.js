'use client'
import {useCallback,useEffect,useState} from 'react'
// Non-sensitive, per-tab presentation setting only; no account or test data.
export default function useDiscoveryVoiceMode(scope,initial='text'){
 const key=typeof scope==='string'&&scope.length<=100?'hh-discovery-audio:'+scope:null
 // A child playback effect can run before this effect restores a saved mute.
 // Stay silent until the current lesson's preference has been read.
 const [selection,setSelection]=useState(null)
 const mode=selection?.key===key?selection.mode:'text'
 useEffect(()=>{
  let saved=null
  if(key)try{saved=sessionStorage.getItem(key)}catch{}
  setSelection({key,mode:saved==='audio'||saved==='text'?saved:initial==='audio'?'audio':'text'})
 },[key,initial])
 const change=useCallback(next=>{
  if(next!=='audio'&&next!=='text')return
  setSelection({key,mode:next})
  if(key)try{sessionStorage.setItem(key,next)}catch{}
 },[key])
 return [mode,change]
}
