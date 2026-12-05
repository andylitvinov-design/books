import Link from 'next/link'
import CourseLanding from './course-landing'
import {brightMindModules,brightMindCurriculum,brightMindRows,BRIGHT_MIND_PROFILE} from '@/lib/coaching/bright-mind-coaching.mjs'
import styles from './bright-mind-course.module.css'

const COPY={
 en:{tagline:'Master the art of active awareness',choose:'Choose your tradition',perModule:'Price per independent module',program:'Four stages of awareness',guide:'Your guide archetype',planned:'In development',preview:'Course preview — enrollment is not yet open',timing:'30-minute session structure',profile:'Bright Mind Profile',profileText:'Optional before-and-after self-observation on six dimensions (0–10), not a validated psychological test.',safety:'Modern symbolic practices inspired by traditions. Stay oriented, breathe naturally, and stop or skip whenever you wish. No clinical diagnosis, supernatural claims or guaranteed results.',dimensions:['Clarity','Energy','Attention','Creativity','Depth','Presence']},
 ru:{tagline:'Искусство активного сознания',choose:'Выберите традицию',perModule:'Стоимость отдельного модуля',program:'Четыре этапа развития сознания',guide:'Архетип проводника',planned:'В разработке',preview:'Программа курса — запись пока не открыта',timing:'Структура 30-минутной сессии',profile:'Bright Mind Profile',profileText:'Добровольное самонаблюдение по шести параметрам до и после занятия (0–10), не валидированный психологический тест.',safety:'Современные символические практики, вдохновлённые традициями. Сохраняйте ориентацию, дышите естественно и в любой момент останавливайте или пропускайте упражнение. Без клинической диагностики, сверхъестественных утверждений и обещаний результата.',dimensions:['Ясность','Энергия','Внимание','Творчество','Глубина','Присутствие']},
 es:{tagline:'El arte de la conciencia activa',choose:'Elige tu tradición',perModule:'Precio por módulo independiente',program:'Cuatro etapas de conciencia',guide:'Arquetipo de tu guía',planned:'En desarrollo',preview:'Vista del programa — inscripción aún no disponible',timing:'Estructura de la sesión de 30 minutos',profile:'Bright Mind Profile',profileText:'Autoobservación opcional de seis dimensiones antes y después (0–10), no una prueba psicológica validada.',safety:'Prácticas simbólicas modernas inspiradas en tradiciones. Conserva la orientación, respira naturalmente y puedes detenerte u omitir cualquier ejercicio. Sin diagnóstico clínico, afirmaciones sobrenaturales ni resultados garantizados.',dimensions:['Claridad','Energía','Atención','Creatividad','Profundidad','Presencia']}
}
export default function BrightMindCourse({locale='en',tradition,course}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const modules=brightMindModules(lang)
 const selected=modules.find(m=>m.id===tradition&&m.status==='authored')||modules[0]
 const curriculum=brightMindCurriculum(lang,selected.id)
 const base='/'+lang+'/my-coach/programs/bright-mind-coaching'
 const modulePicker=<section className={styles.section} aria-labelledby="bright-tradition-heading">
  <h2 id="bright-tradition-heading">{t.choose}</h2>
  <div className={styles.modules} data-bright-mind-traditions>
   {modules.map(m=>m.status==='authored'?
    <Link key={m.id} href={base+'?tradition='+m.id} prefetch={false} className={styles.module} data-bright-tradition={m.id} aria-current={selected.id===m.id?'page':undefined}>
     <strong>{m.title}</strong><span>{m.description}</span><small>4 × 30 min · {course.price}</small>
    </Link>:
    <div key={m.id} className={styles.module} data-bright-tradition={m.id} data-planned="true"><strong>{m.title}</strong><span>{m.description}</span><small>{t.planned}</small></div>)}
  </div>
  <div className={styles.selected} data-bright-selected={selected.id}><h3>{selected.title}</h3><p>{t.guide}: {selected.guide}</p></div>
 </section>
 const footer=<div className={styles.footer}>
  <h2>{t.timing}</h2>
  <ol className={styles.timeline} data-bright-mind-timeline>{curriculum.phases.map(p=><li key={p.id}><strong>{p.from/60}–{p.to/60} min</strong><span>{p.title}</span></li>)}</ol>
  <h2>{t.profile}</h2><p>{t.profileText}</p>
  <div className={styles.profile}>{BRIGHT_MIND_PROFILE.map((id,i)=><span key={id}>{t.dimensions[i]}</span>)}</div>
  <p>{t.safety}</p>
 </div>
 return <CourseLanding lang={lang} id="bright-mind-coaching" title={course.title} tagline={t.tagline} description={course.description} price={course.price} priceLabel={t.perModule} count={course.count} minutes={course.durationMinutes} art="bright-mind-coaching" rows={brightMindRows(lang,selected.id)} programTitle={t.program} programSubtitle={selected.title} beforeProgram={modulePicker} footer={footer} preview unavailableLabel={t.preview}/>
}
