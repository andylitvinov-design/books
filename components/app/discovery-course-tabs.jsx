'use client'
import {BarChart3,BookOpen,ClipboardList,Lightbulb} from 'lucide-react'
import {COURSE_TAB_COPY,courseTabs,courseChoices,discoveryCourseHref} from '@/lib/app/discovery-course-tabs.mjs'
import pathStyles from './personality-v13-path.module.css'
const ICONS={feed:BookOpen,tests:ClipboardList,results:BarChart3,analysis:Lightbulb}
export function CourseTabs({locale,courseId,tab,onSelect,label,disabled=false}){
 const t=COURSE_TAB_COPY[locale]||COURSE_TAB_COPY.en
 return <nav className={pathStyles.tabs} data-discovery-course-tabs data-active-tab={tab} aria-label={label} lang={locale}>
  <label className={pathStyles.courseSwitch}><span>{t.courseLabel}</span><select data-discovery-course-switch value={courseId} disabled={disabled} onChange={event=>{const href=discoveryCourseHref(locale,event.target.value,tab);if(href&&event.target.value!==courseId)window.location.assign(href)}}>{courseChoices(locale).map(course=><option key={course.id} value={course.id}>{course.label}</option>)}</select></label>
  {courseTabs(locale).map(({id,label})=>{const Icon=ICONS[id];return <button type="button" key={id} data-course-tab={id} aria-pressed={tab===id} disabled={disabled} onClick={()=>onSelect(id)}><Icon size={23} aria-hidden="true"/><span>{label}</span></button>})}
 </nav>
}
export function CourseAbout({locale,professional=false,tab,modules,onResults,children}){
 const t=COURSE_TAB_COPY[locale]||COURSE_TAB_COPY.en
 if(tab==='tests'){
  const count=modules.reduce((sum,m)=>sum+m.lessons.reduce((n,l)=>n+l.tests.length,0),0)
  return <section className={pathStyles.report} data-course-about-tests><h2>{t.testHeading}</h2><p>{professional?t.testIntroProfessional:t.testIntroPersonal}</p><p><strong>{t.planned}: {count}</strong></p>
   {modules.map(m=><details key={m.id}><summary>{m.title}</summary>{m.lessons.filter(l=>l.tests.length>0).map(l=><section className={pathStyles.courseInfoLesson} key={l.id}><h3>{l.title}</h3><ul className={pathStyles.courseInfoTests}>{l.tests.map(a=><li key={a.id}><strong>{a.title}</strong>{a.detail&&<span>{a.detail}</span>}<small>{t.status[a.status]||t.status.unknown}</small></li>)}</ul></section>)}</details>)}<p>{t.testNote}</p>{children}</section>
 }
 if(tab!=='analysis')return null
 return <section className={pathStyles.report} data-course-about-analysis><h2>{t.analysisHeading}</h2><p>{professional?t.analysisProfessional:t.analysisPersonal}</p><ol className={pathStyles.courseInfoSteps}>{t.analysisSteps.map(step=><li key={step}>{step}</li>)}</ol><p>{professional?t.analysisNoteProfessional:t.analysisNotePersonal}</p><button type="button" className={pathStyles.courseInfoAction} onClick={onResults}>{t.openResults}</button></section>
}
