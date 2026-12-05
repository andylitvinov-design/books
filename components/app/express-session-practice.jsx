'use client'
import Link from 'next/link'
import {useEffect,useReducer,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {progressJournalDraft} from '@/lib/app/personal-progress-events.mjs'
import {expressSessionPractice,initialExpressPractice,moveExpressPractice,createExpressPracticeTimer} from '@/lib/coaching/express-relax-practice.mjs'
import styles from './express-session-practice.module.css'

const COPY={
 en:{course:'Express Anti-Stress',session:'Session',practice:'Practice',step:'Step',of:'of',back:'Back to Daybook',previous:'Previous',next:'Next',finish:'Finish practice',stop:'Stop practice',restart:'Start again',finished:'Practice finished',stopped:'Practice stopped',safety:'Go at your own pace. Keep your breathing natural and stop if anything feels uncomfortable.',done:'Take a moment to notice how you feel. This self-guided practice does not mark a coaching session complete.',pause:'You can rest or return whenever you wish.'},
 ru:{course:'Экспресс-антистресс',session:'Занятие',practice:'Практика',step:'Шаг',of:'из',back:'Вернуться в дневник',previous:'Назад',next:'Далее',finish:'Завершить практику',stop:'Остановить практику',restart:'Начать заново',finished:'Практика завершена',stopped:'Практика остановлена',safety:'Двигайтесь в удобном темпе. Дышите естественно. Если почувствуете дискомфорт, остановитесь.',done:'Заметьте, как вы себя чувствуете. Самостоятельная практика не отмечает сессию с коучем как завершённую.',pause:'Можно отдохнуть или вернуться к практике позже.'},
 es:{course:'Antiestrés exprés',session:'Sesión',practice:'Práctica',step:'Paso',of:'de',back:'Volver al diario',previous:'Anterior',next:'Siguiente',finish:'Terminar la práctica',stop:'Detener la práctica',restart:'Empezar de nuevo',finished:'Práctica terminada',stopped:'Práctica detenida',safety:'Ve a tu ritmo. Respira con naturalidad y detente si algo te resulta incómodo.',done:'Nota cómo te sientes. Esta práctica individual no marca una sesión con el coach como completada.',pause:'Puedes descansar o volver cuando quieras.'}
}
const TIMER={
 en:{optional:'Optional rest timer',start:'Rest for a minute',pause:'Pause timer',resume:'Resume timer',ready:'Continue whenever you wish.',duration:'About 1 minute',rating:'How useful was this practice? (optional)',notRated:'Not rated',total:'3 exercises · about 3 minutes'},
 ru:{optional:'Таймер отдыха по желанию',start:'Минута отдыха',pause:'Пауза таймера',resume:'Продолжить таймер',ready:'Продолжайте, когда вам удобно.',duration:'Около 1 минуты',rating:'Насколько полезна была практика? (необязательно)',notRated:'Без оценки',total:'3 упражнения · около 3 минут'},
 es:{optional:'Temporizador opcional',start:'Un minuto de descanso',pause:'Pausar temporizador',resume:'Reanudar temporizador',ready:'Continúa cuando quieras.',duration:'Aproximadamente 1 minuto',rating:'¿Qué utilidad tuvo la práctica? (opcional)',notRated:'Sin valoración',total:'3 ejercicios · unos 3 minutos'}
}
function PracticeTimer({seconds,lang}){
 const t=TIMER[lang],timer=useRef(null)
 if(!timer.current)timer.current=createExpressPracticeTimer(seconds)
 const [clock,setClock]=useState(()=>timer.current.snapshot())
 useEffect(()=>{
  if(!clock.running)return
  const tick=setInterval(()=>setClock(timer.current.sample()),250)
  return()=>clearInterval(tick)
 },[clock.running])
 useEffect(()=>{
  const pause=()=>setClock(timer.current.pause())
  const visibility=()=>{if(document.visibilityState!=='visible')pause()}
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pause)
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pause);timer.current.pause()}
 },[])
 const toggle=()=>setClock(clock.running?timer.current.pause():timer.current.start())
 return <div className={styles.timer} data-practice-timer data-running={String(clock.running)}>
  <span>{t.optional}</span><div className={styles.timerRow}><strong aria-label={t.optional}>{Math.floor(clock.remaining/60)}:{String(clock.remaining%60).padStart(2,'0')}</strong>
   {!clock.done&&<button type="button" data-practice-timer-action onClick={toggle}>{clock.running?t.pause:clock.remaining===seconds?t.start:t.resume}</button>}</div>
  {clock.done&&<small role="status">{t.ready}</small>}
 </div>
}
const SAVE={
 en:{save:'Save completed practice',saving:'Saving and checking…',saved:'Practice saved in your profile',error:'Save not confirmed. Retry the same record.',retry:'Retry save',unknown:'Practice unavailable.'},
 ru:{save:'Сохранить выполненную практику',saving:'Сохраняем и проверяем…',saved:'Практика сохранена в профиле',error:'Сохранение не подтверждено. Повторите ту же запись.',retry:'Повторить сохранение',unknown:'Практика недоступна.'},
 es:{save:'Guardar práctica realizada',saving:'Guardando y comprobando…',saved:'Práctica guardada en tu perfil',error:'Guardado sin confirmar. Reintenta el mismo registro.',retry:'Reintentar guardado',unknown:'Práctica no disponible.'}
}
export default function ExpressSessionPractice({accountId,locale,coachId,onSaved}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],copy=SAVE[lang],practice=expressSessionPractice(lang,coachId),total=practice?.slides.length||0
 const back='/'+lang+'/my-page#daybook'
 const [state,dispatch]=useReducer((current,action)=>moveExpressPractice(current,action,total),undefined,initialExpressPractice)
 const [status,setStatus]=useState('idle'),[usefulness,setUsefulness]=useState(''),ctxRef=useRef(null),pending=useRef(null),busy=useRef(false)
 useEffect(()=>{
  if(!accountId||!practice)return
  const c=new AbortController(),ctx={accountId,c,saver:createJournalSaver((path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:c.signal}),accountId)}
  ctxRef.current=ctx;pending.current=null;busy.current=false
  return()=>{c.abort();ctx.saver.discard();if(ctxRef.current===ctx)ctxRef.current=null}
 },[accountId,coachId,lang])
 async function save(){
  const ctx=ctxRef.current
  if(!ctx||ctx.accountId!==accountId||busy.current||!practice||state.phase!=='finished'||status==='saved')return
  busy.current=true;setStatus('saving')
  try{
   if(!pending.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    pending.current=progressJournalDraft({type:'practice',coachId,practiceEdition:practice.edition,minutes:null,usefulness:usefulness===''?null:Number(usefulness)},{id:crypto.randomUUID(),goalId:null,locale:lang,timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   const entry=await ctx.saver.save(pending.current)
   if(ctxRef.current!==ctx||ctx.c.signal.aborted)return
   pending.current=null;setStatus('saved');onSaved?.(entry)
  }catch{if(ctxRef.current===ctx&&!ctx.c.signal.aborted)setStatus('error')}
  finally{if(ctxRef.current===ctx)busy.current=false}
 }
 function restart(){
  if(busy.current||status==='saving'||status==='error')return
  pending.current=null;setUsefulness('');setStatus('idle');dispatch('restart')
 }
 const heading=useRef(null),first=useRef(true)
 useEffect(()=>{if(first.current){first.current=false;return}heading.current?.focus()},[state.index,state.phase])
 const active=state.phase==='active',last=state.index===total-1
 if(!accountId||!practice)return <section className={styles.root}><Link href={back}>{t.back}</Link><p role="status">{copy.unknown}</p></section>
 return <section className={styles.root} data-hh-design="holistic-light" data-express-session-practice={practice.coachId} data-practice-edition={practice.edition} data-practice-phase={state.phase}>
  <Link href={back} prefetch={false} className={styles.back}>← {t.back}</Link>
  <header className={styles.header}><p>{t.course} · {t.session} {practice.number} {t.of} {practice.totalSessions}</p><h1>{practice.title}</h1><p>{practice.description}</p><p className={styles.duration}>{TIMER[lang].total}</p></header>
  <section className={styles.card} aria-label={t.practice} data-practice-slide={active?state.index+1:undefined}>
   {active?<><div className={styles.progressLabel}><span>{t.step} {state.index+1} {t.of} {total}</span><progress max={total} value={state.index+1} aria-label={t.step}/></div>
    <div className={styles.exercise} data-practice-exercise={practice.slides[state.index].id}><small>{TIMER[lang].duration}</small><h2 ref={heading} tabIndex={-1}>{practice.slides[state.index].title}</h2><p className={styles.instruction}>{practice.slides[state.index].instruction}</p></div>
    <PracticeTimer key={practice.slides[state.index].id} seconds={practice.slides[state.index].seconds} lang={lang}/>
    <p className={styles.note}>{t.safety}</p>
    <button type="button" className="hh-design-primary-action" data-practice-next onClick={()=>dispatch('next')}>{last?t.finish:t.next} →</button>
    <div className={styles.secondary}><button type="button" data-practice-previous disabled={state.index===0} onClick={()=>dispatch('previous')}>← {t.previous}</button><button type="button" data-practice-stop onClick={()=>dispatch('stop')}>{t.stop}</button></div></>:<>
    <h2 ref={heading} tabIndex={-1} className={styles.instruction}>{state.phase==='finished'?t.finished:t.stopped}</h2>
    <p className={styles.note} role="status">{state.phase==='finished'?t.done:t.pause}</p>
    {state.phase==='finished'&&status!=='saved'&&<label className={styles.rating}>{TIMER[lang].rating}<select data-practice-usefulness value={usefulness} disabled={status!=='idle'} onChange={e=>setUsefulness(e.target.value)}><option value="">{TIMER[lang].notRated}</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}/10</option>)}</select></label>}
    {state.phase==='finished'&&status!=='saved'?<button type="button" className="hh-design-primary-action" data-practice-save disabled={status==='saving'} onClick={()=>void save()}>{status==='saving'?copy.saving:status==='error'?copy.retry:copy.save}</button>:<Link className="hh-design-primary-action" href={back} prefetch={false}>{t.back}</Link>}
    {status==='error'&&<p role="alert">{copy.error}</p>}{status==='saved'&&<p role="status" data-practice-saved>{copy.saved}</p>}
    <button type="button" className={styles.restart} data-practice-restart disabled={status==='saving'||status==='error'} onClick={restart}>{t.restart}</button>
   </>}
  </section>
 </section>
}
