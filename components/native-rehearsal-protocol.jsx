'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {nativeRehearsalJournalDraft} from '@/lib/coaching/native-rehearsal-protocol.mjs'
import styles from './native-rehearsal-protocol.module.css'

const copy={
 ru:{title:'Учебный протокол',empty:'Пока нет точно распознанных ответов на вопросы примера.',notice:'Проверьте вымышленные ответы. Уберите любые личные сведения. В Daybook сохраняются только выбранные поля, не звук и не весь диалог.',remove:'Убрать',skipped:'Пропущено',save:'Сохранить пример в Daybook',saving:'Сохраняем…',saved:'Учебный пример сохранён в Daybook.',error:'Сохранение не подтверждено. Повторите тот же запрос.',retry:'Повторить сохранение'},
 en:{title:'Practice protocol',empty:'No precisely matched example answers yet.',notice:'Review these fictional answers and remove any personal details. Daybook keeps only the selected fields, not audio or the full dialogue.',remove:'Remove',skipped:'Skipped',save:'Save example to Daybook',saving:'Saving…',saved:'Practice example saved to Daybook.',error:'Save not confirmed. Retry the same request.',retry:'Retry save'}
}
export default function NativeRehearsalProtocol({snapshot,accountId,running}){
 const t=copy[snapshot.locale],saver=useRef(null),request=useRef(null),mounted=useRef(false)
 const [excluded,setExcluded]=useState([]),[status,setStatus]=useState('idle')
 useEffect(()=>{
  mounted.current=true;saver.current=createJournalSaver(appFetch,accountId)
  return ()=>{mounted.current=false;saver.current?.discard()}
 },[accountId])
 const rows=snapshot.rows.filter(row=>!excluded.includes(row.fieldId))
 async function save(){
  if(running||!rows.length||status==='saving'||status==='saved'||!saver.current)return
  setStatus('saving')
  try{
   if(!request.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone
    request.current=nativeRehearsalJournalDraft(snapshot,{timezone,localDay:localJournalDay(new Date().toISOString(),timezone),exclude:excluded})
   }
   await saver.current.save(request.current)
   if(mounted.current)setStatus('saved')
  }catch{if(mounted.current)setStatus('error')}
 }
 return <details className={styles.panel} data-native-rehearsal-protocol>
  <summary>{t.title} · {rows.length}/{snapshot.total}</summary>
  <p>{t.notice}</p>
  {!rows.length&&<p>{t.empty}</p>}
  {rows.length>0&&<dl>{rows.map(row=><div key={row.fieldId}>
   <dt>{row.label}</dt><dd>{row.status==='skipped'?t.skipped:row.value}</dd>
   {!running&&status==='idle'&&<button type="button" onClick={()=>setExcluded(previous=>[...previous,row.fieldId])} aria-label={t.remove+': '+row.label}>{t.remove}</button>}
  </div>)}</dl>}
  {!running&&rows.length>0&&status!=='saved'&&<button className={styles.save} type="button" disabled={status==='saving'} onClick={()=>void save()}>{status==='saving'?t.saving:status==='error'?t.retry:t.save}</button>}
  {status==='saved'&&<p role="status">{t.saved}</p>}{status==='error'&&<p role="alert">{t.error}</p>}
 </details>
}
