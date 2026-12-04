'use client'
import {useEffect,useRef,useState} from 'react'
import {expressRelaxLesson} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxScript} from '@/lib/coaching/express-relax-scripts.mjs'
import {progressJournalDraft} from '@/lib/app/personal-progress-events.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import styles from '../express-relax.module.css'
const COPY={
 en:{back:'Back to Daybook',practice:'Session practice',next:'Next',previous:'Previous',finish:'I completed this practice · Save',saving:'Saving…',saved:'Practice saved',error:'Save not confirmed. Retry the same record.',retry:'Retry save',unknown:'This practice is unavailable.',note:'Go at your own pace. You can stop at any time.',cancel:'Stop practice'},
 ru:{back:'Вернуться в дневник',practice:'Практика сессии',next:'Далее',previous:'Назад',finish:'Я выполнил(а) практику · Сохранить',saving:'Сохранение…',saved:'Практика сохранена',error:'Сохранение не подтверждено. Повторите ту же запись.',retry:'Повторить сохранение',unknown:'Практика недоступна.',note:'Выполняйте в удобном темпе. Можно остановиться в любой момент.',cancel:'Остановить практику'},
 es:{back:'Volver a la agenda',practice:'Práctica de sesión',next:'Siguiente',previous:'Anterior',finish:'He realizado la práctica · Guardar',saving:'Guardando…',saved:'Práctica guardada',error:'Guardado sin confirmar. Reintenta el mismo registro.',retry:'Reintentar guardado',unknown:'Esta práctica no está disponible.',note:'Ve a tu ritmo. Puedes detenerte en cualquier momento.',cancel:'Detener práctica'}
}
export default function ExpressSessionPractice({accountId,locale='en',coachId,onSaved}){
 const lang=COPY[locale]?locale:'en',t=COPY[lang],lesson=expressRelaxLesson(coachId)
 const [step,setStep]=useState(0),[status,setStatus]=useState('idle')
 const ctxRef=useRef(null),pending=useRef(null),busy=useRef(false)
 const slides=lesson?expressRelaxScript(coachId,lang):[]
 const back='/'+lang+'/my-page#daybook'
 useEffect(()=>{
  if(!accountId||!lesson)return
  const c=new AbortController(),ctx={accountId,c,saver:createJournalSaver((path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:c.signal}),accountId)}
  ctxRef.current=ctx;pending.current=null;busy.current=false
  return()=>{c.abort();ctx.saver.discard();if(ctxRef.current===ctx)ctxRef.current=null}
 },[accountId,lesson])
 async function save(){
  const ctx=ctxRef.current
  if(!ctx||ctx.accountId!==accountId||busy.current||!lesson||step!==slides.length-1||status==='saved')return
  busy.current=true;setStatus('saving')
  try{
   if(!pending.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    pending.current=progressJournalDraft({type:'practice',coachId,minutes:null,usefulness:null},{id:crypto.randomUUID(),goalId:null,locale:lang,timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   const entry=await ctx.saver.save(pending.current)
   if(ctxRef.current!==ctx||ctx.c.signal.aborted)return
   pending.current=null;setStatus('saved');onSaved?.(entry)
  }catch{if(ctxRef.current===ctx&&!ctx.c.signal.aborted)setStatus('error')}
  finally{if(ctxRef.current===ctx)busy.current=false}
 }
 if(!accountId||!lesson||!slides.length)return <section className={styles.root}><a className={styles.back} href={back}>← {t.back}</a><p role="status">{t.unknown}</p></section>
 const locked=status==='saving'||status==='error'
 return <section className={styles.root} data-express-session-practice>
  <a className={styles.back} href={back}>← {t.back}</a>
  <header className={styles.hero}><h1>{lesson.title[lang]}</h1><p>{t.practice}</p></header>
  {status==='saved'?<section className={styles.comparison}><h2 role="status">✓ {t.saved}</h2><a className={styles.action} href={back}>{t.back}</a></section>:<section className={styles.comparison}>
   <p>{t.note}</p><progress value={step+1} max={slides.length} aria-label={t.practice}/>
   <h2>{step+1} / {slides.length}</h2><p style={{fontSize:'1.2rem',lineHeight:1.6,minHeight:'8rem'}}>{slides[step]}</p>
   <div style={{display:'grid',gap:10}}>
    {step>0&&<button type="button" disabled={locked} onClick={()=>setStep(v=>v-1)}>{t.previous}</button>}
    {step<slides.length-1?<button className={styles.action} type="button" disabled={locked} onClick={()=>setStep(v=>v+1)}>{t.next}</button>:<button className={styles.action} type="button" disabled={status==='saving'} onClick={()=>void save()}>{status==='saving'?t.saving:status==='error'?t.retry:t.finish}</button>}
    {status==='error'&&<p role="alert">{t.error}</p>}
    {!locked&&<a href={back}>{t.cancel}</a>}
   </div>
  </section>}
 </section>
}
