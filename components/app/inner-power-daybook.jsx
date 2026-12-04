'use client'
import Link from 'next/link'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {INNER_POWER_TAG,INNER_POWER_SESSIONS,innerPowerPreview,innerPowerPractice,innerPowerRecord,innerPowerAtlas,innerPowerIndex,readInnerPowerIndex} from '@/lib/coaching/inner-power.mjs'
import styles from './inner-power-daybook.module.css'
const words={
 en:{choose:'Choose course',practice:'Session practice',start:'Start practice',next:'Next',back:'Back',stop:'Stop practice',stopped:'Practice stopped. Notice your feet, the room and ordinary breathing. Seek support if distress continues.',consent:'You can keep your eyes open, use a nonvisual anchor, skip or stop. Proceed only if comfortable.',return:'Return to your surroundings. Notice the surface supporting you. Take your time.',before:'Before (optional)',after:'After (optional)',notRecorded:'Not recorded',image:'My image or observation',quality:'Helpful quality or support',action:'My next small action',save:'Save privately',saved:'Saved and verified',failed:'Save not confirmed. Retry the same draft.',atlas:'My Resource Atlas',complete:'Practices with completed notes',load:'Load all saved notes',loading:'Loading…',error:'History could not be loaded.',baseline:'Before course',final:'After course',index:'Inner Power Index',indexNote:'Optional self-reflection scale, not a validated psychological test. All eight ratings are required to calculate the index.',reports:'My reports',print:'Print / save as PDF',empty:'No saved note',done:'Completed practice',partial:'Stopped practice',privacy:'Private journal storage; nothing is sent to an AI model. Unsaved drafts are lost on leaving. Do not include sensitive details you do not want to save.'},
 ru:{choose:'Выбрать курс',practice:'Практика сессии',start:'Начать практику',next:'Далее',back:'Назад',stop:'Остановить практику',stopped:'Практика остановлена. Заметь стопы, окружающее пространство и естественное дыхание. При сохраняющемся дискомфорте обратись за поддержкой.',consent:'Можно оставить глаза открытыми, выбрать невизуальную опору, пропустить или остановиться. Продолжай только если комфортно.',return:'Верни внимание в окружающее пространство. Заметь поверхность, на которую опираешься. Не торопись.',before:'До (необязательно)',after:'После (необязательно)',notRecorded:'Не записано',image:'Мой образ или наблюдение',quality:'Ресурсное качество или опора',action:'Мой следующий маленький шаг',save:'Сохранить приватно',saved:'Сохранено и проверено',failed:'Сохранение не подтверждено. Повтори тот же черновик.',atlas:'Мой атлас ресурсов',complete:'Практик с завершёнными записями',load:'Загрузить все сохранённые записи',loading:'Загрузка…',error:'Не удалось загрузить историю.',baseline:'До курса',final:'После курса',index:'Индекс внутренней силы',indexNote:'Добровольная шкала самонаблюдения, не валидированный психологический тест. Для расчёта нужны все восемь оценок.',reports:'Мои отчёты',print:'Печать / сохранить PDF',empty:'Нет сохранённой записи',done:'Практика завершена',partial:'Практика остановлена',privacy:'Записи хранятся в личном дневнике; ничего не отправляется AI-модели. Несохранённые черновики теряются при уходе. Не записывай сведения, которые не хочешь сохранять.'},
 es:{choose:'Elegir curso',practice:'Práctica de sesión',start:'Iniciar práctica',next:'Siguiente',back:'Atrás',stop:'Detener práctica',stopped:'Práctica detenida. Nota tus pies, el entorno y la respiración natural. Busca apoyo si continúa el malestar.',consent:'Puedes mantener los ojos abiertos, usar un apoyo no visual, omitir o parar. Continúa solo si te resulta cómodo.',return:'Vuelve al entorno. Nota la superficie que te sostiene. Tómate tu tiempo.',before:'Antes (opcional)',after:'Después (opcional)',notRecorded:'Sin registro',image:'Mi imagen u observación',quality:'Cualidad o apoyo útil',action:'Mi próximo paso pequeño',save:'Guardar en privado',saved:'Guardado y verificado',failed:'Guardado sin confirmar. Reintenta el mismo borrador.',atlas:'Mi atlas de recursos',complete:'Prácticas con notas completadas',load:'Cargar todas las notas',loading:'Cargando…',error:'No se pudo cargar el historial.',baseline:'Antes del curso',final:'Después del curso',index:'Índice de fuerza interior',indexNote:'Escala opcional de autoobservación, no prueba psicológica validada. Se requieren ocho valores para calcular el índice.',reports:'Mis informes',print:'Imprimir / guardar PDF',empty:'Sin nota guardada',done:'Práctica completada',partial:'Práctica detenida',privacy:'Diario privado; nada se envía a un modelo de IA. Los borradores sin guardar se pierden al salir. No incluyas detalles que no quieras conservar.'}
}
function Score({label,value,onChange,t,disabled}){return <label>{label}<select value={value??''} disabled={disabled} onChange={e=>onChange(e.target.value===''?null:Number(e.target.value))}><option value="">{t.notRecorded}</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}/10</option>)}</select></label>}
export default function InnerPowerDaybook({locale,accountId,entries,hasMore,loadingAll,loadError,onLoadAll,onSaved,onSessionLost}){
 const lang=words[locale]?locale:'en',t=words[lang],course=innerPowerPreview(lang)
 const [index,setIndex]=useState(0),[step,setStep]=useState(0),[status,setStatus]=useState('completed')
 const [before,setBefore]=useState(null),[after,setAfter]=useState(null),[image,setImage]=useState(''),[quality,setQuality]=useState(''),[action,setAction]=useState('')
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[retry,setRetry]=useState(false),[showReports,setShowReports]=useState(false)
 const [indexPhase,setIndexPhase]=useState('before'),[ratings,setRatings]=useState(Array(8).fill(null))
 const saver=useRef(null),pending=useRef(null),flight=useRef(false),active=useRef(false)
 useEffect(()=>{active.current=true;const s=createJournalSaver(appFetch,accountId);saver.current=s;return()=>{active.current=false;s.discard();saver.current=null;pending.current=null}},[accountId])
 const atlas=innerPowerAtlas(entries),p=innerPowerPractice(lang,index)
 const scores=phase=>entries.map(entry=>readInnerPowerIndex(entry,phase)).find(Boolean)||null
 const baseline=scores('before'),final=scores('after')
 function reset(i){if(busy||retry)return;setIndex(i);setStep(0);setStatus('completed');setBefore(null);setAfter(null);setImage('');setQuality('');setAction('');setNotice('')}
 async function persist(record,tags){
  if(flight.current||!saver.current)return
  flight.current=true;setBusy(true);setNotice('')
  try{
   if(!pending.current){const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;pending.current={id:crypto.randomUUID(),revision:0,text:JSON.stringify(record),tags:[INNER_POWER_TAG,...tags],kind:'note',locale:lang,timezone,localDay:localJournalDay(new Date().toISOString(),timezone),goalId:null}}
   const saved=await saver.current.save(pending.current)
   if(active.current){pending.current=null;setRetry(false);setNotice(t.saved);onSaved(saved)}
  }catch(e){if(active.current){if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED')onSessionLost();else{setRetry(true);setNotice(t.failed)}}}
  finally{flight.current=false;if(active.current)setBusy(false)}
 }
 const finish=()=>{const record=innerPowerRecord({sessionId:p.id,status,before,after,image,quality,action});if(record)void persist(record,['inner-power-'+p.id])}
 const saveIndex=()=>{if(innerPowerIndex(ratings)!==null)void persist({v:1,phase:indexPhase,values:ratings},['inner-power-index-'+indexPhase])}
 const disabled=busy||retry
 return <div className={styles.shell} data-inner-power-daybook>
 <header className={styles.hero}><Link href={'/'+lang+'/my-coach/programs'} prefetch={false}>{t.choose}</Link><h1>{course.title}</h1><p>{course.description}</p><p>{atlas.filter(r=>r?.status==='completed').length}/8 · {t.complete}{hasMore?' +':''}</p>
 <nav aria-label={t.practice}>{INNER_POWER_SESSIONS.map((s,i)=><button key={s.id} disabled={disabled} aria-pressed={index===i&&!showReports} onClick={()=>{setShowReports(false);reset(i)}}>{i+1}{atlas[i]?.status==='completed'?' ✓':''}</button>)}</nav>
 <button disabled={disabled} onClick={()=>setShowReports(v=>!v)}>{showReports?t.practice:t.reports}</button></header>
 {hasMore&&<button disabled={loadingAll||disabled} onClick={onLoadAll}>{loadingAll?t.loading:t.load}</button>}{loadError&&<p role="status">{t.error}</p>}
 <p>{course.note}</p><p>{t.privacy}</p>
 {!showReports?<section className={styles.panel}><h2>{t.practice} {index+1} · {p.title}</h2><p>{p.resource} · {p.minutes} min</p>
 {step===0?<><p>{t.consent}</p><Score label={t.before} value={before} onChange={setBefore} t={t} disabled={disabled}/><button disabled={disabled} onClick={()=>setStep(1)}>{t.start}</button></>:null}
 {step>=1&&step<=5?<><p>{step===1?p.prompt:step>=2&&step<=4?p.questions[step-2]:p.action}</p><button onClick={()=>setStep(step+1)}>{t.next}</button><button onClick={()=>{setStatus('stopped');setStep(6)}}>{t.stop}</button></>:null}
 {step===6?<><p role="status">{status==='stopped'?t.stopped:t.return}</p><Score label={t.after} value={after} onChange={setAfter} t={t} disabled={disabled||notice===t.saved}/>
 <label>{t.image}<textarea maxLength={1200} value={image} disabled={disabled||notice===t.saved} onChange={e=>setImage(e.target.value)}/></label>
 <label>{t.quality}<textarea maxLength={1200} value={quality} disabled={disabled||notice===t.saved} onChange={e=>setQuality(e.target.value)}/></label>
 <label>{t.action}<textarea maxLength={1200} value={action} disabled={disabled||notice===t.saved} onChange={e=>setAction(e.target.value)}/></label>
 <button disabled={busy||notice===t.saved} onClick={finish}>{t.save}</button></>:null}</section>:<section className={styles.panel} data-inner-power-reports><h2>{t.index}</h2><p>{t.indexNote}</p><p>{t.baseline}: {innerPowerIndex(baseline)===null?'—':innerPowerIndex(baseline)+'%'} · {t.final}: {innerPowerIndex(final)===null?'—':innerPowerIndex(final)+'%'}</p>
 <label>{t.index}<select disabled={disabled} value={indexPhase} onChange={e=>{setIndexPhase(e.target.value);setRatings(scores(e.target.value)||Array(8).fill(null));setNotice('')}}><option value="before">{t.baseline}</option><option value="after">{t.final}</option></select></label>
 {INNER_POWER_SESSIONS.map((s,i)=><Score key={s.id} label={s.resource[lang]} value={ratings[i]} disabled={disabled} t={t} onChange={v=>{setNotice('');setRatings(old=>old.map((x,j)=>j===i?v:x))}}/>)}
 <button disabled={busy||innerPowerIndex(ratings)===null||notice===t.saved} onClick={saveIndex}>{t.save}</button>
 <h2>{t.atlas}</h2>{atlas.map((r,i)=><article key={INNER_POWER_SESSIONS[i].id}><h3>{i+1}. {innerPowerPractice(lang,i).title}</h3>{r?<><p>{r.status==='completed'?t.done:t.partial} · {t.before}: {r.before??'—'} · {t.after}: {r.after??'—'}</p><p>{t.image}: {r.image||'—'}</p><p>{t.quality}: {r.quality||'—'}</p><p>{t.action}: {r.action||'—'}</p></>:<p>{t.empty}</p>}</article>)}<button onClick={()=>window.print()}>{t.print}</button></section>}
 <p role="status">{busy?t.loading:notice}</p></div>
}
