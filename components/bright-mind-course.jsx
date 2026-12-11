import Link from 'next/link'
import CourseLanding from './course-landing'
import {MyCoachPaidCourseIntroButton} from './my-coach-course-purchase-modal'
import {brightMindModules,brightMindCurriculum,BRIGHT_MIND_PROFILE} from '@/lib/coaching/bright-mind-coaching.mjs'
import styles from './bright-mind-course.module.css'

const COPY={
 en:{tagline:'Master the art of active awareness',choose:'Choose your tradition',perModule:'Price per independent module',program:'Four stages of awareness',guide:'Your guide archetype',planned:'In development',preview:'Course preview — enrollment is not yet open',timing:'30-minute session structure',profile:'Bright Mind Profile',profileText:'Optional before-and-after self-observation on six dimensions (0–10), not a validated psychological test.',safety:'Modern symbolic practices inspired by traditions. Stay oriented, breathe naturally, and stop or skip whenever you wish. No clinical diagnosis, supernatural claims or guaranteed results.',dimensions:['Clarity','Energy','Attention','Creativity','Depth','Presence']},
 ru:{tagline:'Искусство активного сознания',choose:'Выберите традицию',perModule:'Стоимость отдельного модуля',program:'Четыре этапа развития сознания',guide:'Архетип проводника',planned:'В разработке',preview:'Программа курса — запись пока не открыта',timing:'Структура 30-минутной сессии',profile:'Bright Mind Profile',profileText:'Добровольное самонаблюдение по шести параметрам до и после занятия (0–10), не валидированный психологический тест.',safety:'Современные символические практики, вдохновлённые традициями. Сохраняйте ориентацию, дышите естественно и в любой момент останавливайте или пропускайте упражнение. Без клинической диагностики, сверхъестественных утверждений и обещаний результата.',dimensions:['Ясность','Энергия','Внимание','Творчество','Глубина','Присутствие']},
 es:{tagline:'El arte de la conciencia activa',choose:'Elige tu tradición',perModule:'Precio por módulo independiente',program:'Cuatro etapas de conciencia',guide:'Arquetipo de tu guía',planned:'En desarrollo',preview:'Vista del programa — inscripción aún no disponible',timing:'Estructura de la sesión de 30 minutos',profile:'Bright Mind Profile',profileText:'Autoobservación opcional de seis dimensiones antes y después (0–10), no una prueba psicológica validada.',safety:'Prácticas simbólicas modernas inspiradas en tradiciones. Conserva la orientación, respira naturalmente y puedes detenerte u omitir cualquier ejercicio. Sin diagnóstico clínico, afirmaciones sobrenaturales ni resultados garantizados.',dimensions:['Claridad','Energía','Atención','Creatividad','Profundidad','Presencia']}
}
const EXTRA={
 "en": {
  "subtitle": "Clarity of thought. Power of imagination. Depth of presence.",
  "intro": "Explore how to enter a state of calm, active awareness and apply it to everyday thinking. These are modern guided practices, not just relaxation.",
  "about": "Three schools of awareness",
  "aboutText": "Choose the tradition that resonates with you. Each school is an independent four-session programme; two more are being developed.",
  "minute": "30 min",
  "practice": "Active practice",
  "result": "Personal takeaway",
  "stages": "Four stages of development",
  "method": "Consciousness Activation",
  "methodText": "Body awareness, guided imagery, symbolic activation, a concrete mental exercise and a personal cue for returning to the state.",
  "book": "My Bright Mind Book",
  "bookText": "Planned personal course book: your own observations, session records, collection of states, ideas and cues for everyday practice.",
  "coach": "One guide per school",
  "coachText": "Each tradition has a consistent AI guide archetype. These are artistic roles, not real people or sources of supernatural knowledge.",
  "example": "Illustrative values only — not your scores or evidence of effectiveness.",
  "before": "Before",
  "after": "After",
  "final": "Discover the art of active awareness",
  "schools": [
   "Tao · flowing mind",
   "Olympus · luminous mind",
   "Kemet · sacred mind"
  ],
  "guides": [
   "The Sage",
   "The Oracle",
   "The Hierophant"
  ]
 },
 "ru": {
  "subtitle": "Ясность мышления. Сила воображения. Глубина присутствия.",
  "intro": "Освойте искусство входить в состояние спокойного, активного внимания и применять его в повседневной жизни. Это не просто медитация или расслабление.",
  "about": "Три школы сознания",
  "aboutText": "Выберите близкую вам традицию. Каждая школа — самостоятельная программа из четырёх занятий; ещё две традиции в разработке.",
  "minute": "30 мин",
  "practice": "Активная практика",
  "result": "Личный результат",
  "stages": "Четыре этапа развития",
  "method": "Consciousness Activation",
  "methodText": "Телесная опора, направленное воображение, архетипический образ, конкретная мыслительная задача и личный ключ к повторению состояния.",
  "book": "My Bright Mind Book",
  "bookText": "Планируемая личная книга курса: наблюдения, протоколы занятий, коллекция состояний, открытия, идеи и ключи для самостоятельной практики.",
  "coach": "Один проводник на школу",
  "coachText": "У каждой традиции — постоянный архетип ИИ-проводника. Это художественные роли, а не реальные люди или источники сверхъестественных знаний.",
  "example": "Условный пример — не ваши оценки и не доказательство эффективности.",
  "before": "До",
  "after": "После",
  "final": "Откройте искусство активного сознания",
  "schools": [
   "Tao · текучее сознание",
   "Olympus · светоносное сознание",
   "Kemet · сакральное сознание"
  ],
  "guides": [
   "Мудрец",
   "Оракул",
   "Иерофант"
  ]
 },
 "es": {
  "subtitle": "Claridad de pensamiento. Fuerza de la imaginación. Profundidad de presencia.",
  "intro": "Explora cómo entrar en un estado de atención activa y serena y aplicarlo en tu vida cotidiana. No es solo meditación o relajación.",
  "about": "Tres escuelas de conciencia",
  "aboutText": "Elige la tradición que más te inspire. Cada escuela es un programa independiente de cuatro sesiones; otras dos están en desarrollo.",
  "minute": "30 min",
  "practice": "Práctica activa",
  "result": "Resultado personal",
  "stages": "Cuatro etapas de desarrollo",
  "method": "Consciousness Activation",
  "methodText": "Apoyo corporal, imaginación guiada, imágenes arquetípicas, una tarea mental concreta y una señal personal para volver al estado.",
  "book": "My Bright Mind Book",
  "bookText": "Libro personal previsto: observaciones, registros de sesión, colección de estados, ideas y señales para la práctica cotidiana.",
  "coach": "Una guía por escuela",
  "coachText": "Cada tradición tiene un arquetipo de guía de IA constante. Son roles artísticos, no personas reales ni fuentes de conocimiento sobrenatural.",
  "example": "Valores ilustrativos, no tus puntuaciones ni evidencia de eficacia.",
  "before": "Antes",
  "after": "Después",
  "final": "Descubre el arte de la conciencia activa",
  "schools": [
   "Tao · mente fluida",
   "Olympus · mente luminosa",
   "Kemet · mente sagrada"
  ],
  "guides": [
   "El Sabio",
   "El Oráculo",
   "El Hierofante"
  ]
 }
}
const imageRoot='/images/holistic-house/'
const photos={tao:'course-focus-mountain-boy.webp',olympus:'reiki-week-sunrise-approved.webp',kemet:'magic-mirror-lotus.webp'}
const before=[5,4,6,4,5,5],after=[9,8,8,9,8,9]
function BrightProfile({t,e}){
 const points=values=>values.map((v,i)=>{const a=i*Math.PI/3-Math.PI/2;return [100+80*v/10*Math.cos(a),100+80*v/10*Math.sin(a)].join(',')}).join(' ')
 return <div className={styles.profileExample} data-bright-profile-example>
  <svg viewBox="0 0 200 200" role="img" aria-label={e.example}>{[2,4,6,8,10].map(n=><polygon key={n} points={points(Array(6).fill(n))} fill="none" stroke="#c8c9b8"/>)}{BRIGHT_MIND_PROFILE.map((id,i)=>{const a=i*Math.PI/3-Math.PI/2;return <line key={id} x1="100" y1="100" x2={100+80*Math.cos(a)} y2={100+80*Math.sin(a)} stroke="#c8c9b8"/>})}<polygon points={points(before)} fill="#b7802844" stroke="#906115" strokeWidth="2"/><polygon points={points(after)} fill="#26765344" stroke="#267653" strokeWidth="2"/></svg>
  <table className={styles.profileTable}><thead><tr><th scope="col">0–10</th><th scope="col">{e.before}</th><th scope="col">{e.after}</th></tr></thead><tbody>{BRIGHT_MIND_PROFILE.map((id,i)=><tr key={id}><th scope="row">{t.dimensions[i]}</th><td>{before[i]}</td><td>{after[i]}</td></tr>)}</tbody></table>
  <p className={styles.exampleNote}>{e.example}</p>
 </div>
}
export default function BrightMindCourse({locale='en',tradition,course}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],e=EXTRA[lang]
 const modules=brightMindModules(lang)
 const selected=modules.find(m=>m.id===tradition&&m.status==='authored')||modules[0]
 const curriculum=brightMindCurriculum(lang,selected.id)
 const base='/'+lang+'/my-coach/programs/bright-mind-coaching'
 const choose=<a className={styles.choose} href="#bright-traditions">{t.choose}<span aria-hidden="true">→</span></a>
 const modulePicker=<div data-bright-mind-v2>
 <section id="bright-traditions" className={styles.section} aria-labelledby="bright-tradition-heading">
  <h2 id="bright-tradition-heading">{e.about}</h2><p>{e.aboutText}</p>
  <div className={styles.modules} data-bright-mind-traditions>
   {modules.map((m,i)=>m.status==='authored'?
    <Link key={m.id} href={base+'?tradition='+m.id} prefetch={false} className={styles.module} data-bright-tradition={m.id} aria-current={selected.id===m.id?'page':undefined}>
     <img src={imageRoot+photos[m.id]} alt="" width={108} height={120} loading="lazy" decoding="async"/><span className={styles.moduleCopy}><strong>{e.schools[i]}</strong><span>{m.description}</span><small>4 × {e.minute} · {course.price}</small></span>
    </Link>:
    <div key={m.id} className={styles.module} data-bright-tradition={m.id} data-planned="true"><span className={styles.moduleCopy}><strong>{m.title}</strong><span>{m.description}</span><small>{t.planned}</small></span></div>)}
  </div>
 </section>
 <section className={styles.section+' '+styles.program} data-course-session-details aria-labelledby="bright-program-heading">
  <div className={styles.selected} data-bright-selected={selected.id}><p>{t.program}</p><h2 id="bright-program-heading">{selected.title}</h2><p>{t.guide}: {e.guides[modules.findIndex(m=>m.id===selected.id)]}</p></div>
  <ol className={styles.lessons}>{curriculum.lessons.map((lesson,i)=><li key={lesson.id} id={'course-session-'+lesson.id}><details><summary><span className={styles.lessonNumber}>{String(i+1).padStart(2,'0')}</span><span className={styles.lessonSummary}><small>{lesson.stageTitle} · {e.minute}</small><strong>{lesson.title}</strong></span><span aria-hidden="true" className={styles.chevron}>⌄</span></summary><div className={styles.lessonDetails}><p>{lesson.description}</p><p><b>{e.practice}:</b> {lesson.task}</p><p><b>{e.result}:</b> {lesson.result}</p></div></details></li>)}</ol>
 </section>
 <section className={styles.section}><h2>{e.stages}</h2><ol className={styles.stages}>{curriculum.lessons.map((lesson,i)=><li key={lesson.stage}><b>{String(i+1).padStart(2,'0')}</b><span>{lesson.stageTitle}</span></li>)}</ol><h2>{e.method}</h2><p>{e.methodText}</p></section>
 </div>
 const footer=<div className={styles.footer}>
  <h2>{t.timing}</h2>
  <ol className={styles.timeline} data-bright-mind-timeline>{curriculum.phases.map(p=><li key={p.id}><strong>{p.from/60}–{p.to/60} {e.minute.split(' ')[1]}</strong><span>{p.title}</span></li>)}</ol>
  <h2>{e.coach}</h2><p>{e.coachText}</p><div className={styles.guides}>{e.guides.map((guide,i)=><div key={guide}><strong>{guide}</strong><span>{e.schools[i]}</span></div>)}</div>
  <h2>{t.profile}</h2><p>{t.profileText}</p><BrightProfile t={t} e={e}/>
  <section className={styles.book} data-bright-mind-book><h2>{e.book}</h2><p>{e.bookText}</p></section>
  <p>{t.safety}</p>
  <section className={styles.final}><h2>{e.final}</h2><p>{t.preview}</p>{choose}</section>
 </div>
 return <CourseLanding lang={lang} id="bright-mind-coaching" title={course.title} tagline={t.tagline} description={e.subtitle} badge="HOLISTIC HOUSE · MY COACH" price={course.price} priceLabel={t.perModule} count={course.count} minutes={course.durationMinutes} art="bright-mind-coaching" heroExtras={<div className={styles.heroExtra}><p>{e.intro}</p>{choose}<MyCoachPaidCourseIntroButton key={selected.id} course={{...course,title:selected.title,description:selected.description}} lang={lang} variant={selected.id}/></div>} beforeProgram={modulePicker} footer={footer} preview unavailableLabel={t.preview}/>
}
