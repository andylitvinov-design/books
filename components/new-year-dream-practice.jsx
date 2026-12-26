'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import Link from 'next/link'
import {getCoachPersona,localCoachText,coachSessionHref} from '@/lib/coaching/persona-registry-public.mjs'
import {NEW_YEAR_DREAM_ID} from '@/lib/coaching/new-year-dream-session.mjs'
import {newYearDreamVoiceHref} from '@/lib/coaching/new-year-dream-entry.mjs'
import {getScenarioModule} from '@/lib/coaching/scenario-module-catalog.mjs'
import {createDreamGuidanceAudio,createDreamGuideClock} from '@/lib/coaching/new-year-dream-guidance-audio.mjs'
import {dreamLocalNextIndex,dreamLocalStopIndex,dreamLocalAnswerValid,dreamYes,dreamNo,dreamSkip,dreamSkipAck,dreamFinishText,dreamStopText,dreamOutcomeChoices,dreamReturnText} from '@/lib/coaching/new-year-dream-local.mjs'
import {createGuidedProgressStore,guidedProgressSnapshot,guidedProgressResumePlan} from '@/lib/coaching/interactive-guided-progress.mjs'
import {checkpointConfirmation} from '@/lib/coaching/coach-course-question-binding.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {useGooglePageAction} from './use-google-page-action'
import {ReikiJoinDialog} from './reiki-join-dialog'
import styles from './new-year-dream-practice.module.css'
const copy={
 ru:{mode:'Самостоятельная практика по сценарию коуча',notice:'Следуйте инструкциям и отвечайте в своём темпе. Голосовые подсказки доступны, когда готова запись. В самостоятельном режиме нет живого аудиодиалога. Ваши ответы не передаются ИИ; сохранение требует отдельного согласия.',start:'Начать практику',next:'Продолжить',quiet:'Начать тихую паузу',skipGuide:'Пропустить этот этап',stop:'Остановить практику',finish:'Завершить',stay:'Остаться ещё немного',save:'Сохранить протокол в My House',saved:'Протокол сохранён',open:'Открыть протокол',error:'Не удалось сохранить или проверить аккаунт. Ваши ответы пока остаются на этой странице.',retry:'Повторить',consent:'Разрешаю сохранить просмотренные ответы в моём кабинете.',review:'Ваши подтверждённые ответы',edit:'Изменить ответ',answer:'Ответить',skip:'Пропустить вопрос',invalid:'Уточните ответ или пропустите вопрос.',music:'Музыкальное сопровождение',musicUnavailable:'Музыка недоступна; практику можно продолжить без неё.',other:'Выбрать другого коуча',back:'К презентации коуча',ground:'Вы можете оставить глаза открытыми. Остановитесь при дискомфорте. Не выполняйте за рулём.',intro:'Сегодня можно уделить время одному желанию. Выберите то, что важно вам, и внутренний ресурс для реального шага. Не нужно добиваться особого состояния.',feel:'Как вы себя чувствуете после практики? Можно не отвечать.',noGuarantee:'Образы — метафоры, а не обещание исполнения желания.',skipped:'Пропущено',time:'Прошло',waiting:'Возвращайтесь в своём темпе.',unsaved:'Пока не сохранено. При уходе со страницы ответы будут потеряны.',signError:'Не удалось войти. Попробуйте ещё раз.',saveNone:'Нет подтверждённых ответов для сохранения.',before:'Перед практикой'},
 en:{mode:'Self-guided practice based on your coach’s scenario',notice:'Follow the instructions and answer at your own pace. Voice guidance is available when a recording is ready. The self-guided mode does not use live conversation. Your answers are not sent to AI; saving requires separate consent.',start:'Start practice',next:'Continue',quiet:'Begin quiet interval',skipGuide:'Skip this stage',stop:'Stop practice',finish:'Finish',stay:'Stay a little longer',save:'Save protocol to My House',saved:'Protocol saved',open:'Open protocol',error:'Could not save or verify your account. Your answers remain on this page for now.',retry:'Retry',consent:'I agree to save my reviewed answers to my account.',review:'Your reviewed answers',edit:'Change answer',answer:'Answer',skip:'Skip this question',invalid:'Clarify your answer or skip the question.',music:'Background music',musicUnavailable:'Music is unavailable; you can continue without it.',other:'Choose another coach',back:'Back to coach presentation',ground:'You can keep your eyes open. Stop if uncomfortable. Do not practice while driving.',intro:'Make a little time for one wish today. Choose what matters to you and an inner resource for a realistic step. There is no need to achieve a particular feeling.',feel:'How are you feeling after the practice? You can skip this.',noGuarantee:'Images are metaphors, not promises that a wish will come true.',skipped:'Skipped',time:'Elapsed',waiting:'Return at your own pace.',unsaved:'Not saved yet. Leaving this page will discard your answers.',signError:'Could not sign in. Please try again.',saveNone:'No reviewed answers to save.',before:'Before the practice'},
 es:{mode:'Práctica autónoma basada en el escenario del coach',notice:'Siga las instrucciones y responda a su ritmo. La narración está disponible cuando la grabación esté lista. Esta práctica aún no ofrece conversación en directo. Sus respuestas no se envían a la IA; guardarlas requiere un permiso aparte.',start:'Iniciar práctica',next:'Continuar',quiet:'Iniciar pausa tranquila',skipGuide:'Omitir esta etapa',stop:'Detener práctica',finish:'Terminar',stay:'Quedarme un poco más',save:'Guardar protocolo en My House',saved:'Protocolo guardado',open:'Abrir protocolo',error:'No se pudo guardar o verificar su cuenta. Sus respuestas siguen en esta página por ahora.',retry:'Reintentar',consent:'Acepto guardar mis respuestas revisadas en mi cuenta.',review:'Sus respuestas revisadas',edit:'Cambiar respuesta',answer:'Responder',skip:'Omitir la pregunta',invalid:'Aclare su respuesta u omita la pregunta.',music:'Música ambiental',musicUnavailable:'La música no está disponible; puede continuar sin ella.',other:'Elegir otro coach',back:'Volver a la presentación',ground:'Puede mantener los ojos abiertos. Deténgase si siente malestar. No practique mientras conduce.',intro:'Dedique un poco de tiempo a un deseo. Elija lo que le importa y un recurso interior para un paso realista. No necesita alcanzar un estado particular.',feel:'¿Cómo se siente después de la práctica? Puede omitir la respuesta.',noGuarantee:'Las imágenes son metáforas, no promesas de que un deseo se cumplirá.',skipped:'Omitido',time:'Transcurrido',waiting:'Regrese a su ritmo.',unsaved:'Aún no se ha guardado. Salir de la página descartará las respuestas.',signError:'No se pudo iniciar sesión. Inténtelo otra vez.',saveNone:'No hay respuestas revisadas para guardar.',before:'Antes de la práctica'}
}
const liveChoice={
 ru:{label:'Начать с коучем через микрофон',scope:'Живой диалог в Gemini Free доступен только при разрешённом голосовом доступе. Используйте общий или вымышленный пример: не называйте личное желание или другие личные данные.',local:'Пройти самостоятельно, без микрофона'},
 en:{label:'Start a live microphone session',scope:'Gemini Free conversation requires voice access. Use a general or fictional example; do not share your real wish or any personal information.',local:'Continue on your own, without a microphone'}
}
const clock=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
const a=content=>({role:'assistant',content,mode:'offline'})
const u=content=>({role:'user',content})
const progressCopy={
 ru:{removeError:'Не удалось удалить локальный черновик. Повторите удаление.',conflict:'Эта практика изменена в другой вкладке. Обновите страницу и выберите актуальное продолжение; этот ответ не перезаписан.',hello:'Здравствуйте, я',attune:'Сначала устройтесь удобно и заметьте, как вы себя чувствуете сейчас. Можно не торопиться, отвечать коротко и пропускать вопросы.',remember:'Сохранять ход практики на этом устройстве для продолжения.',local:'Это отдельное согласие на зашифрованный черновик в этом браузере. Финальный протокол сохраняется в My House только по вашему запросу.',pending:'Сохраняем ход практики…',saved:'Ход практики сохранён на этом устройстве.',error:'Не удалось сохранить ход практики на этом устройстве. Оставьте страницу открытой или повторите сохранение.',resume:'У вас есть сохранённая практика',resumeNote:'Продолжим с того места, где остановились, или начнём заново?',continue:'Продолжить практику',restart:'Начать заново',renew:'После перерыва снова подтвердите готовность. Сначала коротко вернёмся к опоре, затем продолжим с вашего шага.',leave:'Ответы ещё не сохранены на этом устройстве. Уйти со страницы и потерять несохранённые изменения?',voiceRetry:'Повторить загрузку голоса',withoutVoice:'Продолжить без голоса',opening:'Знакомство и настройка'},
 en:{removeError:'Could not remove the local draft. Retry removing it.',conflict:'This practice changed in another tab. Reload and choose the current saved practice; your answer has not overwritten it.',hello:'Hello, I’m',attune:'First settle comfortably and notice how you feel right now. Take your time, give short answers and skip any question you prefer.',remember:'Save my progress on this device so I can continue.',local:'This separately allows an encrypted draft in this browser. The final protocol is saved to My House only when you request it.',pending:'Saving your progress…',saved:'Your progress is saved on this device.',error:'Could not save progress on this device. Keep this page open or retry saving.',resume:'You have a saved practice',resumeNote:'Would you like to continue where you left off or start again?',continue:'Continue practice',restart:'Start again',renew:'After a break, please confirm that you are ready. We will briefly find support again, then return to your step.',leave:'Your answers are not yet saved on this device. Leave this page and lose the unsaved changes?',voiceRetry:'Retry coach narration',withoutVoice:'Continue without voice',opening:'Welcome and settling in'},
 es:{removeError:'No se pudo eliminar el borrador local. Vuelva a intentarlo.',conflict:'La práctica cambió en otra pestaña. Recargue y elija la versión guardada; su respuesta no la ha reemplazado.',hello:'Hola, soy',attune:'Primero póngase cómodo y note cómo se siente ahora. Tómese su tiempo, responda brevemente y omita las preguntas que prefiera.',remember:'Guardar mi progreso en este dispositivo para continuar.',local:'Este permiso aparte permite un borrador cifrado en este navegador. El protocolo final solo se guarda en My House cuando usted lo solicita.',pending:'Guardando su progreso…',saved:'El progreso está guardado en este dispositivo.',error:'No se pudo guardar el progreso en este dispositivo. Mantenga la página abierta o vuelva a intentarlo.',resume:'Tiene una práctica guardada',resumeNote:'¿Desea continuar desde donde quedó o comenzar de nuevo?',continue:'Continuar la práctica',restart:'Comenzar de nuevo',renew:'Tras la pausa, confirme que desea continuar. Primero volveremos a sentir el apoyo y luego retomaremos su paso.',leave:'Sus respuestas aún no están guardadas en este dispositivo. ¿Salir y perder los cambios no guardados?',voiceRetry:'Reintentar la narración',withoutVoice:'Continuar sin voz',opening:'Bienvenida y preparación'}
}
export default function InteractiveGuidedPractice({locale='en',coachId='mira',scenarioId='new-year-dream-session'}){
 const definition=getScenarioModule(scenarioId)
 if(!definition)throw Error('SCENARIO_MODULE_INVALID')
 const lang=copy[locale]?locale:'en',t=copy[lang],p=progressCopy[lang],card=definition.card(lang),music=definition.music
 const liveHref=scenarioId===NEW_YEAR_DREAM_ID?newYearDreamVoiceHref(lang,coachId):null
 const live=liveHref?liveChoice[lang]:null
 const scenario=useMemo(()=>definition.scenario(lang),[definition,lang]),steps=useMemo(()=>definition.flow.steps(lang),[definition,lang])
 const fields=useMemo(()=>definition.blueprint(lang).checkpoints,[definition,lang])
 const persona=getCoachPersona(coachId),name=localCoachText(persona?.name,lang),approach=localCoachText(persona?.approach,lang)
 const welcomeText=p.hello+' '+name+'.',introText=definition.intro?.[lang]??card.description
 const progressScope=useMemo(()=>({scenarioId,release:definition.release,personaId:coachId,locale:lang}),[scenarioId,definition.release,coachId,lang])
 const [ready,setReady]=useState(false)
 const [index,setIndex]=useState(-1),[owner,setOwner]=useState(null),[turns,setTurns]=useState([]),[input,setInput]=useState(''),[candidate,setCandidate]=useState(null)
 const [welcome,setWelcome]=useState(false),[recovery,setRecovery]=useState(null),[recoveryBusy,setRecoveryBusy]=useState(false),[rememberProgress,setRememberProgress]=useState(false),[progressStatus,setProgressStatus]=useState('idle')
 const [consent,setConsent]=useState(false),[stopped,setStopped]=useState(false),[elapsed,setElapsed]=useState(0),[guideStarted,setGuideStarted]=useState(false),[quietRemaining,setQuietRemaining]=useState(0)
 const [musicEnabled,setMusicEnabled]=useState(false),[musicUnavailable,setMusicUnavailable]=useState(false),[notice,setNotice]=useState(''),[finishNo,setFinishNo]=useState(false)
 const trackAvailable=steps.some(s=>s.kind==='guide'&&Boolean(definition.audio.track(lang,coachId,s.stage)))
 const musicCopy=lang==='ru'?{title:'That Zen Moment',note:'Мягкая медитативная музыка. Доступна после прослушивания и одобрения записи владельцем библиотеки.',withMusic:'Да, начать с музыкой',without:'Да, без музыки',source:'Запись и авторство',toggle:'Музыкальное сопровождение',checking:'Проверяем доступность музыки…',unavailable:'Одобренная запись пока недоступна.'}:lang==='es'?{title:'That Zen Moment',note:'Música suave de meditación, disponible tras la aprobación de la grabación.',withMusic:'Sí, comenzar con música',without:'Sí, sin música',source:'Grabación y autoría',toggle:'Acompañamiento musical',checking:'Comprobando la música…',unavailable:'La grabación aprobada aún no está disponible.'}:{title:'That Zen Moment',note:'Gentle meditation music, available after the recording has been listened to and approved.',withMusic:'Yes, begin with music',without:'Yes, without music',source:'Recording and attribution',toggle:'Music accompaniment',checking:'Checking music availability…',unavailable:'The approved recording is not available yet.'}
 const [musicAdmission,setMusicAdmission]=useState(music?'checking':'unavailable')
 const [voiceEnabled,setVoiceEnabled]=useState(trackAvailable),[voiceStatus,setVoiceStatus]=useState('idle')
 const voiceCopy=lang==='ru'?{label:'Озвучивание медитации голосом коуча',loading:'Готовим голос коуча…',playing:'Коуч ведёт медитацию',unavailable:'Голос сейчас недоступен. Можно продолжить с текстом или повторить загрузку.',note:'Голос озвучивает только общие инструкции. Ваши ответы и желание не используются для озвучивания.'}:lang==='es'?{label:'Narración de la meditación',loading:'Preparando la voz…',playing:'El coach guía la meditación',unavailable:'La voz no está disponible. Puede continuar con el texto o reintentar la carga.',note:'La voz lee solo instrucciones generales. Sus respuestas no se utilizan para la narración.'}:{label:'Coach meditation narration',loading:'Preparing your coach’s voice…',playing:'Your coach is guiding the meditation',unavailable:'Voice guidance is unavailable. Continue with text or retry loading.',note:'The voice reads general instructions only. Your answers and wish are not used for narration.'}
 const [completed,setCompleted]=useState(false),[storageConsent,setStorageConsent]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[saveError,setSaveError]=useState(false)
 const state=useRef({id:null,startedAt:null,start:0}),guidanceAudio=useRef(null),guideTiming=useRef(null),musicPreference=useRef(false),voicePreference=useRef(trackAvailable),snapshot=useRef(null),mounted=useRef(true),busySave=useRef(false)
 const progressStore=useRef(null),resumeAfterGround=useRef(null),pendingRecoveredAnswer=useRef(null),latestProgress=useRef(null),pendingProgressRemoval=useRef(null)
 const step=steps[index],running=index>=0&&!completed
 const hasUnsavedWork=turns.some(turn=>turn.role==='user')||Boolean(input.trim())||candidate!==null
 const musicConsentStep=running&&step?.field?.kind==='consent'
 useEffect(()=>{
  if(!musicConsentStep||!music)return
  const controller=new AbortController();let current=true
  setMusicAdmission('checking')
  void music.find({signal:controller.signal}).then(row=>{if(current)setMusicAdmission(row?'available':'unavailable')},()=>{if(current)setMusicAdmission('unavailable')})
  return()=>{current=false;controller.abort()}
 },[musicConsentStep,music])
 const gate=useGooglePageAction({locale:lang,continuation:'my-coach-action',kind:'program',onAuthorized:async action=>{
  if(action.coachId!==coachId||state.current.id)return
  const profile=await appFetch('bootstrap?view=portrait')
  if(!mounted.current||state.current.id||!profile?.account?.id)throw Error('ACCOUNT_REQUIRED')
  setOwner(profile.account.id)
  const store=createGuidedProgressStore({ownerId:profile.account.id,scope:progressScope,notify:status=>{if(mounted.current)setProgressStatus(status)}})
  progressStore.current=store
  try{
   const prior=await store.read()
   if(!mounted.current){store.close();return}
   if(prior){setRecovery(prior);return}
  }catch{if(mounted.current)setProgressStatus('error')}
  if(mounted.current)startNewPractice()
 }})
 function startNewPractice(){
  state.current={id:crypto.randomUUID(),startedAt:new Date().toISOString(),start:performance.now()}
  snapshot.current=null;resumeAfterGround.current=null;pendingRecoveredAnswer.current=null
  setRecovery(null);setTurns([a(welcomeText),...(approach?[a(approach)]:[]),a(introText),a(p.attune)])
  setWelcome(true);setIndex(0);setConsent(false);setStopped(false);setCompleted(false);setElapsed(0)
 }
 async function continuePractice(restart=false){
  if(!recovery||!owner||recoveryBusy)return
  setRecoveryBusy(true);setNotice('')
  const expected=progressStore.current
  try{
   const profile=await appFetch('bootstrap?view=portrait',undefined,'GET',{accountId:owner})
   if(!mounted.current||progressStore.current!==expected)return
   if(profile?.account?.id!==owner)throw Object.assign(Error('ACCOUNT_CHANGED'),{code:'ACCOUNT_CHANGED'})
   if(restart){
    expected?.setConsent(false);setRememberProgress(false);setProgressStatus('idle')
    startNewPractice();return
   }
   const plan=guidedProgressResumePlan(recovery,progressScope)
  releaseMusic();resetField()
  state.current={id:recovery.id,startedAt:recovery.startedAt,start:performance.now()-recovery.elapsedSeconds*1000}
  resumeAfterGround.current=plan.resumeAfterGround
  pendingRecoveredAnswer.current=plan.resumeAfterGround===null?null:{stepId:recovery.stepId,input:recovery.input,candidate:recovery.candidate}
  setTurns(recovery.turns);setIndex(plan.index);setWelcome(plan.welcome);setElapsed(recovery.elapsedSeconds)
  setConsent(false);setStopped(recovery.stopped);setRememberProgress(true);progressStore.current?.setConsent(true)
  musicPreference.current=false;setMusicEnabled(false)
  if(plan.resumeAfterGround===null){setInput(recovery.input);setCandidate(recovery.candidate)}
  if(recovery.completedAt){
   snapshot.current=definition.flow.protocol({id:recovery.id,personaId:coachId,locale:lang,startedAt:recovery.startedAt,completedAt:recovery.completedAt,durationSeconds:recovery.elapsedSeconds,turns:recovery.turns})
   setCompleted(true)
  }
  setRecovery(null)
  }catch(error){
   if(!mounted.current)return
   setNotice(t.signError)
   if(error?.code==='ACCOUNT_CHANGED'||[401,403,409].includes(error?.status)){
    expected?.close();progressStore.current=null;setOwner(null);setRecovery(null)
    state.current={id:null,startedAt:null,start:0};setIndex(-1);setTurns([]);setInput('');setCandidate(null);setRememberProgress(false)
   }
  }finally{if(mounted.current)setRecoveryBusy(false)}
 }
 function removeLocalProgress(id){
  pendingProgressRemoval.current=id
  void progressStore.current?.clear(id).then(()=>{pendingProgressRemoval.current=null;if(mounted.current)setProgressStatus('idle')},()=>{if(mounted.current)setProgressStatus('removeError')})
 }
 function toggleProgress(value){
  setRememberProgress(value);progressStore.current?.setConsent(value)
  if(!value&&state.current.id)removeLocalProgress(state.current.id)
 }
 const releaseMusic=()=>{guidanceAudio.current?.dispose();guidanceAudio.current=null}
 function resetQuiet(){guideTiming.current=null;setGuideStarted(false);setQuietRemaining(0);setVoiceStatus('idle')}
 function updateNarration(status){
  if(!mounted.current||!guideTiming.current)return
  const timing=guideTiming.current.observe(status,performance.now())
  setVoiceStatus(timing.phase);setQuietRemaining(timing.remaining)
  // One unavailable cue must not cause another long automatic wait at every
  // subsequent stage. A deliberate retry remains available in the same voice.
  if(status==='unavailable'){voicePreference.current=false;setVoiceEnabled(false)}
 }
 function getGuidanceAudio(){
  if(!guidanceAudio.current)guidanceAudio.current=createDreamGuidanceAudio({
   sessionId:state.current.id,release:definition.release,enabled:musicPreference.current,createMusic:music?.create??(()=>null),isGuideStage:definition.guideStage,
   narrationEnabled:voicePreference.current,narrationTrack:guide=>definition.audio.track(lang,coachId,guide.stage),
   onNarrationStatus:updateNarration,
   createContext:()=>{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('NO_AUDIO');return new Audio()},
   visible:()=>mounted.current&&document.visibilityState==='visible',
   onUnavailable:()=>{if(mounted.current)setMusicUnavailable(true)},
   onInterrupted:()=>{if(mounted.current)resetQuiet()}
  })
  return guidanceAudio.current
 }
 function beginGuide(next,permission){
  if(!state.current.id||next?.kind!=='guide'||permission!==true||document.visibilityState!=='visible'||guideTiming.current)return
  const expectsVoice=trackAvailable&&voicePreference.current
  guideTiming.current=createDreamGuideClock(next.seconds,{startedAt:performance.now(),expectsVoice})
  setGuideStarted(true);setVoiceStatus(expectsVoice?'loading':'idle');setQuietRemaining(next.seconds)
  if(musicPreference.current)setMusicUnavailable(false)
  const audio=getGuidanceAudio();void audio.setNarrationEnabled(voicePreference.current);void audio.enter(next,permission)
 }
 function resetField(){setInput('');setCandidate(null);setNotice('');resetQuiet();setFinishNo(false)}
 function advance(added=[],permission=consent,stopFlag=stopped){
  setTurns(previous=>[...previous,...added])
  let nextIndex=dreamLocalNextIndex(steps,index,permission,stopFlag)
  if(step?.kind==='guide'&&step.stage==='ground'&&resumeAfterGround.current!==null&&permission&&!stopFlag){
   nextIndex=Math.max(nextIndex,resumeAfterGround.current);resumeAfterGround.current=null
  }
  const next=steps[nextIndex]
  resetField();guidanceAudio.current?.leave(next,permission&&!stopFlag)
  setIndex(nextIndex)
  if(pendingRecoveredAnswer.current?.stepId===next?.id){setInput(pendingRecoveredAnswer.current.input);setCandidate(pendingRecoveredAnswer.current.candidate);pendingRecoveredAnswer.current=null}
  // Every confirmed entry into guidance is a real user gesture. Start the
  // soundtrack and optional quiet interval immediately, not on a second click.
  if(!stopFlag&&next?.kind==='guide'&&permission===true)beginGuide(next,permission)
 }
 function stopPractice(){
  if(!running)return
  resetField();releaseMusic()
  setTurns(previous=>previous.at(-1)?.role==='user'&&previous.at(-1)?.content===dreamStopText(lang)?previous:[...previous,u(dreamStopText(lang))]);setStopped(true);setConsent(false)
  resumeAfterGround.current=null;pendingRecoveredAnswer.current=null;setWelcome(false)
  // An explicit stop is never blocked by a timer or unanswered fields.
  setIndex(dreamLocalStopIndex(steps,index))
 }
 useEffect(()=>{
  mounted.current=true;setReady(true)
  return()=>{mounted.current=false;releaseMusic();const store=progressStore.current;void store?.flush().finally(()=>store.close())}
 },[])
 useEffect(()=>{
  if(!owner||!state.current.id||recovery||!rememberProgress||saved)return
  try{
   // During renewed consent/grounding keep the original pending destination
   // and unconfirmed input durable, including across a second refresh.
   const pending=resumeAfterGround.current!==null?pendingRecoveredAnswer.current:null
   const value=guidedProgressSnapshot(progressScope,{id:state.current.id,startedAt:state.current.startedAt,updatedAt:new Date().toISOString(),elapsedSeconds:completed?snapshot.current.durationSeconds:Math.min(7200,Math.floor(Math.max(0,performance.now()-state.current.start)/1000)),stepId:pending?.stepId??(welcome?'welcome':steps[index]?.id),turns,input:pending?.input??input,candidate:pending?.candidate??candidate,stopped,completedAt:completed?snapshot.current.completedAt:null})
   latestProgress.current=value;void progressStore.current?.save(value).catch(()=>{})
  }catch{setProgressStatus('error')}
 },[owner,recovery,rememberProgress,saved,progressScope,index,steps,turns,input,candidate,stopped,completed,welcome])
 useEffect(()=>{
  if(saved||!hasUnsavedWork||rememberProgress&&progressStatus==='saved')return
  const warn=event=>{event.preventDefault();event.returnValue=''}
  window.addEventListener('beforeunload',warn)
  return()=>window.removeEventListener('beforeunload',warn)
 },[saved,hasUnsavedWork,rememberProgress,progressStatus])
 useEffect(()=>{
  if(!running)return
  const tick=()=>{
   const now=performance.now();setElapsed(Math.floor(Math.max(0,now-state.current.start)/1000))
   const timing=guideTiming.current?.snapshot(now)
   if(!timing)return
   if(timing.loadingExpired){guidanceAudio.current?.cancelNarrationLoad();updateNarration('unavailable');return}
   setQuietRemaining(timing.remaining)
  }
  tick()
  const interval=setInterval(tick,250)
  return()=>clearInterval(interval)
 },[running])
 useEffect(()=>{
  if(!running)return
  const park=()=>{resetQuiet();guidanceAudio.current?.park()}
  const visibility=()=>{if(document.visibilityState==='hidden')park()}
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',park)
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',park)}
 },[running])
 // Questions are silent; the timer only ends an interval, never advances the scenario.
 useEffect(()=>{
  if(running&&step?.kind==='guide'&&guideStarted&&quietRemaining===0&&voiceStatus!=='playing'&&voiceStatus!=='loading')guidanceAudio.current?.silence()
 },[running,step?.kind,guideStarted,quietRemaining,voiceStatus])
 function beginQuiet(){
  if(running&&step?.kind==='guide'&&consent&&!stopped&&!guideStarted)beginGuide(step,consent)
 }
 function toggleMusic(value){
  musicPreference.current=value;setMusicEnabled(value)
  if(value)setMusicUnavailable(false)
  if(guidanceAudio.current)void guidanceAudio.current.setEnabled(value)
  else if(value&&running&&step?.kind==='guide'&&consent&&!stopped&&guideStarted&&quietRemaining>0)void getGuidanceAudio().enter(step,consent)
 }
 function toggleVoice(value){
  if(value&&voiceStatus==='unavailable'){retryVoice();return}
  voicePreference.current=value;setVoiceEnabled(value)
  const timing=guideTiming.current?.snapshot(performance.now())
  if(timing){
   if(!value)updateNarration('idle')
   else if(timing.remaining>0&&!timing.busy)updateNarration('loading')
  }
  if(guidanceAudio.current)void guidanceAudio.current.setNarrationEnabled(value)
 }
 function retryVoice(){
  // Reset a failed attempt explicitly; no substitute voice or automatic loop.
  guidanceAudio.current?.silence();resetQuiet()
  voicePreference.current=true;setVoiceEnabled(true)
  beginGuide(step,consent)
 }
 function chooseConsent(value,withMusic=false){
  if(step?.field?.kind!=='consent')return
  const yes=value===dreamYes(lang)
  if(!yes){resumeAfterGround.current=null;pendingRecoveredAnswer.current=null}
  musicPreference.current=yes&&withMusic===true&&musicAdmission==='available';setMusicEnabled(musicPreference.current)
  setConsent(yes)
  advance([a(step.field.question),u(value)],yes)
 }
 function chooseAnswer(value){
  const answer=value.trim()
  if(!step?.field||!dreamLocalAnswerValid(step.field,answer,lang)){setNotice(t.invalid);return}
  setCandidate(answer);setNotice('')
 }
 function confirmAnswer(){
  if(candidate===null||!step?.field)return
  const q=step.field.question
  advance([a(q),u(candidate),a(checkpointConfirmation(q,candidate,lang)),u(dreamYes(lang))])
 }
 function skipField(){
  if(!step?.field)return
  advance([a(step.field.question),u(dreamSkip(lang)),a(dreamSkipAck(lang))])
  setNotice(dreamSkipAck(lang))
 }
 function finish(){
  if(step?.kind!=='finish'||completed)return
  resetQuiet();releaseMusic()
  const final=[...turns,a(step.text),u(dreamYes(lang)),a(dreamFinishText(lang))]
  const now=new Date().toISOString()
  snapshot.current=definition.flow.protocol({id:state.current.id,personaId:coachId,locale:lang,startedAt:state.current.startedAt,completedAt:now,durationSeconds:Math.min(7200,Math.floor((performance.now()-state.current.start)/1000)),turns:final})
  setTurns(final);setCompleted(true)
 }
 async function save(){
  if(busySave.current||saved||!snapshot.current||!owner||!storageConsent)return
  busySave.current=true;setSaving(true);setSaveError(false)
  try{
   const result=await appFetch('my-coach/protocol',{action:'save',consent:true,protocol:snapshot.current},'POST',{accountId:owner})
   if(result?.saved!==true||result.id!==snapshot.current.id)throw Error('SAVE_NOT_ACKNOWLEDGED')
   if(mounted.current)setSaved(true)
   progressStore.current?.setConsent(false)
   await progressStore.current?.clear(snapshot.current.id).catch(()=>{})
  }catch{if(mounted.current)setSaveError(true)}
  finally{busySave.current=false;if(mounted.current)setSaving(false)}
 }
 const reviewed=definition.flow.derive(turns,lang)?.events||[]
 const stage=scenario.stages.find(s=>s.id===step?.stage)
 const hasAnswers=reviewed.some(e=>e.status==='confirmed'&&e.fieldId!=='practice_consent')
 function confirmLeave(event){if(!saved&&hasUnsavedWork&&(!rememberProgress||progressStatus!=='saved')&&!window.confirm(p.leave))event.preventDefault()}
 return <main className={styles.shell} data-interactive-guided-practice={scenarioId} data-new-year-dream-practice={scenarioId==='new-year-dream-session'?true:undefined} data-dream-release={definition.release}>
  <header className={styles.header}><span>MY COACH · {card.duration} · {card.price}</span><h1>{card.title}</h1><p>{name} · {t.mode}</p></header>
  {recovery?<section className={styles.panel} data-guided-recovery><h2>{p.resume}</h2><p>{p.resumeNote}</p><p>{t.time} {clock(recovery.elapsedSeconds)}</p><button type="button" className={styles.primary} disabled={recoveryBusy} onClick={()=>void continuePractice()}>{p.continue}</button><button type="button" className={styles.secondary} disabled={recoveryBusy} onClick={()=>void continuePractice(true)}>{p.restart}</button>{notice&&<p role="alert">{notice}</p>}</section>:index<0?<section className={styles.panel}><p>{card.description}</p>
   {live&&<><Link className={styles.primary} href={liveHref} prefetch={false} data-new-year-live-voice>{live.label}</Link><p>{live.scope}</p></>}
   <p>{t.notice}</p><p>{t.ground} {t.noGuarantee}</p>
   <button type="button" className={live?styles.secondary:styles.primary} disabled={!ready||gate.busy} onClick={()=>void gate.begin({coachId})}>{live?live.local:t.start}</button>
   {gate.error&&!gate.open&&<p role="alert">{t.signError}</p>}
   {notice&&<p role="alert">{notice}</p>}
   {gate.open&&<ReikiJoinDialog mode="coach" locale={lang} busy={gate.busy} error={gate.error?t.signError:''} onGoogle={()=>void gate.signIn()} onDismiss={gate.dismiss}/>}
  </section>:completed?<section className={styles.panel} data-dream-completion>
   <h2>{dreamFinishText(lang)}</h2><p>{t.review}</p>
   <dl className={styles.review}>{fields.map(f=>{const e=reviewed.findLast(v=>v.fieldId===f.id);return e?<div key={f.id}><dt>{f.label}</dt><dd>{e.status==='confirmed'?e.quote:t.skipped}</dd></div>:null})}</dl>
   {!saved&&hasAnswers&&<><label className={styles.check}><input type="checkbox" checked={storageConsent} disabled={saving} onChange={e=>setStorageConsent(e.target.checked)}/>{t.consent}</label><button type="button" className={styles.primary} disabled={!storageConsent||saving} onClick={()=>void save()}>{t.save}</button>{!rememberProgress&&<p>{t.unsaved}</p>}</>}
   {!hasAnswers&&<p>{t.saveNone}</p>}
   {saveError&&<p role="alert">{t.error}</p>}
   {saved&&<><p role="status">{t.saved}</p><Link className={styles.primary} href={'/'+lang+'/app/protocols/'+state.current.id}>{t.open}</Link></>}
  </section>:welcome?<section className={styles.panel} data-guided-welcome><h2>{welcomeText}</h2>{approach&&<p>{approach}</p>}<p>{introText}</p><p>{p.attune}</p><button type="button" className={styles.primary} onClick={()=>setWelcome(false)}>{t.next}</button></section>:<section className={styles.panel} data-dream-stage={step?.stage} data-dream-step={step?.id}>
   <div className={styles.progress}><span>{stage?.title}</span><span>{t.time} {clock(elapsed)} / {clock(definition.time.target)}</span></div>
   <progress max={steps.length} value={Math.max(0,index)} aria-label={stage?.title}/>
   {step?.kind==='guide'?<>
    <h2>{stage?.title}</h2><p>{step.text}</p>
    {step.stage==='archetype'&&scenario.archetypes?.length>0&&<p className={styles.examples}>{scenario.archetypes.map(x=>x.label+' — '+x.quality).join(' · ')}</p>}
    {music&&<><label className={styles.check}><input type="checkbox" checked={musicEnabled} disabled={musicAdmission!=='available'} onChange={e=>toggleMusic(e.target.checked)}/>{musicCopy.toggle}</label><p className={styles.examples}>{musicCopy.note}</p></>}
    {trackAvailable?<label className={styles.check}><input type="checkbox" checked={voiceEnabled} onChange={e=>toggleVoice(e.target.checked)}/>{voiceCopy.label}</label>:<p>{voiceCopy.unavailable}</p>}
    {voiceStatus!=='idle'&&<p role="status">{voiceCopy[voiceStatus]}</p>}
    {voiceStatus==='loading'&&<button type="button" className={styles.secondary} onClick={()=>toggleVoice(false)}>{p.withoutVoice}</button>}
    {voiceStatus==='unavailable'&&<button type="button" className={styles.secondary} onClick={retryVoice}>{p.voiceRetry}</button>}
    {musicUnavailable&&<p role="status">{t.musicUnavailable}</p>}
    {!guideStarted?<button type="button" className={styles.primary} onClick={beginQuiet}>{t.quiet}</button>:<><p role="timer" className={styles.timer}>{clock(quietRemaining)}</p><button type="button" className={styles.primary} disabled={quietRemaining>0||voiceStatus==='playing'||voiceStatus==='loading'} onClick={()=>advance([a(step.text)])}>{t.next}</button></>}
    <button type="button" className={styles.secondary} onClick={()=>advance([])}>{t.skipGuide}</button>
   </>:step?.kind==='return'?<>
    <h2>{stage?.title}</h2><p>{dreamReturnText(lang)}</p><button type="button" className={styles.primary} onClick={()=>{releaseMusic();advance([a(step.text)])}}>{t.next}</button>
   </>:step?.kind==='finish'?<>
    <h2>{step.text}</h2><button type="button" className={styles.primary} onClick={finish}>{dreamYes(lang)} · {t.finish}</button><button type="button" className={styles.secondary} onClick={()=>{if(!finishNo){setTurns(previous=>[...previous,a(step.text),u(dreamNo(lang)),a(t.waiting)]);setFinishNo(true)}}}>{dreamNo(lang)} · {t.stay}</button>{finishNo&&<p role="status">{t.waiting}</p>}
   </>:step?.field?<>
    <h2>{step.field.question}</h2>{step.field.kind==='consent'&&resumeAfterGround.current!==null&&<p>{p.renew}</p>}
    {step.field.kind==='consent'?<><p>{t.ground}</p>{music&&<><p><strong>{music.track.title}</strong></p><p className={styles.examples}>{music.track.performer}. {musicCopy.note} <a href={music.track.sourcePage} target="_blank" rel="noreferrer">{musicCopy.source}</a> · <a href={music.track.licenseUrl} target="_blank" rel="noreferrer">{music.track.license}</a></p></>}{trackAvailable?<label className={styles.check}><input type="checkbox" checked={voiceEnabled} onChange={e=>toggleVoice(e.target.checked)}/>{voiceCopy.label}</label>:<p>{voiceCopy.unavailable}</p>}<p>{voiceCopy.note}</p>{music&&musicAdmission!=='available'&&<p role="status">{musicAdmission==='checking'?musicCopy.checking:musicCopy.unavailable}</p>}{musicAdmission==='available'&&<button type="button" className={styles.primary} onClick={()=>chooseConsent(dreamYes(lang),true)}>{musicCopy.withMusic}</button>}<button type="button" className={musicAdmission==='available'?styles.secondary:styles.primary} data-dream-consent-without-music onClick={()=>chooseConsent(dreamYes(lang),false)}>{music?musicCopy.without:dreamYes(lang)+' · '+t.start}</button><button type="button" className={styles.secondary} onClick={()=>chooseConsent(dreamNo(lang))}>{dreamNo(lang)}</button></>:candidate!==null?<>
     <p>{checkpointConfirmation(step.field.question,candidate,lang)}</p><button type="button" className={styles.primary} onClick={confirmAnswer}>{dreamYes(lang)}</button><button type="button" className={styles.secondary} onClick={()=>{setInput(candidate);setCandidate(null)}}>{t.edit}</button>
    </>:<>
     {step.field.kind==='rating'?<div className={styles.ratings}>{Array.from({length:11},(_,i)=><button key={i} type="button" className={styles.secondary} onClick={()=>chooseAnswer(String(i))}>{i}</button>)}</div>:step.field.id==='practice_status'?<div className={styles.choices}>{dreamOutcomeChoices(lang,{stopped,consent,review:reviewed}).map(value=><button key={value} type="button" className={styles.secondary} onClick={()=>chooseAnswer(value)}>{value}</button>)}</div>:<form onSubmit={e=>{e.preventDefault();chooseAnswer(input)}}><textarea aria-label={step.field.label} maxLength={1200} rows={4} value={input} onChange={e=>setInput(e.target.value)}/><button className={styles.primary} type="submit" disabled={!input.trim()}>{t.answer}</button></form>}
     <button type="button" className={styles.secondary} onClick={skipField}>{t.skip}</button>
    </>}
   </>:null}
   {notice&&<p role="status">{notice}</p>}
   {step?.kind!=='finish'&&<button type="button" className={styles.stop} onClick={stopPractice}>{t.stop}</button>}
   {elapsed>=definition.time.closureBy&&step?.kind!=='finish'&&<p role="status">{t.waiting}</p>}
  </section>}
  {owner&&state.current.id&&!recovery&&!saved&&<section className={styles.panel} data-guided-progress><label className={styles.check}><input type="checkbox" checked={rememberProgress} disabled={progressStatus==='removeError'} onChange={e=>toggleProgress(e.target.checked)}/>{p.remember}</label><p className={styles.examples}>{p.local}</p>{progressStatus!=='idle'&&<p role="status">{p[progressStatus]}</p>}{progressStatus==='error'&&rememberProgress&&latestProgress.current&&<button type="button" className={styles.secondary} onClick={()=>void progressStore.current?.save(latestProgress.current).catch(()=>{})}>{t.retry}</button>}{progressStatus==='removeError'&&pendingProgressRemoval.current&&<button type="button" className={styles.secondary} onClick={()=>removeLocalProgress(pendingProgressRemoval.current)}>{t.retry}</button>}</section>}
  <footer className={styles.footer}><Link href={coachSessionHref(lang,coachId)} onClick={confirmLeave}>{t.back}</Link><Link href={'/'+lang+'/my-coach'} onClick={confirmLeave}>{t.other}</Link></footer>
 </main>
}
