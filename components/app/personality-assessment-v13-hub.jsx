'use client'
import {useMemo,useState} from 'react'
import {HeartPulse,HeartHandshake,Flower2,Compass,ChevronDown,ArrowLeft,BookOpen,BarChart3,Headphones} from 'lucide-react'
import golden from './personality-v13-golden.module.css'
import Link from 'next/link'
import {buildExplorerEntries} from '@/lib/assessments/test-explorer'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from '@/lib/app/personality-assessment-v13.mjs'
import {v13LibraryHref,v13OwnedHistory,v13RetakeHref,v13SourceQuery} from '@/lib/app/personality-v13-journey.mjs'
import {TestDynamics} from './test-dynamics'
import styles from './self-discovery.module.css'
const copy={
 ru:{title:'Моё самопознание',intro:'4 модуля · 16 занятий. Здесь можно открыть уже доступные методики библиотеки и посмотреть сохранённые личные измерения. Остальные методики V13.1 проходят проверку.',legacy:'Действующий курс V8',signin:'Войдите, чтобы открыть тесты и личные результаты.',loading:'Загружаем ваш кабинет…',error:'Не удалось подтвердить загрузку.',retry:'Повторить',lesson:'Занятие',items:'вопросов',min:'мин',open:'Открыть тест',pending:'Ожидает проверки или регистрации',unavailable:'Пока недоступно в бесплатном курсе',report:'Отчёт модуля: личная история тестов',note:'Здесь учитываются результаты той же методики из всей вашей личной истории, а не факт завершения занятия. Тесты с неподтверждёнными версиями и различными языками не объединяются. Это самооценка, не диагноз.',wellbeing:'Практическое занятие 1 · Моё самочувствие',source:'Язык оригинального опросника',no:'Пока нет подтверждённых результатов',all:'Вся история тестов',unvalidated:'Перевод HH, самостоятельная валидация не подтверждена.'},
 en:{title:'My self-discovery',intro:'4 modules · 16 lessons. Open currently available library questionnaires and review saved personal measurements. The other V13.1 instruments are under review.',legacy:'Current V8 course',signin:'Sign in to open tests and your personal results.',loading:'Opening your account…',error:'Loading could not be confirmed.',retry:'Retry',lesson:'Lesson',items:'items',min:'min',open:'Open test',pending:'Pending review or registration',unavailable:'Not currently available in the free course',report:'Module report: personal test history',note:'Matching results from your entire private test history are shown, not proof of lesson completion. Unverified or different-language versions are not combined. Self-assessment, not a diagnosis.',wellbeing:'Lesson 1 · My wellbeing',source:'Questionnaire language',no:'No verified results yet',all:'Full test history',unvalidated:'HH translation, not independently validated.'},
 es:{title:'Mi autoconocimiento',intro:'4 módulos · 16 lecciones. Abre los cuestionarios disponibles de la biblioteca y consulta tus mediciones personales guardadas. Las otras pruebas V13.1 están en revisión.',legacy:'Curso V8 disponible',signin:'Inicia sesión para abrir las pruebas y tus resultados.',loading:'Abriendo tu cuenta…',error:'No se confirmó la carga.',retry:'Reintentar',lesson:'Lección',items:'preguntas',min:'min',open:'Abrir prueba',pending:'Pendiente de revisión o registro',unavailable:'No disponible por ahora en el curso gratuito',report:'Informe del módulo: historial personal',note:'Se muestran los resultados compatibles de todo tu historial privado, no la finalización de una lección. No se combinan versiones no verificadas ni idiomas distintos. Autoevaluación, no diagnóstico.',wellbeing:'Lección 1 · Mi bienestar',source:'Idioma del cuestionario',no:'Aún no hay resultados verificados',all:'Historial completo',unvalidated:'Traducción HH, sin validación independiente.'}
}
const visual={
 ru:['Описание курса','4 модуля · 16 занятий · Бесплатно','Модуль','занятия','Ваш путь самопознания','Выберите модуль, занятие и доступную практику.','Текст или аудио','Мои результаты','О методиках и версиях','Начать занятие','Доступные тесты'],
 en:['Course description','4 modules · 16 lessons · Free','Module','lessons','Your self-discovery journey','Choose a module, a lesson and an available practice.','Text or audio','My results','About instruments and versions','Start lesson','Available tests'],
 es:['Descripción del curso','4 módulos · 16 lecciones · Gratis','Módulo','lecciones','Tu camino de autoconocimiento','Elige un módulo, una lección y una práctica disponible.','Texto o audio','Mis resultados','Sobre pruebas y versiones','Empezar lección','Pruebas disponibles']
}
const icons=[HeartPulse,HeartHandshake,Flower2,Compass]
export default function PersonalityAssessmentV13Hub({locale='en',state,onRetry,signIn}){
 const t=copy[locale]||copy.en, ready=state.phase==='ready'&&Boolean(state.id)
 const v=visual[locale]||visual.en
 const [selectedModule,setSelectedModule]=useState(0)
 const entries=useMemo(()=>ready?{en:buildExplorerEntries({locale:'en',audience:'account'}),ru:buildExplorerEntries({locale:'ru',audience:'account'})}:{},[ready])
 const retake=id=>v13RetakeHref(id,locale,entries)
 return <main className={styles.page+' '+golden.page} data-cabinet-theme="daybook" data-personality-assessment-v13-hub>
  <Link className={golden.back} href={'/'+locale+'/my-coach/programs/personality-assessment'} prefetch={false}><ArrowLeft size={20} aria-hidden="true"/>{v[0]}</Link>
  <header className={styles.hero+' '+golden.hero}><h1>{t.title}</h1><p>{v[1]}</p></header>
  <nav className={golden.modules} aria-label={v[2]}>{modules.map((m,i)=>{const Icon=icons[i];return <button type="button" key={m.id} aria-pressed={selectedModule===i} aria-label={v[2]+' '+(i+1)+': '+m.title[locale]} onClick={()=>setSelectedModule(i)}><span>{v[2]}</span><strong>{i+1}</strong><span>{m.lessons.length} {v[3]}</span><Icon size={16} aria-hidden="true"/></button>})}</nav>
  {!ready&&<section className={styles.panel}>
   {!ready&&<p role={state.phase==='error'?'alert':'status'}>{state.phase==='error'?t.error:state.phase==='guest'?t.signin:t.loading}</p>}
   {state.phase==='guest'&&signIn}{state.phase==='error'&&<button type="button" className={styles.action} onClick={onRetry}>{t.retry}</button>}
  </section>}
  {modules.map((m,mi)=>{
   const slots=m.lessons.flatMap(l=>l.tests)
   const history=ready?v13OwnedHistory(slots,state.results,state.id,verifiedHistoryResult):[]
   return <section className={golden.module} key={m.id} data-v13-module={mi+1} hidden={selectedModule!==mi}>
    <header className={golden.moduleHero}><small>{v[2]} {mi+1} / {modules.length}</small><h2>{m.title[locale]}</h2><span>{m.lessons.length} {v[3]}</span></header>
    <section className={styles.panel+' '+golden.lessonPanel}><h2>{v[4]}</h2><p>{v[5]}</p><div className={golden.features}><span><BookOpen size={20} aria-hidden="true"/>{v[10]}</span><span><Headphones size={20} aria-hidden="true"/>{v[6]}</span><span><BarChart3 size={20} aria-hidden="true"/>{v[7]}</span></div>
    {m.lessons.map((l,li)=><details key={l.id} data-v13-lesson={mi*4+li+1} className={golden.lesson}><summary className={golden.lessonSummary}><span className={golden.number}>{mi*4+li+1}</span><span><small>{t.lesson} {mi*4+li+1}</small><strong>{l.title[locale]}</strong></span><ChevronDown size={20} aria-hidden="true"/></summary>
     {mi===0&&li===0&&locale==='ru'&&<Link className={golden.primary} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>{v[9]} →</Link>}
     <ul className={styles.catalog}>{l.tests.map(s=><li key={s.slotId}><div><strong>{s.name}</strong><small>{s.scales[locale]} · {s.expectedQuestionCount} {t.items} · {s.min}–{s.max} {t.min}</small>
      {s.pins.length===0||s.registryStatus!=='registered-reference'?<small>{t.pending}</small>:ready?s.pins.map(p=>{
       const href=v13LibraryHref(s,p,locale,entries[p.locale]||[])
       return <div key={p.id}><small>{t.source}: {p.locale.toUpperCase()}{p.translationVersion.includes('unvalidated')?' · '+t.unvalidated:''}</small>{href?<Link href={href} className={styles.action} prefetch={false}>{t.open} ({p.locale.toUpperCase()}) →</Link>:<small>{t.unavailable}</small>}</div>
      }):null}
     </div></li>)}</ul>
    </details>)}
    </section>
    {ready&&<details className={golden.report+' '+styles.panel} data-v13-module-report={mi+1}><summary><BarChart3 size={20} aria-hidden="true"/><span>{v[7]} · {history.length}</span><ChevronDown size={20} aria-hidden="true"/></summary>
     <p>{t.note}</p>{history.length===0?<p>{t.no}</p>:['en','ru'].map(lang=>{
      const rows=history.filter(r=>r.instrumentLocale===lang)
      return rows.length>0?<div key={lang}><h3>{t.source}: {lang.toUpperCase()}</h3><TestDynamics results={rows} locale={locale==='es'?'en':locale} resultSourceQuery={v13SourceQuery(locale)} canRetake={id=>Boolean(retake(id))} onRetake={id=>{const href=retake(id);if(href)window.location.assign(href)}}/></div>:null
     })}
    </details>}
   </section>
  })}
  {selectedModule===0&&locale==='ru'&&<Link className={golden.primary} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>{v[9]} 1 →</Link>}
  <details className={golden.more+' '+styles.panel}><summary>{v[8]}<ChevronDown size={20} aria-hidden="true"/></summary><p>{t.intro}</p><p>{t.note}</p><Link className={golden.secondary} href={'/'+locale+'/app/daybook/self-discovery'} prefetch={false}>{t.legacy} →</Link>{ready&&<Link className={golden.secondary} href={'/'+(locale==='es'?'en':locale)+'/app/history'} prefetch={false}>{t.all} →</Link>}</details>
 </main>
}
