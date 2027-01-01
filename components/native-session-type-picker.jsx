'use client'
import {Fragment,useEffect,useId,useRef,useState} from 'react'
import {ChevronDown,Check} from 'lucide-react'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {coachCourseMenuEntries} from '@/lib/coaching/my-coach-course-menu.mjs'
import {standardProgramChoices,nativeVoicePickerEntry} from '@/lib/coaching/meditation-live-entry.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import styles from './native-session-type-picker.module.css'

const copy={
 en:{choose:'Choose session type',confirm:'Switch session?',question:'Switch to',note:'Your current conversation will stop. Saved answers and history are retained. The selected session opens through its usual entry.',cancel:'Stay in this session',yes:'Switch',current:'Current session'},
 ru:{choose:'Выбрать тип сессии',confirm:'Переключить сессию?',question:'Перейти к',note:'Текущий разговор остановится. Сохранённые ответы и история останутся. Выбранная сессия откроется через обычный вход.',cancel:'Остаться в сессии',yes:'Переключиться',current:'Текущая сессия'},
 es:{choose:'Elegir tipo de sesión',confirm:'¿Cambiar de sesión?',question:'Cambiar a',note:'La conversación actual se detendrá. Las respuestas guardadas y el historial se conservan. La sesión elegida se abrirá por su entrada habitual.',cancel:'Seguir en esta sesión',yes:'Cambiar',current:'Sesión actual'}
}
export default function NativeSessionTypePicker({locale,personaId,currentName,currentId,live,badgeClass,disabled,onConfirm,choices,voiceNotice=null,startsVoice}){
 const t=copy[locale]||copy.en
 const [open,setOpen]=useState(false),[target,setTarget]=useState(null),[expandedGroup,setExpandedGroup]=useState(null)
 const root=useRef(null),trigger=useRef(null),dialog=useRef(null),cancel=useRef(null)
 const menuId=useId(),confirmId=useId()
 // Reuse the current offers, including unavailable/closed states.
 // A published, coach-specific Express Relax entry is preferred to its course landing.
 const entries=choices??coachCourseMenuEntries(locale,personaId,getVisibleCoachPrograms(locale).programs).map(row=>row.id==='express-relax'?{...row,href:expressRelaxSessionHref(locale,personaId)||row.href}:nativeVoicePickerEntry(row,locale,personaId))
 // Rebuild from the latest coach and offers on every render, including
 // while the modal is open. A withdrawn lesson must not end the current call.
 const options=entries.map(row=>({row,lessons:standardProgramChoices(row,locale,personaId)}))
 const current=entries.find(row=>row.id===currentId)?.title||currentName
 useEffect(()=>{
  if(!open)return
  function outside(event){if(!root.current?.contains(event.target))setOpen(false)}
  function key(event){if(event.key==='Escape'){event.preventDefault();setOpen(false);trigger.current?.focus()}}
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key)
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)}
 },[open])
 useEffect(()=>{
  if(!target)return
  const modal=dialog.current
  if(!modal)return
  try{if(!modal.open)modal.showModal();cancel.current?.focus()}
  catch{setTarget(null);trigger.current?.focus()}
 },[target])
 function dismiss(){
  if(dialog.current?.open)dialog.current.close()
  setTarget(null);trigger.current?.focus()
 }
 function select(row){
  if(disabled||!row.href||row.id===currentId)return
  setOpen(false);setExpandedGroup(null);setTarget(row)
 }
 function confirm(event){
  if(disabled||!target)return
  const matches=options.flatMap(({row,lessons})=>lessons??[row]).filter(item=>item.id===target.id)
  const selected=matches[0]
  if(matches.length!==1||selected.id===currentId||!selected.href||selected.href!==target.href||
     selected.available===false||selected.program?.available===false||selected.status!==target.status||
     selected.title!==target.title||selected.priceLabel!==target.priceLabel){
   dismiss()
   return
  }
  // Close confirmation before transport teardown; cancel never invokes the callback.
  dismiss()
  onConfirm(selected,event)
 }
 return <div ref={root} className={styles.picker} data-native-session-type-picker>
  <button ref={trigger} type="button" className={badgeClass+' '+styles.trigger} data-native-session-type-trigger disabled={disabled} aria-expanded={open} aria-controls={menuId} aria-label={t.choose+' · '+current} onClick={()=>setOpen(value=>!value)}>
   <span>{current}</span><i data-live={live?'true':'false'} aria-hidden="true"/><ChevronDown size={17} aria-hidden="true" className={open?styles.up:undefined}/>
  </button>
  {open&&<div id={menuId} className={styles.menu} role="group" aria-label={t.choose}>
   {options.map(({row,lessons})=>{
    const grouped=Boolean(lessons?.length)
    const expanded=grouped&&expandedGroup===row.id
    return <Fragment key={row.id}>
     <button type="button" data-native-session-type-option={row.id} className={styles.option} disabled={disabled||(!grouped&&(!row.href||lessons!==null))||row.id===currentId} aria-expanded={grouped?expanded:undefined} onClick={()=>grouped?setExpandedGroup(expanded?null:row.id):select(row)}>
      <span><strong>{row.title}</strong><small>{row.id===currentId?t.current:[row.duration,grouped?row.priceLabel:row.status].filter(Boolean).join(' · ')}</small></span>
      {row.id===currentId?<Check size={16} aria-hidden="true"/>:grouped?<ChevronDown size={16} aria-hidden="true"/>:null}
     </button>
     {expanded&&<div role="group" aria-label={row.title} data-program-lesson-list>{lessons.map(lesson=><button key={lesson.id} type="button" data-native-session-type-option={lesson.id} className={styles.option} disabled={disabled||!lesson.href||lesson.id===currentId} onClick={()=>select(lesson)}>
      <span><strong>{lesson.title}</strong><small>{lesson.id===currentId?t.current:[lesson.duration,lesson.status].filter(Boolean).join(' · ')}</small></span>{lesson.id===currentId&&<Check size={16} aria-hidden="true"/>}
     </button>)}</div>}
    </Fragment>
   })}
  </div>}
  <dialog ref={dialog} className={styles.dialog} data-native-session-type-confirm aria-labelledby={confirmId} onCancel={event=>{event.preventDefault();dismiss()}} onClose={()=>setTarget(null)}>
   {target&&<><h2 id={confirmId}>{t.confirm}</h2><p><strong>{t.question} {target.title}?</strong></p><p>{t.note}</p>{target.status&&<p>{target.status}</p>}
    <div className={styles.actions}><button type="button" ref={cancel} onClick={dismiss}>{t.cancel}</button><button type="button" data-native-session-type-confirm-yes disabled={disabled} aria-describedby={startsVoice?.(target)&&voiceNotice?confirmId+"-voice":undefined} onClick={confirm}>{startsVoice?.(target)?({ru:'Начать голосовую сессию',en:'Start voice session',es:'Iniciar sesión de voz'})[locale]:t.yes}</button></div>{startsVoice?.(target)&&voiceNotice&&<p id={confirmId+"-voice"}>{voiceNotice}</p>}</>}
  </dialog>
 </div>
}
