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
const auditWords={
 ru:{draft:'Черновой протокол · история ответов',log:'Полный диалог · все сохранённые части',unassigned:'Без точной привязки к вопросу',candidate:'Кандидат · ожидает подтверждения',unresolved:'Исходный ответ · требует проверки',recognition_uncertain:'Распознавание не подтверждено'},
 en:{draft:'Draft protocol · answer history',log:'Full dialogue · all saved parts',unassigned:'Not bound to an exact question',candidate:'Candidate · awaiting approval',unresolved:'Original reply · needs review',recognition_uncertain:'Recognition not verified'},
 es:{draft:'Protocolo borrador · historial de respuestas',log:'Diálogo completo · todas las partes guardadas',unassigned:'Sin pregunta identificada',candidate:'Propuesta · pendiente de confirmación',unresolved:'Respuesta original · pendiente de revisión',recognition_uncertain:'Reconocimiento sin verificar'}
}
const intelligenceWords={
 ru:{recap:'Сводка сохранённых ответов',empty:'Пока нет сохранённых ответов для сводки.',clean:'Очищенный диалог',notice:'Удалены только точные технические дубли. Исходные слова и неопределённость сохранены.',client:'Клиент',coach:'Коуч',provisional:'Распознанный фрагмент · не подтверждён',recognition_uncertain:'Распознавание не подтверждено',interrupted:'Прервано',gap:'Пропуск в сохранённой последовательности',rejected:'Граница отклонённого распознавания',matches:'Совпадающие реплики',revision:'Версия записи'},
 en:{recap:'Saved answer recap',empty:'No saved answers to summarize yet.',clean:'Clean transcript',notice:'Only exact technical duplicates are removed. Original words and uncertainty are retained.',client:'Client',coach:'Coach',provisional:'Recognized fragment · not confirmed',recognition_uncertain:'Recognition unverified',interrupted:'Interrupted',gap:'Gap in saved sequence',rejected:'Rejected recognition boundary',matches:'Matching transcript lines',revision:'Saved revision'},
 es:{recap:'Resumen de respuestas guardadas',empty:'Aún no hay respuestas guardadas para resumir.',clean:'Transcripción depurada',notice:'Solo se eliminan duplicados técnicos exactos. Se conservan las palabras originales y la incertidumbre.',client:'Cliente',coach:'Coach',provisional:'Fragmento reconocido · sin confirmar',recognition_uncertain:'Reconocimiento sin verificar',interrupted:'Interrumpido',gap:'Falta una parte de la secuencia guardada',rejected:'Límite de reconocimiento rechazado',matches:'Fragmentos coincidentes',revision:'Versión guardada'},
}
export default function NativeDraftRecheck({accountId,entry,locale='en',disabled=false}){
 const t=words[locale]||words.en,a=auditWords[locale]||auditWords.en,i=intelligenceWords[locale]||intelligenceWords.en,request=useRef(null),[status,setStatus]=useState('idle'),[loaded,setLoaded]=useState(null),[showDraft,setShowDraft]=useState(false),[showLog,setShowLog]=useState(false),[showClean,setShowClean]=useState(false)
 // Do not render the old owner's result even for the render before effect cleanup.
 const result=loaded?.accountId===accountId&&loaded?.sourceId===entry.id?loaded.value:null
 useEffect(()=>{request.current?.abort();request.current=null;setLoaded(null);setStatus('idle');setShowDraft(false);setShowLog(false);setShowClean(false);return()=>{request.current?.abort();request.current=null}},[accountId,entry.id])
 async function recheck(){
  if(!accountId||disabled||status==='loading')return
  request.current?.abort();const abort=new AbortController();request.current=abort;setStatus('loading')
  try{
   if(result&&!await flushNativeReviewedScope(accountId,result.spec))throw Error('NATIVE_REVIEW_SAVE_UNCONFIRMED')
   const next=await readNativeDraftReview({accountId,sourceId:entry.id,fetcher:appFetch,signal:abort.signal})
   if(!abort.signal.aborted&&request.current===abort){setLoaded({accountId,sourceId:entry.id,value:next});setStatus('ready')}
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
   <details><summary>{i.recap}</summary>
    <small>{i.revision}: {result.entry.revision}</small>
    {result.savedRecap.length?<dl>{result.savedRecap.map(row=><div key={row.fieldId}><dt>{row.label}</dt><dd style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.value}
     {row.matchingSequences.length>0&&<small style={{display:'block'}}>{i.matches}: {row.matchingSequences.map(n=>'#'+n).join(', ')}</small>}</dd></div>)}</dl>:<p>{i.empty}</p>}
   </details>
   <details onToggle={event=>setShowClean(event.currentTarget.open)}><summary>{i.clean}</summary>
    {showClean&&<><p>{i.notice}</p><ol>{result.cleanTranscript.map((row,index)=><li key={index}>
     {row.kind==='speech'?<><small>#{row.sequence} · {i[row.role]}{row.role==='coach'?' · '+row.coachId:''}{row.state!=='settled'?' · '+i[row.state]:''}</small><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.text}</p></>:<small>#{row.sequence} · {i[row.kind]}</small>}
    </li>)}</ol></>}
   </details>
   <details><summary>{t.original}</summary><p style={{whiteSpace:'pre-wrap'}}>{result.entry.text}</p></details>
   <details onToggle={event=>setShowDraft(event.currentTarget.open)}><summary>{a.draft}</summary>
    {showDraft&&[...result.spec.fields,{id:null,label:a.unassigned}].map(field=>{
     const attempts=(result.recheck.attempts||[]).filter(attempt=>attempt.fieldId===field.id)
     if(!attempts.length)return null
     return <section key={field.id??'unassigned'}><h4>{field.label}</h4><ol>{attempts.map(attempt=><li key={attempt.sequence}><small>{a[attempt.state]}</small><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{attempt.text}</p></li>)}</ol></section>
    })}
   </details>
   <details onToggle={event=>setShowLog(event.currentTarget.open)}><summary>{a.log}</summary>
    {showLog&&result.history.map(part=><p key={part.id} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{part.text}</p>)}
   </details>
  </>}
 </section>
}
