'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {resolveCoachSkills,validCoachSkillOverrides} from '@/lib/coaching/coach-dialogue-skills.mjs'
export default function useCoachSkillPreference(accountId,personaId,mode){
 const scope=JSON.stringify([accountId,personaId,mode])
 const [state,setState]=useState(null),[retry,setRetry]=useState(0)
 const op=useRef(null)
 const current=state?.scope===scope?state:{scope,status:'loading',version:null,settings:null,values:{},busy:false}
 const endpoint='my-coach/dialogue-skills?personaId='+encodeURIComponent(personaId)+'&mode='+encodeURIComponent(mode)
 const check=v=>v?.accountId===accountId&&v.personaId===personaId&&v.mode===mode&&(v.version===null||typeof v.version==='string')&&(v.settings===null||validCoachSkillOverrides(v.settings))
 useEffect(()=>{
  const controller=new AbortController();op.current=controller
  const live=()=>op.current===controller&&!controller.signal.aborted
  setState({scope,status:'loading',version:null,settings:null,values:{},busy:false})
  if(!accountId){setState({scope,status:'error',version:null,settings:null,values:{},busy:false});return()=>controller.abort()}
  appFetch(endpoint,undefined,'GET',{accountId,signal:controller.signal}).then(v=>{
   if(!live())return
   if(!check(v))throw Error('ACCOUNT_CHANGED')
   setState({scope,status:'ready',version:v.version,settings:v.settings,values:v.settings||{},busy:false})
  }).catch(()=>{if(live())setState({scope,status:'error',version:null,settings:null,values:{},busy:false})}).finally(()=>{if(live())op.current=null})
  return()=>{controller.abort();if(op.current){op.current.abort();op.current=null}}
 },[scope,retry])
 function change(values){
  if(!validCoachSkillOverrides(values)||current.status!=='ready'||current.busy)return
  setState({...current,values})
 }
 async function write(action){
  if(current.status!=='ready'||current.busy||op.current)return
  const controller=new AbortController();op.current=controller
  setState({...current,busy:true,message:null})
  const live=()=>op.current===controller&&!controller.signal.aborted
  try{
   const payload={action,confirmed:true,personaId,mode,expectedVersion:current.version,...(action==='save'?{settings:resolveCoachSkills(personaId,mode,current.values)}:{})}
   const v=await appFetch(endpoint,payload,'POST',{accountId,signal:controller.signal})
   if(!live())return
   if(!check(v)||v.saved!==true)throw Error('ACCOUNT_CHANGED')
   setState({scope,status:'ready',version:v.version,settings:v.settings,values:v.settings||{},busy:false,message:action==='save'?'saved':'cleared'})
  }catch(e){if(live())setState({...current,busy:false,message:e?.status===409?'conflict':'error'})}
  finally{if(live())op.current=null}
 }
 return {...current,change,save:()=>write('save'),clear:()=>write('clear'),reload:()=>setRetry(n=>n+1),useDefaults:()=>setState({...current,status:'fallback',values:{},settings:null,busy:false})}
}
