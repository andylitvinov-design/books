'use client'
import {usableSmartStartPlayback} from '@/lib/coaching/smart-start-playback-grant.mjs'
import {coachGreetingPoster} from '@/lib/coaching/coach-greeting-loops.mjs'
import {coachProfileHref,coachPresentationHref,coachPresentationFormat,resolveCoachPresentationFormat,DEFAULT_COACH_PRESENTATION_FORMAT} from '@/lib/coaching/coach-profile-navigation.mjs'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID} from '@/lib/coaching/new-year-dream-session.mjs'
import {hasVoicePracticeEntry,standardVoicePracticeEntry} from '@/lib/coaching/meditation-live-entry.mjs'
import {newYearDreamVoiceHref} from '@/lib/coaching/new-year-dream-entry.mjs'
import {standardVoiceNoticeVisible} from '@/lib/coaching/standard-voice-gesture.mjs'
import {exactSmartStartVoiceGesture} from '@/lib/coaching/smart-start-standard-gesture.mjs'
import {standardScenarioTopic,STANDARD_SCENARIO_SECONDS,isStandardScenarioGroup,STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS} from '@/lib/coaching/standard-scenario-public.mjs'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '@/lib/coaching/clarity-scenario-releases/active.mjs'
import {BASIC_GOAL_MEASURED_RELEASE} from '@/lib/coaching/basic-coaching-measurements.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '@/lib/coaching/express-scenario-releases.mjs'
import {expressRelaxCatalogIds,expressRelaxCatalogDurationSeconds} from '@/lib/coaching/express-relax-catalog.mjs'
import {clarityCourseId,clarityCourseDay,clarityCoachHref,CLARITY_COURSE_GROUP,CLARITY_COURSE_SECONDS} from '@/lib/coaching/clarity-course.mjs'

import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react'
import dynamic from 'next/dynamic'
import {flushSync} from 'react-dom'
import {COACH_ACQUAINTANCE_ID,COACH_ACQUAINTANCE_TARGET_SECONDS} from '@/lib/coaching/coach-acquaintance.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,ANTI_STRESS_MINI_SECONDS,ANTI_STRESS_SESSION_SECONDS} from '@/lib/coaching/anti-stress-course.mjs'
import MyCoachCourseSheet from './my-coach-course-sheet'
import MyCoachSessionMenu from './my-coach-session-menu'
import MyCoachSmartStart from './my-coach-smart-start'
import {smartGuideLabels} from './my-coach-smart-guide'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {SMART_START_DESCRIPTOR,smartStartLifeEntry,portraitCoachChatHref,portraitCoachGuidedHref,portraitWrittenAnalysisHref} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {smartStartCatalog} from '@/lib/coaching/smart-start-guide.mjs'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {coachCourseMenuEntries} from '@/lib/coaching/my-coach-course-menu.mjs'
import MyCoachCoursePurchaseModal,{isPaidCoursePreview} from './my-coach-course-purchase-modal'
import AntiStressNativeRehearsal,{nativeVoiceStartNotice} from './anti-stress-native-rehearsal'
import Link from 'next/link'
import {useRouter,useSearchParams} from 'next/navigation'
import {ArrowLeft,Mic,Play,Pause,Volume2,VolumeX,List,ChevronDown,ChevronLeft,ChevronRight,X,BookOpen,CalendarDays,Gift,GraduationCap,MessageCircle,Flower2,Search,Target,RotateCcw,Maximize,Minimize,Settings,Heart,Share2,SlidersHorizontal,Grid2X2,UserRound} from 'lucide-react'
import {getCoachPersona,localCoachText,PUBLIC_COACH_RAIL_IDS,PUBLIC_COACH_PERSONA_IDS,coachSessionHref,COACH_METHOD_CODES} from '@/lib/coaching/persona-registry.mjs'
import {expressRelaxCompletion,expressRelaxExercisesHref,expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {nativeMiniScenarioSupported} from '@/lib/coaching/express-relax-protocol-identity.mjs'
import {nativeCourseSessionIds} from '@/lib/coaching/native-session-continuity.mjs'
import {goalCoachHref} from '@/lib/coaching/coach-program-topics.mjs'
import {greetingSwipeDirection,greetingFeedSwipeDirection,greetingFeedWheelDirection,greetingCoachNeighbor,greetingPortraitNeighbor} from '@/lib/coaching/coach-greeting-swipe.mjs'
import {coachIntroAudioPath,startDirectCoachIntroAudio} from '@/lib/personal-coaching/direct-coach-intro-audio.mjs'
import MyCoachMotionMedia from './my-coach-motion-media'
import CaesarGreetingMedia from './caesar-greeting-media'
import {CaesarVideoEntry} from './caesar-video-layer'
import {caesarPresentation,startCaesarGreetingVideo} from '@/lib/coaching/caesar-greeting-video.mjs'
import {MyCoachSettingsDialog} from './my-coach-dialogue-skills'
import {coachSkillsModeForCourse} from '@/lib/coaching/coach-dialogue-skills.mjs'
import {MyCoachInlineProfile} from './my-coach-compact-profile'
import {coachModuleMotionMedia} from '@/lib/coaching/coach-module-media.mjs'
import {businessDaybookCoachSession,businessDaybookCoachBlueprint} from '@/lib/coaching/business-daybook-coach-scenarios.mjs'
import {COACH_PROGRAM_GROUPS,INTRODUCTORY_COACH_SESSION_ID,coachCourseLocal} from '@/lib/coaching/coach-course-journey.mjs'
import {MEANING_AXES_COACH_SESSION_ID} from '@/lib/coaching/coach-profile-session-v3.mjs'
import {canonicalCoachCourseId,coachCourseEntryHref,BASIC_COACHING_TITLE} from '@/lib/coaching/course-catalog.mjs'
import {coachFeedProfileHref,isCoachFeedOrigin} from '@/lib/coaching/coach-feed-navigation.mjs'
import {useCoachPortraitPractice} from './use-coach-portrait-practice'
import MyCoachCarmenReel from './my-coach-carmen-reel'
import {carmenFeedReel} from '@/lib/coaching/carmen-feed-reel.mjs'
import {COACH_FEED_CATEGORIES,COACH_FEED_CATEGORY_COPY,coachCategoryRoster} from '@/lib/coaching/coach-feed-categories.mjs'
import {coachPracticeVideos} from '@/lib/coaching/coach-practice-videos.mjs'
import {courseLaunchNeighbor,courseLaunchPresentation,getCoachCourseLaunch,coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {coachGreetingIntent,projectClarityCard,projectPrimarySessionProgress,resolvePrimaryCoachEntry} from '@/lib/coach-course-session-progress.mjs'
import {ClarityStartLink} from './app/clarity-program'
import styles from './my-coach-greeting-gate.module.css'
import {ReikiJoinDialog} from './reiki-join-dialog'
import CoachingDailyAllowance,{useCoachingDailyAllowance} from './coaching-daily-allowance'
import {useGooglePageAction} from './use-google-page-action'
import {expressCopy} from '@/lib/coaching/coach-express-intro.mjs'
const CoachPracticeReview=dynamic(()=>import('./coach-practice-review'))

// A tap before React attaches the media handlers cannot unlock audio on iOS.
const subscribeToHydration = () => () => {}
const playerIsReadyInBrowser = () => true
const playerIsPendingOnServer = () => false
// Count the archived greeting's actual playback, not the initial Play tap.
const GREETING_ACTION_DELAY_SECONDS = 8

// Replacing a bound course with the ordinary acquaintance route remounts
// this gate. Carry just the in-tab selection until the destination revalidates
// its owner. Reload, a different owner or an expired selection requires a tap.
let pendingAcquaintanceNavigation = null

const words={
 en:{eyebrow:'MEET YOUR AI COACH',play:'Hear my greeting',loading:'Loading player…',playing:'Your coach is speaking…',
    start:'Introductory session with',thematic:'Thematic session',choose:'Choose your session topic',hint:'Choose a program, then a session.',close:'Close topic selection',again:'Listen to the greeting again',
    failed:'The greeting audio could not play. You can try again or start the session.',
    free:'The introduction is free. Live voice starts only when you choose a session.',
    back:'Choose a different coach',previous:'Previous coach',next:'Next coach'},
 ru:{eyebrow:'ЗНАКОМСТВО С AI-КОУЧЕМ',play:'Послушать приветствие',loading:'Загрузка плеера…',
    playing:'Коуч приветствует вас…',start:'Вводная сессия с',
    thematic:'Тематическая сессия',choose:'Выберите тему сессии',hint:'Выберите программу, затем занятие.',close:'Закрыть выбор темы',again:'Прослушать приветствие ещё раз',
    failed:'Приветствие не удалось воспроизвести. Повторите попытку или начните сессию.',
    free:'Приветствие бесплатно. Живой разговор начинается только по вашему выбору.',
    back:'Выбрать другого коуча',previous:'Предыдущий коуч',next:'Следующий коуч'},
 es:{eyebrow:'CONOCE A TU COACH DE IA',play:'Escuchar la bienvenida',loading:'Cargando audio…',
    playing:'Tu coach te está saludando…',start:'Sesión introductoria con',
    thematic:'Sesión temática',choose:'Elige el tema de la sesión',hint:'Elige un programa y después una sesión.',close:'Cerrar selección de tema',again:'Volver a escuchar la presentación',
    failed:'No se pudo reproducir la bienvenida. Puedes intentarlo otra vez o iniciar la sesión.',
    free:'La presentación es gratuita. La sesión de voz empieza solo cuando tú lo decides.',
    back:'Elegir otro coach',previous:'Coach anterior',next:'Siguiente coach'},
}


// Presentation-only UI: use the same public favorite list as the catalog.
const PROFILE_FAVORITES_KEY='hh-my-coach-favorites-v1'
const profileWords={
 en:{about:'About me',topicsLabel:'Coaching topics',pause:'Pause',talk:'Talk',favorite:'Favorite coach',share:'Share coach',copied:'Public link copied.',shareError:'Copy this public link:',topics:{clarity:'Clarity',resilience:'Balance',relationships:'Relationships',career:'Career',meaning:'Meaning',habits:'Habits',creativity:'Creativity',decisions:'Decisions'}},
 ru:{about:'О себе',topicsLabel:'Темы коучинга',pause:'Пауза',talk:'Общаться',favorite:'Избранный коуч',share:'Поделиться коучем',copied:'Публичная ссылка скопирована.',shareError:'Скопируйте публичную ссылку:',topics:{clarity:'Ясность',resilience:'Баланс',relationships:'Отношения',career:'Карьера',meaning:'Смысл',habits:'Привычки',creativity:'Творчество',decisions:'Решения'}},
 es:{about:'Sobre mí',topicsLabel:'Temas de coaching',pause:'Pausa',talk:'Hablar',favorite:'Coach favorito',share:'Compartir coach',copied:'Enlace público copiado.',shareError:'Copia este enlace público:',topics:{clarity:'Claridad',resilience:'Equilibrio',relationships:'Relaciones',career:'Carrera',meaning:'Sentido',habits:'Hábitos',creativity:'Creatividad',decisions:'Decisiones'}},
}
function readProfileFavorites(){
 try{
   const saved=JSON.parse(window.localStorage.getItem(PROFILE_FAVORITES_KEY)||'[]')
   return Array.isArray(saved)?saved.filter(id=>PUBLIC_COACH_PERSONA_IDS.includes(id)).slice(0,8):[]
 }catch{return []}
}

const progressWords={
 en:{unknown:'Session progress unavailable',known:(n,p)=>'Session '+n+': '+p+'% of 20 minutes',complete:'Course time completed',resume:'Continue Session {session} with {name}'},
 ru:{unknown:'Прогресс сессии недоступен',known:(n,p)=>'Сессия '+n+': '+p+'% от 20 минут',complete:'Время курса пройдено',resume:'Продолжить сессию {session} · {name}'},
 es:{unknown:'Progreso de sesión no disponible',known:(n,p)=>'Sesión '+n+': '+p+'% de 20 minutos',complete:'Tiempo del curso completado',resume:'Continuar sesión {session} con {name}'}
}
function useCourseSessionProgress(courseId,count,available,accountSaving,courseRunId,accountId){
 const [value,setValue]=useState(null)
 const [attempt,setAttempt]=useState(0)
 useEffect(()=>{
  setValue(null)
  if(courseId!=='clarity'||!available||!accountSaving||!accountId)return
  let stopped=false,controller
  async function load(){
   controller?.abort()
   const request=new AbortController();controller=request
   setValue(null)
   const deadline=window.setTimeout(()=>{
    if(stopped||request.signal.aborted)return
    request.abort()
    setValue({accountId,courseRunId,card:null,status:'error'})
   },10000)
   try{
    const endpoint='clarity-course/runs'+(courseRunId?'?id='+encodeURIComponent(courseRunId):'')
    const data=await appFetch(endpoint,undefined,'GET',{accountId,signal:request.signal})
    const card=projectClarityCard(data,courseRunId,count)
    if(!stopped&&!request.signal.aborted)setValue({accountId,courseRunId,card,status:card?'ready':'error'})
   }catch(error){
    if(!stopped&&!request.signal.aborted)setValue({accountId,courseRunId,card:null,status:error.code==='CLARITY_RUN_UNAVAILABLE'?'unavailable':'error'})
   }finally{window.clearTimeout(deadline)}
  }
  function visibility(){if(document.visibilityState==='hidden'){controller?.abort();setValue(null)}else void load()}
  function restore(e){if(e.persisted)void load()}
  if(document.visibilityState!=='hidden')void load()
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pageshow',restore)
  return()=>{stopped=true;controller?.abort();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pageshow',restore)}
 },[courseId,count,available,accountSaving,courseRunId,accountId,attempt])
 const applicable=courseId==='clarity'&&available&&accountSaving&&accountId
 const current=applicable&&value?.accountId===accountId&&value?.courseRunId===courseRunId?value:null
 return {card:current?.card||null,status:applicable?(current?.status||'loading'):'unavailable',retry:()=>setAttempt(n=>n+1)}
}
const screenWords={
 en:{video:'Coaching course',previousCoach:'Previous coach',nextCoach:'Next coach',previousCourse:'Previous course',nextCourse:'Next course',course:'Course',start:'Start course',resume:'Continue session',done:'Open My Daybook',progress:p=>p+'% completed',sessions:'Sessions',courses:'Courses',replay:'Replay greeting',play:'Play greeting',pause:'Pause greeting',mute:'Mute greeting',unmute:'Unmute greeting',seek:'Greeting position',expand:'Expand video',collapse:'Exit expanded view',error:'Recorded greeting unavailable. Please try again.',planned:'Planned price'},
 ru:{video:'Коучинг-курс',previousCoach:'Предыдущий коуч',nextCoach:'Следующий коуч',previousCourse:'Предыдущий курс',nextCourse:'Следующий курс',course:'Курс',start:'Пройти курс',resume:'Продолжить сессию',done:'Открыть дневник',progress:p=>p+'% пройдено',sessions:'Сессии',courses:'Курсы',replay:'Повторить приветствие',play:'Воспроизвести приветствие',pause:'Пауза приветствия',mute:'Выключить звук',unmute:'Включить звук',seek:'Позиция приветствия',expand:'Развернуть видео',collapse:'Свернуть видео',error:'Записанное приветствие недоступно. Повторите попытку.',planned:'Плановая цена'},
 es:{video:'Curso de coaching',previousCoach:'Coach anterior',nextCoach:'Coach siguiente',previousCourse:'Curso anterior',nextCourse:'Curso siguiente',course:'Curso',start:'Empezar curso',resume:'Continuar sesión',done:'Abrir Mi diario',progress:p=>p+'% completado',sessions:'Sesiones',courses:'Cursos',replay:'Repetir bienvenida',play:'Reproducir bienvenida',pause:'Pausar bienvenida',mute:'Silenciar bienvenida',unmute:'Activar sonido',seek:'Posición de bienvenida',expand:'Ampliar video',collapse:'Cerrar vista ampliada',error:'La bienvenida grabada no está disponible. Inténtalo de nuevo.',planned:'Precio previsto'}
}
const greetingActions={
 en:{chat:'Meet me',relax:'Relax chat',start:'Coaching session',minutes:n=>n+' min',remaining:t=>t+' remaining',unknown:'Progress unavailable',miniUnavailable:'Relax voice is in closed testing.'},
 ru:{chat:'Знакомство',relax:'Релакс-чат',start:'Коучинг сессия',minutes:n=>n+' мин',remaining:t=>'Осталось '+t,unknown:'Прогресс недоступен',miniUnavailable:'Голосовой релакс пока в закрытом тестировании.'},
 es:{chat:'Conóceme',relax:'Chat de relajación',start:'Sesión de coaching',minutes:n=>n+' min',remaining:t=>t+' restantes',unknown:'Progreso no disponible',miniUnavailable:'La voz de relajación está en prueba cerrada.'}
}
function clockText(seconds){
 if(!Number.isFinite(seconds))return '--:--'
 const n=Math.max(0,Math.floor(seconds))
 return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
function CourseProgress({progress,lang}){
 if(progress&&'elapsedSeconds' in progress){
  const phrases={en:['Saved messages','Timed coaching'],ru:['Сохранено реплик','Время коучинга'],es:['Mensajes guardados','Tiempo de coaching']}[lang]
  const labels=[]
  if(progress.turnCount!==null)labels.push(phrases[0]+': '+progress.turnCount)
  if(progress.elapsedSeconds!==null)labels.push(phrases[1]+': '+clockText(progress.elapsedSeconds))
  return <span className={styles.ctaProgress} data-course-saved-turns={progress.turnCount}>{labels.join(' · ')}</span>
 }
 const label=progress?progressWords[lang].known(progress.session,progress.percent):progressWords[lang].unknown
 return <span className={styles.ctaProgress} data-course-session-progress={progress?.percent??'unknown'} aria-label={label}>
  <span>{progress?screenWords[lang].progress(progress.percent):greetingActions[lang].unknown}</span>
  {progress&&<span className={styles.progressTrack} aria-hidden="true"><span style={{width:progress.percent+'%'}}/></span>}
 </span>
}

// Audio is the existing public, first-party recorded welcome MP3. The video
// portrait is silent; no fake lip-sync or Gemini/TTS billing is involved.
export default function MyCoachGreetingGate({goalTopic=null,personaId,locale='en',pageLocale=locale,onRestoreLocale,name,methodId,onStart,onExpressStart,onRelaxStart,expressAvailable=false,accountSaving=false,accountId=null,entryPending=false,entryRecoveryVisible=false,onRetryGreetingIdentity,onRequestCaesarVideo,caesarVideoNotice='',resumeControl,speechReviewControl,selectedMethod='',onMethodSelect,methodSelectionEnabled=false,privateProfileEnabled=false,clarityDay=null,initialBusinessCourseId=null,businessRunId=null,draftCourses=[],courseRunId=null,boundStart=null,savedSessions=[],smartStartHistory=null,smartTextAvailable=false,resumeLookupReady=false,resumeBusy=false,resumeError=false,resumeCursor=null,onResumeSession,onReloadSessions,canResume,standardVoiceNotice='',standardVoiceUnavailable='',onRetryStandardVoice,clarityLiveReady=false,clarityPreparation=null,onPrepareClaritySession,nativePracticeAccess=null,nativeFreeOwner=null,accessFailure=null,onRetryAccess}){
 const lang=words[locale]?locale:'en',t=words[lang]
 const playerReady=useSyncExternalStore(subscribeToHydration,playerIsReadyInBrowser,playerIsPendingOnServer)
 const router=useRouter(),query=useSearchParams()
 const persona=getCoachPersona(personaId)
 const caesarMedia=caesarPresentation(personaId,lang)
 const greetingVideoRef=useRef(null)
 const [videoVisible,setVideoVisible]=useState(false)
 const expressIntent=query?.get('expressRelax')===personaId&&!goalTopic&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId?expressRelaxCompletion(personaId,lang,FRESH_EXPRESS_SCENARIO_RELEASE):null
 const [browsedProgram,setProgram]=useState(()=>clarityDay||courseRunId?'clarity':businessDaybookCoachSession(initialBusinessCourseId)?'goal':canonicalCoachCourseId(query?.get('greetingProgram'))||(expressIntent?'express-relax':'clarity'))
 const lifeEntry=!clarityDay&&!courseRunId&&!goalTopic&&!businessRunId&&!initialBusinessCourseId&&smartStartLifeEntry(query,personaId)
 const program=goalTopic?'goal':lifeEntry?'clarity':browsedProgram
 const {course,copy:launchCopy}=getCoachCourseLaunch(lang,program)
 const modularScenario=standardScenarioTopic(goalTopic?.id)
 const publicModuleEntry=Boolean(modularScenario&&PUBLIC_COACH_PERSONA_IDS.includes(personaId))
 const newYearEntry=publicModuleEntry&&modularScenario.id===NEW_YEAR_DREAM_LIVE_ID
 const ui=screenWords[lang],presentation=modularScenario?{title:coachCourseLocal(modularScenario.title,lang),duration:({en:'20 min',ru:'20 мин',es:'20 min'})[lang],price:null,bonus:null}:courseLaunchPresentation(lang,course)
 const allowance=useCoachingDailyAllowance(accountSaving?accountId:null,locale)
 // Meeting the coach is independent of the session button, even when the
 // carousel shows the acquaintance card. The regular session still needs
 // the same authenticated Clarity catalog as the default portrait.
 const sessionProgram=program==='acquaintance'?'clarity':program
 const sessionCourse=program==='acquaintance'?getCoachCourseLaunch(lang,sessionProgram).course:course
 const courseLookup=useCourseSessionProgress(sessionProgram,sessionCourse.count,sessionCourse.available,accountSaving,courseRunId,accountId)
 const card=courseLookup.card
 const progress=card?.progress||null
 const [primaryNotice,setPrimaryNotice]=useState('')

 const [nativeRequest,setNativeRequest]=useState(null),nativePanel=useRef(null),nativeStartRef=useRef(null)
 // This flag enables practice navigation only. The server rechecks each launch.
 const nativeOwner=accountSaving&&accountId&&nativePracticeAccess===true&&['ru','en'].includes(lang)
 const relaxRelease=resolveExpressScenarioRelease(personaId,lang,FRESH_EXPRESS_SCENARIO_RELEASE)
 const relaxMinutes=(nativeOwner&&relaxRelease?relaxRelease.durationSeconds:ANTI_STRESS_MINI_SECONDS)/60
 const independentPracticeHref=expressRelaxExercisesHref(lang,personaId)
 const accessError=accountSaving&&accountId&&nativePracticeAccess===null&&accessFailure
 const accessMessage=accessError==='login'
   ?({ru:'Вход нужно подтвердить заново.',en:'Please verify your sign-in again.',es:'Vuelve a verificar tu sesión.'})[lang]
   :({ru:'Не удалось проверить доступ к голосу.',en:'Could not check voice access.',es:'No se pudo comprobar el acceso a la voz.'})[lang]
 const accessRetryLabel=accessError==='login'
   ?({ru:'Проверить вход',en:'Check sign-in',es:'Comprobar sesión'})[lang]
   :({ru:'Повторить',en:'Retry',es:'Reintentar'})[lang]
 const requestedNativeResume=query?.get('nativeResumeSession')
 const archiveResumeTopic=nativeOwner&&!goalTopic&&!clarityDay&&!courseRunId&&!businessRunId&&nativeCourseSessionIds(program).includes(requestedNativeResume)?requestedNativeResume:null
 const selectedNative=nativeOwner&&nativeRequest?.accountId===accountId&&nativeRequest?.personaId===personaId&&nativeRequest?.locale===lang?nativeRequest:null
 useEffect(()=>{if(selectedNative)nativePanel.current?.scrollIntoView?.({block:'start'})},[selectedNative])
 const resumePanel=useRef(null)
 const [resumePickerOpen,setResumePickerOpen]=useState(false)
 const relaxRequest=useRef(null)
 useEffect(()=>{
   // A hidden modal still makes the separate recovery confirmation inert.
   if(entryRecoveryVisible){setResumePickerOpen(false);return}
   const dialog=resumePanel.current
   if(resumePickerOpen&&dialog&&!dialog.open)dialog.showModal()
 },[resumePickerOpen,entryRecoveryVisible])
 const [relaxBusy,setRelaxBusy]=useState(false)
 const actions=greetingActions[lang]
 const entryInput=id=>({accountSaving,ready:resumeLookupReady,busy:resumeBusy,error:resumeError,cursor:resumeCursor,items:savedSessions,topic:id,personaId,courseRunId,boundStart,canResume})
 const [expanded,setExpanded]=useState(false)
 const [settingsOpen,setSettingsOpen]=useState(false)
 // Keep the SSR favorite visible but non-interactive until storage is restored.
 const [favoriteIds,setFavoriteIds]=useState(null)
 const [shareStatus,setShareStatus]=useState('')
 const profileUi=profileWords[lang]
 useEffect(()=>{
   setFavoriteIds(readProfileFavorites())
   const refresh=event=>{if(event.key===PROFILE_FAVORITES_KEY||event.key===null)setFavoriteIds(readProfileFavorites())}
   window.addEventListener('storage',refresh)
   return ()=>window.removeEventListener('storage',refresh)
 },[])
 useEffect(()=>setShareStatus(''),[personaId,lang])
 const profileFavoriteAvailable=PUBLIC_COACH_PERSONA_IDS.includes(personaId)
 const profileFavoriteReady=playerReady&&favoriteIds!==null
 const profileFavoriteSelected=favoriteIds?.includes(personaId)??false
 const profileTopics=[...new Set([persona?.topic,...(persona?.related||[])])].filter(id=>profileUi.topics[id]).slice(0,3)
 function toggleProfileFavorite(){
   if(!profileFavoriteAvailable||!profileFavoriteReady)return
   const next=profileFavoriteSelected?favoriteIds.filter(id=>id!==personaId):[...favoriteIds,personaId].slice(-8)
   setFavoriteIds(next)
   try{window.localStorage.setItem(PROFILE_FAVORITES_KEY,JSON.stringify(next))}catch{/* Keep the in-memory choice when storage is unavailable. */}
 }
 async function shareProfile(){
   const href=coachSessionHref(pageLocale,personaId)
   if(!href)return
   // Never use location.href: it can carry a private run, topic or recovery identifier.
   const url=new URL(href,window.location.origin).href
   try{
     if(typeof navigator.share==='function'){
       await navigator.share({title:'Holistic House · '+label,url})
       return
     }
     if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);setShareStatus(profileUi.copied);return}
   }catch(error){if(error?.name==='AbortError')return}
   setShareStatus(profileUi.shareError+' '+url)
 }
 const settingsLabel=({en:'Coach settings',ru:'Настройки коуча',es:'Ajustes del coach'})[lang]
 const [acquaintanceRequest,setAcquaintanceRequest]=useState(null)
 const [dialogMode,setDialogMode]=useState('sessions')
 const [time,setTime]=useState(0),[duration,setDuration]=useState(null),[muted,setMuted]=useState(false)
 const muteRef=useRef(false),detachAudio=useRef(()=>{})
 const [audioActive,setAudioActive]=useState(false)
 const [phase,setPhase]=useState('preview')
 const [greetingStarted,setGreetingStarted]=useState(false)
 const cinemaMediaRef=useRef(null),portraitSpaceRef=useRef(null)
 const [greetingFrame,setGreetingFrame]=useState(null)
 const [error,setError]=useState('')
 const [expandedGroup,setExpandedGroup]=useState(null)
 const topicDialog=useRef(null)
 const topicTrigger=useRef(null)
 const [sheetOpen,setSheetOpen]=useState(false)
 const [purchaseCourse,setPurchaseCourse]=useState(null)
 const sheetTrigger=useRef(null),profileBelow=useRef(null)
 const chosen=useRef(false)
 const player=useRef(null)
 const audioRun=useRef(0)
 const shortGreetingReveal=useRef(null)
 const touchOrigin=useRef(null)
 const switching=useRef(false)
 const canSwitch=PUBLIC_COACH_RAIL_IDS.includes(personaId)&&PUBLIC_COACH_RAIL_IDS.length>1
 const [previousTopic,setReadyTopic]=useState(()=>query?.get('greetingProgram')==='clarity'?query.get('greetingTopic'):null)
 const restoredTopic=lifeEntry?null:previousTopic
 const businessLesson=businessRunId?businessDaybookCoachSession(initialBusinessCourseId):null
 // An unbound portrait proposes Smart Start; legacy intro URLs remain compatible.
 const catalogIntroEntry=query?.get('greetingProgram')==='clarity'&&query?.get('greetingTopic')===INTRODUCTORY_COACH_SESSION_ID
 const quickLanding=!expressIntent&&!goalTopic&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!archiveResumeTopic&&program==='clarity'&&(!query?.has('greetingProgram')||catalogIntroEntry)
 const nativeOwnerPending=accountSaving&&Boolean(accountId)&&nativePracticeAccess===null&&(quickLanding||['ru','en'].includes(lang))
 const writeOnly=accountSaving&&accountId&&nativeFreeOwner===false
 // Presentation appearance is independent of session scope. A public course landing may preselect a day, topic or programme without a private run.
 const profilePresentation=quickLanding||(!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!requestedNativeResume)
 // Explicit entries skip the portrait only. Account, recovery and voice checks still apply.
 const directCoaching=Boolean(modularScenario||query?.get('start')==='life-coaching'&&lifeEntry||clarityDay&&courseRunId&&!goalTopic&&!businessRunId&&!initialBusinessCourseId&&query?.get('entry')==='express-coaching')
 const portraitFeed=quickLanding&&canSwitch&&!entryRecoveryVisible&&!selectedNative&&!directCoaching
 const practice=useCoachPortraitPractice(portraitFeed,personaId,lang)
 const practiceMode=portraitFeed&&practice.active
 const categoryCopy=COACH_FEED_CATEGORY_COPY[lang]||COACH_FEED_CATEGORY_COPY.en
 const categoryDialog=useRef(null),categoryTrigger=useRef(null)
 const [categoryOpen,setCategoryOpen]=useState(false)
 const categoryRoster=(category=practice.category,mode=practice.mode)=>coachCategoryRoster(mode==='practice'?PUBLIC_COACH_RAIL_IDS.filter(id=>coachPracticeVideos(lang,id).length):PUBLIC_COACH_RAIL_IDS,category,mode,{persona:getCoachPersona,tracks:id=>coachPracticeVideos(lang,id),magic:{tarot:STANDARD_SCENARIO_GROUP.sessions.some(row=>row.slug==='tarot_session'),egyptian:STANDARD_PROGRAM_GROUPS.some(row=>['egyptian_magic','egyptian_practices'].includes(row.slug.replace(/-/g,'_')))}})
 const feedRosters=portraitFeed?{coach:categoryRoster(practice.category,'coach'),practice:categoryRoster(practice.category,'practice')}:null
 const feedIds=feedRosters?feedRosters[practice.mode]:PUBLIC_COACH_RAIL_IDS
 const feedEmpty=portraitFeed&&!feedIds.includes(personaId)
 const reel=carmenFeedReel({locale:pageLocale,coachId:personaId,portraitFeed,practiceMode,feedEmpty})
 const feedCanSwitch=canSwitch&&(!portraitFeed||!feedEmpty&&feedRosters.coach.length+feedRosters.practice.length>1)
 const feedText=({ru:{coach:'Коуч',practice:'Практика',title:'Медитация',play:'Начать практику',pause:'Пауза',loading:'Загрузка видео…',blocked:'Нажмите «Воспроизвести» ещё раз.',unavailable:'Не удалось загрузить видео. Попробуйте ещё раз.',textOnly:'Запись пока не опубликована.',read:'Текст практики'},en:{coach:'Coach',practice:'Practice',title:'Meditation',play:'Play practice',pause:'Pause',loading:'Loading video…',blocked:'Tap Play again.',unavailable:'Could not load the video. Try again.',textOnly:'Recording not yet published.',read:'Read practice'},es:{coach:'Coach',practice:'Práctica',title:'Meditación',play:'Reproducir práctica',pause:'Pausa',loading:'Cargando vídeo…',blocked:'Pulsa Reproducir de nuevo.',unavailable:'No se pudo cargar el vídeo. Inténtalo de nuevo.',textOnly:'Grabación aún no publicada.',read:'Leer práctica'}})[lang]
 useEffect(()=>{if(settingsOpen&&practiceMode)practice.stop()},[settingsOpen,practiceMode,practice.stop])
 const launchIntent=coachGreetingIntent({program:sessionProgram,goalTopic,businessLesson,clarityDay,courseRunId,restoredTopic:quickLanding?null:restoredTopic,accountSaving,lookup:courseLookup})
 const selectedTopic=launchIntent.topic
 const [quickChoice,setQuickChoice]=useState(null),[lastTopicChoice,setLastTopicChoice]=useState(null)
 const [smartStartScope,setSmartStartScope]=useState(null),smartStartVisit=useRef(null),smartStartRef=useRef(null)
 const smartStartVoiceAllowed=Boolean(nativeOwner&&lockedCoachSessionVoice(personaId,lang))
 const requestedFormat=quickLanding&&query?.getAll('coachFormat').length===1?coachPresentationFormat(query.get('coachFormat')):null
 const quickScope=personaId+':'+lang+':'+(requestedFormat||'')
 const smartStartKey=personaId+':'+lang+':'+(accountSaving?accountId||'pending':'guest')+':'+(requestedFormat||'')
 const smartStartAllowed=Boolean(persona&&PUBLIC_COACH_PERSONA_IDS.includes(personaId)&&profilePresentation&&!goalTopic&&!clarityDay&&!expressIntent&&!directCoaching&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!archiveResumeTopic)
 const quickEntries=useMemo(()=>{
   if(!quickLanding)return []
   const entries=coachCourseMenuEntries(lang,personaId,getVisibleCoachPrograms(lang).programs)
   if(!smartStartAllowed)return entries
   const duration=({ru:'1–2 мин',en:'1–2 min',es:'1–2 min'})[lang]
   const free=({ru:'Бесплатно',en:'Free',es:'Gratis'})[lang]
   // Smart Start is a free standalone voice-first selection session.
   return [{id:SMART_START_DESCRIPTOR.id,title:'Smart Start',description:SMART_START_DESCRIPTOR.description[lang],access:'free',priceLabel:free,duration,count:1,variants:[],href:coachPresentationHref(coachSessionHref(lang,personaId),SMART_START_DESCRIPTOR.id)},...entries]
 },[quickLanding,smartStartAllowed,lang,personaId])
 const explicitChoice=quickChoice?.scope===quickScope?quickChoice:null
 const selectedPresentationFormat=explicitChoice?.sessionId||explicitChoice?.id||requestedFormat
 const {entry:quickEntry,session:quickSession}=resolveCoachPresentationFormat(quickEntries,selectedPresentationFormat)
 const smartStartSelected=quickEntry?.id===DEFAULT_COACH_PRESENTATION_FORMAT
 const showSmartStartTeaser=smartStartAllowed&&!smartStartSelected&&!['express-relax','advanced-anti-stress'].includes(quickEntry?.id)
 const settingsMode=smartStartSelected?'balanced':expressIntent||program==='anti-stress'||['express-relax','advanced-anti-stress'].includes(quickEntry?.id)?'relax':program==='acquaintance'?'balanced':selectedTopic?coachSkillsModeForCourse(selectedTopic):['goal','clarity'].includes(program)?'money':'balanced'
 const newYearVoiceHref=quickEntry?.id===NEW_YEAR_DREAM_ID?newYearDreamVoiceHref(lang,personaId):null
 const quickVoiceModule=quickSession||(newYearVoiceHref?standardScenarioTopic(NEW_YEAR_DREAM_LIVE_ID):null)
 const guidedSelected=quickEntry?.execution==='local-authored-guidance'&&!newYearVoiceHref
 // These destinations check their own account and provider capabilities.
 const intakeSelected=quickEntry?.id==='express-coaching'
 const writtenIntake=intakeSelected&&lang==='es'
 const separateEntry=guidedSelected||intakeSelected
 const quickHref=smartStartSelected?quickEntry?.href:newYearVoiceHref?newYearVoiceHref:writtenIntake?portraitWrittenAnalysisHref({locale:lang,coachId:personaId,entry:quickEntry}):guidedSelected?portraitCoachGuidedHref({locale:lang,coachId:personaId,entry:quickEntry}):portraitCoachChatHref({locale:lang,coachId:personaId,entry:quickEntry,session:quickSession,relaxHref:expressRelaxSessionHref(lang,personaId)})
 // A generic introductory URL is not a Basic Interview request. Only an
 // explicit source/format may influence the Smart Start recommendation.
 const lastTopic=lastTopicChoice?.personaId===personaId&&lastTopicChoice?.lang===lang?lastTopicChoice.id:null
 const smartStartContext=selectedPresentationFormat===SMART_START_DESCRIPTOR.id?lastTopic:selectedPresentationFormat?selectedPresentationFormat:!quickLanding&&query?.has('greetingProgram')?({'clarity':'express-coaching','goal':'life-coaching','anti-stress':'express-relax','express-relax':'express-relax'})[program]||program:null
 const practiceOnly=lang==='es'||Boolean(accountSaving&&accountId&&nativePracticeAccess===false)
 const allowNewLife=Boolean(!accountSaving||accountId&&courseLookup.status==='ready'&&card?.runId===null&&
   selectedTopic===clarityCourseId(1)&&resumeLookupReady&&!resumeBusy&&!resumeError)
 const smartStartModel=useMemo(()=>{
   if(!smartStartAllowed)return {choices:[],tree:[]}
   return smartStartCatalog(lang,personaId,smartStartContext,{nativeOwner:Boolean(nativeOwner),clarityLiveReady,allowNewLife})
 },[smartStartAllowed,lang,personaId,smartStartContext,nativeOwner,clarityLiveReady,allowNewLife])
 const smartStartChoices=smartStartModel.choices
 function openSmartStart(trusted=false){
   if(trusted!==true||!smartStartAllowed||entryPending||entryRecoveryVisible||gate.busy||chosen.current||switching.current||(nativeOwnerPending&&!accessError))return
   clearTimeout(shortGreetingReveal.current)
   audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   const visit={key:smartStartKey}
   smartStartVisit.current=visit
   setAudioActive(false);setPhase('preview')
   // The original trusted Chat tap can start the already disclosed
   // voice guide. An off-screen or absent disclosure retains the explicit
   // in-session Play fallback; mounting alone never grants audio consent.
   if(smartStartVoiceAllowed&&standardVoiceNoticeVisible(document.getElementById('hh-profile-smart-start-voice'))){
     flushSync(()=>setSmartStartScope(visit))
     smartStartRef.current?.start(true)
   }else setSmartStartScope(visit)
 }
 function dismissSmartStart(){
   if(smartStartVisit.current!==smartStartScope)return
   smartStartVisit.current=null;setSmartStartScope(null)
 }
 function smartStartNativeTarget(choice){
   if(!accountSaving||!accountId||!nativeOwner||choice?.kind!=='session'||!choice?.href||choice.credits!==0||choice.sessionId||entryRecoveryVisible||entryPending)return null
   if(choice.id==='express-relax')return {program:'anti-stress',topic:ANTI_STRESS_MINI_SESSION_ID}
   if(choice.id==='life-coaching'&&ACTIVE_CLARITY_DIALOGUE_RELEASE===BASIC_GOAL_MEASURED_RELEASE&&
     nativeClarityEntry&&selectedTopic===clarityCourseId(1)&&card?.runId===null&&resumeLookupReady&&!resumeBusy&&!resumeError)
     return {program:'clarity',topic:selectedTopic}
   return null
 }
 function smartStartStandardNotice(choice){
   const id=choice?.sessionId
   if(!hasVoicePracticeEntry(id)||!standardVoiceNotice||!nativeOwner||nativeOwnerPending||
      !accountSaving||!accountId||!resumeLookupReady||resumeBusy||resumeError)return null
   const route=standardVoicePracticeEntry(id,lang,personaId)
   if(route?.target!==id||route.href!==choice.href||choice.credits!==0)return null
   const entry=resolvePrimaryCoachEntry({...entryInput(id),freshIntroduction:false},null)
   return entry.kind==='new'?standardVoiceNotice:null
 }
 function navigateSmartStart(id,sessionId,trusted,startVoice=false,playback=null,standardEvent=null){
   if((trusted!==true&&!usableSmartStartPlayback(playback))||resumeBusy)return false
   if(!smartStartAllowed||smartStartScope?.key!==smartStartKey||smartStartVisit.current!==smartStartScope||
      entryPending||entryRecoveryVisible||gate.busy||chosen.current||switching.current||relaxBusy)return false
   // Resolve again from this coach's current public catalogue. No model route,
   // voice permission, elapsed time or protocol identifier is accepted here.
   const choice=smartStartChoices.find(row=>row.id===id&&row.sessionId===sessionId)
   if(!choice||choice.credits!==0||!choice.href)return false
   // Never turn a request for a new session into a resume, a completed
   // run or an archive redirect. Existing runs keep their own Continue.
   if(accountSaving&&id==='life-coaching'&&(!allowNewLife||mainEntry?.kind!=='new'||nativeOwnerPending))return false
   if(accountSaving&&choice.sessionId&&(!resumeLookupReady||resumeError||!accountId))return false
   const voicePractice=standardVoicePracticeEntry(choice.sessionId,lang,personaId)
   if(voicePractice?.href){
     if(voicePractice.target!==choice.sessionId||voicePractice.href!==choice.href)return false
     if(startVoice===true){
       if(playback||trusted!==true||!standardEvent)return false
       const disclosure=smartStartStandardNotice(choice)
       if(!exactSmartStartVoiceGesture({event:standardEvent,document,sessionId,
          expectedSessionId:voicePractice.target,disclosure,ready:Boolean(disclosure)}))return false
       if(chooseSession(sessionId,{startVoice:true,autoEnterModule:true,smartStartStandardEvent:standardEvent})!==true)return false
       dismissSmartStart();return true
     }
     if(startVoice!==false)return false
     dismissSmartStart();router.push(voicePractice.href);return true
   }
   const native=smartStartNativeTarget(choice)
   if(startVoice!==false&&(!native||startVoice!==true))return false
   if(playback&&(id!=='express-relax'||startVoice!==true||!native))return false
   if(native){
     dismissSmartStart()
     // Normal confirmation only presents the new session. Only the separately
     // disclosed voice action may unlock the microphone on this same gesture.
     return openNativeVoice(native.program,native.topic,startVoice,Symbol('smart-start'),playback)
   }
   if(choice.sessionId&&standardScenarioTopic(choice.sessionId)&&accountSaving&&accountId&&resumeLookupReady&&!resumeBusy&&!resumeError){
     // Explicit new admission. The archive keeps each earlier draft; S00 and
     // the server's course template still precede the actual conversation.
     const started=onStart?.({kind:'course',courseSessionId:choice.sessionId,accountId,personaId,courseRunId:null,
       startVoice:false,liveConsent:false,autoEnterModule:true,smartStartNew:true})
     if(started!==true&&started!=='pending')return false
     dismissSmartStart();return true
   }
   // The course portrait exposes Smart Start after the greeting. It must
   // admit the same verified first session as the general portrait.
   if(accountSaving&&id==='life-coaching'&&(!clarityLiveReady||primaryDisabled||clarityPreparationFailed||(!quickLanding&&!greetingStarted)))return false
   dismissSmartStart()
   if(choice.kind==='practice'&&(!accountSaving||!accountId)){
     void gate.begin({id:ANTI_STRESS_MINI_SESSION_ID,locale:lang})
     return true
   }
   const ready=accountSaving&&accountId&&!nativeOwnerPending
   if(ready&&id==='life-coaching'&&(quickLanding||greetingStarted)&&!primaryDisabled&&launchIntent.kind==='session'&&
      clarityCourseDay(selectedTopic)&&mainEntry&&!['route','lookup'].includes(mainEntry.kind)&&
      mainEntry.kind==='new'&&!clarityPreparationFailed){
     chooseSession(selectedTopic,{smartStart:true,startVoice:false},mainEntry)
     return true
   }
   // Keep guest authorization, independent practice and bound course recovery.
   router.push(choice.href);return true
 }
 // Keep discovery URLs separate: Details belong to the dropdown; Chat never opens a course landing.
 const quickActionLabel=({ru:'Чат',en:'Chat',es:'Chat'})[lang]
 const guidedActionLabel=({ru:'Практика',en:'Practice',es:'Práctica'})[lang]
 const quickUnavailable=({ru:'Живой диалог пока недоступен для этого формата.',en:'Live conversation is not available for this format yet.',es:'La conversación en directo aún no está disponible para este formato.'})[lang]
 const portraitModule=quickLanding&&standardScenarioTopic(quickVoiceModule?.id)
 const monitorModuleEntry=publicModuleEntry||Boolean(portraitModule)
 const disclosedModuleId=standardVoiceNotice&&nativeOwner?
   (modularScenario?.id||(quickLanding&&standardScenarioTopic(quickVoiceModule?.id)?.id)):null
 const portraitRecovery=Boolean(resumeError&&!resumeBusy&&accountSaving&&accountId&&portraitModule&&
   disclosedModuleId===quickVoiceModule.id&&!nativeOwnerPending&&!accessError&&!goalTopic&&!courseRunId&&!businessRunId&&!clarityDay&&!initialBusinessCourseId)
 const retryPortraitVoice=Boolean(portraitModule&&accountSaving&&!entryPending&&!nativeOwnerPending&&!portraitRecovery&&(resumeError||!disclosedModuleId))
 // A navigation during draft lookup loses the trusted microphone gesture.
 // Keep the current portrait until its owner-specific entry decision is ready.
 const moduleLookupPending=Boolean(standardScenarioTopic(quickVoiceModule?.id)&&accountSaving&&accountId&&
   !goalTopic&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&
   (resumeBusy||(!resumeLookupReady&&!resumeError)))
 const quickTitle=quickSession?.title||quickEntry?.title||(!quickLanding?BASIC_COACHING_TITLE:({ru:'Формат недоступен',en:'Format unavailable',es:'Formato no disponible'})[lang])
 function chooseQuickFormat(id,sessionId){
   const entry=quickEntries.find(item=>item.id===id)
   if(!entry?.href||(entry.sessions?.length&&!entry.sessions.some(session=>session.id===sessionId)))return
   const nextId=sessionId||id
   const priorTopic=nextId===SMART_START_DESCRIPTOR.id?smartStartContext:nextId
   if(priorTopic)setLastTopicChoice({personaId,lang,id:priorTopic})
   setPrimaryNotice('')
   setQuickChoice({scope:quickScope,id,sessionId})
   const current=window.location.pathname+window.location.search+window.location.hash
   const destination=coachPresentationHref(current,sessionId||id)
   if(destination!==current)window.history.replaceState(window.history.state,'',destination)
 }
 // Only explicit sequential Express or exact bound Clarity sessions offer a private pre-session review.
 const reviewCoachId=expressIntent?.position>1?personaId:null
 const reviewDay=clarityCourseDay(selectedTopic)
 const showPracticeReview=accountSaving&&accountId&&!entryPending&&(reviewCoachId||sessionProgram==='clarity'&&courseRunId&&[2,3].includes(reviewDay))
 const selectedCard=card&&selectedTopic===clarityCourseId(card.progress.session)?card:null
 const freshIntroduction=launchIntent.entryKind==='free-method'
 const mainEntry=launchIntent.kind==='session'?resolvePrimaryCoachEntry({...entryInput(selectedTopic),freshIntroduction},selectedCard):null
 // Only a fresh unbound entry is a native rehearsal. Saved sessions, catalog
 // retries and private preparations keep their own existing action.
 const nativeClarityEntry=Boolean(nativeOwner&&!businessRunId&&!goalTopic&&!courseRunId&&sessionProgram==='clarity'&&launchIntent.kind==='session'&&mainEntry?.kind==='new')
 const needsClarityPreparation=mainEntry?.kind==='new'&&accountSaving&&Boolean(clarityCourseDay(selectedTopic))&&!clarityDay&&!courseRunId
 const selectedClarityPreparation=clarityPreparation?.sessionId===selectedTopic?clarityPreparation:null
 const clarityPreparationPending=needsClarityPreparation&&!['ready','error'].includes(selectedClarityPreparation?.status)
 const clarityPreparationFailed=needsClarityPreparation&&selectedClarityPreparation?.status==='error'
 const prepareClarityRef=useRef(onPrepareClaritySession);prepareClarityRef.current=onPrepareClaritySession
 useEffect(()=>{
   if(!accountSaving||entryPending||resumeBusy||!resumeLookupReady)return
   void prepareClarityRef.current?.(needsClarityPreparation?selectedTopic:null)
 },[needsClarityPreparation,selectedTopic,accountSaving,accountId,personaId,lang,entryPending,resumeBusy,resumeLookupReady])
 const readyForLive=!nativeClarityEntry&&mainEntry?.kind==='new'&&accountSaving&&!clarityPreparationPending&&!clarityPreparationFailed&&Boolean(clarityCourseDay(selectedTopic)&&clarityLiveReady)
 const liveNotice=({
   en:'Starting voice consents to sending your voice and transcripts to Google Gemini through an eligible private connection. Microphone permission is required. Google Free may use inputs to improve models and is limited to isolated training, not personal sessions. You can choose text.',
   ru:'Запуская голос, вы соглашаетесь передавать голос и расшифровки Google Gemini через доступное приватное подключение. Требуется разрешение на микрофон. Google Free может использовать данные для улучшения моделей и допускается только для изолированной тренировки, не личных сессий. Можно выбрать текст.',
   es:'Al iniciar la voz, aceptas enviar voz y transcripciones a Google Gemini mediante una conexión privada habilitada. Se requiere permiso del micrófono. Google Free puede usar datos para mejorar modelos y se limita a pruebas aisladas, no sesiones personales. Puedes elegir texto.',
 })[lang]
 const displayProgress=projectPrimarySessionProgress(selectedCard,mainEntry,selectedTopic)
 const introductoryLabel=({en:'Start introductory session',ru:'Начать вводную сессию',es:'Iniciar sesión introductoria'})[lang]
 const startLabel=({en:'Start session',ru:'Начать сессию',es:'Iniciar sesión'})[lang]
 const retryLabel=({en:'Retry session lookup',ru:'Повторить поиск сессии',es:'Reintentar búsqueda de sesión'})[lang]
 const checkingLabel=({en:'Checking session…',ru:'Проверяем сессию…',es:'Comprobando sesión…'})[lang]
 const checkingSession=(!nativeClarityEntry&&clarityPreparationPending)||launchIntent.kind==='lookup'&&launchIntent.status==='loading'||mainEntry?.kind==='lookup'&&resumeBusy
 const needsLookup=(!nativeClarityEntry&&clarityPreparationFailed)||launchIntent.kind==='lookup'||mainEntry?.kind==='lookup'
 const actionLabel=checkingSession?checkingLabel:needsLookup?retryLabel:mainEntry?.kind==='resume'?ui.resume:
   mainEntry?.kind==='choose'?({en:'Choose saved session',ru:'Выбрать сохранённую сессию',es:'Elegir sesión guardada'})[lang]:
   mainEntry?.kind==='route'?({en:'Open session',ru:'Открыть сессию',es:'Abrir sesión'})[lang]:actions.start
 const primaryLabel=freshIntroduction?introductoryLabel:
   businessLesson?coachCourseLocal(businessLesson.title,lang):goalTopic?coachCourseLocal(goalTopic.title,lang):selectedTopic&&clarityCourseDay(selectedTopic)?CLARITY_COURSE_GROUP.sessions[clarityCourseDay(selectedTopic)-1].title[lang]:sessionCourse.title
 // Durations come from the selected authored scenario. A saved percentage is
 // never converted into an invented remaining-time or provider allowance.
 const sessionSeconds=modularScenario?STANDARD_SCENARIO_SECONDS:businessLesson?businessDaybookCoachBlueprint(businessLesson.id,lang).durationSeconds:
   !freshIntroduction&&sessionProgram==='clarity'?CLARITY_COURSE_SECONDS:
   sessionProgram==='anti-stress'?ANTI_STRESS_SESSION_SECONDS:null
 const sessionMinutes=sessionSeconds===null?null:sessionSeconds/60
 const resumeTiming=mainEntry?.kind==='resume'&&mainEntry.item?.courseSessionId===selectedTopic?mainEntry.item.clarityTime:null
 const remainingSeconds=clarityCourseDay(selectedTopic)&&mainEntry?.item?.courseRunId&&
   Number.isInteger(resumeTiming?.elapsedSeconds)&&Number.isInteger(resumeTiming?.remainingSeconds)&&
   resumeTiming.elapsedSeconds>=0&&resumeTiming.remainingSeconds>=0&&
   resumeTiming.elapsedSeconds+resumeTiming.remainingSeconds===CLARITY_COURSE_SECONDS?resumeTiming.remainingSeconds:null
 const durationLabel=remainingSeconds!==null?actions.remaining(clockText(remainingSeconds)):sessionMinutes!==null?actions.minutes(sessionMinutes):primaryLabel
 const publicExpressCoach=PUBLIC_COACH_RAIL_IDS.includes(personaId)
 const expressActionId='express_intro-'+personaId
 const [expressNotice,setExpressNotice]=useState('')
 const gateError=({en:'Could not continue. Please try again.',ru:'Не удалось продолжить. Попробуйте ещё раз.',es:'No pudimos continuar. Inténtalo de nuevo.'})[lang]
 const gate=useGooglePageAction({locale:pageLocale,continuation:'my-coach-action',kind:'coach-topic',onAuthorized:async action=>{
   if(action.locale&&words[action.locale])onRestoreLocale?.(action.locale)
    if(action.id==='caesar-video'){
      if(personaId==='caesar')await onRequestCaesarVideo?.()
      return
    }
   if(action.id===expressActionId){
     if(!publicExpressCoach||chosen.current||switching.current)return
     const selectedLang=words[action.locale]?action.locale:lang
     if(!expressAvailable||typeof onExpressStart!=='function'){
       setExpressNotice(expressCopy(selectedLang).unavailable)
       return
     }
     chosen.current=true
     try{
       audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
       setAudioActive(false);setPhase('preview');topicDialog.current?.close()
       // Authorization resumes only the requested introduction. The host still
       // has to obtain explicit consent and a dedicated server entitlement.
       const result=await onExpressStart({personaId,locale:selectedLang,mode:'express_intro'})
       if(result===false||result==='used'){chosen.current=false;setExpressNotice(result==='used'?({en:'You have already used your free chat with this coach. Choose another coach or start a full course.',ru:'Вы уже использовали бесплатный чат с этим коучем. Выберите другого коуча или начните курс.',es:'Ya usaste tu chat gratuito con este coach. Elige otro coach o empieza un curso.'})[lang]:gateError)}
     }catch(error){chosen.current=false;throw error}
     return
   }
   if(action.id===COACH_ACQUAINTANCE_ID){
     const {account}=await appFetch('bootstrap?view=portrait')
     setAcquaintanceRequest({owner:account.id,personaId})
     if(!accountId&&!entryPending)onRetryGreetingIdentity?.()
     return
   }
   // Restore only the selected topic; OAuth is never proof that audio ended.
   if(!accountId&&!entryPending)onRetryGreetingIdentity?.()
   if(action.id===ANTI_STRESS_MINI_SESSION_ID){
     // Only restore the chosen relaxation screen. Voice still requires a fresh tap.
     if(!businessRunId&&!courseRunId&&!goalTopic&&!clarityDay&&expressRelaxCompletion(personaId,action.locale||lang,FRESH_EXPRESS_SCENARIO_RELEASE)){
       const params=new URLSearchParams()
       params.set('coach',personaId)
       for(const key of ['method','warmth','directness','pace','depth'])if(query?.get(key))params.set(key,query.get(key))
       params.set('expressRelax',personaId)
       router.replace('/'+(action.locale||lang)+'/coaching/sessions?'+params)
     }
     return
   }
   if(businessRunId||courseRunId||goalTopic||clarityDay||sessionProgram!=='clarity')return
   if(action.id==='clarity'||clarityCourseDay(action.id)){
     // An OAuth receipt restores intent, not voice consent or a guessed run/day.
     // Legacy selectors used to return to the portrait-only unbound day URL.
     // The direct Basic entry rechecks the actual next day on the server.
     if(lifeEntry){setReadyTopic(null);return}
     const href=coachSessionHref(action.locale||lang,personaId)
     if(!href)return
     const [path,search]=href.split('?')
     const params=new URLSearchParams(search)
     params.set('greetingProgram','clarity');params.set('start','life-coaching')
     for(const key of ['method','warmth','directness','pace','depth'])if(query?.get(key))params.set(key,query.get(key))
     router.replace(path+'?'+params.toString())
   }else if(action.id===INTRODUCTORY_COACH_SESSION_ID)setReadyTopic(action.id)
 }})
 // A return to a guest page from another tab or the back-forward cache
 // can follow a successful sign-in. Refresh identity only, never start audio.
 useEffect(()=>{
   if(!monitorModuleEntry||accountSaving||entryPending||entryRecoveryVisible||gate.open||gate.busy)return
   let requested=false
   function refresh(){
     if(requested||document.visibilityState!=='visible'||chosen.current||switching.current)return
     requested=true
     onRetryGreetingIdentity?.()
   }
   function restored(event){if(event.persisted)refresh()}
   document.addEventListener('visibilitychange',refresh)
   window.addEventListener('pageshow',restored)
   return()=>{
     document.removeEventListener('visibilitychange',refresh)
     window.removeEventListener('pageshow',restored)
   }
 },[monitorModuleEntry,accountSaving,entryPending,entryRecoveryVisible,gate.open,gate.busy,onRetryGreetingIdentity])
 const primaryDisabled=entryPending||gate.busy||relaxBusy||(publicModuleEntry&&nativeOwnerPending)||(nativeOwnerPending&&sessionProgram==='clarity'&&!courseRunId&&!goalTopic&&!businessRunId)||(!nativeClarityEntry&&checkingSession)||Boolean(courseRunId&&!accountSaving)
 useEffect(()=>{
   if(!acquaintanceRequest)return
   if(acquaintanceRequest.personaId!==personaId){setAcquaintanceRequest(null);return}
   if(!accountSaving||!accountId||nativeOwnerPending)return
   setAcquaintanceRequest(null)
   if(quickLanding&&nativePracticeAccess===false)return
   if(acquaintanceRequest.owner===accountId){if(!openNativeVoice('acquaintance','acquaintance_public'))enterOrNavigateAcquaintance()}
 },[acquaintanceRequest,accountSaving,accountId,personaId,nativeOwnerPending,nativeOwner,quickLanding,nativePracticeAccess])
 useEffect(()=>()=>{clearTimeout(shortGreetingReveal.current);relaxRequest.current=null;audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null},[])
 useEffect(()=>{
   if(relaxRequest.current){relaxRequest.current=null;chosen.current=false}
   setRelaxBusy(false)
   setResumePickerOpen(false)
 },[personaId,lang,accountId])
 useEffect(()=>{clearTimeout(shortGreetingReveal.current);audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null;
   topicDialog.current?.close();setSheetOpen(false);chosen.current=false;switching.current=false;touchOrigin.current=null;setExpandedGroup(null);
   setGreetingStarted(false);setPhase('preview');setError('');setExpressNotice('');setPrimaryNotice('');setAudioActive(false);setTime(0);setDuration(null);setExpanded(false);setSettingsOpen(false);setGreetingFrame(null);setVideoVisible(false)},[personaId,lang])
 useEffect(()=>{
   const pending=pendingAcquaintanceNavigation
   if(!pending||courseRunId||clarityDay||goalTopic||businessRunId)return
   const exactDestination=window.location.pathname+window.location.search===pending.href&&program==='acquaintance'&&personaId===pending.personaId&&lang===pending.locale
   if(!exactDestination||Date.now()>pending.expiresAt){pendingAcquaintanceNavigation=null;return}
   if(entryPending)return
   pendingAcquaintanceNavigation=null
   if(accountSaving&&accountId===pending.accountId)launchAcquaintance(pending.startVoice===true)
 },[program,personaId,lang,courseRunId,clarityDay,goalTopic,businessRunId,accountSaving,accountId,entryPending])
 useEffect(()=>{if(!expanded)return;const escape=e=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[expanded])
 function selectProgram(id){
   if(goalTopic||clarityDay||courseRunId||businessRunId||!canonicalCoachCourseId(id)||id===program||gate.busy)return
   setProgram(id);setReadyTopic(null);setPrimaryNotice('')
   // Public course preference only; retain it across the existing Google return.
   const url=new URL(window.location.href)
   url.searchParams.set('greetingProgram',id)
   url.searchParams.delete('businessCourse')
   url.searchParams.delete('greetingTopic')
   url.searchParams.delete('expressRelax')
   url.searchParams.delete('coachFormat')
   window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
 }
 function switchCoach(direction,targetId=null,nextMode=practice.mode,nextCategory=practice.category){
   if(!canSwitch||chosen.current||switching.current||gate.busy||categoryDialog.current?.open)return
   const roster=portraitFeed?categoryRoster(nextCategory,nextMode):PUBLIC_COACH_RAIL_IDS
   const neighbor=portraitFeed&&!targetId?greetingPortraitNeighbor(categoryRoster(nextCategory,'coach'),categoryRoster(nextCategory,'practice'),personaId,nextMode,direction):null
   const nextId=portraitFeed?(targetId?(roster.includes(targetId)&&targetId!==personaId?targetId:null):neighbor?.id):greetingCoachNeighbor(roster,personaId,direction)
   if(neighbor)nextMode=neighbor.mode
   // A one-coach filter can cross into the same coach's practice without a route remount.
   if(portraitFeed&&nextId===personaId&&nextMode!==practice.mode){
     touchOrigin.current=null
     stopPortraitGreeting()
     flushSync(()=>practice.choose(nextMode))
     return
   }
   const href=nextId&&clarityCoachHref(coachSessionHref(lang,nextId),clarityDay,courseRunId)
   if(!href)return
   switching.current=true
   touchOrigin.current=null
   // Invalidate late audio callbacks before stopping the previous greeting.
   clearTimeout(shortGreetingReveal.current)
   audioRun.current++
   detachAudio.current();player.current?.cancel?.()
   player.current=null
   setGreetingStarted(false);setPhase('preview');setError('');setAudioActive(false);setVideoVisible(false)
   // Existing route remounts MyCoachLiveDialogue by persona ID. Do not start Live here.
   if(goalTopic)router.push(goalCoachHref(href,goalTopic.id))
   else if(businessLesson)router.push(href+'&businessCourse='+encodeURIComponent(businessLesson.id)+'&businessRunId='+encodeURIComponent(businessRunId))
   else if(expressIntent){
     const next=new URL(href,window.location.origin)
     if(expressRelaxCompletion(nextId,lang,FRESH_EXPRESS_SCENARIO_RELEASE))next.searchParams.set('expressRelax',nextId)
     else next.searchParams.set('coachFormat','express-relax')
     router.push(next.pathname+next.search)
   }
   else if(quickLanding){
     // Keep the public presentation and its selected format on coach switches.
     const next=new URL(href,window.location.origin)
     if(catalogIntroEntry){
       next.searchParams.set('greetingProgram','clarity')
       next.searchParams.set('greetingTopic',INTRODUCTORY_COACH_SESSION_ID)
     }
     const destination=coachPresentationHref(next.pathname+next.search,selectedPresentationFormat)
     router.push(portraitFeed?practice.nextHref(destination,nextId,nextMode,nextCategory):isCoachFeedOrigin(window.location.pathname+window.location.search+window.location.hash)?coachFeedProfileHref(destination):destination)
   }
   else {
     const next=new URL(href,window.location.origin)
     next.searchParams.set('greetingProgram',program)
     if(!courseRunId&&!clarityDay&&program==='clarity'&&(restoredTopic===INTRODUCTORY_COACH_SESSION_ID||clarityCourseDay(restoredTopic)))next.searchParams.set('greetingTopic',restoredTopic)
     router.push(next.pathname+next.search)
   }
 }
 function beginSwipe(event){
   if(event.target.closest?.('button,a,input,select,summary,details,[role=dialog],[data-coach-session-menu]')||!feedCanSwitch||categoryDialog.current?.open||switching.current||chosen.current||event.touches.length!==1){
     touchOrigin.current=null;return
   }
   const touch=event.touches[0]
   touchOrigin.current={id:touch.identifier,x:touch.clientX,y:touch.clientY}
 }
 function endSwipe(event){
   const origin=touchOrigin.current
   touchOrigin.current=null
   if(!origin||event.touches.length!==0)return
   const touch=Array.from(event.changedTouches).find(item=>item.identifier===origin.id)
   if(!touch)return
   const direction=(portraitFeed?greetingFeedSwipeDirection:greetingSwipeDirection)(touch.clientX-origin.x,touch.clientY-origin.y)
   if(direction)switchCoach(direction)
 }
 // Preserve the actual preview proportions; expanding is a separate intentional action.
 function captureGreetingFrame(){
   const media=cinemaMediaRef.current?.getBoundingClientRect()
   const portrait=portraitSpaceRef.current?.getBoundingClientRect()
   if(media?.width>0&&media.height>0&&portrait?.width>0&&portrait.height>0){
     setGreetingFrame({media:media.width/media.height,portrait:portrait.width/portrait.height})
   }
 }
 function toggleExpanded(){
   if(!expanded&&!greetingFrame)captureGreetingFrame()
   setExpanded(previous=>!previous)
 }
 function playGreeting(){
   if(switching.current||chosen.current)return
   if(!greetingFrame&&!expanded)captureGreetingFrame()
   clearTimeout(shortGreetingReveal.current)
   const clip=caesarMedia?.greeting
   const url=coachIntroAudioPath(personaId,lang)
   if(!clip&&!url){setError(ui.error);setPhase('preview');return}
   audioRun.current++
   const generation=audioRun.current
   detachAudio.current();player.current?.cancel?.()
   player.current=null
   setError('');setTime(0);setDuration(null);setAudioActive(false);setVideoVisible(false);setPhase('playing')
   let failed=false
   function revealAtPosition(seconds){
     if(audioRun.current===generation&&Number.isFinite(seconds)&&seconds>=GREETING_ACTION_DELAY_SECONDS)setGreetingStarted(true)
   }
   function fail(){if(audioRun.current!==generation)return;failed=true;detachAudio.current();player.current=null;setAudioActive(false);setVideoVisible(false);setError(ui.error);setPhase('preview')}
   try{
     const options={
       locale:lang,muted:muteRef.current,archiveOnly:true,
       onStart:()=>{if(audioRun.current===generation){setAudioActive(true);setVideoVisible(Boolean(clip));setPhase('playing')}},
       onEnd:()=>{if(audioRun.current===generation){const audio=player.current?.audio;if(!audio?.ended||!Number.isFinite(audio.duration)||audio.duration<=0){fail();return}setDuration(audio.duration);setTime(audio.duration);revealAtPosition(audio.duration);if(audio.duration<GREETING_ACTION_DELAY_SECONDS){shortGreetingReveal.current=window.setTimeout(()=>revealAtPosition(GREETING_ACTION_DELAY_SECONDS),(GREETING_ACTION_DELAY_SECONDS-audio.duration)*1000)}detachAudio.current();player.current=null;setAudioActive(false);setVideoVisible(false);setPhase('complete')}},
       onBlocked:fail,onError:fail,
     }
     const active=clip?startCaesarGreetingVideo(greetingVideoRef.current,clip,options):startDirectCoachIntroAudio(url,options)
     if(failed){active.cancel();return}
     player.current=active
     const audio=active.audio
     function position(){if(audioRun.current!==generation)return;if(Number.isFinite(audio.duration)){setDuration(audio.duration);setTime(audio.currentTime);if(!audio.seeking&&!audio.paused)revealAtPosition(audio.currentTime)}}
     function playing(){if(audioRun.current===generation){setAudioActive(true);setPhase('playing')}}
     audio.addEventListener('loadedmetadata',position);audio.addEventListener('timeupdate',position);audio.addEventListener('playing',playing)
     detachAudio.current=()=>{audio.removeEventListener('loadedmetadata',position);audio.removeEventListener('timeupdate',position);audio.removeEventListener('playing',playing)}
     position()
   }catch{fail()}
 }
 function toggleGreeting(){
   const audio=player.current?.audio
   if(phase==='playing'&&audioActive&&audio){audio.pause();setPhase('paused');setAudioActive(false);return}
   if(phase==='paused'&&audio){try{const p=audio.play();if(p?.catch)void p.catch(()=>{setError(ui.error);setPhase('paused')})}catch{setError(ui.error)}return}
   if(phase!=='playing')playGreeting()
 }
 function seek(value){
   const audio=player.current?.audio
   if(audio&&Number.isFinite(audio.duration)&&audio.duration>0){audio.currentTime=Math.max(0,Math.min(audio.duration,Number(value)));setTime(audio.currentTime)}
 }
 function toggleMute(){muteRef.current=!muteRef.current;player.current?.setMuted?.(muteRef.current);setMuted(muteRef.current)}
 function openNativeVoice(program,topic=null,trusted=false,handoff=null,playback=null){
   if(!nativeOwner||entryPending||gate.busy||chosen.current||switching.current)return false
   audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   setAudioActive(false);setPhase('preview');setPrimaryNotice('');setSheetOpen(false);topicDialog.current?.close()
   const request={program,topic,accountId,personaId,locale:lang,handoff}
   if(playback){flushSync(()=>setNativeRequest(request));nativeStartRef.current?.start(false,playback)}
   else if(trusted===true){flushSync(()=>setNativeRequest(request));nativeStartRef.current?.start(true)}
   else setNativeRequest(request)
   return true
 }
 function chooseSession(id,options,selectedEntry){
   const moduleTap=options?.autoEnterModule===true&&Boolean(standardScenarioTopic(id))&&!courseRunId&&!businessRunId&&!clarityDay
   const lifeTap=options?.smartStart===true&&options.startVoice===false&&smartStartAllowed&&smartStartScope?.key===smartStartKey&&
     quickLanding&&accountSaving&&!primaryDisabled&&id===selectedTopic&&Boolean(clarityCourseDay(id))&&selectedEntry===mainEntry&&mainEntry?.kind==='new'&&card?.runId===null
   // A trusted portrait Chat may start the exact prepared private Life session
   // without playing the presentation; it cannot bypass lookup or recovery.
   const portraitLifeTap=options?.portraitLife===true&&options.startVoice===true&&quickLanding&&accountSaving&&
     readyForLive&&!primaryDisabled&&quickEntry?.id==='life-coaching'&&id===selectedTopic&&Boolean(clarityCourseDay(id))&&
     selectedEntry===mainEntry&&mainEntry?.kind==='new'
   if(entryPending||(!greetingStarted&&!directCoaching&&!moduleTap&&!lifeTap&&!portraitLifeTap)||chosen.current||switching.current||gate.busy)return
   if((businessRunId||businessDaybookCoachSession(id))&&(!businessRunId||id!==initialBusinessCourseId))return
   if(courseRunId&&!accountSaving)return
   if(goalTopic&&id!==goalTopic.id)return
   if(clarityDay&&id!==clarityCourseId(clarityDay))return
   if(!accountSaving){topicDialog.current?.close();void gate.begin({id,locale:lang});return}
   if(!options?.privateProfile&&(id===INTRODUCTORY_COACH_SESSION_ID||clarityCourseDay(id))&&nativeOwnerPending){setPrimaryNotice(({ru:'Проверяем доступ к голосовому каналу.',en:'Checking access to live voice.',es:'Comprobando acceso a la voz.'})[lang]);return}
   if(nativeClarityEntry&&!options?.privateProfile&&(id===INTRODUCTORY_COACH_SESSION_ID||clarityCourseDay(id))&&openNativeVoice('clarity',id,options?.startVoice===true))return
   if(clarityCourseDay(id)&&(
     courseLookup.status!=='ready'||!card||card.progress.complete||
     (!courseRunId&&card.runId&&id!==clarityCourseId(card.progress.session))
   )){
     setPrimaryNotice(gateError);return
   }
   const entry=selectedEntry||(options?.privateProfile?{kind:'new'}:resolvePrimaryCoachEntry({...entryInput(id),freshIntroduction:id===INTRODUCTORY_COACH_SESSION_ID},card&&id===clarityCourseId(card.progress.session)?card:null))
   if(entry.kind!=='new'){
     topicDialog.current?.close()
     if(entry.kind==='resume'&&onResumeSession&&moduleTap&&options?.startVoice===true){
       void onResumeSession(entry.item,null,true);return
     }
     if(entry.kind==='resume'&&onResumeSession){void onResumeSession(entry.item);return}
     if(entry.kind==='route'){
       const href=clarityCoachHref(coachSessionHref(lang,personaId),entry.day,entry.runId)
       router.push(lifeEntry||quickLanding?href+'&entry=express-coaching':href);return
     }
     if(entry.kind==='lookup'&&!resumeBusy)void onReloadSessions?.()
     if(resumeControl)setResumePickerOpen(true)
     return
   }
   if(courseRunId&&!entry.boundStart)return
   // Read the scoped disclosure while the trusted interaction is still intact.
   const standardVoiceTap=moduleTap&&options?.startVoice===true&&(
     id===disclosedModuleId&&standardVoiceNoticeVisible(document.getElementById(modularScenario?(options?.fromStandardDialog===true?'hh-topic-direct-module-voice':'hh-direct-module-voice'):'hh-profile-live-voice-notice'))||
     exactSmartStartVoiceGesture({event:options.smartStartStandardEvent,document,sessionId:id,
        expectedSessionId:hasVoicePracticeEntry(id)?standardVoicePracticeEntry(id,lang,personaId)?.target:null,
        disclosure:smartStartStandardNotice(smartStartChoices.find(choice=>choice.sessionId===id)),
        ready:Boolean(smartStartAllowed&&smartStartScope?.key===smartStartKey&&smartStartVisit.current===smartStartScope&&nativeOwner&&!nativeOwnerPending&&accountSaving&&accountId&&resumeLookupReady&&!resumeBusy&&!resumeError)}))
   if(options?.smartStartStandardEvent&&!standardVoiceTap)return false
   chosen.current=true
   topicDialog.current?.close()
   audioRun.current++
   detachAudio.current();player.current?.cancel?.()
   player.current=null
   const kind=options?.privateProfile?'profile':id===INTRODUCTORY_COACH_SESSION_ID?'free-method':'course'
   // Only the current trusted tap after the visible provider disclosure can
   // consent to eligible voice. Restored navigation carries intent only.
   const started=onStart?.({kind,courseSessionId:id,accountId,personaId,courseRunId,startVoice:options?.startVoice===true,
     liveConsent:options?.startVoice===true&&readyForLive&&id===selectedTopic,...(moduleTap?{autoEnterModule:true,standardVoiceTap}:{})})
   if(started===false||started==='pending'){
     chosen.current=false
     if(started===false)setPrimaryNotice(gateError)
     setAudioActive(false);setPhase('preview')
     if(started===false&&resumeControl&&savedSessions.length>0)setResumePickerOpen(true)
   }
   return started===true||started==='pending'
 }
 function choosePrimarySession(startVoice=false,fromStandardDialog=false){
    if((!greetingStarted&&!directCoaching)||chosen.current||switching.current||primaryDisabled)return
    setPrimaryNotice('')
    if(nativeClarityEntry&&openNativeVoice('clarity',selectedTopic,startVoice))return
    if(clarityPreparationFailed){void prepareClarityRef.current?.(selectedTopic,{retry:true});return}
    if(launchIntent.kind==='completed'&&(quickLanding||directCoaching)&&launchIntent.runId){router.push('/'+lang+'/app/daybook?program=clarity&courseRunId='+encodeURIComponent(launchIntent.runId));return}
    if(launchIntent.kind==='authorize'){topicDialog.current?.close();void gate.begin({id:launchIntent.action,locale:lang});return}
    if(launchIntent.kind==='lookup'){courseLookup.retry();return}
    if(launchIntent.kind!=='session')return
    if(modularScenario){
      if(startVoice!==true)return
      if(nativeOwnerPending){setPrimaryNotice(checkingLabel);return}
      // Keep the explicit voice intent. A saved session keeps its existing recovery flow.
      if(mainEntry?.kind==='new'&&(disclosedModuleId!==selectedTopic||
         !standardVoiceNoticeVisible(document.getElementById(fromStandardDialog?'hh-topic-direct-module-voice':'hh-direct-module-voice')))){
        setPrimaryNotice(disclosedModuleId===selectedTopic?({ru:'Покажите условия голосовой связи целиком, затем нажмите «Начать голосом».',en:'Bring the full voice notice into view, then tap Start voice session.',es:'Muestra todo el aviso de voz y vuelve a pulsar iniciar.'})[lang]:standardVoiceUnavailable||quickUnavailable)
        return
      }
      chooseSession(selectedTopic,{autoEnterModule:true,startVoice:true,fromStandardDialog},mainEntry);return
    }
    chooseSession(selectedTopic,{startVoice},mainEntry)
  }

  function showTopics(){
   setSheetOpen(false);setExpandedGroup(null)
   requestAnimationFrame(()=>{if(topicDialog.current&&!topicDialog.current.open)topicDialog.current.showModal()})
 }
 const label=name||localCoachText(persona?.name,lang)||''
 const profileAvatar=coachModuleMotionMedia(personaId)?.poster||coachGreetingPoster(personaId)||'/images/holistic-house/my-coach-motion/'+(personaId==='genie'?'genie-natural-opening-v2-rail-w512.webp':personaId==='harry'?'harry-soft-still.webp':personaId==='caesar'?'caesar-emblem.svg':personaId+'-still.webp')
 const identityProfileLabel=label+' · '+({ru:'Открыть профиль коуча',en:'Open coach profile',es:'Abrir perfil del coach'})[lang]
 function launchAcquaintance(startVoice=false,textOnly=false){
   if(chosen.current||switching.current)return
   chosen.current=true
   audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   const started=onStart?.({kind:'acquaintance',courseSessionId:COACH_ACQUAINTANCE_ID,accountId,personaId,courseRunId:null,startVoice:startVoice===true,...(textOnly?{textOnly:true}:{})})
   if(started===false||started==='pending'){
     chosen.current=false
     if(started===false)setPrimaryNotice(gateError)
     setAudioActive(false);setPhase('preview')
   }
 }
 function enterOrNavigateAcquaintance(startVoice=false){
   if(chosen.current||switching.current)return
   if(!goalTopic&&!clarityDay&&!courseRunId&&!businessRunId){launchAcquaintance(startVoice);return}
   const href=coachCourseEntryHref(lang,'acquaintance',personaId)
   chosen.current=true
   audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   pendingAcquaintanceNavigation={href,accountId,personaId,locale:lang,startVoice:startVoice===true,expiresAt:Date.now()+30000}
   router.push(href)
 }
 function showMiniUnavailable(){
   setPrimaryNotice(actions.miniUnavailable)
 }
 async function openRelax(startVoice=false,portraitTalk=false){
   // An explicit Talk click is independent of the archived About me recording.
   if((!greetingStarted&&!expressIntent&&!portraitTalk)||entryPending||gate.busy||chosen.current||switching.current)return
   if(!accountId){void gate.begin({id:ANTI_STRESS_MINI_SESSION_ID,locale:lang});return}
   if(nativeOwnerPending){setPrimaryNotice(({ru:'Проверяем доступ к голосовому каналу.',en:'Checking access to live voice.',es:'Comprobando acceso a la voz.'})[lang]);return}
   if(nativeOwner&&!nativeMiniScenarioSupported(personaId,lang,FRESH_EXPRESS_SCENARIO_RELEASE)){showMiniUnavailable();return}
   if(openNativeVoice('anti-stress',ANTI_STRESS_MINI_SESSION_ID,startVoice))return
   const request={accountId,personaId,locale:lang}
   relaxRequest.current=request;chosen.current=true;setRelaxBusy(true)
   setPrimaryNotice('')
   audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   setAudioActive(false);setPhase('preview')
   let accepted=false
   try{
     const result=typeof onRelaxStart==='function'?await onRelaxStart({
       kind:'anti-stress-mini',courseSessionId:ANTI_STRESS_MINI_SESSION_ID,scenarioVersion:ANTI_STRESS_MINI_VERSION,
       programType:'therapy',durationSeconds:ANTI_STRESS_MINI_SECONDS,...request,startVoice:startVoice===true,
     }):'unavailable'
     if(relaxRequest.current!==request)return
     accepted=result===true
     if(!accepted&&result!=='pending')showMiniUnavailable()
   }catch{
     if(relaxRequest.current===request)showMiniUnavailable()
   }finally{
     if(relaxRequest.current===request){
       relaxRequest.current=null;chosen.current=accepted;setRelaxBusy(false)
     }
   }
 }
 function openAcquaintance(startVoice=false){
   if(entryPending||gate.busy||chosen.current||switching.current)return
   if(nativeOwnerPending){setPrimaryNotice(({ru:'Проверяем доступ к голосовому каналу.',en:'Checking access to live voice.',es:'Comprobando acceso a la voz.'})[lang]);return}
   if(openNativeVoice('acquaintance','acquaintance_public',startVoice))return
   if(accountSaving&&accountId)enterOrNavigateAcquaintance(startVoice)
   else void gate.begin({id:COACH_ACQUAINTANCE_ID,locale:lang})
 }
 function authorizeDirectCoaching(){
   if(!directCoaching||accountSaving||entryPending||gate.busy||chosen.current||switching.current)return
   const action=launchIntent.kind==='authorize'?launchIntent.action:
     launchIntent.kind==='session'&&launchIntent.topic&&modularScenario&&launchIntent.topic===modularScenario.id?modularScenario.id:null
   if(!action)return
   // Keep the exact scenario and coach through the existing Google continuation.
   // Signing in does not choose a recovery mode or grant voice consent.
   void gate.begin({id:action,locale:lang})
 }
 // One gesture listener per view: entire public profile or legacy portrait.
 const swipeHandlers={
   onWheel:event=>{if(portraitFeed&&feedCanSwitch&&!categoryDialog.current?.open&&!event.ctrlKey&&!event.target.closest?.('button,a,input,select,summary,details,[role=dialog],[data-coach-session-menu]')){const direction=greetingFeedWheelDirection(event.deltaX,event.deltaY,event.deltaMode);if(direction)switchCoach(direction)}},
   onTouchStart:beginSwipe,onTouchEnd:endSwipe,
   onTouchMove:event=>{if(event.touches.length!==1)touchOrigin.current=null},
   onTouchCancel:()=>{touchOrigin.current=null},
   onClickCapture:event=>{if(switching.current){event.preventDefault();event.stopPropagation()}},
 }
 const greetingPlay=<button type="button" className={profilePresentation?styles.profilePlay:styles.centerPlay} data-coach-greeting-play
   disabled={!playerReady||phase==='playing'&&!audioActive} aria-label={!playerReady?t.loading:phase==='playing'?ui.pause:profilePresentation?profileUi.about+' — '+(phase==='complete'?ui.replay:t.play):phase==='complete'?ui.replay:t.play} onClick={toggleGreeting}>
   {playerReady?(phase==='playing'?<Pause size={35} fill="currentColor" aria-hidden="true"/>:<Play size={35} fill="currentColor" aria-hidden="true"/>):!profilePresentation?<span>{t.loading}</span>:<Play size={35} fill="currentColor" aria-hidden="true"/>}
 </button>
 function stopPortraitGreeting(){
   clearTimeout(shortGreetingReveal.current);audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   setAudioActive(false);setPhase('preview');setError('');setGreetingStarted(false)
 }
 function choosePortraitMode(next){
   if(!portraitFeed||chosen.current||switching.current||gate.busy||next===practice.mode)return
   const roster=categoryRoster(practice.category,next)
   if(roster.length&&!roster.includes(personaId)){switchCoach(1,roster[0],next,practice.category);return}
   stopPortraitGreeting()
   flushSync(()=>practice.choose(next))
 }
 function openCategories(){
   if(!portraitFeed||chosen.current||switching.current||gate.busy)return
   touchOrigin.current=null
   const dialog=categoryDialog.current
   if(dialog&&!dialog.open){dialog.showModal();setCategoryOpen(true)}
 }
 function chooseCategory(category){
   categoryDialog.current?.close()
   setCategoryOpen(false)
   if(!portraitFeed||chosen.current||switching.current||gate.busy||category===practice.category)return
   const roster=categoryRoster(category)
   if(roster.length&&!roster.includes(personaId)){switchCoach(1,roster[0],practice.mode,category);return}
   stopPortraitGreeting()
   practice.chooseCategory(category)
 }
 const practicePlay=<button type="button" className={styles.profilePlay} data-coach-practice-play disabled={!playerReady||!practice.track?.src} aria-label={practice.status==='playing'||practice.status==='loading'?feedText.pause:feedText.play} onClick={practice.toggle}>{practice.status==='playing'||practice.status==='loading'?<Pause size={35} fill="currentColor" aria-hidden="true"/>:<Play size={35} fill="currentColor" aria-hidden="true"/>}</button>
 function selectModule(session,trusted){
   if(!trusted||!standardScenarioTopic(session.id)||entryPending||gate.busy||entryRecoveryVisible||
      goalTopic||clarityDay||courseRunId||businessRunId||initialBusinessCourseId)return
   // Stay on this portrait, including sign-in and retry. A route transition
   // would lose the trusted Chat gesture and require a second start screen.
   if(!accountSaving){void gate.begin({id:session.id,locale:lang});return}
   if(!accountId||resumeBusy)return
   if(!portraitRecovery&&(resumeError||!resumeLookupReady)){void onReloadSessions?.();return}
   if(session.id!==disclosedModuleId){
     if(nativePracticeAccess===false)onRetryGreetingIdentity?.()
     else onRetryStandardVoice?.()
     return
   }
   const notice=document.getElementById('hh-profile-live-voice-notice')
   if(!standardVoiceNoticeVisible(notice)){
     notice?.scrollIntoView({block:'center'})
     setPrimaryNotice(lang==='ru'?'Ознакомьтесь с условиями и нажмите «Чат» ещё раз.':'Review the microphone notice and tap Chat again.')
     return
   }
   setPrimaryNotice('')
   // The archive list is optional here. The exact session still requires
   // server recovery, confirmation and a matching template before entry.
   if(portraitRecovery)return chooseSession(session.id,{autoEnterModule:true,startVoice:true},{kind:'new'})
   chooseSession(session.id,{autoEnterModule:true,startVoice:true})
 }
 function startQuickFormat(trusted){
   if(!trusted||!quickHref||entryPending||gate.busy||chosen.current||switching.current)return
   if(quickEntry?.id==='smart-start'){openSmartStart(trusted);return}
   if(quickEntry?.id==='express-relax'){void openRelax(trusted,true);return}
   if(quickVoiceModule){selectModule(quickVoiceModule,trusted);return}
   if(guidedSelected){router.push(quickHref);return}
   // Preserve the original user activation: navigation would discard it and
   // strand an already authorized Basic Coaching user on a second Start screen.
   if(quickEntry?.id==='life-coaching'){
     if(entryRecoveryVisible||nativeOwnerPending)return
     if(accountSaving&&accountId&&launchIntent.kind==='lookup'){
       if(launchIntent.status==='loading')setPrimaryNotice(checkingLabel)
       else courseLookup.retry()
       return
     }
     if(accountSaving&&accountId&&mainEntry?.kind==='new'){
       if(primaryDisabled){setPrimaryNotice(checkingLabel);return}
       if(nativeClarityEntry){
         if(!openNativeVoice('clarity',selectedTopic,true))setPrimaryNotice(gateError)
         return
       }
       if(clarityPreparationFailed){void prepareClarityRef.current?.(selectedTopic,{retry:true});return}
       if(readyForLive){chooseSession(selectedTopic,{portraitLife:true,startVoice:true},mainEntry);return}
     }
     // Guest sign-in, unavailable private voice, completed runs and saved
     // recovery still use the canonical route. Never replay consent on mount.
     router.push(quickHref);return
   }
   if(quickEntry?.id==='express-coaching')router.push(quickHref)
 }
 const quickCourseChooser=<MyCoachSessionMenu key={quickScope} lang={lang} title={quickTitle} entries={quickEntries} selectedId={quickEntry?.id} selectedSessionId={quickSession?.id} onChoose={chooseQuickFormat} onResume={portraitFeed&&accountSaving&&resumeControl&&(savedSessions.length>0||resumeCursor||resumeError)?()=>setResumePickerOpen(true):null} className={styles.courseHeading} triggerClassName={styles.videoLabel} onAllCourses={trigger=>{sheetTrigger.current=trigger;setDialogMode('courses');setSheetOpen(true)}}/>
 const smartStartActive=smartStartAllowed&&!entryRecoveryVisible&&smartStartScope?.key===smartStartKey
 if(smartStartActive&&!selectedNative)return <div className={styles.screen} data-my-coach-greeting-gate={personaId} data-greeting-phase="preview">
   <MyCoachSmartStart ref={smartStartRef} key={smartStartKey} lang={lang} personaId={personaId} name={label} history={smartStartHistory} accountId={accountSaving&&(nativeOwner||resumeLookupReady&&!resumeBusy&&!resumeError)?accountId:null} textAvailable={smartTextAvailable} options={smartStartChoices} programTree={smartStartModel.tree} contextScenarioId={smartStartContext} voiceStartNotice={smartStartVoiceAllowed?nativeVoiceStartNotice(lang,personaId):null} canStartVoice={choice=>Boolean(smartStartNativeTarget(choice))} standardVoiceNoticeFor={smartStartStandardNotice} onDismiss={dismissSmartStart} onNavigate={navigateSmartStart}/>
 </div>
 return <div className={styles.screen} data-my-coach-greeting-gate={personaId}
   data-greeting-phase={phase} data-coach-portrait-feed={portraitFeed?'true':undefined}>
   {selectedNative&&<div ref={nativePanel} data-coach-native-entry-panel><button type="button" className={styles.nativeCallBack} onClick={()=>setNativeRequest(null)}><ArrowLeft size={18} aria-hidden="true"/>{({ru:'К выбору сессий',en:'Back to session selection',es:'Volver a elegir sesión'})[lang]}</button><AntiStressNativeRehearsal ref={nativeStartRef} key={accountId+':'+personaId+':'+lang+':'+selectedNative.program+':'+(selectedNative.topic||'')} accountId={accountId} personaId={personaId} locale={lang} program={selectedNative.program} initialTopic={selectedNative.topic} handoff={selectedNative.handoff} onBack={()=>setNativeRequest(null)}/></div>}
   {!selectedNative&&<>
   <div className={styles.firstView}>
     {accessError&&!quickLanding&&<div role="alert" data-coach-access-error><p>{accessMessage}</p><button type="button" className={styles.nativeCallEntry} onClick={onRetryAccess}>{accessRetryLabel}</button></div>}
     {directCoaching?<section data-coach-direct-coaching>
       <Link className={styles.nativeCallBack} href={coachSessionHref(lang,personaId)} prefetch={false}><ArrowLeft size={18} aria-hidden="true"/>{t.back}</Link>
       <h2 data-new-year-entry={newYearEntry||undefined}>{modularScenario?presentation.title:lifeEntry?BASIC_COACHING_TITLE:quickTitle} · {label}</h2>
       {(!newYearEntry||primaryLabel!==presentation.title)&&<p>{primaryLabel}</p>}
       {disclosedModuleId&&<p className={styles.freeNotice} id="hh-direct-module-voice">{standardVoiceNotice}</p>}
       {modularScenario&&!accountSaving&&<p className={styles.freeNotice} role="status">{entryPending?checkingLabel:({ru:'Войдите или зарегистрируйтесь, чтобы начать голосовую практику.',en:'Sign in or create an account to start voice practice.',es:'Inicia sesión o regístrate para empezar la práctica de voz.'})[lang]}</p>}
       {modularScenario&&accountSaving&&mainEntry?.kind==='new'&&!disclosedModuleId&&<p id="hh-direct-module-status" role="status" className={styles.freeNotice}>{nativeOwnerPending?checkingLabel:standardVoiceUnavailable||quickUnavailable}</p>}
       {(nativeClarityEntry||readyForLive)&&<p className={styles.freeNotice} id="hh-direct-coaching-voice">{nativeClarityEntry?nativeVoiceStartNotice(lang,personaId):liveNotice}</p>}
       {(launchIntent.kind==='authorize'||modularScenario&&!accountSaving)?<button type="button" className={styles.nativeCallEntry} data-coach-direct-coaching-sign-in disabled={entryPending||gate.busy} onClick={authorizeDirectCoaching}>{publicModuleEntry&&entryPending?checkingLabel:({ru:'Войти и продолжить',en:'Sign in to continue',es:'Iniciar sesión para continuar'})[lang]}</button>:
       <button type="button" className={styles.nativeCallEntry} data-coach-direct-coaching-start data-coach-greeting-session-id={selectedTopic||undefined} disabled={primaryDisabled||!playerReady} aria-describedby={disclosedModuleId?'hh-direct-module-voice':modularScenario&&accountSaving&&mainEntry?.kind==='new'?'hh-direct-module-status':nativeClarityEntry||readyForLive?'hh-direct-coaching-voice':undefined} onClick={event=>{
        if(modularScenario&&mainEntry?.kind==='new'&&!disclosedModuleId){
          if(!event.nativeEvent.isTrusted||nativeOwnerPending)return
          // Recheck identity only when the account needs to sign in.
          if(nativePracticeAccess===false)onRetryGreetingIdentity?.()
          else onRetryStandardVoice?.()
          return
        }
        choosePrimarySession(event.nativeEvent.isTrusted)
       }}>{launchIntent.kind==='completed'?ui.done:modularScenario&&mainEntry?.kind==='new'?(disclosedModuleId?({ru:'Начать голосом',en:'Start voice session',es:'Iniciar voz'})[lang]:({ru:'Проверить доступ к голосу',en:'Check voice availability',es:'Comprobar acceso de voz'})[lang]):actionLabel}</button>}
       {primaryNotice&&<p role="status">{primaryNotice}</p>}
       {speechReviewControl}
     </section>:<div className={styles.cinema} data-coach-greeting-cinema data-expanded={expanded?'true':'false'}
       data-coach-greeting-frame-locked={greetingFrame?'true':undefined} data-approved-quick-layout={quickLanding?'true':undefined} data-coach-profile-v2={profilePresentation?'true':undefined} data-coach-profile-context={profilePresentation?(quickLanding?'general':'course'):undefined} data-coach-profile-swipe={profilePresentation&&canSwitch?'true':undefined} data-coach-portrait-mode={portraitFeed?(practiceMode?'practice':'coach'):undefined} data-coach-feed-category={portraitFeed?practice.category||undefined:undefined} data-coach-feed-empty={feedEmpty?'true':undefined}
       {...(profilePresentation?swipeHandlers:{})}
       style={greetingFrame?{'--hh-greeting-media-ratio':greetingFrame.media,'--hh-greeting-portrait-ratio':greetingFrame.portrait}:undefined}>
       <div ref={cinemaMediaRef} className={styles.cinemaMedia} data-coach-greeting-media-frame aria-hidden="true">{practiceMode?(practice.track&&<video key={practice.track.id} ref={practice.video} poster={practice.track.poster} playsInline preload="none" style={{width:"100%",height:"100%",objectFit:"contain"}} {...practice.events}/>):caesarMedia?<CaesarGreetingMedia key={lang} media={caesarMedia} videoRef={greetingVideoRef} active={videoVisible&&(phase==='playing'||phase==='paused')} waiting={Boolean(caesarMedia.greeting)&&phase==='playing'&&!videoVisible}/>:<MyCoachMotionMedia personaId={personaId} key={personaId} phase="greeting" context="greeting"/>}</div>
       <div className={styles.cinemaShade} aria-hidden="true"/>
       <div className={styles.cinemaTop}>
         {portraitFeed&&<button ref={categoryTrigger} type="button" className={styles.feedCategoryTrigger} data-coach-feed-category-trigger aria-haspopup="dialog" aria-controls="coach-feed-categories" aria-expanded={categoryOpen} aria-label={practice.category?`${categoryCopy.title}: ${categoryCopy[practice.category]}`:categoryCopy.title} onClick={openCategories}>
           <Grid2X2 size={18} aria-hidden="true"/>
         </button>}
         {!quickLanding&&<span className={styles.videoLabel} data-coach-greeting-course-badge><GraduationCap size={19} aria-hidden="true"/><span>{presentation.title}</span></span>}
         {accountSaving&&resumeControl&&(savedSessions.length>0||resumeCursor||resumeError)&&!portraitFeed&&<button type="button" className={styles.resumeTrigger} data-coach-resume-trigger aria-haspopup="dialog" aria-label={ui.resume} onClick={()=>setResumePickerOpen(true)}>{profilePresentation?<BookOpen size={18} aria-hidden="true"/>:<RotateCcw size={18} aria-hidden="true"/>}</button>}
         {portraitFeed?<div className={styles.portraitModeSwitch} role="group" aria-label={feedText.coach+' / '+feedText.practice} data-coach-portrait-mode-switch>
           <button type="button" data-coach-portrait-view="coach" disabled={!playerReady} aria-label={feedText.coach} aria-pressed={!practiceMode} onClick={()=>choosePortraitMode('coach')}>
             <UserRound size={20} aria-hidden="true"/>
           </button>
           <button type="button" data-coach-portrait-view="practice" disabled={!playerReady} aria-label={feedText.practice} aria-pressed={practiceMode} onClick={()=>choosePortraitMode('practice')}>
             <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
               <path d="M12 19c-3.2-1.5-4.8-3.7-4.8-6.4 0-3 2-5.7 4.8-8.1 2.8 2.4 4.8 5.1 4.8 8.1 0 2.7-1.6 4.9-4.8 6.4Zm0 0H9c-4.5 0-7-3.4-7-8.5 1.9 0 3.7.5 5.2 1.5M12 19h3c4.5 0 7-3.4 7-8.5-1.9 0-3.7.5-5.2 1.5"/>
             </svg>
           </button>
         </div>:profilePresentation?<button type="button" className={styles.profileReplay} data-coach-profile-replay data-coach-greeting-replay disabled={!playerReady} aria-label={ui.replay} onClick={playGreeting}><RotateCcw size={23} aria-hidden="true"/></button>:<button type="button" className={styles.settingsTrigger} data-coach-settings-trigger aria-haspopup="dialog" aria-expanded={settingsOpen} aria-label={settingsLabel} onClick={()=>setSettingsOpen(true)}><Settings size={23} aria-hidden="true"/></button>}
         {personaId==='caesar'&&typeof onRequestCaesarVideo==='function'&&<CaesarVideoEntry personaId={personaId} locale={lang} disabled={gate.busy||entryPending||relaxBusy} onRequest={()=>void gate.begin({id:'caesar-video',locale:lang})}/>}
       </div>
       {personaId==='caesar'&&caesarVideoNotice&&<p role="status" className={styles.caesarVideoNotice}>{caesarVideoNotice}</p>}
       <div ref={portraitSpaceRef} className={styles.portraitSpace} data-coach-greeting-portrait-space data-coach-greeting-swipe={canSwitch?'true':undefined}
         {...(!profilePresentation?swipeHandlers:{})}>
         {feedCanSwitch&&<><button type="button" className={styles.coachArrow} data-coach-greeting-previous onClick={()=>switchCoach(-1)} aria-label={t.previous}><ChevronLeft size={25} aria-hidden="true"/></button>
         <button type="button" className={styles.coachArrow} data-coach-greeting-next onClick={()=>switchCoach(1)} aria-label={t.next}><ChevronRight size={25} aria-hidden="true"/></button></>}
         {!profilePresentation&&(phase==='preview'||phase==='paused')&&greetingPlay}

       </div>
       {profilePresentation&&<div className={styles.profileRail} data-coach-profile-rail>
         {profileFavoriteAvailable&&<button type="button" data-coach-profile-favorite disabled={!profileFavoriteReady} aria-label={profileUi.favorite} aria-pressed={profileFavoriteSelected} onClick={toggleProfileFavorite}><Heart size={23} fill={profileFavoriteSelected?'currentColor':'none'} aria-hidden="true"/></button>}
         <button type="button" data-coach-profile-share disabled={!playerReady} aria-label={profileUi.share} onClick={()=>void shareProfile()}><Share2 size={23} aria-hidden="true"/></button>
         <button type="button" data-coach-settings-trigger disabled={!playerReady} aria-haspopup="dialog" aria-expanded={settingsOpen} aria-label={settingsLabel} onClick={()=>setSettingsOpen(true)}><SlidersHorizontal size={23} aria-hidden="true"/></button>
       </div>}
       {feedEmpty&&<div className={styles.feedEmpty} data-coach-feed-empty-state role="status"><p>{feedIds.length?categoryCopy.first:practiceMode?categoryCopy.empty:categoryCopy.noCoach}</p>{feedIds.length>0&&<button type="button" onClick={()=>switchCoach(1,feedIds[0])}>{categoryCopy.first}</button>}<button type="button" onClick={()=>chooseCategory(null)}>{categoryCopy.clear}</button></div>}
       <fieldset className={styles.overlay} disabled={!playerReady||feedEmpty} hidden={feedEmpty} aria-label={label}>
         <div className={styles.coachName}>{profilePresentation?<div className={styles.profileIdentityRow} data-coach-profile-identity-row>
           <div className={styles.profileIdentity}>{profileFavoriteAvailable&&<a key={personaId} href={coachProfileHref(pageLocale,personaId,expressIntent?'express-relax':selectedPresentationFormat)} className={styles.profileAvatar} data-coach-profile-avatar aria-label={identityProfileLabel}><span aria-hidden="true">{label.slice(0,1)}</span><img src={profileAvatar} alt="" width={48} height={48} loading="lazy" decoding="async" fetchPriority="low" onError={event=>{event.currentTarget.hidden=true}}/></a>}<h2 data-long-name={label.length>7||undefined}>{profilePresentation&&profileFavoriteAvailable?<a href={coachProfileHref(pageLocale,personaId,expressIntent?'express-relax':selectedPresentationFormat)} style={{color:'inherit'}} aria-label={label+' · '+({ru:'Профиль коуча',en:'Coach profile',es:'Perfil del coach'})[lang]}>{label}</a>:label}</h2></div>
           {practiceMode?practicePlay:greetingPlay}
         </div>:<h2>{label}</h2>}<p>{practiceMode?feedText.title+(practice.track?.durationSec?' · '+practice.track.durationSec+' '+({ru:'с',en:'sec',es:'s'})[lang]:''):localCoachText(persona?.role,lang)}</p>{profilePresentation&&(practiceMode||!disclosedModuleId)&&<p className={styles.profileDescription}>{practiceMode?(practice.track?.title||feedText.textOnly):localCoachText(persona?.description,lang)}</p>}</div>
         {profilePresentation&&!practiceMode&&!disclosedModuleId&&<div className={styles.profileTopics} aria-label={profileUi.topicsLabel}>{profileTopics.map(id=><span key={id}>{profileUi.topics[id]}</span>)}</div>}
         {reel&&<MyCoachCarmenReel key={reel.locale} reel={reel} onOpen={stopPortraitGreeting}/>}
         {practiceMode&&practice.trackCount>1&&<div className={styles.practiceClipNav} data-coach-practice-track-nav>
           <button type="button" disabled={practice.trackIndex<=0} onClick={()=>practice.moveTrack(-1)} aria-label={({ru:'Предыдущая медитация',en:'Previous meditation',es:'Meditación anterior'})[lang]}>‹</button>
           <span aria-live="polite">{practice.trackIndex+1} / {practice.trackCount}</span>
           <button type="button" disabled={practice.trackIndex>=practice.trackCount-1} onClick={()=>practice.moveTrack(1)} aria-label={({ru:'Следующая медитация',en:'Next meditation',es:'Siguiente meditación'})[lang]}>›</button>
         </div>}
         {practiceMode&&['loading','blocked','unavailable'].includes(practice.status)&&<div className={styles.practicePanel} role="status">{feedText[practice.status]}</div>}
         {quickLanding&&!practiceMode&&<>
           {smartStartSelected&&smartStartVoiceAllowed&&<p className={styles.moduleConsent} id="hh-profile-smart-start-voice">{smartGuideLabels(lang).voiceNotice}</p>}
           {disclosedModuleId&&<p className={styles.moduleConsent} id="hh-profile-live-voice-notice">{lang==='ru'?
             '«Чат» включает микрофон. Gemini Free может использовать аудио для обучения. Без личных данных.':
             'Tap Chat to enable the microphone. Gemini Free may use audio for training. Avoid personal data.'}</p>}
           {retryPortraitVoice&&!accessError&&
             <p className={styles.moduleConsent} role="status" data-coach-portrait-voice-status>{resumeError?retryLabel:standardVoiceUnavailable||quickUnavailable}</p>}
           <div className={styles.profileBottom} data-coach-profile-bottom>
             {quickCourseChooser}
             {accessError&&!smartStartSelected&&!separateEntry?
               <button type="button" className={styles.profileTalk} data-coach-access-retry onClick={onRetryAccess}>{accessRetryLabel}</button>
               :<button type="button" className={styles.profileTalk} data-coach-profile-chat data-coach-selected-format={quickEntry?.id} data-coach-smart-start={smartStartSelected?'true':undefined} aria-busy={moduleLookupPending||undefined} disabled={!quickHref||moduleLookupPending||entryPending||gate.busy||relaxBusy||(!separateEntry&&nativeOwnerPending&&!accessError)} aria-describedby={smartStartSelected&&smartStartVoiceAllowed?'hh-profile-smart-start-voice':!smartStartSelected&&!separateEntry&&nativeOwner?'hh-profile-live-voice-notice':undefined} title={moduleLookupPending?checkingLabel:!quickHref?quickUnavailable:undefined} onClick={event=>startQuickFormat(event.nativeEvent.isTrusted)}>{portraitModule?<Mic size={23} aria-hidden="true"/>:<MessageCircle size={23} aria-hidden="true"/>}{retryPortraitVoice?<span>{({ru:'Повторить',en:'Retry',es:'Reintentar'})[lang]}</span>:<span>{guidedSelected?guidedActionLabel:writtenIntake?'Escribir':quickEntry?.id==='express-relax'&&nativeOwner?({ru:'Чат голосом',en:'Voice chat',es:'Chat de voz'})[lang]:quickActionLabel}</span>}</button>}
           </div>
         </>}
         {quickLanding&&!practiceMode&&accessError&&!smartStartSelected&&!separateEntry&&<p className={styles.profileShareStatus} role="alert" data-coach-access-error>{accessMessage}</p>}
         {profilePresentation&&canSwitch&&<div className={styles.profilePager} aria-hidden="true">{feedIds.map(id=><span key={id} data-current={id===personaId?'true':undefined}/>)}</div>}
         {profilePresentation&&shareStatus&&<p className={styles.profileShareStatus} role="status">{shareStatus}</p>}
         <div className={styles.ctaArea} data-coach-greeting-cta-slot hidden={practiceMode} inert={practiceMode}>
           {quickLanding&&smartStartSelected&&writeOnly&&<button type="button" className={styles.approvedQuickButton} data-coach-profile-write disabled={entryPending||gate.busy||relaxBusy} onClick={()=>launchAcquaintance(false,true)}><MessageCircle size={21} aria-hidden="true"/><strong>{({ru:'Написать',en:'Text chat',es:'Escribir'})[lang]}</strong><ChevronRight size={19} aria-hidden="true"/></button>}
           {showSmartStartTeaser&&(quickLanding||greetingStarted)&&<button type="button" className={styles.approvedQuickButton} style={{width:'100%',margin:'0 auto 7px'}} data-coach-smart-start disabled={nativeOwnerPending&&!accessError} onClick={event=>openSmartStart(event.nativeEvent.isTrusted)}><MessageCircle size={21} aria-hidden="true"/><strong>Smart Start · {SMART_START_DESCRIPTOR.subtitle[lang]}</strong><small>{({ru:'0 кр.',en:'0 cr',es:'0 cr'})[lang]}</small><ChevronRight size={19} aria-hidden="true"/></button>}
           {expressIntent&&<div className={styles.entryChoices} data-express-relax-entry>{practiceOnly&&accountSaving&&accountId?
             independentPracticeHref?<Link data-express-practice-entry className={styles.mainAction} href={independentPracticeHref} prefetch={false}>{({ru:'Голос недоступен · Открыть самостоятельную практику',en:'Voice unavailable · Open self-guided practice',es:'Voz no disponible · Abrir práctica individual'})[lang]} · 3 {lang==='ru'?'мин':'min'}</Link>:<p role="status">{actions.miniUnavailable}</p>
           :<button type="button" className={styles.mainAction} data-coach-greeting-relax disabled={entryPending||gate.busy||relaxBusy||nativeOwnerPending} aria-busy={relaxBusy} aria-describedby={nativeOwner?'hh-express-relax-voice':undefined} onClick={event=>void openRelax(event.nativeEvent.isTrusted)}><Flower2 size={24} aria-hidden="true"/><span className={styles.ctaCopy}><strong>{!accountId?({ru:'Войти и продолжить',en:'Sign in to continue',es:'Acceder para continuar'})[lang]:({ru:'Начать сессию',en:'Start session',es:'Iniciar sesión'})[lang]}{expressIntent.standalone?'':' '+expressIntent.position} · {expressIntent.current.title[lang]}</strong><small>{!accountId&&!practiceOnly?({ru:'Формат зависит от доступа',en:'Format depends on access',es:'El formato depende del acceso'})[lang]:actions.minutes(relaxMinutes)}</small></span><ChevronRight size={23} aria-hidden="true"/></button>}</div>}
           {quickLanding&&<div className={styles.approvedQuickActions} data-coach-approved-quick-actions data-greeting-actions-visible={greetingStarted?'true':'false'} aria-hidden={!greetingStarted} inert={!greetingStarted}>
            <button type="button" className={styles.approvedQuickButton} data-coach-greeting-relax disabled={entryPending||gate.busy||relaxBusy||nativeOwnerPending} aria-busy={relaxBusy} aria-describedby={nativeOwner?'hh-quick-native-voice':undefined} onClick={event=>void openRelax(event.nativeEvent.isTrusted)}><Flower2 size={21} aria-hidden="true"/><strong>Express Relax</strong><small>{expressRelaxCatalogIds(lang).length} × {expressRelaxCatalogDurationSeconds(lang)/60} {lang==='ru'?'мин':'min'}</small><ChevronRight size={19} aria-hidden="true"/></button>
            <button type="button" className={styles.approvedQuickButton} data-coach-quick-goal data-coach-greeting-session-id={selectedTopic||undefined} disabled={primaryDisabled} aria-describedby={nativeOwner?'hh-quick-native-voice':readyForLive?'hh-quick-course-voice':undefined} onClick={event=>choosePrimarySession(event.nativeEvent.isTrusted)}><MessageCircle size={21} aria-hidden="true"/><strong>{BASIC_COACHING_TITLE}</strong><small>20 min</small><ChevronRight size={19} aria-hidden="true"/></button>
            <Link className={styles.approvedQuickButton} data-coach-quick-pro-relax href={coachCourseLaunchHref(lang,'advanced-anti-stress',personaId)} prefetch={false}><Flower2 size={21} aria-hidden="true"/><strong>Pro: Relax Program</strong><small>8 sessions</small><ChevronRight size={19} aria-hidden="true"/></Link>
            <Link className={styles.approvedQuickButton} data-coach-quick-pro-dreams href={coachCourseLaunchHref(lang,'dreams-coaching',personaId)} prefetch={false}><Target size={21} aria-hidden="true"/><strong>Pro: Dreams Coaching</strong><small>6 sessions</small><ChevronRight size={19} aria-hidden="true"/></Link>
            {nativeOwner&&<p className={styles.entryVoiceNotice} id="hh-quick-native-voice" data-coach-quick-voice-notice>{nativeVoiceStartNotice(lang,personaId)}</p>}
            {readyForLive&&!nativeOwner&&<p className={styles.entryVoiceNotice} id="hh-quick-course-voice">{liveNotice}</p>}
          </div>}
          {quickLanding&&nativeOwner&&!smartStartSelected&&!separateEntry&&!disclosedModuleId&&<details className={styles.entryVoiceNotice}><summary id="hh-profile-live-voice-notice">{({ru:'Голос · Gemini Free · Без личных данных',en:'Voice chat · Gemini Free · No personal data',es:'Voz · Gemini Free · Sin datos personales'})[lang]}</summary><p>{nativeVoiceStartNotice(lang,personaId)}</p></details>}
           {quickLanding&&quickEntry?.id==='life-coaching'&&readyForLive&&!nativeOwner&&<p className={styles.entryVoiceNotice} data-coach-profile-private-live-voice-notice>{liveNotice}</p>}
          {!expressIntent&&!quickLanding&&<div className={styles.entryChoices} data-coach-greeting-main-actions data-greeting-actions-visible={greetingStarted?'true':'false'} aria-hidden={!greetingStarted} inert={!greetingStarted}>
           <div className={styles.quickStack} data-coach-greeting-quick-stack>
           <button type="button" className={styles.meetAction} data-coach-greeting-acquaintance aria-describedby={nativeOwner?'hh-greeting-native-voice':undefined} data-coach-greeting-action-seconds={COACH_ACQUAINTANCE_TARGET_SECONDS} disabled={entryPending||gate.busy||relaxBusy||nativeOwnerPending} onClick={event=>openAcquaintance(event.nativeEvent.isTrusted)}>
             <MessageCircle size={21} aria-hidden="true"/><span className={styles.quickCopy}><strong>{actions.chat}</strong></span>
           </button>
           <button type="button" className={`${styles.meetAction} ${styles.relaxAction}`} data-coach-greeting-relax
             data-coach-greeting-action-session={ANTI_STRESS_MINI_SESSION_ID} data-coach-greeting-action-version={ANTI_STRESS_MINI_VERSION}
             data-coach-greeting-action-seconds={relaxMinutes*60} data-coach-greeting-action-mode="therapy"
             disabled={entryPending||gate.busy||relaxBusy||nativeOwnerPending} aria-busy={relaxBusy} aria-describedby={nativeOwner?'hh-greeting-native-voice':undefined} onClick={event=>void openRelax(event.nativeEvent.isTrusted)}>
             <Flower2 size={21} aria-hidden="true"/><span className={styles.quickCopy}><strong>{actions.relax}</strong><small>{actions.minutes(relaxMinutes)}</small></span>
           </button>
           </div>
           {launchIntent.kind==='completed'?(launchIntent.runId?<Link href={'/'+lang+'/app/daybook?program=clarity&courseRunId='+encodeURIComponent(launchIntent.runId)} className={styles.mainAction} prefetch={false}>
             <BookOpen size={25} aria-hidden="true"/><span className={styles.ctaCopy}><strong>{ui.done}</strong><CourseProgress progress={progress} lang={lang}/></span><ChevronRight size={23} aria-hidden="true"/>
           </Link>:<ClarityStartLink locale={lang} coachId={personaId} className={styles.mainAction}>{ui.done}</ClarityStartLink>):
           launchIntent.kind==='program'&&isPaidCoursePreview(course,lang)&&!businessRunId&&!courseRunId&&!goalTopic?<button type="button" className={styles.mainAction} aria-haspopup="dialog" data-coach-course-purchase-trigger={course.id} onClick={()=>setPurchaseCourse(course)}><GraduationCap size={25} aria-hidden="true"/><span className={styles.ctaCopy}><strong>{ui.start}</strong></span><ChevronRight size={23} aria-hidden="true"/></button>:
           launchIntent.kind==='program'?<Link className={styles.mainAction} href={coachCourseEntryHref(lang,program,personaId)} prefetch={false}><GraduationCap size={25} aria-hidden="true"/><span className={styles.ctaCopy}><strong>{program==='goal'?startLabel:program==='anti-stress'?launchCopy.practice:launchCopy.open}</strong>{sessionMinutes!==null&&<small>{actions.minutes(sessionMinutes)}</small>}</span><ChevronRight size={23} aria-hidden="true"/></Link>:
           <button type="button" className={styles.mainAction} aria-describedby={nativeClarityEntry?'hh-greeting-native-voice':readyForLive?'hh-greeting-course-voice':undefined}
             aria-label={actionLabel+' · '+primaryLabel+(durationLabel!==primaryLabel?' · '+durationLabel:'')}
             data-coach-greeting-live-start data-coach-greeting-session-id={selectedTopic||undefined} disabled={primaryDisabled} onClick={event=>choosePrimarySession(event.nativeEvent.isTrusted)}>
             <GraduationCap size={25} aria-hidden="true"/><span className={styles.ctaCopy}><strong data-coach-greeting-course-start>{actionLabel}</strong><small>{sessionMinutes!==null?durationLabel:primaryLabel}</small>{!businessLesson&&displayProgress&&<CourseProgress progress={displayProgress} lang={lang}/>}
             {(!displayProgress||businessLesson)&&!freshIntroduction&&<CourseProgress progress={null} lang={lang}/>}</span><ChevronRight size={23} aria-hidden="true"/>
           </button>}
           {nativeOwner&&<details className={styles.entryVoiceNotice} id="hh-greeting-native-voice">
             <summary>{({ru:'Выбор голоса — согласие на передачу аудио Google Gemini Free (возможно обучение моделей). Без личных данных.',en:'Choosing voice consents to sending audio to Google Gemini Free, possibly for model training. No personal data.',es:'Elegir voz implica aceptar el envío de audio a Google Gemini Free, posiblemente para entrenamiento. Sin datos personales.'})[lang]}</summary>
             <p>{nativeVoiceStartNotice(lang,personaId)}</p>
           </details>}
           {readyForLive&&!nativeClarityEntry&&<details className={styles.entryVoiceNotice} id="hh-greeting-course-voice">
             <summary>{({ru:'Выбор голоса — согласие на передачу голоса и расшифровок Google Gemini. Условия.',en:'Choosing voice consents to sending audio and transcripts to Google Gemini. Terms.',es:'Elegir voz implica aceptar el envío de audio y transcripciones a Google Gemini. Condiciones.'})[lang]}</summary>
             <p>{liveNotice}</p>
           </details>}
           </div>}
           {acquaintanceRequest&&!entryPending&&!accountId&&<p className={styles.mediaError} role="alert">{gateError}</p>}
           {primaryNotice&&<p role="status" data-coach-greeting-mini-unavailable={primaryNotice===actions.miniUnavailable?true:undefined} className={styles.mediaError}>{primaryNotice}</p>}
           {speechReviewControl&&<div className={styles.speechReviewSlot} data-greeting-actions-visible={greetingStarted?'true':'false'} aria-hidden={!greetingStarted} inert={!greetingStarted}>{speechReviewControl}</div>}
         </div>
         {!quickLanding&&<><div className={styles.courseSelector} data-coach-greeting-course={program}>
           <button type="button" className={styles.courseArrow} data-coach-greeting-course-previous disabled={Boolean(clarityDay||courseRunId||businessRunId||goalTopic)} aria-label={ui.previousCourse} onClick={()=>selectProgram(courseLaunchNeighbor(program,-1))}><ChevronLeft size={19} aria-hidden="true"/></button>
           <h1>{ui.course}: {presentation.title}</h1>
           <button type="button" className={styles.courseArrow} data-coach-greeting-course-next disabled={Boolean(clarityDay||courseRunId||businessRunId||goalTopic)} aria-label={ui.nextCourse} onClick={()=>selectProgram(courseLaunchNeighbor(program,1))}><ChevronRight size={19} aria-hidden="true"/></button>
         </div>
         {!businessRunId&&<div className={styles.offer}>{(presentation.duration||presentation.price)&&<span><CalendarDays size={17} aria-hidden="true"/><span>{presentation.duration}{presentation.duration&&presentation.price?' · ':''}<strong>{presentation.price}</strong>{presentation.price&&!course.available&&<small> · {ui.planned}</small>}</span></span>}
           {presentation.bonus&&<span><Gift size={18} aria-hidden="true"/><span>{presentation.bonus}</span></span>}
         </div>}</>}
         {!quickLanding&&<><div className={styles.tiles} data-coach-greeting-tiles>
           <button type="button" className={styles.tile} data-coach-greeting-thematic disabled={Boolean(courseRunId||businessRunId)} ref={topicTrigger} aria-haspopup="dialog" onClick={event=>{sheetTrigger.current=event.currentTarget;setDialogMode('sessions');setSheetOpen(true)}}><List size={25} aria-hidden="true"/><span>{ui.sessions}</span></button>
           <button type="button" className={styles.tile} data-coach-greeting-courses disabled={Boolean(businessRunId)} aria-haspopup="dialog" onClick={event=>{sheetTrigger.current=event.currentTarget;setDialogMode('courses');setSheetOpen(true)}}><BookOpen size={25} aria-hidden="true"/><span>{ui.courses}</span></button>
           {!profilePresentation&&<button type="button" className={styles.tile} data-coach-greeting-replay onClick={playGreeting}><RotateCcw size={25} aria-hidden="true"/><span>{ui.replay}</span></button>}
         </div>
         <div className={styles.player} data-coach-greeting-player>
           {!profilePresentation&&<button type="button" onClick={toggleGreeting} disabled={phase==='playing'&&!audioActive} aria-label={phase==='playing'?ui.pause:ui.play}>{phase==='playing'?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}</button>}
           <span className={styles.time}>{clockText(time)} / {clockText(duration)}</span>
           <input type="range" aria-label={ui.seek} min="0" max={duration||1} step="0.1" value={duration?Math.min(time,duration):0} disabled={!duration||!player.current} onChange={e=>seek(e.target.value)}/>
           <button type="button" aria-label={muted?ui.unmute:ui.mute} onClick={toggleMute}>{muted?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
           <button type="button" aria-label={expanded?ui.collapse:ui.expand} aria-expanded={expanded} onClick={toggleExpanded}>{expanded?<Minimize size={19}/>:<Maximize size={19}/>}</button>
         </div>
         </>}
         {error&&<p className={styles.mediaError} role="status">{error}</p>}
       </fieldset>
     </div>}
     {portraitFeed&&<dialog ref={categoryDialog} id="coach-feed-categories" className={styles.feedCategorySheet} data-coach-feed-category-sheet aria-labelledby="coach-feed-category-title" onClose={()=>{setCategoryOpen(false);if(!switching.current)categoryTrigger.current?.focus()}} onClick={event=>{if(event.target===event.currentTarget){const bounds=event.currentTarget.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)event.currentTarget.close()}}}>
       <div className={styles.feedSheetHandle} aria-hidden="true"/>
       <div className={styles.feedSheetHeader}><h2 id="coach-feed-category-title">{categoryCopy.title}</h2><button type="button" aria-label={categoryCopy.close} onClick={()=>categoryDialog.current?.close()}><X size={22} aria-hidden="true"/></button></div>
       <div className={styles.feedCategoryGrid}>{COACH_FEED_CATEGORIES.map(id=><button type="button" key={id} data-coach-feed-category-choice={id} aria-pressed={practice.category===id} onClick={()=>chooseCategory(id)}><span>{categoryCopy[id]}</span>{practice.category===id&&<span className={styles.feedCategorySelected} aria-hidden="true">✓</span>}</button>)}</div>
       {practice.category&&<button type="button" className={styles.feedCategoryReset} data-coach-feed-category-reset onClick={()=>chooseCategory(null)}>{categoryCopy.clear}</button>}
     </dialog>}
     {settingsOpen&&<MyCoachSettingsDialog key={personaId+":"+lang+":"+(accountId||"guest")} personaId={personaId} name={label} locale={lang} accountId={accountSaving?accountId:null} initialMode={settingsMode} allowVoicePreview={!practiceMode&&phase!=='playing'&&!audioActive} onClose={()=>setSettingsOpen(false)}/>}
      {archiveResumeTopic&&<><p className={styles.freeNotice} id="hh-native-archive-notice">{nativeVoiceStartNotice(lang,personaId)}</p><button type="button" data-native-archive-resume className={styles.nativeCallEntry} aria-describedby="hh-native-archive-notice" onClick={event=>openNativeVoice(program,archiveResumeTopic,event.nativeEvent.isTrusted)}>{({ru:'Открыть сохранённую голосовую сессию',en:'Open saved voice session',es:'Abrir sesión de voz guardada'})[lang]}</button></>}
     {expressIntent&&nativeOwner&&<details className={styles.entryVoiceNotice} id="hh-express-relax-voice"><summary>{({ru:'Условия голосовой связи',en:'Voice conversation terms',es:'Condiciones de voz'})[lang]}</summary><p>{nativeVoiceStartNotice(lang,personaId)}</p></details>}
     {showPracticeReview&&<CoachPracticeReview key={accountId+':'+(reviewCoachId||courseRunId+':'+reviewDay)+':'+lang} accountId={accountId} locale={lang} intent={{expressCoachId:reviewCoachId,courseRunId:reviewCoachId?null:courseRunId,clarityDay:reviewDay}}/>}
     {allowance&&!portraitFeed&&<div className={styles.allowanceBelow} data-coach-greeting-allowance-below><CoachingDailyAllowance value={allowance}/></div>}
     {nativeOwnerPending&&!accessError&&<p role="status">{({ru:'Проверяем доступ к голосу.',en:'Checking live voice access.',es:'Comprobando el acceso a la voz.'})[lang]} <button type="button" onClick={()=>onRetryGreetingIdentity?.()}>{({ru:'Проверить снова',en:'Check again',es:'Comprobar de nuevo'})[lang]}</button></p>}
     {entryPending&&<p role="status">{({ru:'Проверяем ваш профиль…',en:'Checking your profile…',es:'Comprobando tu perfil…'})[lang]}</p>}
     {nativeOwner&&program==='anti-stress'&&<p className={styles.freeNotice} id="hh-native-relax-notice">{nativeVoiceStartNotice(lang,personaId)}</p>}
     {nativeOwner&&program==='anti-stress'&&<button type="button" className={styles.nativeCallEntry} aria-describedby="hh-native-relax-notice" onClick={event=>openNativeVoice('anti-stress',null,event.nativeEvent.isTrusted)}>{({ru:'Inner Balance · голосовая практика 3 × 15 мин',en:'Inner Balance · live voice practice 3 × 15 min',es:'Inner Balance · práctica de voz 3 × 15 min'})[lang]}</button>}
   </div>
   {purchaseCourse&&<MyCoachCoursePurchaseModal key={purchaseCourse.id+':'+lang} course={purchaseCourse} lang={lang} personaId={personaId} onClose={()=>setPurchaseCourse(null)}/>}
   {sheetOpen&&<MyCoachCourseSheet key={dialogMode+':'+personaId} mode={dialogMode} lang={lang} personaId={personaId} name={label} accountId={accountSaving?accountId:null} allowance={allowance}
     onClose={()=>{setSheetOpen(false);sheetTrigger.current?.focus()}}
     canMeet={(Boolean(accountId)||!entryPending)&&!gate.busy}
     nativeVoiceNotice={nativeOwner?nativeVoiceStartNotice(lang,personaId):undefined}
     onMeet={event=>{setSheetOpen(false);openAcquaintance(Boolean(nativeOwner&&event?.nativeEvent?.isTrusted))}}
     onTopics={courseRunId||!['clarity','goal'].includes(program)?null:showTopics}/>}
   <dialog ref={topicDialog} className={styles.topicDialog} aria-labelledby="coach-topics-title"
     data-coach-topic-dialog onClose={()=>{if(!chosen.current)topicTrigger.current?.focus()}}
     onClick={event=>{if(event.target===event.currentTarget){
       const bounds=event.currentTarget.getBoundingClientRect()
       if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)event.currentTarget.close()
     }}}>
     <div className={styles.topicHeader}>
       <div><h2 id="coach-topics-title">{t.choose}</h2><p>{t.hint}{accountSaving?' '+({en:'Session text is saved privately in your account.',ru:'Текст сессии сохраняется в личном кабинете.',es:'El texto se guarda en tu cuenta privada.'})[lang]:''}</p></div>
       <button type="button" className={styles.topicClose} onClick={()=>topicDialog.current?.close()} aria-label={t.close}><X size={23} aria-hidden="true"/></button>
     </div>
     <div className={styles.topicGroups}>
        {modularScenario&&disclosedModuleId?<p className={styles.planNotice} id="hh-topic-direct-module-voice">{standardVoiceNotice}</p>:!modularScenario&&nativeOwner&&<p className={styles.planNotice}>{nativeVoiceStartNotice(lang,personaId)}</p>}
       {greetingStarted?<>
     {methodSelectionEnabled&&onMethodSelect&&<label data-coach-method-choice style={{display:'grid',gap:7,margin:'0 0 12px',fontSize:14}}>
       <span>{({ru:'Методика сессии (необязательно)',en:'Session method (optional)',es:'Método de sesión (opcional)'})[lang]}</span>
       <select value={selectedMethod} onChange={event=>onMethodSelect(event.target.value)}
         style={{minHeight:44,maxWidth:'100%',borderRadius:12,padding:'8px',fontSize:16}}>
         <option value="">{({ru:'Обычный диалог',en:'Standard conversation',es:'Conversación habitual'})[lang]}</option>
         {persona?.methods.map(name=><option key={name} value={COACH_METHOD_CODES[name]}>{name}</option>)}
       </select>
       <small>{({ru:'Выбор фиксируется при начале сессии. Для другой методики начните новую сессию.',en:'Your choice is locked when the session starts. Start a new session to change it.',es:'El método se fija al comenzar. Inicia otra sesión para cambiarlo.'})[lang]}</small>
     </label>}
        {resumeControl&&(savedSessions.length>0||resumeCursor||resumeError)&&<button type="button" className={styles.topicChoice} onClick={()=>{topicDialog.current?.close();setResumePickerOpen(true)}}>{({ru:'Сохранённые сессии',en:'Saved sessions',es:'Sesiones guardadas'})[lang]}</button>}
        {['authorize','session','lookup'].includes(launchIntent.kind)&&<button type="button" className={styles.topicChoice} data-coach-greeting-start disabled={primaryDisabled} aria-describedby={modularScenario&&disclosedModuleId?'hh-topic-direct-module-voice':undefined} onClick={event=>{if(modularScenario){if(!event.nativeEvent.isTrusted)return;if(!disclosedModuleId&&mainEntry?.kind==='new'){topicDialog.current?.close();return}choosePrimarySession(true,true);return}choosePrimarySession(nativeClarityEntry&&event.nativeEvent.isTrusted)}}><span>{modularScenario&&disclosedModuleId&&mainEntry?.kind==='new'?({ru:'Начать голосом',en:'Start voice session',es:'Iniciar voz'})[lang]:needsLookup?actionLabel:primaryLabel}</span><ChevronRight size={18}/></button>}
       {program==='clarity'&&!goalTopic&&!courseRunId&&!clarityDay&&!freshIntroduction&&<button type="button" className={styles.topicChoice} data-coach-topic={INTRODUCTORY_COACH_SESSION_ID} disabled={entryPending||gate.busy} onClick={event=>chooseSession(INTRODUCTORY_COACH_SESSION_ID,{startVoice:nativeClarityEntry&&event.nativeEvent.isTrusted})}>{introductoryLabel}</button>}
       {program==='clarity'&&!goalTopic&&!courseRunId&&!businessRunId&&!clarityDay&&privateProfileEnabled&&<div data-coach-private-profile-entry><button type="button" className={styles.topicChoice} onClick={()=>chooseSession(INTRODUCTORY_COACH_SESSION_ID,{privateProfile:true})}>{({en:'Wheel of Life · private text',ru:'Колесо жизненного баланса · приватный текст',es:'Rueda de la vida · texto privado'})[lang]}</button><button type="button" className={styles.topicChoice} onClick={()=>chooseSession(MEANING_AXES_COACH_SESSION_ID,{privateProfile:true})}>{({en:'Meaning Axes · private text',ru:'Оси смысла · приватный текст',es:'Ejes de sentido · texto privado'})[lang]}</button></div>}
       {[CLARITY_COURSE_GROUP,...COACH_PROGRAM_GROUPS.filter(group=>group.id==='goal'||isStandardScenarioGroup(group.id))].filter(group=>program==='goal'?(group.id==='goal'||isStandardScenarioGroup(group.id)):!clarityDay||group.id===CLARITY_COURSE_GROUP.id).map(group=><section key={group.id} className={styles.topicGroup} data-coach-program={group.id}>
         <button type="button" className={styles.topicGroupButton} aria-expanded={expandedGroup===group.id}
           aria-controls={'coach-topic-'+group.id} onClick={()=>setExpandedGroup(previous=>previous===group.id?null:group.id)}>
           <span>{coachCourseLocal(group.title,lang)}</span><small>{group.sessions.length}</small><ChevronDown size={19} aria-hidden="true"/>
         </button>
         <div id={'coach-topic-'+group.id} hidden={expandedGroup!==group.id}>
           {group.sessions.map(item=>(group.id==='goal'||isStandardScenarioGroup(group.id))&&item.id!==goalTopic?.id?<Link key={item.id} className={styles.topicChoice} data-coach-topic={item.id} href={goalCoachHref(coachSessionHref(lang,personaId),item.id)}>
             <span className={styles.topicNumber}>{String(item.number).padStart(2,'0')}</span><span>{coachCourseLocal(item.title,lang)}</span><ChevronRight size={18} aria-hidden="true"/>
           </Link>:<button key={item.id} type="button" className={styles.topicChoice}
             data-coach-topic={item.id} disabled={Boolean(courseRunId)||entryPending||Boolean(clarityDay&&item.id!==clarityCourseId(clarityDay))} onClick={event=>chooseSession(item.id,{startVoice:nativeClarityEntry&&Boolean(clarityCourseDay(item.id))&&event.nativeEvent.isTrusted})}>
             <span className={styles.topicNumber}>{String(item.number).padStart(2,'0')}</span>
             <span>{coachCourseLocal(item.title,lang)}{draftCourses.includes(item.id)&&<small> · {({ru:'Продолжить',en:'Continue',es:'Continuar'})[lang]}</small>}</span><ChevronRight size={18} aria-hidden="true"/>
           </button>)}
         </div>
       </section>)}
       </>:<p className={styles.planNotice}>{({en:'Listen to the coach’s greeting before starting a session.',ru:'Прослушайте приветствие коуча, чтобы начать сессию.',es:'Escucha la bienvenida antes de iniciar una sesión.'})[lang]}</p>}
     </div>
   </dialog>
   {resumePickerOpen&&!entryRecoveryVisible&&resumeControl&&<dialog ref={resumePanel} className={styles.topicDialog} aria-labelledby="coach-resume-title" data-coach-resume-dialog onClose={()=>setResumePickerOpen(false)}>
      <div className={styles.topicHeader}><h2 id="coach-resume-title">{({ru:'Сохранённые сессии',en:'Saved sessions',es:'Sesiones guardadas'})[lang]}</h2><button type="button" className={styles.topicClose} onClick={()=>resumePanel.current?.close()} aria-label={t.close}><X size={23} aria-hidden="true"/></button></div>
      <div className={styles.resumeBelow}>{resumeControl}</div>
    </dialog>}
    {expressNotice&&<p role="status" className={styles.mediaError}>{expressNotice}</p>}
   {gate.error&&!gate.open&&<p role="alert" className={styles.mediaError}>{gateError}</p>}
   {gate.open&&<ReikiJoinDialog mode="coach" locale={lang} busy={gate.busy} error={gate.error?gateError:''} onGoogle={()=>void gate.signIn()} onDismiss={gate.dismiss}/>}
   {!directCoaching&&!portraitFeed&&<div className={styles.profileBelow} ref={profileBelow} tabIndex={-1}>
     <MyCoachInlineProfile personaId={personaId} locale={lang} methodId={methodId}/>
     <Link className={styles.back} href={goalCoachHref('/'+lang+'/my-coach',goalTopic?.id)}>
       <ArrowLeft size={17} aria-hidden="true"/>{t.back}</Link>
   </div>}
   </>}
 </div>
}
