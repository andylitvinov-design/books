'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {combineMyPageCourses} from '@/lib/app/my-page-courses.mjs'
import {validClarityRunSummary} from '@/lib/coaching/clarity-resume-scope.mjs'
import {courseView,COURSE_COPY} from './my-page-course-view'
import styles from './personal-progress.module.css'
const labels={en:{title:'My course progress',load:'Show saved courses',loading:'Loading…',partial:'Some course history is unavailable or incomplete.',empty:'No saved courses in the loaded sources.',open:'Open course',unknown:'Not measured',note:'These are course activity and coverage indicators, not a measure of health or goal attainment.'},ru:{title:'Прогресс моих курсов',load:'Показать сохранённые курсы',loading:'Загрузка…',partial:'Часть истории курсов недоступна или не загружена.',empty:'В загруженных источниках нет сохранённых курсов.',open:'Открыть курс',unknown:'Не измерено',note:'Это показатели активности и охвата курсов, а не оценка здоровья или достижения цели.'},es:{title:'Progreso de mis cursos',load:'Mostrar cursos guardados',loading:'Cargando…',partial:'Parte del historial no está disponible o está incompleto.',empty:'No hay cursos guardados en las fuentes cargadas.',open:'Abrir curso',unknown:'Sin medir',note:'Son indicadores de actividad y cobertura, no de salud ni consecución de metas.'}}
export default function PersonalProgressCourses({accountId,locale='en'}){
 const lang=labels[locale]?locale:'en',t=labels[lang],copy=COURSE_COPY[lang]
 const [request,setRequest]=useState(0),[state,setState]=useState(null)
 useEffect(()=>{
  if(!accountId||!request)return
  const c=new AbortController(),options={accountId,signal:c.signal}
  setState({accountId,phase:'loading'})
  Promise.allSettled([appFetch('my-page?view=courses',undefined,'GET',options),appFetch('clarity-course/runs',undefined,'GET',options)]).then(([saved,clarity])=>{
   if(c.signal.aborted)return
   const valid=saved.status==='fulfilled'&&saved.value?.accountId===accountId&&Array.isArray(saved.value.courses)
   const validClarity=clarity.status==='fulfilled'&&Array.isArray(clarity.value?.runs)&&clarity.value.runs.every(r=>validClarityRunSummary(r,r.id))
   if(!valid&&!validClarity){setState({accountId,phase:'error'});return}
   const seen=new Set(),courses=combineMyPageCourses(valid?saved.value.courses:[],validClarity?clarity.value.runs:[]).filter(c=>c&&typeof c.key==='string'&&!seen.has(c.key)&&seen.add(c.key)&&courseView(c,lang,copy))
   setState({accountId,phase:'ready',courses,partial:!valid||!validClarity||Boolean(saved.value?.partial||clarity.value?.nextCursor)})
  })
  return()=>c.abort()
 },[accountId,request,lang,copy])
 const safe=state?.accountId===accountId?state:null
 return <section data-personal-progress-courses><h3>{t.title}</h3><button type="button" className={styles.action} disabled={safe?.phase==='loading'} onClick={()=>setRequest(v=>v+1)}>{safe?.phase==='loading'?t.loading:t.load}</button>
 {safe?.phase==='error'&&<p role="alert">{t.partial}</p>}{safe?.phase==='ready'&&<>{safe.partial&&<p role="status">{t.partial}</p>}{!safe.courses.length&&<p>{t.empty}</p>}<ul className={styles.history}>{safe.courses.map(c=>{const view=courseView(c,lang,copy),known=Number.isInteger(c.percent)&&c.percent>=0&&c.percent<=100;return view?<li key={c.key}><strong>{view.title}</strong><p>{view.detail}</p><p>{known?c.percent+'%':t.unknown}</p>{known&&<progress max={100} value={c.percent} aria-label={view.title}/>}<Link prefetch={false} href={view.href||'/'+lang+'/my-page#daybook'}>{t.open}</Link></li>:null})}</ul><p className={styles.note}>{t.note}</p></>}
 </section>
}
