'use client'
import {useEffect,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {readSessionProtocol,readSessionTranscript} from '@/lib/coaching/session-protocol-history.mjs'
import CoachArchiveTranscript,{ArchivedDraft} from './app/coach-archive-transcript'
import CoachFormatJournalCard from './app/coach-format-journal-card'
import styles from './coach-chat-protocol-cards.module.css'

const copy={
 ru:{loading:'Открываем запись…',error:'Не удалось подтвердить запись. Обновите историю или повторите попытку.',retry:'Повторить',goal:'Цель',summary:'Итог',next:'Следующий шаг',you:'Вы',coach:'Коуч',skipped:'Пропущено',empty:'В этой сессии нет сохранённых ответов. Проверьте черновик.',record:'Полная запись',raw:'Показать черновую расшифровку',hide:'Скрыть расшифровку',noDraft:'Сохранённая расшифровка не найдена.'},
 en:{loading:'Opening record…',error:'Could not verify this record. Refresh the history or try again.',retry:'Try again',goal:'Goal',summary:'Takeaway',next:'Next step',you:'You',coach:'Coach',skipped:'Skipped',empty:'No saved answers in this session. Check the draft.',record:'Full record',raw:'Show draft transcript',hide:'Hide transcript',noDraft:'No saved transcript found.'},
 es:{loading:'Abriendo el registro…',error:'No se pudo verificar el registro. Actualiza el historial o vuelve a intentarlo.',retry:'Reintentar',goal:'Objetivo',summary:'Conclusión',next:'Próximo paso',you:'Tú',coach:'Coach',skipped:'Omitido',empty:'No hay respuestas guardadas en esta sesión. Consulta el borrador.',record:'Registro completo',raw:'Mostrar transcripción del borrador',hide:'Ocultar transcripción',noDraft:'No se encontró la transcripción guardada.'}
}

// Keyed by owner, selected coach and record in the authenticated list.
// No live writer, approval, voice or navigation callback is mounted here.
function PrivateRecord({accountId,card,currentId,entry,t,children}){
 const [attempt,setAttempt]=useState(0),[result,setResult]=useState(null)
 useEffect(()=>{
  const controller=new AbortController(),signal=controller.signal
  const request=entry?readSessionTranscript({fetcher:appFetch,accountId,entry,signal}):
   readSessionProtocol({fetcher:appFetch,accountId,card,currentId,signal})
  request.then(value=>{if(!signal.aborted)setResult({value})},()=>{if(!signal.aborted)setResult({error:true})})
  return ()=>controller.abort()
 },[accountId,card,currentId,entry,attempt])
 if(!result)return <p role="status">{t.loading}</p>
 if(result.error)return <p role="alert">{t.error} <button type="button" onClick={()=>{setResult(null);setAttempt(n=>n+1)}}>{t.retry}</button></p>
 return children(result.value)
}

export function NativeDraftTranscript({accountId,entry,locale}){
 const t=copy[locale]||copy.en
 const [raw,setRaw]=useState(false)
 return <>
  <button type="button" aria-expanded={raw} onClick={()=>setRaw(v=>!v)} data-history-transcript>{raw?t.hide:t.raw}</button>
  {raw&&<PrivateRecord accountId={accountId} entry={entry} t={t}>{parts=>parts.length?parts.map((text,index)=><p key={index} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{text}</p>):<p>{t.noDraft}</p>}</PrivateRecord>}
 </>
}

export default function CoachProtocolPreview({accountId,card,currentId,locale}){
 const t=copy[locale]||copy.en
 return <div className={styles.preview} data-coach-protocol-preview>
  <PrivateRecord accountId={accountId} card={card} currentId={currentId} t={t}>{value=>{
   if(value.kind==='journal')return <CoachFormatJournalCard entry={value.entry} locale={locale} standalone/>
   if(value.kind==='native')return <>
    {value.rows.length?<dl>{value.rows.map(row=><div key={row.fieldId}><dt>{row.label}</dt><dd>{row.status==='skipped'?t.skipped:row.value}</dd></div>)}</dl>:<p>{t.empty}</p>}
    <details><summary>{t.record}</summary><p>{value.entry.text}</p></details>
    <NativeDraftTranscript accountId={accountId} entry={value.entry} locale={locale}/>
   </>
   const p=value.protocol
   return <>
    {[[t.goal,p.goal],[t.summary,p.clientSummary],[t.next,p.clientNextStep]].map(([label,text])=>typeof text==='string'&&text.trim()?<div key={label}><strong>{label}</strong><p>{text}</p></div>:null)}
    <ArchivedDraft draft={value.sourceDraft} locale={locale} you={t.you} coach={t.coach}/>
    <CoachArchiveTranscript protocol={p} locale={locale} you={t.you} coach={t.coach} saved={value.kind==='saved'}/>
   </>
  }}</PrivateRecord>
 </div>
}
