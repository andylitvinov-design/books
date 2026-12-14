'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowLeft,ArrowRight,CheckCircle2,ClipboardList,BookOpen,MessageCircle,PlayCircle} from 'lucide-react'
import {SELF_DISCOVERY_LESSONS,discoveryPresentation,discoveryPersonalSessionHref,discoveryTestProgress,discoveryLocale,discoveryLessonTestKeys} from '@/lib/app/self-discovery-lessons.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './self-discovery.module.css'
const COPY={
 en:{session:'Lesson',tests:'Core questionnaires completed',intro:'Coach presentation',noVideo:'The topic video is not published yet. Read the coach’s introduction below.',read:'Read introduction',test:'Take the core questionnaire',retake:'Retake questionnaire',catalog:'Open authorised tests',unavailable:'This questionnaire is not available in your account language. Browse the authorised catalogue.',result:'My saved result',practice:'Lesson practice',question:'Reflection question',personal:'Request a personal session',support:'Have questions? Discuss the topic with a personal coach. Tests and reflections are not attached to your request.',previous:'Previous',next:'Next',reports:'My reports & development wheels',language:'Questionnaire language',lessonNote:'Self-reflection, not a clinical diagnosis.'},
 ru:{session:'Занятие',tests:'Основные тесты пройдены',intro:'Видеопрезентация коуча',noVideo:'Видео по этой теме пока не опубликовано. Ниже доступно текстовое обращение коуча.',read:'Прочитать обращение',test:'Пройти основной тест',retake:'Повторить тест',catalog:'Открыть доступные тесты',unavailable:'Тест недоступен на языке вашего кабинета. Откройте каталог разрешённых тестов.',result:'Мой сохранённый результат',practice:'Практика занятия',question:'Вопрос для размышления',personal:'Запросить личную сессию',support:'Есть вопросы? Обсудите тему с личным коучем. Результаты тестов и заметки не прикладываются к заявке.',previous:'Предыдущее',next:'Следующее',reports:'Мои отчёты и колёса развития',language:'Язык вопросов',lessonNote:'Саморефлексия, не клиническая диагностика.'},
 es:{session:'Lección',tests:'Cuestionarios principales completados',intro:'Presentación del coach',noVideo:'El vídeo de este tema aún no está publicado. Puedes leer la presentación.',read:'Leer presentación',test:'Hacer cuestionario principal',retake:'Repetir cuestionario',catalog:'Abrir pruebas autorizadas',unavailable:'El cuestionario no está disponible en el idioma de tu cuenta. Abre el catálogo autorizado.',result:'Mi resultado guardado',practice:'Práctica de la lección',question:'Pregunta de reflexión',personal:'Solicitar sesión personal',support:'¿Tienes preguntas? Explora el tema con un coach personal. No se adjuntan tus pruebas ni notas a la solicitud.',previous:'Anterior',next:'Siguiente',reports:'Mis informes y ruedas de desarrollo',language:'Idioma del cuestionario',lessonNote:'Autorreflexión, no diagnóstico clínico.'}
}
export default function SelfDiscoveryLesson({locale,lesson,free,verified,onChoose,onPractice,onTests,testPath,root,sourceQuery}){
 const lang=discoveryLocale(locale),t=COPY[lang]
 const [failedVideo,setFailedVideo]=useState(null)
 const progress=discoveryTestProgress(free,verified)
 const options=discoveryLessonTestKeys(lesson).map(key=>({key,entry:free.find(e=>e.key===key),result:verified.find(r=>r.definitionKey===key)})).filter(row=>row.entry)
 const extra=({en:{measure:'What this explores',alternative:'Alternative reflection',different:'Choose one. These instruments measure different things; their scores are not equivalent.',minutes:'min'},ru:{measure:'Что исследует тест',alternative:'Альтернативная саморефлексия',different:'Выберите один вариант. Инструменты измеряют разные вещи, их баллы неравнозначны.',minutes:'мин'},es:{measure:'Qué explora',alternative:'Reflexión alternativa',different:'Elige uno. Los instrumentos miden aspectos distintos; sus puntuaciones no son equivalentes.',minutes:'min'}})[lang]
 const src=lesson&&discoveryPresentation(lesson.id,lang)
 const coach=lesson&&getCoachPersona(lesson.coachId)
 const previous=lesson&&SELF_DISCOVERY_LESSONS[lesson.number-2],next=lesson&&SELF_DISCOVERY_LESSONS[lesson.number]
 return <section className={styles.panel+' '+styles.lessonPanel} data-self-discovery-route>
  <div className={styles.lessonProgress}><strong>{t.tests}: {progress.done.length}/{progress.total}</strong><progress aria-label={t.tests} max={progress.total} value={progress.done.length}/></div>
  <nav className={styles.lessonNav} aria-label={t.session}>{SELF_DISCOVERY_LESSONS.map(item=><button key={item.id} type="button" aria-pressed={lesson?.id===item.id} aria-label={t.session+' '+item.number+': '+item.title[lang]+(progress.done.includes(item.id)?' · '+t.tests:'')} onClick={()=>onChoose(item.id)}>{item.number}{progress.done.includes(item.id)&&<CheckCircle2 size={13} aria-hidden="true"/>}</button>)}</nav>
  {lesson&&<><div className={styles.banner}><small>{t.session} {lesson.number}/8 · {coach?localCoachText(coach.name,lang):''}</small><h2>{lesson.title[lang]}</h2><p>{lesson.intro[lang]}</p></div>
   <h3><PlayCircle size={20} aria-hidden="true"/> {t.intro}</h3>
   {src&&failedVideo!==src?<video className={styles.lessonVideo} key={src} controls playsInline preload="none" src={src} onError={()=>setFailedVideo(src)}/>:<p className={styles.note} role="status">{t.noVideo}</p>}
   <details className={styles.lessonTranscript} open={!src||failedVideo===src?true:undefined}><summary>{t.read}</summary><p>{lesson.script[lang]}</p></details>
   <div className={styles.lessonTasks}>
    <p><strong>{extra.measure}:</strong> {lesson.measure[lang]}</p>
    {lesson.alternative&&<p className={styles.note}>{extra.different}</p>}
    {options.length?options.map(({key,entry,result})=>{const alt=key!==lesson.testKey;const title=(alt?lesson.alternative.test:lesson.test)[lang];return <div key={key} className={styles.lessonTasks}>
     <Link className={styles.action} href={testPath(key)} prefetch={false}><ClipboardList size={20} aria-hidden="true"/><span>{alt?extra.alternative:result?t.retake:t.test} · {title}<small>{t.language}: {entry.definition?.instrumentLocale?.toUpperCase()} · {entry.durationMinutes} {extra.minutes}{result?' · ✓':''}</small></span></Link>
     {result&&<Link className={styles.action} href={root+'/results/'+encodeURIComponent(result.id)+'?'+sourceQuery} prefetch={false}>{t.result} · {title}<ArrowRight size={18} aria-hidden="true"/></Link>}
    </div>}):<><p className={styles.note}>{t.unavailable}</p><button type="button" className={styles.action} onClick={onTests}>{t.catalog}</button></>}
    <button className={styles.action} type="button" onClick={onPractice}><BookOpen size={20} aria-hidden="true"/>{t.practice}</button>
    <p><strong>{t.question}:</strong> {lesson.prompt[lang]}</p>
   </div>
   <aside className={styles.lessonSupport}><p>{t.support}</p><Link className={styles.action} href={discoveryPersonalSessionHref(lang,lesson.id)} prefetch={false}><MessageCircle size={19} aria-hidden="true"/>{t.personal}</Link></aside>
   <div className={styles.lessonPager}>{previous&&<button type="button" onClick={()=>onChoose(previous.id)}><ArrowLeft size={17} aria-hidden="true"/>{t.previous}</button>}{next?<button type="button" onClick={()=>onChoose(next.id)}>{t.next}<ArrowRight size={17} aria-hidden="true"/></button>:<a href="#my-discovery-reports">{t.reports}<ArrowRight size={17} aria-hidden="true"/></a>}</div>
   <p className={styles.note}>{t.lessonNote}</p>
  </>}
 </section>
}
