'use client'
import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import {appFetch} from '@/lib/app/client-fetch'
import {readNativeDraftReview} from '@/lib/coaching/native-draft-review.mjs'
import {flushNativeReviewedScope} from '@/lib/coaching/native-rehearsal-reviewed-save.mjs'

const NativeRehearsalProtocol=dynamic(()=>import('../native-rehearsal-protocol'))
const words={
 ru:{open:'Перепроверить протокол',loading:'Перепроверяем сохранённую расшифровку…',error:'Не удалось подтвердить запись и её версию. Повторите проверку.',same:'Расшифровка перепроверена. Новых вариантов для подтверждения нет.',pending:'Это кандидаты из расшифровки. Они не изменяют сохранённые ответы без вашего подтверждения.',openAttempt:'Сессия ещё не закрыта. Здесь показаны кандидаты и сохранённая запись; голосовой разговор не запускается.',original:'Сохранённый протокол',unmatched:'Часть слов не сопоставлена с полями. Исходная расшифровка остаётся в этой записи.',skipped:'Пропущено'},
 en:{open:'Recheck protocol',loading:'Rechecking the saved transcript…',error:'Could not verify this record and its edition. Retry the check.',same:'Transcript rechecked. There are no new answer variants to confirm.',pending:'These are transcript candidates. Saved answers change only after your confirmation.',openAttempt:'This session is still open. Candidates and the saved record are shown here; no voice conversation is started.',original:'Saved protocol',unmatched:'Some words could not be matched to fields. The original transcript remains in this entry.',skipped:'Skipped'},
 es:{open:'Revisar el protocolo',loading:'Revisando la transcripción guardada…',error:'No se pudo verificar la entrada y su versión. Reintenta la revisión.',same:'Transcripción revisada. No hay nuevas respuestas que confirmar.',pending:'Estas son respuestas propuestas. Las respuestas guardadas solo cambian tras tu confirmación.',openAttempt:'La sesión sigue abierta. Aquí se muestran las propuestas y la entrada guardada; no se inicia una conversación de voz.',original:'Protocolo guardado',unmatched:'Algunas palabras no se pudieron asociar a campos. La transcripción original permanece en esta entrada.',skipped:'Omitido'},
}
export default function NativeDraftRecheck({accountId,entry,locale='en',disabled=false}){
 const t=words[locale]||words.en,request=useRef(null),[status,setStatus]=useState('idle'),[result,setResult]=useState(null)
 useEffect(()=>{request.current?.abort();request.current=null;setResult(null);setStatus('idle');return()=>{request.current?.abort();request.current=null}},[accountId,entry.id])
 async function recheck(){
  if(!accountId||disabled||status==='loading')return
  request.current?.abort();const abort=new AbortController();request.current=abort;setStatus('loading')
  try{
   if(result&&!await flushNativeReviewedScope(accountId,result.spec))throw Error('NATIVE_REVIEW_SAVE_UNCONFIRMED')
   const next=await readNativeDraftReview({accountId,sourceId:entry.id,fetcher:appFetch,signal:abort.signal})
   if(!abort.signal.aborted&&request.current===abort){setResult(next);setStatus('ready')}
  }catch{if(!abort.signal.aborted&&request.current===abort)setStatus('error')}
 }
 return <section data-native-draft-recheck>
  <button type="button" disabled={disabled||!accountId||status==='loading'} onClick={()=>void recheck()}>{t.open}</button>
  {status==='loading'&&<p role="status">{t.loading}</p>}
  {status==='error'&&<p role="alert">{t.error}</p>}
  {result&&status==='ready'&&<>
   <p>{result.closed?(result.review?t.pending:t.same):t.openAttempt}</p>
   {result.review?.unresolvedRaw&&<p>{t.unmatched}</p>}
   {result.closed&&result.review?<NativeRehearsalProtocol key={accountId+':'+result.entry.id+':'+result.entry.revision} accountId={accountId}
    spec={result.spec} snapshot={result.snapshot} running={false} reviewOnlyEntry={result.entry}/>:
    <dl>{result.snapshot.rows.map(row=><div key={row.fieldId}><dt>{row.label}</dt><dd>{row.status==='skipped'?t.skipped:row.value}</dd></div>)}</dl>}
   <details><summary>{t.original}</summary><p style={{whiteSpace:'pre-wrap'}}>{result.entry.text}</p></details>
  </>}
 </section>
}
