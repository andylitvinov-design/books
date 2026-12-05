'use client'
import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BarChart3,LockKeyhole,Pencil,Play,Target,UserRound,Video,BookOpen,Heart,CalendarDays,MessageCircle,Fingerprint,Settings,Bell,Globe,ShieldCheck,Download,ChevronRight,Leaf,FlaskConical,Trophy} from 'lucide-react'
import {appFetch,getCabinetBootstrap} from '@/lib/app/client-fetch'
import {buildProfileAssessmentView} from '@/lib/profile/profile-assessment-view'
import styles from './profile-personal-summary.module.css'
import MyPageCourses from './my-page-courses'
import MyPageDaybook from './my-page-daybook'
import MyPageClientProfile from './my-page-client-profile'
import MyPageAcquaintanceProfile from './my-page-acquaintance-profile'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {coachCourseFocusLabel} from '@/lib/coaching/coach-course-journey.mjs'
import {selectLastCoachSession} from '@/lib/app/my-page-session-history.mjs'

const COPY={
 ru:{about:'Обо мне',emptyBio:'Расскажите о себе в настройках своей странички.',edit:'Редактировать',privacy:'Личная страничка · ваши данные',goal:'Моя терапевтическая задача',goalEmpty:'Текст личной задачи пока не указан. Сформулировать направление работы можно в «Моём пути».',goalNote:'Самооценка выбранной цели — не диагноз и не результат теста.',goalLink:'Мой путь',goalRatings:['Ясность цели','Мотивация к цели','Уверенность в достижении цели'],tests:'Результаты моих тестов',testsEmpty:'Пока нет завершённых профессиональных тестов.',testsNote:'Это позиции в шкалах отдельных опросников, а не общий процент здоровья.',allTests:'Мои тесты',videos:'Мои видео и медитации',allVideos:'Все мои видео',videosEmpty:'Сохранённых видео пока нет.',open:'Смотреть',add:'Добавить на страничку',private:'Приватно',videoError:'Видео пока недоступно. Откройте его в библиотеке.',editIntro:'Настроить мою страничку',wait:'Загружаем личные результаты…',resultError:'Не удалось загрузить результаты. Откройте «Мои тесты».',personal:'Мои личные материалы',themes:{energy:'Энергия',relationships:'Отношения',goals:'Цели',money:'Деньги',health:'Самочувствие',life:'Жизнь'}},
 en:{about:'About me',emptyBio:'Add a short introduction in your page settings.',edit:'Edit page',privacy:'My private page',goal:'My therapy focus',goalEmpty:'No personal focus statement is saved here yet. You can explore your direction in My Path.',goalNote:'Personal goal self-ratings are not diagnoses or questionnaire results.',goalLink:'My Path',goalRatings:['Goal clarity','Motivation','Confidence'],tests:'My test results',testsEmpty:'No completed professional questionnaires yet.',testsNote:'Each bar shows a position within that questionnaire scale, not an overall health score.',allTests:'My tests',videos:'My videos and meditations',allVideos:'All my videos',videosEmpty:'No saved videos yet.',open:'Play',add:'Add to my page',private:'Private',videoError:'Could not open this video. Please try the video library.',editIntro:'Edit my page',wait:'Loading private results…',resultError:'Results are unavailable. Open My Tests.',personal:'My private materials',themes:{energy:'Energy',relationships:'Relationships',goals:'Goals',money:'Money',health:'Wellbeing',life:'Life'}},
 es:{about:'Sobre mí',emptyBio:'Añade una presentación breve en los ajustes.',edit:'Editar página',privacy:'Mi página privada',goal:'Mi objetivo terapéutico',goalEmpty:'Aún no has definido aquí una meta personal. Puedes trabajarla en Mi ruta.',goalNote:'Las autoevaluaciones no son diagnósticos ni resultados de pruebas.',goalLink:'Mi ruta',goalRatings:['Claridad de la meta','Motivación','Confianza'],tests:'Resultados de mis pruebas',testsEmpty:'Aún no hay cuestionarios profesionales completados.',testsNote:'Cada barra representa la escala de su prueba, no un porcentaje de salud.',allTests:'Mis pruebas',videos:'Mis vídeos y meditaciones',allVideos:'Todos mis vídeos',videosEmpty:'No hay vídeos guardados.',open:'Reproducir',add:'Añadir a mi página',private:'Privado',videoError:'No se puede abrir el vídeo. Prueba desde la biblioteca.',editIntro:'Editar página',wait:'Cargando resultados privados…',resultError:'No fue posible cargar los resultados. Abre Mis pruebas.',personal:'Mis materiales privados',themes:{energy:'Energía',relationships:'Relaciones',goals:'Metas',money:'Dinero',health:'Bienestar',life:'Vida'}}
}
const images=['imageSea','imageForest','imageLotus']
const formatNumber=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2})
export default function ProfilePersonalSummary({locale='en',profile={},data={},onEdit,onAddVideo,busy=false,section='',daybookMode=false,settingsExtra=null}){
 const language=Object.hasOwn(COPY,locale)?locale:'en'
 const t=COPY[language]
 const dashboard=({
  en:{goals:'Goals',well:'Well-being',progress:'Progress',journal:'Journal',resources:'Resources',today:'My Today',todayText:'Your next step towards well-being',guideAction:'Open My Coach',sessions:'My Sessions',sessionsText:'Coaching · Therapy · Protocols',coachProtocols:'AI coach protocols and drafts',settings:'Settings & More',settingsText:'Language · Privacy · My data',profile:'My Profile',profileText:'About me · Wishes · Values',reports:'My Reports',reportsText:'Personal analysis & results',todayPlan:'My daily plan'},
  ru:{goals:'Цели',well:'Самочувствие',progress:'Прогресс',journal:'Дневник',resources:'Ресурсы',today:'Мой день',todayText:'Следующий шаг к хорошему самочувствию',guideAction:'Открыть коуча',sessions:'Мои сессии',sessionsText:'Коучинг · Терапия · Протоколы',coachProtocols:'Протоколы и черновики AI-коуча',settings:'Настройки',settingsText:'Язык · Приватность · Данные',profile:'Мой профиль',profileText:'Обо мне · Желания · Ценности',reports:'Мои отчёты',reportsText:'Личный анализ и результаты',todayPlan:'План на день'},
  es:{goals:'Metas',well:'Bienestar',progress:'Progreso',journal:'Diario',resources:'Recursos',today:'Mi día',todayText:'Tu próximo paso hacia el bienestar',guideAction:'Abrir mi coach',sessions:'Mis sesiones',sessionsText:'Coaching · Terapia · Protocolos',coachProtocols:'Protocolos y borradores del coach IA',settings:'Ajustes y más',settingsText:'Idioma · Privacidad · Mis datos',profile:'Mi perfil',profileText:'Sobre mí · Deseos · Valores',reports:'Mis informes',reportsText:'Análisis personal y resultados',todayPlan:'Mi plan diario'}
 })[language]
 const appLocale=language==='es'?'en':language
 const [privateState,setPrivateState]=useState({loading:true,bootstrap:null,goals:null,failed:false})
 const accountId=data?.accountId||data?.page?.account_id
 const [courseSummary,setCourseSummary]=useState(null)
 const [daily,setDaily]=useState(null)
 const extras=({
 en:{focus:'My Focus',choose:'Choose a goal',last:'Last Session',noSession:'No saved sessions yet',draft:'Saved · not reviewed',reviewed:'Reviewed',lastSaved:'Last saved',historyPartial:'Some sessions could not be loaded',noTasks:'No saved plan today',unavailable:'Unavailable',loading:'Loading…',done:'Courses completed',of:'of',details:'Details',profile:'My Profile',notifications:'Notifications',language:'Language',privacy:'Privacy',data:'My Data',with:'With',session:'Session',plan:'My plan',unreviewed:'Saved coaching session',unknown:'Progress unavailable'},
 ru:{focus:'Мой фокус',choose:'Выбрать цель',last:'Последняя сессия',noSession:'Пока нет сохранённых сессий',draft:'Сохранена · не проверена',reviewed:'Проверена',lastSaved:'Сохранено',historyPartial:'Часть сессий не загрузилась',noTasks:'Нет сохранённого плана на сегодня',unavailable:'Недоступно',loading:'Загрузка…',done:'Курсов завершено',of:'из',details:'Подробнее',profile:'Профиль',notifications:'Уведомления',language:'Язык',privacy:'Приватность',data:'Мои данные',with:'С коучем',session:'Сессия',plan:'Мой план',unreviewed:'Сохранённая сессия',unknown:'Прогресс недоступен'},
 es:{focus:'Mi enfoque',choose:'Elegir meta',last:'Última sesión',noSession:'Sin sesiones guardadas',draft:'Guardada · sin revisar',reviewed:'Revisada',lastSaved:'Último guardado',historyPartial:'No se pudieron cargar algunas sesiones',noTasks:'Sin plan guardado hoy',unavailable:'No disponible',loading:'Cargando…',done:'Cursos completados',of:'de',details:'Detalles',profile:'Mi perfil',notifications:'Avisos',language:'Idioma',privacy:'Privacidad',data:'Mis datos',with:'Con',session:'Sesión',plan:'Mi plan',unreviewed:'Sesión guardada',unknown:'Progreso no disponible'}
 })[language]
 useEffect(()=>{
  if(!accountId)return
  const controller=new AbortController(),options={accountId,signal:controller.signal}
  const now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
  Promise.allSettled([
   appFetch('daybook-daily?day='+encodeURIComponent(day),undefined,'GET',options),
   fetch('/api/app/my-coach/protocol',{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'x-hh-account-id':accountId}}).then(r=>{if(!r.ok)throw Error('PROTOCOL_UNAVAILABLE');return r.json()}),
   fetch('/api/app/my-coach/draft?view=summary',{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'x-hh-account-id':accountId}}).then(r=>{if(!r.ok)throw Error('DRAFT_UNAVAILABLE');return r.json()})
  ]).then(([d,p,q])=>{
   if(controller.signal.aborted)return
   const reviewed=p.status==='fulfilled'&&Array.isArray(p.value?.protocols)?p.value.protocols.filter(x=>x?.provenance==='client_reviewed_dialogue'&&Number.isFinite(Date.parse(x.completedAt))).sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt)):null
   const drafts=q.status==='fulfilled'&&Array.isArray(q.value?.drafts)?q.value.drafts:null
   setDaily({owner:accountId,intention:d.status==='fulfilled'&&d.value?.intention?.localDay===day?d.value.intention:null,failed:d.status==='rejected',protocol:selectLastCoachSession(reviewed,drafts),protocolFailed:reviewed===null||drafts===null})
  })
  return ()=>controller.abort()
 },[accountId,language])
 const summary=courseSummary?.owner===accountId?courseSummary:null
 const currentDaily=daily?.owner===accountId?daily:null
 const actions=Array.isArray(summary?.plan?.actions)?summary.plan.actions:[]
 const todayActions=(currentDaily?.intention?.actionIds||[]).slice(0,3).map(id=>actions.find(a=>a.id===id)).filter(a=>typeof a?.description==='string'&&a.description.trim())
 const last=currentDaily?.protocol
 const coach=last?getCoachPersona(last.personaId):null
 const coachName=coach?localCoachText(coach.name,language):extras.session
 let sessionTopic=extras.session
 if(last?.courseSessionId){try{sessionTopic=coachCourseFocusLabel(last.courseSessionId,language)||extras.session}catch{}}
 const sessionDuration=Number.isInteger(last?.durationSeconds)&&last.durationSeconds>0&&last.durationSeconds<=7200?Math.floor(last.durationSeconds/60)+':'+String(last.durationSeconds%60).padStart(2,'0'):null
 const coachPhoto=({mira:'my-coach-mira-rail.webp',max:'my-coach-max-rail.webp',sofia:'my-coach-sofia-rail.webp',alex:'my-coach-alex-rail.webp'})[last?.personaId]
 const focus=summary?.focus
 const [playing,setPlaying]=useState(null)
 const [videoError,setVideoError]=useState('')
 const [loadingVideo,setLoadingVideo]=useState('')
 useEffect(()=>{
  if(!accountId)return
  const controller=new AbortController()
  Promise.allSettled([getCabinetBootstrap('portrait'),appFetch('development-goals',undefined,'GET',{accountId,signal:controller.signal})]).then(([a,b])=>{
   if(controller.signal.aborted)return
   const bootstrap=a.status==='fulfilled'&&a.value?.account?.id===accountId?a.value:null
   setPrivateState({loading:false,bootstrap,goals:b.status==='fulfilled'?b.value?.goals:null,failed:!bootstrap})
  })
  return ()=>controller.abort()
 },[accountId])
 const measured=useMemo(()=>privateState.bootstrap?buildProfileAssessmentView(privateState.bootstrap,appLocale).measured.slice(0,4):[],[privateState.bootstrap,appLocale])
 const checkin=privateState.goals?.goalCheckin
 const name=String(profile.displayName||data?.suggested?.name||'').trim()
 const bio=String(profile.bio||'').trim()
 const videos=Array.isArray(data?.videos)?data.videos:[]
 const [failedPhoto,setFailedPhoto]=useState('')
 const photo=typeof data?.profilePhotoUrl==='string'&&data.profilePhotoUrl!==failedPhoto?data.profilePhotoUrl:null
 const achievements=Array.isArray(data?.items)&&data.items.length<100?data.items.filter(item=>item?.kind==='achievement').length:null
 const hub=({
  en:{edit:'Edit Profile',courses:'My Courses',coursesDetail:'Learning programs & progress',active:n=>n+' active',goals:'My Goals',goalsDetail:'Goals and achievements',goalCount:n=>n+' '+(n===1?'goal':'goals'),achievements:n=>n+' '+(n===1?'achievement':'achievements'),reports:'Test Results and Reports',reportsDetail:'Assessments & personal insights',sessions:'Session History',sessionsDetail:'Coaching & therapy sessions',resources:'Personal Resources',resourcesDetail:'Saved practices & tools',settings:'Settings',settingsDetail:'Account, preferences & privacy'},
  ru:{edit:'Редактировать',courses:'Мои курсы',coursesDetail:'Обучение и прогресс',active:n=>'Активных: '+n,goals:'Мои цели',goalsDetail:'Цели и достижения',goalCount:n=>'Целей: '+n,achievements:n=>'Достижений: '+n,reports:'Тесты и отчёты',reportsDetail:'Диагностика и личные результаты',sessions:'История сессий',sessionsDetail:'Коучинг и терапия',resources:'Личные ресурсы',resourcesDetail:'Практики и материалы',settings:'Настройки',settingsDetail:'Аккаунт и приватность'},
  es:{edit:'Editar perfil',courses:'Mis cursos',coursesDetail:'Aprendizaje y progreso',active:n=>n+' activos',goals:'Mis metas',goalsDetail:'Metas y logros',goalCount:n=>n+' '+(n===1?'meta':'metas'),achievements:n=>n+' '+(n===1?'logro':'logros'),reports:'Resultados e informes',reportsDetail:'Evaluaciones y resultados',sessions:'Historial de sesiones',sessionsDetail:'Coaching y terapia',resources:'Recursos personales',resourcesDetail:'Prácticas y materiales',settings:'Ajustes',settingsDetail:'Cuenta y privacidad'}
 })[language]
 async function openVideo(id){
  if(loadingVideo)return
  if(playing?.id===id){setPlaying(null);return}
  setVideoError('')
  setLoadingVideo(id)
  try{
   const record=await appFetch('personal-videos/'+id)
   if(!record?.url)throw Error('VIDEO_URL_MISSING')
   setPlaying({id,url:record.url})
  }catch{setVideoError(t.videoError)}
  finally{setLoadingVideo('')}
 }
 return <div className={styles.root} data-profile-personal-social data-private-profile-only>
   <div hidden={!daybookMode}><MyPageDaybook active={daybookMode} locale={language} summary={summary} actions={todayActions} loading={!currentDaily||!summary?.ready} unavailable={Boolean(currentDaily?.failed||summary?.planFailed||summary?.partial)}/></div>
   <section hidden={daybookMode} className={styles.hero} aria-label={dashboard.profile} data-profile-hero>
    <div className={styles.intro}>
     <div className={styles.cover} aria-hidden="true"/>
     <span className={styles.avatar} data-has-photo={Boolean(photo)} aria-hidden="true">
      {photo?<img src={photo} alt="" referrerPolicy="no-referrer" onError={()=>setFailedPhoto(photo)}/>:name?Array.from(name)[0].toUpperCase():<UserRound size={32}/>}
     </span>
     <div className={styles.identityText}>
      <a href="#my-profile" className={styles.identityLink} aria-label={dashboard.profile+' · '+t.privacy}>
       <span className={styles.eyebrow}><LockKeyhole size={14} aria-hidden="true"/>{dashboard.profile}</span>
       <h1>{name||t.personal}</h1>
      </a>
      {focus&&<Link className={styles.focusLine} href={'/'+appLocale+'/app/my-coaching-plan'} prefetch={false}>{extras.focus}: {focus}</Link>}
      {bio&&<p className={styles.bioPreview}>{bio}</p>}
      <div className={styles.heroActions}>
       <button type="button" onClick={onEdit} className={styles.primary}><Pencil size={16} aria-hidden="true"/>{hub.edit}</button>
      </div>
     </div>
    </div>
   </section>
   <nav hidden={daybookMode} className={styles.profileCards} aria-label={t.personal} data-my-page-dashboard-grid>
    {[
      [BookOpen,hub.courses,hub.coursesDetail,'my-courses','courses',summary?.active==null?null:hub.active(summary.active)],
      [Target,hub.goals,focus||hub.goalsDetail,'my-wellbeing','goals',summary?.goalCount==null?null:hub.goalCount(summary.goalCount)],
      [FlaskConical,hub.reports,hub.reportsDetail,'my-reports','reports',null],
      [CalendarDays,hub.sessions,hub.sessionsDetail,'my-sessions','sessions',null],
      [Leaf,hub.resources,hub.resourcesDetail,'my-resources','resources',null],
      [Settings,hub.settings,hub.settingsDetail,'my-settings','settings',null]
    ].map(([Icon,title,subtitle,id,art,count])=>{
      const secondary=art==='resources'||art==='settings'
      return <a key={id} data-profile-card={art} href={art==='goals'?'/'+appLocale+'/app/my-coaching-plan':'#'+id} className={styles.profileCard} aria-current={section===id?'location':undefined}>
       <span className={styles.profileArt} data-art={art} aria-hidden="true">{secondary&&<Icon size={27}/>}</span>
       <span className={styles.profileBody}>
        <span className={styles.profileHeading}>{!secondary&&<Icon size={21} aria-hidden="true"/>}<strong>{title}</strong>{count!==null&&<span className={styles.profileCount}>{count}</span>}</span>
        <small>{subtitle}</small>
        {art==='courses'&&summary?.percent!=null&&<span className={styles.profileProgress}><span className={styles.track} aria-label={summary.done+' / '+summary.total+' '+extras.done}><span style={{width:summary.percent+'%'}}/></span><span className={styles.percent} title={extras.done}>{summary.percent}%</span></span>}
        {art==='goals'&&achievements>0&&<span className={styles.achievement}><Trophy size={15} aria-hidden="true"/>{hub.achievements(achievements)}</span>}
       </span><ChevronRight size={18} aria-hidden="true"/>
      </a>
    })}
   </nav>
   <div hidden={daybookMode||section!=='my-courses'}><MyPageCourses locale={language} accountId={accountId} onSummary={setCourseSummary}/></div>
   <div id="my-profile" tabIndex={-1} hidden={section!=='my-profile'} className={styles.panel}>
    <section className={styles.card}><header className={styles.heading}><UserRound size={22} aria-hidden="true"/><h2>{t.about}</h2></header>
     <p className={styles.biography}>{bio||t.emptyBio}</p>
     <button type="button" className={styles.primary} onClick={onEdit}>{hub.edit}</button>
    </section>
    <nav className={styles.shortcuts} aria-label={t.personal} data-my-page-dashboard-shortcuts>
     {[[Fingerprint,t.goalLink,'/'+appLocale+'/app/portrait?space=path'],[Target,dashboard.goals,'/'+appLocale+'/app/my-coaching-plan'],[Heart,dashboard.well,'#my-wellbeing'],[BarChart3,dashboard.progress,'#my-progress']].map(([Icon,label,href])=>href.startsWith('#')?<a key={href} href={href}><Icon size={22} aria-hidden="true"/><span>{label}</span></a>:<Link key={href} href={href} prefetch={false}><Icon size={22} aria-hidden="true"/><span>{label}</span></Link>)}
    </nav>
    <MyPageClientProfile key={'client-profile:'+(accountId||'guest')} locale={language} accountId={accountId}/>
    {accountId && <MyPageAcquaintanceProfile key={'acquaintance-profile:'+accountId} locale={language} accountId={accountId}/>}
   </div>
   <div id="my-reports" tabIndex={-1} hidden={section!=='my-reports'} className={styles.card}>
    <header className={styles.heading}><BarChart3 size={22} aria-hidden="true"/><h2>{dashboard.reports}</h2></header>
    <Link className={styles.more} href={'/'+appLocale+'/app/portrait?space=reports'} prefetch={false}>{dashboard.reportsText}<ArrowRight size={16} aria-hidden="true"/></Link>
   </div>
   <section hidden={section!=='my-progress'&&section!=='my-reports'} className={styles.card} id="my-progress" tabIndex={-1} data-my-page-overall-progress>
    <header className={styles.heading}><BarChart3 size={20} aria-hidden="true"/><h2>{dashboard.progress}</h2></header>
    <div className={styles.progressBody}><span className={styles.overallRing} style={{'--completed':summary?.percent??0}}><strong>{summary?.percent==null?'—':summary.percent+'%'}</strong></span><span>{summary?.percent==null?extras.unknown:<>{summary.done} {extras.of} {summary.total}<br/>{extras.done}</>}</span></div>
    <a className={styles.tileLink} href="#my-courses">{extras.details}<ArrowRight size={16}/></a>
   </section>
   <section className={styles.card} id="my-sessions" tabIndex={-1} hidden={section!=='my-sessions'} data-my-page-sessions>
    <header className={styles.heading}><MessageCircle size={20} aria-hidden="true"/><h2>{extras.last}</h2></header>
    {last?<div className={styles.sessionBody}><span className={styles.coachPortrait} aria-hidden="true" style={coachPhoto?{backgroundImage:'url(/images/holistic-house/'+coachPhoto+')'}:undefined}>{!coachPhoto&&<UserRound size={22}/>}</span><span><strong>{extras.with} {coachName}</strong><small>{!last.startedAt&&last.status==='draft'?extras.lastSaved+' · ':''}{new Date(last.startedAt||last.date).toLocaleString(language,{dateStyle:'medium',timeStyle:'short'})}</small><small>{sessionTopic}{sessionDuration?' · '+sessionDuration:''}</small><small>{last.status==='draft'?extras.draft:extras.reviewed}</small></span></div>:<p>{!currentDaily?extras.loading:currentDaily.protocolFailed?extras.unavailable:extras.noSession}</p>}
    <Link className={styles.tileLink} href={'/'+appLocale+'/app/my-coaching-plan?tab=reports'} prefetch={false} data-my-page-coach-protocols aria-label={dashboard.coachProtocols}>{dashboard.coachProtocols}<ArrowRight size={16} aria-hidden="true"/></Link>
    {last&&currentDaily.protocolFailed&&<p role="status">{extras.historyPartial}</p>}
     <Link className={styles.tileLink} href={'/'+appLocale+'/app/portrait?space=sessions'} prefetch={false}>{dashboard.sessions}<ArrowRight size={16} aria-hidden="true"/></Link>
   </section>
   <section className={styles.card} id="my-settings" tabIndex={-1} hidden={section!=='my-settings'} data-my-page-settings><header className={styles.heading}><Settings size={22} aria-hidden="true"/><h2>{hub.settings}</h2></header>
    <div className={styles.settingsGrid}><button type="button" onClick={onEdit}><UserRound size={23}/><span>{extras.profile}</span></button>{[[Bell,extras.notifications,'#hh-settings-messengers'],[Globe,extras.language,'#hh-settings-account'],[ShieldCheck,extras.privacy,'#hh-settings-more'],[Download,extras.data,'#hh-settings-more']].map(([Icon,label,hash])=><Link key={label} href={'/'+appLocale+'/app/settings'+hash} prefetch={false}><Icon size={23}/><span>{label}</span></Link>)}</div>
    {settingsExtra&&<div className={styles.settingsExtra} data-my-page-coaching-allowance>{settingsExtra}</div>}
   </section>
   <section className={styles.card} id="my-wellbeing" tabIndex={-1} hidden={section!=='my-wellbeing'} aria-label={t.goal}>
     <header className={styles.heading}><Target size={23} aria-hidden="true"/><h2>{t.goal}</h2><Link href={'/'+appLocale+'/app/portrait?space=path'} aria-label={t.goalLink}><ArrowRight size={20}/></Link></header>
     <p className={styles.goalEmpty}>{t.goalEmpty}</p>
     {checkin?.values?<div className={styles.ratings}>
        {['clarity','motivation','confidence'].map((key,i)=><div className={styles.rating} key={key}><span>{t.goalRatings[i]}</span><strong>{checkin.values[key]} / 10</strong></div>)}
       </div>:null}
     {checkin?.values?<p className={styles.hint}>{t.goalNote}</p>:null}
   </section>
   <section hidden={section!=='my-wellbeing'} className={styles.card} data-daybook-dual-vector-entry>
     <header className={styles.heading}><Target size={23} aria-hidden="true"/>
       <h2>{appLocale==='ru'?'Два вектора развития':language==='es'?'Dos vectores de desarrollo':'Two development vectors'}</h2>
       <Link href={'/'+appLocale+'/development-vectors'} aria-label="Development vectors"><ArrowRight size={20}/></Link>
     </header>
     <p className={styles.goalEmpty}>{appLocale==='ru'
      ?'Внутреннее: 8 смысловых осей. Внешнее: 8 жизненных сфер. Оцените «сейчас» и «хочу» отдельно.'
      :language==='es'?'Interior: 8 ejes. Exterior: 8 áreas de vida. Evalúa ahora y deseado.':
       'Inner: 8 meaning axes. Outer: 8 life areas. Rate now and desired separately.'}</p>
     <Link className={styles.more} href={'/'+appLocale+'/development-vectors'}>
       {appLocale==='ru'?'Заполнить самостоятельно или с коучем':language==='es'?'Completar con preguntas guiadas':'Fill in alone or with guided questions'}
       <ArrowRight size={16}/></Link>
   </section>
   <section className={styles.card} hidden={section!=='my-progress'&&section!=='my-reports'} aria-label={t.tests}>
     <header className={styles.heading}><BarChart3 size={23} aria-hidden="true"/><h2>{t.tests}</h2><Link href={'/'+appLocale+'/app/tests'} aria-label={t.allTests}><ArrowRight size={20}/></Link></header>
     {privateState.loading?<p className={styles.hint} role="status">{t.wait}</p>:
      privateState.failed?<p className={styles.empty}>{t.resultError}</p>:
      measured.length?<div className={styles.measures}>{measured.map(item=><Link key={item.key} href={'/'+appLocale+'/app/results/'+encodeURIComponent(item.sourceResultId)} className={styles.measure}>
       <span className={styles.measureTop}><span>{item.label}</span><strong>{formatNumber(item.value)} / {formatNumber(item.max)}</strong></span>
       {item.displayKind==='screening-count'?<small>{item.screeningLabel||item.testTitle}</small>:
        <span className={styles.track} aria-hidden="true"><span style={{width:(Math.max(0,Math.min(1,item.ratio))*100)+'%'}}/></span>}
       <small>{item.testTitle}</small>
      </Link>)}</div>:<p className={styles.empty}>{t.testsEmpty}</p>}
     <p className={styles.hint}>{t.testsNote}</p>
     <Link href={'/'+appLocale+'/app/tests'} className={styles.more}>{t.allTests}<ArrowRight size={16}/></Link>
   </section>
   <section className={styles.card} id="my-resources" tabIndex={-1} hidden={section!=='my-resources'} aria-label={t.videos}>
     <header className={styles.heading}><Video size={23} aria-hidden="true"/><h2>{t.videos}</h2><Link href={'/'+appLocale+'/app/videos'} aria-label={t.allVideos}><ArrowRight size={20}/></Link></header>
     <Link href={'/'+language+'/holistic-support/mandala'} prefetch={false} className={styles.more} data-my-page-my-video>MyVideo<ArrowRight size={16} aria-hidden="true"/></Link>
     {videoError?<p className={styles.alert} role="alert">{videoError}</p>:null}
     {!videos.length?<p className={styles.empty}>{t.videosEmpty}</p>:
      <div className={styles.videos}>{videos.slice(0,6).map((video,index)=><article className={styles.video} key={video.id}>
       <div className={styles.poster+' '+styles[images[index%images.length]]}>
         {playing?.id===video.id?<video src={playing.url} controls playsInline preload="metadata" autoPlay className={styles.player} aria-label={t.open}/>:
          <button type="button" disabled={Boolean(loadingVideo)} onClick={()=>void openVideo(video.id)} aria-label={t.open} className={styles.play}>
            <Play size={25} fill="currentColor" aria-hidden="true"/>
          </button>}
         <span className={styles.duration}>{video.duration_seconds}s</span>
       </div>
       <strong>{t.themes[video.theme]||video.theme}</strong>
       <div className={styles.videoFooter}><span><LockKeyhole size={13}/>{t.private}</span>
         <button type="button" disabled={busy||!data.page} onClick={()=>onAddVideo(video)}>{t.add}</button></div>
      </article>)}</div>}
     <Link href={'/'+appLocale+'/app/videos'} className={styles.more}>{t.allVideos}<ArrowRight size={16}/></Link>
   </section>

 </div>
}
