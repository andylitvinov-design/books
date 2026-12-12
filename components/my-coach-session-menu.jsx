'use client'

import {useEffect,useId,useRef,useState} from 'react'
import Link from 'next/link'
import {ChevronDown,Flower2,GraduationCap,MessageCircle,Sparkles,Target,Compass} from 'lucide-react'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {coachCourseMenuEntries} from '@/lib/coaching/my-coach-course-menu.mjs'
import styles from './my-coach-session-menu.module.css'

const icons={'express-coaching':MessageCircle,'express-relax':Flower2,'new-year-dream-session':Sparkles,'life-coaching':Compass,'dreams-coaching':Target,'advanced-anti-stress':Flower2}
const copy={
  en:{menu:'Session options',view:'View course',start:'Start',all:'All courses & history'},
  ru:{menu:'Варианты сессий',view:'О курсе',start:'Начать',all:'Все курсы и история'},
  es:{menu:'Opciones de sesión',view:'Ver curso',start:'Iniciar',all:'Todos los cursos e historial'},
}

export default function MyCoachSessionMenu({lang,personaId,title,className,triggerClassName,onAllCourses,onSelectModule,newYearEntry=null}){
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
        {coachCourseMenuEntries(lang,personaId,getVisibleCoachPrograms(lang).programs,newYearEntry).map((entry,index)=>{
          const {id,href,status,description}=entry
          const Icon=icons[id]||GraduationCap,isExpanded=expanded===id,detailsId=panelId+'-'+id
          return <div className={styles.item} key={id} data-coach-session-option={id}>
            <button type="button" className={styles.option} data-selected={index===0?'true':undefined} aria-expanded={isExpanded} aria-controls={isExpanded?detailsId:undefined} onClick={()=>setExpanded(isExpanded?null:id)}><Icon size={18} aria-hidden="true"/><strong>{entry.title}</strong><span className={styles.meta}>{entry.summary||status}</span><ChevronDown className={styles.chevron} size={15} aria-hidden="true"/></button>
            {isExpanded&&<div id={detailsId} className={styles.details} data-coach-session-details><p>{description}</p>{status&&<small>{status}</small>}{entry.variants.map(variant=><small key={variant.id}>{variant.title} · {variant.summary}</small>)}{entry.sessions?.length?entry.sessions.map((session,i)=>onSelectModule?<button type="button" key={session.id} data-coach-module-select={session.id} onClick={event=>{close();onSelectModule(session,event.nativeEvent.isTrusted)}}>{entry.sessions.length>1?(i+1)+'. ':''}{session.title} · {t.start}</button>:<Link key={session.id} href={session.href} prefetch={false} onClick={()=>close()}>{session.title} · {t.start}</Link>):href&&<Link href={href} prefetch={false} onClick={()=>close()}>{t.view}</Link>}</div>}
          </div>
        })}
        <button type="button" className={styles.all} data-coach-session-all-courses onClick={()=>{close();onAllCourses(trigger.current)}}>{t.all}</button>
      </div>
    </div>}
  </div>
}
