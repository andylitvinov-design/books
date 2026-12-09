'use client'
import {useEffect,useRef} from 'react'
import {ArrowRight,BarChart3,CheckCircle2,ClipboardList,Flower2,Timer} from 'lucide-react'
import {celebrationElapsed} from '@/lib/app/test-completion-celebration.mjs'
import styles from './test-completion-celebration.module.css'

const COPY={
 ru:{title:'Поздравляю!',done:'Тест завершён!',note:'Вы сделали ещё один шаг к лучшему пониманию себя.',time:'Время с начала',questions:'Вопросов',progress:'Тесты сессии',next:'Продолжить программу',loading:'Продолжаем…',error:'Результат сохранён. Не удалось открыть следующий шаг. Попробуйте ещё раз.'},
 en:{title:'Congratulations!',done:'Test completed!',note:'You’ve taken another step towards understanding yourself.',time:'Elapsed time',questions:'Questions',progress:'Session tests',next:'Continue programme',loading:'Continuing…',error:'Your result is saved. The next step could not open. Please try again.'},
 es:{title:'¡Felicidades!',done:'¡Prueba completada!',note:'Has dado otro paso para conocerte mejor.',time:'Tiempo transcurrido',questions:'Preguntas',progress:'Pruebas de la sesión',next:'Continuar programa',loading:'Continuando…',error:'Tu resultado está guardado. No se pudo abrir el siguiente paso. Inténtalo de nuevo.'}
}
export default function TestCompletionCelebration({locale,questionCount,startedAt,finishedAt,lessonProgress,busy,error,onContinue}){
 const t=COPY[locale]||COPY.en
 const heading=useRef(null)
 useEffect(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'nearest'})},[])
 const elapsed=celebrationElapsed(startedAt,finishedAt)
 return <section className={styles.screen} data-v14-test-completion>
  <header className={styles.brand}><Flower2 aria-hidden="true"/><span>Holistic House</span></header>
  <div className={styles.content}>
   <svg className={styles.art} viewBox="0 0 360 210" aria-hidden="true">
    <defs><radialGradient id="hh-complete-sun"><stop stopColor="#fff9d9"/><stop offset="1" stopColor="#f2c45d"/></radialGradient><linearGradient id="hh-complete-petal" x1="0" y1="1" x2=".6" y2="0"><stop stopColor="#fff4ba"/><stop offset="1" stopColor="#e9a92d"/></linearGradient></defs>
    <path d="M0 155Q60 95 130 149T260 143T360 142V210H0Z" fill="#eee4b8" opacity=".65"/>
    <path d="M0 180Q85 130 150 170T290 159T360 163V210H0Z" fill="#c5d2aa" opacity=".8"/>
    <circle cx="180" cy="100" r="56" fill="url(#hh-complete-sun)"/>
    {Array.from({length:9},(_,i)=>{const a=Math.PI*(.1+i*.1);return <line key={i} x1={180+68*Math.cos(a)} y1={100-68*Math.sin(a)} x2={180+84*Math.cos(a)} y2={100-84*Math.sin(a)} stroke="#e6b74e" strokeWidth="2.5" strokeLinecap="round"/>})}
    <path d="M236 172Q276 135 311 65M270 126Q254 108 267 86Q284 105 270 126M289 102Q305 72 329 69Q323 99 289 102M264 136Q298 110 323 125Q294 149 264 136" fill="#79975c" stroke="#79975c" strokeWidth="3" strokeLinejoin="round"/>
    <ellipse cx="180" cy="180" rx="83" ry="9" fill="#a0b28b" opacity=".55"/>
    <g fill="url(#hh-complete-petal)" stroke="#ffefb3" strokeWidth="1.4">
     <path d="M180 178Q119 190 95 146Q145 135 180 178Z"/><path d="M180 178Q241 190 265 146Q215 135 180 178Z"/>
     <path d="M180 178Q124 159 133 111Q168 126 180 178Z"/><path d="M180 178Q236 159 227 111Q192 126 180 178Z"/>
     <path d="M180 177Q134 137 180 87Q226 137 180 177Z"/>
    </g><circle cx="180" cy="166" r="13" fill="#fff8dc"/>
   </svg>
   <h1 ref={heading} tabIndex={-1}>{t.title}</h1>
   <p className={styles.done}><CheckCircle2 aria-hidden="true"/>{t.done}</p>
   <p className={styles.note}>{t.note}</p>
   <div className={styles.stats}>
    {elapsed!==null&&<div><Timer aria-hidden="true"/><span>{t.time}</span><strong>{elapsed}</strong></div>}
    <div><ClipboardList aria-hidden="true"/><span>{t.questions}</span><strong>{questionCount}/{questionCount}</strong></div>
    {lessonProgress?.total>0&&<div><BarChart3 aria-hidden="true"/><span>{t.progress}</span><strong>{lessonProgress.done}/{lessonProgress.total}</strong><progress aria-label={t.progress} max={lessonProgress.total} value={lessonProgress.done}/></div>}
   </div>
  </div>
  <footer className={styles.footer}>{error&&<p role="alert">{t.error}</p>}<button type="button" disabled={busy} onClick={onContinue}>{busy?t.loading:t.next}<ArrowRight aria-hidden="true"/></button></footer>
 </section>
}
