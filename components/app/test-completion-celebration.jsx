'use client'
import {useEffect,useId,useRef} from 'react'
import {ArrowRight,Check,Info,Leaf,Sparkles} from 'lucide-react'
import {remainingLessonTests} from '@/lib/app/test-completion-celebration.mjs'
import styles from './test-completion-celebration.module.css'

const COPY={
 ru:{title:'Поздравляем!',done:'Тест пройден',answers:(n)=>'Вы ответили на '+n+' из '+n+' вопросов',progress:'Вопросы пройдены',what:'Что дальше?',lesson:'Общие результаты и интерпретация будут представлены в конце занятия.',course:'Сохраните результат, чтобы продолжить программу.',single:'Сохраните ответы, чтобы открыть свои результаты.',saved:'Ваш результат сохранён. Вы можете посмотреть его сейчас.',savedLesson:'Результат сохранён. Общая интерпретация — в конце занятия.',remaining:'До итоговых результатов осталось',complete:'Все тесты занятия пройдены',next:'Продолжить',results:'К результатам',loading:'Продолжаем…',error:'Результат сохранён. Не удалось открыть следующий шаг. Попробуйте ещё раз.'},
 en:{title:'Congratulations!',done:'Test completed',answers:(n)=>'You answered '+n+' of '+n+' questions',progress:'Questions completed',what:'What’s next?',lesson:'Your combined results and interpretation will appear at the end of this lesson.',course:'Save your result to continue the programme.',single:'Save your answers to view your results.',saved:'Your result is saved and ready to view.',savedLesson:'Your result is saved. The combined interpretation comes at the end of this lesson.',remaining:'Remaining before the full results',complete:'All lesson tests completed',next:'Continue',results:'View results',loading:'Continuing…',error:'Your result is saved. The next step could not open. Please try again.'},
 es:{title:'¡Felicidades!',done:'Prueba completada',answers:(n)=>'Has respondido '+n+' de '+n+' preguntas',progress:'Preguntas completadas',what:'¿Qué sigue?',lesson:'Los resultados conjuntos y la interpretación aparecerán al final de la lección.',course:'Guarda tu resultado para continuar el programa.',single:'Guarda tus respuestas para ver tus resultados.',saved:'Tu resultado está guardado y listo para consultar.',savedLesson:'Resultado guardado. La interpretación conjunta se mostrará al final de la lección.',remaining:'Para los resultados completos faltan',complete:'Todas las pruebas de la lección completadas',next:'Continuar',results:'Ver resultados',loading:'Continuando…',error:'Tu resultado está guardado. No se pudo abrir el siguiente paso. Inténtalo de nuevo.'}
}

export default function TestCompletionCelebration({locale='en',testTitle,questionCount,lessonProgress,lesson=false,course=false,saved=true,inline=false,focusOnMount=!inline,busy=false,error=false,onContinue}){
 const t=COPY[locale]||COPY.en
 const heading=useRef(null)
 const uid=useId().replace(/:/g,'')
 const sun=uid+'-sun'
 const gold=uid+'-gold'
 const remaining=remainingLessonTests(lessonProgress)
 const inLesson=lesson||remaining!==null
 const remainingText=remaining===null?'':locale==='ru'?remaining+' '+({one:'тест',few:'теста',many:'тестов',other:'тестов'}[new Intl.PluralRules('ru').select(remaining)]):locale==='es'?remaining+(remaining===1?' prueba':' pruebas'):remaining+(remaining===1?' test':' tests')
 useEffect(()=>{if(focusOnMount){heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'nearest'})}},[focusOnMount])
 return <section className={styles.screen} data-v14-test-completion data-test-completion-state={saved?'saved':'answers-complete'} data-inline={inline?'true':undefined} aria-labelledby={uid+'-heading'}>
  <div className={styles.hero}>
   <svg className={styles.art} viewBox="0 0 400 175" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id={sun}><stop stopColor="#fffdf0"/><stop offset=".75" stopColor="#f9dc93"/><stop offset="1" stopColor="#f2ca71" stopOpacity=".22"/></radialGradient><linearGradient id={gold} x1="0" y1="1" x2="1" y2="0"><stop stopColor="#a87826"/><stop offset=".55" stopColor="#e5ba58"/><stop offset="1" stopColor="#f9d88b"/></linearGradient></defs>
    <circle cx="200" cy="107" r="91" fill={'url(#'+sun+')'}/>
    {Array.from({length:17},(_,i)=>{const a=Math.PI*(.06+i*.055);return <line key={i} x1={200+70*Math.cos(a)} y1={107-70*Math.sin(a)} x2={200+96*Math.cos(a)} y2={107-96*Math.sin(a)} stroke="#dcb157" strokeWidth=".85" opacity=".8"/>})}
    <path d="M0 91Q69 45 147 98T293 83T400 88V175H0Z" fill="#eac99a" opacity=".55"/>
    <path d="M0 113Q72 74 140 116T284 103T400 109V175H0Z" fill="#96ae86" opacity=".54"/>
    <path d="M0 139Q88 108 167 148T310 132T400 135V175H0Z" fill="#f8e8cb" opacity=".91"/>
    <path d="M-7 38Q46 68 66 135M407 38Q354 68 334 135" stroke="#657e47" strokeWidth="2" fill="none"/>
    <g fill="#84985c" stroke="#607744" strokeWidth=".6">
     <path d="M17 58Q3 27 35 31Q41 48 17 58ZM27 69Q52 31 73 49Q60 76 27 69ZM44 92Q17 91 11 68Q39 64 44 92ZM54 109Q72 77 92 93Q78 116 54 109ZM383 58Q397 27 365 31Q359 48 383 58ZM373 69Q348 31 327 49Q340 76 373 69ZM356 92Q383 91 389 68Q361 64 356 92ZM346 109Q328 77 308 93Q322 116 346 109Z"/>
    </g>
    {[{x:29,y:62},{x:59,y:105},{x:371,y:62},{x:341,y:105}].map(({x,y})=><g key={x} transform={'translate('+x+' '+y+')'} fill="#fff5dc" stroke="#dac18b" strokeWidth=".7">{[0,72,144,216,288].map(a=><ellipse key={a} cx="0" cy="-7" rx="4.3" ry="7.5" transform={'rotate('+a+')'}/>)}<circle r="3.5" fill="#d7ac54"/></g>)}
    <g fill={'url(#'+gold+')'}><path d="M194 139Q150 131 143 84Q145 119 194 139M206 139Q250 131 257 84Q255 119 206 139"/>{[0,1,2,3,4,5].map(i=>{const y=86+i*8,x=144+i*i*.9;return <g key={i}><ellipse cx={x-4} cy={y} rx="3.1" ry="8" transform={'rotate(-39 '+(x-4)+' '+y+')'}/><ellipse cx={x+5} cy={y-3} rx="3.1" ry="8" transform={'rotate(39 '+(x+5)+' '+(y-3)+')'}/><ellipse cx={404-x} cy={y} rx="3.1" ry="8" transform={'rotate(39 '+(404-x)+' '+y+')'}/><ellipse cx={395-x} cy={y-3} rx="3.1" ry="8" transform={'rotate(-39 '+(395-x)+' '+(y-3)+')'}/></g>})}</g>
    <path d="M200 28L203 39L214 42L203 45L200 56L197 45L186 42L197 39Z" fill="#d3a044"/>
   </svg>
   <div className={styles.medal}><Check aria-hidden="true" strokeWidth={3.3}/></div>
   <h1 id={uid+'-heading'} ref={heading} tabIndex={-1}>{t.title}</h1>
   <p className={styles.done}>{t.done}</p>
  </div>
  <div className={styles.content}>
   <div className={styles.summary}>
    <div className={styles.testRow}><span className={styles.leaf}><Leaf aria-hidden="true"/></span><div>{testTitle&&<strong className={styles.testTitle}>{testTitle}</strong>}<p>{t.answers(questionCount)}</p></div></div>
    <div className={styles.progressRow}><progress aria-label={t.progress} value={questionCount} max={questionCount||1}/><strong>100%</strong></div>
   </div>
   <div className={styles.explain}><Info aria-hidden="true"/><div><h2>{t.what}</h2><p>{inLesson?(saved?t.savedLesson:t.lesson):course?t.course:saved?t.saved:t.single}</p></div></div>
   {remaining!==null&&<div className={styles.remaining}><Sparkles aria-hidden="true"/><div>{remaining===0?t.complete:<>{t.remaining}<strong>{remainingText}</strong></>}</div></div>}
  </div>
  {onContinue&&<footer className={styles.footer}>{error&&<p role="alert">{t.error}</p>}<button type="button" disabled={busy} onClick={onContinue}>{busy?t.loading:inLesson||course?t.next:t.results}<ArrowRight aria-hidden="true"/></button></footer>}
 </section>
}
