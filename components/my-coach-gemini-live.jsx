'use client'
import {createNativeTurnTiming} from '@/lib/coaching/native-turn-timing.mjs'
import {primeCoachCapture} from '@/lib/coaching/coach-capture-worklet.mjs'
import {readCoachBackgroundAccent} from '@/lib/coaching/coach-background-director.mjs'
import {suspectSpokenLanguage} from '@/lib/coaching/coach-speech-evidence.mjs'
import {isCoachBargeEcho,isCoachPlaybackPhrase} from '@/lib/personal-coaching/coach-barge-in.mjs'
import {ordinaryIdleParkedTurn,discardOrdinaryIdleParkedFrame} from '@/lib/coaching/ordinary-parked-turn.mjs'
import {waitForParkedProviderTurn} from '@/lib/coaching/native-parked-turn.mjs'
import {GeminiLiveSpeakerGuard} from '@/lib/coaching/gemini-live-echo.mjs'
import {NativeDuplexCapture} from '@/lib/coaching/native-duplex-capture.mjs'
import {isExplicitReflectionRequest} from '@/lib/coaching/coach-dialogue-clarification.mjs'
import {advanceCoachConversationNeeds} from '@/lib/coaching/coach-conversation-needs.mjs'
import {canRetryDirectResume} from '@/lib/coaching/native-practice-resume.mjs'
import {createCoachScreenWakeLock,coachScreenNeedsWake} from '@/lib/coaching/coach-screen-wake-lock.mjs'
import {clarityCourseDay} from '@/lib/coaching/clarity-course.mjs'
import {scheduleCoachingAllowanceNotices} from '@/lib/coaching/coaching-allowance-live.mjs'
import {coachingAllowanceNoticeText} from '@/lib/coaching/coaching-allowance-presentation.mjs'
import {courseRelayRecoveryFields} from '@/lib/coaching/clarity-relay-recovery-client.mjs'
import {connectClarityBrowserRelay} from '@/lib/coaching/clarity-relay-client.mjs'
import {ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/coach-program-mode.mjs'
import {connectAntiStressBrowserRelay} from '@/lib/coaching/anti-stress-relay-client.mjs'

import {waitForCoachRelayPlayback} from '@/lib/coaching/coach-relay-playback-drain.mjs'
import {connectSmartStartRelay} from '@/lib/coaching/smart-start-browser-relay.mjs'
import {tarotLiveRelayCanSend} from '@/lib/coaching/coach-tarot-live-picker.mjs'
import {captureAfterCoachVoiceAdmission} from '@/lib/coaching/native-voice-window.mjs'
import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {beginPrivateCoachSalutation} from '@/lib/coaching/coach-private-greeting.mjs'
import {coachExplicitRecall} from '@/lib/coaching/coach-private-recall.mjs'
import {coachCharacterObservedIds} from '@/lib/coaching/coach-character-signature.mjs'
import SimliDialoguePilot from './simli-dialogue-pilot'
import {blocksSyntheticCoachAvatar} from '@/lib/coaching/simli-speech-relay.mjs'
import {createSpeechReviewBuffer,createSpeechReviewQueue,requestSpeechReview} from '@/lib/coaching/coach-speech-review.mjs'
import {Mic,Play,Volume2,LoaderCircle} from 'lucide-react'
import styles from './my-coach-speech-loop.module.css'
import {
  prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,
  restoreCoachIos27LiveDuplex,refreshCoachLiveDuplex,
} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {
  GeminiLivePcmPlayer,GeminiLivePcmResampler,GeminiLiveBargeGate,GeminiLiveBargeDetector,
  GeminiLiveReplyWatchdog,geminiLiveCanResumeStalledReply,
  geminiLiveAudioRms,geminiLiveSocketUrl,geminiLiveSetupForToken,
  geminiLivePcmMessage,geminiLiveTextMessage,geminiLiveStartMessage,
  geminiLiveDirectorMessage,readGeminiLiveServerMessage,
  assembleGeminiInputCaption,appendGeminiLiveTranscript,geminiLiveContinueMessage,geminiLiveLocalRecovery,GEMINI_DIRECT_SESSION_MAX_MS,
} from '@/lib/coaching/gemini-live-transport.mjs'

const ui={
  ru:{clarifySpeech:'Не удалось уверенно распознать фразу. Повторите её или введите текст.',start:'Начать живой разговор',paused:'Разговор на паузе',continue:'Продолжить разговор',resumeUnavailable:'Прежнее голосовое соединение недоступно. История текущего диалога сохранена; можно продолжить текстом или завершить сессию.',connecting:'Подключаем голос Gemini…',
    listening:'Слушаю',speaking:'Коуч говорит',thinking:'Коуч отвечает…',
    interrupt:'Перебить коуча',stop:'Завершить разговор',mic:'Микрофон недоступен',micRecovering:'Восстанавливаем микрофон…',micResumeFailed:'Микрофон не восстановился. Нажмите Play ещё раз или продолжите текстом. История сохранена.',
    failure:'Живой голос недоступен. Можно продолжить текстом.',
    permission:'Разрешите микрофон в Safari.',requires:'Выберите Gemini Live и дайте согласие.',
    closingVoice:'Завершаем предыдущую сессию. Через несколько секунд нажмите Play снова.',
    reconnecting:'Восстанавливаю голосовую связь…',resumeRetry:'Связь пока не восстановилась. Нажмите Play, когда интернет будет доступен. Разговор сохранён.',audioRoute:'Восстанавливаем звук…',audioUnavailable:'Устройство пока не восстановило звук. История разговора сохранена.',
    resumedEarlier:'Разговор восстановлен. Если связь прервалась посреди фразы, повторите её последние слова.',
    networkSlow:'Связь нестабильна. Часть слов может потеряться; можно перейти к тексту.',
    playbackInterrupted:'Ответ прервался (G-L11). Можно продолжать говорить.',
    noReplyAudio:'Ответ получен без звука (G-L12). Повторите последние слова или продолжите текстом.',
    expressUsed:'Бесплатный чат с этим коучем уже использован.',
    rateLimit:'Лимит бесплатных голосовых подключений достигнут. Можно продолжить текстом.',
    dailyAllowance:'Бесплатное время коучинга на сегодня закончилось. Диалог можно сохранить или просмотреть.',
    allowanceEnded:'Выделенное время голосового разговора закончилось. Диалог можно сохранить или просмотреть.',
    login:'Для голосовой сессии снова войдите в Holistic House.',
    greetingLate:'Соединение готово, но первая фраза задерживается. Вы можете начать говорить.',
    replyStalled:'Ответ задерживается. Повторите последние слова или продолжите текстом.',
    providerAccess:'Google отклонил доступ проекта к Gemini Live (G-L1). Можно продолжить текстом.',
     providerSetup:'Google отклонил параметры соединения (G-L2). Текстовый режим работает.',
     providerModel:'Модель Gemini Live недоступна этому API-проекту (G-L3).',
     connection:'Не удалось подключиться к Gemini Live (G-L4). Попробуйте позже.',
     setupTimeout:'Gemini Live не подтвердил подключение за 15 секунд (G-L5).',
     providerUnavailable:'Google Gemini Live временно недоступен (G-L6).',
     setupInvalid:'Не удалось настроить голосовую сессию (G-L7).',
     microphoneRejected:'Safari не предоставил микрофон (G-L8). Проверьте доступ к микрофону в настройках сайта.',
     captureFailure:'Не удалось запустить аудиозахват на устройстве (G-L9). Обновите Safari.',
     tokenNetwork:'Не удалось связаться с сервером голосовой связи (G-L10). Проверьте интернет.',
     ended:'20 минут — голосовую сессию можно завершить или начать новую.'},
  en:{clarifySpeech:'I couldn’t make out that phrase. Please repeat it or type it.',start:'Start live conversation',paused:'Conversation paused',continue:'Continue conversation',resumeUnavailable:'The previous voice connection is unavailable. Your current dialogue is preserved; continue by text or end the session.',connecting:'Connecting Gemini Live…',
    listening:'Listening',speaking:'Coach speaking',thinking:'Coach replying…',
    interrupt:'Interrupt coach',stop:'End conversation',mic:'Microphone unavailable',micRecovering:'Restoring microphone…',micResumeFailed:'The microphone did not recover. Press Play again or continue by text. Your conversation is preserved.',
    failure:'Live voice is unavailable. You can continue by text.',
    permission:'Allow microphone access in Safari.',requires:'Select Gemini Live and consent.',
    closingVoice:'Closing the previous voice session. Press Play again in a few seconds.',
    reconnecting:'Restoring live voice…',resumeRetry:'Voice has not reconnected yet. Press Play when your connection is available. Your conversation is preserved.',audioRoute:'Restoring audio…',audioUnavailable:'The device has not restored audio yet. Your conversation is preserved.',
    resumedEarlier:'The conversation has resumed. If the connection cut out mid-sentence, repeat the last few words.',
    networkSlow:'The connection is unstable. Some words may be missed; text remains available.',
    playbackInterrupted:'Reply interrupted (G-L11). You can keep talking.',
    noReplyAudio:'The reply arrived without audio (G-L12). Repeat your last words or continue by text.',
    expressUsed:'Your free chat with this coach has already been used.',
    rateLimit:'Free live voice limit reached. You can continue by text.',
    dailyAllowance:'Your free coaching time for today is used up. You can save or review the conversation.',
    allowanceEnded:'The time available for this voice conversation has ended. You can save or review the conversation.',
    login:'Sign in to Holistic House again to use live voice.',
    greetingLate:'Connected, but the first spoken reply is delayed. You can start speaking.',
    replyStalled:'The reply is delayed. Repeat the last few words or continue by text.',
    providerAccess:'Google denied Gemini Live access for this API project (G-L1). You can use text.',
     providerSetup:'Google rejected the Live connection settings (G-L2). Text remains available.',
     providerModel:'This API project cannot access the selected Gemini Live model (G-L3).',
     connection:'Could not connect to Gemini Live (G-L4). Try again later.',
     setupTimeout:'Gemini Live did not confirm the connection within 15 seconds (G-L5).',
     providerUnavailable:'Google Gemini Live is temporarily unavailable (G-L6).',
     setupInvalid:'Could not initialize the voice session (G-L7).',
     microphoneRejected:'Safari could not open the microphone (G-L8). Check microphone permission for this site.',
     captureFailure:'Audio capture could not start on this device (G-L9). Reload Safari.',
     tokenNetwork:'Could not reach the voice token server (G-L10). Check your connection.',
     ended:'20 minutes — close the voice session or begin a new one.'},
  es:{clarifySpeech:'No he entendido bien esa frase. Repítela o escríbela.',start:'Iniciar voz en vivo',paused:'Conversación en pausa',continue:'Continuar conversación',resumeUnavailable:'La conexión de voz anterior no está disponible. Tu diálogo se conserva; continúa por texto o termina la sesión.',connecting:'Conectando voz Gemini…',
    listening:'Escuchando',speaking:'El coach habla',thinking:'Respondiendo…',
    interrupt:'Interrumpir al coach',stop:'Terminar conversación',mic:'Micrófono no disponible',micRecovering:'Restableciendo el micrófono…',micResumeFailed:'El micrófono no se recuperó. Pulsa Play de nuevo o continúa por texto. Tu conversación se conserva.',
    failure:'La voz en vivo no está disponible. Puedes seguir por texto.',
    permission:'Permite el micrófono en Safari.',requires:'Selecciona Gemini Live y acepta.',
    closingVoice:'Cerrando la sesión de voz anterior. Vuelve a pulsar Play en unos segundos.',
    reconnecting:'Restableciendo la voz…',resumeRetry:'La voz aún no se ha restablecido. Pulsa Play cuando tengas conexión. Tu conversación se conserva.',audioRoute:'Restableciendo el audio…',audioUnavailable:'El dispositivo aún no ha restablecido el audio. La conversación se conserva.',
    resumedEarlier:'Se ha retomado la conversación. Si se cortó la conexión a mitad de una frase, repite las últimas palabras.',
    networkSlow:'La conexión es inestable. Puede faltar parte de la voz; puedes escribir.',
    playbackInterrupted:'Respuesta interrumpida (G-L11). Puedes seguir hablando.',
    noReplyAudio:'La respuesta llegó sin audio (G-L12). Repite tus últimas palabras o continúa por texto.',
    expressUsed:'Ya usaste el chat gratuito con este coach.',
    rateLimit:'Se alcanzó el límite de voz gratuita. Puedes seguir escribiendo.',
    dailyAllowance:'Se acabó tu tiempo gratuito de coaching por hoy. Puedes guardar o consultar la conversación.',
    allowanceEnded:'Terminó el tiempo disponible para esta conversación por voz. Puedes guardarla o consultarla.',
    login:'Inicia sesión de nuevo en Holistic House para usar la voz.',
    greetingLate:'Conectado, pero la primera frase tarda. Puedes empezar a hablar.',
    replyStalled:'La respuesta tarda. Repite las últimas palabras o continúa por texto.',
    providerAccess:'Google rechazó el acceso a Gemini Live para este proyecto (G-L1). Puedes escribir.',
     providerSetup:'Google rechazó la configuración de voz (G-L2). Puedes escribir.',
     providerModel:'Este proyecto no puede usar el modelo Gemini Live elegido (G-L3).',
     connection:'No se pudo conectar con Gemini Live (G-L4). Prueba más tarde.',
     setupTimeout:'Gemini Live no confirmó la conexión en 15 segundos (G-L5).',
     providerUnavailable:'Gemini Live está temporalmente no disponible (G-L6).',
     setupInvalid:'No se pudo iniciar la sesión de voz (G-L7).',
     microphoneRejected:'Safari no pudo abrir el micrófono (G-L8). Comprueba los permisos.',
     captureFailure:'No se pudo activar la captura de audio (G-L9). Recarga Safari.',
     tokenNetwork:'No se pudo conectar con el servidor de voz (G-L10). Revisa la conexión.',
     ended:'20 minutos: puedes terminar la sesión o comenzar otra.'},
}
const MAX_BUFFERED_SOCKET_BYTES=200000
// Bound an otherwise unmatched provider caption to the same microphone utterance.
const MAX_INPUT_CAPTION_DELAY_MS=8000
const LIVE_START_TIMEOUT_MS=15000
// A short suspension may receive a whole answer in a burst. Bound held PCM
// by memory (at most 60 seconds at 24kHz PCM16), not by network chunk timing.
const MAX_PENDING_AUDIO_CHUNKS=4096
const MAX_PENDING_AUDIO_CHARS=60*24000*2*4/3
// Recheck client-approved context only after it has actually reached Gemini.
// This read-only endpoint never calls a model or records microphone data.
const safeLocale=locale=>['en','ru','es'].includes(locale)?locale:'en'
function audioTranscription(value){return typeof value==='string'?value.trim():''}

// Owns exactly ONE microphone track, ONE short-lived Google WebSocket and
// ONE unlocked AudioContext. No server audio proxy, retrying cloud TTS,
// client-side transcript persistence or unconsented fallback.
const MyCoachGeminiLive=forwardRef(function MyCoachGeminiLive({
  locale='en',personaId='mira',settings={},courseSessionId='life_direction',courseScenarioVersion=null,dialogueRelease=null,voiceName='Puck',enabled=false,playNoticeId='hh-coach-voice-play-notice',
  canStart=true,elapsedSeconds=0,contactElapsedSeconds=0,outputMuted=false,onSessionStart,onVoiceStateChange,
  onMicLevel,onInputInterim,onInputFinal,onOutputInterim,onOutputFinal,
  onInterrupted,onDirectorProgress,onEmotionProgress,onOpeningProgress,onNotice,
  nativeAcquaintance=null,nativeMini=null,standardModuleLive=null,contextRevision=0,
  restoredConversation=false,localRecoveryTurns=[],onUnconfirmedInput,
  privateGreetingText='',onPrivateGreeting,onPrivateRecallRequest,
  methodSession=null,prepareMethodSession,getRecoveryHeaders,clarityRelaySelection=null,onClarityRelayClock,therapyRelaySelection=null,onTherapyRelayClock,onTherapyRelayClosed,speechReviewConsent=false,speechReviewProvider='groq',speechReviewAll=false,onSpeechReviewCandidate,
  expressIntro=false,analysisSelection=null,onExpressDeadline,allowAcousticBargeIn=true,
},ref){
  const lang=safeLocale(locale),t=ui[lang]
  const [phase,setPhase]=useState('idle')
  const [notice,setNotice]=useState('')
  const [audioNeedsGesture,setAudioNeedsGesture]=useState(false)
  const runtime=useRef(null),starting=useRef(false),generation=useRef(0)
  const simliPilotRef=useRef(null),turnDiagnosticRef=useRef(null)
  const relayClosing=useRef(null)
  const standardClosing=useRef(null)
  const relayStopUnverified=useRef(false)
  const propsRef=useRef({})
  propsRef.current={locale:lang,personaId,settings,courseSessionId,courseScenarioVersion,dialogueRelease,voiceName,enabled,canStart,
    elapsedSeconds,contactElapsedSeconds,outputMuted,onSessionStart,onVoiceStateChange,onMicLevel,onInputInterim,
    onInputFinal,onOutputInterim,onOutputFinal,onInterrupted,
    onDirectorProgress,onEmotionProgress,onOpeningProgress,onNotice,nativeAcquaintance:standardModuleLive||nativeMini||nativeAcquaintance,
    restoredConversation,localRecoveryTurns,onUnconfirmedInput,methodSession,prepareMethodSession,getRecoveryHeaders,privateGreetingText,onPrivateGreeting,onPrivateRecallRequest,clarityRelaySelection,onClarityRelayClock,therapyRelaySelection,onTherapyRelayClock,onTherapyRelayClosed,speechReviewConsent,speechReviewProvider,speechReviewAll,onSpeechReviewCandidate,expressIntro,analysisSelection,onExpressDeadline,allowAcousticBargeIn}

  // Same bounded count contract as native rehearsal, without rendering on
  // every audio frame or sending any diagnostics off the current document.
  function exposeTurnAccounting(r,counts){
    if(runtime.current!==r||r.ended)return
    turnDiagnosticRef.current?.setAttribute('data-coach-turn-accounting',JSON.stringify(counts))
  }
  function clearTurnAccounting(){try{turnDiagnosticRef.current?.removeAttribute('data-coach-turn-accounting')}catch{}}

  const notify=text=>{
    setNotice(text)
    propsRef.current.onNotice?.(text)
  }
  // Only fixed, first-party error codes appear to the user. Never surface the
  // provider response, bearer URL, WebSocket event reason or sensitive keys.
  const errorNotice=error=>({
    GEMINI_LIVE_LIMIT:t.rateLimit,
    GEMINI_LIVE_DAILY_ALLOWANCE:t.dailyAllowance,
    GEMINI_LIVE_EXPRESS_USED:t.expressUsed,
    GEMINI_LIVE_LOGIN:t.login,
    GEMINI_LIVE_PROVIDER_ACCESS:t.providerAccess,
    GEMINI_LIVE_PROVIDER_SETUP:t.providerSetup,
    GEMINI_LIVE_PROVIDER_MODEL:t.providerModel,
    GEMINI_LIVE_PROVIDER_OUTAGE:t.providerUnavailable,
    GEMINI_LIVE_SETUP_INVALID:t.setupInvalid,
    GEMINI_LIVE_MICROPHONE_REJECTED:t.microphoneRejected,
    GEMINI_LIVE_CAPTURE_UNAVAILABLE:t.captureFailure,
    GEMINI_LIVE_TOKEN_NETWORK:t.tokenNetwork,
  })[error?.message]||t.failure
  const phaseChange=value=>{
    const r=runtime.current
    if(r?.paused&&value!=='paused'&&value!=='idle'){r.pausedPhase=value;return}
    // The scheduler and the socket both report each slice. Only a phase
    // transition needs a new parent state object. Keep per-slice echo guards.
    if(value==='speaking'&&r?.currentPhase===value)return
    if(r&&value!=='paused')r.currentPhase=value
    // Wake-lock and parent presentation are optional observers. Their
    // failures must not abort accepted PCM or the next-turn drain.
    try{r?.screenWakeLock?.setActive(coachScreenNeedsWake(value)&&!r.ended&&!r.paused)}catch{}
    setPhase(value)
    try{propsRef.current.onVoiceStateChange?.({phase:value,beat:0})}catch{}
  }

  function silence(r){
    r.duplexCapture?.reset()
    r.player?.stop()
    r.speaking=false
    r.outputText=''
    r.pendingAudio=[]
    r.pendingAudioChars=0
    propsRef.current.onOutputInterim?.('')
  }
  function teardown(r){
    r?.speechReviewBuffer?.clear();r?.speechReviewQueue?.cancel()
    if(!r||r.ended)return
    r.ended=true
    if(runtime.current===r)clearTurnAccounting()
    r.screenWakeLock?.release()
    r.privateGreeting?.cancel()
    r.replyWatch?.clear()
    try{r.abort?.abort()}catch{}
    try{r.socket?.close(1000,'coach-stop')}catch{}
    try{r.processor?.disconnect()}catch{}
    if(r.processor?.port)r.processor.port.onmessage=null
    if(r.processor?.onaudioprocess)r.processor.onaudioprocess=null
    try{r.source?.disconnect()}catch{}
    try{r.sink?.disconnect()}catch{}
    for(const track of r.stream?.getTracks?.()||[])try{track.stop()}catch{}
    restoreCoachIos27LiveDuplex(navigator)
    r.pendingMic=[]
    silence(r)
    try{if(r.context)r.context.onstatechange=null;void r.context?.close?.().catch?.(()=>{})}catch{}
    clearTimeout(r.micPermissionTimer)
    if(r.timer)clearTimeout(r.timer)
    r.cancelAllowanceNotices?.()
    r.cancelRelayPlaybackDrain?.()
    if(r.expressClosingTimer)clearTimeout(r.expressClosingTimer)
    if(r.reconnectTimer)clearTimeout(r.reconnectTimer)
    if(r.greetingTimer)clearTimeout(r.greetingTimer)
    if(r.sidebandTimer)clearTimeout(r.sidebandTimer)
    r.pendingDirectorHint='';r.latestDirectorHint='';r.liveToken=null
    propsRef.current.onMicLevel?.(0)
  }
  function stop(){
    generation.current++
    starting.current=false
    const r=runtime.current
    if(r?.claritySelection){stopCourseRelay(r,'idle');return}
    if(r?.expressIntro){stopAcquaintanceMedia(r,'idle');return}
    if(r?.nativeAcquaintance){stopAcquaintanceMedia(r,'idle');return}
    runtime.current=null
    clearTurnAccounting()
    let localFailure=false
    const attempt=fn=>{try{fn();return true}catch{localFailure=true;return false}}
    // Keep partial recognition as an editable draft, never as confirmed client evidence.
    // A truncated reply remains visible but is not counted as heard.
    if(r&&!r.ended){
      attempt(()=>retainFinalizedInput(r))
      if(r.outputText){r.interrupted=true;attempt(()=>commitOutput(r))}
    }
    if(!attempt(()=>teardown(r))&&r){
      // A callback may fail before teardown stops hardware. Retire all local
      // capture and socket state independently; no fabricated server receipt.
      r.ended=true;r.ready=false
      attempt(()=>r.abort?.abort())
      attempt(()=>{if(r.socket&&r.socket.readyState<2)r.socket.close(1000,'coach-stop')})
      attempt(()=>releasePausedCapture(r))
      attempt(()=>{for(const track of r.stream?.getTracks?.()||[])if(track.readyState!=='ended'){
        attempt(()=>{track.enabled=false});attempt(()=>track.stop())
      }})
      attempt(()=>r.player?.stop())
      r.pendingMic=[];r.pendingAudio=[];r.pendingAudioChars=0;r.speaking=false;r.outputText=''
      attempt(()=>{if(r.context)r.context.onstatechange=null;void r.context?.close?.().catch?.(()=>{})})
      attempt(()=>r.screenWakeLock?.release())
      attempt(()=>r.replyWatch?.clear());attempt(()=>r.privateGreeting?.cancel())
      attempt(()=>restoreCoachIos27LiveDuplex(navigator))
      for(const timer of ['micPermissionTimer','timer','expressClosingTimer','reconnectTimer','greetingTimer','sidebandTimer'])attempt(()=>clearTimeout(r[timer]))
      attempt(()=>r.cancelAllowanceNotices?.());attempt(()=>r.cancelRelayPlaybackDrain?.())
      r.pendingDirectorHint='';r.latestDirectorHint='';r.liveToken=null
    }
    attempt(()=>setAudioNeedsGesture(false))
    attempt(()=>phaseChange('idle'))
    attempt(()=>propsRef.current.onInputInterim?.(''))
    if(localFailure)attempt(()=>notify(t.connection))
  }

  // A background pause is not an end or a new coaching session. The original
  // credential, server checkpoint, Director and transcript remain in memory.
  // Nothing is written to browser storage; permission to record is not expanded.
  function pauseSession({disconnect=false}={}){
    const r=runtime.current
    if(!r||r.ended)return false
    try{r.screenWakeLock?.release()}catch{}
    if(r.nativeAcquaintance)return stopAcquaintanceMedia(r,'paused')
    if(r.expressIntro){stop();return true}
    if(r.claritySelection)return stopCourseRelay(r,'paused')
    // Parent and transport both observe lifecycle events. A duplicate pause
    // must not repeatedly release hardware or invalidate a stable parked socket.
    if(r.paused&&!r.resumeInFlight&&!disconnect)return true
    let localFailure=false
    const attempt=action=>{try{action()}catch{localFailure=true}}
    attempt(()=>r.speechReviewBuffer?.clear());attempt(()=>r.speechReviewQueue?.cancel());r.speechReviewQueue=null
    r.pauseEpoch=(r.pauseEpoch||0)+1
    r.parkedWelcomePending=false
    invalidateDirectorSideband(r)
    attempt(()=>r.turnTiming?.discard())
    // Invalidate an outstanding Play even when iOS delays its permission promise.
    r.resumeInFlight=false
    if(!r.paused){
      r.paused=true
      attempt(()=>r.privateGreeting?.cancel())
      r.routePrimed=false
      r.audioResumeAttempt=null
      r.pausedPhase=r.currentPhase||(r.speaking?'speaking':r.ready?'listening':'loading')
      r.idleParkedTurn=ordinaryIdleParkedTurn(r)
      attempt(()=>r.replyWatch?.clear())
      if(r.greetingTimer){clearTimeout(r.greetingTimer);r.greetingTimer=null}
      if(r.reconnectTimer){
        clearTimeout(r.reconnectTimer);r.reconnectTimer=null
        r.reconnects=Math.max(0,r.reconnects-1);r.resumePending=true
      }
      // Stop sending captured audio synchronously, including buffered onsets.
      attempt(()=>{for(const track of r.stream?.getAudioTracks?.()||[])attempt(()=>{track.enabled=false})})
      r.pendingMic=[]
      // A presentation callback must not keep the previous microphone or socket alive.
      attempt(()=>retainFinalizedInput(r))
      r.bargeDetector=new GeminiLiveBargeDetector()
      // Automatic VAD: flush the already-sent input, not a fabricated turn.
      if(r.ready&&r.introSent)attempt(()=>sendSocket(r,{realtimeInput:{audioStreamEnd:true}}))
    }
    // iOS can leave a formally live track permanently silent after backgrounding.
    // Release capture on every pause; Play will open a fresh local microphone.
    releasePausedCapture(r)
    attempt(()=>r.player?.setVolume?.(0))
    try{void r.context?.suspend?.().catch?.(()=>{})}catch{}
    attempt(()=>propsRef.current.onMicLevel?.(0))
    attempt(()=>setAudioNeedsGesture(false))
    if(disconnect){
      // pagehide may place this same document in the back/forward cache.
      // Hardware is already released; park only transport and retain checkpoint.
      if(r.socket){
        const socket=r.socket
        try{if(parkPausedSocket(r)===false)localFailure=true}
        finally{try{socket.close(1000,'coach-page-pause')}catch{}}
      }
    }
    attempt(()=>phaseChange('paused'))
    attempt(()=>notify(r.resumeUnavailable?t.resumeUnavailable:localFailure?t.resumeRetry:''))
    return true
  }
  function releasePausedCapture(r){
    // Invalidate the graph before touching hardware; stop each track even if another node fails.
    r.captureEpoch=(r.captureEpoch||0)+1
    try{r.duplexCapture?.reset()}catch{}
    try{if(r.processor?.port)r.processor.port.onmessage=null}catch{}
    try{if(r.processor?.onaudioprocess)r.processor.onaudioprocess=null}catch{}
    for(const node of [r.source,r.processor,r.sink])try{node?.disconnect()}catch{}
    r.source=null;r.processor=null;r.sink=null
    // Keep the ended stream reference until replacement, so pending cold startup
    // is distinguishable from an established session on pause.
    // Some stream wrappers lose the full track list before the audio tracks.
    // Neither enumeration nor a revoked setter may block socket cleanup.
    let tracks
    try{tracks=r.stream?.getTracks?.()}catch{}
    if(!tracks?.length)try{tracks=r.stream?.getAudioTracks?.()}catch{}
    for(const track of tracks||[]){
      try{track.enabled=false;track.stop()}catch{try{if(track.readyState!=='ended')track.stop()}catch{}}
    }
  }
  function parkPausedSocket(r,denied=false){
    r.ready=false;r.socket=null;r.reconnectSoon=false
    r.deferredSetupPacket=null
    let localFailure=false
    const attempt=action=>{try{action()}catch{localFailure=true}}
    attempt(()=>r.replyWatch?.clear())
    attempt(()=>retainFinalizedInput(r))
    // A complete network reply can still be played from its bounded local
    // queue on return. Never call an incomplete or discarded reply heard.
    if(!r.modelTurnComplete){
      if(r.player?.playing||r.speaking||r.pendingAudio?.length)attempt(()=>interrupt())
      else if(r.outputText){r.interrupted=true;attempt(()=>commitOutput(r))}
      attempt(()=>r.player?.setVolume?.(0))
    }
    r.resumeAfterDrain=false
    r.resumePending=true
    r.resumeUnavailable=denied||!r.resumeHandle||r.reconnects>=3||
      !(Date.parse(r.liveToken?.expiresAt)>Date.now())
    return !localFailure
  }
  function failPausedResume(r,{denied=false}={}){
    if(r.ended)return
    pauseSession()
    const socket=r.socket
    parkPausedSocket(r,denied)
    try{socket?.close(1000,'coach-resume-unavailable')}catch{}
    // A transport timeout is not policy denial. Keep the previous checkpoint
    // available for another explicit Play within the original retry budget.
    notify(r.resumeUnavailable?t.resumeUnavailable:t.resumeRetry)
  }
  async function resumePausedSession(r){
    if(!r||r.ended||!r.paused||r.resumeInFlight||
       !propsRef.current.enabled||!propsRef.current.canStart||
       document.visibilityState==='hidden')return false
    if(typeof navigator!=='undefined'&&navigator.onLine===false){notify(t.resumeRetry);return false}
    // Safari can delay close events while the page is suspended. Do not
    // report Listening on a socket that has already started closing.
    if(r.socket?.readyState>=2)parkPausedSocket(r)
    if(r.resumeUnavailable||(r.resumePending&&(!r.resumeHandle||r.reconnects>=3||
       !(Date.parse(r.liveToken?.expiresAt)>Date.now())))){
      r.resumeUnavailable=true
      notify(t.resumeUnavailable);return false
    }
    // If cold startup is still awaiting the original permission, do not open
    // a second microphone. That startup will park its stream when it arrives.
    if(!r.stream){notify(t.micRecovering);return false}
    const epoch=r.pauseEpoch,attempt={}
    r.resumeInFlight=attempt
    let freshStream=null
    const current=()=>!r.ended&&r.resumeInFlight===attempt&&
      epoch===r.pauseEpoch&&document.visibilityState!=='hidden'
    const stopStream=stream=>{
      for(const track of stream?.getTracks?.()||[])try{track.stop()}catch{}
    }
    const bounded=(promise,ms)=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('PAUSED_AUDIO_TIMEOUT')),ms)
      Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value)},
        error=>{clearTimeout(timer);reject(error)})
    })
    try{
      releasePausedCapture(r)
      notify(t.micRecovering)
      // Both browser permissions begin directly in the Play gesture.
      prepareCoachIos27LiveDuplex(navigator)
      const audioReady=Promise.resolve(r.context.resume?.()).then(()=>{
        if(!current()&&r.paused&&!r.ended&&!r.resumeInFlight)
          void r.context.suspend?.().catch?.(()=>{})
      })
      const microphone=Promise.resolve(navigator.mediaDevices.getUserMedia({
        video:false,audio:{channelCount:1,echoCancellation:true,
          noiseSuppression:true,autoGainControl:true},
      })).then(stream=>{
        if(!current()){stopStream(stream);throw Error('STALE_MICROPHONE')}
        freshStream=stream
        return stream
      })
      await bounded(Promise.all([audioReady,microphone]),5000)
      if(!current()){stopStream(freshStream);return false}
      if(r.context.state!=='running')throw Error('PAUSED_AUDIO_UNAVAILABLE')
      const tracks=freshStream.getAudioTracks()
      if(!tracks.some(track=>track.readyState==='live'))throw Error('PAUSED_MIC_UNAVAILABLE')
      for(const track of tracks)track.enabled=false
      r.stream=freshStream
      watchMicrophone(r)
      r.resampler=new GeminiLivePcmResampler(r.context.sampleRate)
      let confirmFrame
      const firstFrame=new Promise(resolve=>{confirmFrame=resolve})
      const installed=await bounded(installCapture(r,chunk=>{
        if(current()&&chunk?.length&&tracks.some(track=>
          track.readyState==='live'&&track.enabled&&track.muted!==true))confirmFrame()
      }),2500)
      if(!current()){stopStream(freshStream);return false}
      if(installed===false)throw Error('PAUSED_CAPTURE_UNAVAILABLE')
      activateCoachIos27LiveDuplex(navigator)
      for(const track of tracks)track.enabled=true
      // While probing, r.paused still gates provider PCM. Never claim Listening
      // until the new graph has delivered an actual frame from an unmuted track.
      await bounded(firstFrame,2500)
      if(!current()){stopStream(freshStream);return false}
      const captureReady=()=>r.context.state==='running'&&tracks.some(track=>
        track.readyState==='live'&&track.enabled&&track.muted!==true)
      if(!captureReady())throw Error('PAUSED_MIC_UNAVAILABLE')
      // A clean idle pause must not replay unsolicited parked output. If
      // an old provider turn is still settling, do not overlap a fresh cue.
      if(!await waitForParkedProviderTurn(r.idleParkedTurn,{current,socket:()=>r.socket}))throw Error('PAUSED_IDLE_TURN_PENDING')
      if(!current()){stopStream(freshStream);return false}
      // The microphone or AudioContext can stop while the old turn drains.
      if(!captureReady())throw Error('PAUSED_MIC_UNAVAILABLE')
      r.idleParkedTurn=null
      // A quiet, established conversation needs a coach-led bridge; do not
      // talk over a retained or still-pending genuine reply. A cold opening
      // or ordinary automatic reconnect must not acquire this one-shot cue.
      r.parkedWelcomePending=r.introSent===true&&!r.humanTurnPending&&!r.speaking&&!r.player?.playing&&!r.pendingAudio?.length&&!r.awaitingBargeReply&&r.pausedPhase==='listening'
      r.paused=false
      r.player?.setVolume?.(1)
      notify('')
      phaseChange(r.ready?(r.pausedPhase==='thinking'?'thinking':'listening'):'loading')
      if(r.deferredSetupPacket){
        const packet=r.deferredSetupPacket;r.deferredSetupPacket=null
        handleAudio(r,packet)
      }
      if(r.resumePending){
        r.resumePending=false
        if(r.modelTurnComplete&&(r.player?.playing||r.pendingAudio?.length)){
          r.resumeAfterDrain=true
        }else{
          if(r.modelTurnComplete)finishAudibleTurn(r)
          scheduleReconnect(r)
        }
      }
      flushPendingAudio(r)
      if(r.parkedWelcomePending)sendParkedWelcome(r)
      if(r.ready&&!r.player?.playing&&!r.pendingAudio?.length&&(r.pausedPhase==='thinking'||r.awaitingBargeReply))
        r.replyWatch?.touch(r.awaitingBargeReply?5000:undefined)
      if(r.reconnectSoon)maybeReconnectOnGoAway(r)
      flushSideband(r)
      return true
    }catch(error){
      stopStream(freshStream)
      if(current()){
        r.paused=true
        releasePausedCapture(r)
        r.player?.setVolume?.(0)
        try{void r.context.suspend?.().catch?.(()=>{})}catch{}
        phaseChange('paused');notify(error?.message==='PAUSED_IDLE_TURN_PENDING'?t.resumeRetry:t.micResumeFailed)
      }
      return false
    }finally{if(r.resumeInFlight===attempt)r.resumeInFlight=false}
  }

  function sendParkedWelcome(r){
    if(!r.parkedWelcomePending||r.ended||r.paused||!r.ready||!r.introSent||r.resumePending||r.resumeAfterDrain||r.reconnectTimer||r.socket?.readyState!==1)return false
    // Retire on delivery or if real speech/retained audio already owns the
    // turn. Never re-send this app event on a later automatic reconnect.
    r.parkedWelcomePending=false
    if(r.humanTurnPending||r.speaking||r.player?.playing||r.pendingAudio?.length||r.awaitingBargeReply)return false
    if(!sendSocket(r,geminiLiveContinueMessage())){failPausedResume(r);return false}
    if(r.stalledAwaitInput){r.stalledAwaitInput=false;r.audioGate=new GeminiLiveBargeGate()}
    r.lastAssistantTurnFinished=false
    phaseChange('thinking');r.replyWatch?.touch()
    return true
  }

  function interrupt(){
    const r=runtime.current
    if(!r||r.ended)return
    if(r.player?.playing||r.speaking||r.pendingAudio?.length){
      const partial=r.outputText
      r.interrupted=true
      r.postBarge=true
      r.lastAssistantTurnFinished=false
      // Stop the audio graph on detected user speech, not when the coach's
      // network turn ends. A partial transcript is always marked interrupted.
      r.player.stop()
      // An already-received provider boundary means only local PCM remains.
      // No server interruption acknowledgment is owed for that finished turn.
      if(r.modelTurnComplete)r.audioGate.accept({turnComplete:true})
      else r.audioGate.interrupt()
      r.modelTurnComplete=false
      r.hadAudio=false;r.outputWithoutAudio=false
      r.pendingAudio=[]
      r.pendingAudioChars=0
      r.speaking=false
      if(partial)commitOutput(r)
      else propsRef.current.onOutputInterim?.('')
      propsRef.current.onInterrupted?.(partial)
      r.interrupted=false
      if(r.resumeAfterDrain){r.resumeAfterDrain=false;scheduleReconnect(r)}
      else phaseChange('listening')
    }
  }
  function sendSocket(r,packet){
    if(r.claritySelection)return !r.ended&&!r.paused&&r.clarityRelay?.sendAudio(packet)===true
    if(r.expressIntro)return !r.ended&&!r.paused&&r.clarityRelay?.sendAudio(packet)===true
    if(r.nativeAcquaintance)return !r.ended&&!r.paused&&r.clarityRelay?.sendAudio(packet)===true
    if(r.ended||!r.socket||r.socket.readyState!==1||(r.expressIntro&&Date.now()>=r.expressDeadline))return false
    try{r.socket.send(JSON.stringify(packet));return true}catch{return false}
  }
  async function checkpoint(r,message,preceding=null){
    // Course relay supplies server-owned cues. Never send a parallel browser Director request.
    if(r.expressIntro)return
    if(r.claritySelection||r.nativeAcquaintance)return
    const text=audioTranscription(message).slice(0,1200)
    if(!text||r.ended)return
    const p=propsRef.current
    const ticket=++r.checkpointSerial
    const turnEpoch=r.liveTurnEpoch,pauseEpoch=r.pauseEpoch,connectionEpoch=r.speechEpoch,socket=r.socket
    const previous=Array.isArray(preceding)?preceding:r.history.slice(-10)
    // A typed or ASR turn is sent to the SAME bounded server Director.
    // This does NOT request another text/audio model or persist a transcript.
    const payload={personaId:p.personaId,locale:p.locale,settings:p.settings,courseSessionId:r.courseSessionId,...(clarityCourseDay(r.courseSessionId)?{dialogueRelease:r.dialogueRelease}:{}),...(r.courseScenarioVersion?{courseScenarioVersion:r.courseScenarioVersion}:{}),
          ...(r.methodSession?{methodId:r.methodSession.methodId,methodSessionId:r.methodSession.methodSessionId}:{}),
          message:text,turns:previous.map(turn=>({...turn,content:turn.content.slice(0,300)})),
          characterSeenIds:[...new Set([...coachCharacterObservedIds(p.localRecoveryTurns),...coachCharacterObservedIds(previous),...r.characterSeenIds])],
          elapsedSeconds:Math.min(7200,Math.max(0,Math.floor(p.elapsedSeconds||0))),
          contactElapsedSeconds:Math.min(7200,Math.max(0,Math.floor(p.contactElapsedSeconds||0))),
          openingHistory:r.openingHistory.slice(0,-1).slice(0,20).map(text=>text.slice(0,120)),
          consent:true,voiceConsent:true,trainingUseConsent:true}
    // The route caps UTF-8 bytes, not characters. Drop only whole advisory
    // history entries from this request. Keep the latest exchange, opening
    // gates, full current answer and all session metadata intact.
    const encoder=new TextEncoder()
    let body=JSON.stringify(payload)
    while(encoder.encode(body).byteLength>8192){
      if(payload.turns.length>2)payload.turns.splice(0,Math.min(2,payload.turns.length-2))
      else if(payload.openingHistory.length>6)payload.openingHistory.pop()
      else break
      body=JSON.stringify(payload)
    }
    const deliver=async()=>{
      if(r.ended)return
      try{
      const response=await fetch('/api/app/my-coach/live-checkpoint',{
        method:'POST',credentials:'same-origin',cache:'no-store',signal:r.abort.signal,
        headers:{'Content-Type':'application/json',...r.recoveryHeaders,...(r.methodSession?{'X-HH-Account-ID':r.methodSession.accountId}:{})},
        body,
      })
      const data=response.ok?await response.json().catch(()=>null):null
      if(r.methodSession&&!r.ended&&(!response.ok||data?.methodId!==r.methodSession.methodId)){
        notify(response.status===401?t.login:t.resumeUnavailable);stop();return
      }
      if(!r.ended&&ticket===r.checkpointSerial&&
         data?.schema==='HH_GEMINI_LIVE_DIRECTOR_V1'&&
         data.source==='director-client-evidence'&&
         data.sessionProgress?.source==='director-client-evidence'){
        p.onDirectorProgress?.(data.sessionProgress)
        p.onEmotionProgress?.(data)
        if(data.openingProgress?.schema==='hh-coach-opening-v1-20261122')
          p.onOpeningProgress?.(data.openingProgress)
        // This is the NEXT-turn reviewed Director hint, never a replacement
        // for client words, approval, provider consent, or authoritative state.
        // A slow checkpoint may still update its reviewed UI evidence, but
        // its optional provider cue expires at newer speech or a pause.
        if(r.paused||!r.ready||r.socket!==socket||r.speechEpoch!==connectionEpoch||r.pauseEpoch!==pauseEpoch||r.liveTurnEpoch!==turnEpoch)return
        const guidance=readCoachBackgroundAccent(data)
        // No routine per-turn steering. Only important compact guidance, at
        // the existing safe idle boundary; never wait for it to speak.
        if(!guidance){r.pendingDirectorHint='';r.latestDirectorHint='';r.lastSentDirectorHint=''}
        else if(guidance!==r.lastSentDirectorHint){
          r.latestDirectorHint=guidance
          r.pendingDirectorHint=guidance
          flushSideband(r)
        }
      }
      }catch{
        if(r.methodSession&&!r.ended){notify(t.resumeUnavailable);stop()}
      }
    }
    if(r.methodSession){
      r.methodCheckpointQueue=(r.methodCheckpointQueue||Promise.resolve()).then(deliver)
      await r.methodCheckpointQueue
    }else await deliver()
  }
  function preserveUnconfirmedInput(r,offerDraft=true){
    const finalText=audioTranscription(r.inputText),partialText=audioTranscription(r.interimInput)
    // Preserve the complete available draft locally, without treating an
    // unfinished suffix as an answer or duplicating a cumulative preview.
    const text=partialText&&(!finalText||partialText.startsWith(finalText))?partialText:
      finalText&&partialText&&!finalText.endsWith(partialText)?finalText+' '+partialText:finalText||partialText
    r.inputEvidence=null
    r.interimInput=''
    r.inputText=''
    r.pendingInputCaption=null;r.inputExplicitFinal=false;r.inputUnfinished=false
    r.speechReviewBuffer?.clear()
    propsRef.current.onInputInterim?.('')
    if(text&&offerDraft)propsRef.current.onUnconfirmedInput?.(text)
  }
  function retainFinalizedInput(r){
    // Transport teardown must not erase an already final human caption while
    // waiting for the model reply. Archive only; do not run a new Director or
    // interpret this lifecycle event as a request, consent or completed reply.
    if(!r.ended&&r.inputExplicitFinal===true&&r.inputEvidence&&!r.inputEvidence.replyPublished&&
       !r.interimInput&&!r.inputUnfinished)commitInput(r,true,{boundaryOnly:true})
    preserveUnconfirmedInput(r)
  }
  function commitInput(r,atBoundary=false,{boundaryOnly=false}={}){
    if(!atBoundary)return false
    const value=audioTranscription(r.inputText)
    const evidence=r.inputEvidence
    // Only captions tied to successfully transmitted human microphone audio
    // are allowed to reach the client history or course protocol.
    if(!evidence){preserveUnconfirmedInput(r,false);return false}
    if(Number.isFinite(evidence?.endOffset))r.lastInputEnd=Math.max(r.lastInputEnd??0,evidence.endOffset)
    if(evidence.captionRejected===true||r.interimInput||r.inputUnfinished){
      // Conflicting, overlong or unresolved captions are editable drafts,
      // not confirmed text or protocol input.
      preserveUnconfirmedInput(r)
      notify(t.clarifySpeech)
      return false
    }
    if(suspectSpokenLanguage(value,r.locale,evidence?.inputLanguage)){
      preserveUnconfirmedInput(r,false)
      notify(t.clarifySpeech)
      return false
    }
    const coachText=evidence?.playbackText
    if(evidence?.playbackOverlap&&(!coachText||isCoachPlaybackPhrase(value,coachText)||isCoachBargeEcho(value,coachText))){
      // Playback may reach the microphone before the provider sends its caption.
      // Ambiguous overlapping speech can be edited, but cannot fill the protocol.
      preserveUnconfirmedInput(r)
      return false
    }
    r.inputEvidence=null
    r.interimInput=''
    r.inputText=''
    r.pendingInputCaption=null;r.inputExplicitFinal=false;r.inputUnfinished=false
    propsRef.current.onInputInterim?.('')
    if(!value||r.ended)return
    if(!r.hadAudio&&!r.outputText&&(isExplicitReflectionRequest(value)||advanceCoachConversationNeeds(null,value).listeningRequested)){
      r.replyWatch?.clear()
      r.humanTurnPending=false
      r.postBarge=false;r.awaitingBargeReply=false
    }
    const preceding=r.history.slice(-10)
    // Do not associate a still-speaking or stale segment with a completed caption.
    const audioClip=boundaryOnly||r.bargeDetector.userActive?(r.speechReviewBuffer?.invalidate(),null):r.speechReviewBuffer?.takeClip()
    const audioParts=audioClip?.parts
    const decision=propsRef.current.onInputFinal?.(value,{source:'speech',encounterId:r.speechEncounterId,
      connectionEpoch:evidence?.connectionEpoch,turnId:evidence?.turnId,eventId:evidence?.turnId+':final',
      ...(boundaryOnly?{boundaryOnly:true}:{}),
      speaker:'user',final:true,expectedLocale:r.locale,providerLocale:evidence?.inputLanguage,reviewAvailable:Boolean(audioParts)&&propsRef.current.speechReviewConsent===true})
    if(decision?.transcriptReview){
      if(propsRef.current.speechReviewConsent===true&&audioParts&&(decision.observationOnly!==true||propsRef.current.speechReviewAll===true)){
        const reviewProvider=propsRef.current.speechReviewProvider
        r.speechReviewQueue??=createSpeechReviewQueue({request:requestSpeechReview,onResult:(id,text,model)=>{
          if(runtime.current===r&&!r.ended&&propsRef.current.speechReviewConsent===true&&propsRef.current.speechReviewProvider===reviewProvider)propsRef.current.onSpeechReviewCandidate?.(id,r.paused?'':text,r.paused?'':model)
        }})
        if(!r.speechReviewQueue.offer({id:decision.transcriptReview,parts:audioParts,capturedAt:audioClip.capturedAt,locale:r.locale,provider:reviewProvider,observationOnly:decision.observationOnly===true,long:process.env.NEXT_PUBLIC_HH_MY_COACH_STT_LONG_REVIEW_ENABLED==='true'&&reviewProvider!=='gemini'}))propsRef.current.onSpeechReviewCandidate?.(decision.transcriptReview,'')
      }else propsRef.current.onSpeechReviewCandidate?.(decision.transcriptReview,'')
      if(decision.observationOnly!==true){r.lastAssistantTurnFinished=false;r.pendingDirectorHint='';return false}
    }
    if(decision===true&&!boundaryOnly){stop();return true}
    r.history.push({role:'user',content:value})
    r.history=r.history.slice(-20)
    r.openingHistory.push(value)
    r.openingHistory=r.openingHistory.slice(0,33)
    r.lastAssistantTurnFinished=false
    r.pendingDirectorHint=''
    if(!boundaryOnly)void checkpoint(r,value,preceding)
    return false
  }
  function commitOutput(r){
    const value=audioTranscription(r.outputText)
    r.outputText=''
    propsRef.current.onOutputInterim?.('')
    if(!value||r.ended)return
    // Unheard/partial speech is retained in the private transcript, not fed
    // back to the Director as a completed spoken assistant turn.
    // Retain restrictive tags on legacy playback runtimes and approved course replies.
    const requestedSavedContext=Boolean(r.contextSentKey||r.claritySelection?.memorySelection||r.claritySelection?.materialSelection||r.clarityOpeningMemoryStageToken)
    if(!r.interrupted&&!requestedSavedContext){r.history.push({role:'assistant',content:value});r.history=r.history.slice(-20);for(const id of coachCharacterObservedIds([{role:'assistant',content:value}]))r.characterSeenIds.add(id)}
    // An archive-bearing reply is not reusable provider history.
    if(r.hadAudio&&!r.outputWithoutAudio)r.lastAudibleCaption=value
    if(r.inputEvidence?.afterBoundary)r.inputEvidence.replyPublished=true
    propsRef.current.onOutputFinal?.(value,{interrupted:r.interrupted,requestedSavedContext})
    r.interrupted=false
  }
  // Deliver public Director cues only after the
  // previous audible assistant turn ends and the human microphone is idle.
  // clientContent can interrupt a Google model, even with turnComplete:false.
  function invalidateDirectorSideband(r){
    if(r.sidebandTimer){clearTimeout(r.sidebandTimer);r.sidebandTimer=null}
    r.pendingDirectorHint='';r.latestDirectorHint=''
  }
  function canSendSideband(r){
    return !r.claritySelection&&!r.ended&&!r.paused&&r.ready&&r.socket?.readyState===1&&
      r.lastAssistantTurnFinished&&!r.speaking&&!r.humanTurnPending&&!r.player?.playing&&
      (r.socket.bufferedAmount||0)<=200000&&
      !r.modelTurnComplete&&!r.pendingAudio?.length&&!r.inputText&&!r.interimInput&&!r.postBarge&&
      !r.bargeDetector.userActive&&!r.reconnectSoon&&
      Date.now()-(r.lastHumanAudioAt||0)>350
  }
  function flushSideband(r){
    if(!canSendSideband(r)){
      if(!r.ended&&!r.paused&&r.ready&&r.lastAssistantTurnFinished&&
         r.pendingDirectorHint&&
         Date.now()-(r.lastHumanAudioAt||0)<=350&&!r.sidebandTimer){
        r.sidebandTimer=setTimeout(()=>{
          r.sidebandTimer=null
          if(!r.ended)flushSideband(r)
        },400)
      }
      return
    }
    if(r.sidebandTimer){clearTimeout(r.sidebandTimer);r.sidebandTimer=null}
    if(r.pendingDirectorHint){
      try{
        const packet=geminiLiveDirectorMessage(r.pendingDirectorHint)
        if(sendSocket(r,packet)){r.lastSentDirectorHint=r.pendingDirectorHint;r.pendingDirectorHint=''}
      }catch{r.pendingDirectorHint=''}
    }
  }
  // A generated/queued assistant turn is not completed until its last PCM
  // source finishes playing. Do not tell the Director it was fully heard early.
  function finishAudibleTurn(r){
    if(r.ended||!r.modelTurnComplete||r.player?.playing||r.pendingAudio?.length)return
    // A final ASR segment can arrive after turnComplete while PCM drains.
    // The old reply has not yet been published, so it still owns this input.
    if(r.inputEvidence?.afterBoundary&&!r.inputEvidence.replyPublished&&!r.interimInput&&
       (r.inputText||r.inputEvidence.captionRejected)&&commitInput(r,true))return
    // The provider turn boundary has arrived. A late local playback failure
    // must not keep the next reply behind the interrupted turn's audio gate.
    r.audioGate?.accept({turnComplete:true})
    // An empty boundary after a cut is not an audible answer to the human.
    if(r.awaitingBargeReply&&!r.hadAudio&&!r.outputText&&!r.outputWithoutAudio){
      r.modelTurnComplete=false
      r.lastAssistantTurnFinished=false
      return
    }
    if(r.hadAudio||r.outputWithoutAudio||r.outputText)r.humanTurnPending=false
    const missingAudio=Boolean(r.outputText&&!r.hadAudio&&!r.outputWithoutAudio&&!r.interrupted)
    if(r.hadAudio||r.outputWithoutAudio||missingAudio)r.replyWatch?.clear()
    if(r.outputText){
      if(!r.hadAudio||r.outputWithoutAudio)r.interrupted=true
      commitOutput(r)
    }
    r.modelTurnComplete=false
    r.hadAudio=false
    r.outputWithoutAudio=false
    r.lastAssistantTurnFinished=true
    // A late terminal boundary cannot reopen the output during a parked turn.
    r.player?.setVolume?.(r.paused?0:1)
    if(r.resumeAfterDrain){r.resumeAfterDrain=false;scheduleReconnect(r)}
    else if(missingAudio&&!r.paused)recoverStalledReply(r,t.noReplyAudio)
    else if(r.reconnectSoon)maybeReconnectOnGoAway(r)
    else{phaseChange('listening');flushSideband(r)}
  }
  function maybeReconnectOnGoAway(r){
    if(!r.reconnectSoon||r.ended||r.paused||r.reconnects>=3||!r.resumeHandle||r.checkpointCurrent!==true||
      !r.lastAssistantTurnFinished||r.humanTurnPending||r.speaking||r.modelTurnComplete||
      r.player?.playing||r.pendingAudio?.length||r.inputText||r.interimInput||r.bargeDetector.userActive||
      Date.now()-(r.lastHumanAudioAt||0)<=350)return
    r.reconnectSoon=false
    notify(t.reconnecting)
    try{if(r.socket?.readyState===1)r.socket.close(1000,'session-resume')}catch{}
  }
  // The provider may keep the socket open but never finish a reply. A single
  // same-session recovery is allowed; do not mint credentials, replay private
  // speech, or silently start another conversation. The last checkpoint may
  // precede the missing utterance, so disclose that possible gap on resume.
  function recoverStalledReply(r,missingNotice=t.replyStalled){
    if(r.ended||r.paused||runtime.current!==r||!r.ready)return
    const relay=r.claritySelection||r.nativeAcquaintance||r.expressIntro
    if(!relay&&r.socket?.readyState!==1)return
    if(r.greetingTimer){clearTimeout(r.greetingTimer);r.greetingTimer=null}
    // The model may honor a request for silence without a completion
    // packet. Only the ordinary microphone/echo validator can accept it.
    if(retireQuietRequest(r))return
    if(!relay&&geminiLiveCanResumeStalledReply(r)){
      r.stallRecoveryUsed=true
      r.checkpointCurrent=false
      notify(t.reconnecting)
      try{r.socket.close(1000,'session-resume');return}catch{}
    }
    // Keep a final microphone caption in the archive even if no model reply
    // arrives. Unfinished recognition remains an editable unconfirmed draft.
    if(r.inputEvidence)retainFinalizedInput(r)
    // A relay cannot be re-opened by the browser. Retire the old turn in
    // place, including a lost cancellation ACK. A late piece of that turn
    // cannot open the next reply without fresh human input.
    if(r.humanTurnPending||r.awaitingBargeReply||r.audioGate?.blocked||r.outputText||r.hadAudio){
      if(r.outputText){r.interrupted=true;commitOutput(r)}
      r.stalledAwaitInput=true
      r.speaking=false;r.hadAudio=false;r.outputWithoutAudio=false;r.modelTurnComplete=false
      r.postBarge=false;r.awaitingBargeReply=false;r.humanTurnPending=false
      r.lastAssistantTurnFinished=false
    }
    r.playbackNoticeShown=true
    notify(missingNotice)
    phaseChange('listening')
  }
  function retireQuietRequest(r){
    if(!r.humanTurnPending||r.hadAudio||r.outputText||!r.inputEvidence||!r.inputExplicitFinal||
       r.inputUnfinished||r.interimInput||r.inputEvidence.captionRejected||r.inputEvidence.replyPublished||
       !(isExplicitReflectionRequest(r.inputText)||advanceCoachConversationNeeds(null,r.inputText).listeningRequested))return false
    retainFinalizedInput(r)
    if(r.humanTurnPending)return false
    r.stalledAwaitInput=true
    phaseChange('listening')
    return true
  }
  // A local playback fault only retires the current reply. Preserve the live
  // microphone/socket, reject its late packets, and never call unheard text
  // a completed spoken answer. No token, model retry or quota slot is spent.
  function discardAudioTurn(r){
    if(r.ended)return
    r.player?.stop()
    r.pendingAudio=[];r.pendingAudioChars=0
    r.speaking=false
    r.outputWithoutAudio=true
    r.audioGate.interrupt()
    const partial=r.outputText
    if(partial){r.interrupted=true;commitOutput(r)}
    propsRef.current.onOutputInterim?.('')
    propsRef.current.onInterrupted?.(partial)
    r.playbackNoticeShown=true
    notify(t.playbackInterrupted)
    phaseChange('listening')
    if(r.modelTurnComplete)finishAudibleTurn(r)
  }
  // iOS Safari may suspend its output after the async vendor setup. Hold a
  // bounded, in-tab PCM tail; never call held audio heard or store it remotely.
  function flushPendingAudio(r){
    if(r.ended||r.paused||r.context.state!=='running')return false
    try{if(r.player.resume?.()===false)return false}
    catch{discardAudioTurn(r);return false}
    let queued=r.player.playing
    while(r.pendingAudio.length){
      const part=r.pendingAudio[0]
      try{
        r.turnTiming?.gateRelease(performance.now())
        if(!r.player.append(part)){
          if(r.context.state!=='running'){requestAudioResume(r);return false}
          discardAudioTurn(r);return false
        }
      }catch{discardAudioTurn(r);return false}
      r.pendingAudio.shift()
      r.pendingAudioChars-=part.length
      queued=true;r.hadAudio=true
    }
    setAudioNeedsGesture(false)
    r.audioNoticeShown=false
    if(queued){
      r.firstAudio=true
      if(r.greetingTimer)clearTimeout(r.greetingTimer)
      r.speaking=true
      notify('')
      r.playbackNoticeShown=false
      phaseChange('speaking')
    }
    if(r.modelTurnComplete&&!r.player?.playing)finishAudibleTurn(r)
    return true
  }
  function canRecoverLiveAudio(r){
    return !r.ended&&!r.paused&&runtime.current===r&&
      (typeof document==='undefined'||document.visibilityState!=='hidden')
  }
  function refreshLiveAudioRoute(r,force=false){
    if(!canRecoverLiveAudio(r)||typeof navigator==='undefined')return
    const epoch=r.pauseEpoch
    const reselect=force&&!r.routePrimed
    if(reselect)r.routePrimed=true
    refreshCoachLiveDuplex(navigator,()=>canRecoverLiveAudio(r)&&r.pauseEpoch===epoch,reselect)
  }
  function requestAudioResume(r){
    if(!canRecoverLiveAudio(r)||r.audioResumeAttempt||r.context.state==='running'||
       r.context.state==='closed')return
    refreshLiveAudioRoute(r,true)
    const attempt={}
    r.audioResumeAttempt=attempt
    const settled=()=>{
      if(r.paused&&!r.ended&&runtime.current===r&&!r.resumeInFlight&&r.context.state==='running'){
        try{void r.context.suspend?.().catch?.(()=>{})}catch{}
      }
      if(r.audioResumeAttempt!==attempt)return
      r.audioResumeAttempt=null
      if(!canRecoverLiveAudio(r))return
      if(r.context.state==='running')flushPendingAudio(r)
      else{setAudioNeedsGesture(true);notify(t.audioUnavailable)}
    }
    try{
      Promise.resolve(r.context.resume?.()).then(settled,settled)
    }catch{settled()}
  }
  function watchLiveAudioSession(r){
    const session=navigator.audioSession
    if(!session?.addEventListener)return
    let previous=session.state
    session.addEventListener('statechange',()=>{
      const state=session.state
      if(state===previous)return
      previous=state
      if(!canRecoverLiveAudio(r)||(!r.ready&&!r.resumeAfterDrain))return
      if(state==='interrupted'){r.routePrimed=false;return}
      if(state!=='active')return
      // The OS can return the device without changing the Web Audio state or
      // settling the resume requested during the interruption.
      r.audioResumeAttempt=null
      handleAudioContextState(r)
    },{signal:r.abort.signal})
  }
  // Safari can interrupt an already scheduled reply without delivering another
  // PCM packet. Observe the output context itself, not only incoming frames.
  function handleAudioContextState(r){
    if(!canRecoverLiveAudio(r)||(!r.ready&&!r.resumeAfterDrain))return
    if(r.context.state==='running'){
      refreshLiveAudioRoute(r,Boolean(r.pendingAudio.length||r.player?.playing))
      if(r.pendingAudio.length||r.player?.playing)flushPendingAudio(r)
      else if(r.audioNoticeShown){r.audioNoticeShown=false;setAudioNeedsGesture(false);notify('')}
      return
    }
    if(r.context.state==='closed')return
    if(!r.audioNoticeShown){r.routePrimed=false;r.audioNoticeShown=true;notify(t.audioRoute)}
    setAudioNeedsGesture(true)
    requestAudioResume(r)
  }
  function holdAudioPart(r,part){
    if(r.pendingAudio.length>=MAX_PENDING_AUDIO_CHUNKS||
       r.pendingAudioChars+part.length>MAX_PENDING_AUDIO_CHARS){
      discardAudioTurn(r)
      if(!r.paused)setAudioNeedsGesture(true)
      return 'dropped'
    }
    r.pendingAudio.push(part)
    r.pendingAudioChars+=part.length
    if(r.paused)return 'held'
    if(!r.audioNoticeShown){notify(t.audioRoute);r.audioNoticeShown=true}
    setAudioNeedsGesture(true)
    requestAudioResume(r)
    return 'held'
  }
  function queueLivePart(r,part){
    if(r.outputWithoutAudio)return 'dropped'
    // A provider packet can arrive after backgrounding. Keep the bounded tail
    // but leave the gain and local audio route untouched until verified Play.
    if(r.paused)return holdAudioPart(r,part)
    if(!r.hadAudio&&!r.pendingAudio.length){
      // A new reply needs its own overlap admission. Streaming chunks of the
      // same reply must not reset a microphone probe already in progress.
      r.duplexCapture?.reset()
      r.player?.setVolume?.(1)
      refreshLiveAudioRoute(r,!r.routePrimed)
    }
    if(r.context.state!=='running')return holdAudioPart(r,part)
    if(r.pendingAudio.length&&!flushPendingAudio(r)){
      if(!r.outputWithoutAudio&&r.context.state!=='running')return holdAudioPart(r,part)
      return 'dropped'
    }
    try{
      r.turnTiming?.gateRelease(performance.now())
      if(r.player.append(part)){
        r.hadAudio=true
        if(r.playbackNoticeShown){notify('');r.playbackNoticeShown=false}
        return 'queued'
      }
      if(r.context.state!=='running')return holdAudioPart(r,part)
    }catch{/* Retire only this unplayable reply, never the live connection. */}
    discardAudioTurn(r)
    return 'dropped'
  }
  function sendInitialLiveCue(r,setupPacket){
    if(r.ended||r.introSent||!r.ready)return
    if(r.paused){r.deferredSetupPacket=setupPacket;return}
    try{
      const cue=r.expressIntro?geminiLiveTextMessage('[APPLICATION EXPRESS START EVENT — NOT HUMAN SPEECH] Begin the short welcome.'):
        r.continuing?geminiLiveContinueMessage():geminiLiveStartMessage()
      if(!sendSocket(r,cue))throw Error('OPENING_SEND_FAILED')
    }catch{notify(t.failure);stop();return}
    r.introSent=true
    phaseChange('thinking')
    r.replyWatch?.touch()
    r.greetingTimer=setTimeout(()=>{
      if(!r.ended&&!r.firstAudio)notify(t.greetingLate)
    },10000)
  }
  function handleAudio(r,packet){
    if(r.ended)return
    let frame
    try{frame=readGeminiLiveServerMessage(packet,r.locale)}catch{notify(t.failure);return}
    if(!r.expressIntro&&frame.resumable!==null){
      r.checkpointCurrent=frame.resumable
      if(frame.resumable)r.resumeHandle=frame.resumeHandle
    }
    if(frame.setupComplete){
      if(!r.ready&&!r.paused&&r.speechEpoch>1){
        // A replacement socket must never inherit a previous processor's
        // queued events, partial worklet block or resampler interpolation.
        try{r.renewCapture?.()}catch{notify(t.captureFailure);stop();return}
      }
      r.ready=true
      if(r.paused){r.deferredSetupPacket=packet;return}
      r.interrupted=false
      if(!r.sessionStarted){
        r.sessionStarted=true
        propsRef.current.onSessionStart?.(r.expressIntro?r.expressDeadline:undefined)
      }
      // One Play-triggered app control event. It is never a human statement,
      // consent, name or archived memory; do not repeat it on reconnect.
      if(!r.introSent){
        sendInitialLiveCue(r,packet)
      }else{
        phaseChange('listening')
        notify(r.checkpointCurrent===false?t.resumedEarlier:'')
        // Same logical conversation: restore only the last server-reviewed
        // checkpoint, not archived facts or an artificial new user utterance.
        r.pendingDirectorHint='';r.latestDirectorHint=''
        if(r.parkedWelcomePending)sendParkedWelcome(r)
        flushSideband(r)
      }
      if(r.context.state!=='running')handleAudioContextState(r)
      return
    }
    if(!r.ready)return
    if(discardOrdinaryIdleParkedFrame(r,frame)){if(frame.goAway)r.reconnectSoon=true;return}
    // Captions can arrive with, before or after the model reply. Only local
    // mic speech that survived the playback echo gate and reached this socket
    // can supply a client turn. Interim ASR is exclusively a preview.
    const oldInput=Number.isFinite(frame.inputEnd)&&Number.isFinite(r.lastInputEnd)&&frame.inputEnd<=r.lastInputEnd
    if((frame.input||frame.interim||frame.inputRejected||typeof frame.inputFinished==='boolean')&&!oldInput&&!r.paused&&r.inputEvidence&&
       Date.now()-r.inputEvidence.sentAt<=MAX_INPUT_CAPTION_DELAY_MS){
      if(frame.inputRejected){r.inputEvidence.captionRejected=true;r.pendingInputCaption=null;r.inputExplicitFinal=false}
      if(frame.input){
        r.inputText=assembleGeminiInputCaption(r.inputEvidence,r.inputText,frame)
        if(frame.inputLanguage)r.inputEvidence.inputLanguage=frame.inputLanguage
        r.interimInput=frame.interim||''
        r.pendingInputCaption=null;r.inputUnfinished=Boolean(frame.interim)
        r.inputExplicitFinal=frame.inputFinished===true&&!r.inputUnfinished
      }else if(frame.inputFinished===true&&!frame.interim){
        // Only a buffered inputTranscription can be finalized by its marker;
        // interimInputTranscription never supplies a confirmed segment.
        if(r.pendingInputCaption){
          const pending=r.pendingInputCaption
          r.inputText=assembleGeminiInputCaption(r.inputEvidence,r.inputText,pending)
          if(frame.inputLanguage||pending.inputLanguage)r.inputEvidence.inputLanguage=frame.inputLanguage||pending.inputLanguage
          r.interimInput='';r.pendingInputCaption=null;r.inputUnfinished=false
          r.inputExplicitFinal=Boolean(r.inputText)&&!r.inputEvidence.captionRejected
        }else if(r.inputText&&!r.interimInput&&!r.inputUnfinished)r.inputExplicitFinal=true
      }else if(frame.interim){
        r.interimInput=frame.interim;r.inputUnfinished=true;r.inputExplicitFinal=false
        r.pendingInputCaption=frame.inputPending&&!frame.separateInterim?{...frame,input:frame.inputPending}:null
      }else if(frame.inputFinished===false){r.inputUnfinished=true;r.inputExplicitFinal=false;r.pendingInputCaption=null}
      if((r.inputText||'').length+(r.interimInput||'').length>8000){
        r.inputEvidence.captionRejected=true
        r.interimInput=''
      }
      if(r.inputEvidence.captionRejected)r.turnTiming?.discard()
      else if(r.inputExplicitFinal)r.turnTiming?.finalAsr(performance.now())
      if(r.postBarge){
        if(!r.awaitingBargeReply)r.replyWatch?.touch(5000)
        r.awaitingBargeReply=true
        r.lastAssistantTurnFinished=false
      }else if(!r.inputEvidence.afterBoundary&&r.replyWatch?.deadline==null)r.replyWatch?.touch()
      const preview=appendGeminiLiveTranscript(r.inputText,r.interimInput)
      propsRef.current.onInputInterim?.(r.inputEvidence.captionRejected||suspectSpokenLanguage(preview,r.locale,frame.inputLanguage)?'':preview)
      if((frame.input||frame.inputFinished===true)&&r.inputEvidence.afterBoundary&&r.inputEvidence.replyPublished){
        // Late captions after the coach reply was published cannot be bound
        // safely to another question. Preserve an editable draft instead.
        preserveUnconfirmedInput(r)
      }
    }
    if(frame.goAway)r.reconnectSoon=true
    if(r.stalledAwaitInput)return
    if(frame.interrupted){
      // A closed provider turn can still have several seconds of scheduled
      // speech. Real barge-in already cuts it locally before sending the mic.
      if(r.modelTurnComplete&&(r.player?.playing||r.pendingAudio?.length)&&!r.postBarge&&!r.bargeDetector.userActive)return
      interrupt()
      r.postBarge=true
      r.lastAssistantTurnFinished=false
      if(r.inputText||r.bargeDetector.userActive){
        if(!r.awaitingBargeReply)r.replyWatch?.touch(5000)
        r.awaitingBargeReply=true
      }
      r.audioGate.accept(frame) // Gemini acknowledged the cut; flush queued network audio.
      if(r.outputText){r.interrupted=true;commitOutput(r)}
      r.modelTurnComplete=false
      r.pendingAudio=[];r.pendingAudioChars=0
      r.outputWithoutAudio=false;r.hadAudio=false
      r.interrupted=false
      phaseChange('listening')
      return
    }
    // Gemini 3.1 may NOT emit interrupted if the person was already talking
    // before the model turn. Protect the microphone's active human turn here.
    // Output transcription may arrive before PCM. If the human is already
    // speaking, suppress both so discarded words cannot become a new reply.
    if((frame.audio?.length||frame.output)&&r.bargeDetector.userActive){
      r.postBarge=true
      r.lastAssistantTurnFinished=false
      if(!r.awaitingBargeReply)r.replyWatch?.touch(5000)
      r.awaitingBargeReply=true
      if(r.speaking||r.player?.playing)interrupt()
      else{
        r.audioGate.interrupt()
        r.outputText=''
        propsRef.current.onOutputInterim?.('')
      }
    }
    const allowAudio=r.audioGate.accept(frame)
    // The blocked old turn can acknowledge the cut, but must not commit the
    // new input, mark the assistant idle, flush Director hints or reset the
    // short reply deadline. Its PCM and captions remain discarded.
    if(!allowAudio&&r.postBarge)return
    // First PCM or output text is not a final user-caption boundary.
    if(frame.output&&allowAudio){
      r.outputText=appendGeminiLiveTranscript(r.outputText,frame.output)
      propsRef.current.onOutputInterim?.(r.outputText)
    }
    if(frame.audio?.length){
      if(allowAudio){
        r.turnTiming?.providerAudio(performance.now())
        let outcome='dropped'
        for(const part of frame.audio){
          const status=queueLivePart(r,part)
          if(status==='dropped'){outcome='dropped';break}
          if(status==='queued')outcome='queued'
          else if(status==='held'&&outcome!=='queued')outcome='held'
        }
        if(outcome==='queued'||outcome==='held'){
          // Fresh accepted audio, not late ASR or a cancelled turn boundary,
          // ends the post-barge deadline. Normal playback recovery takes over.
          r.postBarge=false;r.awaitingBargeReply=false
          r.replyWatch?.touch()
        }
        if(outcome==='queued'){
          r.firstAudio=true
          if(r.greetingTimer)clearTimeout(r.greetingTimer)
          r.speaking=true
          phaseChange('speaking')
        }else if(outcome==='held')phaseChange('loading')
      }
    }
    if(frame.turnComplete){
      if(r.nativeAcquaintance?.mode==='smart-start')r.inputEvidence=null
      if(r.awaitingBargeReply&&!r.hadAudio&&!r.outputText&&!r.outputWithoutAudio)return
      if(r.inputEvidence&&(r.inputEvidence.captionRejected||r.inputText&&!r.interimInput)&&commitInput(r,true))return
      // No final text (or an unfinished suffix) can follow a model boundary.
      // Allow one late boundary while the current microphone turn is owned.
      if(r.inputEvidence){
        if(r.inputEvidence.afterBoundary){
          preserveUnconfirmedInput(r)
          notify(t.clarifySpeech)
        }else r.inputEvidence.afterBoundary=true
      }
      if(r.hadAudio||r.pendingAudio?.length)r.turnTiming?.providerComplete(performance.now())
      else r.turnTiming?.discard()
      r.modelTurnComplete=true
      finishAudibleTurn(r)
    }
    if(r.reconnectSoon)maybeReconnectOnGoAway(r)
  }
  function capture(r,chunk){
    if(r.ended||r.paused||!r.ready||!r.introSent||((r.claritySelection||r.nativeAcquaintance||r.expressIntro)?!r.clarityRelay?.snapshot().canSendAudio:r.socket?.readyState!==1))return
    // An interrupted or revoked hardware source can keep delivering zero
    // frames. Never forward those frames as fresh microphone input.
    const tracks=r.stream?.getAudioTracks?.()
    if(tracks&&!tracks.some(track=>track.readyState==='live'&&track.enabled&&track.muted!==true)){
      propsRef.current.onMicLevel?.(0)
      return
    }
    const audio=chunk instanceof Float32Array?chunk:new Float32Array(chunk)
    if(!audio.length)return
    if(r.nativeAcquaintance?.mode!=='smart-start'&&r.inputEvidence&&
       Date.now()-r.inputEvidence.sentAt>MAX_INPUT_CAPTION_DELAY_MS&&!retireQuietRequest(r)){
      retainFinalizedInput(r)
      notify(t.clarifySpeech)
    }
    if(!r.claritySelection&&!r.nativeAcquaintance&&!r.expressIntro&&r.socket.bufferedAmount>MAX_BUFFERED_SOCKET_BYTES){
      r.pendingMic.length=0
      r.duplexCapture.reset()
      r.bargeDetector=new GeminiLiveBargeDetector()
      r.player.setVolume(1)
      r.speechReviewBuffer?.invalidate()
      r.turnTiming?.discard()
      r.backpressureChunks=(r.backpressureChunks||0)+1
      if(r.backpressureChunks===6)notify(t.networkSlow)
      // An explicit text fallback is safer than silent lost microphone seconds.
      if(r.backpressureChunks>30){notify(t.failure);stop()}
      return
    }
    r.backpressureChunks=0
    const speakerSafe=r.allowAcousticBargeIn===false
    const speakerBlocked=r.speakerGuard.blocks(performance.now(),Boolean(r.speaking||r.player.playing||r.pendingAudio?.length))
    const echoRecent=r.player.reference.recent(r.context.currentTime)
    const protectedPlayback=speakerBlocked||echoRecent
    // An explicit opt-out retains strict turn taking, including its echo tail.
    if(speakerSafe&&protectedPlayback){
      if(!r.speakerCaptureHeld){
        r.speakerCaptureHeld=true
        r.pendingMic.length=0
        r.duplexCapture.reset()
        r.bargeDetector=new GeminiLiveBargeDetector()
        r.resampler=new GeminiLivePcmResampler(r.context.sampleRate)
      }
      propsRef.current.onMicLevel?.(0)
      return
    }
    if(r.speakerCaptureHeld){
      r.speakerCaptureHeld=false
      r.resampler=new GeminiLivePcmResampler(r.context.sampleRate)
    }
    const level=geminiLiveAudioRms(audio)
    const residual=protectedPlayback&&echoRecent?
      r.player.reference.residualLevel(audio,r.context.sampleRate,r.context.currentTime):null
    const micLevel=residual??level
    propsRef.current.onMicLevel?.(Math.max(0,Math.min(1,micLevel*4)))
    const frameMs=1000*audio.length/r.context.sampleRate
    const admission=speakerSafe?{action:null,frames:[{samples:audio,level:micLevel,ms:frameMs}]}:
      r.duplexCapture.sample({samples:audio,level,residual,frameMs,blocked:protectedPlayback,
        audible:r.player.playing&&!r.player.userMuted,echoRecent,weakSpeech:residual!==null&&r.player.reference.weakSpeech})
    // The candidate is entirely silent to the output graph. A confirmed
    // quieter caller may stop local playback before any clean mic frame is
    // available; do not manufacture provider or ASR evidence for that cut.
    if(admission.action==='interrupt')r.player.reference.confirmHumanCut(r.context.currentTime)
    if(admission.action==='interrupt'&&!admission.frames.length)interrupt()
    for(let i=0;i<admission.frames.length;i++){
      if(!captureAdmittedFrame(r,admission.frames[i],protectedPlayback,
        (admission.action==='interrupt'||admission.action==='onset')&&i===0,
        admission.action==='onset'))return
    }
    if(r.reconnectSoon)maybeReconnectOnGoAway(r)
  }
  function captureAdmittedFrame(r,frame,protectedPlayback,admittedOnset=false,alreadyCut=false){
    const wasUserActive=r.bargeDetector.userActive
    // interrupt() clears outputText. Preserve the words playing at this onset
    // so matching captions still remain outside verified client evidence.
    const playbackOverlap=!wasUserActive&&protectedPlayback&&!r.player.userMuted
    const playbackText=playbackOverlap?r.outputText||(!r.player.playing&&!r.speaking?r.lastAudibleCaption:''):''
    if(admittedOnset){
      r.bargeDetector.userActive=true
      r.bargeDetector.candidateMs=240
      r.bargeDetector.quietMs=0
    }
    const event=admittedOnset?'interrupt':r.bargeDetector.sample(frame.level,false,frame.ms)
    if(event==='interrupt'&&!alreadyCut)interrupt()
    else if(event==='restore')r.player.setVolume(1)
    if((!protectedPlayback&&frame.level>=.013)||r.bargeDetector.userActive)r.lastHumanAudioAt=Date.now()
    if(r.awaitingBargeReply&&r.currentPhase==='listening'&&
       !r.bargeDetector.userActive&&Date.now()-(r.lastHumanAudioAt||0)>900)
      phaseChange('thinking')
    let pcm
    try{pcm=r.resampler.push(frame.samples)}catch{return true}
    if(!pcm.length)return true
    const sent=sendSocket(r,geminiLivePcmMessage(pcm))
    if(!sent){
      // A failed send cannot authorize ASR or leave an admitted onset behind
      // for another connection. Only newly captured speech may try again.
      r.duplexCapture.reset()
      r.bargeDetector=new GeminiLiveBargeDetector()
      r.resampler=new GeminiLivePcmResampler(r.context.sampleRate)
      r.player.setVolume(1)
      r.speechReviewBuffer?.invalidate()
      r.turnTiming?.discard()
      return false
    }
    // Only successful provider sends count. The detector remains active
    // through a silence tail, which is not the end-of-speech timestamp.
    if(r.turnTiming&&!r.player.userMuted){
      const at=performance.now()
      if(!protectedPlayback&&!wasUserActive)r.turnTiming.micEligible(at)
      if(event==='interrupt'||(event==='active'&&!wasUserActive))r.turnTiming.begin(at)
      else if(event==='active'&&frame.level>=.013)r.turnTiming.voiced(at)
    }
    if(event==='active'||event==='interrupt'){
      // Never wait for a second ASR decision here. The next answer can
      // begin with PCM before the caption arrives, including on a relay.
      if(r.stalledAwaitInput){r.stalledAwaitInput=false;r.audioGate=new GeminiLiveBargeGate()}
      r.lastAssistantTurnFinished=false;r.humanTurnPending=true
      if(r.postBarge)r.awaitingBargeReply=true
      // Only successfully sent speech extends the reply deadline. Neither a
      // speculative probe nor stale provider packets can keep it alive.
      r.replyWatch?.touch(r.awaitingBargeReply?5000:undefined)
      const sentAt=Date.now()
      // Only confirmed audio that actually reached Gemini can extend the
      // stall window; isolated room sounds are still respected by sidebands.
      r.lastAdmittedVoiceAt=sentAt
      if(!wasUserActive){
        r.liveTurnEpoch=(r.liveTurnEpoch||0)+1
        r.pendingDirectorHint=''
        r.latestDirectorHint=''
        const previous=r.inputEvidence
        if(previous&&(previous.afterBoundary||sentAt-previous.sentAt>MAX_INPUT_CAPTION_DELAY_MS))
          retainFinalizedInput(r)
        if(!r.inputEvidence){
          const sequence=r.speechSequence=(r.speechSequence||0)+1
          r.inputEvidence={sentAt,afterBoundary:false,connectionEpoch:r.speechEpoch,
            turnId:r.speechEncounterId+':'+r.speechEpoch+':'+sequence}
        }
        if(playbackOverlap){
          r.inputEvidence.playbackOverlap=true
          r.inputEvidence.playbackText=playbackText
        }
      }
      if(r.inputEvidence)r.inputEvidence.sentAt=sentAt
    }
    if(propsRef.current.speechReviewConsent===true)
      r.speechReviewBuffer?.append(pcm,r.bargeDetector.userActive||frame.level>=.013)
    return true
  }
  async function installCapture(r,onFrame){
    r.duplexCapture?.reset()
    if(!r.paused)r.player?.setVolume?.(1)
    const ctx=r.context,stream=r.stream,epoch=r.captureEpoch||0
    const stale=()=>r.ended||r.stream!==stream||(r.captureEpoch||0)!==epoch
    let processor
    const deliver=(node,chunk)=>{
      if(stale()||r.processor!==node)return
      onFrame?.(chunk)
      capture(r,chunk)
    }
    const worklet=()=>{
      const node=new window.AudioWorkletNode(ctx,'holistic-gemini-live-capture')
      node.port.onmessage=event=>deliver(node,event.data)
      return node
    }
    const fallback=()=>{
      if(typeof ctx.createScriptProcessor!=='function')throw Error('AUDIO_WORKLET_UNAVAILABLE')
      const blockSize=2**Math.ceil(Math.log2(ctx.sampleRate*.032))
      const node=ctx.createScriptProcessor(blockSize,1,1)
      node.onaudioprocess=event=>deliver(node,new Float32Array(event.inputBuffer.getChannelData(0)))
      return node
    }
    if(ctx.audioWorklet?.addModule&&typeof window.AudioWorkletNode==='function'){
      try{
        if(r.workletReady){
          if(!await r.workletReady)throw Error('AUDIO_WORKLET_UNAVAILABLE')
        }else await ctx.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js')
        if(stale())return false
        processor=worklet()
      }catch{processor=null}
    }
    if(stale())return false
    if(!processor)processor=fallback()
    // Attach the track only after the graph is ready to consume current audio.
    // WebKit can queue old samples in a disconnected MediaStreamAudioSourceNode.
    r.processor=processor
    r.sink=ctx.createGain()
    r.sink.gain.value=0
    r.sink.connect(ctx.destination)
    processor.connect(r.sink)
    r.source=ctx.createMediaStreamSource(stream)
    r.source.connect(processor)
    r.renewCapture=()=>{
      if(stale())throw Error('STALE_MICROPHONE')
      const old=r.processor
      if(old.port)old.port.onmessage=null
      else old.onaudioprocess=null
      r.source.disconnect()
      old.disconnect()
      r.resampler=new GeminiLivePcmResampler(ctx.sampleRate)
      r.processor=old.port?worklet():fallback()
      r.processor.connect(r.sink)
      r.source.connect(r.processor)
    }
    return true
  }

  function retryDirectHandshake(r,socket=null,denied=false){
    if(!canRetryDirectResume(r,{denied,online:typeof navigator==='undefined'||navigator.onLine!==false})){
      failPausedResume(r,{denied});return
    }
    // Detach before close so its delayed close cannot schedule a second retry.
    r.ready=false;r.socket=null
    try{socket?.close(1000,'session-resume-retry')}catch{}
    scheduleReconnect(r)
  }
  function connect(r,token,{resume=false}={}){
    if(r.ended)return
    if(r.paused&&resume){r.resumePending=true;return}
    const handle=resume?r.resumeHandle:null
    if(resume&&!handle){notify(t.connection);stop();return}
    let socket
    try{
      socket=new WebSocket(geminiLiveSocketUrl(token.token))
      // Gemini can send JSON as binary frames. ArrayBuffer keeps decoding synchronous
      // so setup, PCM and interruption stay in their original wire order.
      socket.binaryType='arraybuffer'
    }catch{if(resume)retryDirectHandshake(r);else{notify(t.connection);stop()}return}
    invalidateDirectorSideband(r)
    r.socket=socket
    r.turnTiming?.discard()
    r.speechEpoch=(r.speechEpoch||0)+1
    r.lastInputEnd=null
    r.ready=false
    r.liveToken=token
    if(!resume)r.player?.setVoicePreferences(token.voicePreferences)
    phaseChange('loading')
    const setupTimer=setTimeout(()=>{
      if(!r.ready&&!r.ended&&r.socket===socket){
        if(r.paused)failPausedResume(r)
        else if(resume)retryDirectHandshake(r,socket)
        else{notify(t.setupTimeout);stop()}
      }
    },LIVE_START_TIMEOUT_MS)
    socket.onopen=()=>{
      if(r.ended||r.socket!==socket)return
      try{
        const setup=geminiLiveSetupForToken(token,r)
        if(r.expressIntro)delete setup.setup.sessionResumption
        else if(resume)setup.setup.sessionResumption={handle}
        if(!sendSocket(r,setup))throw Error('SETUP_SEND_FAILED')
      }catch(error){clearTimeout(setupTimer);if(r.paused)failPausedResume(r,{denied:error?.message!=='SETUP_SEND_FAILED'});else if(resume)retryDirectHandshake(r,socket,error?.message!=='SETUP_SEND_FAILED');else{notify(t.setupInvalid);stop()}}
    }
    socket.onmessage=event=>{
      if(r.ended||r.socket!==socket)return
      handleAudio(r,event.data)
      if(r.ready)clearTimeout(setupTimer)
    }
    socket.onerror=()=>{} // Never log token-bearing URLs.
    socket.onclose=event=>{
      clearTimeout(setupTimer)
      if(r.ended||r.socket!==socket)return
      r.ready=false
      r.replyWatch?.clear()
      r.speechReviewBuffer?.clear();r.speechReviewQueue?.cancel();r.speechReviewQueue=null
      r.reconnectSoon=false
      // A complete reply already received from Gemini belongs to the current
      // conversation. Let its queued PCM finish before replacing the socket.
      const denied=event?.code===1008
      if(r.expressIntro){const completed=r.sessionStarted&&Date.now()>=r.expressDeadline;stop();if(completed)propsRef.current.onExpressDeadline?.();else notify(t.connection);return}
      if(r.paused){parkPausedSocket(r,denied);notify(r.resumeUnavailable?t.resumeUnavailable:t.resumeRetry);return}
      if(!denied&&r.reconnects<3&&r.resumeHandle&&r.stream?.active!==false&&
         Date.parse(r.liveToken?.expiresAt)>Date.now()){
        // Retain only verified final ASR as a raw client turn; a partial
        // fragment cannot become the next answer/name on the resumed socket.
        retainFinalizedInput(r)
        if(r.modelTurnComplete&&(r.player?.playing||r.pendingAudio?.length)){
          r.resumeAfterDrain=true
          return
        }
        if(r.modelTurnComplete)finishAudibleTurn(r)
        else if(r.player?.playing||r.speaking||r.pendingAudio?.length)interrupt()
        else if(r.outputText){r.interrupted=true;commitOutput(r)}
        scheduleReconnect(r)
      }else if(resume||r.sessionStarted){failPausedResume(r,{denied})}else{
        notify(denied?t.providerAccess:
          event?.code===1011?t.providerUnavailable:t.connection)
        stop()
      }
    }
  }
  function scheduleReconnect(r){
    if(r.ended||r.reconnectTimer)return
    if(r.paused){r.resumePending=true;return}
    r.reconnects++
    // The old socket cannot deliver an interrupted/turnComplete boundary.
    // Clear its suppression gate so the first resumed reply is audible.
    r.audioGate=new GeminiLiveBargeGate()
    r.duplexCapture?.reset()
    r.bargeDetector=new GeminiLiveBargeDetector()
    r.pendingMic=[]
    r.player?.setVolume(1)
    r.modelTurnComplete=false;r.hadAudio=false;r.outputWithoutAudio=false
    r.lastAssistantTurnFinished=true
    r.postBarge=false;r.awaitingBargeReply=false
    r.stalledAwaitInput=false
    notify(t.reconnecting)
    phaseChange('loading')
    r.reconnectTimer=setTimeout(()=>{
      r.reconnectTimer=null
      if(r.ended)return
      if(r.paused){r.reconnects=Math.max(0,r.reconnects-1);r.resumePending=true;return}
      // Google permits resumption on the original one-use credential until
      // expireTime. Never mint a new logical session or consume another quota.
      if(typeof navigator!=='undefined'&&navigator.onLine===false){
        // No socket attempt was made: do not spend a reconnect on offline time.
        r.reconnects=Math.max(0,r.reconnects-1);failPausedResume(r);return
      }
      if(!r.resumeHandle||!(Date.parse(r.liveToken?.expiresAt)>Date.now())){
        failPausedResume(r);return
      }
      connect(r,r.liveToken,{resume:true})
    },450*r.reconnects)
  }
  async function getToken(r){
    if(r.methodSession&&(!r.prepareMethodSession||!await r.prepareMethodSession()))
      throw Error('GEMINI_LIVE_UNAVAILABLE')
    r.recoveryHeaders=await r.getRecoveryHeaders?.({personaId:r.personaId,courseSessionId:r.courseSessionId,
      ...(r.courseScenarioVersion?{courseScenarioVersion:r.courseScenarioVersion}:{})})
    if(r.ended)throw Error('GEMINI_LIVE_UNAVAILABLE')
    let response
    try{response=await fetch('/api/app/my-coach/live-token',{
      method:'POST',credentials:'same-origin',cache:'no-store',
      signal:r.abort.signal,headers:{'Content-Type':'application/json',...r.recoveryHeaders,...(r.methodSession?{'X-HH-Account-ID':r.methodSession.accountId}:{})},
      body:JSON.stringify({personaId:r.personaId,locale:r.locale,
        ...(r.methodSession?{methodId:r.methodSession.methodId,methodSessionId:r.methodSession.methodSessionId}:{}),
        settings:r.settings,courseSessionId:r.courseSessionId,...(clarityCourseDay(r.courseSessionId)?{dialogueRelease:r.dialogueRelease}:{}),...(r.courseScenarioVersion?{courseScenarioVersion:r.courseScenarioVersion}:{}),voiceName:r.voiceName,consent:true,
        voiceConsent:true,trainingUseConsent:true}),
    })}
    catch{throw Error('GEMINI_LIVE_TOKEN_NETWORK')}
    if(response.status===429)throw Error('GEMINI_LIVE_LIMIT')
    if(response.status===401)throw Error('GEMINI_LIVE_LOGIN')
    if(!response.ok){
      const fault=await response.json().catch(()=>null)
      const reason=typeof fault?.error==='string'?fault.error:''
      if(reason==='COACHING_FREE_DAILY_LIMIT')throw Error('GEMINI_LIVE_DAILY_ALLOWANCE')
      if(response.status===409)throw Error('GEMINI_LIVE_LIMIT')
      if(reason==='MY_COACH_GEMINI_LIVE_AUTH_FAILURE')
        throw Error('GEMINI_LIVE_PROVIDER_ACCESS')
      if(reason==='MY_COACH_GEMINI_LIVE_SETUP_REJECTED')
        throw Error('GEMINI_LIVE_PROVIDER_SETUP')
      if(reason==='MY_COACH_GEMINI_LIVE_MODEL_UNAVAILABLE')
        throw Error('GEMINI_LIVE_PROVIDER_MODEL')
      if(reason==='MY_COACH_GEMINI_LIVE_PROVIDER_UNAVAILABLE')
        throw Error('GEMINI_LIVE_PROVIDER_OUTAGE')
      if(reason==='MY_COACH_GEMINI_LIVE_INVALID')
        throw Error('GEMINI_LIVE_SETUP_INVALID')
      throw Error('GEMINI_LIVE_UNAVAILABLE')
    }
    const data=await response.json().catch(()=>null)
    if(data?.schema!=='HH_GEMINI_LIVE_FREE_TOKEN_V1'||!data.token||!data.model)
      throw Error('GEMINI_LIVE_UNAVAILABLE')
    return data
  }
  function watchMicrophone(r){
    const current=()=>!r.ended&&!r.paused&&!r.relayDraining&&r.stream===stream&&runtime.current===r
    let mutedTimer=null
    const clearMuted=()=>{if(mutedTimer!==null){clearTimeout(mutedTimer);mutedTimer=null}}
    const usable=()=>stream.getAudioTracks().some(track=>track.readyState==='live'&&track.enabled&&track.muted!==true)
    const interrupted=()=>{if(current()){pauseSession();notify(t.micResumeFailed)}}
    function checkMuted(){
      if(!current()||usable()){clearMuted();return}
      // Ignore a brief OS routing mute. A sustained mute is not Listening:
      // pause the original session and let Play acquire fresh capture.
      propsRef.current.onMicLevel?.(0)
      if(mutedTimer===null)mutedTimer=setTimeout(()=>{
        mutedTimer=null
        if(current()&&!usable())interrupted()
      },750)
    }
    const stream=r.stream
    for(const track of stream.getAudioTracks()){
      track.addEventListener('ended',()=>{clearMuted();interrupted()},{once:true})
      track.addEventListener('mute',checkMuted)
      track.addEventListener('unmute',checkMuted)
    }
    r.abort.signal.addEventListener('abort',clearMuted,{once:true})
    // Do not equate an already-muted browser grant with a working microphone.
    if(stream.getAudioTracks().some(track=>track.muted===true))checkMuted()
  }

  // Retire local media immediately; retain the server stop ACK separately.
  // Never reconnect automatically or request another direct provider token.
  function finishCourseMedia(r,nextPhase){
    if(runtime.current!==r)return
    starting.current=false
    r.paused=true;r.ready=false
    // Capture/render callbacks are not the hardware or lease owner. A failed
    // local transcript/UI update must not keep the device or relay running.
    let localFailure=false
    const attempt=fn=>{try{fn();return true}catch{localFailure=true;return false}}
    attempt(()=>preserveUnconfirmedInput(r))
    if(r.outputText){r.interrupted=true;attempt(()=>commitOutput(r))}
    runtime.current=null
    clearTurnAccounting()
    if(!attempt(()=>teardown(r))){
      // Teardown can fail before its normal track release (e.g. a review
      // callback). Invalidate capture and stop actual tracks independently.
      r.ended=true
      attempt(()=>r.abort?.abort())
      attempt(()=>releasePausedCapture(r))
      attempt(()=>{for(const track of r.stream?.getTracks?.()||[])if(track.readyState!=='ended'){
        attempt(()=>{track.enabled=false});attempt(()=>track.stop())
      }})
      attempt(()=>{if(r.context)r.context.onstatechange=null;void r.context?.close?.().catch?.(()=>{})})
      r.pendingMic=[]
      attempt(()=>r.screenWakeLock?.release())
      attempt(()=>r.replyWatch?.clear())
      attempt(()=>r.privateGreeting?.cancel())
      attempt(()=>silence(r))
      attempt(()=>restoreCoachIos27LiveDuplex(navigator))
      for(const timer of ['micPermissionTimer','timer','expressClosingTimer','reconnectTimer','greetingTimer','sidebandTimer'])attempt(()=>clearTimeout(r[timer]))
      attempt(()=>r.cancelAllowanceNotices?.())
      attempt(()=>r.cancelRelayPlaybackDrain?.())
    }
    attempt(()=>setAudioNeedsGesture(false))
    attempt(()=>phaseChange(nextPhase))
    // Do not invent a successful local transcript or server acknowledgement.
    if(localFailure)attempt(()=>notify(t.connection))
  }
  function stopCourseRelay(r,nextPhase='paused',changeCoach=false){
    if(!r||r.ended)return false
    const relay=r.clarityRelay
    if(relay)relayClosing.current=r
    let mediaFailed=false
    try{finishCourseMedia(r,nextPhase)}
    catch{
      mediaFailed=true;r.ended=true;r.ready=false
      if(runtime.current===r){runtime.current=null;clearTurnAccounting()}
      try{releasePausedCapture(r)}catch{}
      try{r.player?.stop()}catch{}
      try{notify(t.connection)}catch{}
    }finally{
      // The course relay owns the server reservation. A local renderer or
      // capture error must never skip the real terminal request.
      if(relay){
        try{if(changeCoach)relay.changeCoach();else relay.pause()}
        catch{
          relayStopUnverified.current=true
          if(relayClosing.current===r)relayClosing.current=null
          try{r.resolveCourseStop?.(false)}catch{}
        }
      }else r.resolveCourseStop?.(!mediaFailed)
    }
    return true
  }
  function finishCourseSegment(changeCoach=false){
    const r=runtime.current?.claritySelection?runtime.current:relayClosing.current
    if(!r)return Promise.resolve(!relayStopUnverified.current)
    const wait=r.courseStopPromise
    if(runtime.current===r)stopCourseRelay(r,'paused',changeCoach)
    return wait||Promise.resolve(false)
  }
  async function connectCourseRelay(r){
    const selected=r.claritySelection
    const {awaitClientTurn=false,...recoveryFields}=await courseRelayRecoveryFields({therapyMode:r.therapyMode,selection:selected,
      personaId:r.personaId,dialogueRelease:r.dialogueRelease,signal:r.abort.signal})
    if(r.ended||r.paused||runtime.current!==r)return
    const body={personaId:r.personaId,locale:r.locale,settings:r.settings,courseSessionId:r.courseSessionId,
      ...recoveryFields,
      voiceName:r.voiceName,consent:true,voiceConsent:true,trainingUseConsent:!r.therapyMode,
      ...(r.methodSession?{methodId:r.methodSession.methodId,methodSessionId:r.methodSession.methodSessionId}:{})}
    // Both course transports reuse the same PCM player, barge-in and pause logic.
    const connect=r.therapyMode?connectAntiStressBrowserRelay:connectClarityBrowserRelay
    r.clarityRelay=connect({selection:{...selected,body},explicitPlay:true,
      isForeground:()=>!r.ended&&!r.paused&&runtime.current===r&&document.visibilityState==='visible',
      onClock:ack=>{
        // Even a late pause ACK belongs to the same owner/run/protocol.
        const callback=r.therapyMode?propsRef.current.onTherapyRelayClock:propsRef.current.onClarityRelayClock
        if(callback?.(ack,selected)!==true)return false
        if(ack.status==='active'&&!r.ended&&!r.paused&&runtime.current===r){
          r.ready=true
          r.speechEncounterId=ack.visitId||r.speechEncounterId
          if(!r.sessionStarted){
            r.sessionStarted=true;r.introSent=true // server sends the opening, not this browser
            propsRef.current.onSessionStart?.()
            if(awaitClientTurn)phaseChange('listening')
            else{phaseChange('thinking');r.replyWatch?.touch()}
          }
        }else r.ready=false
        return true
      },
      onAllowance:level=>{if(runtime.current===r&&!r.ended)notify(coachingAllowanceNoticeText(level,lang))},
      onProvider:packet=>{if(!r.ended&&!r.paused&&runtime.current===r&&r.ready)handleAudio(r,packet)},
      onClosed:receipt=>{
        const current=runtime.current===r
        if(relayClosing.current===r)relayClosing.current=null
        const verified=receipt.terminalVerified===true||receipt.status==='not_started'
        if(!verified)relayStopUnverified.current=true
        r.resolveCourseStop?.(verified)
        if(r.therapyMode)propsRef.current.onTherapyRelayClosed?.(receipt)
        if(current){
          finishCourseMedia(r,receipt.status==='time_limit'?'idle':'paused')
          if(!receipt.terminalVerified)notify(receipt.status==='not_started'?t.failure:t.resumeUnavailable)
        }
      }
    })
  }

  function stopAcquaintanceMedia(r,nextPhase,finish=false){
    if(!r||r.ended)return false
    const relay=r.clarityRelay
    if(r.nativeAcquaintance?.mode==='standard'&&relay?.closed){
      // Stop local capture immediately. Only the server can confirm release.
      const pending=relay.closed
      standardClosing.current=pending
      pending.then(()=>{if(standardClosing.current===pending)standardClosing.current=null})
    }
    // The same terminal request is required even if local presentation
    // unexpectedly fails. Its real receipt remains the authority.
    let stopped=false
    try{finishCourseMedia(r,nextPhase)}
    finally{
      if(finish)stopped=relay?.finish()===true
      else{relay?.pause();stopped=true}
    }
    return stopped
  }

  function finishStandardSession(){
    const r=runtime.current
    if(r?.nativeAcquaintance?.mode==='standard')stopAcquaintanceMedia(r,'idle',true)
    return standardClosing.current
  }

  async function connectExpressRelay(r){
    const headers=r.analysisSelection?null:await r.getRecoveryHeaders?.({personaId:r.personaId})
    if(r.ended||runtime.current!==r)return
    if(!r.analysisSelection&&!headers)throw Error('GEMINI_LIVE_UNAVAILABLE')
    const selection=r.analysisSelection||{mode:'express',sessionId:headers['X-HH-Coach-Session-ID'],recoveryProof:headers['X-HH-Coach-Recovery'],personaId:r.personaId,locale:r.locale,consent:true}
    r.clarityRelay=connectClarityBrowserRelay({
      selection,
      explicitPlay:true,isForeground:()=>!r.ended&&runtime.current===r&&document.visibilityState==='visible',
      onClock:ack=>{
        if(r.ended||runtime.current!==r)return false
        if(ack.status==='time_limit'){propsRef.current.onExpressDeadline?.();return true}
        r.ready=true;r.introSent=true;r.sessionStarted=true;r.expressDeadline=ack.deadlineAt
        propsRef.current.onSessionStart?.(ack.deadlineAt);phaseChange('thinking');r.replyWatch?.touch()
        r.timer=setTimeout(()=>{if(!r.ended){r.ready=false;releasePausedCapture(r);silence(r)}},Math.max(0,ack.deadlineAt-Date.now()))
        return true
      },
      onProvider:packet=>{if(!r.ended&&r.ready&&runtime.current===r)handleAudio(r,packet)},
      onClosed:receipt=>{
        if(runtime.current!==r)return
        finishCourseMedia(r,'idle')
        if(!receipt.terminalVerified&&receipt.reason!=='detached')notify(t.connection)
      },
    })
  }

  async function connectAcquaintanceRelay(r){
    const entry=await r.nativeAcquaintance.prepare(r.abort.signal)
    if(r.ended||runtime.current!==r)return
    if(['smart-start','standard'].includes(r.nativeAcquaintance.mode)){
      const live=r.nativeAcquaintance
      const current=()=>runtime.current===r&&!r.ended&&!r.paused
      r.clarityRelay=connectSmartStartRelay({entry,mode:live.mode,
        onReady:ms=>{
          if(!current()||document.visibilityState==='hidden'){r.clarityRelay.finish();return}
          r.ready=true;r.introSent=true;r.sessionStarted=true
          // The relay requests the opening. Bound silence without sending
          // a second greeting or changing the selection or course clock.
          propsRef.current.onSessionStart?.(Date.now()+ms);phaseChange('thinking');r.replyWatch?.touch()
        },
        onProvider:packet=>{if(current()&&r.ready)handleAudio(r,packet)},
        onChoice:key=>{if(current()&&r.ready)live.onChoice?.(key)},
        onClosing:reason=>{
          if(current()&&reason==='time_limit'){
            r.relayDraining=true;r.ready=false
            r.replyWatch?.clear();releasePausedCapture(r)
            return
          }
          live.onClosing?.()
          if(current())finishCourseMedia(r,'idle')
        },
        onClosed:receipt=>{
          const close=()=>{
            if(current()){
              finishCourseMedia(r,'idle')
              if(!receipt.terminalVerified)notify(t.connection)
            }
            // Pass the exact local entry identity, never as new provider data.
            if(live.mode==='standard')live.onClose?.(receipt,entry)
            else live.onClose?.(receipt)
          }
          if(!current()||!r.modelTurnComplete||!r.player?.playing||r.context?.state!=='running'||
             document.visibilityState!=='visible')return close()
          // Local PCM received before the closed relay may finish. Do not
          // extend the provider lease or label incomplete output as heard.
          r.relayDraining=true;r.ready=false;r.replyWatch?.clear();releasePausedCapture(r)
          r.cancelRelayPlaybackDrain=waitForCoachRelayPlayback({
            current:()=>current()&&document.visibilityState==='visible',
            playing:()=>r.player.playing,
            onDone:close,
          })
        }
      })
      return
    }
    r.clarityRelay=connectClarityBrowserRelay({selection:{...entry,mode:r.nativeAcquaintance.mode==='mini'?'mini':'acquaintance'},explicitPlay:true,
      isForeground:()=>!r.ended&&runtime.current===r&&document.visibilityState==='visible',
      onClock:ack=>{
        if(r.nativeAcquaintance.onClock(ack)===false)return false
        if(ack.status!=='active')return true
        if(r.ended||runtime.current!==r)return false
        r.speechEncounterId=entry.encounterId||entry.protocolId
        r.ready=true;r.introSent=true;r.sessionStarted=true
        propsRef.current.onSessionStart?.();phaseChange('thinking');r.replyWatch?.touch()
        return true
      },
      onAcquaintanceCommit:ack=>propsRef.current.nativeAcquaintance?.onCommit?.(ack),
      onMiniCommit:ack=>propsRef.current.nativeAcquaintance?.onCommit?.(ack),
      onAllowance:level=>{if(runtime.current===r&&!r.ended)notify(coachingAllowanceNoticeText(level,lang))},
      onProvider:packet=>{if(!r.ended&&!r.paused&&runtime.current===r&&r.ready)handleAudio(r,packet)},
      onClosed:receipt=>{
        if(runtime.current===r){
          finishCourseMedia(r,receipt.terminalVerified?'idle':'paused')
          if(!receipt.terminalVerified&&receipt.reason!=='detached')notify(r.nativeAcquaintance.unavailable)
        }
        r.nativeAcquaintance.onClose(receipt)
      },
    })
  }

  async function begin(r,microphone){
    let stage='microphone'
    let tokenDeadline
    try{
      // A browser may leave getUserMedia pending indefinitely. Retire only
      // this attempt and dispose of a late grant before touching the relay.
      const standard=r.nativeAcquaintance?.mode==='standard'
      if(standard)r.micPermissionTimer=setTimeout(()=>{
        if(runtime.current!==r||r.ended||r.stream)return
        notify(t.micResumeFailed)
        stop()
      },30000)
      r.stream=await microphone
      if(standard)clearTimeout(r.micPermissionTimer)
      if(r.ended){for(const track of r.stream?.getTracks()||[])track.stop();return}
      if(standard&&!r.stream.getAudioTracks().some(track=>track.readyState==='live'&&track.enabled)){
        notify(t.micResumeFailed);stop();return
      }
      // Never install capture or connect to Gemini until the local-only name
      // salutation has finished or been cancelled. The microphone cannot
      // transmit the salutation through the provider's audio stream.
      if(r.privateGreeting)await r.privateGreeting.done
      if(r.ended)return
      // Keep both microphone and speaker active even if iPhone is on silent.
      activateCoachIos27LiveDuplex(navigator)
      // Safari can revoke the microphone when a call takes over, privacy is
      // changed, or iOS suspends media. Do not leave a silent "Listening" UI.
      watchMicrophone(r)
      stage='capture'
      if(r.paused)releasePausedCapture(r)
      else await installCapture(r)
      if(r.ended)return
      stage='token'
      if(r.expressIntro){await connectExpressRelay(r);return}
      if(r.nativeAcquaintance){
        tokenDeadline=setTimeout(()=>r.abort.abort(),15000)
        await connectAcquaintanceRelay(r);return
      }
      if(r.claritySelection){
        if(r.methodSession&&(!r.prepareMethodSession||!await r.prepareMethodSession()))throw Error('GEMINI_LIVE_UNAVAILABLE')
        if(r.ended||r.paused)return
        await connectCourseRelay(r);return
      }
      // The socket setup timer only starts after the token response arrives.
      // Bound this request too, including time spent reading its response body.
      tokenDeadline=setTimeout(()=>r.abort.abort(),30000)
      const token=await getToken(r)
      clearTimeout(tokenDeadline)
      if(r.ended)return
      const remainingMs=Date.parse(token.expiresAt)-Date.now()
      if(!Number.isFinite(remainingMs)||remainingMs<=0)throw Error('GEMINI_LIVE_LIMIT')
      connect(r,token)
      if(token.dailyAllowanceEnds===true){
        r.cancelAllowanceNotices=scheduleCoachingAllowanceNotices(Date.parse(token.expiresAt),{
          emit:({level})=>{if(runtime.current===r&&!r.ended&&!r.paused)notify(coachingAllowanceNoticeText(level,lang))}
        })
      }
      r.timer=setTimeout(()=>{
        if(r.ended)return
        if(r.paused||clarityCourseDay(r.courseSessionId)){
          // Credential expiry is not logical course completion or homework proof.
          // The old credential may not be used beyond the configured lifetime.
          r.paused=true
          // Keep the paused UI and transcript; Play must not silently mint again.
          retainFinalizedInput(r)
          if(r.outputText){r.interrupted=true;commitOutput(r)}
          teardown(r);r.resumeUnavailable=true
          phaseChange('paused');notify(t.resumeUnavailable)
        }else{notify((token.dailyAllowanceEnds??token.allowanceLimited)===true?t.allowanceEnded:t.ended);stop()}
      },Math.min(GEMINI_DIRECT_SESSION_MAX_MS,remainingMs))
    }catch(error){
      if(!r.ended){
        if(r.nativeAcquaintance?.mode==='smart-start'&&error?.message==='COACH_VOICE_NOT_ADMITTED'){notify(r.nativeAcquaintance.unavailable);stop();return}
        if(r.nativeAcquaintance&&stage==='token'){
          if(['smart-start','standard'].includes(r.nativeAcquaintance.mode)||r.abort.signal.aborted||error?.message==='CLARITY_RELAY_CLIENT_INVALID')notify(r.nativeAcquaintance.unavailable)
          stop();return
        }
        // Only the finite stage is disclosed, never a provider URL, key,
        // user audio, raw browser error or private model response.
        const known=String(error?.message||'')
        const typed=known.startsWith('GEMINI_LIVE_')?error:
          Error(stage==='microphone'?'GEMINI_LIVE_MICROPHONE_REJECTED':
            stage==='capture'?'GEMINI_LIVE_CAPTURE_UNAVAILABLE':
            'GEMINI_LIVE_TOKEN_NETWORK')
        notify(errorNotice(typed))
        stop()
      }
    }finally{
      clearTimeout(tokenDeadline)
      if(!runtime.current||runtime.current===r)starting.current=false
    }
  }
  function startSession(){
    return startPreparedSession()
  }
  function startPreparedAnalysis(output,scope){
    const p=propsRef.current,selection=p.analysisSelection
    if(!output||!scope||!p.expressIntro||selection?.mode!=='analysis'||
       selection.consent!==true||selection.voiceConsent!==true||selection.storageConsent!==true||
       selection.accountId!==scope.owner||selection.sessionId!==scope.protocolId||
       selection.personaId!==scope.personaId||selection.locale!==scope.locale)return false
    return startPreparedSession(output,scope,true)
  }
  function startPreparedSession(output=null,scope=null,analysis=false){
    const p=propsRef.current
    if(output&&((!analysis&&p.nativeAcquaintance?.mode!=='standard')||!scope||scope.courseSessionId!==p.courseSessionId||
       scope.personaId!==p.personaId||scope.locale!==p.locale||runtime.current?.paused))return false
    if(!p.enabled||!p.canStart){notify(t.requires);return false}
    if(p.nativeAcquaintance?.mode==='standard'&&standardClosing.current){notify(t.closingVoice);return false}
    const clarityDay=clarityCourseDay(p.courseSessionId)
    const therapyMode=ANTI_STRESS_SESSION_IDS.includes(p.courseSessionId)
    const selected=therapyMode?p.therapyRelaySelection:clarityDay?p.clarityRelaySelection:null
    if((therapyMode||clarityDay)&&(!selected||(therapyMode?selected.sessionId!==p.courseSessionId:selected.day!==clarityDay)||relayClosing.current||relayStopUnverified.current)){notify(t.requires);return false}
    if(runtime.current?.paused){
      if(runtime.current.ended||runtime.current.resumeUnavailable){notify(t.resumeUnavailable);return false}
      void resumePausedSession(runtime.current);return true
    }
    if(document.visibilityState==='hidden')return false
    if(starting.current||runtime.current&&!runtime.current.ended)return false
    const Ctx=window.AudioContext||window.webkitAudioContext
    if(typeof Ctx!=='function'||!navigator.mediaDevices?.getUserMedia){notify(t.mic);return false}
    // Unlock playback in the user's gesture. An admitted selector waits for
    // scoped readiness before capture; other modes retain their existing path.
    const preflight=p.nativeAcquaintance?.mode==='smart-start'?p.nativeAcquaintance.prepareCapture:null
    if(p.nativeAcquaintance?.mode==='smart-start'&&typeof preflight!=='function'){notify(t.requires);return false}
    let context,microphone,capture
    try{
      if(output){
        context=output.take(scope)
        if(!context)return false
      }
      prepareCoachIos27LiveDuplex(navigator)
      context??=new Ctx({latencyHint:'interactive'})
      void context.resume?.().catch?.(()=>{})
      const silence=context.createBuffer(1,128,context.sampleRate)
      const s=context.createBufferSource()
      s.buffer=silence;s.connect(context.destination);s.start(0)
      capture=()=>navigator.mediaDevices.getUserMedia({
        video:false,audio:{channelCount:1,echoCancellation:true,
          noiseSuppression:true,autoGainControl:true},
      })
      if(!preflight)microphone=capture()
    }catch{
      try{void context?.close?.()}catch{}
      restoreCoachIos27LiveDuplex(navigator)
      notify(t.permission);return false
    }
    const recovery=geminiLiveLocalRecovery(p.localRecoveryTurns)
    const r={context,workletReady:primeCoachCapture(context),stream:null,source:null,processor:null,sink:null,
      turnTiming:createNativeTurnTiming({onAccounting:counts=>exposeTurnAccounting(r,counts)}),
      speechEncounterId:crypto.randomUUID(),speechEpoch:0,speechSequence:0,
      socket:null,ready:false,ended:false,history:recovery.history,openingHistory:recovery.openingHistory,characterSeenIds:new Set(coachCharacterObservedIds(p.localRecoveryTurns)),
      continuing:p.restoredConversation||recovery.continuing,pilotHasRecovery:p.restoredConversation||recovery.continuing,inputText:'',interimInput:'',inputEvidence:null,pendingInputCaption:null,inputExplicitFinal:false,inputUnfinished:false,outputText:'',
      speaking:false,interrupted:false,postBarge:false,awaitingBargeReply:false,resumeHandle:null,checkpointCurrent:false,
      paused:false,pauseEpoch:0,resumePending:false,resumeUnavailable:false,resumeInFlight:false,
      modelTurnComplete:false,hadAudio:false,outputWithoutAudio:false,
      introSent:false,sessionStarted:false,firstAudio:false,greetingTimer:null,
      pendingAudio:[],pendingAudioChars:0,audioResumeAttempt:null,audioNoticeShown:false,routePrimed:false,
      playbackNoticeShown:false,
      reconnectSoon:false,resumeAfterDrain:false,liveToken:null,backpressureChunks:0,
      checkpointSerial:0,liveTurnEpoch:0,lastAssistantTurnFinished:false,lastHumanAudioAt:0,lastAdmittedVoiceAt:0,
      pendingDirectorHint:'',latestDirectorHint:'',lastSentDirectorHint:'',sidebandTimer:null,
      bargeDetector:new GeminiLiveBargeDetector(),duplexCapture:new NativeDuplexCapture(),pendingMic:[],speakerGuard:new GeminiLiveSpeakerGuard(),speakerCaptureHeld:false,allowAcousticBargeIn:p.allowAcousticBargeIn!==false,
      reconnects:0,voiceName:p.voiceName,locale:p.locale,personaId:p.personaId,
      settings:p.settings,courseSessionId:p.courseSessionId,courseScenarioVersion:p.courseScenarioVersion,dialogueRelease:p.dialogueRelease,expressIntro:p.expressIntro,analysisSelection:p.analysisSelection,
      methodSession:p.methodSession,prepareMethodSession:p.prepareMethodSession,getRecoveryHeaders:p.getRecoveryHeaders,methodCheckpointQueue:Promise.resolve(),
      speechReviewBuffer:createSpeechReviewBuffer({long:process.env.NEXT_PUBLIC_HH_MY_COACH_STT_LONG_REVIEW_ENABLED==='true'&&p.speechReviewProvider!=='gemini'}),speechReviewQueue:null,
      abort:new AbortController(),timer:null,reconnectTimer:null,
      resampler:new GeminiLivePcmResampler(context.sampleRate),
      audioGate:new GeminiLiveBargeGate(),claritySelection:selected,therapyMode,nativeAcquaintance:p.nativeAcquaintance}
    if(r.claritySelection)r.courseStopPromise=new Promise(resolve=>{r.resolveCourseStop=resolve})
    r.replyWatch=new GeminiLiveReplyWatchdog({
      timeoutMs:8000,now:()=>performance.now(),
      canFire:()=>!r.ended&&!r.paused&&r.ready&&((r.claritySelection||r.nativeAcquaintance||r.expressIntro)?r.clarityRelay?.snapshot().canSendAudio:r.socket?.readyState===1)&&
        r.context.state==='running'&&!r.player?.playing&&!r.pendingAudio?.length&&
        !r.bargeDetector.userActive&&Date.now()-(r.lastAdmittedVoiceAt||0)>900&&
        !r.reconnectTimer,
      onStall:()=>recoverStalledReply(r),
    })
    const canMirrorAudio=()=>runtime.current===r&&!r.ended&&!r.paused&&
      !ANTI_STRESS_SESSION_IDS.includes(propsRef.current.courseSessionId)&&r.nativeAcquaintance?.mode!=='mini'&&!blocksSyntheticCoachAvatar(propsRef.current,r)
    r.player=new GeminiLivePcmPlayer(context,{
      personaId:r.personaId,locale:r.locale,
      onScheduledPcm:(samples,start,ctx)=>{
        if(!r.ended&&!r.paused&&!r.player.userMuted)r.turnTiming?.playbackStart(performance.now())
        simliPilotRef.current?.schedule(samples,start,ctx,canMirrorAudio)
      },
      onPlaybackClear:()=>{r.turnTiming?.discard();r.speakerGuard.protect(performance.now());simliPilotRef.current?.clear()},
      onError:()=>discardAudioTurn(r),
      onStart:()=>{r.speakerGuard.protect(performance.now());if(!r.ended)phaseChange('speaking')},
      onEnd:()=>{r.speakerGuard.protect(performance.now());if(!r.ended){
        if(!r.paused&&!r.player.userMuted)r.turnTiming?.playbackEnd(performance.now())
        r.speaking=false
        if(r.modelTurnComplete)finishAudibleTurn(r)
        else{phaseChange('thinking');r.replyWatch?.touch()}
      }},
      // The player's output RMS is not microphone input. Only capture() may publish the live mic level.
    })
    r.player.setMuted(propsRef.current.outputMuted)
    clearTurnAccounting()
    runtime.current=r
    r.screenWakeLock=createCoachScreenWakeLock({navigatorLike:navigator,documentLike:document})
    context.onstatechange=()=>handleAudioContextState(r)
    // This optional platform signal must never prevent ordinary Web Audio.
    try{watchLiveAudioSession(r)}catch{}
    generation.current++
    starting.current=true
    setNotice('')
    phaseChange('loading')
    setAudioNeedsGesture(false)
    // The salutation is an application-owned local-only utterance, not
    // provider input or consent. A fresh session still uses the normal start cue.
    if(!recovery.continuing&&p.privateGreetingText){
      p.onPrivateGreeting?.()
      r.privateGreeting=beginPrivateCoachSalutation({text:p.privateGreetingText,entryRecall:p.privateGreetingText.length>100,locale:p.locale,muted:p.outputMuted,
        synthesis:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,
        schedule:setTimeout,clear:clearTimeout})
    }
    if(preflight)microphone=captureAfterCoachVoiceAdmission({prepare:preflight,signal:r.abort.signal,
      isCurrent:()=>runtime.current===r&&!r.ended&&!r.paused&&document.visibilityState!=='hidden',capture})
    // Only verified setupComplete marks a session connected.
    void begin(r,microphone)
    return true
  }
  function sendText(text){
    const r=runtime.current,body=String(text||'').trim()
    if(!r||r.ended||r.paused||!r.ready||!r.introSent||!body||body.length>1200||r.claritySelection||r.nativeAcquaintance&&r.nativeAcquaintance.mode!=='standard'||r.expressIntro)return false
    if(coachExplicitRecall(body)){
      // Owner-only archive lookup is a UI operation, never a voice turn.
      if(propsRef.current.onPrivateRecallRequest?.(body)===true)return true
    }
    retainFinalizedInput(r)
    interrupt()
    if(!(r.nativeAcquaintance?.mode==='standard'?r.clarityRelay?.sendText(body):sendSocket(r,geminiLiveTextMessage(body))))return false
    if(r.stalledAwaitInput){r.stalledAwaitInput=false;r.audioGate=new GeminiLiveBargeGate()}
    r.turnTiming?.discard()
    r.humanTurnPending=true
    r.liveTurnEpoch=(r.liveTurnEpoch||0)+1
    r.pendingDirectorHint=''
    r.latestDirectorHint=''
    if(r.postBarge)r.awaitingBargeReply=true
    r.replyWatch?.touch(r.awaitingBargeReply?5000:undefined)
    r.inputEvidence=null
    r.interimInput=''
    propsRef.current.onInputInterim?.('')
    r.inputText=''
    const previous=r.history.slice(-10)
    r.history.push({role:'user',content:body})
    r.history=r.history.slice(-20)
    // A typed turn supersedes pending acoustic review; no late candidate may
    // attach to the new dialogue or upload after the transport changes input.
    r.speechReviewBuffer?.clear();r.speechReviewQueue?.cancel();r.speechReviewQueue=null
    if(propsRef.current.onInputFinal?.(body,{source:'typed'})===true){stop();return true}
    r.openingHistory.push(body)
    r.openingHistory=r.openingHistory.slice(0,33)
    r.lastAssistantTurnFinished=false
    r.pendingDirectorHint=''
    void checkpoint(r,body,previous)
    phaseChange('thinking')
    return true
  }
  function sendTarotSelection(selection,expected){
    if(!tarotLiveRelayCanSend(runtime.current,selection,expected))return false
    return sendText(selection)
  }
  useImperativeHandle(ref,()=>({startSession,startStandardSession:(output,scope)=>startPreparedSession(output,scope),startPreparedAnalysis,stop,sendText,sendTarotSelection,interrupt,pauseSession,finishCourseSegment,
    finishStandardSession,
    finishAcquaintance:()=>stopAcquaintanceMedia(runtime.current,'idle',true),
    getTurnTiming:()=>runtime.current?.turnTiming?.snapshot()??[],
    getTurnAccounting:()=>runtime.current&&!runtime.current.ended?runtime.current.turnTiming?.accounting()??null:null,
    isConnected:()=>Boolean(runtime.current?.ready&&!runtime.current.paused&&!runtime.current.ended&&((runtime.current.claritySelection||runtime.current.nativeAcquaintance||runtime.current.expressIntro)?runtime.current.clarityRelay?.snapshot().canSendAudio:runtime.current.socket?.readyState===WebSocket.OPEN)),
    hasLiveSession:()=>Boolean(runtime.current?.paused||runtime.current&&!runtime.current.ended),
    isResumeUnavailable:()=>runtime.current?.paused===true&&runtime.current.resumeUnavailable===true}),[startSession])
  useEffect(()=>{
    const r=runtime.current;r?.speechReviewBuffer?.clear();r?.speechReviewQueue?.cancel();if(r){r.speechReviewQueue=null;r.speechReviewBuffer=createSpeechReviewBuffer({long:process.env.NEXT_PUBLIC_HH_MY_COACH_STT_LONG_REVIEW_ENABLED==='true'&&speechReviewProvider!=='gemini'})}
  },[speechReviewConsent,speechReviewProvider,speechReviewAll])
  useEffect(()=>{
    const r=runtime.current
    r?.duplexCapture?.reset()
    // User mute changes must not reopen the parked output. The verified
    // resume path restores it only after fresh capture is confirmed.
    r?.player?.setVolume?.(r.paused?0:1)
    r?.turnTiming?.discard()
    r?.player?.setMuted(outputMuted)
    if(outputMuted)r?.privateGreeting?.cancel()
  },[outputMuted])
  useEffect(()=>{
    const onHidden=()=>{if(document.visibilityState==='hidden')pauseSession()}
    const onPageHide=event=>pauseSession({disconnect:event?.persisted!==true})
    document.addEventListener('visibilitychange',onHidden)
    window.addEventListener('pagehide',onPageHide)
    return()=>{
      document.removeEventListener('visibilitychange',onHidden)
      window.removeEventListener('pagehide',onPageHide)
      stop()
    }
  },[])
  const nativeSelected=Boolean(standardModuleLive||nativeMini||nativeAcquaintance)
  useEffect(()=>{
    // Changing persona, language, voice or consent must never silently keep
    // streaming captured audio under the previous server-locked token.
    const r=runtime.current
    if(r&&(!enabled||r.personaId!==personaId||r.locale!==lang||r.voiceName!==voiceName||
      r.courseSessionId!==courseSessionId||r.courseScenarioVersion!==courseScenarioVersion||r.dialogueRelease!==dialogueRelease||
      Boolean(r.expressIntro)!==expressIntro||r.analysisSelection?.sessionId!==analysisSelection?.sessionId||Boolean(r.nativeAcquaintance)!==nativeSelected))stop()
  },[personaId,lang,voiceName,courseSessionId,courseScenarioVersion,dialogueRelease,enabled,expressIntro,analysisSelection?.sessionId,nativeSelected])
  const label=phase==='paused'?t.continue:phase==='speaking'?t.interrupt:phase==='idle'?t.start:
    phase==='loading'?t.connecting:phase==='thinking'?t.thinking:({ru:'Пауза',en:'Pause',es:'Pausa'})[lang]
  const privateVoice=Boolean(therapyRelaySelection||nativeMini||nativeAcquaintance&&nativeAcquaintance.mode!=='smart-start'||analysisSelection)
  return <div ref={turnDiagnosticRef} className={styles.root} data-my-coach-voice={phase}
    data-gemini-free-live-audio={privateVoice?undefined:"true"}
    data-gemini-private-live-audio={privateVoice?"true":undefined}
    data-coach-audio-profile-version={runtime.current?.ready?runtime.current.liveToken?.audioProfile?.version:undefined}
    data-coach-audio-profile-mode={runtime.current?.ready?(runtime.current.therapyMode?'therapy':runtime.current.liveToken?.audioProfile?.mode):undefined}
    data-coach-audio-profile-voice={runtime.current?.ready?runtime.current.liveToken?.audioProfile?.voiceName:undefined}
    data-coach-audio-recovering={audioNeedsGesture?'true':undefined}>
    <button type="button" className={styles.button}
      disabled={(phase==='idle'||phase==='paused')&&!canStart}
      aria-pressed={phase!=='idle'&&phase!=='paused'} aria-label={label} aria-describedby={playNoticeId}
      title={label}
      onClick={event=>{
        if(standardModuleLive&&!event.nativeEvent.isTrusted)return
        if(nativeAcquaintance?.mode==='smart-start'){
          if(!event.nativeEvent.isTrusted)return
          if(phase==='idle'){nativeAcquaintance.onStartGesture?.(true);return}
        }
        if(phase==='idle'||phase==='paused'){startSession();return}
        if(phase==='speaking'){interrupt();return}
        pauseSession()
      }}>
      {standardModuleLive&&phase==='loading'?<LoaderCircle size={27} aria-hidden="true"/>:phase==='idle'||phase==='paused'?<Play size={19} fill="currentColor" aria-hidden="true"/>:
        <Mic size={19} aria-hidden="true" data-coach-microphone-icon/>}
      <span>{label}</span>
      {phase==='speaking'&&<Volume2 size={15} aria-hidden="true"/>}
    </button>
    {phase!=='idle'&&!notice&&
      <span className={styles.status} role="status">
        {phase==='paused'?t.paused:phase==='loading'?t.connecting:
          phase==='listening'?t.listening:phase==='speaking'?t.speaking:t.thinking}
      </span>}
    {notice&&<p className={styles.note} role="status">{notice}</p>}
    {!expressIntro&&!ANTI_STRESS_SESSION_IDS.includes(courseSessionId)&&!nativeMini&&!nativeAcquaintance&&personaId==='caesar'&&process.env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT==='true'&&<SimliDialoguePilot ref={simliPilotRef} target="coach" locale={lang}
      phase={phase} blocked={blocksSyntheticCoachAvatar(propsRef.current,runtime.current)||phase==='paused'}
      revision={personaId+'|'+lang+'|'+voiceName+'|'+contextRevision}/>}
  </div>
})
export default MyCoachGeminiLive
