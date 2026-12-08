import CourseLanding from './course-landing'
import Link from 'next/link'
import {discoveryV4Locale} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {PERSONALITY_ASSESSMENT_V13_MODULES as MODULES} from '@/lib/app/personality-assessment-v13.mjs'
import {ChevronDown,Clock3,Layers,BookOpen,ClipboardList,CheckCircle2} from 'lucide-react'
import styles from './course-landing.module.css'

// V13.1 editorial landing for the canonical, rights-gated V13 hub.
// Preserve the V8 runner, native wellbeing lesson and existing score/consent gates.
// Individual test durations are planning estimates, not validated timings.
// Two final lessons are explicitly provisional pending source/rights review.
const COPY={
 ru:{badge:'Бесплатное самопознание',tagline:'Узнайте себя. Найдите своё направление.',description:'Четыре сферы вашей жизни — тело, отношения, личность и самореализация. Исследуйте свои ресурсы и то, чему хочется уделить внимание. Ниже — план V13.1, который готовится к запуску.',free:'Бесплатно',count:'занятий',start:'Начать действующий курс V8',archive:'Мой профиль и отчёты',programme:'Программа самопознания V13.1',subtitle:'4 модуля · раскройте любое занятие, чтобы увидеть методики, шкалы и время',notice:'V13.1 доступен поэтапно: в личном кабинете открываются только проверенные доступные методики. Остальные методики требуют проверки прав, локализации и подсчёта. Курс V8 также сохранён.',timing:'Время ориентировочное; без чтения итогового отчёта.',provisional:'Предварительно · состав уточняется',min:'мин',scales:'Что измеряет',testTime:'Время теста',outcome:'Ваши ориентиры для развития',outcomeText:'Планируемый результат V13.1: карта показателей по четырём сферам, пояснения к отдельным шкалам и рекомендации по дальнейшему исследованию. Не медицинский диагноз; результаты не определяют ценность человека.',steps:[{title:'Выберите сферу',description:'Начните с наиболее актуальной для вас темы.'},{title:'Ответьте в своём темпе',description:'Изучите вопросы и отмечайте наиболее подходящие ответы. Чувствительные вопросы можно не проходить.'},{title:'Осмыслите результаты',description:'Отдельные шкалы помогут определить, что стоит исследовать глубже.'}]},
 en:{badge:'Free self-discovery',tagline:'Understand yourself. Find your direction.',description:'Four areas of your life: body, relationships, personality and fulfilment. Explore your resources and what deserves your attention. The V13.1 programme below is being prepared.',free:'Free',count:'lessons',start:'Start the current V8 course',archive:'My profile and reports',programme:'V13.1 self-discovery programme',subtitle:'4 modules · expand any lesson for instruments, scales and estimated time',notice:'V13.1 is available incrementally: the signed-in hub opens only verified eligible instruments. Remaining instruments require rights, translation and scoring review. The free V8 course remains available.',timing:'Estimated questionnaire time; excludes reading results.',provisional:'Provisional · content to be confirmed',min:'min',scales:'What it measures',testTime:'Test time',outcome:'Your personal directions for growth',outcomeText:'Planned V13.1 outcome: a map of measures across four areas, explanations of individual scales and suggestions for further exploration. Not a medical diagnosis; scores do not define your worth.',steps:[{title:'Choose an area',description:'Begin with the topic most relevant to you.'},{title:'Answer at your own pace',description:'Choose the answers that fit you. Sensitive questions may be skipped.'},{title:'Reflect on results',description:'Individual scales help you decide what to explore further.'}]},
 es:{badge:'Autoconocimiento gratuito',tagline:'Conócete. Encuentra tu dirección.',description:'Cuatro ámbitos de tu vida: cuerpo, relaciones, personalidad y realización. Explora tus recursos y lo que merece tu atención. El programa V13.1 se está preparando.',free:'Gratis',count:'lecciones',start:'Empezar el curso V8 disponible',archive:'Mi perfil e informes',programme:'Programa de autoconocimiento V13.1',subtitle:'4 módulos · abre cualquier lección para ver instrumentos, escalas y tiempo estimado',notice:'V13.1 está disponible de forma gradual: el espacio personal abre únicamente instrumentos verificados y habilitados. Los demás requieren revisar permisos, traducción y puntuación. El curso V8 gratuito sigue disponible.',timing:'Tiempo estimado de cuestionarios; no incluye leer resultados.',provisional:'Provisional · contenido por confirmar',min:'min',scales:'Qué mide',testTime:'Tiempo del test',outcome:'Tu orientación para el desarrollo',outcomeText:'Resultado previsto de V13.1: mapa de medidas de cuatro ámbitos, explicación de escalas y sugerencias de exploración. No es un diagnóstico médico; los resultados no definen tu valor.',steps:[{title:'Elige un ámbito',description:'Empieza por el tema más relevante para ti.'},{title:'Responde a tu ritmo',description:'Elige las respuestas adecuadas. Puedes omitir preguntas sensibles.'},{title:'Reflexiona sobre resultados',description:'Las escalas ayudan a decidir qué explorar a fondo.'}]}
}
const time=(min,max)=>min===max?String(min):min+'–'+max
const duration=tests=>time(tests.reduce((n,t)=>n+t.min,0),tests.reduce((n,t)=>n+t.max,0))
const ART=['magic-mirror-lotus.webp','reiki-week-sunrise-approved.webp','reiki-approved-sunrise-v3.webp','course-focus-mountain-boy.webp']
const DISPLAY={
 ru:{title:'Самопознание',intro:'Узнайте себя глубже',lead:'Что помогает вам жить полной жизнью? Исследуйте свои эмоции, отношения, характер и внутренние ресурсы. Найдите своё направление развития.',heading:'Четыре сферы вашей жизни',module:'Модуль',lesson:'Занятие',tests:'тесты',example:'Пример будущего отчёта · не ваши результаты',resultTitle:'Ваша карта результатов',resultLabels:['Депрессивные симптомы','Тревожность','Благополучие'],resultValues:['6 / 27','4 / 21','72 / 100'],sub:['Эмоции, стресс и восстановление','Близость, доверие и общение','Самооценка, характер и ценности','Мотивация, ресурсы и качество жизни'],preview:'Предпросмотр V13.1'},
 en:{title:'Self-discovery',intro:'Get to know yourself',lead:'What helps you live a fulfilling life? Explore your emotions, relationships, personality and resources. Find your direction for growth.',heading:'Four areas of your life',module:'Module',lesson:'Lesson',tests:'tests',example:'Illustrative future report · not your results',resultTitle:'Your results map',resultLabels:['Mood symptoms','Anxiety','Well-being'],resultValues:['6 / 27','4 / 21','72 / 100'],sub:['Emotions, stress and recovery','Closeness, trust and communication','Self-esteem, personality and values','Motivation, resources and quality of life'],preview:'V13.1 preview'},
 es:{title:'Autoconocimiento',intro:'Conócete mejor',lead:'¿Qué te ayuda a vivir plenamente? Explora tus emociones, relaciones, personalidad y recursos. Encuentra tu dirección de crecimiento.',heading:'Cuatro ámbitos de tu vida',module:'Módulo',lesson:'Lección',tests:'tests',example:'Ejemplo del informe futuro · no son tus resultados',resultTitle:'Tu mapa de resultados',resultLabels:['Síntomas del ánimo','Ansiedad','Bienestar'],resultValues:['6 / 27','4 / 21','72 / 100'],sub:['Emociones, estrés y recuperación','Cercanía, confianza y comunicación','Autoestima, personalidad y valores','Motivación, recursos y calidad de vida'],preview:'Vista previa V13.1'}
}

const EDITORIAL={
 ru:{title:'Искусство познания себя',eyebrow:'Курс самопознания',brand:'Personality Assessment V13.1',lead:'Познакомьтесь с собой глубже. Исследуйте свои эмоции, отношения, характер и возможности для развития.',benefits:['Понимание себя','Внутренние ресурсы','Путь развития'],about:'О курсе',aboutText:'Четыре модуля и 16 занятий помогут вам составить личную карту психологических параметров и выбрать направления развития.',stats:['модуля','занятий','бесплатно'],program:'Программа курса',sub:'Четыре искусства самопознания',receive:'Что вы получите',items:['Карту отдельных психологических показателей','Понимание своих сильных сторон и зон роста','Ориентиры для развития и дальнейших практик','Предложения для дополнительного исследования'],finish:'Ваше путешествие к себе начинается здесь',start:'Начать бесплатно · V13.1',access:'V13.1 — поэтапный доступ к проверенным тестам; часть программы ещё готовится.'},
 en:{title:'The art of self-discovery',eyebrow:'Self-discovery course',brand:'Personality Assessment V13.1',lead:'Get to know yourself better. Explore your emotions, relationships, personality and possibilities for growth.',benefits:['Self-understanding','Inner resources','Path to growth'],about:'About the course',aboutText:'Four modules and 16 lessons help you build a personal map of psychological measures and choose directions for growth.',stats:['modules','lessons','free'],program:'Course programme',sub:'Four arts of self-discovery',receive:'What you will receive',items:['A map of individual psychological measures','Insight into strengths and areas for growth','Directions for further practice and development','Suggestions for further exploration'],finish:'Your journey to yourself starts here',start:'Start free · V13.1',access:'V13.1 offers incremental access to verified tests; some instruments are still in preparation.'},
 es:{title:'El arte de conocerte',eyebrow:'Curso de autoconocimiento',brand:'Personality Assessment V13.1',lead:'Conócete mejor. Explora tus emociones, relaciones, personalidad y posibilidades de crecimiento.',benefits:['Conocerte','Recursos internos','Camino de desarrollo'],about:'Sobre el curso',aboutText:'Cuatro módulos y 16 lecciones te ayudan a crear un mapa personal de medidas psicológicas y elegir áreas de desarrollo.',stats:['módulos','lecciones','gratis'],program:'Programa del curso',sub:'Cuatro artes del autoconocimiento',receive:'Qué recibirás',items:['Un mapa de medidas psicológicas individuales','Comprensión de fortalezas y áreas de crecimiento','Orientación para prácticas y desarrollo','Sugerencias para seguir explorando'],finish:'Tu viaje hacia ti comienza aquí',start:'Empezar gratis · V13.1',access:'V13.1 ofrece acceso gradual a pruebas verificadas; algunos instrumentos siguen en preparación.'}
}
const FACTS=[Layers,BookOpen,ClipboardList]

export default function SelfDiscoveryCourse({locale='en',publicId='personality-assessment'}){
 const lang=discoveryV4Locale(locale),t=COPY[lang]||COPY.en,d=DISPLAY[lang]||DISPLAY.en,e=EDITORIAL[lang]||EDITORIAL.en
 const compactCopy={
  ru:{lead:'Исследуйте тело и энергию, отношения, личность и самореализацию.',labels:['модуля','занятий','плановых методик'],sub:'16 шагов к пониманию себя',start:'Начать бесплатно',lesson:'Начать занятие',detail:'Подробнее о доступе и результатах'},
  en:{lead:'Explore body and energy, relationships, personality and fulfilment.',labels:['modules','lessons','planned methods'],sub:'16 steps to understanding yourself',start:'Start free',lesson:'Start lesson',detail:'Access and results information'},
  es:{lead:'Explora cuerpo y energía, relaciones, personalidad y realización.',labels:['módulos','lecciones','métodos previstos'],sub:'16 pasos para conocerte',start:'Empezar gratis',lesson:'Empezar lección',detail:'Información de acceso y resultados'}
 }[lang]
 const methodCount=new Set(MODULES.flatMap(group=>group.lessons.flatMap(lesson=>lesson.tests.map(test=>test.name)))).size
 const heroExtras=<><div className={styles.v13Facts} data-assessment-v13-about>{[MODULES.length,MODULES.reduce((n,g)=>n+g.lessons.length,0),methodCount].map((value,i)=>{const Icon=FACTS[i];return <div key={i} data-course-count={i===1?value:undefined}><Icon size={23} aria-hidden="true"/><strong>{value}</strong><span>{compactCopy.labels[i]}</span></div>})}</div><p className={styles.v13Access}>{e.access}</p></>
 const programme=<section className={styles.program+' '+styles.v13Programme} id="assessment-v13-program" data-course-session-details aria-labelledby="assessment-v13-heading">
   <h2 id="assessment-v13-heading">{e.program}</h2><p className={styles.subtitle}>{compactCopy.sub}</p>
   {MODULES.map((group,index)=>{
    return <details key={index} className={styles.v13Module} data-course-module={index+1} open={index===0}>
     <summary className={styles.v13ModuleHead}>
      <img src={'/images/holistic-house/'+ART[index]} alt="" width={96} height={96} loading="lazy"/>
      <span><small>{d.module} {index+1} · 4 {t.count}</small><strong>{group.title[lang]}</strong><span>{d.sub[index]}</span></span>
      <ChevronDown size={24} aria-hidden="true"/>
     </summary>
     <ol className={styles.v13Lessons}>
      {group.lessons.map((lesson,i)=>{
       const n=index*4+i+1
       return <li key={n} id={'course-session-v13-'+n}>
        <details className={styles.v13Lesson} data-assessment-v13-lesson={n} open={n===1}>
         <summary className={styles.v13LessonHead}>
          <span><small>{d.lesson} {n}</small><strong>{lesson.title[lang]}</strong><span className={styles.v13Time}><Clock3 size={18} aria-hidden="true"/> {duration(lesson.tests)} {t.min} · {lesson.tests.length} {d.tests}</span></span>
          <ChevronDown size={24} aria-hidden="true"/>
         </summary>
         {lesson.provisional&&<p className={styles.question}>{t.provisional}</p>}
         {n===1&&<Link className={styles.lessonLink} href={'/'+lang+'/app/daybook/self-discovery?version=13&lesson=1'} prefetch={false}>{compactCopy.lesson} →</Link>}
         {lesson.tests.map(test=><div className={styles.v13Test} key={test.name} data-assessment-v13-test={test.name}>
          <div><strong>{test.name}</strong><p>{test.scales[lang]}</p><span className={styles.v13Time}><Clock3 size={14} aria-hidden="true"/> {time(test.min,test.max)} {t.min}</span></div>
         </div>)}
        </details>
       </li>
      })}
     </ol>
    </details>
   })}
   <p className={styles.subtitle}>{t.timing}</p>
 </section>
 const result=<><section className={styles.v13Result} aria-label={d.resultTitle}>
   <h2>{d.resultTitle}</h2><p className={styles.v13ExampleLabel}>{d.example}</p>
   <div className={styles.v13ResultCard}>
    {d.resultLabels.map((label,i)=><div key={label} className={styles.v13Measure}><div><span><b>{["PHQ-9","GAD-7","WHO-5"][i]}</b> · {label}</span><strong>{d.resultValues[i]}</strong></div><span className={styles.v13Track} aria-hidden="true"><span style={{width:[6/27*100,4/21*100,72][i]+"%",background:i===2?"#639b39":"#d98a30"}}/></span></div>)}

   </div>
   <details className={styles.v13Disclosure}><summary>{compactCopy.detail}</summary><p>{t.outcomeText}</p><p>{t.notice}</p></details>
   <Link className={styles.cta} href={'/'+lang+'/app/daybook/self-discovery?version=13'} prefetch={false} data-assessment-v13-hub>{({ru:'Открыть доступные тесты и мою динамику',en:'Open available tests and my progress',es:'Abrir pruebas disponibles y mi evolución'})[lang]} →</Link>
   <p><Link href={'/'+lang+'/app/daybook/self-discovery'} prefetch={false}>{t.start}</Link></p>
   {lang==='ru'&&<><p>Отдельная практика «Моё самочувствие»: PHQ-9, GAD-7, WHO-5 (перенос результата из официального бланка) и карта самочувствия. Её отчёт не заменяет подтверждённые результаты тестов курса.</p><Link className={styles.cta} data-assessment-v13-first-start href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Открыть отдельную практику · Моё самочувствие →</Link></>}
 </section><section className={styles.v13Receive}><h2>{e.receive}</h2>{e.items.map(item=><p key={item}><CheckCircle2 size={24} aria-hidden="true"/><span>{item}</span></p>)}</section></>
 return <CourseLanding lang={lang} id={publicId} title={e.brand} badge={e.eyebrow} description={compactCopy.lead} heroExtras={heroExtras} art="personality-v13" beforeProgram={programme} footer={result} startHref={'/'+lang+'/app/daybook/self-discovery?version=13'} startLabel={compactCopy.start} archiveHref={'/'+lang+'/app/daybook/self-discovery?theme=integration&view=results#my-discovery-reports'} archiveLabel={t.archive}/>
}
