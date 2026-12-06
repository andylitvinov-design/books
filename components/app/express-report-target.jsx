'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {progressJournalDraft} from '@/lib/app/personal-progress-events.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import styles from './express-daybook-reports.module.css'
export default function ExpressReportTarget({accountId,locale,topic,target,t,onSaved}){
 const [value,setValue]=useState(target===null?'':String(target)),[status,setStatus]=useState('idle')
 const ctxRef=useRef(null),pending=useRef(null),busy=useRef(false)
 useEffect(()=>{
  const c=new AbortController(),ctx={accountId,c,saver:createJournalSaver((path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:c.signal}),accountId)}
  ctxRef.current=ctx
  return()=>{c.abort();ctx.saver.discard();if(ctxRef.current===ctx)ctxRef.current=null}
 },[accountId])
 async function save(){
  const ctx=ctxRef.current
  if(!ctx||ctx.accountId!==accountId||busy.current||!onSaved)return
  busy.current=true;setStatus('saving')
  try{
   if(!pending.current){const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    pending.current=progressJournalDraft({type:'express-target',topic,value:value===''?null:Number(value)},{id:crypto.randomUUID(),goalId:null,locale,timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   const entry=await ctx.saver.save(pending.current)
   if(ctxRef.current!==ctx||ctx.c.signal.aborted)return
   pending.current=null;setStatus('saved');onSaved(entry)
  }catch{if(ctxRef.current===ctx&&!ctx.c.signal.aborted)setStatus('error')}
  finally{if(ctxRef.current===ctx)busy.current=false}
 }
 const locked=status==='saving'||status==='error'
 return <details className={styles.targetEditor} data-report-plan-edit><summary>{t.editTarget}</summary><p className={styles.note}>{t.targetNote}</p><label>{tensionTopicLabel(topic,locale)} · {t.targetLabel}<select data-report-plan-input value={value} disabled={locked} onChange={e=>{setValue(e.target.value);setStatus('idle')}}><option value="">{t.notSet}</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}/10</option>)}</select></label><button type="button" data-report-plan-save className={styles.load} disabled={status==='saving'||!pending.current&&value===(target===null?'':String(target))} onClick={()=>void save()}>{status==='saving'?t.saving:status==='error'?t.retryTarget:t.saveTarget}</button>{status==='error'&&<p role="alert">{t.targetError}</p>}</details>
}
