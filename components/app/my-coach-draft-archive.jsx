'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import {protocolRecordLocale} from '@/lib/personal-coaching/session-protocol.mjs'
import {downloadCoachQualityTranscript} from '@/lib/personal-coaching/protocol-quality.mjs'
import {coachIsNameRepairUtterance} from '@/lib/coaching/coach-opening-protocol.mjs'
import MyCoachSavedProfileV3 from './my-coach-saved-profile-v3'
import MyCoachCourseFieldReview from '../my-coach-course-field-review'
import styles from './my-coaching-plan.module.css'
import CoachSessionArchiveHeader from './coach-session-archive-header'
import CoachArchiveTranscript from './coach-archive-transcript'

const copy={
 ru:{title:'Незавершённые коуч-сессии',unreviewed:'Автосохранённый черновик · не проверенный итог',review:'Проверить и сохранить в архив',name:'Подтверждённое имя (необязательно)',goal:'Моя подтверждённая цель',summary:'Мой итог',step:'Мой следующий шаг',consent:'Я проверил(а) расшифровку и введённые сведения. Сохранить как проверенный отчёт.',discard:'Удалить черновик',ask:'Удалить незавершённый протокол без возможности восстановления?',more:'Показать более ранние черновики',error:'Не удалось синхронизировать черновики. Повторите попытку.',saved:'Проверенный протокол сохранён.',empty:'Нет незавершённых сессий',you:'Вы',coach:'Коуч'},
 en:{title:'Unfinished coaching sessions',unreviewed:'Autosaved draft · not a reviewed conclusion',review:'Review and save to archive',name:'Confirmed name (optional)',goal:'My confirmed goal',summary:'My takeaway',step:'My next step',consent:'I reviewed the transcript and entered information. Save as a reviewed report.',discard:'Discard draft',ask:'Permanently discard this unfinished protocol?',more:'Show earlier drafts',error:'Could not synchronize drafts. Please retry.',saved:'Reviewed protocol saved.',empty:'No unfinished sessions',you:'You',coach:'Coach'},
 es:{title:'Sesiones de coaching pendientes',unreviewed:'Borrador guardado · no revisado',review:'Revisar y guardar',name:'Nombre confirmado (opcional)',goal:'Mi objetivo confirmado',summary:'Mi conclusión',step:'Mi próximo paso',consent:'He revisado la transcripción y los datos introducidos. Guardar como informe revisado.',discard:'Eliminar borrador',ask:'¿Eliminar definitivamente este borrador?',more:'Mostrar borradores anteriores',error:'No se pudieron sincronizar los borradores. Reintenta.',saved:'Informe revisado guardado.',empty:'No hay sesiones pendientes',you:'Tú',coach:'Coach'}
}
export function DraftRow({item,lang:viewerLocale,onAction,busy,standalone=false}){
 const lang=protocolRecordLocale(item.protocol),t=lang?copy[lang]:copy[viewerLocale]
 const [checked,setChecked]=useState(false),[name,setName]=useState(''),[goal,setGoal]=useState(''),[summary,setSummary]=useState(''),[step,setStep]=useState('')
 const [courseFieldReview,setCourseFieldReview]=useState(item.draftCourseReview||null)
 const p=item.protocol,opening=p.opening,lockedGate=item.courseGateArchive
 if(!lang)return <p role="status">{t.error}</p>
 const nameValid=Boolean(lockedGate)||!name.trim()||(!coachIsNameRepairUtterance(name)&&/^[\p{L}][\p{L}'’ -]{0,59}$/u.test(name.trim()))
 function reviewed(){
  // User may explicitly confirm the preferred name and new summary; never
  // carry forward an unchecked inferred opening, profile score or AI goal.
  const {opening:ignored,profileCheckin:ignoredProfile,provenance:ignoredProvenance,courseFieldReview:ignoredReview,...transcript}=p
  return {...transcript,courseSessionId:item.courseSessionId,goal:goal.trim(),clientSummary:summary.trim(),clientNextStep:step.trim(),
    ...((lockedGate?lockedGate.review:courseFieldReview)?{courseFieldReview:lockedGate?lockedGate.review:courseFieldReview}:{}),
    ...(lockedGate&&opening?{opening}:!lockedGate&&name.trim()?{opening:{version:'hh-coach-opening-v1-20261122',completed:false,declined:false,
      name:name.trim(),continuity:'',focus:'',feelings:'',invitationQuote:'',confirmedQuote:'',
      checkmarks:{invitation:false,name:true,continuity:false,focus:false,feelings:false,confirmation:false}}}:{})}
 }
 return <article className={styles.reportCard} data-coach-unreviewed-draft={item.id} lang={lang} data-protocol-locale={lang}>
  <CoachSessionArchiveHeader protocol={p} updatedAt={item.updatedAt} courseSessionId={item.courseSessionId} locale={lang}/>
  {!standalone&&protocolPageHref(lang,item.id)&&<Link className={styles.primaryButton} href={protocolPageHref(lang,item.id)} prefetch={false}>{({ru:'Открыть протокол',en:'Open protocol',es:'Abrir protocolo'})[lang]}</Link>}
  <details className={styles.reportDetails} open={standalone||undefined}><summary>{t.review}</summary>
   <button type="button" className={styles.primaryButton} disabled={busy} onClick={()=>{if(window.confirm(({en:'This file contains private conversation text. Keep it secure and share only with explicit permission. Download?',ru:'Файл содержит личный диалог. Храните его безопасно и передавайте только с явного разрешения. Скачать?',es:'El archivo contiene un diálogo privado. Guárdalo de forma segura y compártelo solo con permiso explícito. ¿Descargar?'})[lang]))downloadCoachQualityTranscript(p)}}>{({en:'Export private QA transcript (JSON)',ru:'Скачать стенограмму для анализа (JSON)',es:'Exportar transcripción privada (JSON)'})[lang]}</button>
   {opening?.name&&<p>{t.name}: {opening.name} ({t.unreviewed})</p>}
   <MyCoachSavedProfileV3 protocol={p} locale={lang}/>
   <MyCoachCourseFieldReview courseSessionId={item.courseSessionId} turns={p.turns} locale={lang} value={lockedGate?lockedGate.review:courseFieldReview} onChange={value=>{if(!lockedGate){setCourseFieldReview(value);setChecked(false)}}} disabled={busy||Boolean(lockedGate)}/>
   <CoachArchiveTranscript protocol={p} locale={lang} you={t.you} coach={t.coach}/>
   {!lockedGate&&<label>{t.name}<input value={name} maxLength={60} onChange={e=>{setName(e.target.value);setChecked(false)}}/></label>}
   <label>{t.goal}<textarea rows={2} value={goal} maxLength={180} onChange={e=>{setGoal(e.target.value);setChecked(false)}}/></label>
   <label>{t.summary}<textarea rows={3} value={summary} maxLength={1000} onChange={e=>{setSummary(e.target.value);setChecked(false)}}/></label>
   <label>{t.step}<textarea rows={2} value={step} maxLength={500} onChange={e=>{setStep(e.target.value);setChecked(false)}}/></label>
   <label><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{t.consent}</label>
   <button type="button" className={styles.primaryButton} disabled={!checked||!nameValid||busy} onClick={()=>onAction(item,reviewed())}>{standalone?({ru:'Сохранить и утвердить',en:'Save and approve',es:'Guardar y aprobar'})[lang]:t.review}</button>
  </details>
  {!standalone&&<button type="button" className={styles.primaryButton} disabled={busy} onClick={()=>{if(window.confirm(t.ask))onAction(item,null)}}>{t.discard}</button>}
 </article>
}
export default function MyCoachDraftArchive({accountId,locale='en',onReviewed,courseSessionId=null}){
 const lang=copy[locale]?locale:'en',t=copy[lang],ownerRef=useRef(accountId)
 ownerRef.current=accountId
 const [state,setState]=useState({owner:null,items:[],cursor:null}),[error,setError]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const generation=useRef(0)
 async function load(cursor=null){
  if(!accountId)return
  const current=++generation.current
  setBusy(true);setError(false)
  try{
   const suffix=cursor?'?'+new URLSearchParams(cursor).toString():''
   const response=await fetch('/api/app/my-coach/draft'+suffix,{credentials:'same-origin',cache:'no-store',headers:{'X-HH-Account-ID':accountId}})
   const result=await response.json().catch(()=>null)
   if(!response.ok||!Array.isArray(result?.drafts))throw Error('DRAFT_LOAD')
   if(ownerRef.current!==accountId||generation.current!==current)return
   setState(previous=>({owner:accountId,items:cursor?[...new Map([...previous.items,...result.drafts].map(x=>[x.id,x])).values()]:result.drafts,cursor:result.nextCursor||null}))
  }catch{if(ownerRef.current===accountId&&generation.current===current)setError(true)}
  finally{if(ownerRef.current===accountId&&generation.current===current)setBusy(false)}
 }
 useEffect(()=>{setState({owner:null,items:[],cursor:null});setNotice('');setError(false);setBusy(false);void load();return()=>{generation.current++}},[accountId])
 async function action(item,reviewed){
  if(busy||!accountId||state.owner!==accountId)return
  const current=++generation.current
  const isCurrent=()=>ownerRef.current===accountId&&generation.current===current
  setBusy(true);setError(false);setNotice('')
  try{
   const response=await fetch(reviewed?'/api/app/my-coach/protocol':'/api/app/my-coach/draft',{
    method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-HH-Account-ID':accountId},
    body:JSON.stringify(reviewed?{action:'save',consent:true,protocol:reviewed,draftRevision:item.revision}:{action:'discard',confirmed:true,id:item.id})})
   const result=await response.json().catch(()=>null)
   if(response.status===409&&result?.error==='CLARITY_SESSION_STILL_OPEN'){
    if(isCurrent())setNotice(({ru:'Черновик сохранён, итоговый отчёт ещё не подтверждён. Продолжите незавершённую сессию.',en:'Your draft is retained; the final report is not yet confirmed. Continue the unfinished session.',es:'Tu borrador se conserva; el informe final aún no está confirmado. Continúa la sesión pendiente.'})[lang])
    return
   }
   if(!response.ok||result?.id!==item.id||(reviewed?result?.saved!==true:result?.deleted!==true))throw Error('DRAFT_ACTION')
   if(!isCurrent())return
   setState(previous=>previous.owner===accountId?({...previous,items:previous.items.filter(x=>x.id!==item.id)}):previous)
   if(reviewed){setNotice(t.saved);onReviewed?.()}
  }catch{if(isCurrent())setError(true)}
  finally{if(isCurrent())setBusy(false)}
 }
 const items=state.owner===accountId?state.items.filter(item=>!courseSessionId||item.courseSessionId===courseSessionId):[]
 return <section data-my-coach-draft-archive>
  <h2>{t.title}</h2>{notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{t.error} <button type="button" disabled={busy} onClick={()=>load()}>{({ru:'Обновить архив',en:'Refresh archive',es:'Actualizar archivo'})[lang]}</button></p>}
  {!busy&&!error&&!items.length&&<p>{t.empty}</p>}
  {items.map(item=><DraftRow key={item.id+':'+item.revision} item={item} lang={lang} busy={busy} onAction={action}/>)}
  {state.owner===accountId&&state.cursor&&<button type="button" disabled={busy} onClick={()=>load(state.cursor)}>{t.more}</button>}
 </section>
}
