'use client'

import {useEffect,useId,useRef,useState} from 'react'
import {ChevronDown,ChevronRight,Flower2,GraduationCap,MessageCircle,Sparkles,Target,Compass} from 'lucide-react'
import styles from './my-coach-session-menu.module.css'
import {compactCoachMenuDisplay} from '@/lib/coaching/my-coach-compact-menu-display.mjs'
import {coachCourseEnrollmentNote} from '@/lib/coaching/coach-course-price-display.mjs'

const icons={'express-coaching':MessageCircle,'express-relax':Flower2,'new-year-dream-session':Sparkles,'life-coaching':Compass,'dreams-coaching':Target,'advanced-anti-stress':Flower2}
const copy={
  en:{menu:'Session options',details:'Details',choose:'Choose',selected:'Selected',lesson:'Choose a session',all:'All courses & history',resume:'Saved sessions'},
  ru:{menu:'Варианты сессий',details:'Детали',choose:'Выбрать',selected:'Выбрано',lesson:'Выберите сессию',all:'Все курсы и история',resume:'Сохранённые сессии'},
  es:{menu:'Opciones de sesión',details:'Detalles',choose:'Elegir',selected:'Elegido',lesson:'Elige una sesión',all:'Todos los cursos e historial',resume:'Sesiones guardadas'},
}

export default function MyCoachSessionMenu({lang,title,className,triggerClassName,onAllCourses,entries,selectedId,selectedSessionId,onChoose,onResume}){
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
        {entries.map(entry=>{
          const {id,href,status,description}=entry
          const Icon=icons[id]||(entry.execution==='local-authored-guidance'?Sparkles:GraduationCap),isExpanded=expanded===id,detailsId=panelId+'-'+id
          const selected=selectedId===id,grouped=entry.sessions?.length>1
          const display=compactCoachMenuDisplay(lang,entry)
          const choose=()=>{if(!href)return;if(grouped){setExpanded(id);return}onChoose(id,entry.sessions?.[0]?.id||null);close(true)}
          return <div className={styles.item} key={id} data-coach-session-option={id} data-selected={selected?'true':undefined}>
            <div className={styles.option}>
              <button type="button" className={styles.disclosure} data-coach-session-option-details aria-label={t.details+' · '+entry.title} aria-expanded={isExpanded} aria-controls={detailsId} onClick={()=>setExpanded(isExpanded?null:id)}>
                <Icon size={18} aria-hidden="true"/><span className={styles.caption}>
                  <span className={styles.titleLine}><strong>{entry.title}</strong><span className={styles.detailsPill} data-coach-session-details-label>{t.details}<ChevronRight size={10} aria-hidden="true"/></span></span>
                  <span className={styles.metaLine}><small className={styles.meta} data-coach-session-option-summary>{display.duration}</small><span className={styles.price} data-coach-session-option-price title={display.priceNote}>{display.price}</span></span>
                </span>
              </button>
              <div className={styles.actions}>
                <button type="button" className={styles.choose} data-coach-session-option-choose aria-label={t.choose+' · '+entry.title+' · '+display.price+' · '+display.priceNote} aria-pressed={selected} disabled={!href} onClick={choose}>
                  <span className={styles.choosePill}>{t.choose}<ChevronRight size={13} aria-hidden="true"/></span>
                </button>
              </div>
            </div>
            <div id={detailsId} hidden={!isExpanded} className={isExpanded?styles.details:undefined} data-coach-session-details={isExpanded?'true':undefined}>
              {isExpanded&&<><p>{description}</p>{status&&<small>{status}</small>}{entry.variants.map(variant=><small key={variant.id}>{variant.title} · {variant.summary}</small>)}{grouped&&<><strong>{t.lesson}</strong>{entry.sessions.map((session,i)=><button type="button" key={session.id} data-coach-module-select={session.id} aria-pressed={selected&&selectedSessionId===session.id} onClick={()=>{onChoose(id,session.id);close(true)}}>{(i+1)+'. '}{session.title} · {t.choose}</button>)}</>}</>}
            </div>
          </div>
        })}
        {entries.some(entry=>compactCoachMenuDisplay(lang,entry).estimated)&&<small className={styles.priceNote}>{coachCourseEnrollmentNote(lang)}</small>}
        {onResume&&<button type="button" className={styles.all} data-coach-resume-trigger aria-haspopup="dialog" onClick={()=>{close();onResume()}}>{t.resume}</button>}
        <button type="button" className={styles.all} data-coach-session-all-courses onClick={()=>{close();onAllCourses(trigger.current)}}>{t.all}</button>
      </div>
    </div>}
  </div>
}
