import CourseLanding from './course-landing'
import Link from 'next/link'
import {discoveryV4Locale} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {PERSONALITY_ASSESSMENT_TITLE} from '@/lib/app/personality-assessment-v8.mjs'
import {PERSONALITY_ASSESSMENT_V13_MODULES as MODULES} from '@/lib/app/personality-assessment-v13.mjs'
import {ChevronDown,Clock3,HeartPulse,HeartHandshake,Flower2,Compass} from 'lucide-react'
import styles from './course-landing.module.css'

// Editorial V13.1 programme preview only. The existing V8 runner, saved
// reports, test keys, permissions and scoring remain untouched.
// Individual test durations are planning estimates, not validated timings.
// Two final lessons are explicitly provisional pending source/rights review.
const COPY={
 ru:{badge:'Бесплатное самопознание',tagline:'Узнайте себя. Найдите своё направление.',description:'Четыре сферы вашей жизни — тело, отношения, личность и самореализация. Исследуйте свои ресурсы и то, чему хочется уделить внимание. Ниже — план V13.1, который готовится к запуску.',free:'Бесплатно',count:'занятий',start:'Начать действующий курс V8',archive:'Мой профиль и отчёты',programme:'Программа самопознания V13.1',subtitle:'4 модуля · раскройте любое занятие, чтобы увидеть методики, шкалы и время',notice:'V13.1 — предварительный просмотр программы. Сейчас доступен действующий бесплатный курс V8. Методики новой версии ещё проходят проверку наличия, лицензий, локализаций и подсчёта результатов.',timing:'Время ориентировочное; без чтения итогового отчёта.',provisional:'Предварительно · состав уточняется',min:'мин',scales:'Что измеряет',testTime:'Время теста',outcome:'Ваши ориентиры для развития',outcomeText:'Планируемый результат V13.1: карта показателей по четырём сферам, пояснения к отдельным шкалам и рекомендации по дальнейшему исследованию. Не медицинский диагноз; результаты не определяют ценность человека.',steps:[{title:'Выберите сферу',description:'Начните с наиболее актуальной для вас темы.'},{title:'Ответьте в своём темпе',description:'Изучите вопросы и отмечайте наиболее подходящие ответы. Чувствительные вопросы можно не проходить.'},{title:'Осмыслите результаты',description:'Отдельные шкалы помогут определить, что стоит исследовать глубже.'}]},
 en:{badge:'Free self-discovery',tagline:'Understand yourself. Find your direction.',description:'Four areas of your life: body, relationships, personality and fulfilment. Explore your resources and what deserves your attention. The V13.1 programme below is being prepared.',free:'Free',count:'lessons',start:'Start the current V8 course',archive:'My profile and reports',programme:'V13.1 self-discovery programme',subtitle:'4 modules · expand any lesson for instruments, scales and estimated time',notice:'V13.1 is a programme preview. The current free V8 course is available now. Availability, permissions, translations and scoring of new instruments still require verification.',timing:'Estimated questionnaire time; excludes reading results.',provisional:'Provisional · content to be confirmed',min:'min',scales:'What it measures',testTime:'Test time',outcome:'Your personal directions for growth',outcomeText:'Planned V13.1 outcome: a map of measures across four areas, explanations of individual scales and suggestions for further exploration. Not a medical diagnosis; scores do not define your worth.',steps:[{title:'Choose an area',description:'Begin with the topic most relevant to you.'},{title:'Answer at your own pace',description:'Choose the answers that fit you. Sensitive questions may be skipped.'},{title:'Reflect on results',description:'Individual scales help you decide what to explore further.'}]},
 es:{badge:'Autoconocimiento gratuito',tagline:'Conócete. Encuentra tu dirección.',description:'Cuatro ámbitos de tu vida: cuerpo, relaciones, personalidad y realización. Explora tus recursos y lo que merece tu atención. El programa V13.1 se está preparando.',free:'Gratis',count:'lecciones',start:'Empezar el curso V8 disponible',archive:'Mi perfil e informes',programme:'Programa de autoconocimiento V13.1',subtitle:'4 módulos · abre cualquier lección para ver instrumentos, escalas y tiempo estimado',notice:'V13.1 es una vista previa del programa. El curso gratuito V8 ya está disponible. Los nuevos instrumentos requieren verificar disponibilidad, permisos, traducciones y puntuación.',timing:'Tiempo estimado de cuestionarios; no incluye leer resultados.',provisional:'Provisional · contenido por confirmar',min:'min',scales:'Qué mide',testTime:'Tiempo del test',outcome:'Tu orientación para el desarrollo',outcomeText:'Resultado previsto de V13.1: mapa de medidas de cuatro ámbitos, explicación de escalas y sugerencias de exploración. No es un diagnóstico médico; los resultados no definen tu valor.',steps:[{title:'Elige un ámbito',description:'Empieza por el tema más relevante para ti.'},{title:'Responde a tu ritmo',description:'Elige las respuestas adecuadas. Puedes omitir preguntas sensibles.'},{title:'Reflexiona sobre resultados',description:'Las escalas ayudan a decidir qué explorar a fondo.'}]}
}
const ICONS=[HeartPulse,HeartHandshake,Flower2,Compass]
const time=(min,max)=>min===max?String(min):min+'–'+max
const duration=tests=>time(tests.reduce((n,t)=>n+t.min,0),tests.reduce((n,t)=>n+t.max,0))
export default function SelfDiscoveryCourse({locale='en',publicId='personality-assessment'}){
 const lang=discoveryV4Locale(locale),t=COPY[lang]||COPY.en
 const programme=<>
  <section className={styles.footer} aria-label={t.outcome}>
   <h2>{t.outcome}</h2><p>{t.outcomeText}</p><p>{t.notice}</p><Link className={styles.cta} href={'/'+lang+'/app/daybook/self-discovery?version=13'} prefetch={false} data-assessment-v13-hub>{({ru:'Открыть доступные тесты и мою динамику',en:'Open available tests and my progress',es:'Abrir pruebas disponibles y mi evolución'})[lang]} →</Link>{lang==='ru'&&<><p>Первое занятие V13.1 уже доступно отдельно: PHQ-9, GAD-7, WHO-5 (перенос результата из официального бланка) и карта самочувствия.</p><Link className={styles.cta} data-assessment-v13-first-start href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Пройти занятие 1 · Моё самочувствие →</Link></>}
  </section>
  <section className={styles.program} id="assessment-v13-program" data-course-session-details aria-labelledby="assessment-v13-heading">
   <h2 id="assessment-v13-heading">{t.programme}</h2><p className={styles.subtitle}>{t.subtitle}</p><p>{t.timing}</p>
   {MODULES.map((group,index)=>{
    const Icon=ICONS[index]
    return <section key={index} className={styles.moduleGroup} data-course-module={index+1} aria-labelledby={'assessment-module-'+index}>
     <h3 id={'assessment-module-'+index}><Icon size={24} aria-hidden="true"/> {index+1}. {group.title[lang]}</h3>
     <ol className={styles.lessons}>
      {group.lessons.map((lesson,i)=>{
       const n=index*4+i+1
       return <li className={styles.lesson} key={n} id={'course-session-v13-'+n}>
        <span className={styles.lessonNumber} aria-hidden="true">{String(n).padStart(2,'0')}</span>
        <details className={styles.lessonBody} data-assessment-v13-lesson={n}>
         <summary className={styles.lessonLink}>
          <span><strong>{lesson.title[lang]}</strong><span className={styles.meta}><Clock3 size={14} aria-hidden="true"/> {duration(lesson.tests)} {t.min} · {lesson.tests.length} {lang==='ru'?'тест(а)':lang==='es'?'test(s)':'test(s)'}</span></span>
          <ChevronDown size={22} aria-hidden="true"/>
         </summary>
         {lesson.provisional&&<p className={styles.question}>{t.provisional}</p>}{lang==='ru'&&n===1&&<Link className={styles.lessonLink} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Начать занятие →</Link>}
         {lesson.tests.map(test=><div key={test.name} data-assessment-v13-test={test.name}>
          <h3>{test.name}</h3><p><strong>{t.scales}:</strong> {test.scales[lang]}</p><p className={styles.result}>{t.testTime}: {time(test.min,test.max)} {t.min}</p>
         </div>)}
        </details>
       </li>
      })}
     </ol>
    </section>
   })}
  </section>
 </>
 return <CourseLanding lang={lang} id={publicId} title={PERSONALITY_ASSESSMENT_TITLE[lang]} badge={t.badge} tagline={t.tagline} description={t.description} price={t.free} count={16} countLabel={t.count} art="body" beforeProgram={programme} startHref={'/'+lang+'/app/daybook/self-discovery?version=13'} startLabel={({ru:'Открыть самопознание V13.1',en:'Open self-discovery V13.1',es:'Abrir autoconocimiento V13.1'})[lang]} steps={t.steps} archiveHref={'/'+lang+'/app/daybook/self-discovery?theme=integration&view=results#my-discovery-reports'} archiveLabel={t.archive}/>
}
