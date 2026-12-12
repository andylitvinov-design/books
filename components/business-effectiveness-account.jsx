'use client'
import {useEffect,useState,useRef,useCallback} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {COPY,validateState} from '@/lib/app/professional-discovery.mjs'
import ProfessionalDiscovery from './professional-discovery'
import styles from './professional-discovery.module.css'

export default function BusinessEffectivenessAccount({locale}){
 const t=COPY[locale]
 const [record,setRecord]=useState(null),[status,setStatus]=useState('loading'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false)
 const epoch=useRef(0),owner=useRef(null),rev=useRef(0),lock=useRef(false),mounted=useRef(false),generation=useRef(0)
 const clear=useCallback((next='guest')=>{
  epoch.current++;owner.current=null;rev.current=0;lock.current=false
  if(mounted.current){setRecord(null);setStatus(next);setBusy(false);setBlocked(false);setMessage('')}
 },[])
 const read=useCallback(async()=>{
  const id=++epoch.current;owner.current=null;rev.current=0;lock.current=false
  setRecord(null);setStatus('loading');setBusy(false);setMessage('');setBlocked(false)
  try{
   const boot=await appFetch('bootstrap?view=portrait')
   const accountId=boot.account.id
   const snapshot=await appFetch('business-effectiveness-private',undefined,'GET',{accountId})
   if(!mounted.current||id!==epoch.current)return
   if(snapshot.ownerId!==accountId||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||!validateState(snapshot.state))throw Error('WORK_HISTORY_UNVERIFIED')
   owner.current=accountId;rev.current=snapshot.revision;generation.current++
   setRecord({state:snapshot.state,key:generation.current});setStatus('ready')
  }catch(error){if(mounted.current&&id===epoch.current)clear(error?.status===401?'guest':'error')}
 },[clear])
 useEffect(()=>{
  mounted.current=true;void read()
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=()=>clear('guest')}catch{}
  // Recheck owner when returning to this tab. Never merge data across accounts.
  let verifying=false
  const verify=async()=>{
   const accountId=owner.current,id=epoch.current
   if(!accountId||verifying||document.visibilityState==='hidden')return
   verifying=true
   try{const boot=await appFetch('bootstrap?view=portrait');if(mounted.current&&id===epoch.current&&boot.account.id!==accountId)clear('guest')}
   catch{if(mounted.current&&id===epoch.current)clear('guest')}
   finally{verifying=false}
  }
  window.addEventListener('focus',verify);document.addEventListener('visibilitychange',verify)
  return()=>{mounted.current=false;epoch.current++;channel?.close();window.removeEventListener('focus',verify);document.removeEventListener('visibilitychange',verify)}
 },[read,clear])
 async function write(action,state){
  const accountId=owner.current,id=epoch.current,expectedRevision=rev.current
  if(!accountId||lock.current||blocked)return
  if(action==='save'&&!validateState(state))return
  lock.current=true;setBusy(true);setMessage('')
  try{
   const response=await appFetch('business-effectiveness-private',{action,expectedRevision,...(action==='save'?{state}:{})},'POST',{accountId})
   if(!mounted.current||epoch.current!==id||owner.current!==accountId)return
   if(response.ownerId!==accountId||response.revision!==expectedRevision+1||!validateState(response.state))throw Error('WORK_HISTORY_UNVERIFIED')
   rev.current=response.revision
   if(action==='delete'){generation.current++;setRecord({state:response.state,key:generation.current})}
   setMessage(t.accountSaved)
  }catch(error){
   if(!mounted.current||epoch.current!==id||owner.current!==accountId)return
   if(error?.status===401||error?.code==='ACCOUNT_CHANGED'){clear('guest');return}
   setBlocked(true);setMessage(error?.status===409?t.accountConflict:t.accountWriteError)
  }finally{if(mounted.current&&epoch.current===id){lock.current=false;setBusy(false)}}
 }
 if(status==='ready'&&record)return <ProfessionalDiscovery key={record.key} locale={locale} initialState={record.state} account={{save:state=>write('save',state),remove:()=>write('delete'),reload:read,busy,blocked,message}}/>
 return <main className={'hh-design-surface '+styles.page} data-hh-design="holistic-light" lang={locale}><div className={styles.frame}><section className={'hh-design-card '+styles.card}>
  <h1>{t.title}</h1><p role="status">{status==='loading'?t.accountLoading:status==='guest'?t.accountSignIn:t.accountLoadError}</p>
  {status==='guest'&&<Link href={'/'+locale+'/app'} prefetch={false} className="hh-design-primary-action">{t.accountSignIn}</Link>}
  {status!=='loading'&&<button type="button" className={styles.secondary} onClick={()=>void read()}>{t.accountRetry}</button>}
  <Link className={styles.secondary} href={'/'+locale+'/my-coach/programs/professional-discovery'} prefetch={false}>{t.accountOffline}</Link>
 </section></div></main>
}
