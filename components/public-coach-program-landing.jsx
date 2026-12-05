import Link from 'next/link'
import CourseLanding from './course-landing'
import {coachFormatCurriculum} from '@/lib/coaching/coach-format-curriculum.mjs'
import {publicCoachOfferCopy} from '@/lib/coaching/public-coach-offers.mjs'
import {coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import styles from './public-coach-program-landing.module.css'

const COPY={
 en:{timing:'Session structure',lessons:'lessons',minutes:'min',standard:'Standard',pace:'Choose your pace',result:'What you take away',legacyCoach:'Open existing free coaching session',legacyAssessment:'Open existing self-discovery exercises',legacyNote:'This new programme is described below. The free entry currently opens the existing programme; the new session protocol is not yet active.',preview:'Enrollment is not yet open',coursePrice:'Full programme price',selfPaced:'At your own pace',module:'Module',total:'Total',plans:{
 'basic-coaching':{tagline:'Find clarity. Choose your next step.',result:'A personal clarity map and one realistic next action.',steps:[['Understand','Explore a current situation and distinguish facts, feelings and needs.'],['Explore','Consider two realistic alternatives with your coach.'],['Act','Choose one voluntary next step and when to try it.']]},
 'dreams-coaching':{tagline:'From a dream to a meaningful direction',result:'Your personal dream roadmap: values, resources, milestones and a next action.',steps:[['Imagine','Explore the future that matters to you.'],['Design','Turn values and possibilities into a realistic plan.'],['Move','Choose a manageable action and a review date.']]},
 'advanced-anti-stress':{tagline:'Build your personal recovery system',result:'A personal Anti-Stress Passport with comfortable regulation tools and a flexible everyday plan.',steps:[['Notice','Explore your current state and choose one focus.'],['Practise','Try a comfortable regulation technique with your chosen coach.'],['Integrate','Reflect on what worked and adapt a daily recovery plan.']]},
 'personality-assessment':{tagline:'Understand yourself, one dimension at a time',result:'A personal map of your observations across four modules; not a clinical diagnosis or a validated OPD/Bodynamic score.',steps:[['Observe','Notice one aspect of your experience (suggested 2 min).'],['Explore','Try a reflective exercise (suggested 5 min).'],['Reflect','Record your own observations (suggested 3 min).']]}
 }},
 ru:{timing:'Структура сессии',lessons:'занятий',minutes:'мин',standard:'Standard',pace:'Выберите темп',result:'Ваш результат',legacyCoach:'Открыть действующую бесплатную сессию',legacyAssessment:'Открыть действующие упражнения самопознания',legacyNote:'Ниже показана новая программа. Бесплатный вход пока открывает действующий курс; новый протокол сессии ещё не активирован.',preview:'Запись пока не открыта',coursePrice:'Цена всей программы',selfPaced:'В своём темпе',module:'Модуль',total:'Всего',plans:{
 'basic-coaching':{tagline:'Обретите ясность. Выберите следующий шаг.',result:'Личная карта ясности и одно реалистичное следующее действие.',steps:[['Понять','Исследуйте ситуацию, отделите факты, чувства и потребности.'],['Рассмотреть','Обсудите с коучем два реальных варианта.'],['Действовать','Выберите добровольный шаг и время его выполнения.']]},
 'dreams-coaching':{tagline:'От мечты к осмысленному направлению',result:'Личная дорожная карта мечты: ценности, ресурсы, ориентиры и следующий шаг.',steps:[['Представить','Исследуйте важный для вас образ будущего.'],['Спроектировать','Превратите ценности и возможности в реалистичный план.'],['Начать','Выберите посильное действие и дату проверки.']]},
 'advanced-anti-stress':{tagline:'Создайте свою систему восстановления',result:'Личный Anti-Stress Passport с комфортными инструментами саморегуляции и гибким планом на каждый день.',steps:[['Заметить','Исследуйте состояние и выберите один запрос.'],['Попробовать','Освойте комфортную практику с выбранным коучем.'],['Закрепить','Отметьте, что подходит, и адаптируйте план восстановления.']]},
 'personality-assessment':{tagline:'Познайте себя через разные стороны личности',result:'Личная карта наблюдений по четырём модулям; не клинический диагноз и не валидированная оценка OPD или бодинамики.',steps:[['Наблюдение','Заметьте одну сторону своего опыта (около 2 мин).'],['Упражнение','Выполните практику самопознания (около 5 мин).'],['Рефлексия','Зафиксируйте свои наблюдения (около 3 мин).']]}
 }},
 es:{timing:'Estructura de la sesión',lessons:'lecciones',minutes:'min',standard:'Standard',pace:'Elige tu ritmo',result:'Tu resultado',legacyCoach:'Abrir sesión gratuita existente',legacyAssessment:'Abrir ejercicios de autoconocimiento existentes',legacyNote:'Aquí se muestra el nuevo programa. El acceso gratuito abre por ahora el programa existente; el nuevo protocolo de sesión aún no está activo.',preview:'Inscripción aún no disponible',coursePrice:'Precio del programa completo',selfPaced:'A tu propio ritmo',module:'Módulo',total:'Total',plans:{
 'basic-coaching':{tagline:'Encuentra claridad. Elige tu próximo paso.',result:'Un mapa personal de claridad y una acción realista.',steps:[['Comprender','Explora una situación y distingue hechos, emociones y necesidades.'],['Explorar','Considera dos alternativas realistas con tu coach.'],['Actuar','Elige un paso voluntario y cuándo probarlo.']]},
 'dreams-coaching':{tagline:'Del sueño a una dirección significativa',result:'Tu hoja de ruta: valores, recursos, hitos y siguiente acción.',steps:[['Imaginar','Explora el futuro que te importa.'],['Diseñar','Convierte valores y posibilidades en un plan realista.'],['Avanzar','Elige una acción viable y una fecha de revisión.']]},
 'advanced-anti-stress':{tagline:'Crea tu sistema personal de recuperación',result:'Tu pasaporte antiestrés con herramientas cómodas y un plan cotidiano flexible.',steps:[['Observar','Explora tu estado y elige un enfoque.'],['Practicar','Prueba una técnica cómoda con tu coach elegido.'],['Integrar','Reflexiona sobre lo útil y adapta un plan de recuperación.']]},
 'personality-assessment':{tagline:'Conócete a través de distintas dimensiones',result:'Un mapa personal de observaciones de cuatro módulos, no un diagnóstico clínico ni una puntuación validada OPD/Bodinámica.',steps:[['Observar','Nota un aspecto de tu experiencia (unos 2 min).'],['Explorar','Realiza un ejercicio reflexivo (unos 5 min).'],['Reflexionar','Anota tus observaciones (unos 3 min).']]}
 }}
}
const time=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export default function PublicCoachProgramLanding({locale='en',course,coach,variant}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],plan=t.plans[course.id]
 if(!plan)return null
 const isAssessment=course.id==='personality-assessment',isAdvanced=course.id==='advanced-anti-stress'
 const selectedVariant=isAdvanced&&variant==='relaxed-style'?course.variants.find(v=>v.id===variant):null
 const curriculum=coachFormatCurriculum(course.id,lang,selectedVariant?.id||'standard')
 const price=selectedVariant?.price||course.price,minutes=selectedVariant?.durationMinutes??course.durationMinutes
 const rows=selectedVariant?course.rows.map(row=>({...row,minutes})):course.rows
 const href=course.id==='basic-coaching'?coachCourseEntryHref(lang,'clarity',coach):isAssessment?coachCourseEntryHref(lang,'self-discovery',coach):null
 const base=coachCourseLaunchHref(lang,course.id,coach)
 const modeHref=id=>base+(base.includes('?')?'&':'?')+'variant='+id
 const modePicker=isAdvanced?<section className={styles.section} aria-labelledby="course-pace-heading"><h2 id="course-pace-heading">{t.pace}</h2><div className={styles.options} data-course-pace-options>
  {[{id:'standard',title:t.standard,price:course.price,count:course.count,durationMinutes:course.durationMinutes},...course.variants].map(v=><Link key={v.id} href={modeHref(v.id)} prefetch={false} className={styles.option} data-course-pace={v.id} aria-current={(selectedVariant?.id||'standard')===v.id?'page':undefined}><strong>{v.title}</strong><span>{v.count} × {v.durationMinutes} {t.minutes}</span><b>{v.price}</b></Link>)}
 </div></section>:null
 const before=<>{href&&<p className={styles.note}>{t.legacyNote}</p>}{modePicker}<section className={styles.section}><h2>{t.result}</h2><p>{plan.result}</p></section></>
 const footer=<>{curriculum.phases&&<section className={styles.timing}><h2>{t.timing} · {minutes} {t.minutes}</h2><ol data-public-coach-timing>{curriculum.phases.map(p=><li key={p.id}><strong>{time(p.from)}–{time(p.to)}</strong><span>{p.title}</span></li>)}</ol></section>}{isAssessment&&<p>{t.selfPaced} · 2 + 5 + 3 {t.minutes}</p>}</>
 return <CourseLanding lang={lang} id={course.id} title={course.title} tagline={plan.tagline} description={course.description} price={price} priceLabel={t.coursePrice} count={course.count} countLabel={isAssessment?t.lessons:undefined} minutes={minutes} rows={rows} groupByModule={isAssessment} programSubtitle={isAssessment?t.selfPaced:undefined} startHref={href} startLabel={isAssessment?t.legacyAssessment:t.legacyCoach} preview={!href} unavailableLabel={!href?t.preview:undefined} art={isAssessment?'body':course.id} beforeProgram={before} steps={plan.steps.map(([title,description])=>({title,description}))} footer={footer}/>
}
