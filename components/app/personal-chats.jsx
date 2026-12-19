'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,MessageCircle,Phone,Flower2,CheckCheck,Search,SlidersHorizontal} from 'lucide-react'
import {usePrivateCoachChats} from './use-private-coach-chats'
import {getCoachPersona,localCoachText,coachSessionHref,normalizeCoachSettings} from '@/lib/coaching/persona-registry-public.mjs'
import {introductoryCoachHref,coachChannelHref} from '@/lib/coaching/goal-entry-link.mjs'
import CoachChatPortrait from './coach-chat-portrait'
import {emptyChatOffer,selectPersonalCoachChatDraft,personalCoachChatMatches} from '@/lib/app/personal-chats.mjs'
import {courseView,COURSE_COPY} from './my-page-course-view'
import CourseChats from './course-chat'
import {PERSONAL_CHAT_TABS,stepPersonalChatTab} from '@/lib/app/messenger-chat-navigation.mjs'
import ChatNewPicker from './chat-new-picker'
import CoachCompanion from './coach-companion'
import CoachChatSignIn from './coach-chat-sign-in'
import CoachChatTelegram from '../coach-chat-telegram'
import styles from './personal-chats.module.css'

const COPY={
 ru:{coaches:'Коучи',courses:'Курсы',search:'Поиск чатов…',unreadOnly:'Только непрочитанные',noMatches:'Подходящих чатов нет.',free:'Бесплатно',coachOffer:'Начать общение с коучем бесплатно',coachDetail:'Выберите своего коуча и начните первый разговор.',discovery:'Начать курс самопознания бесплатно',discoveryDetail:'Исследуйте себя и отслеживайте личный прогресс.',reiki:'Начать курс «Практик Рейки» бесплатно',reikiDetail:'Пять уроков, медитации и практические упражнения.',call:'Позвонить',write:'Написать',continueChat:'Продолжить чат',newChat:'Новый чат',resumeDate:'Продолжение от',history:'История диалогов',open:'Открыть диалог',draft:'Незавершённая сессия',saved:'Сохранённая сессия',protocol:'Протокол сессии',protocolPartial:'Запись · может быть неполной',editProtocol:'Открыть протокол',loading:'Загружаем ваши чаты…',partial:'Часть истории недоступна. Обновите или откройте полный архив.',error:'Не удалось загрузить историю.',retry:'Обновить',guest:'Войдите, чтобы сохранить и увидеть свои диалоги и курсы.',archive:'Архив сессий',allCourses:'Все мои курсы',moreCoaches:'Выбрать другого коуча',moreCourses:'Выбрать курс',unknown:'Прогресс уточняется'},
 en:{coaches:'Coaches',courses:'Courses',search:'Search chats…',unreadOnly:'Unread only',noMatches:'No matching chats.',free:'Free',coachOffer:'Start talking to a coach for free',coachDetail:'Choose your coach and start your first conversation.',discovery:'Start the free self-discovery course',discoveryDetail:'Explore yourself and track your personal progress.',reiki:'Start the free Reiki Practitioner course',reikiDetail:'Five lessons, meditations and practical exercises.',call:'Call',write:'Message',continueChat:'Continue chat',newChat:'New chat',resumeDate:'Continue from',history:'Conversation history',open:'Open conversation',draft:'Unfinished session',saved:'Saved session',protocol:'Session protocol',protocolPartial:'Record · may be incomplete',editProtocol:'Open protocol',loading:'Loading your chats…',partial:'Some history is unavailable. Refresh or open the full archive.',error:'Could not load your history.',retry:'Refresh',guest:'Sign in to save and view your conversations and courses.',archive:'Session archive',allCourses:'All my courses',moreCoaches:'Choose another coach',moreCourses:'Explore courses',unknown:'Progress unavailable'},
 es:{coaches:'Coaches',courses:'Cursos',search:'Buscar chats…',unreadOnly:'Solo sin leer',noMatches:'No hay chats que coincidan.',free:'Gratis',coachOffer:'Empieza a hablar con un coach gratis',coachDetail:'Elige tu coach e inicia tu primera conversación.',discovery:'Empieza el curso gratis de autoconocimiento',discoveryDetail:'Conócete mejor y sigue tu progreso personal.',reiki:'Empieza el curso gratis de Practicante de Reiki',reikiDetail:'Cinco lecciones, meditaciones y ejercicios prácticos.',call:'Llamar',write:'Escribir',continueChat:'Continuar chat',newChat:'Nuevo chat',resumeDate:'Continuar desde',history:'Historial de conversaciones',open:'Abrir conversación',draft:'Sesión sin terminar',saved:'Sesión guardada',protocol:'Protocolo de sesión',protocolPartial:'Registro · puede estar incompleto',editProtocol:'Abrir protocolo',loading:'Cargando tus chats…',partial:'Parte del historial no está disponible. Actualiza o abre el archivo completo.',error:'No se pudo cargar tu historial.',retry:'Actualizar',guest:'Inicia sesión para guardar y ver tus conversaciones y cursos.',archive:'Archivo de sesiones',allCourses:'Todos mis cursos',moreCoaches:'Elegir otro coach',moreCourses:'Explorar cursos',unknown:'Progreso no disponible'}
}
function Offer({href,title,detail,Icon,t}){
 return <Link href={href} prefetch={false} className={styles.offer}><Icon size={29} aria-hidden="true"/><span><small>{t.free}</small><strong>{title}</strong><span>{detail}</span></span><ArrowRight size={19} aria-hidden="true"/></Link>
}
export default function PersonalChats({locale='en',accountId,authStatus,onAuthRetry,tab='coaches',onTabChange,orderCount}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],root='/'+lang
 const [refresh,setRefresh]=useState(0)
 const [testChatRequest,setTestChatRequest]=useState(0)
 const [query,setQuery]=useState(''),[unreadOnly,setUnreadOnly]=useState(false)
 const current=usePrivateCoachChats(authStatus==='authenticated'&&tab!=='orders'?accountId:null,null,refresh)
 const orderLabel=({ru:'Мои заказы',en:'My orders',es:'Mis pedidos'})[lang]
 const value=current?.value,guest=authStatus==='guest',coaches=value?.coaches||[],courses=value?.courses||[]
 const visibleCoaches=coaches.filter(({coachId,latest,readStatus,sessions})=>{
  const name=localCoachText(getCoachPersona(coachId)?.name,lang)
  return personalCoachChatMatches({name,preview:latest?.text||t[sessions?.[0]?.state],readStatus},query,unreadOnly)
 })
 const coachOffer=emptyChatOffer({guest,ready:!!value,partial:value?.coachesPartial,count:coaches.length})
 const courseOffer=emptyChatOffer({guest,ready:!!value,partial:value?.coursesPartial,count:courses.length})
 const partial=tab==='coaches'?value?.coachesPartial:value?.coursesPartial
 const historyHref=root+'/app/my-coaching-plan?tab=reports'
 const allCoursesHref=root+'/my-page#courses'
 const date=stamp=>new Intl.DateTimeFormat(lang,{day:'numeric',month:'short',year:'numeric'}).format(new Date(stamp))
 return <section className={styles.root} data-personal-chats>
  <div className={styles.chatTabBar}>
  <div className={styles.tabs} role="tablist" aria-label={lang==='ru'?'Чаты':lang==='es'?'Chats':'Chats'}>
   {PERSONAL_CHAT_TABS.map(id=><button type="button" key={id} id={'personal-chats-tab-'+id} role="tab" aria-selected={tab===id} aria-controls={id==='orders'?'hh-orders-panel':'personal-chats-panel-'+id} tabIndex={tab===id?0:-1} onClick={()=>onTabChange?.(id)} onKeyDown={e=>{
    const next=stepPersonalChatTab(id,e.key);if(!next)return
    e.preventDefault();onTabChange?.(next);document.getElementById('personal-chats-tab-'+next)?.focus()
   }}>{id==='orders'?orderLabel:t[id]}{id==='orders'&&orderCount>0&&<span className={styles.orderCount} aria-hidden="true">{orderCount>99?'99+':orderCount}</span>}</button>)}
  </div>
   {tab!=='orders'&&<ChatNewPicker key={lang+':'+tab+':'+(authStatus==='authenticated'?accountId||'guest':'guest')} kind={tab} locale={lang} accountId={authStatus==='authenticated'?accountId:null} onOpenTestChat={()=>setTestChatRequest(n=>n+1)}/>}
  </div>
  {tab!=='orders'&&<>
  {guest&&<><p className={styles.note}>{t.guest}</p><CoachChatSignIn locale={lang}/></>}
  {!guest&&!current&&authStatus!=='unavailable'&&<p role="status" className={styles.note}>{t.loading}</p>}
  {(current?.error||authStatus==='unavailable')&&<p role="alert" className={styles.note}>{t.error} <button type="button" onClick={()=>authStatus==='unavailable'?onAuthRetry?.():setRefresh(n=>n+1)}>{t.retry}</button></p>}
  {partial&&<p role="status" className={styles.note}>{t.partial} <button type="button" onClick={()=>setRefresh(n=>n+1)}>{t.retry}</button></p>}
  </>}
  <section id="personal-chats-panel-coaches" role="tabpanel" aria-labelledby="personal-chats-tab-coaches" hidden={tab!=='coaches'}>
   {authStatus==='authenticated'&&accountId&&<CoachChatTelegram key={accountId} accountId={accountId} locale={lang}/>}
   {coachOffer&&<Offer t={t} Icon={MessageCircle} href={root+'/my-coach'} title={t.coachOffer} detail={t.coachDetail}/>}
   {!!value&&coaches.length>0&&<div className={styles.searchBar} role="search" aria-label={t.search}>
    <label className={styles.searchField}><Search size={18} aria-hidden="true"/><input type="search" value={query} maxLength={120} aria-label={t.search} placeholder={t.search} data-personal-chat-search onChange={e=>setQuery(e.currentTarget.value)}/></label>
    <button type="button" className={styles.unreadFilter} aria-label={t.unreadOnly} title={t.unreadOnly} aria-pressed={unreadOnly} data-personal-chat-unread-filter onClick={()=>setUnreadOnly(v=>!v)}><SlidersHorizontal size={20} aria-hidden="true"/></button>
   </div>}
   {!!value&&coaches.length>0&&!visibleCoaches.length&&(query.trim()||unreadOnly)&&<p role="status" className={styles.note} data-personal-chat-no-matches>{t.noMatches}</p>}
   {visibleCoaches.map(({coachId,sessions,latest:message,readStatus})=>{
    const p=getCoachPersona(coachId),name=localCoachText(p?.name,lang)
    if(!p||!name||!sessions.length)return null
    const latest=sessions[0],base=coachSessionHref(lang,coachId,normalizeCoachSettings(coachId))
    const resume=selectPersonalCoachChatDraft(sessions),exact=resume?.id||null
    const chat=coachChannelHref(base,'written-chat',exact),call=exact?coachChannelHref(base,'resume-call',exact):introductoryCoachHref(base)
    const label=({ru:{you:'Вы: ',unread:'Непрочитано',read:'Прочитано'},en:{you:'You: ',unread:'Unread',read:'Read'},es:{you:'Tú: ',unread:'Sin leer',read:'Leído'}})[lang]
    return <article className={styles.chatRow} key={coachId} data-personal-coach={coachId}>
     <Link className={styles.chatLink} href={chat} prefetch={false} aria-label={name+' · '+t.continueChat} data-personal-chat-write>
      <CoachChatPortrait key={coachId} coachId={coachId}/>
      <span className={styles.chatMain}><span className={styles.chatTop}><strong>{name}</strong><time dateTime={message?.at||latest.at}>{date(message?.at||latest.at)}</time></span>
       <span className={styles.chatBottom}><span className={styles.chatPreview}>{message?(message.role==='user'?label.you:'')+message.text:t[latest.state]}</span>
        {readStatus==='unread'?<span className={styles.unreadDot} role="img" aria-label={label.unread} title={label.unread}/>:readStatus==='read'&&message?.role==='assistant'?<CheckCheck className={styles.readMark} size={17} role="img" aria-label={label.read}/>:null}
       </span>
      </span>
     </Link>
     <Link className={styles.chatCall} href={call} prefetch={false} aria-label={t.call+' · '+name} data-personal-chat-call><Phone size={19} aria-hidden="true"/></Link>
    </article>
   })}
   {value&&coaches.length>0&&<Link className={styles.more} href={root+'/my-coach'} prefetch={false}>{t.moreCoaches} <ArrowRight size={16}/></Link>}
   {value&&(coaches.length>0||partial)&&<Link className={styles.more} href={historyHref} prefetch={false}>{t.archive} <ArrowRight size={16}/></Link>}
   {value&&accountId&&<CoachCompanion accountId={accountId} locale={lang}/>}
  </section>
  <section id="personal-chats-panel-courses" role="tabpanel" aria-labelledby="personal-chats-tab-courses" hidden={tab!=='courses'}>
   {tab==='courses'&&<CourseChats key={lang+':'+(authStatus==='authenticated'?accountId||'guest':'guest')} locale={lang} accountId={authStatus==='authenticated'?accountId:null} testChatRequest={testChatRequest}/>}
   {courseOffer&&<div className={styles.offers}>
    <Offer t={t} Icon={Flower2} href={root+'/academy/reiki/free-practitioner-course'} title={t.reiki} detail={t.reikiDetail}/>
   </div>}
   {courses.filter(c=>c.kind!=='self-discovery'&&c.kind!=='business-efficiency').map(c=>{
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
