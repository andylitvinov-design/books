'use client'
import {clarityCourseId,clarityCourseDay,clarityCoachHref,CLARITY_COURSE_GROUP} from '@/lib/coaching/clarity-course.mjs'

import {useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {ACQUAINTANCE_LIVE_NOTICE,COACH_ACQUAINTANCE_ID} from '@/lib/coaching/coach-acquaintance.mjs'
import MyCoachCourseSheet from './my-coach-course-sheet'
import Link from 'next/link'
import {useRouter,useSearchParams} from 'next/navigation'
import {ArrowLeft,Play,Pause,Volume2,VolumeX,List,ChevronDown,ChevronLeft,ChevronRight,X,Info,BookOpen,CalendarDays,Gift,GraduationCap,RotateCcw,Maximize,Minimize} from 'lucide-react'
import {getCoachPersona,localCoachText,PUBLIC_COACH_RAIL_IDS,coachSessionHref,COACH_METHOD_CODES} from '@/lib/coaching/persona-registry.mjs'
import {goalCoachHref} from '@/lib/coaching/coach-program-topics.mjs'
import {greetingSwipeDirection,greetingCoachNeighbor} from '@/lib/coaching/coach-greeting-swipe.mjs'
import {coachIntroAudioPath,startDirectCoachIntroAudio} from '@/lib/personal-coaching/direct-coach-intro-audio.mjs'
import MyCoachMotionMedia from './my-coach-motion-media'
import CaesarGreetingMedia from './caesar-greeting-media'
import {caesarPresentation,startCaesarGreetingVideo} from '@/lib/coaching/caesar-greeting-video.mjs'
import {MyCoachInlineProfile} from './my-coach-compact-profile'
import {businessDaybookCoachSession} from '@/lib/coaching/business-daybook-coach-scenarios.mjs'
import {COACH_PROGRAM_GROUPS,INTRODUCTORY_COACH_SESSION_ID,coachCourseLocal} from '@/lib/coaching/coach-course-journey.mjs'
import {MEANING_AXES_COACH_SESSION_ID} from '@/lib/coaching/coach-profile-session-v3.mjs'
import {canonicalCoachCourseId,coachCourseTitle,coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import {courseLaunchNeighbor,courseLaunchPresentation,getCoachCourseLaunch} from '@/lib/coach-course-launch.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {projectClarityCard,projectPrimarySessionProgress,resolvePrimaryCoachEntry} from '@/lib/coach-course-session-progress.mjs'
import {ClarityStartLink} from './app/clarity-program'
import styles from './my-coach-greeting-gate.module.css'
import {ReikiJoinDialog} from './reiki-join-dialog'
import CoachingDailyAllowance,{useCoachingDailyAllowance} from './coaching-daily-allowance'
import {useGooglePageAction} from './use-google-page-action'

// A tap before React attaches the media handlers cannot unlock audio on iOS.
const subscribeToHydration = () => () => {}
const playerIsReadyInBrowser = () => true
const playerIsPendingOnServer = () => false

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
 const t=screenWords[lang],label=progress?progressWords[lang].known(progress.session,progress.percent):progressWords[lang].unknown
 return <span className={styles.ctaProgress} data-course-session-progress={progress?.percent??'unknown'} aria-label={label}>
  <span>{progress?t.progress(progress.percent):progressWords[lang].unknown}</span>
  {progress&&<span className={styles.progressTrack} aria-hidden="true"><span style={{width:progress.percent+'%'}}/></span>}
 </span>
}

// Audio is the existing public, first-party recorded welcome MP3. The video
// portrait is silent; no fake lip-sync or Gemini/TTS billing is involved.
export default function MyCoachGreetingGate({goalTopic=null,personaId,locale='en',name,methodId,onStart,accountSaving=false,accountId=null,entryPending=false,onRetryGreetingIdentity,resumeControl,speechReviewControl,selectedMethod='',onMethodSelect,methodSelectionEnabled=false,privateProfileEnabled=false,clarityDay=null,initialBusinessCourseId=null,businessRunId=null,draftCourses=[],courseRunId=null,boundStart=null,savedSessions=[],resumeLookupReady=false,resumeBusy=false,resumeError=false,resumeCursor=null,onResumeSession,onReloadSessions,canResume}){
 const lang=words[locale]?locale:'en',t=words[lang]
 const playerReady=useSyncExternalStore(subscribeToHydration,playerIsReadyInBrowser,playerIsPendingOnServer)
 const router=useRouter(),query=useSearchParams()
 const persona=getCoachPersona(personaId)
 const caesarMedia=caesarPresentation(personaId,lang)
 const greetingVideoRef=useRef(null)
 const [videoVisible,setVideoVisible]=useState(false)
 const [browsedProgram,setProgram]=useState(()=>clarityDay||courseRunId?'clarity':businessDaybookCoachSession(initialBusinessCourseId)?'goal':canonicalCoachCourseId(query?.get('greetingProgram'))||'clarity')
 const program=goalTopic?'goal':browsedProgram
 const {course,copy:launchCopy}=getCoachCourseLaunch(lang,program)
 const ui=screenWords[lang],presentation=courseLaunchPresentation(lang,course)
 const allowance=useCoachingDailyAllowance(accountSaving?accountId:null,locale)
 const courseLookup=useCourseSessionProgress(program,course.count,course.available,accountSaving,courseRunId,accountId)
 const card=courseLookup.card
 const progress=card?.progress||null
 const [primaryNotice,setPrimaryNotice]=useState('')
 const resumePanel=useRef(null)
 const entryInput=id=>({accountSaving,ready:resumeLookupReady,busy:resumeBusy,error:resumeError,cursor:resumeCursor,items:savedSessions,topic:id,personaId,courseRunId,boundStart,canResume})
 const resolveEntry=id=>resolvePrimaryCoachEntry(entryInput(id),card&&id===clarityCourseId(card.progress.session)?card:null)
 const entryWords=({ru:{lookup:'Проверить историю сессий',choose:'Открыть историю сессий',saved:'Сохранено в черновике',time:'Пройдено'},en:{lookup:'Check session history',choose:'Open session history',saved:'Saved in draft',time:'Completed'},es:{lookup:'Consultar historial',choose:'Abrir historial de sesiones',saved:'Guardado en borrador',time:'Completado'}})[lang]
 const entryLabel=entry=>entry.kind==='new'?ui.start:entry.kind==='choose'?entryWords.choose:entry.kind==='lookup'?entryWords.lookup:ui.resume
 const [expanded,setExpanded]=useState(false)
 const [acquaintanceRequest,setAcquaintanceRequest]=useState(null)
 const [dialogMode,setDialogMode]=useState('sessions')
 const [time,setTime]=useState(0),[duration,setDuration]=useState(null),[muted,setMuted]=useState(false)
 const muteRef=useRef(false),detachAudio=useRef(()=>{})
 const [audioActive,setAudioActive]=useState(false)
 const [phase,setPhase]=useState('preview')
 const [greetingStarted,setGreetingStarted]=useState(false)
 const [error,setError]=useState('')
 const [expandedGroup,setExpandedGroup]=useState(null)
 const topicDialog=useRef(null)
 const topicTrigger=useRef(null)
 const [sheetOpen,setSheetOpen]=useState(false)
 const sheetTrigger=useRef(null),profileBelow=useRef(null)
 const chosen=useRef(false)
 const player=useRef(null)
 const audioRun=useRef(0)
 const touchOrigin=useRef(null)
 const switching=useRef(false)
 const canSwitch=PUBLIC_COACH_RAIL_IDS.includes(personaId)&&PUBLIC_COACH_RAIL_IDS.length>1
 const [restoredTopic,setReadyTopic]=useState(()=>businessDaybookCoachSession(initialBusinessCourseId)?.id||null)
 const readyTopic=goalTopic?.id||restoredTopic
 const explicitClarity=program==='clarity'&&query?.get('greetingProgram')==='clarity'
 const mainTopic=clarityCourseId(clarityDay)||readyTopic||(card?clarityCourseId(card.progress.session):explicitClarity?clarityCourseId(1):INTRODUCTORY_COACH_SESSION_ID)
 const checkingCourse=!courseRunId&&!clarityDay&&!readyTopic&&['loading','error'].includes(courseLookup.status)
 const freshIntroduction=!checkingCourse&&!courseRunId&&!clarityDay&&mainTopic===INTRODUCTORY_COACH_SESSION_ID
 const selectedCard=card&&mainTopic===clarityCourseId(card.progress.session)?card:null
 const mainEntry=checkingCourse?{kind:'lookup'}:resolvePrimaryCoachEntry({...entryInput(mainTopic),freshIntroduction},selectedCard)
 const displayProgress=projectPrimarySessionProgress(selectedCard,mainEntry,mainTopic)
 const introductoryLabel=({en:'Start introductory session',ru:'Начать вводную сессию',es:'Iniciar sesión introductoria'})[lang]
 const goalStartLabel=({en:'Start session',ru:'Начать сессию',es:'Iniciar sesión'})[lang]
 const primaryLabel=goalTopic&&mainEntry.kind==='new'?goalStartLabel:checkingCourse&&courseLookup.status==='error'?({en:'Retry session lookup',ru:'Повторить поиск сессии',es:'Reintentar búsqueda de sesión'})[lang]:freshIntroduction?introductoryLabel:entryLabel(mainEntry)
 const sessionMenuTopic=clarityCourseId(clarityDay)||readyTopic||(explicitClarity?mainTopic:INTRODUCTORY_COACH_SESSION_ID)
 const sessionMenuEntry=resolvePrimaryCoachEntry({...entryInput(sessionMenuTopic),freshIntroduction:sessionMenuTopic===INTRODUCTORY_COACH_SESSION_ID},selectedCard)
 const gateError=({en:'Could not continue. Please try again.',ru:'Не удалось продолжить. Попробуйте ещё раз.',es:'No pudimos continuar. Inténtalo de nuevo.'})[lang]
 const gate=useGooglePageAction({locale:lang,continuation:'my-coach-action',kind:'coach-topic',onAuthorized:async action=>{
   if(action.id===COACH_ACQUAINTANCE_ID){
     const {account}=await appFetch('bootstrap?view=portrait')
     setAcquaintanceRequest({owner:account.id,personaId})
     if(!accountId&&!entryPending)onRetryGreetingIdentity?.()
     return
   }
   // Restore only the selected topic; OAuth is never proof that audio ended.
   if(courseRunId)return
   if(goalTopic&&action.id!==goalTopic.id)return
   if(clarityDay&&action.id!==clarityCourseId(clarityDay))return
   if(businessRunId&&action.id!==initialBusinessCourseId)return
   if(action.id===INTRODUCTORY_COACH_SESSION_ID||clarityCourseDay(action.id)||businessDaybookCoachSession(action.id)||COACH_PROGRAM_GROUPS.some(group=>group.sessions.some(item=>item.id===action.id)))setReadyTopic(action.id)
 }})
 useEffect(()=>{
   if(!acquaintanceRequest)return
   if(acquaintanceRequest.personaId!==personaId){setAcquaintanceRequest(null);return}
   if(!accountSaving||!accountId)return
   setAcquaintanceRequest(null)
   if(acquaintanceRequest.owner===accountId)launchAcquaintance(false)
 },[acquaintanceRequest,accountSaving,accountId,personaId])
 useEffect(()=>()=>{audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null},[])
 useEffect(()=>{audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null;
   topicDialog.current?.close();setSheetOpen(false);chosen.current=false;switching.current=false;touchOrigin.current=null;setExpandedGroup(null);
   setGreetingStarted(false);setPhase('preview');setError('');setAudioActive(false);setVideoVisible(false);setTime(0);setDuration(null);setExpanded(false)},[personaId,lang])
 useEffect(()=>{if(!expanded)return;const escape=e=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[expanded])
 function selectProgram(id){
   if(goalTopic||clarityDay||courseRunId||businessRunId||!canonicalCoachCourseId(id)||id===program||gate.busy)return
   setProgram(id);setReadyTopic(null);setPrimaryNotice('')
   // Public course preference only; retain it across the existing Google return.
   const url=new URL(window.location.href)
   url.searchParams.set('greetingProgram',id)
   url.searchParams.delete('businessCourse')
   window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
 }
 function switchCoach(direction){
   if(!canSwitch||chosen.current||switching.current)return
   const nextId=greetingCoachNeighbor(PUBLIC_COACH_RAIL_IDS,personaId,direction)
   const href=nextId&&clarityCoachHref(coachSessionHref(lang,nextId),clarityDay,courseRunId)
   if(!href)return
   switching.current=true
   touchOrigin.current=null
   // Invalidate late audio callbacks before stopping the previous greeting.
   audioRun.current++
   detachAudio.current();player.current?.cancel?.()
   player.current=null
   setGreetingStarted(false);setPhase('preview');setError('');setAudioActive(false);setVideoVisible(false)
   // Existing route remounts MyCoachLiveDialogue by persona ID. Do not start Live here.
   if(goalTopic)router.push(goalCoachHref(href,goalTopic.id))
   else if(businessRunId)router.push(href+'&businessCourse='+encodeURIComponent(readyTopic)+'&businessRunId='+encodeURIComponent(businessRunId))
   else if(query?.has('greetingProgram'))router.push(href+'&greetingProgram='+encodeURIComponent(program))
   else router.push(href)
 }
 function beginSwipe(event){
   if(event.target.closest?.('button,a,input,select,[role=dialog]')||!canSwitch||switching.current||chosen.current||event.touches.length!==1){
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
   const direction=greetingSwipeDirection(touch.clientX-origin.x,touch.clientY-origin.y)
   if(direction)switchCoach(direction)
 }
 function playGreeting(){
   if(switching.current||chosen.current)return
   const clip=caesarMedia?.greeting
   const url=coachIntroAudioPath(personaId,lang)
   if(!clip&&!url){setError(ui.error);setPhase('preview');return}
   audioRun.current++
   const generation=audioRun.current
   detachAudio.current();player.current?.cancel?.()
   player.current=null
   setError('');setTime(0);setDuration(null);setAudioActive(false);setVideoVisible(false);setPhase('playing')
   let failed=false
   function fail(){if(audioRun.current!==generation)return;failed=true;detachAudio.current();player.current=null;setAudioActive(false);setVideoVisible(false);setError(ui.error);setPhase('preview')}
   try{
     const options={
       locale:lang,muted:muteRef.current,
       onStart:()=>{if(audioRun.current===generation){setGreetingStarted(true);setAudioActive(true);setVideoVisible(Boolean(clip));setPhase('playing')}},
       onEnd:()=>{if(audioRun.current===generation){const audio=player.current?.audio;if(!audio?.ended||!Number.isFinite(audio.duration)||audio.duration<=0){fail();return}setDuration(audio.duration);setTime(audio.duration);detachAudio.current();player.current=null;setAudioActive(false);setVideoVisible(false);setPhase('complete')}},
       onBlocked:fail,onError:fail,
     }
     const active=clip?startCaesarGreetingVideo(greetingVideoRef.current,clip,options):startDirectCoachIntroAudio(url,options)
     if(failed){active.cancel();return}
     player.current=active
     const audio=active.audio
     function position(){if(audioRun.current!==generation)return;if(Number.isFinite(audio.duration)){setDuration(audio.duration);setTime(audio.currentTime)}}
     function playing(){if(audioRun.current===generation){setGreetingStarted(true);setAudioActive(true);setPhase('playing')}}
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
 function chooseSession(id,options,selectedEntry){
   if(entryPending||!greetingStarted||chosen.current||switching.current||gate.busy)return
   if((businessRunId||businessDaybookCoachSession(id))&&(!businessRunId||id!==initialBusinessCourseId))return
   if(courseRunId&&!accountSaving)return
   if(goalTopic&&id!==goalTopic.id)return
   if(clarityDay&&id!==clarityCourseId(clarityDay))return
   if(!accountSaving){topicDialog.current?.close();void gate.begin({id});return}
   const entry=selectedEntry||(options?.privateProfile?{kind:'new'}:resolveEntry(id))
   if(entry.kind!=='new'){
     topicDialog.current?.close()
     if(entry.kind==='resume'&&onResumeSession){void onResumeSession(entry.item);return}
     if(entry.kind==='route'){router.push(clarityCoachHref(coachSessionHref(lang,personaId),entry.day,entry.runId));return}
     if(entry.kind==='lookup'&&!resumeBusy)void onReloadSessions?.()
     resumePanel.current?.scrollIntoView?.({block:'nearest'})
     return
   }
   if(courseRunId&&!entry.boundStart)return
   chosen.current=true
   topicDialog.current?.close()
   audioRun.current++
   detachAudio.current();player.current?.cancel?.()
   player.current=null
   if(onStart?.(id,options)===false){
     chosen.current=false
     setAudioActive(false);setPhase('preview')
     resumePanel.current?.scrollIntoView?.({block:'nearest'})
   }
 }
 function choosePrimarySession(){
    if(entryPending||gate.busy||!greetingStarted||chosen.current||switching.current||(resumeBusy&&!freshIntroduction))return
    setPrimaryNotice('')
    if(checkingCourse){if(courseLookup.status==='error')courseLookup.retry();return}
    if(mainEntry.kind==='resume'&&onResumeSession){void onResumeSession(mainEntry.item);return}
    if(mainEntry.kind==='route'){
      router.push(clarityCoachHref(coachSessionHref(lang,personaId),mainEntry.day,mainEntry.runId));return
    }
    if(mainEntry.kind==='choose'){
      resumePanel.current?.scrollIntoView?.({block:'start'})
      return
    }
    if(mainEntry.kind==='new'){chooseSession(mainTopic,undefined,mainEntry);return}
    setPrimaryNotice(({en:'Could not verify the current session. Please try again.',ru:'Не удалось проверить текущую сессию. Повторите попытку.',es:'No se pudo verificar la sesión actual. Inténtalo de nuevo.'})[lang])
    if(!resumeBusy)void onReloadSessions?.()
  }
  function showTopics(){
   setSheetOpen(false);setExpandedGroup(null)
   requestAnimationFrame(()=>{if(topicDialog.current&&!topicDialog.current.open)topicDialog.current.showModal()})
 }
 const label=name||localCoachText(persona?.name,lang)||''
 function launchAcquaintance(userGesture){
   if(chosen.current||switching.current)return
   chosen.current=true
   audioRun.current++;detachAudio.current();player.current?.cancel?.();player.current=null
   if(onStart?.(COACH_ACQUAINTANCE_ID,{userGesture})===false){
     chosen.current=false
     setAudioActive(false);setPhase('preview')
   }
 }
 function openAcquaintance(){
   if(gate.busy||chosen.current||switching.current)return
   if(accountSaving&&accountId)launchAcquaintance(true)
   else if(entryPending)return
   else void gate.begin({id:COACH_ACQUAINTANCE_ID})
 }
 return <div className={styles.screen} data-my-coach-greeting-gate={personaId}
   data-greeting-phase={phase}>
   <div className={styles.firstView}>
     <div className={styles.cinema} data-coach-greeting-cinema data-expanded={expanded?'true':'false'}>
       <div className={styles.cinemaMedia} aria-hidden="true">{caesarMedia?<CaesarGreetingMedia key={lang} media={caesarMedia} videoRef={greetingVideoRef} active={videoVisible} waiting={Boolean(caesarMedia.greeting)&&phase==='playing'&&!videoVisible}/>:<MyCoachMotionMedia personaId={personaId} phase="greeting" context="greeting"/>}</div>
       <div className={styles.cinemaShade} aria-hidden="true"/>
       <div className={styles.cinemaTop}>
         <span className={styles.videoLabel}><GraduationCap size={19} aria-hidden="true"/>{ui.video}</span>
       </div>
       <div className={styles.portraitSpace} data-coach-greeting-swipe={canSwitch?'true':undefined}
         onTouchStart={beginSwipe} onTouchEnd={endSwipe}
         onTouchMove={event=>{if(event.touches.length!==1)touchOrigin.current=null}}
         onTouchCancel={()=>{touchOrigin.current=null}}
         onClickCapture={event=>{if(switching.current){event.preventDefault();event.stopPropagation()}}}>
         {canSwitch&&<><button type="button" className={styles.coachArrow} data-coach-greeting-previous onClick={()=>switchCoach(-1)} aria-label={t.previous}><ChevronLeft size={25} aria-hidden="true"/></button>
         <button type="button" className={styles.coachArrow} data-coach-greeting-next onClick={()=>switchCoach(1)} aria-label={t.next}><ChevronRight size={25} aria-hidden="true"/></button></>}
         {(phase==='preview'||phase==='paused')&&<button type="button" className={styles.centerPlay} data-coach-greeting-play
           disabled={!playerReady} aria-label={playerReady?t.play:t.loading} onClick={toggleGreeting}>
           {playerReady?<Play size={35} fill="currentColor" aria-hidden="true"/>:<span>{t.loading}</span>}
         </button>}
       </div>
       <fieldset className={styles.overlay} disabled={!playerReady} aria-label={label}>
         <div className={styles.coachName}><h2>{label}</h2><p>{localCoachText(persona?.role,lang)}</p></div>
         <CoachingDailyAllowance value={allowance}/>
         <div className={styles.ctaArea} data-coach-greeting-cta-slot>
           <button type="button" className={styles.acquaintanceAction} data-coach-acquaintance-start aria-describedby="hh-greeting-acquaintance-consent"
             disabled={(!accountId&&entryPending)||gate.busy} onClick={openAcquaintance}>
             <Play size={18} fill="currentColor" aria-hidden="true"/>
             <span>{coachCourseTitle('acquaintance',lang)}<small>{({ru:'Поговорим! (3 минуты)',en:'Let’s chat (3 min)',es:'Hablemos (3 min)'})[lang]}</small>
             </span>
           </button>
           <p id="hh-greeting-acquaintance-consent" className={styles.acquaintanceNotice}>{ACQUAINTANCE_LIVE_NOTICE[lang]}</p>
           {acquaintanceRequest&&!entryPending&&!accountId&&<p className={styles.mediaError} role="alert">{({ru:'Не удалось подтвердить аккаунт. Нажмите «Поговорим!», чтобы повторить.',en:'Your account could not be verified. Select “Let’s chat” to retry.',es:'No pudimos verificar tu cuenta. Selecciona «Hablemos» para reintentar.'})[lang]}</p>}
           {greetingStarted&&program!=='acquaintance'&&((clarityDay||courseRunId||readyTopic)?<button type="button" className={styles.mainAction} disabled={entryPending||gate.busy||Boolean(courseRunId&&!accountSaving)} onClick={choosePrimarySession}><Play size={25} fill="currentColor" aria-hidden="true"/><span className={styles.ctaCopy}><strong>{primaryLabel}</strong>{goalTopic&&<small>{coachCourseLocal(goalTopic.title,lang)}</small>}{clarityDay&&<small>{CLARITY_COURSE_GROUP.sessions[clarityDay-1]?.title[lang]}</small>}{!clarityDay&&businessDaybookCoachSession(readyTopic)&&<small>{businessDaybookCoachSession(readyTopic).title[lang]}</small>}{!freshIntroduction&&!businessDaybookCoachSession(readyTopic)&&<CourseProgress progress={displayProgress} lang={lang}/>}</span><ChevronRight size={23}/></button>:course.available&&program==='clarity'?(progress?.complete&&card?.runId?<Link href={'/'+lang+'/app/daybook?program=clarity&courseRunId='+encodeURIComponent(card.runId)} className={styles.mainAction} prefetch={false}><BookOpen size={25} aria-hidden="true"/><span className={styles.ctaCopy}><strong>{ui.done}</strong><CourseProgress progress={progress} lang={lang}/></span><ChevronRight size={23} aria-hidden="true"/></Link>:progress?.complete?<ClarityStartLink locale={lang} coachId={personaId} className={styles.mainAction}>
             <BookOpen size={25} aria-hidden="true"/><span className={styles.ctaCopy}><strong>{ui.done}</strong><CourseProgress progress={progress} lang={lang}/></span><ChevronRight size={23} aria-hidden="true"/>
           </ClarityStartLink>:<button type="button" className={styles.mainAction} data-coach-greeting-live-start disabled={gate.busy||entryPending} onClick={choosePrimarySession}>
             <Play size={25} fill="currentColor" aria-hidden="true"/><span className={styles.ctaCopy}><strong data-coach-greeting-course-start>{primaryLabel}</strong>{!freshIntroduction&&<CourseProgress progress={displayProgress} lang={lang}/>}</span><ChevronRight size={23} aria-hidden="true"/>
           </button>):<Link className={styles.mainAction} href={coachCourseEntryHref(lang,program,personaId)} prefetch={false}><span className={styles.ctaCopy}><strong>{program==='goal'?goalStartLabel:program==='anti-stress'?launchCopy.practice:launchCopy.open}</strong></span><ChevronRight size={23} aria-hidden="true"/></Link>)}
           {primaryNotice&&<p role="status" className={styles.mediaError}>{primaryNotice}</p>}
           {greetingStarted&&speechReviewControl}
         </div>
         <div className={styles.courseSelector} data-coach-greeting-course={program}>
           <button type="button" className={styles.courseArrow} data-coach-greeting-course-previous disabled={Boolean(clarityDay||courseRunId||businessRunId||goalTopic)} aria-label={ui.previousCourse} onClick={()=>selectProgram(courseLaunchNeighbor(program,-1))}><ChevronLeft size={19} aria-hidden="true"/></button>
           <h1>{ui.course}: {presentation.title}</h1>
           <button type="button" className={styles.courseArrow} data-coach-greeting-course-next disabled={Boolean(clarityDay||courseRunId||businessRunId||goalTopic)} aria-label={ui.nextCourse} onClick={()=>selectProgram(courseLaunchNeighbor(program,1))}><ChevronRight size={19} aria-hidden="true"/></button>
         </div>
         {!businessRunId&&<div className={styles.offer}>{(presentation.duration||presentation.price)&&<span><CalendarDays size={17} aria-hidden="true"/><span>{presentation.duration}{presentation.duration&&presentation.price?' · ':''}<strong>{presentation.price}</strong>{presentation.price&&!course.available&&<small> · {ui.planned}</small>}</span></span>}
           {presentation.bonus&&<span><Gift size={18} aria-hidden="true"/><span>{presentation.bonus}</span></span>}
         </div>}
         <div className={styles.tiles} data-coach-greeting-tiles>
           <button type="button" className={styles.tile} data-coach-greeting-thematic disabled={Boolean(courseRunId||businessRunId)} ref={topicTrigger} aria-haspopup="dialog" onClick={event=>{sheetTrigger.current=event.currentTarget;setDialogMode('sessions');setSheetOpen(true)}}><List size={25} aria-hidden="true"/><span>{ui.sessions}</span></button>
           <button type="button" className={styles.tile} data-coach-greeting-courses disabled={Boolean(businessRunId)} aria-haspopup="dialog" onClick={event=>{sheetTrigger.current=event.currentTarget;setDialogMode('courses');setSheetOpen(true)}}><BookOpen size={25} aria-hidden="true"/><span>{ui.courses}</span></button>
           <button type="button" className={styles.tile} data-coach-greeting-replay onClick={playGreeting}><RotateCcw size={25} aria-hidden="true"/><span>{ui.replay}</span></button>
         </div>
         <div className={styles.player} data-coach-greeting-player>
           <button type="button" onClick={toggleGreeting} disabled={phase==='playing'&&!audioActive} aria-label={phase==='playing'?ui.pause:ui.play}>{phase==='playing'?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}</button>
           <span className={styles.time}>{clockText(time)} / {clockText(duration)}</span>
           <input type="range" aria-label={ui.seek} min="0" max={duration||1} step="0.1" value={duration?Math.min(time,duration):0} disabled={!duration||!player.current} onChange={e=>seek(e.target.value)}/>
           <button type="button" aria-label={muted?ui.unmute:ui.mute} onClick={toggleMute}>{muted?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
           <button type="button" aria-label={expanded?ui.collapse:ui.expand} aria-expanded={expanded} onClick={()=>setExpanded(p=>!p)}>{expanded?<Minimize size={19}/>:<Maximize size={19}/>}</button>
         </div>
         {error&&<p className={styles.mediaError} role="status">{error}</p>}
       </fieldset>
     </div>
     {entryPending&&<p role="status">{({ru:'Проверяем ваш профиль…',en:'Checking your profile…',es:'Comprobando tu perfil…'})[lang]}</p>}
     <p className={styles.freeNotice}><Info size={18} aria-hidden="true"/><span>{t.free}{accountSaving?' '+({en:'Your session text is automatically saved privately in your account.',ru:'Текст сессии автоматически сохраняется в вашем личном кабинете.',es:'El texto de la sesión se guarda automáticamente en tu cuenta privada.'})[lang]:''}</span></p>
     {resumeControl&&<div ref={resumePanel} className={styles.resumeBelow}>{resumeControl}</div>}
   </div>
   {sheetOpen&&<MyCoachCourseSheet key={dialogMode+':'+personaId} mode={dialogMode} lang={lang} personaId={personaId} name={label} accountId={accountSaving?accountId:null} allowance={allowance}
     onClose={()=>{setSheetOpen(false);sheetTrigger.current?.focus()}}
     canMeet={(Boolean(accountId)||!entryPending)&&!gate.busy}
     onMeet={()=>{setSheetOpen(false);openAcquaintance()}}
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
       {greetingStarted?<>
       {program!=='goal'||goalTopic?<button type="button" className={styles.topicChoice} data-coach-greeting-start disabled={Boolean(courseRunId)||entryPending||gate.busy} onClick={()=>chooseSession(sessionMenuTopic,undefined,sessionMenuEntry)}><span>{sessionMenuTopic===INTRODUCTORY_COACH_SESSION_ID?introductoryLabel:entryLabel(sessionMenuEntry)}</span><ChevronRight size={18}/></button>:null}
       {program==='clarity'&&!goalTopic&&!courseRunId&&!businessRunId&&!clarityDay&&privateProfileEnabled&&<div data-coach-private-profile-entry><button type="button" className={styles.topicChoice} onClick={()=>chooseSession(INTRODUCTORY_COACH_SESSION_ID,{privateProfile:true})}>{({en:'Wheel of Life · private text',ru:'Колесо жизненного баланса · приватный текст',es:'Rueda de la vida · texto privado'})[lang]}</button><button type="button" className={styles.topicChoice} onClick={()=>chooseSession(MEANING_AXES_COACH_SESSION_ID,{privateProfile:true})}>{({en:'Meaning Axes · private text',ru:'Оси смысла · приватный текст',es:'Ejes de sentido · texto privado'})[lang]}</button></div>}
       {[CLARITY_COURSE_GROUP,...COACH_PROGRAM_GROUPS.filter(group=>group.id==='goal')].filter(group=>program==='goal'?group.id==='goal':!clarityDay||group.id===CLARITY_COURSE_GROUP.id).map(group=><section key={group.id} className={styles.topicGroup} data-coach-program={group.id}>
         <button type="button" className={styles.topicGroupButton} aria-expanded={expandedGroup===group.id}
           aria-controls={'coach-topic-'+group.id} onClick={()=>setExpandedGroup(previous=>previous===group.id?null:group.id)}>
           <span>{coachCourseLocal(group.title,lang)}</span><small>{group.sessions.length}</small><ChevronDown size={19} aria-hidden="true"/>
         </button>
         <div id={'coach-topic-'+group.id} hidden={expandedGroup!==group.id}>
           {group.sessions.map(item=>group.id==='goal'&&item.id!==goalTopic?.id?<Link key={item.id} className={styles.topicChoice} data-coach-topic={item.id} href={goalCoachHref(coachSessionHref(lang,personaId),item.id)}>
             <span className={styles.topicNumber}>{String(item.number).padStart(2,'0')}</span><span>{coachCourseLocal(item.title,lang)}</span><ChevronRight size={18} aria-hidden="true"/>
           </Link>:<button key={item.id} type="button" className={styles.topicChoice}
             data-coach-topic={item.id} disabled={Boolean(courseRunId)||entryPending||Boolean(clarityDay&&item.id!==clarityCourseId(clarityDay))} onClick={()=>chooseSession(item.id)}>
             <span className={styles.topicNumber}>{String(item.number).padStart(2,'0')}</span>
             <span>{coachCourseLocal(item.title,lang)}{draftCourses.includes(item.id)&&<small> · {({ru:'Продолжить',en:'Continue',es:'Continuar'})[lang]}</small>}</span><ChevronRight size={18} aria-hidden="true"/>
           </button>)}
         </div>
       </section>)}
       </>:<p className={styles.planNotice}>{({en:'Listen to the coach’s greeting before starting a session.',ru:'Прослушайте приветствие коуча, чтобы начать сессию.',es:'Escucha la bienvenida antes de iniciar una sesión.'})[lang]}</p>}
     </div>
   </dialog>
   {gate.error&&!gate.open&&<p role="alert" className={styles.mediaError}>{gateError}</p>}
   {gate.open&&<ReikiJoinDialog mode="coach" locale={lang} busy={gate.busy} error={gate.error?gateError:''} onGoogle={()=>void gate.signIn()} onDismiss={gate.dismiss}/>}
   <div className={styles.profileBelow} ref={profileBelow} tabIndex={-1}>
     {methodSelectionEnabled&&onMethodSelect&&<label data-coach-method-choice style={{display:'grid',gap:7,margin:'0 0 12px',fontSize:14}}>
       <span>{({ru:'Методика сессии (необязательно)',en:'Session method (optional)',es:'Método de sesión (opcional)'})[lang]}</span>
       <select value={selectedMethod} onChange={event=>onMethodSelect(event.target.value)}
         style={{minHeight:44,maxWidth:'100%',borderRadius:12,padding:'8px',fontSize:16}}>
         <option value="">{({ru:'Обычный диалог',en:'Standard conversation',es:'Conversación habitual'})[lang]}</option>
         {persona?.methods.map(name=><option key={name} value={COACH_METHOD_CODES[name]}>{name}</option>)}
       </select>
       <small>{({ru:'Выбор фиксируется при начале сессии. Для другой методики начните новую сессию.',en:'Your choice is locked when the session starts. Start a new session to change it.',es:'El método se fija al comenzar. Inicia otra sesión para cambiarlo.'})[lang]}</small>
     </label>}
     <MyCoachInlineProfile personaId={personaId} locale={lang} methodId={methodId}/>
     <Link className={styles.back} href={goalCoachHref('/'+lang+'/my-coach',goalTopic?.id)}>
       <ArrowLeft size={17} aria-hidden="true"/>{t.back}</Link>
   </div>
 </div>
}
