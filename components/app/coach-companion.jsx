'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {Heart,ChevronDown} from 'lucide-react'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {COMPANION_TOPICS,companionSupportText,companionPractice} from '@/lib/app/coach-companion.mjs'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import styles from './coach-companion.module.css'
import CoachCompanionInbox from './coach-companion-inbox'
import CoachVideoOrders from './coach-video-orders'

const COPY={
 ru:{title:'Поддержка My Coach',sub:'Фразы, маленькие практики и ваши достижения',coach:'Коуч для продолжения',auto:'По недавним сохранённым сессиям',choose:'Выберите тему',consent:'По вашему запросу используем сохранённые результаты тестов, завершённые курсы и проверенные вами диалоги. Только для этой подборки; ничего не отправляется в чат или внешнему сервису.',load:'Получить подборку',busy:'Подбираем…',error:'Не удалось открыть подборку. Попробуйте ещё раз.',partial:'Некоторые записи недоступны. Подборка может быть неполной.',empty:'Нет подтверждённых достижений или результатов, подходящих для этой подборки. Вы можете выбрать тему сами.',test:'Фраза для размышления',completed:'Завершённый курс',text:'Составить фразу',practice:'Составить мини-медитацию',library:'Готовые медитации',continue:'Открыть выбранного коуча',editorial:'Текстовая подборка Holistic House. Не новое сообщение коуча.',reset:'Очистить подборку',topics:{energy:'Отдых и опора',relationships:'Отношения',work:'Работа и решения',meaning:'Цели и смысл'},kinds:{growth:'Учебный курс',reiki:'Курс Рейки',business:'Бизнес-курс'}},
 en:{title:'My Coach support',sub:'Supportive phrases, small practices and your milestones',coach:'Coach for your next session',auto:'From recent reviewed sessions',choose:'Choose a topic',consent:'At your request we use your saved test results, completed courses and reviewed dialogues for this selection only. Nothing is sent to a chat or external service.',load:'Get my selection',busy:'Preparing…',error:'Could not open the selection. Please try again.',partial:'Some records are unavailable. This selection may be incomplete.',empty:'No verified milestones or suitable results for this selection. You can choose a topic yourself.',test:'A phrase for reflection',completed:'Completed course',text:'Create a support phrase',practice:'Create a mini meditation',library:'Published meditations',continue:'Open selected coach',editorial:'Holistic House text selection. Not a new message from a coach.',reset:'Clear selection',topics:{energy:'Rest and grounding',relationships:'Relationships',work:'Work and decisions',meaning:'Goals and meaning'},kinds:{growth:'Learning course',reiki:'Reiki course',business:'Business course'}},
 es:{title:'Apoyo My Coach',sub:'Frases de apoyo, pequeñas prácticas y tus logros',coach:'Coach para tu próxima sesión',auto:'Según diálogos recientes revisados',choose:'Elige un tema',consent:'A petición tuya usamos tus resultados guardados, cursos completados y diálogos revisados solo para esta selección. No se envía nada a un chat ni a un servicio externo.',load:'Obtener mi selección',busy:'Preparando…',error:'No se pudo abrir la selección. Inténtalo de nuevo.',partial:'Algunos registros no están disponibles. La selección puede estar incompleta.',empty:'No hay logros verificados ni resultados adecuados para esta selección. Puedes elegir un tema.',test:'Una frase para reflexionar',completed:'Curso completado',text:'Crear una frase de apoyo',practice:'Crear una mini meditación',library:'Meditaciones publicadas',continue:'Abrir el coach elegido',editorial:'Selección de textos de Holistic House. No es un nuevo mensaje del coach.',reset:'Borrar selección',topics:{energy:'Descanso y apoyo',relationships:'Relaciones',work:'Trabajo y decisiones',meaning:'Metas y sentido'},kinds:{growth:'Curso de aprendizaje',reiki:'Curso de Reiki',business:'Curso de negocios'}}
}
export default function CoachCompanion({accountId,locale='en'}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [open,setOpen]=useState(false),[coach,setCoach]=useState(''),[topic,setTopic]=useState('energy')
 const [data,setData]=useState(null),[output,setOutput]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const current=useRef(null)
 useEffect(()=>()=>{current.current?.abort()},[])
 function clear(){
  current.current?.abort();current.current=null
  setData(null);setOutput(null);setBusy(false);setError(false)
 }
 async function load(){
  current.current?.abort()
  const controller=new AbortController();current.current=controller
  setBusy(true);setError(false);setData(null)
  try{
   const response=await fetch('/api/app/my-coach/companion',{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,
    headers:{'Content-Type':'application/json','X-HH-Account-Id':accountId},
    body:JSON.stringify({consent:true,locale:lang,coachId:coach||null})
   })
   const value=await response.json()
   if(!response.ok||value.accountId!==accountId||!Array.isArray(value.completed))throw Error('COMPANION_UNAVAILABLE')
   if(controller.signal.aborted||current.current!==controller)return
   setData(value)
   if(!coach&&PUBLIC_COACH_PERSONA_IDS.includes(value.coachId))setCoach(value.coachId)
   if(COMPANION_TOPICS.includes(value.test?.topic))setTopic(value.test.topic)
  }catch{if(!controller.signal.aborted&&current.current===controller)setError(true)}
  finally{if(!controller.signal.aborted&&current.current===controller){current.current=null;setBusy(false)}}
 }
 const titleFor=c=>c.kind==='clarity'?coachCourseTitle('clarity',lang):c.kind==='therapy'?coachCourseTitle('anti-stress',lang):c.courseId==='anti-stress-skills'?coachCourseTitle(c.courseId,lang):t.kinds[c.kind]||t.completed
 if(!accountId)return null
 return <section className={styles.card} data-coach-companion>
  <button type="button" className={styles.head} aria-expanded={open} onClick={()=>{if(open)clear();setOpen(!open)}}>
   <Heart size={20} aria-hidden="true"/><span><strong>{t.title}</strong><small>{t.sub}</small></span><ChevronDown size={18} aria-hidden="true"/>
  </button>
  {open&&<div className={styles.body}>
   <CoachCompanionInbox key={accountId+':'+lang} accountId={accountId} locale={lang} coachId={coach||null}/>
   <CoachVideoOrders key={accountId+':'+lang} accountId={accountId} locale={lang} coachId={coach||null}/>
   <label>{t.coach}<select value={coach} disabled={busy} onChange={e=>{clear();setCoach(e.target.value)}}>
    <option value="">{t.auto}</option>
    {PUBLIC_COACH_PERSONA_IDS.map(id=><option key={id} value={id}>{localCoachText(getCoachPersona(id)?.name,lang)||id}</option>)}
   </select></label>
   <p>{t.consent}</p>
   <button type="button" disabled={busy} onClick={load}>{busy?t.busy:t.load}</button>
   {error&&<p role="alert">{t.error}</p>}
   {data&&<div className={styles.messages} aria-live="polite">
    <small>{t.editorial}</small>
    {data.partial&&<p role="status">{t.partial}</p>}
    {data.completed.map((c,i)=><div className={styles.bubble} key={c.kind+':'+i}><strong>{titleFor(c)}</strong><p>{c.text}</p></div>)}
    {data.test&&<div className={styles.bubble}><strong>{t.test}</strong><p>{data.test.text}</p></div>}
    {!data.completed.length&&!data.test&&<p>{t.empty}</p>}
   </div>}
   <label>{t.choose}<select value={topic} onChange={e=>{setTopic(e.target.value);setOutput(null)}}>
    {COMPANION_TOPICS.map(id=><option key={id} value={id}>{t.topics[id]}</option>)}
   </select></label>
   <div className={styles.actions}>
    <button type="button" onClick={()=>setOutput([companionSupportText(lang,topic)])}>{t.text}</button>
    <button type="button" onClick={()=>setOutput(companionPractice(lang,topic))}>{t.practice}</button>
   </div>
   {output&&<div className={styles.bubble} aria-live="polite">{output.map((line,i)=><p key={i}>{line}</p>)}</div>}
   <div className={styles.actions}>
    <Link href={'/'+lang+'/meditations'} prefetch={false}>{t.library}</Link>
    {PUBLIC_COACH_PERSONA_IDS.includes(coach)&&<Link href={'/'+lang+'/coaching/sessions?coach='+encodeURIComponent(coach)} prefetch={false}>{t.continue}</Link>}
    {(data||output||busy)&&<button type="button" onClick={clear}>{t.reset}</button>}
   </div>
  </div>}
 </section>
}
