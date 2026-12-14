'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {coursePracticumList} from '@/lib/coaching/course-practicums.mjs'
import {newCoursePracticum,coursePracticumId,coursePracticumDraft,readCoursePracticum,advanceCoursePracticum,MAX_PRACTICUM_ATTEMPTS} from '@/lib/app/course-practicum-journal.mjs'
import css from './course-practicum.module.css'
const COPY={
 en:{title:'Independent practice',note:'Three short companion exercises for each lesson. These are optional and separate from paid AI sessions and course credit.',lesson:'Lesson',minutes:'min',exercise:'Exercise',start:'Start & save my progress',resume:'Resume practice',again:'Repeat practice',pause:'Pause',stop:'Stop practice',done:'I did this',skip:'Skip',saved:'Progress saved',loading:'Checking saved practice…',error:'Could not verify practice progress.',retry:'Retry exact save',reload:'Reload saved progress',signIn:'Sign in to save practice progress.',consent:'Start only if comfortable. You can adapt, skip or stop. We save only your exercise choices in your private Daybook; no answers or feelings are required.',history:'Practice attempts',completed:'All exercises self-reported done',partial:'Reviewed with skipped exercises',stopped:'Stopped',paused:'Paused',active:'In progress',notStarted:'Not started',limit:'Saved attempt limit reached. You can still read the exercises.',previous:'Previous attempt',feedback:'Return attention to your surroundings. No particular result is required.'},
 ru:{title:'Самостоятельный практикум',note:'Три коротких упражнения к каждому занятию. Они добровольны и не открывают платные AI-сессии и не засчитываются как прохождение курса.',lesson:'Занятие',minutes:'мин',exercise:'Упражнение',start:'Начать и сохранять прогресс',resume:'Продолжить практику',again:'Повторить практику',pause:'Пауза',stop:'Остановить практику',done:'Выполнено',skip:'Пропустить',saved:'Прогресс сохранён',loading:'Проверяем сохранённую практику…',error:'Не удалось подтвердить прогресс практики.',retry:'Повторить сохранение',reload:'Перечитать сохранённые данные',signIn:'Войдите, чтобы сохранить прогресс.',consent:'Начинайте только если комфортно. Можно изменить, пропустить или остановить упражнение. В личном дневнике сохраняется только выбор по упражнениям; ответы и чувства записывать необязательно.',history:'Попытки практики',completed:'Все упражнения отмечены выполненными',partial:'Есть пропущенные упражнения',stopped:'Остановлено',paused:'На паузе',active:'В процессе',notStarted:'Не начато',limit:'Достигнут лимит сохранённых попыток. Упражнения по-прежнему доступны для чтения.',previous:'Предыдущая попытка',feedback:'Верните внимание к окружающему. Достигать особого результата необязательно.'},
 es:{title:'Práctica independiente',note:'Tres ejercicios breves por lección. Son opcionales y no abren sesiones de IA de pago ni acreditan el curso.',lesson:'Lección',minutes:'min',exercise:'Ejercicio',start:'Empezar y guardar mi progreso',resume:'Reanudar práctica',again:'Repetir práctica',pause:'Pausa',stop:'Detener práctica',done:'Lo hice',skip:'Omitir',saved:'Progreso guardado',loading:'Comprobando la práctica guardada…',error:'No se pudo verificar el progreso.',retry:'Reintentar el mismo guardado',reload:'Volver a leer el progreso guardado',signIn:'Inicia sesión para guardar el progreso.',consent:'Empieza solo si te resulta cómodo. Puedes adaptar, omitir o detener cada ejercicio. Solo se guardan tus elecciones en tu diario privado; no necesitas registrar respuestas ni emociones.',history:'Intentos de práctica',completed:'Todos los ejercicios marcados como hechos',partial:'Revisado con ejercicios omitidos',stopped:'Detenido',paused:'En pausa',active:'En curso',notStarted:'No iniciado',limit:'Se alcanzó el límite de intentos guardados. Todavía puedes leer los ejercicios.',previous:'Intento anterior',feedback:'Vuelve a prestar atención al entorno. No se requiere un resultado especial.'}
}
function status(a,t){return !a?t.notStarted:a.status==='finished'?(a.answers.every(x=>x==='done')?t.completed:t.partial):t[a.status]}
function Attempt({accountId,plan,lang,t}){
 const [view,setView]=useState({phase:'loading'}),[reload,setReload]=useState(0),[engaged,setEngaged]=useState(false)
 const tokenRef=useRef(null),pending=useRef(null),busy=useRef(false)
 useEffect(()=>{
  const controller=new AbortController(),token={controller,saver:createJournalSaver(appFetch,accountId)}
  tokenRef.current=token;pending.current=null;busy.current=false;setEngaged(false);setView({phase:'loading'})
  ;(async()=>{try{
   const id=await coursePracticumId(accountId,plan.programId,plan.sessionId)
   if(tokenRef.current!==token)return
   let entry=null
   try{const result=await appFetch('daybook-journal?id='+encodeURIComponent(id),undefined,'GET',{accountId,signal:controller.signal});if(!result?.entry)throw Error('PRACTICUM_READ');entry=result.entry}
   catch(e){if(e.status!==404||e.code!=='NOT_FOUND')throw e}
   if(tokenRef.current!==token)return
   const record=entry?readCoursePracticum(entry,id,plan.programId,plan.sessionId):newCoursePracticum(plan.programId,plan.sessionId)
   if(!record)throw Error('PRACTICUM_SCOPE')
   setView({phase:'ready',entry,id,record})
  }catch{if(tokenRef.current===token)setView({phase:'error'})}})()
  return()=>{if(tokenRef.current===token)tokenRef.current=null;controller.abort();token.saver.discard();pending.current=null;busy.current=false}
 },[accountId,plan.programId,plan.sessionId,reload])
 async function persist(action){
  const token=tokenRef.current
  if(!token||busy.current||!view.record)return
  if(!pending.current){
   const record=advanceCoursePracticum(view.record,action)
   if(!record)return
   try{
    const timezone=view.entry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
    const localDay=view.entry?.localDay||localJournalDay(new Date().toISOString(),timezone)
    pending.current={draft:coursePracticumDraft({id:view.id,revision:view.entry?.revision||0,record,locale:view.entry?.locale||lang,timezone,localDay})}
   }catch{setView(v=>({...v,phase:'error'}));return}
  }
  busy.current=true;setView(v=>({...v,phase:'saving'}))
  try{
   const entry=await token.saver.save(pending.current.draft)
   if(tokenRef.current!==token)return
   const record=readCoursePracticum(entry,view.id,plan.programId,plan.sessionId)
   if(!record)throw Error('PRACTICUM_READBACK')
   pending.current=null;setEngaged(record.attempts.at(-1)?.status==='active');setView({phase:'ready',entry,id:view.id,record,justSaved:true})
  }catch{if(tokenRef.current===token)setView(v=>({...v,phase:'failed'}))}
  finally{if(tokenRef.current===token)busy.current=false}
 }
 if(view.phase==='loading')return <p role="status">{t.loading}</p>
 if(view.phase==='error')return <div><p role="alert">{t.error}</p><button type="button" onClick={()=>setReload(n=>n+1)}>{t.reload}</button></div>
 if(view.phase==='failed')return <div className={css.actions}><p role="alert">{t.error}</p><button type="button" onClick={()=>void persist()}>{t.retry}</button><button type="button" onClick={()=>setReload(n=>n+1)}>{t.reload}</button></div>
 if(!view.record)return null
 const last=view.record.attempts.at(-1),locked=view.phase==='saving',running=last?.status==='active'&&engaged
 const step=running?plan.steps[last.answers.length]:null
 const terminal=!last||last.status==='finished'||last.status==='stopped'
 return <div data-course-practicum-status={last?.status||'not-started'}>
  <p className={css.status} aria-live="polite">{status(last,t)} · {last?.answers.filter(a=>a==='done').length||0}/{plan.steps.length}{view.justSaved?' · '+t.saved:''}</p>
  {locked&&<p role="status">{t.loading}</p>}
  {terminal&&<><p>{last?t.feedback:t.consent}</p>{view.record.attempts.length<MAX_PRACTICUM_ATTEMPTS?<button className={css.primary} type="button" disabled={locked} onClick={()=>void persist('start')}>{last?t.again:t.start}</button>:<p>{t.limit}</p>}</>}
  {!terminal&&!running&&<><p>{t.consent}</p><div className={css.actions}><button className={css.primary} type="button" disabled={locked} onClick={()=>last.status==='paused'?void persist('resume'):setEngaged(true)}>{t.resume}</button><button type="button" disabled={locked} onClick={()=>void persist('stop')}>{t.stop}</button></div></>}
  {step&&<div className={css.step} data-course-practicum-step={step.id}>
   <strong>{t.exercise} {last.answers.length+1}/{plan.steps.length} · {step.minutes} {t.minutes}</strong><p>{step.instruction[lang]}</p>
   <div className={css.actions}><button className={css.primary} type="button" disabled={locked} onClick={()=>void persist('done')}>{t.done}</button><button type="button" disabled={locked} onClick={()=>void persist('skip')}>{t.skip}</button><button type="button" disabled={locked} onClick={()=>void persist('pause')}>{t.pause}</button><button type="button" disabled={locked} onClick={()=>void persist('stop')}>{t.stop}</button></div>
  </div>}
  {view.record.attempts.length>1&&<details><summary>{t.history} ({view.record.attempts.length})</summary><ol>{view.record.attempts.slice(0,-1).map((a,i)=><li key={i}>{status(a,t)} · {a.answers.filter(x=>x==='done').length}/{plan.steps.length}</li>)}</ol></details>}
 </div>
}
export default function CoursePracticum({programId,accountId,initialLesson=null,locale='en',active=true}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],plans=coursePracticumList(programId)
 const [selected,setSelected]=useState(initialLesson),plan=plans.find(p=>p.sessionId===selected)||plans[0]
 const panel=useRef(null)
 useEffect(()=>{
  if(!initialLesson)return
  const frame=requestAnimationFrame(()=>panel.current?.scrollIntoView({block:'start'}))
  return ()=>cancelAnimationFrame(frame)
 },[initialLesson])
 if(!plan)return null
 return <section ref={panel} className={css.panel} data-daybook-practice data-course-practicum={programId} aria-label={t.title}>
  <h2>{t.title}</h2><p>{t.note}</p>
  <label className={css.label}>{t.lesson}<select value={plan.sessionId} onChange={e=>setSelected(e.target.value)}>{plans.map((p,i)=><option value={p.sessionId} key={p.sessionId}>{i+1}. {p.title[lang]}</option>)}</select></label>
  <h3>{plan.title[lang]}</h3>
  <details className={css.preview}><summary>{plan.steps.length} × {t.exercise.toLowerCase()} · {plan.steps.reduce((n,s)=>n+s.minutes,0)} {t.minutes}</summary><ol>{plan.steps.map(s=><li key={s.id}>{s.instruction[lang]} ({s.minutes} {t.minutes})</li>)}</ol></details>
  {!accountId?<p>{t.signIn}</p>:active&&<Attempt key={accountId+':'+plan.programId+':'+plan.sessionId} accountId={accountId} plan={plan} lang={lang} t={t}/>}
 </section>
}
