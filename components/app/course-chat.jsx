'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {ArrowLeft,ArrowRight,MessageCircle} from 'lucide-react'
import {COURSE_CHAT_IDS,courseChatCourse,isCourseChatStartCommand} from '@/lib/app/course-chat.mjs'
import styles from './course-chat.module.css'
import TestCourseChat,{TestChatCard} from './test-course-chat'

const COPY={
 ru:{label:'Чаты курсов',open:'Открыть чат',back:'К курсам',checking:'Проверяю, на каком занятии вы остановились…',yourNext:'Предлагаю пройти следующее занятие:',resume:'Предлагаю продолжить занятие:',lesson:'Занятие',go:'Пройти занятие',continue:'Продолжить занятие',input:'Ваш ответ',placeholder:'Напишите «пройти»',send:'Отправить',help:'Чтобы открыть это занятие, напишите «пройди» или «пройти».',login:'Войдите, чтобы я мог предложить ваше следующее занятие.',unknown:'Не удалось подтвердить следующее занятие.',none:'Сейчас нет подтверждённого следующего занятия. Проверьте программу курса.',retry:'Проверить снова',overview:'Открыть программу'},
 en:{label:'Course chats',open:'Open chat',back:'Back to courses',checking:'Checking where you left off…',yourNext:'Let’s take your next lesson:',resume:'Let’s continue your lesson:',lesson:'Lesson',go:'Start lesson',continue:'Continue lesson',input:'Your reply',placeholder:'Type “start”',send:'Send',help:'Type “start” or “continue” to open this lesson.',login:'Sign in so I can find your next lesson.',unknown:'Your next lesson could not be verified.',none:'There is no verified next lesson right now. Check the course programme.',retry:'Check again',overview:'Open programme'},
 es:{label:'Chats de cursos',open:'Abrir chat',back:'Volver a los cursos',checking:'Comprobando dónde te quedaste…',yourNext:'Te propongo hacer tu próxima lección:',resume:'Te propongo continuar esta lección:',lesson:'Lección',go:'Iniciar lección',continue:'Continuar lección',input:'Tu respuesta',placeholder:'Escribe “empezar”',send:'Enviar',help:'Escribe “empezar” o “continuar” para abrir esta lección.',login:'Inicia sesión para encontrar tu próxima lección.',unknown:'No pudimos verificar tu próxima lección.',none:'Por ahora no hay una próxima lección confirmada. Consulta el programa.',retry:'Comprobar de nuevo',overview:'Abrir programa'}
}

function CoursePhoto({course}) {
 // Existing optimized course images; decorative alongside the visible course title.
 // eslint-disable-next-line @next/next/no-img-element
 return <img className={styles.photo} src={course.photo} width={72} height={62} alt="" loading="lazy" decoding="async"/>
}

function CourseThread({id,locale,accountId,onBack}){
 const course=courseChatCourse(id,locale),t=COPY[locale],router=useRouter()
 const [result,setResult]=useState(null),[retry,setRetry]=useState(0),[message,setMessage]=useState(''),[hint,setHint]=useState(false)
 const navigating=useRef(false)
 useEffect(()=>{
  if(!accountId)return
  let request,channel,closed=false
  function clear(){request?.abort();request=null;navigating.current=false;setResult(null);setMessage('');setHint(false)}
  function read(){
   if(closed||request||document.visibilityState==='hidden')return
   const controller=new AbortController()
   request=controller
   import('@/lib/app/course-chat-progress').then(({loadCourseChatLesson})=>
    controller.signal.aborted?null:loadCourseChatLesson({id,locale,accountId,signal:controller.signal})
   ).then(lesson=>{
    if(request===controller&&!controller.signal.aborted)setResult({accountId,id,locale,retry,lesson})
   }).catch(()=>{
    if(request===controller&&!controller.signal.aborted)setResult({accountId,id,locale,retry,error:true})
   })
  }
  const visibility=()=>document.visibilityState==='hidden'?clear():read()
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out'||e.data==='account-changed'){closed=true;clear()}}}catch{}
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',clear)
  window.addEventListener('pageshow',read)
  read()
  return ()=>{
   closed=true;request?.abort();channel?.close()
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',clear)
   window.removeEventListener('pageshow',read)
  }
 },[id,locale,accountId,retry])
 const current=accountId&&result?.accountId===accountId&&result.id===id&&result.locale===locale&&result.retry===retry?result:null
 const lesson=current?.lesson
 function submit(e){
  e.preventDefault()
  if(!lesson||navigating.current)return
  if(!isCourseChatStartCommand(message,locale)){setHint(true);return}
  navigating.current=true
  setHint(false);setMessage('')
  router.push(lesson.href)
 }
 return <article className={styles.thread} data-course-chat-thread={id} aria-label={course.title}>
  <button type="button" className={styles.back} onClick={onBack}><ArrowLeft size={18} aria-hidden="true"/>{t.back}</button>
  <div className={styles.header}><CoursePhoto course={course}/><div><strong>{course.title}</strong><small>{course.detail}</small></div></div>
  <div className={styles.bubble} aria-live="polite">
   {lesson?<><p>{lesson.resume?t.resume:t.yourNext}</p><strong>{t.lesson} {lesson.number}. {lesson.title}</strong></>:<p>{!accountId?t.login:!current?t.checking:current.error?t.unknown:t.none}</p>}
   {current?.error&&<button type="button" className={styles.back} onClick={()=>{setHint(false);setRetry(n=>n+1)}}>{t.retry}</button>}
  </div>
  {lesson?<><Link className={styles.primary} prefetch={false} href={lesson.href} data-course-chat-lesson>{lesson.resume?t.continue:t.go}<ArrowRight size={17} aria-hidden="true"/></Link>
   <form className={styles.form} onSubmit={submit}>
    <input aria-label={t.input} maxLength={120} value={message} onChange={e=>{setMessage(e.currentTarget.value);setHint(false)}} placeholder={t.placeholder} autoComplete="off"/>
    <button type="submit" disabled={!message.trim()}>{t.send}</button>
   </form>
   {hint&&<p role="status" className={styles.hint}>{t.help}</p>}
  </>:(!accountId||current)&&<Link href={course.href} prefetch={false} className={styles.back}>{t.overview}<ArrowRight size={16} aria-hidden="true"/></Link>}
 </article>
}

export default function CourseChats({locale,accountId,testChatRequest=0}){
 const [selected,setSelected]=useState(null)
 const seenTestRequest=useRef(testChatRequest)
 useEffect(()=>{
  if(seenTestRequest.current===testChatRequest)return
  seenTestRequest.current=testChatRequest;setSelected('tests')
 },[testChatRequest])
 const t=COPY[locale]
 if(selected==='tests')return <TestCourseChat key={accountId||'guest'} accountId={accountId} locale={locale} onBack={()=>setSelected(null)}/>
 if(selected)return <CourseThread key={selected} id={selected} accountId={accountId} locale={locale} onBack={()=>setSelected(null)}/>
 return <section className={styles.directory} aria-label={t.label}>
  <TestChatCard locale={locale} onOpen={()=>setSelected('tests')}/>
  {COURSE_CHAT_IDS.map(id=>{
   const course=courseChatCourse(id,locale)
   return <button className={styles.row} type="button" key={id} data-course-chat-open={id} aria-label={t.open+' · '+course.title} onClick={()=>setSelected(id)}>
    <CoursePhoto course={course}/><span><strong>{course.title}</strong><small>{course.detail}</small></span><MessageCircle size={19} aria-hidden="true"/>
   </button>
  })}
 </section>
}
