'use client'
import {useEffect,useRef,useState} from 'react'
import {validCoachVoicePreferences} from '@/lib/coaching/coach-voice-preferences.mjs'
import {validCoachCharacterChoices} from '@/lib/coaching/coach-character-preferences.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {resolveCoachSkills,validCoachSkillOverrides} from '@/lib/coaching/coach-dialogue-skills.mjs'
export default function useCoachSkillPreference(accountId,personaId,mode){
 const scope=JSON.stringify([accountId,personaId,mode])
 const [state,setState]=useState(null),[retry,setRetry]=useState(0)
 const op=useRef(null),pendingRead=useRef(null)
 const current=state?.scope===scope?state:{scope,status:'loading',version:null,settings:null,values:{},characteristics:{},voicePreferences:{},busy:false}
 const endpoint='my-coach/dialogue-skills?personaId='+encodeURIComponent(personaId)+'&mode='+encodeURIComponent(mode)
 const check=v=>v?.accountId===accountId&&v.personaId===personaId&&v.mode===mode&&(v.version===null||typeof v.version==='string')&&(v.settings===null||validCoachSkillOverrides(v.settings))&&(v.characteristics===undefined||validCoachCharacterChoices(v.characteristics))&&(v.voicePreferences===undefined||validCoachVoicePreferences(v.voicePreferences))
 useEffect(()=>{
  const controller=new AbortController();op.current=controller
  const live=()=>op.current===controller&&!controller.signal.aborted
  setState({scope,status:'loading',version:null,settings:null,values:{},characteristics:{},voicePreferences:{},busy:false})
  if(!accountId){setState({scope,status:'error',version:null,settings:null,values:{},characteristics:{},voicePreferences:{},busy:false});return()=>controller.abort()}
  const request=appFetch(endpoint,undefined,'GET',{accountId,signal:controller.signal}).then(v=>{
   if(!check(v))throw Error('ACCOUNT_CHANGED')
   return v
  })
  pendingRead.current={scope,request}
  request.then(v=>{
   if(!live())return
   setState({scope,status:'ready',version:v.version,settings:v.settings,values:v.settings||{},characteristics:v.characteristics||{},voicePreferences:v.voicePreferences||{},busy:false})
  }).catch(()=>{if(live())setState({scope,status:'error',version:null,settings:null,values:{},characteristics:{},voicePreferences:{},busy:false})}).finally(()=>{if(live())op.current=null})
  return()=>{controller.abort();if(pendingRead.current?.request===request)pendingRead.current=null;if(op.current){op.current.abort();op.current=null}}
 },[scope,retry])
 // A fresh trusted launch may occur before this hook's first GET completes.
 // Share the in-flight read; never silently replace saved skills with defaults.
 async function readForStart(signal){
  if(current.busy||current.status==='error')throw Error('COACH_PREFERENCES_UNAVAILABLE')
  if(current.status!=='loading')return current.values
  const pending=pendingRead.current
  const v=await (pending?.scope===scope?pending.request:appFetch(endpoint,undefined,'GET',{accountId,signal}))
  if(signal?.aborted||!check(v))throw Error('COACH_PREFERENCES_UNAVAILABLE')
  return v.settings||{}
 }
 function edit(fields){
  if(current.status!=='ready'||current.busy)return
  setState({...current,...fields,message:current.message==='conflict'?'conflict':'unsaved'})
 }
 function change(values){
  if(validCoachSkillOverrides(values))edit({values})
 }
 function changeCharacteristics(characteristics){
  if(validCoachCharacterChoices(characteristics))edit({characteristics})
 }
 function changeVoicePreferences(voicePreferences){
  if(validCoachVoicePreferences(voicePreferences))edit({voicePreferences})
 }
 function reset(){edit({values:{},characteristics:{},voicePreferences:{}})}
 async function write(action){
  if(current.status!=='ready'||current.busy||op.current)return
  const controller=new AbortController();op.current=controller
  setState({...current,busy:true,message:null})
  const live=()=>op.current===controller&&!controller.signal.aborted
  // Keep the dialog available if the network never acknowledges the write.
  const timeout=setTimeout(()=>{
   if(!live())return
   op.current=null
   controller.abort()
   setState({...current,busy:false,message:'unconfirmed'})
  },15000)
  try{
   const payload={action,confirmed:true,personaId,mode,expectedVersion:current.version,...(action==='save'?{settings:resolveCoachSkills(personaId,mode,current.values),characteristics:current.characteristics||{},voicePreferences:current.voicePreferences||{}}:{})}
   const v=await appFetch(endpoint,payload,'POST',{accountId,signal:controller.signal})
   if(!live())return
   if(v?.accountId&&v.accountId!==accountId)throw Error('ACCOUNT_CHANGED')
   if(!check(v)||v.saved!==true||!v.version||v.version===current.version||
      (action==='clear' ? v.settings!==null : !v.settings))throw Error('UNCONFIRMED_WRITE')
   setState({scope,status:'ready',version:v.version,settings:v.settings,values:v.settings||{},characteristics:v.characteristics||{},voicePreferences:v.voicePreferences||{},busy:false,message:action==='save'?'saved':'cleared'})
  }catch(e){
   if(!live())return
   // A changed or revoked session must not leave the prior account's draft on screen.
   if([401,403].includes(e?.status)||e?.code==='ACCOUNT_CHANGED'||e?.message==='ACCOUNT_CHANGED'){
    setState({scope,status:'error',version:null,settings:null,values:{},characteristics:{},voicePreferences:{},busy:false})
   }else setState({...current,busy:false,message:e?.status===409?'conflict':'unconfirmed'})
  }
  finally{clearTimeout(timeout);if(live())op.current=null}
 }
 return {...current,readForStart,change,changeCharacteristics,changeVoicePreferences,reset,save:()=>write('save'),clear:()=>write('clear'),reload:()=>setRetry(n=>n+1),useDefaults:()=>setState({...current,status:'fallback',values:{},settings:null,characteristics:{},voicePreferences:{},busy:false})}
}
