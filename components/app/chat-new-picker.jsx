'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import {ArrowRight,BookOpen,Plus,X} from 'lucide-react'
import CoachChatPortrait from './coach-chat-portrait'
import {chatNewCoachOptions,chatNewCourseOptions} from '@/lib/app/chat-new-options.mjs'
import styles from './chat-new-picker.module.css'

const COPY={
 ru:{new:'New',courses:'Выбрать курс',coaches:'Выбрать коуча',courseHint:'Откройте занятие или начните курс.',coachHint:'Откройте новый письменный чат с коучем.',close:'Закрыть',opening:'Открываю занятие…'},
 en:{new:'New',courses:'Choose a course',coaches:'Choose a coach',courseHint:'Open a lesson or start a course.',coachHint:'Open a new written chat with a coach.',close:'Close',opening:'Opening lesson…'},
 es:{new:'New',courses:'Elige un curso',coaches:'Elige un coach',courseHint:'Abre una lección o empieza un curso.',coachHint:'Abre un nuevo chat escrito con un coach.',close:'Cerrar',opening:'Abriendo la lección…'}
}

// Coach sessions need their own document-scoped Gemini WebSocket policy.
// Never carry a cabinet document's CSP into a session via client navigation.
const isCoachSessionDocument=href=>typeof href==='string'&&/^\/(?:en|ru|es)\/coaching\/sessions\/?(?:[?#]|$)/.test(href)

export default function ChatNewPicker({kind,locale,accountId,onOpenTestChat}){
 const isCourse=kind==='courses',t=COPY[locale]||COPY.en,options=isCourse?chatNewCourseOptions(locale):chatNewCoachOptions(locale)
 const router=useRouter(),heading=useId(),help=useId(),dialog=useRef(null),trigger=useRef(null),active=useRef(null),[busy,setBusy]=useState(null)
 const cancel=()=>{active.current?.abort();active.current=null;setBusy(null)}
 useEffect(()=>()=>active.current?.abort(),[])
 function close(){
  cancel()
  dialog.current?.close()
  trigger.current?.focus()
 }
 async function choose(e,option){
  // Keep normal browser behavior for modified clicks.
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return
  if(isCourse&&option.openTestChat&&onOpenTestChat){
   e.preventDefault();close();onOpenTestChat();return
  }
  if(!isCourse||!option.resolveNext||!accountId)return
  e.preventDefault()
  if(active.current)return
  const controller=new AbortController()
  active.current=controller;setBusy(option.id)
  let href=option.href
  try{
   const {loadCourseChatLesson}=await import('@/lib/app/course-chat-progress')
   if(!controller.signal.aborted){
    const lesson=await loadCourseChatLesson({id:option.id,locale,accountId,signal:controller.signal})
    if(lesson)href=lesson.href
   }
  }catch{} // Unknown progress opens the named course programme, never a guessed lesson.
  if(controller.signal.aborted||active.current!==controller)return
  close()
  if(isCoachSessionDocument(href))window.location.assign(href)
  else router.push(href)
 }
 return <div className={styles.wrap}>
  <button type="button" className={styles.trigger} aria-haspopup="dialog" aria-label={t.new+' · '+t[kind]} data-chat-new={kind} ref={trigger} onClick={()=>{if(dialog.current&&!dialog.current.open)dialog.current.showModal()}}><Plus size={17} aria-hidden="true"/>{t.new}</button>
  <dialog className={styles.dialog} ref={dialog} data-chat-new-picker={kind} aria-labelledby={heading} aria-describedby={help}
   onClose={()=>{cancel();trigger.current?.focus()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
   <div className={styles.inner}>
    <header className={styles.header}><div><strong id={heading}>{t[kind]}</strong><p id={help}>{isCourse?t.courseHint:t.coachHint}</p></div>
     <button type="button" aria-label={t.close} onClick={close}><X size={20} aria-hidden="true"/></button>
    </header>
    <div className={styles.list}>{options.map(option=>{
     const Destination=isCoachSessionDocument(option.href)?'a':Link
     return <Destination className={styles.option} href={option.href} {...(Destination===Link?{prefetch:false}:{})} key={option.id} data-chat-new-option={option.id} onClick={e=>void choose(e,option)}>
      {!isCourse?<CoachChatPortrait coachId={option.id}/>:option.photo?
       // eslint-disable-next-line @next/next/no-img-element
       <img src={option.photo} width={42} height={42} alt="" loading="lazy" decoding="async"/>:<BookOpen size={23} aria-hidden="true"/>}
      <strong>{option.title}</strong>
      {busy===option.id?<small role="status">{t.opening}</small>:<ArrowRight size={17} aria-hidden="true"/>}
     </Destination>
    })}</div>
   </div>
  </dialog>
 </div>
}
