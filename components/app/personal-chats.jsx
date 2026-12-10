'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,MessageCircle,Phone,Flower2} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {getCoachPersona,localCoachText,coachSessionHref,normalizeCoachSettings} from '@/lib/coaching/persona-registry-public.mjs'
import {introductoryCoachHref} from '@/lib/coaching/goal-entry-link.mjs'
import {coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import {emptyChatOffer,selectPersonalCoachChatDraft} from '@/lib/app/personal-chats.mjs'
import {courseView,COURSE_COPY} from './my-page-course-view'
import CoachCompanion from './coach-companion'
import styles from './personal-chats.module.css'

const COPY={
 ru:{coaches:'Коучи',courses:'Курсы',free:'Бесплатно',coachOffer:'Начать общение с коучем бесплатно',coachDetail:'Выберите своего коуча и начните первый разговор.',discovery:'Начать курс самопознания бесплатно',discoveryDetail:'Исследуйте себя и отслеживайте личный прогресс.',reiki:'Начать курс «Практик Рейки» бесплатно',reikiDetail:'Пять уроков, медитации и практические упражнения.',call:'Позвонить',write:'Написать',continueChat:'Продолжить чат',newChat:'Новый чат',resumeDate:'Продолжение от',history:'История диалогов',open:'Открыть диалог',draft:'Незавершённая сессия',saved:'Сохранённая сессия',protocol:'Протокол сессии',protocolPartial:'Запись · может быть неполной',editProtocol:'Открыть протокол',loading:'Загружаем ваши чаты…',partial:'Часть истории недоступна. Обновите или откройте полный архив.',error:'Не удалось загрузить историю.',retry:'Обновить',guest:'Войдите, чтобы сохранить и увидеть свои диалоги и курсы.',archive:'Архив сессий',allCourses:'Все мои курсы',moreCoaches:'Выбрать другого коуча',moreCourses:'Выбрать курс',unknown:'Прогресс уточняется'},
 en:{coaches:'Coaches',courses:'Courses',free:'Free',coachOffer:'Start talking to a coach for free',coachDetail:'Choose your coach and start your first conversation.',discovery:'Start the free self-discovery course',discoveryDetail:'Explore yourself and track your personal progress.',reiki:'Start the free Reiki Practitioner course',reikiDetail:'Five lessons, meditations and practical exercises.',call:'Call',write:'Message',continueChat:'Continue chat',newChat:'New chat',resumeDate:'Continue from',history:'Conversation history',open:'Open conversation',draft:'Unfinished session',saved:'Saved session',protocol:'Session protocol',protocolPartial:'Record · may be incomplete',editProtocol:'Open protocol',loading:'Loading your chats…',partial:'Some history is unavailable. Refresh or open the full archive.',error:'Could not load your history.',retry:'Refresh',guest:'Sign in to save and view your conversations and courses.',archive:'Session archive',allCourses:'All my courses',moreCoaches:'Choose another coach',moreCourses:'Explore courses',unknown:'Progress unavailable'},
 es:{coaches:'Coaches',courses:'Cursos',free:'Gratis',coachOffer:'Empieza a hablar con un coach gratis',coachDetail:'Elige tu coach e inicia tu primera conversación.',discovery:'Empieza el curso gratis de autoconocimiento',discoveryDetail:'Conócete mejor y sigue tu progreso personal.',reiki:'Empieza el curso gratis de Practicante de Reiki',reikiDetail:'Cinco lecciones, meditaciones y ejercicios prácticos.',call:'Llamar',write:'Escribir',continueChat:'Continuar chat',newChat:'Nuevo chat',resumeDate:'Continuar desde',history:'Historial de conversaciones',open:'Abrir conversación',draft:'Sesión sin terminar',saved:'Sesión guardada',protocol:'Protocolo de sesión',protocolPartial:'Registro · puede estar incompleto',editProtocol:'Abrir protocolo',loading:'Cargando tus chats…',partial:'Parte del historial no está disponible. Actualiza o abre el archivo completo.',error:'No se pudo cargar tu historial.',retry:'Actualizar',guest:'Inicia sesión para guardar y ver tus conversaciones y cursos.',archive:'Archivo de sesiones',allCourses:'Todos mis cursos',moreCoaches:'Elegir otro coach',moreCourses:'Explorar cursos',unknown:'Progreso no disponible'}
}
function Offer({href,title,detail,Icon,t}){
 return <Link href={href} prefetch={false} className={styles.offer}><Icon size={29} aria-hidden="true"/><span><small>{t.free}</small><strong>{title}</strong><span>{detail}</span></span><ArrowRight size={19} aria-hidden="true"/></Link>
}
export default function PersonalChats({locale='en',accountId,authStatus,onAuthRetry}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],root='/'+lang
 const [tab,setTab]=useState('coaches'),[refresh,setRefresh]=useState(0),[state,setState]=useState(null)
 useEffect(()=>{
  if(authStatus!=='authenticated'||!accountId)return
  const controller=new AbortController()
  setState(null)
  appFetch('my-coach/chats',undefined,'GET',{accountId,signal:controller.signal}).then(value=>{
   if(value.accountId!==accountId||!Array.isArray(value.coaches)||!Array.isArray(value.courses))throw Error('INVALID_RESPONSE')
   if(!controller.signal.aborted)setState({owner:accountId,refresh,value})
  }).catch(()=>{if(!controller.signal.aborted)setState({owner:accountId,refresh,error:true})})
  return()=>controller.abort()
 },[accountId,authStatus,refresh])
 const current=authStatus==='authenticated'&&state?.owner===accountId&&state.refresh===refresh?state:null
 const value=current?.value,guest=authStatus==='guest',coaches=value?.coaches||[],courses=value?.courses||[]
 const coachOffer=emptyChatOffer({guest,ready:!!value,partial:value?.coachesPartial,count:coaches.length})
 const courseOffer=emptyChatOffer({guest,ready:!!value,partial:value?.coursesPartial,count:courses.length})
 const partial=tab==='coaches'?value?.coachesPartial:value?.coursesPartial
 const historyHref=root+'/app/my-coaching-plan?tab=reports'
 const allCoursesHref=root+'/my-page#courses'
 const date=stamp=>new Intl.DateTimeFormat(lang,{day:'numeric',month:'short',year:'numeric'}).format(new Date(stamp))
 return <section className={styles.root} data-personal-chats>
  <div className={styles.tabs} role="tablist" aria-label={lang==='ru'?'Чаты':lang==='es'?'Chats':'Chats'}>
   {['coaches','courses'].map(id=><button type="button" key={id} id={'personal-chats-tab-'+id} role="tab" aria-selected={tab===id} aria-controls={'personal-chats-panel-'+id} tabIndex={tab===id?0:-1} onClick={()=>setTab(id)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?'coaches':e.key==='End'?'courses':id==='coaches'?'courses':'coaches';setTab(next);document.getElementById('personal-chats-tab-'+next)?.focus()}}>{t[id]}</button>)}
  </div>
  {guest&&<p className={styles.note}>{t.guest}</p>}
  {!guest&&!current&&authStatus!=='unavailable'&&<p role="status" className={styles.note}>{t.loading}</p>}
  {(current?.error||authStatus==='unavailable')&&<p role="alert" className={styles.note}>{t.error} <button type="button" onClick={()=>authStatus==='unavailable'?onAuthRetry?.():setRefresh(n=>n+1)}>{t.retry}</button></p>}
  {partial&&<p role="status" className={styles.note}>{t.partial} <button type="button" onClick={()=>setRefresh(n=>n+1)}>{t.retry}</button></p>}
  <section id="personal-chats-panel-coaches" role="tabpanel" aria-labelledby="personal-chats-tab-coaches" hidden={tab!=='coaches'}>
   {coachOffer&&<Offer t={t} Icon={MessageCircle} href={root+'/my-coach'} title={t.coachOffer} detail={t.coachDetail}/>}
   {coaches.map(({coachId,sessions})=>{
    const p=getCoachPersona(coachId),name=localCoachText(p?.name,lang)
    if(!p||!name||!sessions.length)return null
    const latest=sessions[0],base=coachSessionHref(lang,coachId,normalizeCoachSettings(coachId))
    const resume=selectPersonalCoachChatDraft(sessions),exact=resume?.id||null
    const channel=(entry,id=null)=>base+'&entry='+entry+(id?'&chatDraft='+encodeURIComponent(id):'')
    const chat=channel('written-chat',exact),call=exact?channel('resume-call',exact):introductoryCoachHref(base)
    return <article className={styles.item} key={coachId} data-personal-coach={coachId}>
     <span className={styles.avatar} aria-hidden="true">{p.symbol}</span>
     <div className={styles.body}><strong>{name}</strong><small>{localCoachText(p.role,lang)}</small><small>{date(latest.at)} · {t[latest.state]}</small>
      {resume&&resume.id!==latest.id&&<small data-personal-chat-resume-date>{t.resumeDate} {date(resume.at)}</small>}
      <details><summary>{t.history} · {sessions.length}</summary>
       {sessions.map(s=>{const href=protocolPageHref(lang,s.id);return href?<div key={s.id}><Link className={styles.history} href={href} prefetch={false}>{date(s.at)} · {t[s.state]} <span>{s.state==='protocol'||s.state==='protocolPartial'?t.editProtocol:t.open}</span></Link>{s.canResumeChat===true&&s.state==='draft'&&<Link className={styles.more} href={channel('written-chat',s.id)} prefetch={false}>{t.continueChat}</Link>}</div>:null})}
      </details>
     </div>
     <div className={styles.actions}>
      <Link className={styles.action} href={chat} prefetch={false} data-personal-chat-write><MessageCircle size={16} aria-hidden="true"/>{exact?t.continueChat:t.write}</Link>
      {exact&&<Link className={styles.action} href={channel('written-chat')} prefetch={false} data-personal-chat-new>{t.newChat}</Link>}
      <Link className={styles.action} href={call} prefetch={false} data-personal-chat-call><Phone size={16} aria-hidden="true"/>{t.call}</Link>
     </div>
    </article>
   })}
   {value&&coaches.length>0&&<Link className={styles.more} href={root+'/my-coach'} prefetch={false}>{t.moreCoaches} <ArrowRight size={16}/></Link>}
   {value&&(coaches.length>0||partial)&&<Link className={styles.more} href={historyHref} prefetch={false}>{t.archive} <ArrowRight size={16}/></Link>}
   {value&&accountId&&<CoachCompanion accountId={accountId} locale={lang}/>}
  </section>
  <section id="personal-chats-panel-courses" role="tabpanel" aria-labelledby="personal-chats-tab-courses" hidden={tab!=='courses'}>
   {courseOffer&&<div className={styles.offers}>
    <Offer t={t} Icon={BookOpen} href={coachCourseEntryHref(lang,'self-discovery')} title={t.discovery} detail={t.discoveryDetail}/>
    <Offer t={t} Icon={Flower2} href={root+'/academy/reiki/free-practitioner-course'} title={t.reiki} detail={t.reikiDetail}/>
   </div>}
   {courses.map(c=>{
    const view=courseView(c,lang,COURSE_COPY[lang])
    if(!view?.href||!view.title)return null
    const Icon=view.Icon||BookOpen,known=Number.isInteger(c.percent)&&c.percent>=0&&c.percent<=100
    const action=COURSE_COPY[lang][c.state]||COURSE_COPY[lang].review
    return <article className={styles.item} key={c.key} data-personal-course={c.kind}>
     <span className={styles.avatar}><Icon size={24} aria-hidden="true"/></span>
     <div className={styles.body}><strong>{view.title}</strong><small>{view.detail||action}</small>
      <span className={styles.progress}>{known?<><progress value={c.percent} max="100" aria-label={COURSE_COPY[lang].progress}/><small>{c.percent}%</small></>:<small>{t.unknown}</small>}</span>
     </div>
     <Link className={styles.action} href={view.href} prefetch={false}>{action}<ArrowRight size={16} aria-hidden="true"/></Link>
    </article>
   })}
   {value&&courses.length>0&&<Link className={styles.more} href={root+'/my-coach'} prefetch={false}>{t.moreCourses} <ArrowRight size={16}/></Link>}
   {value&&(courses.length>0||partial)&&<Link className={styles.more} href={allCoursesHref} prefetch={false}>{t.allCourses} <ArrowRight size={16}/></Link>}
  </section>
 </section>
}
