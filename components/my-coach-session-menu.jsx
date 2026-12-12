'use client'

import {useEffect,useId,useRef,useState} from 'react'
import Link from 'next/link'
import {ChevronDown,Flower2,GraduationCap,MessageCircle,Target} from 'lucide-react'
import {publicCoachOffer} from '@/lib/coaching/public-coach-offers.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import styles from './my-coach-session-menu.module.css'

const ids=['basic-coaching','express-relax','advanced-anti-stress','dreams-coaching']
const icons=[MessageCircle,Flower2,Flower2,Target]
const copy={
  en:{titles:['Express Coaching','Express Relax','Pro: Relax Program','Pro: Dreams Coaching'],menu:'Session options',min:'min',sessions:'sessions',view:'View course',all:'All courses & history'},
  ru:{titles:['Экспресс-коучинг','Экспресс-релакс','Pro: Релакс','Pro: Коучинг мечты'],menu:'Варианты сессий',min:'мин',sessions:'сессий',view:'О курсе',all:'Все курсы и история'},
  es:{titles:['Coaching exprés','Relax exprés','Pro: Relax','Pro: Coaching de sueños'],menu:'Opciones de sesión',min:'min',sessions:'sesiones',view:'Ver curso',all:'Todos los cursos e historial'},
}

export default function MyCoachSessionMenu({lang,personaId,title,className,triggerClassName,onAllCourses}){
  const [open,setOpen]=useState(false),[expanded,setExpanded]=useState(null)
  const anchor=useRef(null),trigger=useRef(null),panelId=useId()
  const t=copy[lang]||copy.en
  function close(restore=false){setOpen(false);setExpanded(null);if(restore)trigger.current?.focus()}
  useEffect(()=>{
    if(!open)return
    const outside=event=>{if(!anchor.current?.contains(event.target)){setOpen(false);setExpanded(null)}}
    const escape=event=>{if(event.key==='Escape'){event.preventDefault();setOpen(false);setExpanded(null);trigger.current?.focus()}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',escape)
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
  },[open])
  return <div ref={anchor} className={className+' '+styles.anchor}>
    <button ref={trigger} type="button" className={triggerClassName} data-coach-greeting-course-badge aria-expanded={open} aria-controls={open?panelId:undefined} onClick={()=>open?close():setOpen(true)}><GraduationCap size={19} aria-hidden="true"/><span>{title}</span><ChevronDown size={16} aria-hidden="true"/></button>
    {open&&<div id={panelId} className={styles.panel} data-coach-session-menu role="group" aria-label={t.menu} onTouchStart={event=>event.stopPropagation()} onTouchEnd={event=>event.stopPropagation()}>
      <div className={styles.scroll}>
        {ids.map((id,index)=>{
          const course=publicCoachOffer(lang,id),href=coachCourseLaunchHref(lang,id,personaId)
          if(!course||!href)return null
          const Icon=icons[index],isExpanded=expanded===id,detailsId=panelId+'-'+id
          const duration=index===0?course.durationMinutes+' '+t.min:index===1?course.count+' × '+course.durationMinutes+' '+t.min:course.count+' '+t.sessions
          return <div className={styles.item} key={id} data-coach-session-option={id}>
            <button type="button" className={styles.option} data-selected={index===0?'true':undefined} aria-expanded={isExpanded} aria-controls={isExpanded?detailsId:undefined} onClick={()=>setExpanded(isExpanded?null:id)}><Icon size={18} aria-hidden="true"/><strong>{t.titles[index]}</strong><span className={styles.meta}>{duration} · {course.price}</span><ChevronDown className={styles.chevron} size={15} aria-hidden="true"/></button>
            {isExpanded&&<div id={detailsId} className={styles.details} data-coach-session-details><p>{course.description}</p>{course.planned&&<small>{course.planned}</small>}<Link href={href} prefetch={false} onClick={()=>close()}>{t.view}</Link></div>}
          </div>
        })}
        <button type="button" className={styles.all} data-coach-session-all-courses onClick={()=>{close();onAllCourses(trigger.current)}}>{t.all}</button>
      </div>
    </div>}
  </div>
}
