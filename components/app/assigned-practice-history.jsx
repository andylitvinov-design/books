'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {expressAssignedPracticeHistory} from '@/lib/app/intelligent-daybook-express.mjs'
import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './daybook-assigned-express-practice.module.css'
const COPY={
 en:{title:'My practices',load:'Open saved practice history',refresh:'Refresh history',loading:'Checking your saved practices…',error:'Could not verify practice history.',empty:'No saved assigned practices yet.',unverified:'Some entries could not be verified against the original reviewed session.',coach:'Coach',all:'All',status:'Status',completed:'Completed',stopped:'Stopped',declined:'Declined',in_progress:'In progress',timed:'Timed portion',before:'Before',after:'After',session:'Session',useful:'Useful',neutral:'Neutral',uncomfortable:'Uncomfortable',private:'Private self-reports; separate from voice sessions. History does not restart an old assignment.'},
 ru:{title:'Мои практики',load:'Открыть историю практик',refresh:'Обновить историю',loading:'Проверяем сохранённые практики…',error:'Не удалось подтвердить историю практик.',empty:'Пока нет сохранённых назначенных практик.',unverified:'Некоторые записи не удалось подтвердить по исходному проверенному протоколу.',coach:'Коуч',all:'Все',status:'Статус',completed:'Выполнена',stopped:'Остановлена',declined:'Отклонена',in_progress:'В процессе',timed:'Время по таймеру',before:'Было',after:'Стало',session:'Сессия',useful:'Полезно',neutral:'Нейтрально',uncomfortable:'Некомфортно',private:'Личные самооценки, отдельно от голосовых сессий. История не возобновляет старые назначения.'},
 es:{title:'Mis prácticas',load:'Abrir historial de prácticas',refresh:'Actualizar historial',loading:'Comprobando las prácticas guardadas…',error:'No se pudo verificar el historial.',empty:'Todavía no hay prácticas asignadas guardadas.',unverified:'No se pudieron verificar algunas entradas con su sesión original revisada.',coach:'Coach',all:'Todas',status:'Estado',completed:'Completada',stopped:'Detenida',declined:'Rechazada',in_progress:'En curso',timed:'Tiempo medido',before:'Antes',after:'Después',session:'Sesión',useful:'Útil',neutral:'Neutral',uncomfortable:'Incómoda',private:'Autoevaluaciones privadas, separadas de las sesiones de voz. El historial no reinicia una tarea anterior.'}
}
const duration=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
export default function AssignedPracticeHistory({accountId,locale='en'}){
 const t=COPY[locale]||COPY.en
 const [view,setView]=useState({phase:'idle'}),[coach,setCoach]=useState('all'),[status,setStatus]=useState('all'),active=useRef(null)
 useEffect(()=>()=>{active.current?.abort();active.current=null},[])
 async function load(){
  if(active.current)return
  const abort=new AbortController();active.current=abort;setView({phase:'loading'})
  try{
   const current=()=>active.current===abort&&!abort.signal.aborted
   const read=(path,body,method,opts)=>appFetch(path,body,method,{...opts,accountId,signal:abort.signal})
   const {entries}=await collectJournalExport(read,accountId,current)
   if(!current())return
   const value=await expressAssignedPracticeHistory(entries,accountId,{complete:true})
   if(!value)throw Error('PRACTICE_HISTORY')
   if(current())setView({phase:'ready',value})
  }catch{if(active.current===abort&&!abort.signal.aborted)setView({phase:'error'})}
  finally{if(active.current===abort)active.current=null}
 }
 const value=view.phase==='ready'?view.value:null
 const rows=value?.rows.filter(r=>(coach==='all'||coach===r.coachId)&&(status==='all'||status===r.status))||[]
 return <details className={styles.history} data-assigned-practice-history><summary>{t.title}</summary>
  <p>{t.private}</p>
  <button type="button" disabled={view.phase==='loading'} onClick={()=>void load()}>{value?t.refresh:t.load}</button>
  {view.phase==='loading'&&<p role="status">{t.loading}</p>}{view.phase==='error'&&<p role="alert">{t.error}</p>}
  {value&&<><div className={styles.historyFilters}><label>{t.coach}<select value={coach} onChange={e=>setCoach(e.target.value)}><option value="all">{t.all}</option>{EXPRESS_RELAX_LESSONS.map(l=><option key={l.coachId} value={l.coachId}>{localCoachText(getCoachPersona(l.coachId).name,locale)}</option>)}</select></label><label>{t.status}<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">{t.all}</option>{['completed','stopped','declined','in_progress'].map(s=><option key={s} value={s}>{t[s]}</option>)}</select></label></div>
  {value.unverified>0&&<p role="status">{t.unverified} ({value.unverified})</p>}
  {!rows.length&&<p>{t.empty}</p>}
  {rows.map(row=><article key={row.id} className={styles.historyRow}><strong>{t.session} {row.sessionNumber} · {localCoachText(getCoachPersona(row.coachId).name,locale)}</strong><p>{new Date(row.at).toLocaleDateString(locale)} · {t[row.status]}</p><p>{t.before}: {row.before??'—'} · {t.after}: {row.after??'—'}{row.feedback?' · '+t[row.feedback]:''}</p>{row.timedSeconds!==null&&<p>{t.timed}: {duration(row.timedSeconds)}</p>}{row.comment&&<p>{row.comment}</p>}</article>)}</>}
 </details>
}
