'use client'
import Link from 'next/link'
import {useEffect,useReducer,useRef} from 'react'
import {initialExpressPractice,moveExpressPractice} from '@/lib/coaching/express-relax-practice.mjs'
import styles from './express-session-practice.module.css'

const COPY={
 en:{course:'Express Anti-Stress',session:'Session',practice:'Practice',step:'Step',of:'of',back:'Back to Daybook',previous:'Previous',next:'Next',finish:'Finish practice',stop:'Stop practice',restart:'Start again',finished:'Practice finished',stopped:'Practice stopped',safety:'Go at your own pace. Keep your breathing natural and stop if anything feels uncomfortable.',done:'Take a moment to notice how you feel. This self-guided practice does not mark a coaching session complete.',pause:'You can rest or return whenever you wish.'},
 ru:{course:'Экспресс-антистресс',session:'Занятие',practice:'Практика',step:'Шаг',of:'из',back:'Вернуться в дневник',previous:'Назад',next:'Далее',finish:'Завершить практику',stop:'Остановить практику',restart:'Начать заново',finished:'Практика завершена',stopped:'Практика остановлена',safety:'Двигайтесь в удобном темпе. Дышите естественно. Если почувствуете дискомфорт, остановитесь.',done:'Заметьте, как вы себя чувствуете. Самостоятельная практика не отмечает сессию с коучем как завершённую.',pause:'Можно отдохнуть или вернуться к практике позже.'},
 es:{course:'Antiestrés exprés',session:'Sesión',practice:'Práctica',step:'Paso',of:'de',back:'Volver al diario',previous:'Anterior',next:'Siguiente',finish:'Terminar la práctica',stop:'Detener la práctica',restart:'Empezar de nuevo',finished:'Práctica terminada',stopped:'Práctica detenida',safety:'Ve a tu ritmo. Respira con naturalidad y detente si algo te resulta incómodo.',done:'Nota cómo te sientes. Esta práctica individual no marca una sesión con el coach como completada.',pause:'Puedes descansar o volver cuando quieras.'}
}
export default function ExpressSessionPractice({locale,practice}){
 const t=COPY[locale],total=practice.slides.length
 const [state,dispatch]=useReducer((current,action)=>moveExpressPractice(current,action,total),undefined,initialExpressPractice)
 const heading=useRef(null),first=useRef(true)
 useEffect(()=>{if(first.current){first.current=false;return}heading.current?.focus()},[state.index,state.phase])
 const active=state.phase==='active',last=state.index===total-1
 return <main className={styles.root} data-hh-design="holistic-light" data-express-session-practice={practice.coachId} data-practice-phase={state.phase}>
  <Link href={practice.returnHref} prefetch={false} className={styles.back}>← {t.back}</Link>
  <header className={styles.header}><p>{t.course} · {t.session} {practice.number} {t.of} {practice.totalSessions}</p><h1>{practice.title}</h1><p>{practice.description}</p></header>
  <section className={styles.card} aria-label={t.practice} data-practice-slide={active?state.index+1:undefined}>
   {active?<><div className={styles.progressLabel}><span>{t.step} {state.index+1} {t.of} {total}</span><progress max={total} value={state.index+1} aria-label={t.step}/></div>
    <h2 ref={heading} tabIndex={-1} className={styles.instruction}>{practice.slides[state.index].instruction}</h2>
    <p className={styles.note}>{t.safety}</p>
    <button type="button" className="hh-design-primary-action" data-practice-next onClick={()=>dispatch('next')}>{last?t.finish:t.next} →</button>
    <div className={styles.secondary}><button type="button" data-practice-previous disabled={state.index===0} onClick={()=>dispatch('previous')}>← {t.previous}</button><button type="button" data-practice-stop onClick={()=>dispatch('stop')}>{t.stop}</button></div></>:<>
    <h2 ref={heading} tabIndex={-1} className={styles.instruction}>{state.phase==='finished'?t.finished:t.stopped}</h2>
    <p className={styles.note} role="status">{state.phase==='finished'?t.done:t.pause}</p>
    <Link className="hh-design-primary-action" href={practice.returnHref} prefetch={false}>{t.back}</Link>
    <button type="button" className={styles.restart} data-practice-restart onClick={()=>dispatch('restart')}>{t.restart}</button>
   </>}
  </section>
 </main>
}
