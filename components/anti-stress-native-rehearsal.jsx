'use client'
import {bindNativeAudioRecovery} from '@/lib/coaching/native-audio-recovery.mjs'
import {nativeLiveReplyGrace} from '@/lib/coaching/native-live-reply-grace.mjs'
import {usableSmartStartPlayback} from '@/lib/coaching/smart-start-playback-grant.mjs'
import {nextAttunedRelaxCue} from '@/lib/coaching/native-relax-attuned-pacing.mjs'
import {isAttunedRelaxRatingRelease,liveRelaxRatingWindow} from '@/lib/coaching/express-relax-private-rating.mjs'
import {EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS,FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '@/lib/coaching/express-scenario-releases.mjs'
import {forwardRef,useCallback,useEffect,useImperativeHandle,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Mic,MicOff,Play,VideoOff,Volume2,VolumeX,MessageCircle,LoaderCircle,ChevronDown,ArrowLeft,Moon} from 'lucide-react'
import {nativeBackgroundAccent} from '@/lib/coaching/coach-background-director.mjs'
import {geminiLiveDirectorMessage,GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage,geminiLiveAudioRms,geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerTransportWindow,geminiOwnerPracticeCanResume,geminiLiveStartMessage,geminiLiveNativeResumeMessage,geminiLiveContinueMessage,readGeminiLiveServerMessage,filterGeminiSessionInput} from '@/lib/coaching/gemini-live-transport.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex,selectCoachIosMeditationPlayback} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {createCoachScreenWakeLock,coachScreenNeedsWake} from '@/lib/coaching/coach-screen-wake-lock.mjs'
import {startParkedMeditationDrain} from '@/lib/coaching/coach-parked-meditation-drain.mjs'
import {ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_COURSE} from '@/lib/coaching/anti-stress-course.mjs'
import MyCoachMotionMedia from './my-coach-motion-media'
import CoachChatPortrait from './app/coach-chat-portrait'
import SimliDialoguePilot from './simli-dialogue-pilot'
import {syntheticNativeCaesarAllowed,syntheticNativeCaesarPreconnectAllowed,ownerSimliPhaseAllowsVideo,ownerSimliPhaseAllowsConnection} from '@/lib/coaching/simli-speech-relay.mjs'
import {createCaesarMotionSource} from '@/lib/coaching/caesar-motion.mjs'
import {CaesarVideoLayer,CaesarMotionPortrait} from './caesar-video-layer'
import {createCaesarVideoHttp} from '@/lib/coaching/caesar-video-http.mjs'
import {reviewedCaesarOutput,bindCaesarOutput} from '@/lib/coaching/caesar-video-dialogue-binding.mjs'
import {CAESAR_VIDEO_OPENING_BUDGET_MS,nativeCaesarVideoOpeningStatus,waitForNativeCaesarVideoOpening} from '@/lib/coaching/native-caesar-video-opening.mjs'
import {coachReactionIntent} from '@/lib/coaching/coach-reaction-director.mjs'
import {selectCoachVisualScene} from '@/lib/coaching/coach-visual-cues.mjs'
import {getCoachPersona,localCoachText,coachSessionHref} from '@/lib/coaching/persona-registry.mjs'
import {coachSkillsModeForNative,resolveCoachSkills} from '@/lib/coaching/coach-dialogue-skills.mjs'
import useCoachSkillPreference from './use-coach-skill-preference'
import {SessionProtocolHistory} from './coach-chat-protocol-cards'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import NativeRehearsalProtocol from './native-rehearsal-protocol'
import MyCoachEarlyExit from './my-coach-early-exit'
import CoachCallPortrait from './coach-call-portrait'
import NativeSessionTypePicker from './native-session-type-picker'
import ExpressRelaxTension from './express-relax-tension'
import {expressRelaxCompletionTarget,expressRelaxPracticeCourseHref} from '@/lib/coaching/express-relax-completion.mjs'
import SessionProgressRail from './session-progress-rail'
import {coachMinuteRuler} from '@/lib/coaching/session-timebox.mjs'
import {createNativeAttemptClock} from '@/lib/coaching/native-attempt-clock.mjs'
import {createNativeRehearsalCapture,nativeRehearsalProtocolSpec,nativeRuntimeScenarioSpec,nativeScenarioReleaseId,nativeRehearsalStageRail} from '@/lib/coaching/native-rehearsal-protocol.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClarityNewEdition} from '@/lib/coaching/native-attuned-clarity.mjs'
import {createAntiStressGuidedVoicePacer,createNativePracticeCueWatchdog} from '@/lib/coaching/anti-stress-guided-voice.mjs'
import {createNativePracticeMusic} from '@/lib/coaching/native-practice-music.mjs'
import {isDeepRestSpec} from '@/lib/coaching/express-deep-rest.mjs'
import {nativeMiniFarewell} from '@/lib/coaching/native-mini-farewell.mjs'
import {createNativeCompletionGate,nativeCompletionCheckpoint} from '@/lib/coaching/native-completion-consent.mjs'
import {createExpressReviewCapture} from '@/lib/coaching/express-stt-review-client.mjs'
import {createAntiStressObservedTranscript,markMissingNativeCaption,finalizedObservedInputBoundary} from '@/lib/coaching/anti-stress-observed-transcript.mjs'
import {appendObservedCaption} from '@/lib/coaching/gemini-caption-assembly.mjs'
import {NativeCoachInputGate} from '@/lib/coaching/native-coach-input-gate.mjs'
import {NativeDuplexCapture,NativeBargeFence} from '@/lib/coaching/native-duplex-capture.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {createNativeVoiceSafetyGuard} from '@/lib/coaching/native-voice-safety.mjs'
import {createFreeTurnDirector,FREE_TURN_DIRECTOR_VERSION,freeTurnDirectorEligible} from '@/lib/coaching/free-coach-turn-director.mjs'
import {canResumeNativePractice,nativeGoAwayReady,updateNativeResumeCheckpoint,canRetryNativeStartup,nativeRetryableProviderError,createNativeRecoveryFence,nativeInterruptedContinueDecision,nativeInterruptedAttemptId,nativePendingChoiceAction,nativeParkedEntryEligible,nativeParkedCheckpointMatches} from '@/lib/coaching/native-practice-resume.mjs'
import {canEndPreviousNativeWindow,canRetireExpiredNativeWindow,nativeVoiceWaitDeadline,nativeVoiceWaitSeconds,readNativeVoiceReadiness,readNativeVoiceAfterRelayClose} from '@/lib/coaching/native-voice-window.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {openOwnedNativeRelay,closeOwnedNativeRelay} from '@/lib/coaching/owner-native-relay-client.mjs'
import {createNativeJournalSaver,recoverNativeJournalOutbox} from '@/lib/coaching/native-journal-outbox.mjs'
import {createNativeDraftRecorder,recoverNativeDraftOutbox,readNativeDraftHistory,recheckNativeDraftHistory,nativeDraftPresentation,nativeDraftCaptureLimitReached} from '@/lib/coaching/native-draft-journal.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {nativeAttunedResume,createNativeEntryRead,createNativeReviewedAutosave,nativeReviewedSaveSession,findNativeSessionCheckpoint,nativeClosedDraftReview,nativeClosedProtocolPreview,nativeRecoveryCursor,nativeRecoveryProtocolPreview,flushNativeReviewedScope,nativeProtocolNavigationBlock,nativeProtocolReviewState,nativeSharedClarityRecovery,nativeSharedRecoverySpecs,nativeRecoverySpec,nativeReviewedPresentation,nativeAutoSaveVerifiedProtocol,nativeLegacyExpressRecoverySpec} from '@/lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeVerifiedRawReady} from '@/lib/coaching/native-verified-promotion.mjs'
import {nativeContinuitySupported,nativeCheckpointStage,nativeProgressSnapshot} from '@/lib/coaching/native-session-continuity.mjs'
import {chooseResume,resumeContinueQuestion,resumeChoiceText,resumeChoiceCue,resumeLiveNavigationCue,resumeAcknowledgementCue,reuseNativeNavigationAcknowledgement,createResumeAcknowledgement,sameResume,nativeEditionChoiceRequired,nativeResumeChoicePresentation} from '@/lib/coaching/native-resume-voice-choice.mjs'
import {primeCoachCapture} from '@/lib/coaching/coach-capture-worklet.mjs'
import {parkNativeProviderTurn,observeParkedProviderTurn,waitForParkedProviderTurn} from '@/lib/coaching/native-parked-turn.mjs'
import {coachRequestSignal} from '@/lib/coaching/coach-stream-client.mjs'
import {createNativePhaseZeroSpeechGate} from '@/lib/coaching/native-phase-zero-speech.mjs'
import {createNativeTurnTiming} from '@/lib/coaching/native-turn-timing.mjs'
import {NATIVE_ASR_VOCABULARY_HEADER,NATIVE_ASR_VOCABULARY_V1} from '@/lib/coaching/coach-speech-review-glossary.mjs'
import {NATIVE_SEMANTIC_NAVIGATION,NATIVE_NAVIGATION_HEADER,nativeSemanticNavigationEnabled,nativeSemanticNavigationCue,nativeSemanticNavigationAcknowledgement,readNativeNavigationCall,proposeNativeNavigation,completeNativeNavigation,nativeExplicitNavigationFallback,nativeNavigationResponse} from '@/lib/coaching/native-semantic-navigation.mjs'
import styles from './my-coach-greeting-gate.module.css'
import dialogue from './my-coach-live-dialogue.module.css'

const miniTopics=Object.freeze([ANTI_STRESS_MINI_SESSION_ID])
const topics=Object.freeze({'anti-stress':ANTI_STRESS_SESSION_IDS,clarity:['clarity_day_1','clarity_day_2','clarity_day_3'],acquaintance:['acquaintance_public']})
const words={
 en:{titles:{'anti-stress':'Anti-Stress · Inner Balance','clarity':'Goal Clarity','acquaintance':'Meet your coach'},topics:{'anti-stress':['My Ground','My Calm','My Resource'],clarity:['Discover yourself','Find direction and support','Define a goal'],acquaintance:['General introduction']},notice:'18+ · General, nonpersonal conversation only. Google may use audio to improve models. No personal, health or confidential information. Existing Free key; billing is not checked live.',agree:'I consent to this nonpersonal voice practice.',start:'Start live microphone',stop:'End conversation',connecting:'Connecting to Gemini…',listening:'Listening',speaking:'Coach speaking',reconnecting:'Reconnecting…',ended:'Conversation ended',you:'You',coach:'Coach',transcript:'Conversation',empty:'Spoken words will appear here.',retry:'Check voice again',prior:'Previously verified practice',local:'Recognized speech is saved as a private draft. Answer verification and corrections are separate.',errors:{feature_disabled:'Free Gemini voice is disabled by the service configuration.',free_key_unavailable:'The server Free Gemini credential is missing or invalid. Please retry after configuration is restored.',free_key_conflict:'Free Gemini credentials conflict with the paid configuration. No paid fallback was started.',free_model_unavailable:'The configured Free Gemini Live model is unavailable.',region_unknown:'The connection region could not be verified. Check your connection and retry.',region_unavailable:'Free Gemini voice is not available in this connection region. No paid fallback was started.',allowance_unavailable:'The shared Free Live allowance is unavailable.',connection_check_failed:'Could not check the voice connection.',mic:'Microphone access failed. Check browser permission.',audio:'Audio could not start on this device.',NATIVE_TOKEN_OWNER_REQUIRED:'Sign in to start voice practice.',NATIVE_TOKEN_CONSENT_REQUIRED:'Voice consent is required.',NATIVE_TOKEN_AUTH:'Google rejected the existing Free key or model access (G-L21).',NATIVE_TOKEN_MODEL:'The selected Gemini Live model is unavailable (G-L22).',NATIVE_TOKEN_SETUP:'Google rejected the voice setup (G-L23).',NATIVE_TOKEN_QUOTA:'Gemini Free quota is unavailable (G-L24).',COACHING_FREE_DAILY_BUSY:'A previous voice window is still reserved.',NATIVE_TOKEN_BUSY:'A previous voice window is still reserved.',COACHING_FREE_DAILY_LIMIT:'Daily Free voice allowance exhausted.',NATIVE_TOKEN_NETWORK:'The token request could not reach Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'The voice token expired before connection (G-L26).',NATIVE_TOKEN_INVALID:'Gemini returned an invalid voice credential (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'The voice credential could not be issued (G-L28).',NATIVE_TOKEN_SELECTION:'Invalid selected session (G-L37).',NATIVE_TOKEN_CONFIG:'Invalid server voice configuration (G-L38).',NATIVE_TOKEN_WINDOW:'Invalid server deadline (G-L39).',NATIVE_TOKEN_WINDOW_EXPIRED:'Voice reservation expired before mint (G-L40).',NATIVE_TOKEN_WINDOW_OVER_MAX:'Reserved deadline exceeds session limit (G-L41).',NATIVE_TOKEN_ABORTED_BEFORE_MINT:'Request stopped before contacting Google (G-L42).',NATIVE_TOKEN_LOCAL_SETUP:'Server could not prepare voice configuration (G-L43).',NATIVE_TOKEN_PROVIDER_TIMEOUT:'Google token request timed out (G-L44).',NATIVE_TOKEN_PROVIDER_OUTAGE:'Google Live token service is temporarily unavailable (G-L34). No automatic paid fallback.',NATIVE_TOKEN_PROVIDER_HTTP:'Google returned an unexpected token-service status (G-L35).',ACCESS_DENIED:'The server denied access to the voice allowance (G-L36).',RATE_LIMITED:'Too many voice starts. Try again after the rate limit resets.',socket:'Gemini WebSocket connection failed (G-L29).',setup:'Gemini did not confirm audio setup (G-L30).',provider:'Gemini rejected or interrupted the connection (G-L31).',director:'The controlled voice reply could not be verified. No uncontrolled reply was played.',playback:'Gemini audio could not be played (G-L32).',buffer:'The audio connection is overloaded (G-L33).'}},
 ru:{titles:{'anti-stress':'Антистресс · Внутренняя опора','clarity':'Ясность цели','acquaintance':'Знакомство с коучем'},topics:{'anti-stress':['Моя опора','Моё спокойствие','Мой ресурс'],clarity:['Познать себя','Понять направление и опору','Определить цель'],acquaintance:['Общее знакомство']},notice:'18+ · Только общие неперсональные темы. Google может использовать звук для улучшения моделей. Без личных, медицинских и конфиденциальных данных. Используется существующий Free-ключ; биллинг онлайн не проверяется.',agree:'Согласен на неперсональную голосовую практику.',start:'Начать живой разговор',stop:'Завершить диалог',connecting:'Подключение к Gemini…',listening:'Слушаю',speaking:'Коуч говорит',reconnecting:'Восстанавливаем связь…',ended:'Разговор завершён',you:'Вы',coach:'Коуч',transcript:'Диалог',empty:'Здесь появится расшифровка речи.',retry:'Проверить голос снова',prior:'Ранее подтверждённая практика',local:'Распознанная речь сохраняется как личный черновик. Проверка и исправление ответов выполняются отдельно.',errors:{feature_disabled:'Бесплатный голос Gemini отключён настройками сервиса.',free_key_unavailable:'Отсутствует или некорректен серверный Free-ключ Gemini. Повторите проверку после восстановления настроек.',free_key_conflict:'Конфликт бесплатного и платного ключей Gemini. Платное подключение не запущено.',free_model_unavailable:'Настроенная бесплатная модель Gemini Live недоступна.',region_unknown:'Не удалось определить регион подключения. Проверьте соединение и повторите попытку.',region_unavailable:'Бесплатный голос Gemini недоступен в регионе подключения. Платное подключение не запущено.',allowance_unavailable:'Общий бесплатный лимит Gemini Live недоступен.',connection_check_failed:'Не удалось проверить голосовое соединение.',mic:'Не удалось открыть микрофон. Проверьте разрешение браузера.',audio:'Не удалось запустить звук на устройстве.',NATIVE_TOKEN_OWNER_REQUIRED:'Войдите, чтобы начать голосовую практику.',NATIVE_TOKEN_CONSENT_REQUIRED:'Требуется согласие на голосовую практику.',NATIVE_TOKEN_AUTH:'Google отклонил существующий Free-ключ или доступ к модели (G-L21).',NATIVE_TOKEN_MODEL:'Модель Gemini Live недоступна (G-L22).',NATIVE_TOKEN_SETUP:'Google отклонил настройки голоса (G-L23).',NATIVE_TOKEN_QUOTA:'Недоступна бесплатная квота Gemini (G-L24).',COACHING_FREE_DAILY_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',NATIVE_TOKEN_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',COACHING_FREE_DAILY_LIMIT:'Дневной бесплатный голосовой лимит исчерпан.',NATIVE_TOKEN_NETWORK:'Не удалось получить токен Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'Токен голоса истёк до подключения (G-L26).',NATIVE_TOKEN_INVALID:'Gemini вернул некорректный токен (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'Не удалось выдать токен голоса (G-L28).',NATIVE_TOKEN_SELECTION:'Неверно выбрана сессия (G-L37).',NATIVE_TOKEN_CONFIG:'Неверная конфигурация голоса (G-L38).',NATIVE_TOKEN_WINDOW:'Некорректный срок сессии (G-L39).',NATIVE_TOKEN_WINDOW_EXPIRED:'Резерв истёк до выдачи токена (G-L40).',NATIVE_TOKEN_WINDOW_OVER_MAX:'Срок резерва превышает лимит сессии (G-L41).',NATIVE_TOKEN_ABORTED_BEFORE_MINT:'Запрос прерван до обращения к Google (G-L42).',NATIVE_TOKEN_LOCAL_SETUP:'Сервер не сформировал конфигурацию голоса (G-L43).',NATIVE_TOKEN_PROVIDER_TIMEOUT:'Истекло время ответа Google (G-L44).',NATIVE_TOKEN_PROVIDER_OUTAGE:'Сервис голосовых токенов Google временно недоступен (G-L34). Платный режим не включается.',NATIVE_TOKEN_PROVIDER_HTTP:'Неожиданный статус сервиса токенов Google (G-L35).',ACCESS_DENIED:'Сервер отклонил доступ к голосовому лимиту (G-L36).',RATE_LIMITED:'Слишком много запусков. Попробуйте после сброса ограничения.',socket:'Не удалось открыть WebSocket Gemini (G-L29).',setup:'Gemini не подтвердил настройки звука (G-L30).',provider:'Gemini отклонил или прервал соединение (G-L31).',director:'Не удалось проверить управляемую голосовую реплику. Непроверенный ответ не воспроизведён.',playback:'Не удалось воспроизвести звук Gemini (G-L32).',buffer:'Голосовой канал перегружен (G-L33).'}}
}
const safeError=(t,code)=>code==='protocol-recovery'?(t===words.ru?'Не удалось проверить сохранённый протокол или защищённую очередь записи. Проверьте соединение и доступ браузера к хранилищу. Повторите подключение; не удаляйте данные сайта, пока запись не подтверждена.':'Could not verify the saved protocol or protected save queue. Check your connection and browser storage access, then retry. Do not clear site data while a save is unconfirmed.'):(t.errors[code]||t.errors.NATIVE_TOKEN_UNAVAILABLE)
const clock=seconds=>Math.floor(Math.max(0,seconds)/60)+':'+String(Math.max(0,seconds)%60).padStart(2,'0')

// A single bounded voice window is kept in memory across client navigation.
// Do not persist credentials or start recording away from the call screen.
let nativeWindow=null
let nativeRelayClosing=null
function finishOwnedSocket(r,socket){
 if(r.relayClosing)return r.relayClosing
 const task=closeOwnedNativeRelay(socket).catch(()=>false)
 r.relayClosing=task
 const closing={accountId:r.accountId,task}
 nativeRelayClosing=closing
 // A new coach view may mount after the browser loses its websocket but
 // before the server has marked that exact provider transport closed.
 setTimeout(()=>{if(nativeRelayClosing===closing)nativeRelayClosing=null},6000)
 return task
}
const pendingDraftWriters=new Set()
function pendingDraftWriterCurrent(task){
 if(!pendingDraftWriters.has(task))return false
 const final=task.finalization
 return !final||task.accountId===final.accountId&&task.writer.matches?.(final.spec,final.snapshot.id)===true&&final.controller.matchesScope?.(final.spec)===true
}
function wakePendingDraftWriter(task){
 if(!pendingDraftWriterCurrent(task)||task.flushing||task.wakeQueued)return
 const raw=task.writer.state?.()
 // A reviewed ACK cannot force an outstanding raw request through its retry
 // delay. Only an acknowledged draft (or no captured speech) can continue.
 if(raw?.state!=='saved'&&!(raw?.state==='idle'&&raw.eventCount===0&&raw.fullyRetained===true))return
 task.wakeQueued=true
 queueMicrotask(()=>{
  task.wakeQueued=false
  if(pendingDraftWriterCurrent(task)&&!task.flushing)void flushPendingDraftWriter(task)
 })
}
function notifyPendingDraftWriter(writer,accountId,status){
 for(const task of pendingDraftWriters){
  if(task.writer!==writer||task.accountId!==accountId)continue
  const previous=task.rawState;task.rawState=status.state
  if(status.state==='saved'&&previous!=='saved')wakePendingDraftWriter(task)
 }
}
function retirePendingDraftWriter(task){
 pendingDraftWriters.delete(task)
 task.unsubscribe?.();task.unsubscribe=null
 task.writer.close()
}
function flushPendingDraftWriter(task){
 if(task.flushing)return task.promise
 if(!pendingDraftWriters.has(task))return Promise.resolve(false)
 task.flushing=true
 task.promise=task.writer.settleLocal().then(async staged=>{
  if(!pendingDraftWriters.has(task))return false
  const saved=await task.writer.flush()
  if(!pendingDraftWriters.has(task))return false
  // An expired account session closes its old HTTP writer. Once every
  // operation is durably staged, fresh authenticated recovery owns the retry.
  const recoverable=task.writer.isStopped?.()&&task.writer.canTransfer?.()&&staged.every(result=>result.status==='fulfilled')
  if(saved&&task.finalization){
   const {spec,snapshot,controller,applied}=task.finalization
   const current=()=>pendingDraftWriterCurrent(task)
   let retired=false
   const settleTerminal=async()=>{
    const status=controller.status()
    // A tombstone must finish local staging even if its controller also closed.
    // A replaced/expired controller cannot authorize another automatic write.
    if(status.deleted===true){
     if(!await controller.settleDeleted()||!current())return false
     retired=true;return true
    }
    if(status.closed===true){retired=true;return true}
    return null
   }
   const flushReviewed=async()=>{
    if(!current())return false
    const before=await settleTerminal()
    if(!current())return false
    if(before!==null)return before
    const acknowledged=await controller.flush()
    if(!current())return false
    const after=await settleTerminal()
    if(!current())return false
    return after===null?acknowledged:after
   }
   if(!current()||!await flushReviewed())return false
   if(!retired){
    // The voice window is already closed. Reconcile only this captured attempt,
    // after its literal draft reached storage, with the ordinary approval gates.
    const checked=task.writer.recheck(),raw=task.writer.state()
    if(!current()||!checked||raw.recheck!==checked||raw.fullyRetained!==true)return false
    // A restored journal may lack earlier chunks. Its immutable acknowledged
    // words remain reviewable, but incomplete evidence cannot auto-fill fields
    // or keep this finished writer blocking every subsequent conversation.
    const manualOnly=raw.state==='saved'&&Number.isSafeInteger(raw.eventCount)&&Number.isSafeInteger(checked.events)&&checked.events>=0&&checked.events<raw.eventCount
    if(!manualOnly&&raw.eventCount!==checked.events)return false
    if(!manualOnly&&raw.eventCount!==0){
     if(!nativeVerifiedRawReady(controller.status(),raw)||!nativeAutoSaveVerifiedProtocol(spec,snapshot,controller,true,raw,applied))return false
     if(!current()||!await flushReviewed())return false
    }
   }
  }
  if(saved||recoverable)retirePendingDraftWriter(task)
  return saved||recoverable
 }).finally(()=>{task.flushing=false})
 void task.promise.catch(()=>{})
 return task.promise
}
function finishDraftWriter(r){
 if(!r.draftRecorder||[...pendingDraftWriters].some(task=>task.writer===r.draftRecorder))return
 const writer=r.draftRecorder
 let finalization=null
 if(r.autoSaveProtocol===true&&r.entryReady===true&&!r.pendingRecovery&&!r.closed&&r.reviewedSave&&r.protocolCapture&&r.captureSpec){
  const captured=r.protocolCapture.snapshot()
  const snapshot=Object.freeze({...captured,rows:Object.freeze(captured.rows.map(row=>Object.freeze({...row})))})
  finalization=Object.freeze({accountId:r.accountId,spec:Object.freeze({...r.captureSpec}),snapshot,controller:r.reviewedSave,applied:r.autoSaveApplied})
 }
 const task={accountId:r.accountId,writer,finalization,promise:null,flushing:false,wakeQueued:false,rawState:writer.state?.()?.state,unsubscribe:null}
 pendingDraftWriters.add(task)
 if(finalization){
  let previous=finalization.controller.status()
  task.unsubscribe=finalization.controller.subscribe?.(status=>{
   const acknowledged=status.state==='saved'&&(previous.state!=='saved'||status.revision!==previous.revision)
   const deleted=status.deleted===true&&previous.deleted!==true
   previous=status
   if(acknowledged||deleted)wakePendingDraftWriter(task)
  })??null
 }
 void flushPendingDraftWriter(task)
}
const interruptedAttempts=createNativeRecoveryFence()
// A new Smart Start handoff cannot inherit a parked same-coach transport.
// The in-memory marker never enters the provider, journal or course budget.
const matchesWindow=(r,accountId,personaId,locale,program,topic,handoff=null)=>r&&(!handoff||r.handoff===handoff)&&!r.closed&&r.accountId===accountId&&r.personaId===personaId&&r.locale===locale&&r.program===program&&(!topic||r.courseSessionId===topic)
function publish(r,patch){
 if(!r.ready||r.entryReady!==true||r.pendingRecovery||r.resolvingRecovery||r.parked||r.closed||r.earlyCompleted||r.micMuted||r.outputMuted||r.inputGate?.userSpeech||r.attunedRelax&&!r.practicePacer?.isActive())r.practiceCueWatchdog?.cancel()
 // Phase 0 and transport recovery are never admitted practice time.
 const guidedPracticeActive=Boolean(r.ready&&r.entryReady===true&&!r.pendingRecovery&&!r.resolvingRecovery&&!r.parked&&!r.closed&&!r.earlyCompleted&&!r.micMuted&&!r.outputMuted&&r.practicePacer?.isActive())
 const practiceQuiet=Boolean(guidedPracticeActive&&r.practicePacer?.isQuiet()&&!r.player?.playing&&!r.inputGate?.coachPending&&!r.inputGate?.userSpeech&&!r.inputGate?.isReflecting?.()&&(!r.inputGate?.waitingForAnswer?.()||isDeepRestSpec(r.captureSpec)||r.attunedRelax)&&(!r.turnDirector||r.turnDirector.allowPacing()))
  const pauseSeconds=practiceQuiet&&r.attemptClock?Math.ceil((r.practicePacer.quietRemainingMs(Date.now(),elapsedVoice(r),Math.min(r.attemptClock.remaining(performance.now()),(r.expiresAtMs-Date.now())/1000))??0)/1000):null
  const practiceSilent=r.practiceSilent===true
  r.practiceMusic?.sync(practiceQuiet&&!practiceSilent,guidedPracticeActive&&!practiceSilent,pauseSeconds===null?null:pauseSeconds*1000)
  if(practiceSilent!==Boolean(r.presentation.practiceSilent))patch={...patch,practiceSilent}
 if(practiceQuiet!==Boolean(r.presentation.practiceQuiet)||pauseSeconds!==(r.presentation.practicePauseSeconds??null))patch={...patch,practiceQuiet,practicePauseSeconds:pauseSeconds}
 if(guidedPracticeActive!==Boolean(r.presentation.guidedPracticeActive))patch={...patch,guidedPracticeActive}
 if(!guidedPracticeActive&&!r.parked)r.allowMeditationLock=false
 const meditationLockAllowed=Boolean(r.allowMeditationLock)
 if(meditationLockAllowed!==Boolean(r.presentation.meditationLockAllowed))patch={...patch,meditationLockAllowed}
 if(r.attunedRelax){
  const check=r.entryReady&&!r.closed&&!r.parked?r.protocolCapture?.privateAssessmentOffer?.():null
  const prior=r.presentation.assessment
  if(check?.sequence!==prior?.sequence||check?.scope.attemptId!==prior?.scope.attemptId||check?.skipOnly!==prior?.skipOnly)patch={...patch,assessment:check??null}
 }
 Object.assign(r.presentation,patch)
 // Keep the visible, admitted call awake during spoken cues and quiet listening.
 // Actual backgrounding still uses the existing microphone/privacy park path.
 r.screenWakeLock?.setActive(coachScreenNeedsWake(r.presentation.phase)&&!r.parked&&!r.closed&&!(guidedPracticeActive&&meditationLockAllowed))
 for(const [key,value] of Object.entries(patch))r.view?.setters[key]?.(value)
}
// Local presentation only: show saved answers plus fresh candidates without
// replaying prior dialogue or handing any saved value to the provider.
function reviewedPresentation(r,snapshot){
 return nativeReviewedPresentation(nativeDraftPresentation(snapshot,r.draftRecorder?.state().recheck,{eventCount:r.draftRecorder?.state().eventCount}),r.reviewedSave?.status().saved||[])
}
function attachView(r,view){
 if(r.view&&r.view!==view&&r.view.active.current===r)r.view.active.current=null
 r.view=view;view.active.current=r
 view.setTopic(r.courseSessionId)
 publish(r,r.presentation)
}
const elapsedVoice=r=>r.attemptClock?.elapsed(performance.now())??0
// Phase 0 is real audible dialogue, but is not yet an authorized practice.
// Project its own active time without changing the saved attempt or its budget.
const nativeClockView=(r,now=performance.now())=>r.pendingRecovery?
 {elapsed:0,remaining:r.pendingRecovery.remaining??null,navigationElapsed:r.navigationClock?.elapsed(now)??0}:
 {elapsed:r.attemptClock?.elapsed(now)??0,remaining:r.attemptClock?.remaining(now)??null,navigationElapsed:null}
const startDialogueClock=r=>{
 const now=performance.now()
 if(r.pendingRecovery)r.navigationClock?.start(now)
 else if(r.entryReady)r.attemptClock?.start(now)
 publish(r,nativeClockView(r,now))
}
const pauseAttempt=r=>{
 const now=performance.now()
 if(r.pendingRecovery){r.navigationClock?.pause(now);publish(r,nativeClockView(r,now));return}
 if(!r.entryReady||!r.attemptClock)return
 const spent=r.attemptClock.pause(now)
 publish(r,nativeClockView(r,now))
 if(r.protocolCapture)r.reviewedSave?.setElapsed(r.protocolCapture.snapshot(),spent)
}
export function nativeVoiceStartNotice(locale,personaId){
  const base=locale==='ru'?"Только для взрослых. Микрофон → Google Gemini Free (возможно обучение). Без личных данных. Черновик в кабинете.":"For adults. You send microphone audio to Google Gemini Free (may train models). No personal data. Draft saved in your account."
  if(personaId!=='caesar'||process.env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT!=='true')return base
  return base+(locale==='ru'?" Для видео вы разрешаете передать Simli только речь ИИ до 3 мин, не ваш микрофон или историю.":" For video, starting the session also consents to sending only non-personal AI speech to Simli (3 min max), not your microphone or history.")
}
export default forwardRef(function AntiStressNativeRehearsal({accountId,personaId,locale,program='anti-stress',initialTopic=null,handoff=null,onBack,reviewedCaesarAudio=null},ref){
 const mini=program==='anti-stress'&&initialTopic===ANTI_STRESS_MINI_SESSION_ID
 const t=words[locale],ids=mini?miniTopics:topics[program],active=useRef(null)
 const title=mini?(locale==='ru'?'Экспресс-релакс':'Express Relax'):t?.titles[program]
 const unit=locale==='ru'?'мин':'min'
 const query='?mode='+program+'-native',path='/api/app/my-coach/live-relay'+query
 const skillMode=coachSkillsModeForNative(program)
 const skillPreference=useCoachSkillPreference(accountId,personaId,skillMode)
 const skillOverrides=skillPreference.values
 const [attempt,setAttempt]=useState(0),[recoveryChoice,setRecoveryChoice]=useState(null),[previousProtocol,setPreviousProtocol]=useState(null)
 const [switchTarget,setSwitchTarget]=useState(null),[waitDeadline,setWaitDeadline]=useState(null),[waitSeconds,setWaitSeconds]=useState(0),[checkingWindow,setCheckingWindow]=useState(false)
 const switchOpen=Boolean(switchTarget)
 const switchRef=useRef(null),windowCheckRef=useRef(null),waitRef=useRef(null)
 const [capability,setCapability]=useState(null),[topic,setTopic]=useState(ids?.includes(initialTopic)?initialTopic:ids?.[0]),[phase,setPhase]=useState('idle')
 const [notice,setNotice]=useState(''),[turns,setTurns]=useState([]),[drafts,setDrafts]=useState({user:'',assistant:''}),[remaining,setRemaining]=useState(null)
 const [assessment,setAssessment]=useState(null)
 const [sampleProtocol,setSampleProtocol]=useState(null),[elapsed,setElapsed]=useState(0),[navigationElapsed,setNavigationElapsed]=useState(null),[matchedStageId,setMatchedStageId]=useState(null)
 const waveRef=useRef(null),chatScreenRef=useRef(null),chatBodyRef=useRef(null),readinessRef=useRef(null),viewRef=useRef(null)
 const [chatOpen,setChatOpen]=useState(false)
 useLayoutEffect(()=>{
  const dialog=chatScreenRef.current
  if(chatOpen&&dialog?.isConnected&&!dialog.open)dialog.showModal()
 },[chatOpen])
 const inlineChatRef=useRef(null),inlineChatFollowsLatest=useRef(true)
 const chatFollowsLatest=useRef(true)
 const chatFrame=useRef(null)
 useEffect(()=>()=>cancelAnimationFrame(chatFrame.current),[])
 function showNativeChat(review=false){
  chatFollowsLatest.current=!review
  setChatOpen(true)
  cancelAnimationFrame(chatFrame.current)
  chatFrame.current=requestAnimationFrame(()=>{
   const body=chatBodyRef.current
   if(!body)return
   if(review){
    const report=body.querySelector('#native-live-protocol')
    if(report)body.scrollTop+=report.getBoundingClientRect().top-body.getBoundingClientRect().top
   }else body.scrollTop=body.scrollHeight
   chatScreenRef.current?.querySelector('[data-native-chat-back]')?.focus({preventScroll:true})
  })
 }
 const [micMuted,setMicMuted]=useState(false),[outputMuted,setOutputMuted]=useState(false),[portraitVisible,setPortraitVisible]=useState(true)
 const ownerSimliPilot=useRef(null),ownerSimliScope=useRef(null)
 const [ownerSimliPortrait,setOwnerSimliPortrait]=useState(null)
 const [ownerSimliReceipt,setOwnerSimliReceipt]=useState(null)
 const ownerSimliPortraitNode=useRef(null)
 ownerSimliPortraitNode.current=ownerSimliPortrait
 const [captionIssue,setCaptionIssue]=useState(false),[micReady,setMicReady]=useState(false)
 const [turnTiming,setTurnTiming]=useState([])
 const [turnAccounting,setTurnAccounting]=useState(null)
 const [reviewAvailable,setReviewAvailable]=useState(false),[reviewEnabled,setReviewEnabled]=useState(false),[reviewStatus,setReviewStatus]=useState(null)
 const [expanded,setExpanded]=useState(true),[protocolOpen,setProtocolOpen]=useState(false)
 const revealSaveError=useCallback(()=>setProtocolOpen(true),[])
 function reviewPausedProtocol(){
  if(endBusyRef.current)return
  setEndActionsOpen(false);setProtocolOpen(true)
  showNativeChat(true)
 }
 const [autoSaveProtocol,setAutoSaveProtocol]=useState(false)
 const [draftSaveStatus,setDraftSaveStatus]=useState(null)
 const [closedDraftReview,setClosedDraftReview]=useState(null)
 const draftRecorderRef=useRef(null)
 const [guidedPracticeActive,setGuidedPracticeActive]=useState(false),[darkPractice,setDarkPractice]=useState(false)
 const [practiceQuiet,setPracticeQuiet]=useState(false),[practicePauseSeconds,setPracticePauseSeconds]=useState(null),[practiceSilent,setPracticeSilent]=useState(false)
 const [meditationLockAllowed,setMeditationLockAllowed]=useState(false)
 const darkPracticeRef=useRef(null)
 const protocolReviewRef=useRef(null)
 const [reviewPrompt,setReviewPrompt]=useState('')
 const [endActionsOpen,setEndActionsOpen]=useState(false),[endSaving,setEndSaving]=useState(false),[endError,setEndError]=useState(false)
 const caesarVideo=useRef(null),caesarRequest=useRef(0),caesarCurrent=useRef(null)
 const [caesarChoice,setCaesarChoice]=useState(null),[caesarState,setCaesarState]=useState('idle'),[caesarNotice,setCaesarNotice]=useState('')
 const endBusyRef=useRef(false),pendingCoachSwitchRef=useRef(false),pendingSessionSwitchRef=useRef(null)
 const [sessionSwitchRetry,setSessionSwitchRetry]=useState(null)
 // Keep the chosen target across the explicit review of this exact stopped session.
 const deferredSessionSwitchRef=useRef(null)
 const [reviewRevision,setReviewRevision]=useState(0)
 const notifyReviewChange=useCallback(()=>setReviewRevision(value=>value+1),[])
 const ru=locale==='ru'
 const meditationCopy=({ru:{dark:'Тёмный экран медитации',active:'Медитация продолжается',back:'Вернуться к экрану',pause:'Пауза',end:'Завершить',note:'Экран остаётся активным. При блокировке телефона звук может остановиться.'},en:{dark:'Dim meditation screen',active:'Meditation continues',back:'Return to session',pause:'Pause',end:'End',note:'The screen stays awake. Locking the phone may interrupt audio.'},es:{dark:'Pantalla oscura de meditación',active:'La meditación continúa',back:'Volver a la sesión',pause:'Pausa',end:'Finalizar',note:'La pantalla permanece activa. Bloquear el teléfono puede interrumpir el audio.'}})[locale]||{dark:'Dim meditation screen',active:'Meditation continues',back:'Return to session',pause:'Pause',end:'End',note:'Locking the phone may interrupt audio.'}
 const meditationLockCopy=({ru:{label:'Разрешить выключение экрана',note:'При блокировке микрофон выключится. Если iPhone разрешит, текущая инструкция прозвучит до конца. Затем продолжите с того же места после разблокировки.',draining:'Коуч заканчивает текущую инструкцию. Микрофон выключен.'},en:{label:'Allow screen lock',note:'Locking turns off the microphone. If supported, the current instruction finishes playing. Unlock and continue from there.',draining:'The coach is finishing the current instruction. The microphone is off.'},es:{label:'Permitir bloquear la pantalla',note:'Al bloquear se apaga el micrófono. Si es compatible, termina la instrucción actual. Desbloquea y continúa desde allí.',draining:'El coach está terminando la instrucción actual. El micrófono está apagado.'}})[locale]
 const meditationSoundCopy=({ru:{label:'Музыка во время пауз',quiet:'Тихая пауза · коуч продолжит',music:'Пауза медитации · коуч продолжит',returning:'Коуч готовит следующую реплику…'},en:{label:'Music during pauses',quiet:'Quiet pause · the coach will continue',music:'Meditation pause · the coach will continue',returning:'The coach is preparing the next cue…'},es:{label:'Música durante las pausas',quiet:'Pausa tranquila · el coach continuará',music:'Pausa de meditación · el coach continuará',returning:'El coach prepara la siguiente indicación…'}})[locale]||{label:'Music during pauses',quiet:'Quiet pause · the coach will continue',music:'Meditation pause · the coach will continue',returning:'The coach is preparing the next cue…'}
 function togglePracticeSound(e){
  const r=active.current
  if(!e.nativeEvent.isTrusted||document.visibilityState!=='visible'||!r?.entryReady||!r.ready||r.parked||r.closed||r.earlyCompleted||!r.practicePacer?.isActive())return
  r.practiceSilent=!r.practiceSilent
  publish(r,{})
 }
 function toggleMeditationLock(e){
  const r=active.current
  if(!e.nativeEvent.isTrusted||document.visibilityState!=='visible'||!darkPracticeRef.current?.open||!r?.entryReady||!r.ready||r.parked||r.closed||r.earlyCompleted||r.micMuted||r.outputMuted||!r.practicePacer?.isActive())return
  r.allowMeditationLock=!r.allowMeditationLock
  publish(r,{})
 }
 useEffect(()=>{
  const dialog=darkPracticeRef.current
  if(!darkPractice||!guidedPracticeActive){if(dialog?.open)dialog.close();if(darkPractice)setDarkPractice(false);return}
  try{if(dialog&&!dialog.open)dialog.showModal()}catch{setDarkPractice(false)}
 },[darkPractice,guidedPracticeActive])
 const persona=getCoachPersona(personaId)
 const name=localCoachText(persona?.name,locale)||t?.coach
 const controls=ru?{video:'Показать видео',hideVideo:'Скрыть видео',mute:'Выключить микрофон',unmute:'Включить микрофон',speaker:'Выключить звук',speakerOn:'Включить звук',muted:'Микрофон выключен',privacy:'Условия голосового диалога'}:locale==='es'?{video:'Mostrar vídeo',hideVideo:'Ocultar vídeo',mute:'Silenciar micrófono',unmute:'Activar micrófono',speaker:'Silenciar altavoz',speakerOn:'Activar altavoz',muted:'Micrófono silenciado',privacy:'Condiciones de la conversación por voz'}:{video:'Show video',hideVideo:'Hide video',mute:'Mute microphone',unmute:'Unmute microphone',speaker:'Mute speaker',speakerOn:'Unmute speaker',muted:'Microphone muted',privacy:'Voice conversation terms'}
 const progress=program==='clarity'?capability?.clarityProgress:null
 const available=capability?.available===true&&capability.model==='gemini-3.1-flash-live-preview'
 const running=['connecting','listening','speaking','thinking','reconnecting'].includes(phase)
 const paused=phase==='paused',ongoing=running||paused
 // Preconnect during the admitted native voice setup; never relay PCM until entryReady.
 ownerSimliScope.current={enabled:process.env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT==='true',mini,visible:portraitVisible&&!outputMuted&&ownerSimliPhaseAllowsConnection(phase),accountId,personaId,locale,program,courseSessionId:topic}
 const ownerSimliEligible=Boolean(!active.current?.ownerSimliOpeningDisabled&&active.current?.view===viewRef.current&&syntheticNativeCaesarPreconnectAllowed(ownerSimliScope.current,active.current))
 const ownerSimliReceiptRun=ownerSimliEligible?active.current:null
 // Video follows the current registered voice run across scenario types. Never forward
 // unreviewed Gemini PCM, raw microphone, captions or private history.
 const [motionLive,setMotionLive]=useState(false)
 const caesarRun=active.current
 const caesarEligible=Boolean(!ownerSimliEligible&&!outputMuted&&personaId==='caesar'&&running&&caesarRun?.view===viewRef.current&&caesarRun.accountId===accountId&&Boolean(topic)&&caesarRun.courseSessionId===topic&&caesarRun.personaId===personaId&&caesarRun.locale===locale&&caesarRun.entryReady===true&&!caesarRun.earlyCompleted&&caesarRun.started&&caesarRun.ready&&!caesarRun.closed&&!caesarRun.parked&&reviewedCaesarOutput(reviewedCaesarAudio,accountId,caesarRun.videoProtocolId))
 const caesarBound=Boolean(caesarEligible&&portraitVisible&&caesarChoice===caesarRun)
 caesarCurrent.current={run:caesarRun,eligible:caesarEligible&&portraitVisible,source:reviewedCaesarAudio,accountId,locale}
 useEffect(()=>{if(!portraitVisible){caesarRequest.current++;setCaesarChoice(null);void caesarVideo.current?.stop()}},[portraitVisible])
 useEffect(()=>{
  if(!caesarBound){caesarRequest.current++;void caesarVideo.current?.stop();return}
  if(caesarState!=='playing')return
  const scope={accountId,protocolId:caesarRun.videoProtocolId,isCurrent:()=>caesarCurrent.current?.eligible===true&&caesarCurrent.current.run===caesarRun&&caesarCurrent.current.source===reviewedCaesarAudio&&active.current===caesarRun&&caesarRun.view===viewRef.current&&caesarRun.ready&&!caesarRun.closed&&!caesarRun.parked}
  const detach=bindCaesarOutput(reviewedCaesarAudio,caesarVideo.current,scope)
  if(!detach)void caesarVideo.current?.stop()
  return detach||undefined
 },[caesarBound,caesarState,caesarRun,accountId,reviewedCaesarAudio])
 useEffect(()=>()=>{caesarRequest.current++;void caesarVideo.current?.stop()},[accountId,personaId,locale,program,topic])
 async function requestCaesarVideo(){
  const request=++caesarRequest.current
  setCaesarNotice('')
  if(!caesarEligible||!portraitVisible)return
  try{
   const status=await createCaesarVideoHttp().requestStatus()
   const latest=caesarCurrent.current
   if(request!==caesarRequest.current||!latest?.eligible||latest.run!==caesarRun||latest.source!==reviewedCaesarAudio||latest.accountId!==accountId||latest.locale!==locale||active.current!==caesarRun||caesarRun.view!==viewRef.current||!caesarRun.ready||caesarRun.parked||caesarRun.closed)return
   if(!status?.approvedForConsent||!reviewedCaesarOutput(reviewedCaesarAudio,accountId,caesarRun.videoProtocolId))throw Error('UNAVAILABLE')
   setCaesarChoice(caesarRun)
  }catch{if(request===caesarRequest.current)setCaesarNotice(({ru:'Видео сейчас недоступно. Продолжайте голосом.',en:'Video is currently unavailable. Continue by voice.',es:'El vídeo no está disponible. Continúa por voz.'})[locale]||'Video is currently unavailable. Continue by voice.')}
 }
 const motionActive=Boolean(!ownerSimliEligible&&!caesarEligible&&personaId==='caesar'&&portraitVisible&&!outputMuted&&running&&
  caesarRun?.view===viewRef.current&&caesarRun.accountId===accountId&&caesarRun.courseSessionId===topic&&caesarRun.locale===locale&&
  caesarRun.motion&&caesarRun.entryReady&&!caesarRun.earlyCompleted&&!caesarRun.parked&&!caesarRun.closed&&caesarRun.ready)
 const showLiveVideo=motionActive&&motionLive||ownerSimliEligible&&ownerSimliReceipt?.status==='live'||caesarBound&&caesarState==='playing'
 const ownerSimliUnavailable=personaId==='caesar'&&portraitVisible&&ownerSimliPhaseAllowsVideo(phase)&&!ownerSimliEligible
 const awaitingAudibleReply=phase==='listening'&&!micReady&&!micMuted&&Boolean(active.current?.inputGate?.coachPending||active.current?.inputGate?.userSpeech)
 const replyLabel=({ru:'Коуч готовит ответ…',en:'Preparing a reply…',es:'Preparando una respuesta…'})[locale]
 const listeningLabel=practiceQuiet?(practiceSilent?meditationSoundCopy.quiet:meditationSoundCopy.music)+(practicePauseSeconds===null?'':' · '+clock(practicePauseSeconds)):phase==='thinking'&&active.current?.practiceCueWatchdog?.isPending()?meditationSoundCopy.returning:phase==='thinking'?(ru?'Готовлю продолжение диалога…':'Preparing the conversation…'):awaitingAudibleReply?replyLabel:phase==='listening'&&!micReady&&!micMuted?({ru:'Микрофон готовится…',en:'Microphone getting ready…',es:'Preparando el micrófono…'})[locale]:t?.[phase]
 const continueLabel=ru?'Продолжить разговор':'Continue conversation'
 const pausedLabel=ru?'Разговор на паузе · нажмите Play':'Conversation paused · press Play'
 const busyLabel=ru?'У вас есть незавершённый разговор.':'You have an unfinished conversation.'
 const nextVoiceLabel=({ru:'Следующий звонок',en:'Next voice call',es:'Próxima llamada'})[locale]||'Next voice call'
 const waitLabel=({ru:'Проверим доступность автоматически через',en:'Checking availability again in',es:'Volveremos a comprobar la disponibilidad en'})[locale]||'Checking availability again in'
 const activeExpressRelease=sampleProtocol?.id&&sampleProtocol?.program===program&&sampleProtocol?.coachId===personaId&&sampleProtocol?.courseSessionId===topic&&sampleProtocol?.locale===locale&&sampleProtocol?.protocolCourseId==='express-relax'?sampleProtocol.releaseId:undefined
 const activeDialogueRelease=sampleProtocol?.courseSessionId===topic&&sampleProtocol?.locale===locale&&(sampleProtocol?.activeCoachId??sampleProtocol?.resumeCoachId)===personaId?sampleProtocol.releaseId:null
 const preferredDialogueEdition=nativeAttunedClarityNewEdition(program,topic,personaId,locale)
 const dialogueEdition=activeDialogueRelease?activeDialogueRelease===NATIVE_ATTUNED_CLARITY_EDITION?activeDialogueRelease:null:preferredDialogueEdition
 const unmarkedExpress=Boolean(sampleProtocol?.compactExpress!==false&&sampleProtocol?.coachId===personaId&&sampleProtocol?.courseSessionId===topic&&sampleProtocol?.locale===locale&&['express-relax','anti-stress-mini'].includes(sampleProtocol?.protocolCourseId)&&sampleProtocol.releaseId===undefined)
 const closedReview=closedDraftReview?.accountId===accountId&&closedDraftReview.personaId===personaId&&closedDraftReview.spec.locale===locale&&closedDraftReview.spec.courseSessionId===topic?closedDraftReview:null
 const spec=useMemo(()=>{
  if(!t||!ids?.includes(topic))return null
  if(closedReview)return closedReview.spec
  const options={relaxPreferences:mini,personaId,compactExpress:true,dialogueEdition}
  const selected=unmarkedExpress?nativeRehearsalProtocolSpec(program,topic,locale,options):nativeRuntimeScenarioSpec(program,topic,locale,{...options,...(mini?{scenarioReleaseId:activeExpressRelease??FRESH_EXPRESS_SCENARIO_RELEASE}:{})})
  return nativeSharedClarityRecovery(selected)&&sampleProtocol?.activeCoachId===personaId&&sampleProtocol?.courseSessionId===topic&&sampleProtocol?.locale===locale?{...selected,resumeCoachId:sampleProtocol.resumeCoachId,activeCoachId:personaId}:selected
 },[t,ids,program,topic,locale,mini,personaId,dialogueEdition,unmarkedExpress,activeExpressRelease,sampleProtocol?.activeCoachId,sampleProtocol?.resumeCoachId,sampleProtocol?.courseSessionId,sampleProtocol?.locale,closedReview])
 // Navigation follows the completed edition. Legacy Mini earns no course credit.
 const nextLessonCoachId=phase==='ended'&&mini&&spec?.compactExpress===true&&spec.protocolCourseId==='express-relax'&&spec.coachId===personaId&&expressRelaxCompletionTarget(locale,personaId,spec.releaseId)&&(!isDeepRestSpec(spec)||sampleProtocol?.rows?.some(row=>row.fieldId==='practice_followup'&&row.status==='candidate'&&row.value===(ru?'Завершить':'Finish')))&&(!isAttunedRelaxRatingRelease(spec?.releaseId)||sampleProtocol?.incompletePractice!==true&&sampleProtocol?.rows?.some(row=>row.fieldId==='finish'&&row.status==='candidate'))?personaId:null
 const choice=recoveryChoice?.accountId===accountId&&recoveryChoice.personaId===personaId&&recoveryChoice.locale===locale&&recoveryChoice.courseSessionId===topic?recoveryChoice:null
 const liveRating=mini&&running?liveRelaxRatingWindow(spec,sampleProtocol,matchedStageId,assessment):null
 function isAssessmentCurrent(){
  const r=active.current,live=r?.protocolCapture?.privateAssessmentOffer?.()
  return Boolean(assessment&&live&&r.entryReady&&r.ready&&!r.closed&&!r.parked&&
   live.scope.attemptId===assessment.scope.attemptId&&live.sequence===assessment.sequence&&live.when===assessment.when&&live.skipOnly===assessment.skipOnly)
 }
 function recordPrivateAssessment(row){
  const r=active.current
  if(!r?.attunedRelax||!r.entryReady||r.closed||r.parked||!r.ready||!r.protocolCapture.submitAssessmentDecision(row))return false
  const shot=r.protocolCapture.snapshot()
  publish(r,{sampleProtocol:reviewedPresentation(r,shot),matchedStageId:r.protocolCapture.dialogueStageId()})
  return true
 }
 function saveNeutralProtocol(r,snapshot){
  if(!r.autoSaveProtocol||r.closed)return true
  const ok=nativeAutoSaveVerifiedProtocol(r.captureSpec,snapshot,r.reviewedSave,true,r.draftRecorder?.state(),r.autoSaveApplied)
  if(!ok)publish(r,{protocolOpen:true,notice:safeError(t,'protocol-recovery')})
  return ok
 }
 function toggleAutoSaveProtocol(e){
  const r=active.current
  if(!e.nativeEvent.isTrusted||!r||r.closed||r.pendingRecovery||!r.entryReady||!r.reviewedSave||!r.protocolCapture||!r.draftRecorder)return
  r.autoSaveProtocol=e.target.checked===true
  publish(r,{autoSaveProtocol:r.autoSaveProtocol})
  if(r.autoSaveProtocol)saveNeutralProtocol(r,r.protocolCapture.snapshot())
 }
 function clean(r){
  if(!r)return
  let draftReady=true
  try{finishDraftWriter(r)}catch{draftReady=false}
  r.autoSaveProtocol=false
  r.pendingBackgroundAccent=null
  try{r.view?.stopCaesarVideo?.()}catch{}
  r.closed=true;r.ready=false
  try{r.view?.stopOwnerSimli?.()}catch{}
  try{r.screenWakeLock?.release()}catch{}
  try{r.parkedAudioDrain?.finish(false)}catch{}
  r.parkedAudioDrain=null;r.practiceHoldSocket=null;r.allowMeditationLock=false
  try{r.practiceMusic?.dispose()}catch{};r.practiceMusic=null
  try{r.abort.abort()}catch{}
  clearTimeout(r.timer);clearTimeout(r.completionFarewellTimer);clearTimeout(r.pauseTimer);clearTimeout(r.setupTimer);clearTimeout(r.socketErrorTimer);clearTimeout(r.inputCompletionTimer);clearTimeout(r.reconnectTimer);clearInterval(r.interval)
  if(r.visibilityHandler){document.removeEventListener('visibilitychange',r.visibilityHandler);window.removeEventListener('pagehide',r.visibilityHandler)}
  if(r.ownedRelay&&r.socket&&!r.relayEndObserved)finishOwnedSocket(r,r.socket)
  else try{r.socket?.close(1000,'practice ended')}catch{}
  r.motion?.close();r.token=null;r.resumeHandle=null
  if(r.node?.port)r.node.port.onmessage=null
  if(r.node)r.node.onaudioprocess=null
  for(const node of [r.node,r.source,r.sink])try{node?.disconnect()}catch{}
  try{for(const track of r.stream?.getTracks()||[])try{track.stop()}catch{}}catch{}
  try{r.unbindAudioRecovery?.()}catch{};r.unbindAudioRecovery=null
  try{r.player?.stop()}catch{}
  try{void r.context?.close().catch(()=>{})}catch{}
  try{restoreCoachIos27LiveDuplex(navigator)}catch{}
  // Optional cleanup must never prevent microphone/socket shutdown.
  for(const reset of [()=>r.protocolCapture?.resetBoundary(),()=>r.practicePacer?.reset(),()=>r.turnDirector?.reset(),()=>r.captionCapture?.reset(),()=>r.draftInputCapture?.reset(),()=>r.safetyGuard?.reset(),()=>r.reviewCapture?.reset()])try{reset()}catch{}
  r.reviewCapture=null
  return draftReady
 }
 function stop(r,next='ended',code=null,localNotice=null,recoverable=false,switchingCoach=false){
  if(!r||nativeWindow!==r)return
  r.turnTiming?.discard()
  nativeWindow=null
  if(r.view?.active.current===r)r.view.active.current=null
  let saveIssue=false,needsReview=false
  try{
   captureNativeDraftInput(r,null,true)
   pauseAttempt(r)
   if(r.protocolCapture&&r.entryReady){
    if(!r.parked&&!r.pendingRecovery&&r.inputGate?.userSpeech===true){
     // Ending may precede Gemini's reply. Preserve only an already explicit
     // final microphone caption; never finalize an unplayed coach question.
     const inputEnd=finalizedObservedInputBoundary()
     const interruptedCoach=r.captionCapture.snapshot().assistant
     publishCaptions(r,inputEnd)
     if(interruptedCoach)r.draftRecorder?.append([{role:'coach',text:interruptedCoach,atMs:Date.now()}],{coachInterrupted:true})
     const finalized=r.protocolCapture.observe(inputEnd,Date.now())
     const checkpoint=nativeCompletionCheckpoint(r.captureSpec,finalized,r.protocolCapture.checkpointCursor?.(),next==='ended'&&!code&&!localNotice&&!switchingCoach)
     if(finalized&&checkpoint&&r.reviewedSave&&!r.reviewedSave.setCursor(finalized,checkpoint,elapsedVoice(r)))saveIssue=true
    }
    const captured=r.protocolCapture.snapshot()
    const closingCheckpoint=nativeCompletionCheckpoint(r.captureSpec,captured,r.protocolCapture.checkpointCursor?.(),next==='ended'&&!code&&!localNotice&&!switchingCoach)
    if(closingCheckpoint&&r.reviewedSave&&!r.reviewedSave.setCursor(captured,closingCheckpoint,elapsedVoice(r)))saveIssue=true
    if(r.autoSaveProtocol&&!saveNeutralProtocol(r,captured))saveIssue=true
    const shot=reviewedPresentation(r,captured)
    const review=nativeProtocolReviewState(shot,r.reviewedSave?.status())
    needsReview=review.pending>0
    publish(r,{sampleProtocol:shot,...(needsReview||review.unresolved>0||!shot.rows.length?{protocolOpen:true}:{})})
   }
  }catch{saveIssue=true}
  finally{
   try{void Promise.resolve(r.reviewedSave?.flush()).catch(()=>{})}catch{saveIssue=true}
   if(clean(r)===false)saveIssue=true
  }
  // Retire the old entry prompt and any transient reconnect notice. The final
  // safety or save notice, when present, is published below.
  if(next==='ended'&&(r.presentation?.notice||r.presentation?.recoveryChoice))publish(r,{notice:'',recoveryChoice:null,navigationElapsed:null})
  if(saveIssue&&!localNotice&&!code)localNotice=safeError(t,'protocol-recovery')
  r.view?.waveRef.current?.style.setProperty('--coach-mic-level','0')
  publish(r,{phase:next,endActionsOpen:next==='ended'||(recoverable&&!needsReview),autoSaveProtocol:false,remaining:r.pendingRecovery?r.pendingRecovery.remaining??null:r.started?r.attemptClock?.remaining(performance.now())??null:null,elapsed:r.entryReady&&r.attemptClock?elapsedVoice(r):r.presentation?.elapsed??0,micMuted:false,outputMuted:false,captionIssue:false,micReady:false,reviewAvailable:false,reviewEnabled:false,reviewStatus:null,drafts:{user:'',assistant:''},...(localNotice?{notice:localNotice}:code?{notice:safeError(t,code)}:{})})
  if(r.tokenRequestStarted){
   const view=r.view
   if(view)view.relayClosing=r.relayClosing??null
   r.view?.refreshWindow?.()
  }
  r.view=null
  // Notify other mounted views only after this exact local transport has closed.
  // The server reservation remains authoritative; observers merely re-read it.
  for(const reconcile of r.switchObservers||[])try{reconcile()}catch{}
  r.switchObservers?.clear()
  return r.relayClosing
 }
 // A failed voice connection is not successful completion of the session.
 // Preserve the exact journal identity before resource cleanup; the next
 // trusted Play must read back this attempt, not silently create a new one.
 function interruptTransport(r,code='provider',detail=null){
  if(!r||nativeWindow!==r)return
  if(r.earlyCompleted||r.completionGate?.confirmed()){stop(r);return}
  const id=nativeInterruptedAttemptId(r)
  if(id)interruptedAttempts.remember(r,id)
  const notice=id?(ru?'Связь прервалась. Сессия не завершена. ':'Connection interrupted. Your session is unfinished. ')+(detail||safeError(t,code)):detail||safeError(t,code)
  stop(r,'error',code,notice,Boolean(id))
 }
 function finishProviderWindow(r){
  if(r.earlyCompleted){stop(r);return}
  console.info('HH_NATIVE_FREE_WINDOW_END',r.attemptClock?.elapsed(performance.now())??0,r.attemptClock?.remaining(performance.now())??null)
  if(!r.attemptClock?.exhausted(performance.now()))interruptTransport(r)
  else if(r.completionGate?.confirmed())stop(r)
  else interruptTransport(r,'provider',ru?'Время голосового канала истекло. Готовность завершить не подтверждена.':'The voice window expired without confirmed readiness to finish.')
 }
 function releaseCapture(r){
  r.duplex?.reset();r.bargeFence?.reset();r.player?.setVolume?.(1)
  try{r.source?.disconnect()}catch{}
  r.source=null
  r.stream?.getTracks().forEach(track=>track.stop());r.stream=null
 }
 // Retire transport immediately; let scheduled farewell PCM drain before showing end actions.
 function finishMiniFarewell(r){
  if(nativeWindow!==r||r.closed||r.earlyCompleted)return
  r.pendingBackgroundAccent=null
  clearTimeout(r.completionFarewellTimer);r.completionFarewellPending=false
  try{r.view?.stopOwnerSimli?.()}catch{}
  try{r.view?.stopCaesarVideo?.()}catch{}
  r.earlyCompleted=true;r.ready=false;r.resumeHandle=null
  clearInterval(r.interval);clearTimeout(r.reconnectTimer);clearTimeout(r.setupTimer);clearTimeout(r.socketErrorTimer);clearTimeout(r.inputCompletionTimer)
  r.reconnectTimer=null
  const socket=r.socket;r.socket=null
  if(r.ownedRelay&&socket)finishOwnedSocket(r,socket)
  else try{socket?.close(1000,'practice completed')}catch{}
  releaseCapture(r);r.practicePacer?.reset()
  publish(r,{micReady:false})
  if(!r.player?.playing)stop(r)
  else r.completionFarewellTimer=setTimeout(()=>{if(nativeWindow===r&&r.earlyCompleted)stop(r)},20000)
 }
 function clearPracticeHold(r){
  if(!r.practiceHoldSocket)return
  r.parkedAudioDrain?.finish(false);r.parkedAudioDrain=null
  r.practiceHoldSocket=null;r.practicePacer?.reset();r.turnDirector?.reset()
 }
 function park(r,options){
  if(nativeWindow!==r||r.closed)return
  const {keepPractice=false,drainPractice=false}=options||{}
  if(r.earlyCompleted||r.completionGate?.confirmed()){stop(r);return}
  preserveFinalNativeInput(r)
  r.pendingBackgroundAccent=null
  r.completionGate?.reset();r.completionTurnAudio=false;r.completionRepairPending=false
  void Promise.resolve(r.reviewedSave?.flush()).catch(()=>{})
  void r.draftRecorder?.flush()
  // Before requesting a credential there is no reservation to retain.
  if(!r.tokenRequestStarted){stop(r,'idle');return}
  if(r.parked&&!r.resuming){if(!drainPractice)r.parkedAudioDrain?.finish(false);if(!keepPractice)clearPracticeHold(r);return}
  // The consented meditation survives only a clean local audio boundary on
  // the same admitted transport. Never retain unfinished human input.
  const hold=keepPractice&&r.entryReady&&r.ready&&!r.pendingRecovery&&!r.resolvingRecovery&&!r.micMuted&&!r.outputMuted&&r.socket?.readyState===1&&
   !r.inputGate.userSpeech&&!r.inputGate.voicedMs&&!r.inputGate.coachPending&&!r.inputGate.awaitingInputCompletion()&&!r.inputGate.isReflecting()&&
   (!r.turnDirector||r.turnDirector.allowPacing())&&r.practicePacer?.pauseAtBoundary(Date.now())===true
  if(hold)r.practiceHoldSocket=r.socket
  else clearPracticeHold(r)
  r.view?.stopOwnerSimli?.();r.view?.stopCaesarVideo?.();r.parked=true;r.resuming=false;r.pauseGeneration=(r.pauseGeneration||0)+1;r.pendingParkedContinuation=null
  r.screenWakeLock?.release()
  clearTimeout(r.reconnectTimer);r.reconnectTimer=null
  clearTimeout(r.inputCompletionTimer);r.inputCompletionTimer=null
  pauseAttempt(r)
  r.parkedProviderTurn=parkNativeProviderTurn(r.parkedProviderTurn,r.socket,r.inputGate,r.bargeFence)
  clearReplyGrace(r)
  r.turnTiming?.discard();clearSemanticNavigation(r);r.recoveryAck?.abort();const preserveQuestion=r.inputGate.resetTransport(performance.now())
  releaseCapture(r);if(!hold){r.practicePacer?.reset();r.turnDirector?.reset()}r.protocolCapture?.resetBoundary({preserveQuestion});r.captionCapture?.reset();r.safetyGuard?.reset();r.reviewCapture?.reset();r.reviewCapture=null
  if(r.started&&r.ready&&r.socket?.readyState===1){
   try{r.socket.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}))}catch{}
  }
  // Only a fully received cue, after a separate visible user opt-in and
  // physical mic release, may finish from the existing bounded local PCM.
  // No new provider turn is requested while the document is hidden.
  if(hold&&drainPractice&&r.allowMeditationLock&&!r.stream&&r.player?.playing){
   r.parkedAudioDrain=startParkedMeditationDrain({context:r.context,player:r.player,expiresAtMs:r.expiresAtMs,
    selectPlayback:()=>selectCoachIosMeditationPlayback(navigator),restoreRoute:()=>restoreCoachIos27LiveDuplex(navigator),
    onResult:completed=>{
     r.parkedAudioDrain=null
     if(nativeWindow!==r||r.closed||!r.parked)return
     if(completed&&r.practiceHoldSocket===r.socket)r.practicePacer?.finishParkedPlayback()
     publish(r,{notice:''})
    }})
  }
  if(!r.parkedAudioDrain){r.player?.stop();void r.context?.suspend?.().catch(()=>{});restoreCoachIos27LiveDuplex(navigator)}
  r.view?.waveRef.current?.style.setProperty('--coach-mic-level','0')
  clearTimeout(r.pauseTimer)
  r.pauseTimer=setTimeout(()=>{if(nativeWindow===r&&r.parked&&!r.closed)interruptTransport(r)},600000)
  publish(r,{phase:'paused',endActionsOpen:true,notice:r.parkedAudioDrain?(meditationLockCopy?.draining||'The coach is finishing the current instruction.'): '',captionIssue:false,micReady:false,reviewEnabled:false,reviewStatus:null,drafts:{user:'',assistant:''}})
 }
 async function persistEntry(r){
  if(r.entrySaving||r.entrySaved||r.closed)return
  r.entrySaving=true
  try{
   if(r.reviewedSave){
    if(!r.reviewedSave.setEntryCheck(r.protocolCapture.snapshot(),r.entryData)||!await r.reviewedSave.flush())throw Error('NATIVE_ENTRY_SAVE')
    const status=r.reviewedSave.status()
    if(!status.savedEntryCheck||status.savedEntryCheck!==status.entryCheck)throw Error('NATIVE_ENTRY_READBACK')
   }
   r.entrySaved=true
  }catch{if(nativeWindow===r&&!r.closed)stop(r,'error','protocol-recovery')}
  finally{r.entrySaving=false}
  if(nativeWindow===r&&!r.closed)greet(r)
 }
 // Old constrained sockets keep the previously admitted navigation contract.
 // New sockets already have the direct-navigation prompt and no turn Director.
 function clearSemanticNavigation(r){
  r.phaseZeroSpeech?.retireInvitation()
  r.semanticNavigation=null
  if(r.semanticNavigationAck){r.semanticNavigationAck.abort();if(r.recoveryAck===r.semanticNavigationAck)r.recoveryAck=null;r.semanticNavigationAck=null}
 }
 function navigationChoiceNotice(r){
  if(r.locale==='es'){
   publish(r,{notice:r.pendingRecovery?.remaining===0?'Dime si quieres volver a empezar.':'Te escucho. Dime con tus palabras si quieres continuar o volver a empezar.'})
   return
  }
  publish(r,{notice:r.pendingRecovery?.remaining===0?(r.locale==='ru'?'Скажите, что хотите начать заново.':'Tell me you want to start again.'):(r.locale==='ru'?'Я слушаю. Можно сказать своими словами: продолжить или начать заново.':'I’m listening. Tell me in your own words: continue or start again.')})
 }
 function recoveryQuestion(r,clarify){
  const args=[r.locale,r.personaId,r.pendingRecovery.remaining!==0,clarify,r.pendingRecovery.previousCoachId??null]
  if(nativeSemanticNavigationEnabled(r.token?.navigationMode))return nativeSemanticNavigationCue(...args,r.pendingRecovery,r.presentation.recoveryChoice?.preview)
  return r.turnDirector?resumeChoiceCue(...args):resumeLiveNavigationCue(...args,r.pendingRecovery,r.presentation.recoveryChoice?.preview)
 }
 function greet(r){
  if(r.earlyCompleted||r.entryReady||!r.ready||r.parked||r.socket?.readyState!==1)return
  try{
   if(r.pendingRecovery){
    if(r.started)return
    r.started=true;r.phaseZeroSpeech??=createNativePhaseZeroSpeechGate();r.turnDirector?.appTurn();r.inputGate.beginCoachTurn()
    r.socket.send(JSON.stringify(recoveryQuestion(r,false)));startDialogueClock(r);return
   }
   r.started=true
   if(!r.entrySaved){void persistEntry(r);return}
   // Monitor the optional portrait alongside speech. Neither waiting for a
   // frame nor its timeout owns the first cue, a retry or the audio clock.
   const view=r.view,socket=r.socket,generation=r.pauseGeneration
   const previous=r.ownerSimliOpeningWait
   if(previous?.socket===socket&&previous.view===view&&previous.generation===generation)return
   r.ownerSimliOpeningWait=null
   if(!r.ownerSimliOpeningResult&&view?.ownerSimliPreconnectAllowed(r)){
    const wait={view,socket,generation}
    r.ownerSimliOpeningWait=wait
    const current=()=>nativeWindow===r&&r.view===view&&view.active.current===r&&!r.closed&&!r.parked&&!r.earlyCompleted&&r.ready&&r.socket===socket&&socket.readyState===1&&r.pauseGeneration===generation&&document.visibilityState==='visible'
    void waitForNativeCaesarVideoOpening({signal:r.abort.signal,
     deadline:r.ownerSimliOpeningDeadline,
     isCurrent:current,
     readStatus:()=>view.ownerSimliPreconnectAllowed(r)?nativeCaesarVideoOpeningStatus(view.ownerSimliPortrait()):'unavailable'
    }).then(result=>{
     if(r.ownerSimliOpeningWait!==wait)return
     r.ownerSimliOpeningWait=null
     if(result==='cancelled'||!current())return
     r.ownerSimliOpeningResult=result
     r.ownerSimliOpeningMs=Math.min(CAESAR_VIDEO_OPENING_BUDGET_MS,Math.max(0,Math.round(performance.now()-r.ownerSimliOpeningStartedAt)))
     if(result!=='ready'){
      r.ownerSimliOpeningDisabled=true
      try{view.stopOwnerSimli()}catch{}
     }
    })
   }
   r.entryReady=true;r.autoSaveProtocol=Boolean(r.draftRecorder&&r.reviewedSave);publish(r,{autoSaveProtocol:r.autoSaveProtocol});startDialogueClock(r)
   if(r.autoSaveProtocol)saveNeutralProtocol(r,r.protocolCapture.snapshot())
   publish(r,{reviewAvailable:Boolean(r.program==='anti-stress'&&r.courseSessionId===ANTI_STRESS_MINI_SESSION_ID&&r.token?.expressReview?.model==='whisper-large-v3')})
   r.turnDirector?.appTurn();r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(r.attunedRelax?r.protocolCapture.startCue():r.resumeCursor?geminiLiveNativeResumeMessage(r.captureSpec,r.resumeCursor,r.resumeProgress??null,{navigationConfirmed:r.resumeNavigationConfirmed===true,confirmedOnScreen:r.interruptedContinue===true}):geminiLiveStartMessage({restartConfirmed:r.entryData?.action==='restart'&&r.recoveryAcknowledged===true})))
  }catch{interruptTransport(r)}
 }
 // Retain the one-invitation budget and accepted decision across reconnects.
 function continueConnection(r){
  if(!r.started||!r.pendingRecovery&&!r.entryReady){greet(r);return}
  // A trusted return from a paused, already admitted conversation owns one
  // audible continuation. Setup/reconnect may deliver it only if still unsent.
  if(Number.isSafeInteger(r.pendingParkedContinuation)&&r.pendingParkedContinuation===r.pauseGeneration&&!r.closed&&!r.earlyCompleted&&!r.parked&&r.ready&&r.entryReady&&!r.pendingRecovery&&r.socket?.readyState===1){
   r.pendingParkedContinuation=null
   try{
    const cue=r.attunedRelax?r.protocolCapture.resumeCue():geminiLiveContinueMessage({sameConversation:r.checkpointCurrent!==false,repeatPendingQuestion:Boolean(r.inputGate.pendingQuestion&&!r.inputGate.isReflecting?.()&&!r.inputGate.questionsBlocked?.())})
    if(!cue)return
    r.turnDirector?.appTurn(cue);r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(cue))
    publish(r,{phase:'thinking',micReady:false})
   }catch{interruptTransport(r)}
   return
  }
  const action=nativePendingChoiceAction(r)
  if(action==='resolve'){void r.resolveRecovery(r.recoveryAction,r.recoverySource);return}
  // Never reissue a spoken navigation question after technical recovery.
  if(action==='clarify')navigationChoiceNotice(r)
 }
 function stopForNativeDraftLimit(r,status=r.draftRecorder?.state?.()){
  if(!status?.captureLimitReached&&!status?.unrecordedCount)return false
  const notice=r.locale==='ru'
   ?(status.captureLimitReached?'Достигнут предел объёма черновика. ':'Есть фрагменты, ожидающие сохранения. ')+'Голосовой захват остановлен, чтобы сохранить запись. Проверьте статус сохранения и при необходимости повторите попытку. Черновик можно перепроверить в Daybook; сессия не завершена.'
   :(status.captureLimitReached?'The draft size limit has been reached. ':'Some fragments await saving. ')+'Voice capture stopped to preserve the record. Check the save status and retry if needed. You can recheck the draft in Daybook; the session is unfinished.'
  stop(r,'error',null,notice);return true
 }
 async function resumeParked(r,trusted,explicitEntry=false){
  if(trusted!==true||nativeWindow!==r||!r.parked||r.closed||r.earlyCompleted||r.resuming||document.visibilityState==='hidden')return
  if(stopForNativeDraftLimit(r))return
  if(r.expiresAtMs!==undefined&&Date.now()>=r.expiresAtMs){finishProviderWindow(r);return}
  r.parkedAudioDrain?.finish(false);r.parkedAudioDrain=null
  const generation=r.pauseGeneration;r.resuming=true
  const current=()=>nativeWindow===r&&!r.closed&&r.pauseGeneration===generation
  let stream,resumeDeadline
  // Bound the whole resume attempt; never attach a late microphone to a retired generation.
  const deadline=new Promise((_,reject)=>{resumeDeadline=setTimeout(()=>reject(Error('NATIVE_PARKED_RESUME_TIMEOUT')),8000)})
  const bounded=promise=>Promise.race([promise,deadline])
  try{
   prepareCoachIos27LiveDuplex(navigator)
   const audioReady=r.context.resume();void audioReady.then(()=>{if(!current()&&r.parked&&!r.resuming&&!r.closed)void r.context.suspend().catch(()=>{})},()=>{})
   // Recheck first-party owner admission without minting any new credential.
   const verified=await bounded(fetch(path,{credentials:'same-origin',cache:'no-store',signal:r.abort.signal}).then(response=>response.ok?response.json():null))
   if(!current())return
   if(verified?.available!==true||verified.model!=='gemini-3.1-flash-live-preview'){stop(r,'error',verified?.reason==='owner_required'?'NATIVE_TOKEN_OWNER_REQUIRED':verified?.reason||'connection_check_failed');return}
   await bounded(navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(media=>{
    if(!current()){media.getTracks().forEach(track=>track.stop());return}
    stream=media
   }))
   if(!current()){stream?.getTracks().forEach(track=>track.stop());return}
   await bounded(audioReady)
   if(!current()){stream.getTracks().forEach(track=>track.stop());return}
   // The new explicit visit may ask S00 on the still-admitted socket. Keep
   // capture parked during journal verification; never mint a second token.
   if(explicitEntry&&r.prepareReentry){
    try{await bounded(r.prepareReentry(current))}
    catch(error){if(error?.message==='NATIVE_PARKED_RESUME_TIMEOUT')throw error;stream.getTracks().forEach(track=>track.stop());if(current())interruptTransport(r,'protocol-recovery');return}
    if(!current()){stream.getTracks().forEach(track=>track.stop());return}
   }
   // Keep the microphone detached until the prior provider turn is drained.
   if(!await bounded(waitForParkedProviderTurn(r.parkedProviderTurn,{current,socket:()=>r.socket})))throw Error('NATIVE_PARKED_PROVIDER_PENDING')
   if(!current()){stream.getTracks().forEach(track=>track.stop());return}
   r.stream=stream;r.source=r.context.createMediaStreamSource(stream);r.source.connect(r.node)
   stream.getAudioTracks().forEach(track=>{track.enabled=!r.micMuted})
   activateCoachIos27LiveDuplex(navigator)
   // Permission can be lost while journal verification or the previous turn settles.
   // Keep an intentional in-app mute, but never continue with a dead capture graph.
   if(r.context.state!=='running'||!stream.getAudioTracks().some(track=>
    track.readyState==='live'&&(r.micMuted||(track.enabled&&!track.muted))))throw Error('NATIVE_PARKED_MIC_UNAVAILABLE')
   const restoredPractice=!explicitEntry&&r.practiceHoldSocket===r.socket&&r.ready&&r.socket?.readyState===1&&!r.goAwayPending&&!r.micMuted&&!r.outputMuted&&r.practicePacer?.resumeAfterPause(Date.now())===true
   if(!restoredPractice){clearPracticeHold(r);r.practicePacer?.reset()}
   r.practiceHoldSocket=null
   r.parked=false;r.parkedProviderTurn=null;clearTimeout(r.pauseTimer)
   // A retained, consented meditation must keep its pacing. An explicit new
   // Phase 0 entry keeps its separate navigation path; never greet over it.
   if(!restoredPractice&&r.entryReady&&!r.pendingRecovery)r.pendingParkedContinuation=generation
   // Reset the app's gain without overriding an explicit speaker mute.
   r.player?.setVolume?.(1);r.player?.setMuted?.(r.outputMuted)
   if((r.entryReady||r.pendingRecovery&&r.started)&&r.ready&&r.socket?.readyState===1)startDialogueClock(r)
   publish(r,{phase:r.ready?'listening':'connecting',endActionsOpen:false,notice:''})
   if(r.token&&(!r.socket||r.socket.readyState>1||r.ownedRelay&&!r.socketAttempted)){
    if(!r.socketAttempted&&!r.started&&Date.now()<r.token.connectUntilMs)connect(r)
    else reconnect(r)
   }
   continueConnection(r)
  }catch(error){
   stream?.getTracks().forEach(track=>track.stop())
   if(current()){
    r.resuming=true;park(r)
    const timedOut=error?.message==='NATIVE_PARKED_RESUME_TIMEOUT'
    const busy=error?.message==='NATIVE_PARKED_PROVIDER_PENDING'
    publish(r,{phase:'paused',notice:busy?(r.locale==='ru'?'Предыдущая реплика ещё завершается. Нажмите «Продолжить» ещё раз — сессия остаётся на паузе.':'The previous turn is still settling. Tap Continue again — your session remains paused.'):timedOut?(r.locale==='ru'?'Связь не восстановилась. Нажмите «Продолжить» ещё раз — сессия остаётся на паузе.':'Connection did not recover. Tap Continue again — your session remains paused.'):safeError(t,'mic')})
   }
  }finally{clearTimeout(resumeDeadline);if(current())r.resuming=false}
 }
 function toggleReview(){
  const r=active.current
  if(!r||r.closed||r.parked||!r.ready||!r.entryReady||!r.token?.expressReview)return
  if(r.reviewCapture){r.reviewCapture.reset();r.reviewCapture=null;publish(r,{reviewEnabled:false,reviewStatus:null});return}
  // Start at a clean microphone boundary, never upload a partial current reply.
  if(r.micMuted||r.inputGate.userSpeech||r.inputGate.voicedMs>0||Date.now()>=r.token.expressReview.expiresAtMs)return
  r.reviewCapture=createExpressReviewCapture({grant:r.token.expressReview,notify:reviewStatus=>{if(nativeWindow===r&&!r.closed&&!r.parked)publish(r,{reviewStatus})}})
  publish(r,{reviewEnabled:Boolean(r.reviewCapture),reviewStatus:null})
 }
 function toggleMic(){
  const r=active.current
  if(!r?.ready||r.closed)return
  r.turnTiming?.discard();r.micMuted=!r.micMuted;r.practicePacer?.reset();r.duplex?.reset();r.player?.setVolume?.(1)
  r.stream?.getAudioTracks().forEach(track=>{track.enabled=!r.micMuted})
  if(r.micMuted){
   r.reviewCapture?.reset();r.reviewCapture=null;publish(r,{reviewEnabled:false,reviewStatus:null})
   r.view?.waveRef.current?.style.setProperty('--coach-mic-level','0')
   try{if(r.socket?.readyState===1)r.socket.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}))}catch{stop(r,'error','socket');return}
  }
  publish(r,{micMuted:r.micMuted,micReady:false})
 }
 function toggleSpeaker(){
  const r=active.current
  if(!r||r.closed)return
  r.turnTiming?.discard();r.outputMuted=!r.outputMuted;r.practicePacer?.reset();r.duplex?.reset();r.player?.setVolume?.(1);r.player?.setMuted(r.outputMuted);publish(r,{outputMuted:r.outputMuted})
 }
 function applyVoiceWindow(value){
  const deadline=nativeVoiceWaitDeadline(value?.voiceWindow,performance.now())
  waitRef.current=deadline;setWaitDeadline(deadline);setWaitSeconds(nativeVoiceWaitSeconds(deadline,performance.now()))
 }
 function refreshWindow(){
  const view=viewRef.current
  if(!view)return
  windowCheckRef.current?.abort()
  const check=new AbortController();windowCheckRef.current=check
  setCheckingWindow(true)
  const current=()=>viewRef.current===view&&!check.signal.aborted
  readinessRef.current=readNativeVoiceAfterRelayClose(()=>readNativeVoiceReadiness(path,check.signal),nativeRelayClosing?.accountId===accountId?nativeRelayClosing.task:null,check.signal)
   .then(v=>{
    if(v?.available===true&&v.voiceWindow?.busy!==false&&nativeVoiceWaitDeadline(v.voiceWindow,performance.now())===null)
     return {available:false,reason:'connection_check_failed'}
    return v
   })
   .then(v=>{if(current()){
    setCapability(v);applyVoiceWindow(v);setCheckingWindow(false)
    // Availability belongs to the next call. Keep safety, save and interruption notices.
    setNotice(old=>old===safeError(t,'NATIVE_TOKEN_BUSY')||old===safeError(t,'COACHING_FREE_DAILY_BUSY')?'':old)
   }return v})
 }
 function retireExpiredPrevious(previous){
  if(!canRetireExpiredNativeWindow(previous,nativeWindow,accountId,Date.now(),performance.now()))return false
  previous.expire()
  return nativeWindow!==previous
 }
 function offerPrevious(r){
  if(!canEndPreviousNativeWindow(r,nativeWindow,accountId))return
  if(r.earlyCompleted||r.completionGate?.confirmed()){r.stop();return}
  switchRef.current=r;setSwitchTarget(r);setNotice(busyLabel)
 }
 function endPrevious(){
  const previous=switchRef.current
  switchRef.current=null;setSwitchTarget(null);setNotice(old=>old===busyLabel?'':old)
  if(canEndPreviousNativeWindow(previous,nativeWindow,accountId))previous.stop()
  refreshWindow()
 }
 useEffect(()=>{
  if(waitDeadline===null)return
  const timer=setInterval(()=>{
   const left=nativeVoiceWaitSeconds(waitDeadline,performance.now())
   setWaitSeconds(left);if(!left){clearInterval(timer);refreshWindow()}
  },1000)
  return ()=>clearInterval(timer)
 },[waitDeadline])
 // A suspended Safari tab can miss the prior runtime's timeout. Recheck the
 // exact detached window on foreground or expiry; never mint from this effect.
 // Also observe actual closure, not only expiry or a later visibility change.
 useEffect(()=>{
  const previous=switchTarget
  if(!previous||switchRef.current!==previous)return
  const reconcile=()=>{
   if(switchRef.current!==previous)return
   if(canEndPreviousNativeWindow(previous,nativeWindow,accountId)){
    if(!retireExpiredPrevious(previous))return
    // Expiry can synchronously notify this observer from stop().
    if(switchRef.current!==previous)return
   }
   switchRef.current=null;setSwitchTarget(null);setNotice(old=>old===busyLabel?'':old);refreshWindow()
  }
  const observers=previous.switchObservers??=new Set()
  observers.add(reconcile)
  const deadline=previous.expiryMonotonic
  const timer=Number.isFinite(deadline)?setTimeout(reconcile,Math.max(0,deadline-performance.now())+100):null
  document.addEventListener('visibilitychange',reconcile)
  reconcile()
  return ()=>{observers.delete(reconcile);clearTimeout(timer);document.removeEventListener('visibilitychange',reconcile)}
 },[switchTarget,accountId])
 useLayoutEffect(()=>{
  switchRef.current=null;waitRef.current=null;setSwitchTarget(null);setWaitDeadline(null);setWaitSeconds(0);setCheckingWindow(false)
  setEndActionsOpen(false);setEndSaving(false);setEndError(false);setReviewPrompt('');endBusyRef.current=false;pendingCoachSwitchRef.current=false;pendingSessionSwitchRef.current=null;deferredSessionSwitchRef.current=null;setSessionSwitchRetry(null)
  setAutoSaveProtocol(false);setDraftSaveStatus(null);setClosedDraftReview(null);draftRecorderRef.current=null;setRecoveryChoice(null);setPreviousProtocol(null);setCapability(null);setPhase('idle');setNotice('');setSampleProtocol(null);setElapsed(0);setRemaining(null);setNavigationElapsed(null);setMatchedStageId(null);setTurns([]);setDrafts({user:'',assistant:''});setMicMuted(false);setOutputMuted(false);setPortraitVisible(true);setCaptionIssue(false);setMicReady(false);setReviewAvailable(false);setReviewEnabled(false);setReviewStatus(null);setTurnTiming([]);setTurnAccounting(null)
  setExpanded(true);setGuidedPracticeActive(false);setPracticeQuiet(false);setPracticePauseSeconds(null);setPracticeSilent(false);setDarkPractice(false);setMeditationLockAllowed(false);setOwnerSimliReceipt(null)
  interruptedAttempts.setAccount(accountId)
  setAssessment(null)
  if(nativeWindow&&nativeWindow.accountId!==accountId)nativeWindow.stop()
  for(const task of pendingDraftWriters)if(task.accountId!==accountId)retirePendingDraftWriter(task)
  if(!accountId||!t||!ids?.length)return
  const view={active,waveRef,setTopic,refreshWindow,ownerSimliPilot,ownerSimliPortrait:()=>ownerSimliPortraitNode.current,ownerSimliPreconnectAllowed:r=>!r.ownerSimliOpeningDisabled&&syntheticNativeCaesarPreconnectAllowed(ownerSimliScope.current,r),ownerSimliAllowed:r=>!r.ownerSimliOpeningDisabled&&syntheticNativeCaesarAllowed(ownerSimliScope.current,r),stopOwnerSimli:()=>ownerSimliPilot.current?.stop(),stopCaesarVideo:()=>{caesarRequest.current++;void caesarVideo.current?.stop();setCaesarChoice(null)},setters:{meditationLockAllowed:setMeditationLockAllowed,guidedPracticeActive:setGuidedPracticeActive,practiceQuiet:setPracticeQuiet,practicePauseSeconds:setPracticePauseSeconds,practiceSilent:setPracticeSilent,autoSaveProtocol:setAutoSaveProtocol,draftSaveStatus:setDraftSaveStatus,phase:setPhase,endActionsOpen:setEndActionsOpen,notice:setNotice,turns:setTurns,drafts:setDrafts,remaining:setRemaining,sampleProtocol:setSampleProtocol,protocolOpen:setProtocolOpen,elapsed:setElapsed,navigationElapsed:setNavigationElapsed,matchedStageId:setMatchedStageId,micMuted:setMicMuted,outputMuted:setOutputMuted,captionIssue:setCaptionIssue,micReady:setMicReady,reviewAvailable:setReviewAvailable,reviewEnabled:setReviewEnabled,reviewStatus:setReviewStatus,turnTiming:setTurnTiming,turnAccounting:setTurnAccounting,recoveryChoice:setRecoveryChoice,previousProtocol:setPreviousProtocol}}
  viewRef.current=view
  view.setters.assessment=setAssessment
  if(nativeWindow)retireExpiredPrevious(nativeWindow)
  if(matchesWindow(nativeWindow,accountId,personaId,locale,program,initialTopic,handoff)&&ids.includes(nativeWindow.courseSessionId)&&(!nativeWindow.view||nativeWindow.parked))attachView(nativeWindow,view)
  else if(nativeWindow&&nativeWindow.accountId===accountId&&!matchesWindow(nativeWindow,accountId,personaId,locale,program,initialTopic,handoff))offerPrevious(nativeWindow)
  if(active.current?.draftRecorder)draftRecorderRef.current=active.current.draftRecorder
  const abort=new AbortController()
  readinessRef.current=readNativeVoiceAfterRelayClose(()=>readNativeVoiceReadiness(path,abort.signal),nativeRelayClosing?.accountId===accountId?nativeRelayClosing.task:null,abort.signal)
   .then(v=>{if(!abort.signal.aborted&&!windowCheckRef.current){setCapability(v);applyVoiceWindow(v);if(!active.current&&!ids.includes(initialTopic)&&ids.includes(v?.clarityProgress?.activeSessionId))setTopic(v.clarityProgress.activeSessionId)}return v})
  return ()=>{abort.abort();windowCheckRef.current?.abort();windowCheckRef.current=null;readinessRef.current=null;if(viewRef.current===view)viewRef.current=null;const r=active.current;active.current=null;if(r?.view===view){r.view=null;r.park()}}
 },[accountId,personaId,locale,program,t,path,ids,attempt,initialTopic,handoff])
 useEffect(()=>{if(chatOpen&&chatFollowsLatest.current&&chatBodyRef.current)chatBodyRef.current.scrollTop=chatBodyRef.current.scrollHeight},[chatOpen,turns,drafts])
 useEffect(()=>{if(!expanded&&!chatOpen&&inlineChatFollowsLatest.current&&inlineChatRef.current)inlineChatRef.current.scrollTop=inlineChatRef.current.scrollHeight},[expanded,chatOpen,turns,drafts])
 useEffect(()=>{
  const retry=()=>{
   if(document.visibilityState==='hidden')return
   const r=active.current
   if(r?.accountId===accountId){r.draftRecorder?.recheck();void r.draftRecorder?.flush();void r.reviewedSave?.flush()}
   else if(!r&&waitRef.current!==null)viewRef.current?.refreshWindow()
   for(const task of pendingDraftWriters)if(task.accountId===accountId){task.writer.recheck();void flushPendingDraftWriter(task)}
  }
  window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry)
  return ()=>{window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)}
 },[accountId])
 function preserveFinalNativeInput(r){
  captureNativeDraftInput(r,null,true)
  if(!r||r.closed||r.parked||r.pendingRecovery||!r.entryReady||!r.protocolCapture||r.inputGate?.userSpeech!==true)return
  const boundary=finalizedObservedInputBoundary()
  const interruptedCoach=r.captionCapture.snapshot().assistant
  // The raw caption is staged independently of field matching/review.
  publishCaptions(r,boundary)
  if(interruptedCoach)r.draftRecorder?.append([{role:'coach',text:interruptedCoach,atMs:Date.now()}],{coachInterrupted:true})
  const captured=r.protocolCapture.observe(boundary,Date.now())
  if(captured){
   const checkpoint=r.protocolCapture.checkpointCursor?.()
   if(checkpoint)r.reviewedSave?.setCursor(captured,checkpoint,elapsedVoice(r))
   if(r.autoSaveProtocol)saveNeutralProtocol(r,captured)
   publish(r,{sampleProtocol:reviewedPresentation(r,captured)})
  }
 }
 async function retryDraftSave(){
  const view=viewRef.current,shot=sampleProtocol,writer=draftRecorderRef.current
  if(!accountId||!shot?.id||!view)return
  // The same view can host a second attempt while a late read is in flight.
  const retry=Symbol()
  view.draftRetry=retry
  const current=()=>viewRef.current===view&&view.draftRetry===retry&&draftRecorderRef.current===writer
  setDraftSaveStatus(previous=>({...previous,state:'pending'}))
  try{
   const r=active.current
   if(r?.draftRecorder){
    r.draftRecorder.recheck()
    if(await r.draftRecorder.flush()||!current())return
    if(!r.draftRecorder.isStopped())throw Error('NATIVE_DRAFT_UNCONFIRMED')
    // A revoked HTTP writer cannot be reused after sign-in is restored.
    // Preserve its final input and let the authenticated replay take over.
    stop(r,'error','protocol-recovery')
   }
   const pending=await Promise.all([...pendingDraftWriters].filter(task=>task.accountId===accountId&&task.writer.matches(spec,shot.id)).map(flushPendingDraftWriter))
   if(!current())return
   if(pending.some(saved=>!saved))throw Error('NATIVE_DRAFT_RECOVERY_PENDING')
   const recovered=await recoverNativeDraftOutbox({fetcher:appFetch,accountId,selection:spec,sessionId:shot.id})
   if(!current())return
   if(recovered.blocked.length)throw Error('NATIVE_DRAFT_RECOVERY_PENDING')
   const history=await readNativeDraftHistory({fetcher:appFetch,accountId,sessionId:shot.id,spec})
   if(!current())return
   const recheck=recheckNativeDraftHistory(shot.id,spec,history)
   setDraftSaveStatus({state:history.length?'saved':'deleted',eventCount:recheck.events,reviewed:false,recheck,chunkIds:history.map(entry=>entry.id)})
   setSampleProtocol(nativeDraftPresentation(shot,recheck))
  }catch{if(current())setDraftSaveStatus(previous=>({...previous,state:'error'}))}
 }
 // Preserve recognized microphone words before semantic repair or a Director
 // decision can suppress the reply. This reducer never receives coach output
 // and its incomplete boundaries are raw history, not answer/consent evidence.
 function captureNativeDraftInput(r,observed,boundary=false){
  if(!r||r.closed||!r.entryReady||r.pendingRecovery||!r.draftRecorder){
   r?.draftInputCapture?.reset()
   if(r){r.draftFinalCaption=null;r.draftCompletedCaption=null;r.draftInputRejected=false;r.draftOverflowCaption=null}
   return
  }
  if(r.parked||!boundary&&r.inputGate?.userSpeech!==true)return
  if(r.draftInputWriter!==r.draftRecorder){
   r.draftInputCapture=createAntiStressObservedTranscript();r.draftInputWriter=r.draftRecorder
   r.draftFinalCaption=null;r.draftCompletedCaption=null;r.draftInputRejected=false;r.draftOverflowCaption=null
  }
  const capture=r.draftInputCapture,atMs=Date.now()
  if(observed?.inputTranscription?.text||observed?.interimInputTranscription?.text)r.draftCompletedCaption=null
  const stage=(text,final)=>{
   if(!text||final&&text===r.draftFinalCaption)return
   if(final){if(r.draftRecorder.append([{role:'client',text,atMs}],{inputFinal:true}))r.draftFinalCaption=text;return}
   // Raw overflow is retained as bounded, non-evidence fragments. Preserve
   // literal whitespace and Unicode across consecutive chunks.
   for(let offset=0;offset<text.length;){
    let end=Math.min(offset+7500,text.length)
    if(end<text.length&&/[\uD800-\uDBFF]/u.test(text[end-1])&&/[\uDC00-\uDFFF]/u.test(text[end]))end--
    r.draftRecorder.append([{role:'client',text:text.slice(offset,end),atMs}],{inputIncomplete:true});offset=end
   }
  }
  if(boundary||observed?.interrupted===true||observed?.inputRejected===true){
   const pending=capture.snapshot().user
   const final=capture.observe(finalizedObservedInputBoundary(),atMs).find(row=>row.role==='client'&&!row.rejected)
   stage(final?.text??pending,Boolean(final));r.draftFinalCaption=null;r.draftCompletedCaption=null;r.draftOverflowCaption=null
   if(!observed?.inputRejected)return
  }
  if(observed?.inputRejected===true){
   // Only the previously admitted safe buffer was drained above. Neither an
   // upstream nor a language rejection admits this packet's replacement text.
   // Keep the rejection marker separate from that retained original fragment.
   capture.observe({inputRejected:true,turnComplete:observed.turnComplete===true},atMs)
   if(!r.draftInputRejected&&r.draftRecorder.append([],{inputRejected:true,atMs}))r.draftInputRejected=true
   r.draftFinalCaption=null;r.draftCompletedCaption=null;return
  }
  if(!observed)return
  const prior=r.draftOverflowCaption??capture.snapshot().user
  const combined=appendObservedCaption(appendObservedCaption(prior,observed.inputTranscription?.text),observed.interimInputTranscription?.text)
  if(r.draftOverflowCaption!==null&&r.draftOverflowCaption!==undefined||combined.length>8000){
   const retained=r.draftOverflowCaption??r.draftFinalCaption??''
   stage(retained&&combined.startsWith(retained)?combined.slice(retained.length):combined,false)
   // Keep the rest of this oversized turn out of candidate/consent capture,
   // even if a later packet contains only a short final suffix.
   r.draftOverflowCaption=observed.turnComplete===true?null:combined
   r.draftFinalCaption=null;r.draftCompletedCaption=null;r.draftInputRejected=false;capture.reset();return
  }
  capture.observe({inputTranscription:observed.inputTranscription,interimInputTranscription:observed.interimInputTranscription},atMs)
  const pending=capture.snapshot().user
  if(pending)r.draftInputRejected=false
  if(observed.inputTranscription?.finished===true&&capture.inputSettled()&&!observed.interimInputTranscription?.text)stage(pending,true)
  if(observed.turnComplete===true){
   const final=capture.observe({turnComplete:true},atMs).find(row=>row.role==='client'&&!row.rejected)
   stage(final?.text??pending,Boolean(final));r.draftCompletedCaption=final?.text??null;r.draftFinalCaption=null
  }
 }
 function publishCaptions(r,observed,settleInput=false,localInputTimeout=false){
  if(r.parked)return []
  const before=r.captionCapture.snapshot()
  const finalBefore=before.user&&r.captionCapture.explicitFinalInput?.()
  const rows=r.captionCapture.observe(observed,Date.now())
  if(r.entryReady&&!r.pendingRecovery&&r.draftRecorder){
   if(observed?.inputRejected===true||rows.some(row=>row.role==='client'&&row.rejected)){
    captureNativeDraftInput(r,{inputRejected:true,turnComplete:observed?.turnComplete===true},true)
   }
   // Only a real, accepted completion can settle the earlier literal ASR.
   // Lifecycle drains and safety/Phase 0 paths leave that source unverified.
   const completedClient=rows.find(row=>row.role==='client'&&!row.rejected)
   const rawCompleted=r.draftCompletedCaption??r.draftFinalCaption
   if(settleInput&&observed?.turnComplete===true&&observed.interrupted!==true&&observed.inputRejected!==true&&
    rawCompleted&&completedClient?.text===rawCompleted)r.draftRecorder.append([{role:'client',text:rawCompleted,atMs:completedClient.atMs}])
   if(observed?.turnComplete===true||observed?.inputRejected===true||observed?.interrupted===true){r.draftCompletedCaption=null;r.draftFinalCaption=null}
   const delivered=rows.filter(row=>row.role==='coach')
   if(delivered.length)r.draftRecorder.append(delivered)
  }
  const completed=rows.filter(row=>!row.rejected&&row.text).map(row=>({role:row.role==='client'?'user':'assistant',text:row.text}))
  if(observed?.interrupted===true){
   captureNativeDraftInput(r,null,true)
   r.captionCapture.reset()
   // A coach may be interrupted mid-sentence; display the actual fragment,
   // but never convert incomplete human words into a confirmed answer.
   if(before.assistant){
    completed.push({role:'assistant',text:before.assistant})
    r.draftRecorder?.append([{role:'coach',text:before.assistant,atMs:Date.now()}],{coachInterrupted:true})
   }
  }
  const client=rows.find(row=>row.role==='client')
  if(client||observed?.interrupted===true)r.pendingBackgroundAccent=null
  // PCM-only frames still run every evidence and safety reducer. Avoid a
  // new React transcript render while both visible captions are unchanged.
  const drafts=r.captionCapture.snapshot(),shown=r.presentation.drafts
  // A dropped turn can clear the ASR buffer before reconnect() drains it.
  // Keep only the already displayed, mic-gated text on this run's chat.
  // Never insert it into rows (protocol, consent, review or provider input).
  if(before.user&&before.user===shown?.user&&!drafts.user&&
     r.entryReady&&!r.pendingRecovery&&!r.resolvingRecovery&&
     ((!client&&observed?.inputRejected!==true)||(localInputTimeout&&client?.rejected))){
   completed.unshift({role:'user',text:before.user,pending:localInputTimeout||finalBefore!==before.user})
  }
  if(client||completed.length||drafts.user!==shown?.user||drafts.assistant!==shown?.assistant)
   publish(r,{...(client?{captionIssue:client.rejected===true}:{}),...(completed.length?{turns:[...r.presentation.turns,...completed].slice(-40)}:{}),drafts})
  return rows
 }
 function reconnect(r){
  preserveFinalNativeInput(r)
  r.duplex?.reset();r.bargeFence?.reset();r.player?.setVolume?.(1)
  if(r.earlyCompleted)return
  if(r.completionGate?.confirmed()){finishMiniFarewell(r);return}
  clearPracticeHold(r)
  r.completionGate?.reset();r.completionTurnAudio=false
  if(!canResumeNativePractice(r)){interruptTransport(r);return}
  if(r.ownedRelay){interruptTransport(r);return}
  clearReplyGrace(r)
  // Retain a finalized explicit navigation command before retiring the old
  // transport. The existing journal fence still owns the actual transition.
  // Reuse the original token/handle; never replay PCM or mint a second lease.
  if(r.pendingRecovery&&!r.resolvingRecovery&&!r.recoveryAction){
   const choice=r.phaseZeroSpeech?.stalledChoice(r.locale,{humanSpeech:r.inputGate.userSpeech,allowContinue:r.pendingRecovery.remaining!==0})
   if(choice){
    r.recoveryAction=choice.action;r.recoverySource='voice'
    publish(r,{turns:[...r.presentation.turns,{role:'user',text:choice.text}].slice(-40)})
   }
  }
  r.pendingBackgroundAccent=null
  r.turnTiming?.discard();clearSemanticNavigation(r);r.recoveryAck?.abort();const preserveQuestion=r.inputGate.resetTransport(performance.now())
  r.view?.stopOwnerSimli?.();r.view?.stopCaesarVideo?.();pauseAttempt(r);r.ready=false;r.practicePacer?.reset();r.turnDirector?.reset();r.player?.stop();r.protocolCapture?.resetBoundary({preserveQuestion});r.captionCapture?.reset();r.safetyGuard?.reset();r.reviewCapture?.reset();r.reviewCapture=null;publish(r,{captionIssue:false,micReady:false,reviewEnabled:false,reviewStatus:null,drafts:{user:'',assistant:''}})
  clearTimeout(r.inputCompletionTimer);r.inputCompletionTimer=null
  if(r.attunedRelax&&r.entryReady&&!r.pendingRecovery&&!r.parked){
   if(r.checkpointCurrent===false){
    // Recovery from an older provider checkpoint cannot establish what the
    // client said. Keep the mic available; do not reissue the same question
    // or accept late coach output until fresh human speech is detected.
    r.pendingParkedContinuation=null
    r.inputGate.stalledAwaitInput=true
   }else{
    r.pauseGeneration??=0;r.pendingParkedContinuation=r.pauseGeneration
   }
  }
  const old=r.socket;r.socket=null
  try{old?.close(1000,'resume')}catch{}
  clearTimeout(r.setupTimer);clearTimeout(r.socketErrorTimer);clearTimeout(r.reconnectTimer);r.reconnectTimer=null
  if(r.parked)return // reconnect only after a new trusted owner resume gesture
  publish(r,{phase:'reconnecting'})
  const attempt=()=>{
   r.reconnectTimer=null
   if(nativeWindow!==r||r.closed||r.earlyCompleted||r.parked)return
   if(!canResumeNativePractice(r)){interruptTransport(r);return}
   // Offline time is not a provider attempt. Keep the original deadline and
   // never reopen the mic, mint a token or queue audio while disconnected.
   if(navigator.onLine===false){r.reconnectTimer=setTimeout(attempt,1000);return}
   r.reconnects++;connect(r,true)
  }
  r.reconnectTimer=setTimeout(attempt,350)
 }
 function clearReplyGrace(r){
  const transient=[r.replyGraceNotice,r.replyDelayNotice,r.replyReconnectNotice]
  if(r.presentation.notice&&transient.includes(r.presentation.notice))publish(r,{notice:''})
  r.replyGraceSince=null;r.replyGraceNotice=null;r.replyDelayNotice=null;r.replyReconnectNotice=null
 }
 function retireStalledReply(r,reason){
  // An inactivity deadline is never a completed utterance or a decision.
  // Keep raw drafts separate from protocol capture and do not re-send PCM.
  const gate=r.inputGate
  const invitation=Boolean(r.pendingRecovery)
  const silent=reason!=='recover'||r.turnDirector?.suppressOutput()===true
  const grace=nativeLiveReplyGrace(r.replyGraceSince,{now:performance.now(),reason,socketOpen:r.socket?.readyState===1,
   ordinary:!silent&&!invitation&&!r.completionGate.awaitingConfirmation()&&!r.turnDirector&&
     Boolean(r.attunedRelax&&r.protocolCapture?.liveDialogue?.()),turnActive:gate.userSpeech===true,
   finalCaption:gate.completionEvidence?.explicitFinalInput?.(),settledInput:gate.completionEvidence?.canWaitForOrdinaryReply?.()===true})
  r.replyGraceSince=grace.since
  if(grace.hold){
   if(!r.replyGraceNotice){
    r.replyGraceNotice=r.locale==='ru'?'Коуч готовит ответ…':'The coach is preparing a reply…'
    publish(r,{notice:r.replyGraceNotice})
   }
   return
  }
  clearReplyGrace(r)
  preserveFinalNativeInput(r)
  if(invitation)clearSemanticNavigation(r)
  publishCaptions(r,{interrupted:true})
  r.pendingBackgroundAccent=null;r.completionTurnAudio=false
  r.completionGate.discardInterruptedReply()
  r.protocolCapture?.resetBoundary({preserveQuestion:true})
  r.safetyGuard?.reset();r.reviewCapture?.reset();r.turnDirector?.reset()
  r.duplex?.reset();r.bargeFence.reset()
  gate.finishCoachTurn()
  if(!silent&&!invitation&&!r.replyStallRecovered&&!r.ownedRelay&&canResumeNativePractice(r)){
   r.replyStallRecovered=true;r.checkpointCurrent=false
   reconnect(r);return
  }
  if(reason==='quiet')gate.reflecting=true
  if(!silent&&!invitation){gate.stalledAwaitInput=true;r.practicePacer?.reset()}
  // Do not ask a second opening question or interpret silence as a choice.
  if(invitation)navigationChoiceNotice(r)
  const notice=r.locale==='ru'?'Ответ задержался. Можно повторить последнюю фразу.':r.locale==='es'?'La respuesta se ha retrasado. Puedes repetir tu última frase.':'The reply was delayed. You can repeat your last sentence.'
  if(!silent&&!invitation)r.replyDelayNotice=notice
  publish(r,{phase:'listening',...(!silent&&!invitation?{notice}:{})})
 }
 function connect(r,resume=false){
  if(nativeWindow!==r||r.closed||r.earlyCompleted||r.parked||!r.view)return
  if(Date.now()>=r.expiresAtMs){finishProviderWindow(r);return}
  if(resume?(!r.resumeHandle||!r.token):r.socketAttempted||Date.now()>=r.token.connectUntilMs){interruptTransport(r);return}
  r.socketAttempted=true
  let socket
  try{socket=r.ownedRelay?r.preparedRelaySocket:new WebSocket(geminiLiveSocketUrl(r.token.token));if(!socket)throw Error('socket');socket.binaryType='arraybuffer'}
  catch{if(resume&&canResumeNativePractice(r))reconnect(r);else interruptTransport(r,'socket');return}
  r.socket=socket;r.ready=false;r.goAwayPending=false
  const resumedEarlier=resume&&r.checkpointCurrent===false
  let opened=false,setupSent=false
  const current=()=>nativeWindow===r&&!r.closed&&r.socket===socket
  socket.onopen=()=>{
   if(!current())return
   opened=true
   try{socket.send(JSON.stringify(r.ownedRelay?{type:'hh_native_relay_begin'}:geminiOwnerPracticeSetup(r.token.model,r.token.voiceName,r.locale,r.program,r.courseSessionId,resume?r.resumeHandle:null,r.token.turnDirector??null,r.personaId,r.token.navigationMode??null,r.token.transcriptionVocabularyProfile??null,r.token.scenarioReleaseId)));setupSent=true}
   catch{if(resume&&canResumeNativePractice(r))reconnect(r);else interruptTransport(r,'setup')}
  }
  const settleInputCompletion=()=>{
   r.inputCompletionTimer=null
   if(!current()||r.parked)return
   const wait=r.inputGate.inputCompletionWait(performance.now())
   if(wait===null)return
   if(wait>0){r.inputCompletionTimer=setTimeout(settleInputCompletion,Math.ceil(wait));return}
   // Restrict this extra time to the already audible direct Express reply.
   // Recheck playback while waiting so quiet, closure and barge-in never stall.
   const grace=r.attunedRelax&&!r.turnDirector&&r.player?.playing&&!r.outputMuted?
    r.inputGate.audibleInputCompletionGrace(performance.now()):0
   if(grace>0){r.inputCompletionTimer=setTimeout(settleInputCompletion,Math.min(80,Math.ceil(grace)));return}
   const boundary=r.inputGate.expireInputCompletion(performance.now())
   // Re-enter the ordinary socket path with the real held completion marked
   // rejected. This is local cleanup, never a new provider or human message.
   if(boundary){captureNativeDraftInput(r,null,true);socket.onmessage({localInputTimeout:true,data:JSON.stringify({serverContent:boundary})})}
  }
  socket.onmessage=e=>{
   if(!current())return
   try{
    const raw=e.data instanceof ArrayBuffer?new TextDecoder('utf-8',{fatal:true}).decode(e.data):e.data
    if(typeof raw!=='string'||raw.length>600000)throw Error()
    const value=JSON.parse(raw)
    // A new provider turn while parked invalidates the retained quiet boundary.
    // Resumption metadata alone is harmless; no hidden speech is played.
    if(r.parked&&r.practiceHoldSocket&&(value.toolCall||value.toolCallCancellation||value.serverContent&&(value.serverContent.modelTurn||value.serverContent.outputTranscription||value.serverContent.inputTranscription||value.serverContent.interimInputTranscription||value.serverContent.interrupted)))clearPracticeHold(r)
    if(r.ownedRelay&&value.type==='hh_native_relay_end'){r.relayEndObserved=true;if(value.released===true)finishProviderWindow(r);else interruptTransport(r);return}
    if(value.error){if(nativeRetryableProviderError(value.error)&&canResumeNativePractice(r))reconnect(r);else interruptTransport(r);return}
    // A missing old interruption boundary must not swallow the next reply.
    // Until new microphone evidence arrives, ignore late speech but keep
    // transport metadata (resumption handles and GoAway) flowing.
    if(r.inputGate.stalledAwaitInput){
     if(value.toolCall&&!r.inputGate.userSpeech)return
     if(value.serverContent&&!r.inputGate.userSpeech)delete value.serverContent
     if(r.inputGate.userSpeech)r.inputGate.stalledAwaitInput=false
    }
    if(value.toolCall){
     if(r.bargeFence.waiting)return
     if(nativeSemanticNavigationEnabled(r.token?.navigationMode)){
      const call=readNativeNavigationCall(value.toolCall)
      if(!call||!r.ready||r.parked||value.serverContent){stop(r,'error','provider');return}
      if(r.socket.bufferedAmount>200000)throw Error()
      const candidate=proposeNativeNavigation(call,{pending:Boolean(r.pendingRecovery),humanSpeech:r.inputGate.userSpeech,allowContinue:r.pendingRecovery?.remaining!==0,ready:r.ready,parked:r.parked,resolving:r.resolvingRecovery,prior:r.semanticNavigation,socket,generation:r.pauseGeneration})
      if(candidate){r.semanticNavigation=candidate;r.bargeFence.markFresh();r.inputGate.beginCoachTurn()}
      socket.send(JSON.stringify(nativeNavigationResponse(call,Boolean(candidate))));return
     }
     if(!r.turnDirector||!r.ready||r.parked||!r.inputGate.userSpeech||value.serverContent){stop(r,'error','provider');return}
     if(r.socket.bufferedAmount>200000)throw Error()
     const response=r.turnDirector.toolCall(value.toolCall)
     r.bargeFence.markFresh()
     r.reviewCapture?.freeze();r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(response));return
    }
    if(value.toolCallCancellation){if(r.semanticNavigation&&Array.isArray(value.toolCallCancellation.ids)&&value.toolCallCancellation.ids.includes(r.semanticNavigation.id))clearSemanticNavigation(r);r.turnDirector?.cancel(value.toolCallCancellation.ids);r.reviewCapture?.reset();return}
    if(value.serverContent)value.serverContent=filterGeminiSessionInput(value.serverContent,r.locale,{markRejected:true,allowNavigationChoice:Boolean(r.pendingRecovery&&r.inputGate.userSpeech&&!r.parked&&!r.resolvingRecovery)})
    let packet=readGeminiLiveServerMessage(JSON.stringify(value))
    const filtered=r.bargeFence.filter(value.serverContent,packet)
    if(filtered!==value.serverContent){value.serverContent=filtered;packet=readGeminiLiveServerMessage(JSON.stringify(value))}
    updateNativeResumeCheckpoint(r,packet)
    if(packet.goAway)r.goAwayPending=true
    if(packet.setupComplete){
     if(r.ready)throw Error()
     clearTimeout(r.setupTimer);r.ready=true
     if(!r.parked){
      if(r.entryReady||r.pendingRecovery&&r.started)startDialogueClock(r)
      if(resume)r.replyReconnectNotice=resumedEarlier?(ru?'Связь восстановлена с последней подтверждённой точки. Если последняя фраза потерялась, повторите её.':'Connection restored from the last available checkpoint. Please repeat your last sentence if it was lost.'):''
      publish(r,{phase:'listening',...(resume?{notice:r.replyReconnectNotice}:{})});continueConnection(r)
     }
    }
    // Setup, resumption and GoAway metadata above still apply. Hidden old
    // PCM/captions/turn completion cannot arm or finish a future live turn.
    if(r.parked){observeParkedProviderTurn(r.parkedProviderTurn,socket,packet,Boolean(value.serverContent?.modelTurn));return}
    if(!r.ready)return
    if(!r.entryReady&&!r.pendingRecovery){if(nativeGoAwayReady(r))reconnect(r);return}
    // Final ASR may arrive after model completion. Reconcile before the
    // shared Phase 0 / Director / ordinary capture paths retire this turn.
    // Numeric local diagnostics only: measure the actual provider boundary
    // before any local final-ASR reconciliation. Never retain packet contents.
    if(packet.interrupted||e.localInputTimeout===true)r.turnTiming.discard()
    else if(r.entryReady&&!r.pendingRecovery&&!r.parked&&!r.micMuted&&!r.outputMuted&&r.inputGate.userSpeech){
     const at=performance.now()
     if(packet.audio.length)r.turnTiming.providerAudio(at)
     if(packet.turnComplete)r.turnTiming.providerComplete(at)
    }
    const reconciled=r.inputGate.reconcileInputCompletion(value.serverContent,performance.now(),r.captionCapture.snapshot().assistant)
    if(reconciled!==value.serverContent){value.serverContent=reconciled;packet=readGeminiLiveServerMessage(JSON.stringify(value))}
    const inputWait=r.inputGate.inputCompletionWait(performance.now())
    if(inputWait!==null){
     if(!r.inputCompletionTimer)r.inputCompletionTimer=setTimeout(settleInputCompletion,Math.max(1,Math.ceil(inputWait)))
    }else{clearTimeout(r.inputCompletionTimer);r.inputCompletionTimer=null}
    const priorCaption=r.captionCapture.snapshot()
    const inputObserved=markMissingNativeCaption(r.inputGate.observedContent(value.serverContent,priorCaption.assistant),{humanSpeech:r.inputGate.userSpeech,priorText:priorCaption.user})
    captureNativeDraftInput(r,inputObserved)
    if(r.entryReady&&!r.pendingRecovery&&!r.parked&&!r.micMuted&&!r.outputMuted&&r.inputGate.userSpeech){
     if(inputObserved?.inputRejected===true)r.turnTiming.discard()
     else if(r.inputGate.completionEvidence.explicitFinalInput())r.turnTiming.finalAsr(performance.now())
    }
    if(r.inputGate.userSpeech&&(inputObserved?.inputTranscription?.text||inputObserved?.interimInputTranscription?.text||inputObserved?.inputRejected))r.pendingBackgroundAccent=null
    // No app cue or genuine microphone turn: discard unsolicited model speech
    // and its empty completion boundary; keep listening to the same question.
    if(r.inputGate.rejectUnsolicited(packet)){
     if(nativeGoAwayReady(r))reconnect(r)
     return
    }
    // A controlled socket must obtain a local plan before any human reply is
    // audible, or fail closed. Never silently fall back to unguided output.
    if(r.turnDirector&&(packet.audio.length||packet.output)&&!r.turnDirector.mayOutput()){stop(r,'error','director');return}
    if(r.turnDirector&&packet.turnComplete&&r.turnDirector.awaitingHuman()){stop(r,'error','director');return}
    if(packet.audio.length||packet.output){if(r.inputGate.userSpeech)r.reviewCapture?.freeze();r.inputGate.beginCoachTurn(performance.now())}
    const suppressed=r.turnDirector?.suppressOutput()===true
    // Verification-only consent turn: never treat withheld audio or its
    // captions as a delivered question or play a premature exercise.
    const safety=!r.parked?r.safetyGuard.observe(inputObserved,{humanSpeech:r.inputGate.userSpeech,atMs:Date.now()}):null
    if(safety){
     r.turnTiming.discard()
     // A safety response stops the exercise, never the first-party raw copy
     // of already recognized real speech. Withheld coach output is excluded.
     publishCaptions(r,{...inputObserved,outputTranscription:undefined,modelTurn:undefined})
     stop(r,'ended',null,safety.notice);return
    }
    // Preliminary speech never enters substantive capture, pacer or review; the confirmed navigation is persisted as Phase 0.
    if(r.pendingRecovery){
     const human=r.inputGate.userSpeech
     const semantic=nativeSemanticNavigationEnabled(r.token?.navigationMode)
     // Semantic mode never requires a phrase allowlist to deliver a native reply.
     const select=text=>semantic?null:chooseResume(text,r.locale,{humanSpeech:human,allowContinue:r.pendingRecovery.remaining!==0,continueOffered:r.resumeContinueOffered===true,allowBilingual:true})
     const rawNavigation=human&&!r.turnDirector?r.inputGate.filterNavigationReply(inputObserved,packet.audio,Date.now(),select,{streamDirect:true}):null
     const rawObserved=rawNavigation?rawNavigation.content:human&&inputObserved?{...inputObserved,outputTranscription:undefined,modelTurn:undefined}:inputObserved
     const navigationContext={humanSpeech:human,pending:true,allowContinue:r.pendingRecovery.remaining!==0,socket,generation:r.pauseGeneration,continueOffered:r.resumeContinueOffered===true}
     const selectFinal=row=>{
      if(!row||row.rejected===true||!human||r.parked||r.resolvingRecovery||rawNavigation?.rejected===true)return null
      if(!semantic)return chooseResume(row.text,r.locale,{humanSpeech:human,allowContinue:navigationContext.allowContinue,continueOffered:navigationContext.continueOffered,allowBilingual:true})
      const literal=chooseResume(row.text,r.locale,{humanSpeech:human,allowContinue:true,continueOffered:navigationContext.continueOffered,allowBilingual:true})
      if(literal)return nativeExplicitNavigationFallback(row,r.locale,navigationContext)
      return completeNativeNavigation(r.semanticNavigation,row,navigationContext)
     }
     const invitation=resumeChoiceText(r.locale,r.personaId,navigationContext.allowContinue,false,r.pendingRecovery.previousCoachId??null)
     const rawAudio=!r.parked&&!suppressed?(human?rawNavigation?.audio??[]:packet.audio):[]
     r.phaseZeroSpeech??=createNativePhaseZeroSpeechGate()
     const verified=r.phaseZeroSpeech.filter({content:rawObserved,audio:rawAudio},{mode:human?'reply':r.recoveryAck?'ack':'invite',invitation,locale:r.locale,expectedAction:r.recoveryAction,select:selectFinal,blocked:r.parked||suppressed||rawNavigation?.rejected===true,now:Date.now()})
     const navigation=rawNavigation?{...rawNavigation,delivered:verified.delivered,played:rawNavigation.played,audio:verified.audio}:null
     if(rawNavigation)r.inputGate.navigationAudioSent=verified.delivered
     if(packet.interrupted){publishCaptions(r,verified.content);clearSemanticNavigation(r);r.recoveryAck?.abort();r.turnDirector?.reset();r.player.stop();r.inputGate.playbackEnd(performance.now());r.inputGate.finishCoachTurn();return}
     if(!r.parked&&!human&&!suppressed)for(const data of verified.audio){
      r.recoveryAck?.noteAudio()
      if(!r.player.append(data))throw Error()
      if(!r.outputMuted)r.inputGate.noteReplyProgress(performance.now())
     }
     if(verified.cancelled||navigation?.rejected&&navigation.played){r.player.stop();r.inputGate.playbackEnd(performance.now());r.recoveryAck?.abort()}
     if(human&&!r.parked&&!suppressed)for(const data of navigation?.audio||[]){
      // Track native PCM even if the optional semantic tool was missed.
      // The independently verified human choice, not coach wording, authorizes navigation.
      if(!r.semanticNavigationAck){r.semanticNavigationAck=createResumeAcknowledgement({startOnComplete:true});r.recoveryAck=r.semanticNavigationAck}
      r.semanticNavigationAck.noteAudio()
      if(!r.player.append(data))throw Error()
      if(!r.outputMuted){
       r.inputGate.notePhaseZeroProgress(performance.now())
       r.inputGate.noteReplyProgress(performance.now())
      }
     }
     const observed=verified.content
     r.turnDirector?.observeInput(observed)
     const rows=publishCaptions(r,observed)
     if(!r.parked)r.inputGate.noteCompletedRows(rows,performance.now())
     if(packet.turnComplete){
      r.turnDirector?.complete();r.inputGate.finishCoachTurn()
      if(!human&&r.recoveryAck)r.recoveryAck.complete(r.player.playing)
      if(!human&&!r.resolvingRecovery){if(verified.delivered)r.resumeContinueOffered=resumeContinueQuestion(invitation,r.locale);else navigationChoiceNotice(r)}
      if(human&&!r.parked&&!r.resolvingRecovery){
       const action=verified.action
       r.resumeContinueOffered=false
       if(reuseNativeNavigationAcknowledgement(action,navigation,r.semanticNavigationAck)){
        // The same native turn supplied the acknowledgement. Verify its audible
        // completion and the journal; never generate a second spoken response.
        const acknowledgement=r.semanticNavigationAck;r.semanticNavigation=null;r.semanticNavigationAck=null
        acknowledgement.complete(r.player.playing)
        void r.resolveRecovery(action,'voice',acknowledgement)
       }else if(action){
        clearSemanticNavigation(r)
        // A verified choice is final. Only an acknowledgement may follow.
        void r.resolveRecovery(action,'voice')
       }else{
        clearSemanticNavigation(r)
        // No guessed consent or repeated question. An explicit voice or
        // existing on-screen choice remains available.
        navigationChoiceNotice(r)
       }
      }
     }
     if(nativeGoAwayReady(r))reconnect(r)
     return
    }
    // Decide before ASR settles. Recovery was handled above. Private ratings,
    // timed exercises and farewell retain their separate delivery gates.
    const liveRelax=r.attunedRelax&&!r.turnDirector&&r.inputGate.userSpeech&&r.protocolCapture.liveDialogue()
    if(r.attunedRelax)r.inputGate.streamOrdinaryAudio=Boolean(liveRelax)
    const reply=r.turnDirector?{content:inputObserved,audio:packet.audio}:r.inputGate.filterHumanReply(inputObserved,packet.audio,Date.now())
    if(r.attunedRelax&&!liveRelax&&r.inputGate.userSpeech&&!r.completionGate.awaitingConfirmation()&&reply.content){
     const input={...reply.content};delete input.outputTranscription;delete input.modelTurn
     reply.content=input;reply.audio=[]
    }
    Object.assign(reply,r.inputGate.filterOpeningReplay(reply.content,reply.audio))
    if(!r.parked&&!suppressed)Object.assign(reply,r.completionGate.filterClosingReply(reply,{humanSpeech:r.inputGate.userSpeech,retry:r.completionFarewellPending===true,now:Date.now()}))
    if(reply.audio.length&&!r.parked&&!suppressed){
     r.practiceCueWatchdog?.noteAudio();r.practiceMusic?.sync(false,Boolean(r.practicePacer?.isActive()));r.practicePacer?.noteAudio();r.completionTurnAudio=true
     clearReplyGrace(r)
    }
    // Schedule approved audio before transcript, checkpoint and UI work.
    if(!packet.interrupted&&!r.parked&&!suppressed)for(const data of reply.audio){
     if(r.entryReady&&!r.pendingRecovery&&!r.outputMuted)r.turnTiming.gateRelease(performance.now())
     if(!r.player.append(data))throw Error()
     if(!r.outputMuted)r.inputGate.noteReplyProgress(performance.now())
    }
    const observed=suppressed&&reply.content?{...reply.content,outputTranscription:undefined,modelTurn:undefined}:reply.content
    r.turnDirector?.observeInput(observed)
    if(observed?.interrupted===true)preserveFinalNativeInput(r)
    const captionRows=publishCaptions(r,observed,true,e.localInputTimeout===true)
    const beforePractice=r.captureSpec?.mode==='relax-preferences'&&r.protocolCapture?.canPractice?.()===true
     const sample=!r.parked?r.protocolCapture?.observe(observed,Date.now()):null
     const verifiedPracticeConsent=r.inputGate.userSpeech&&r.captureSpec?.mode==='relax-preferences'&&!beforePractice&&Boolean(sample)&&r.protocolCapture?.canPractice?.()===true
    if(!r.parked)r.practicePacer?.observe(observed,Date.now(),elapsedVoice(r),Math.min(r.attemptClock.remaining(performance.now()),(r.expiresAtMs-Date.now())/1000),verifiedPracticeConsent,r.practiceCueWatchdog?.isPending()===true)
    if(sample){
     if(r.autoSaveProtocol)saveNeutralProtocol(r,sample)
     publish(r,{sampleProtocol:reviewedPresentation(r,sample)})
    }
    const checkpoint=!r.parked?nativeCompletionCheckpoint(r.captureSpec,r.protocolCapture?.snapshot(),r.protocolCapture?.checkpointCursor?.(),r.completionGate.confirmed()):null
    if(checkpoint&&r.reviewedSave){
     const changed=r.reviewedSave.status().cursor!==checkpoint
     r.reviewedSave.setCursor(r.protocolCapture.snapshot(),checkpoint,changed?elapsedVoice(r):undefined)
    }
    publish(r,{matchedStageId:r.protocolCapture?.dialogueStageId?.()||r.protocolCapture?.stageId()||null})
    // The same filtered, microphone-evidenced frames feed captions,
    // protocol and practice pacing. A late final segment stays in its turn.
    if(!r.parked)r.inputGate.noteCompletedRows(captionRows,performance.now())
    if(packet.interrupted){r.practiceCueWatchdog?.cancel();r.turnDirector?.reset();r.reviewCapture?.reset();r.player.stop();r.inputGate.playbackEnd(performance.now());r.inputGate.finishCoachTurn();if(!r.parked)publish(r,{phase:'listening'})}
    if(packet.turnComplete){if(r.replyGraceSince!=null)clearReplyGrace(r);r.turnDirector?.complete();if(!packet.interrupted&&!r.parked)void r.reviewCapture?.complete(captionRows,r.inputGate.userSpeech);r.inputGate.finishCoachTurn();if(!packet.interrupted&&!r.parked&&!suppressed)r.practiceCueWatchdog?.complete(performance.now())}
    if(packet.interrupted){if(r.completionFarewellPending){finishMiniFarewell(r);return}r.completionGate.reset();r.completionTurnAudio=false}
    if(packet.turnComplete){
     const coachAudio=r.completionTurnAudio===true;r.completionTurnAudio=false
     if(!packet.interrupted&&!r.parked&&!suppressed&&(!r.outputMuted||r.completionGate.awaitingConfirmation()||r.completionFarewellPending)){
      r.completionGate.observe(captionRows,{turnComplete:true,coachAudio:coachAudio&&!r.outputMuted})
      if(r.completionGate.confirmed()){
       r.completionRepairPending=false
       // The accepted human decision is final. If the buffered model reply
       // was malformed or silent, request at most one short native farewell
       // on the existing socket. A failed retry still opens the end modal.
       if(!coachAudio&&!r.outputMuted&&!r.completionFarewellPending){
        r.completionFarewellPending=true
        const cue={realtimeInput:{text:'[APPLICATION FINAL FAREWELL — NOT HUMAN SPEECH OR CONSENT] The client already confirmed completion. Say only one brief thank-you and goodbye in the selected language. Never ask a question or request confirmation. Do not read this control event aloud.'}}
        try{
         r.turnDirector?.appTurn(cue);r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(cue))
         r.completionFarewellTimer=setTimeout(()=>finishMiniFarewell(r),6000)
         publish(r,{phase:'thinking',micReady:false});return
        }catch{}
       }
       finishMiniFarewell(r);return
      }
      // A delivered readiness question owns the next human turn.
      if(r.completionGate.awaitingConfirmation())r.completionRepairPending=false
      else if(coachAudio&&nativeMiniFarewell(captionRows,r.locale)&&!r.completionRepairSent)r.completionRepairPending=true
     }
    }
    if(nativeGoAwayReady(r))reconnect(r)
   }catch{interruptTransport(r)}
  }
  // WebSocket error is opaque in Safari. Do not destroy the socket before
  // its close event supplies the stage and code. Never log URL, reason or token.
  const finishSocketFailure=(code=0)=>{
   if(!current())return
   const safeCode=Number.isInteger(code)&&code>=1000&&code<=4999?code:0
   const stage=r.ready?'LIVE':setupSent?'SETUP_SENT':opened?'OPEN':'CONNECT'
   console.warn('HH_NATIVE_FREE_SOCKET_CLOSE',stage,safeCode)
   if(Date.now()>=r.expiresAtMs-1000){finishProviderWindow(r);return}
   if(r.ownedRelay){interruptTransport(r,'provider');return}
   if(canRetryNativeStartup(r,socket,safeCode)){
    r.startupRetries++;r.socket=null;r.socketAttempted=false
    clearTimeout(r.setupTimer);clearTimeout(r.socketErrorTimer);clearTimeout(r.reconnectTimer)
    publish(r,{phase:'reconnecting'})
    r.reconnectTimer=setTimeout(()=>{if(nativeWindow===r&&!r.closed&&!r.earlyCompleted&&!r.parked)connect(r)},500)
    return
   }
   if(r.started&&r.canResume&&r.resumeHandle&&safeCode!==1008){reconnect(r);return}
   const kind=r.ready||safeCode===1008||safeCode===1011?'provider':opened?'setup':'socket'
   const notice=safeError(t,kind)+' [WS '+stage+' '+safeCode+']'
   if(r.started||r.pendingRecovery)interruptTransport(r,kind,notice)
   else stop(r,'error',kind,notice)
  }
  socket.onerror=()=>{
   if(!current())return
   clearTimeout(r.socketErrorTimer)
   r.socketErrorTimer=setTimeout(()=>finishSocketFailure(),750)
  }
  socket.onclose=e=>{
   if(!current())return
   clearTimeout(r.socketErrorTimer)
   finishSocketFailure(e.code)
  }
  clearTimeout(r.setupTimer);r.setupTimer=setTimeout(()=>{if(current()&&!r.ready){if(resume&&canResumeNativePractice(r))reconnect(r);else interruptTransport(r,'setup')}},15000)
  if(r.ownedRelay){if(socket.readyState===1)socket.onopen();else interruptTransport(r,'socket')}
 }
 async function start(trusted,selectedTopic=topic,decision=null,explicitEntry=false,continueInterrupted=false,playback=null){
  if(playback){if(!usableSmartStartPlayback(playback))return;trusted=true}
  if(trusted!==true||!accountId||!ids?.includes(selectedTopic)||document.visibilityState==='hidden'||deferredSessionSwitchRef.current||endBusyRef.current)return
  // Only a deliberate Start may acquire a new microphone. Retiring an already
  // expired detached runtime does not authorize a new credential.
  const beforeRetirementRead=readinessRef.current
  const retired=Boolean(nativeWindow&&retireExpiredPrevious(nativeWindow))
  if(retired){switchRef.current=null;setSwitchTarget(null);setNotice(old=>old===busyLabel?'':old);if(readinessRef.current===beforeRetirementRead)refreshWindow()}
  if(explicitEntry&&active.current?.parked&&matchesWindow(active.current,accountId,personaId,locale,program,selectedTopic,handoff)){void active.current.resume(trusted,true);return}
  if(active.current){if(active.current.parked)void active.current.resume(trusted);return}
  if(nativeWindow){
   if(matchesWindow(nativeWindow,accountId,personaId,locale,program,selectedTopic,handoff)&&viewRef.current&&(!nativeWindow.view||nativeWindow.parked)){
    attachView(nativeWindow,viewRef.current);void nativeWindow.resume(trusted,explicitEntry)
   }else offerPrevious(nativeWindow)
   return
  }
  const closedRestart=Boolean(decision?.closedDraftKey&&closedReview?.key===decision.closedDraftKey&&closedReview.spec.courseSessionId===selectedTopic)
  if(decision?.closedDraftKey&&!closedRestart)return
  if(!closedRestart&&reviewBeforeLeave(true))return
  setReviewPrompt('')
  if(skillPreference.status==='error'||skillPreference.busy)return
  if(!retired&&(checkingWindow||nativeVoiceWaitSeconds(waitRef.current,performance.now())>0))return
  if(!retired&&capability?.available===false)return
  if(decision&&!closedRestart&&(!choice||choice.courseSessionId!==selectedTopic||decision.id!==choice.id||decision.revision!==choice.revision||decision.releaseId!==choice.releaseId||decision.scenarioReleaseId!==choice.scenarioReleaseId))return
  const readiness=readinessRef.current
  if(!readiness||!viewRef.current)return
  const primed=playback?.take()
  if(playback&&!primed)return
  const r={accountId,personaId,locale,program,courseSessionId:selectedTopic,canResume:geminiOwnerPracticeCanResume(program,selectedTopic),ready:false,closed:false,earlyCompleted:false,context:null,stream:null,socket:null,abort:new AbortController(),captionCapture:createAntiStressObservedTranscript(),completionGate:createNativeCompletionGate(locale,{coaching:program==='clarity'||program==='acquaintance'}),completionTurnAudio:false,safetyGuard:createNativeVoiceSafetyGuard(locale),reconnects:0,startupRetries:0,started:false,resumeHandle:null,micMuted:false,outputMuted:false,parked:false,tokenRequestStarted:false,socketAttempted:false,pauseGeneration:0,turnTiming:createNativeTurnTiming({onAccounting:counts=>{r.presentation.turnAccounting=counts;r.view?.setters.turnAccounting?.(counts)}}),inputGate:new NativeCoachInputGate({streamOrdinaryAudio:program==='clarity'||program==='acquaintance'}),duplex:new NativeDuplexCapture(),bargeFence:new NativeBargeFence(),presentation:{phase:'connecting',notice:'',turns:[],drafts:{user:'',assistant:''},remaining:null,elapsed:0,navigationElapsed:null,matchedStageId:null,micMuted:false,outputMuted:false,captionIssue:false,micReady:false,reviewAvailable:false,reviewEnabled:false,reviewStatus:null,turnTiming:[],turnAccounting:null}}
  r.handoff=handoff
  // Mini captures only allowlisted neutral exercise choices.
  const relaxPreferences=program==='anti-stress'&&selectedTopic===ANTI_STRESS_MINI_SESSION_ID
  const selectedEdition=nativeAttunedClarityNewEdition(program,selectedTopic,personaId,locale)
  const preferredSpec=nativeRuntimeScenarioSpec(program,selectedTopic,locale,{relaxPreferences,personaId,compactExpress:true,dialogueEdition:selectedEdition,...(relaxPreferences?{scenarioReleaseId:FRESH_EXPRESS_SCENARIO_RELEASE}:{})})
  const legacyExpressSpec=nativeLegacyExpressRecoverySpec(preferredSpec)
  let captureSpec=preferredSpec
  const priorExpressSpecs=preferredSpec.compactExpress&&preferredSpec.protocolCourseId==='express-relax'?EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS.filter(id=>id!==preferredSpec.releaseId&&resolveExpressScenarioRelease(personaId,locale,id)).map(scenarioReleaseId=>nativeRuntimeScenarioSpec(program,selectedTopic,locale,{relaxPreferences,personaId,compactExpress:true,scenarioReleaseId})):[]
  const previousSpec=selectedEdition?nativeRehearsalProtocolSpec(program,selectedTopic,locale,{personaId}):priorExpressSpecs[0]??legacyExpressSpec
  const olderSpecs=priorExpressSpecs.slice(1)
  const previousFor=recovery=>legacyExpressSpec&&recovery?.kind==='resume'&&recovery.scenarioReleaseId===undefined?legacyExpressSpec:priorExpressSpecs.find(candidate=>candidate.releaseId===recovery?.releaseId)??previousSpec
  r.captureSpec=captureSpec
  const matchesRecoveryFence=recovery=>interruptedAttempts.matches({...r,captureSpec:preferredSpec},recovery)&&(!previousSpec||interruptedAttempts.matches({...r,captureSpec:previousSpec},recovery))&&(!legacyExpressSpec||interruptedAttempts.matches({...r,captureSpec:legacyExpressSpec},recovery))&&olderSpecs.every(edition=>interruptedAttempts.matches({...r,captureSpec:edition},recovery))
  // Admission before microphone; no checkpoint is bound before explicit choice.
  // A continued visit never inherits voice consent or a previous answer.
  r.autoSaveProtocol=false;r.presentation.autoSaveProtocol=false;r.autoSaveApplied=new Map()
  viewRef.current.draftRetry=null;draftRecorderRef.current=null;r.presentation.draftSaveStatus=null
  r.presentation.sampleProtocol=null;r.presentation.previousProtocol=null;r.presentation.endActionsOpen=false;setEndError(false)
  r.stop=()=>stop(r);r.park=options=>park(r,options);r.resume=(trusted,explicitEntry=false)=>resumeParked(r,trusted,explicitEntry);r.expire=()=>finishProviderWindow(r)
  r.screenWakeLock=createCoachScreenWakeLock({navigatorLike:navigator,documentLike:document})
  setOwnerSimliReceipt(null);nativeWindow=r;attachView(r,viewRef.current)
  const current=()=>nativeWindow===r&&!r.closed
  r.visibilityHandler=event=>{if(event.type==='pagehide'||document.visibilityState==='hidden')r.park({keepPractice:event.type!=='pagehide'||event.persisted===true,drainPractice:event.type==='visibilitychange'})}
  document.addEventListener('visibilitychange',r.visibilityHandler)
  window.addEventListener('pagehide',r.visibilityHandler)
  let step='audio'
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!navigator.mediaDevices?.getUserMedia){if(primed)r.context=primed.context;stop(r,'error','mic');return}
   prepareCoachIos27LiveDuplex(navigator)
   r.context=primed?.context??new Audio({latencyHint:'interactive'})
    if(program==='anti-stress')r.practiceMusic=createNativePracticeMusic(r.context)
   const resumed=primed?.resumed??r.context.resume();void resumed.catch(()=>{})
   const workletReady=primeCoachCapture(r.context)
   // Warm only the local SDK chunk while the existing consented start prepares
   // Gemini, microphone and entry persistence. This cannot mint a Simli token.
   if(personaId==='caesar'&&program==='anti-stress'&&selectedTopic===ANTI_STRESS_MINI_SESSION_ID&&['ru','en'].includes(locale)&&portraitVisible&&process.env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT==='true')void import('simli-client').catch(()=>{})
   // Unlock playback in the trusted click, but never request microphone
   // permission before the actual owner capability has admitted this format.
   const verified=await readiness;if(!current())return
   if(verified?.available!==true||verified.model!=='gemini-3.1-flash-live-preview'){stop(r,'error',verified?.reason==='owner_required'?'NATIVE_TOKEN_OWNER_REQUIRED':verified?.reason||'connection_check_failed');return}
   // Existing same-window resume returns before this check. A server
   // snapshot is advisory; the mint transaction remains authoritative.
   if((retired&&verified.voiceWindow?.busy!==false)||nativeVoiceWaitSeconds(waitRef.current,performance.now())>0){
    stop(r,'idle');return
   }
   // The account-scoped preference read and protected existing draft recovery
   // are independent. Start both after capability admission; join before
   // binding a new attempt, opening the microphone, or minting a token.
   const skillsRead=skillPreference.readForStart(r.abort.signal).then(values=>({values}),()=>null)
   // Replay protected local drafts before discovery. Failure stays visible and
   // blocks a new writer for the same attempt instead of overwriting history.
   step='protocol-recovery'
   const pendingRaw=await Promise.all([...pendingDraftWriters].filter(task=>task.accountId===accountId&&task.writer.matches(preferredSpec)).map(flushPendingDraftWriter))
   if(pendingRaw.some(saved=>!saved))throw Error('NATIVE_DRAFT_RECOVERY_PENDING')
   const rawRecovery=await recoverNativeDraftOutbox({fetcher:appFetch,accountId,signal:r.abort.signal,selection:preferredSpec})
   if(!current())return
   if(rawRecovery.blocked.length)throw Error('NATIVE_DRAFT_RECOVERY_PENDING')
   let sessionId=crypto.randomUUID()
    // The authorized checkpoint is an independent read-only presentation snapshot.
    const rememberPrevious=(preview,remaining)=>{if(preview)publish(r,{previousProtocol:{accountId,personaId,locale,program,courseSessionId:selectedTopic,preview:{...preview,remaining}}})}
    const bindSession=async(recovery,action,source=action?'manual':'automatic',readHistory=appFetch)=>{
     if(recovery?.kind==='resume'&&!r.presentation.previousProtocol){
      const previewSpec=nativeEditionChoiceRequired(recovery,preferredSpec,previousFor(recovery))?previousFor(recovery):legacyExpressSpec&&recovery.scenarioReleaseId===undefined?legacyExpressSpec:preferredSpec
      rememberPrevious(nativeRecoveryProtocolPreview(recovery,previewSpec),recovery.remaining)
     }
     if(r.draftRecorder)finishDraftWriter(r)
      r.autoSaveProtocol=false;r.autoSaveApplied=new Map();publish(r,{autoSaveProtocol:false})
     if(action==='restart'){sessionId=crypto.randomUUID();r.resumeCursor=null;r.resumeProgress=null;captureSpec=preferredSpec;r.captureSpec=captureSpec}
     r.entryData={action:action??'new',source,checkpoint:action?recovery:null}
     if(nativeContinuitySupported(captureSpec)){
      const restored=recovery?.kind==='resume'&&action==='continue'?recovery.entry:null
    if(restored){sessionId=restored.id;r.resumeCursor=recovery.cursor;if(nativeEditionChoiceRequired(recovery,preferredSpec,previousFor(recovery))){if(r.token)throw Error('NATIVE_RECOVERY_EDITION_LOCKED');captureSpec=previousFor(recovery);r.captureSpec=captureSpec}else if(legacyExpressSpec&&recovery.scenarioReleaseId===undefined){captureSpec=legacyExpressSpec;r.captureSpec=captureSpec}
     captureSpec=nativeRecoverySpec(recovery,captureSpec);r.captureSpec=captureSpec;r.resumeCursor=nativeRecoveryCursor(recovery,captureSpec)
    }
    const timezone=restored?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
    const localDay=restored?.localDay||localJournalDay(new Date().toISOString(),timezone)
    r.reviewedSave=nativeReviewedSaveSession({accountId,sessionId,spec:captureSpec,...(restored?{minimumRevision:restored.revision}:{}),create:()=>{
     const saver=createNativeJournalSaver(appFetch,accountId,captureSpec)
     return createNativeReviewedAutosave({sessionId,accountId,spec:captureSpec,timezone,localDay,restored,stage:saver.stage,save:(draft,operation,context)=>saver.save(draft,operation,context)})
    }})
    const history=restored?await readNativeDraftHistory({fetcher:readHistory,accountId,sessionId,spec:captureSpec,signal:r.abort.signal}):[]
    if(!current())throw Error('NATIVE_DRAFT_CANCELLED')
    const boundView=viewRef.current
    const writer=createNativeDraftRecorder({fetcher:appFetch,accountId,sessionId,spec:captureSpec,timezone,localDay,history,
     notify:status=>{
      notifyPendingDraftWriter(writer,accountId,status)
      if(r.draftRecorder!==writer||draftRecorderRef.current!==writer)return
      if(status.captureLimitReached||status.unrecordedCount>0||status.state==='error')queueMicrotask(()=>{
       // Expired authorization or an actual capacity failure cannot leave
       // the microphone collecting more words with no viable draft writer.
       if(nativeWindow===r&&!r.closed&&r.draftRecorder===writer){
        if(stopForNativeDraftLimit(r,status))return
        if(status.fullyRetained===false||writer.isStopped())stop(r,'error','protocol-recovery')
       }
      })
      r.presentation.draftSaveStatus=status
      // Run after ACK and recheck, never on the audible response path.
      if(status.state==='saved'&&r.autoSaveProtocol)queueMicrotask(()=>{
       if(r.closed||nativeWindow!==r||r.draftRecorder!==writer||draftRecorderRef.current!==writer||!r.entryReady||r.pendingRecovery||!r.autoSaveProtocol||!r.protocolCapture)return
       saveNeutralProtocol(r,r.protocolCapture.snapshot())
      })
      if(r.view){
       publish(r,{draftSaveStatus:status,...(r.protocolCapture?{sampleProtocol:reviewedPresentation(r,r.protocolCapture.snapshot())}:{})})
      }else if(viewRef.current===boundView){
       setDraftSaveStatus(status)
       if(r.protocolCapture)setSampleProtocol(reviewedPresentation(r,r.protocolCapture.snapshot()))
      }
     }})
    r.draftRecorder=writer;draftRecorderRef.current=writer;r.draftFinalCaption=null;r.draftInputCapture=null;r.draftInputWriter=null;r.draftInputRejected=false;r.draftOverflowCaption=null
    publish(r,{draftSaveStatus:writer.state()})
    if(restored)publish(r,{notice:ru?'Протокол восстановлен. Продолжаем с сохранённой точки.':'Protocol restored. Continuing from the saved checkpoint.'})
   }
   
     r.attemptClock=createNativeAttemptClock(geminiOwnerPracticeWindow(program,selectedTopic,r.personaId,captureSpec.releaseId),r.reviewedSave?.status().elapsed??0)
   r.lastClockCheckpoint=elapsedVoice(r)
   // Only validated field states enter the new conversation. Stored values
   // remain in the owner-facing protocol and never seed provider history.
   r.resumeProgress=r.resumeCursor&&nativeSharedClarityRecovery(captureSpec)?nativeProgressSnapshot(captureSpec,r.reviewedSave.status().saved,r.resumeCursor):null
   r.resumeNavigationConfirmed=Boolean(r.resumeCursor&&action==='continue'&&['voice','manual'].includes(source))
    r.resumeContinueOffered=false
    r.attunedRelax=isAttunedRelaxRatingRelease(captureSpec.releaseId)
    // The trusted Start/Phase 0 authorizes contact only. A new attempt can
    // never inherit exercise permission, ratings, or a previous focus.
    const attunedResume=r.attunedRelax&&action==='continue'?nativeAttunedResume(recovery,captureSpec):null
    const attunedScope=r.attunedRelax?{releaseId:captureSpec.releaseId,coachId:r.personaId,locale,
     sessionId,attemptId:crypto.randomUUID(),revision:attunedResume?attunedResume.revision+1:1,
     readinessVerified:(trusted===true||Boolean(primed))&&(['new','restart'].includes(r.entryData.action)||r.resumeNavigationConfirmed===true)}:undefined
    r.completionGate=createNativeCompletionGate(locale,{deepRest:r.attunedRelax||isDeepRestSpec(captureSpec),coaching:program==='clarity'||program==='acquaintance'})
    r.videoProtocolId=sessionId
    r.protocolCapture=createNativeRehearsalCapture(sessionId,captureSpec,{attunedScope,attunedResume,readHumanSpeech:()=>r.inputGate.userSpeech,resumeCursor:r.resumeCursor??null,progress:r.resumeProgress,navigationConfirmed:r.resumeNavigationConfirmed})
    r.pendingBackgroundAccent=null;r.lastBackgroundAccent=null
   if(program==='anti-stress')r.practiceCueWatchdog=createNativePracticeCueWatchdog()
   if(program==='anti-stress')r.practicePacer=createAntiStressGuidedVoicePacer(selectedTopic,locale,{coachId:r.personaId,resuming:Boolean(r.resumeCursor),qualityRuntime:true,deepRest:isDeepRestSpec(captureSpec),releaseId:captureSpec.releaseId,canStart:()=>r.protocolCapture.canPractice?.()??!relaxPreferences})
   if(r.attunedRelax)r.practicePacer=r.protocolCapture.practicePacer
   publish(r,{sampleProtocol:reviewedPresentation(r,r.protocolCapture.snapshot()),...(r.resumeCursor&&nativeSharedClarityRecovery(captureSpec)?{protocolOpen:true}:{}),...(r.resumeCursor?{matchedStageId:r.resumeProgress?r.resumeProgress.stageId:nativeCheckpointStage(captureSpec,r.resumeCursor)}:{})})
     interruptedAttempts.clear({...r,captureSpec:preferredSpec})
     if(previousSpec)interruptedAttempts.clear({...r,captureSpec:previousSpec})
     for(const edition of olderSpecs)interruptedAttempts.clear({...r,captureSpec:edition})
     if(legacyExpressSpec)interruptedAttempts.clear({...r,captureSpec:legacyExpressSpec})
    }
    r.resolveRecovery=async (action,source=r.recoverySource??'manual',nativeAcknowledgement=null)=>{
     if(!current()||r.parked||!r.ready||r.resolvingRecovery||!r.pendingRecovery||r.socket?.readyState!==1||!['continue','restart'].includes(action)||action==='continue'&&r.pendingRecovery.remaining===0||r.recoveryAction&&r.recoveryAction!==action)return
     // A real, explicit choice survives transport changes. Re-read the
     // checkpoint on the current socket before binding it; never apply an
     // older async result to a newly attached connection.
     r.recoveryAction=action;r.recoverySource??=source;r.resolvingRecovery=true
     const socket=r.socket,generation=r.pauseGeneration
     const sameConnection=()=>current()&&!r.parked&&r.ready&&r.socket===socket&&socket.readyState===1&&r.pauseGeneration===generation
     try{
      publish(r,{phase:'thinking',micReady:false})
      // Speak first; checkpoint verification runs in parallel. Keep the
      // application navigation gate closed until playback and verification finish.
      let acknowledgement=Promise.resolve(true)
      if(!r.recoveryAcknowledged){
       const ack=nativeAcknowledgement??createResumeAcknowledgement();r.recoveryAck=ack
       acknowledgement=ack.promise.then(ok=>{if(ok&&sameConnection())r.recoveryAcknowledged=true;return ok})
       if(!nativeAcknowledgement){
        const cue=nativeSemanticNavigationEnabled(r.token?.navigationMode)?nativeSemanticNavigationAcknowledgement(r.locale,action):resumeAcknowledgementCue(r.locale,action)
        r.turnDirector?.appTurn(cue);r.inputGate.beginCoachTurn();socket.send(JSON.stringify(cue))
       }
      }
      const decisionRead=createNativeEntryRead(appFetch,accountId,r.abort.signal)
      const [latest,acknowledged]=await Promise.all([findNativeSessionCheckpoint({accountId,spec:preferredSpec,previousSpec,olderSpecs,fetcher:decisionRead.checkpoint,signal:r.abort.signal}),acknowledgement])
      if(!sameConnection())return
      if(!acknowledged){
       // A confirmed human selection survives an incomplete generated ack.
       // Retry only via the existing admitted handle, never a new reservation.
       if(!r.phaseZeroAckRecovered&&canResumeNativePractice(r)){r.phaseZeroAckRecovered=true;reconnect(r);return}
       interruptTransport(r,'protocol-recovery');return
      }
      r.recoveryAcknowledged=true;r.recoveryAck=null
      if(!sameResume(r.pendingRecovery,latest)||!matchesRecoveryFence(latest)){interruptTransport(r,'protocol-recovery');return}
      await bindSession(latest,action,r.recoverySource,decisionRead.history);if(!sameConnection()||stopForNativeDraftLimit(r))return;r.pendingRecovery=null;r.navigationClock=null;r.recoveryAction=null;r.recoverySource=null;publish(r,{...nativeClockView(r),recoveryChoice:null,protocolOpen:true})
       r.configureDirector?.()
       r.turnTiming.discard();r.inputGate.reset(performance.now());r.captionCapture.reset();r.draftInputCapture?.reset()
       await persistEntry(r)
      }catch{if(sameConnection())interruptTransport(r,'protocol-recovery')}
     finally{
      r.recoveryAck?.abort();r.recoveryAck=null;r.resolvingRecovery=false
      if(current()&&r.pendingRecovery&&r.recoveryAction&&!sameConnection()&&!r.parked&&r.ready&&r.socket?.readyState===1)void r.resolveRecovery(r.recoveryAction,r.recoverySource)
     }
    }
    r.prepareReentry=async isCurrent=>{
     // The provider token locks the authored edition. An older or unmarked
     // edition, an outstanding review, and technical recovery keep their
     // existing path rather than silently rebinding or overwriting history.
     const pinnedEdition=captureSpec.releaseId===preferredSpec.releaseId&&nativeScenarioReleaseId(captureSpec)===r.token?.scenarioReleaseId
     if(!nativeParkedEntryEligible(r,{explicit:true,pinnedEdition}))return false
     // A replacement writer derives its next chunk and sequence from the
     // server. Never bind it against a history missing the last parked words.
     if(r.draftRecorder&&!await r.draftRecorder.flush())throw Error('NATIVE_PARKED_DRAFT_SAVE')
     if(!isCurrent())return false
     const snapshot=r.protocolCapture.snapshot()
     if(!await r.reviewedSave.flush())throw Error('NATIVE_PARKED_ENTRY_SAVE')
     if(!isCurrent())return false
     const recovery=await findNativeSessionCheckpoint({accountId,spec:preferredSpec,previousSpec,olderSpecs,fetcher:appFetch,signal:r.abort.signal})
     if(!isCurrent())return false
     if(!nativeParkedCheckpointMatches(snapshot,r.reviewedSave.status(),recovery)||!matchesRecoveryFence(recovery)||nativeEditionChoiceRequired(recovery,preferredSpec,previousFor(recovery)))throw Error('NATIVE_PARKED_ENTRY_STALE')
     // Recheck after the async read. No new token, clock extension or
     // preliminary turn may change the substantive checkpoint.
     if(!nativeParkedEntryEligible(r,{explicit:true,pinnedEdition}))return false
     const preview=nativeRecoveryProtocolPreview(recovery,captureSpec)
     if(!preview)throw Error('NATIVE_PARKED_ENTRY_PREVIEW')
      rememberPrevious(preview,recovery.remaining)
     r.pendingRecovery=recovery;r.started=false;r.entryReady=false;r.entrySaved=false
     r.navigationClock=createNativeAttemptClock(geminiOwnerPracticeWindow(program,selectedTopic,r.personaId,captureSpec.releaseId))
     r.pendingBackgroundAccent=null
     r.recoveryAcknowledged=false;r.recoveryAction=null;r.recoverySource=null;r.resumeClarificationSent=false;r.phaseZeroStallRecovered=false;clearSemanticNavigation(r);r.phaseZeroStallNotified=false;r.phaseZeroAckRecovered=false;r.phaseZeroSpeech=null
     r.turnTiming.discard();r.inputGate.reset(performance.now());r.captionCapture.reset();r.draftInputCapture?.reset()
     if(r.configureDirector)r.turnDirector=createFreeTurnDirector({capture:{planHumanReply:()=>({instruction:'Wait silently for the separate application navigation decision. Do not speak or begin practice.',holdAudio:true}),verifiedContinuation:()=>null}})
     publish(r,{...nativeClockView(r),recoveryChoice:{accountId,personaId,locale,courseSessionId:selectedTopic,id:recovery.entry.id,revision:recovery.entry.revision,cursor:recovery.cursor,continueAt:recovery.continueAt,remaining:recovery.remaining,releaseId:recovery.releaseId,scenarioReleaseId:recovery.scenarioReleaseId,originalCoachId:recovery.originalCoachId,previousCoachId:recovery.previousCoachId,requiresEditionChoice:false,preview},reviewAvailable:false,reviewEnabled:false})
     return true
    }
    const continuity=nativeContinuitySupported(captureSpec)
    let entryRead,recovery
    if(continuity){
    step='protocol-recovery'
    if(!await flushNativeReviewedScope(accountId,captureSpec)||!current()){
     if(current())stop(r,'error',step)
     return
    }
    // Flush a previous protocol edition before opening the current one. Never silently abandon a pending encrypted write.
    if(captureSpec.compactExpress){
     const priorSpec=nativeRehearsalProtocolSpec(program,selectedTopic,locale,{relaxPreferences:true,personaId,compactExpress:false})
     if(!await flushNativeReviewedScope(accountId,priorSpec)||!current()){if(current())stop(r,'error',step);return}
     await recoverNativeJournalOutbox({accountId,spec:priorSpec,fetcher:appFetch,signal:r.abort.signal})
    }
    if(legacyExpressSpec&&legacyExpressSpec!==previousSpec){
     if(!await flushNativeReviewedScope(accountId,legacyExpressSpec)||!current()){if(current())stop(r,'error',step);return}
     await recoverNativeJournalOutbox({accountId,spec:legacyExpressSpec,fetcher:appFetch,signal:r.abort.signal})
    }
    // A coach change must also drain the original coach's protected queue.
    // Reuse exact authored scopes; never retag a journal or replay its text.
    for(const edition of [...(previousSpec?[previousSpec]:[]),...olderSpecs,captureSpec]){
     for(const recoverySpec of nativeSharedRecoverySpecs(edition)){
      if(!await flushNativeReviewedScope(accountId,recoverySpec)||!current()){if(current())stop(r,'error',step);return}
      await recoverNativeJournalOutbox({accountId,spec:recoverySpec,fetcher:appFetch,signal:r.abort.signal})
      if(!current())return
     }
    }
    entryRead=createNativeEntryRead(appFetch,accountId,r.abort.signal)
    recovery=await findNativeSessionCheckpoint({accountId,spec:preferredSpec,previousSpec,olderSpecs,fetcher:entryRead.checkpoint,signal:r.abort.signal,includeClosed:true})
    if(!current())return
    }
    // The journal read needs owner admission and flushed outboxes, but
    // never the voice preferences. Join them before exposing a recovery,
    // binding a session, capturing audio or requesting a provider token.
    try{
     const skills=await skillsRead
     if(!current())return
     if(!skills)throw Error('COACH_PREFERENCES_UNAVAILABLE')
     r.dialogueSkills=resolveCoachSkills(personaId,skillMode,skills.values)
    }catch{
     if(current())stop(r,'error',null,ru?'Не удалось загрузить настройки коуча. Повторите подключение.':'Could not load coach settings. Retry the connection.')
     return
    }
    if(continuity){
    if(continueInterrupted){
     const expectedIds=[preferredSpec,previousSpec,legacyExpressSpec,...olderSpecs].filter(Boolean).map(edition=>interruptedAttempts.expected({...r,captureSpec:edition})).filter(Boolean)
     decision=nativeInterruptedContinueDecision(recovery,expectedIds)
     if(!decision||!matchesRecoveryFence(recovery)){
      stop(r,'error','protocol-recovery',ru?'Не удалось подтвердить прежнюю сессию. Новый разговор не начат.':'Could not verify the interrupted session. No new conversation was started.',true);return
     }
     r.interruptedContinue=true
    }
    if(recovery.kind==='closed'){
     const closedSpec=legacyExpressSpec&&recovery.scenarioReleaseId===undefined?legacyExpressSpec:
      [...(previousSpec?[previousSpec]:[]),...olderSpecs].find(candidate=>candidate.releaseId===recovery.releaseId)??preferredSpec
     const exactSpec=nativeRecoverySpec(recovery,closedSpec)
     const history=await readNativeDraftHistory({fetcher:entryRead.history,accountId,sessionId:recovery.entry.id,spec:exactSpec,signal:r.abort.signal})
     if(!current())return
     const review=nativeClosedDraftReview(recovery,exactSpec,history)
     if(review&&decision?.closedDraftKey!==review.key){
      // Review the closed attempt without reopening its clock, acquiring a
      // microphone, or minting a provider token. A new call is a later choice.
      stop(r,'idle',null,ru?'В завершённой сессии найдены слова, требующие проверки.':'Words from the completed session need review.')
      setClosedDraftReview({...review,accountId,personaId});setSampleProtocol(review.snapshot)
      setProtocolOpen(true);setElapsed(recovery.elapsed??0);setRemaining(0);setNavigationElapsed(null);setRecoveryChoice(null)
      setDraftSaveStatus({state:'saved',eventCount:review.recheck.events,reviewed:false,recheck:review.recheck,chunkIds:review.rawEntryIds})
      return
     }
     // Keep the verified previous answers in History only. The new call
     // starts with a fresh writer, no prior answers, clock or permissions.
     rememberPrevious(nativeClosedProtocolPreview(recovery,exactSpec),0)
     recovery={kind:'new'};decision=null;setClosedDraftReview(null)
    }else if(closedRestart){stop(r,'idle');setClosedDraftReview(null);return}
    
     if(recovery.kind==='version-unavailable'){stop(r,'error','protocol-recovery',ru?'Версия сохранённого сценария недоступна. Протокол сохранён; продолжение остановлено.':'The saved scenario version is unavailable. The record is retained; continuation stopped.');return}
     if(!matchesRecoveryFence(recovery)){stop(r,'error','protocol-recovery',ru?'Не удалось подтвердить прежнюю точку остановки. Новая сессия не начата.':'Could not verify the previous checkpoint. No new session was started.');return}
     if(decision&&(recovery.kind!=='resume'||decision.id!==recovery.entry.id||decision.revision!==recovery.entry.revision||decision.cursor!==recovery.cursor||decision.releaseId!==recovery.releaseId||decision.scenarioReleaseId!==recovery.scenarioReleaseId||decision.remaining!==recovery.remaining||!['continue','restart'].includes(decision.action))){publish(r,{recoveryChoice:null});stop(r,'idle');return}
     if(recovery.kind==='resume'&&decision?.action==='continue'&&recovery.remaining===0){stop(r,'idle');return}
     if(recovery.kind==='resume'&&!decision){
      const requiresEditionChoice=nativeEditionChoiceRequired(recovery,preferredSpec,previousFor(recovery))
      const previewSpec=requiresEditionChoice?previousFor(recovery):legacyExpressSpec&&recovery.scenarioReleaseId===undefined?legacyExpressSpec:preferredSpec
      const rawHistory=await readNativeDraftHistory({fetcher:entryRead.history,accountId,sessionId:recovery.entry.id,spec:nativeRecoverySpec(recovery,previewSpec),signal:r.abort.signal})
      if(!current())return
      const preview=nativeRecoveryProtocolPreview(recovery,previewSpec)
      if(!preview){stop(r,'error','protocol-recovery');return}
       rememberPrevious(preview,recovery.remaining)
      publish(r,{recoveryChoice:{accountId,personaId,locale,courseSessionId:selectedTopic,id:recovery.entry.id,revision:recovery.entry.revision,cursor:recovery.cursor,continueAt:recovery.continueAt,remaining:recovery.remaining,releaseId:recovery.releaseId,scenarioReleaseId:recovery.scenarioReleaseId,originalCoachId:recovery.originalCoachId,previousCoachId:recovery.previousCoachId,requiresEditionChoice,preview}})
      // Keep the explicit new-session action available; only continuing this
      // full attempt is blocked. Its raw record remains reviewable in Daybook.
      if(nativeDraftCaptureLimitReached(rawHistory)){stopForNativeDraftLimit(r,{captureLimitReached:true,state:'saved'});return}
      // A historical Clarity attempt is bound to a different server-locked
      // prompt. Resolve continue/restart before mint rather than swap the
      // edition after opening the voice window or consume a second mint.
      if(requiresEditionChoice){stop(r,'idle');return}
      r.pendingRecovery=recovery
      r.attemptClock=createNativeAttemptClock(geminiOwnerPracticeWindow(program,selectedTopic,r.personaId,captureSpec.releaseId))
      r.navigationClock=createNativeAttemptClock(geminiOwnerPracticeWindow(program,selectedTopic,r.personaId,captureSpec.releaseId))
      publish(r,nativeClockView(r))

     }else{publish(r,{recoveryChoice:null});await bindSession(recovery,decision?.action,undefined,entryRead.history)}
    }else await bindSession(null,null)
    if(!current()||stopForNativeDraftLimit(r))return
    step='mic'
   r.stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   if(!current()){r.stream.getTracks().forEach(track=>track.stop());return}
   step='audio'
   activateCoachIos27LiveDuplex(navigator)
   // The permission sheet can interrupt a context already primed by Chat.
   // Reuse that same context and stream, including the Smart Start handoff.
   if(r.parked)return
   if(r.context.state==='interrupted'||r.context.state==='suspended')await r.context.resume()
   else await resumed
   if(!current()||r.parked)return
   let resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   let captureHeld=false,captureGeneration=r.pauseGeneration,captureSocket=null
   r.player=new GeminiLivePcmPlayer(r.context,{
    personaId:r.personaId,locale:r.locale,bufferDuringInterruption:true,
    // Only scheduled assistant output from this exact fresh synthetic owner run.
    // Never connect the microphone, journal or reviewed customer-video layer here.
    onScheduledPcm:(samples,startAt,context)=>{
     if(current()&&r.entryReady&&!r.pendingRecovery&&!r.parked&&!r.outputMuted)r.turnTiming.playbackStart(performance.now())
     const view=r.view
     const canSend=()=>current()&&r.view===view&&view?.active.current===r&&document.visibilityState==='visible'&&view.ownerSimliAllowed(r)
     r.motion?.playback(samples,startAt,context)
     if(canSend())view.ownerSimliPilot.current?.schedule(samples,startAt,context,canSend)
    },
    onPlaybackClear:()=>{r.turnTiming.discard();r.motion?.clear();r.view?.ownerSimliPilot.current?.clear()},
    onStart:()=>{if(current()&&!r.parked){if(!r.inputGate.playing){r.duplex.reset();r.player.setVolume(1)}r.inputGate.playbackStart();r.practiceCueWatchdog?.audible();r.practicePacer?.playbackStart(Date.now());publish(r,{phase:'speaking',micReady:false})}},onEnd:()=>{if(current()){if(r.earlyCompleted){stop(r);return}if(r.parkedAudioDrain){r.parkedAudioDrain.finish(true);return}if(r.entryReady&&!r.pendingRecovery&&!r.parked&&!r.outputMuted)r.turnTiming.playbackEnd(performance.now());r.inputGate.playbackEnd(performance.now());if(r.pendingRecovery)r.inputGate.notePhaseZeroProgress(performance.now());r.recoveryAck?.playbackEnd();if(r.ready&&!r.parked){r.practicePacer?.playbackEnd(Date.now());publish(r,{phase:r.resolvingRecovery||!r.entryReady&&!r.pendingRecovery?'thinking':'listening'})}}},onError:()=>{if(r.earlyCompleted||r.completionGate?.confirmed()){stop(r);return}if(r.parkedAudioDrain){r.parkedAudioDrain.finish(false);return}if(!r.parked)stop(r,'error','playback')}
   })
   r.player.setMuted(r.outputMuted)
   r.unbindAudioRecovery=bindNativeAudioRecovery(r.context,r.player,{
    active:()=>current()&&!r.parked&&!r.closed,
    onError:()=>{if(r.earlyCompleted||r.completionGate?.confirmed())stop(r);else stop(r,'error','playback')},
   })
   const capture=chunk=>{
    if(!current()||!r.ready||r.parked||r.resolvingRecovery||(!r.entryReady&&!r.pendingRecovery)||r.micMuted||r.socket?.readyState!==1||r.earlyCompleted||r.completionFarewellPending)return
    if(Date.now()>=r.expiresAtMs){finishProviderWindow(r);return}
    // Keep the pending answer bound to its original voiced input. A second
    // microphone turn cannot be mixed into the short final-caption wait.
    if(!r.inputGate.canProbeInterruption(r.player.playing)){if(r.presentation.micReady)publish(r,{micReady:false});return}
    // Personal ratings are intentionally not sent to the free voice provider.
    // Buttons and optional on-device speech feed the same scoped form.
    if(r.attunedRelax&&r.protocolCapture?.privateAssessmentStage?.()){
      r.turnTiming.discard();r.duplex.reset();resampler=new GeminiLivePcmResampler(r.context.sampleRate)
      return
    }
    if(captureGeneration!==r.pauseGeneration||captureSocket!==r.socket){captureGeneration=r.pauseGeneration;captureSocket=r.socket;r.duplex.reset();resampler=new GeminiLivePcmResampler(r.context.sampleRate)}
    try{
     if(r.socket.bufferedAmount>200000)throw Error()
     const samples=chunk instanceof Float32Array?chunk:new Float32Array(chunk)
     const level=geminiLiveAudioRms(samples),frameMs=samples.length/r.context.sampleRate*1000
     const echoRecent=r.player.reference.recent(r.context.currentTime)
     const blocked=!r.inputGate.canSend(performance.now())||r.player.playing||echoRecent
     const residual=blocked&&echoRecent?r.player.reference.residualLevel(samples,r.context.sampleRate,r.context.currentTime):null
     const result=(r.entryReady||r.pendingRecovery)?r.duplex.sample({samples,level,residual,frameMs,blocked,audible:r.player.playing&&!r.outputMuted,echoRecent,weakSpeech:residual!==null&&r.player.reference.weakSpeech}):{action:null,frames:blocked?[]:[{samples,level,ms:frameMs}]}
     if(result.action==='interrupt'){
      r.turnTiming.discard();r.player.reference.confirmHumanCut(r.context.currentTime)
      const prior=r.captionCapture.snapshot()
      const coachText=prior.assistant||[...r.presentation.turns].reverse().find(turn=>turn.role==='assistant')?.text||''
      // Cut all scheduled PCM and avatar speech before journal/UI/Director work.
      r.bargeFence.interrupt(r.inputGate.beginHumanInterruption(performance.now(),coachText))
      r.player.stop()
      clearTimeout(r.inputCompletionTimer);r.inputCompletionTimer=null
      if(r.pendingRecovery)clearSemanticNavigation(r)
      r.completionGate.discardInterruptedReply();r.completionTurnAudio=false
      r.turnDirector?.reset();r.reviewCapture?.reset();r.practiceCueWatchdog?.cancel();r.practicePacer?.reset()
      if(prior.assistant||prior.user)publishCaptions(r,{interrupted:true})
      r.pendingBackgroundAccent=null;r.protocolCapture?.resetBoundary({preserveQuestion:true});r.safetyGuard?.reset()
      resampler=new GeminiLivePcmResampler(r.context.sampleRate);captureHeld=false
      publish(r,{phase:'listening',micReady:true})
     }
     if(!result.frames.length){
      if(!captureHeld){captureHeld=true;resampler=new GeminiLivePcmResampler(r.context.sampleRate)}
      if(r.presentation.micReady&&!(r.pendingRecovery&&r.inputGate.phaseZeroReplyStalled(performance.now())))publish(r,{micReady:false})
      r.view?.waveRef.current?.style.setProperty('--coach-mic-level','0');return
     }
     captureHeld=false
     if(!r.presentation.micReady)publish(r,{micReady:true})
     // A raw amplitude spike is not a confirmed human interruption.
     r.view?.waveRef.current?.style.setProperty('--coach-mic-level',String(Math.min(1,level*5)))
     for(const frame of result.frames){
      const pcm=resampler.push(frame.samples)
      if(pcm.length){const alreadyVoiced=r.inputGate.userSpeech;r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)));const sentAt=performance.now();r.inputGate.noteSentFrame(frame.level,frame.ms,sentAt);
        if(r.entryReady&&!r.pendingRecovery&&!r.outputMuted){
         // Only a successfully sent frame, after existing capture/echo
         // eligibility, can close the previous numeric receipt.
         if(!alreadyVoiced&&r.turnTiming.micEligible(sentAt)){
          r.presentation.turnTiming=r.turnTiming.snapshot();r.view?.setters.turnTiming?.(r.presentation.turnTiming)
         }
         if(!alreadyVoiced&&r.inputGate.userSpeech)r.turnTiming.begin(sentAt)
         else if(r.inputGate.userSpeech&&frame.level>=r.inputGate.speechThreshold)r.turnTiming.voiced(sentAt)
        }
        if(r.pendingRecovery&&frame.level>=r.inputGate.speechThreshold)r.inputGate.notePhaseZeroProgress(performance.now());r.reviewCapture?.append(pcm,frame.level>=r.inputGate.speechThreshold);if(!alreadyVoiced&&r.inputGate.userSpeech){r.practiceCueWatchdog?.cancel();r.practiceMusic?.sync(false,Boolean(r.practicePacer?.isActive()));r.practicePacer?.cancelActive();if(r.presentation.practiceQuiet)publish(r,{practiceQuiet:false});r.pendingBackgroundAccent=null;if(r.presentation.captionIssue)publish(r,{captionIssue:false});r.turnDirector?.humanTurn()}}
     }
    }catch{stop(r,'error','buffer')}
   }
   if(await workletReady){
    try{
     if(!current())return
     r.node=new window.AudioWorkletNode(r.context,'holistic-gemini-live-capture')
     r.node.port.onmessage=e=>capture(e.data)
    }catch{r.node=null}
   }
   if(!current())return
   if(!r.node){
    r.node=r.context.createScriptProcessor(2048,1,1)
    r.node.onaudioprocess=e=>capture(new Float32Array(e.inputBuffer.getChannelData(0)))
   }
   r.sink=r.context.createGain();r.sink.gain.value=0;r.sink.connect(r.context.destination)
   r.node.connect(r.sink);r.source=r.context.createMediaStreamSource(r.stream);r.source.connect(r.node)
   step='NATIVE_TOKEN_NETWORK';r.tokenRequestStarted=true
   const entry={type:'hh_anti_stress_native_enter',accountId:r.accountId,personaId:r.personaId,locale:r.locale,courseSessionId:r.courseSessionId,scenarioReleaseId:nativeScenarioReleaseId(captureSpec),adult:true,nonpersonalOnly:true,voiceConsent:true,dialogueSkills:r.dialogueSkills,...(captureSpec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION?{dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION}:{})}
   r.ownedRelay=verified.ownerNativeRelay===true&&(program==='acquaintance'||program==='anti-stress'&&r.courseSessionId===ANTI_STRESS_MINI_SESSION_ID)
   let token
   if(r.ownedRelay){
    r.canResume=false // credential never leaves the server
    const admitted=await openOwnedNativeRelay('/api/app/my-coach/native-live-relay'+query,entry,{signal:r.abort.signal})
    if(!current()){void closeOwnedNativeRelay(admitted.socket);return}
    r.preparedRelaySocket=admitted.socket;r.socket=admitted.socket;token=admitted.token
   }else{
    const response=await fetch('/api/app/my-coach/native-live-token'+query,{
     method:'POST',credentials:'same-origin',cache:'no-store',signal:coachRequestSignal(25000,r.abort.signal),headers:{'Content-Type':'application/json',[NATIVE_NAVIGATION_HEADER]:NATIVE_SEMANTIC_NAVIGATION,[NATIVE_ASR_VOCABULARY_HEADER]:NATIVE_ASR_VOCABULARY_V1},
     body:JSON.stringify(entry)
    })
    token=await response.json().catch(()=>null)
    if(!current())return
    if(!response.ok){stop(r,'error',token?.error||'NATIVE_TOKEN_UNAVAILABLE');return}
   }
   step='NATIVE_TOKEN_INVALID'
   const now=Date.now()
   if(token?.schema!==(r.ownedRelay?'HH_OWNER_NATIVE_RELAY_V1':'HH_OWNER_NATIVE_DIRECT_V1')||token.model!=='gemini-3.1-flash-live-preview'||
      token.courseSessionId!==r.courseSessionId||token.scenarioReleaseId!==nativeScenarioReleaseId(captureSpec)||token.dialogueEdition!==(captureSpec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION?NATIVE_ATTUNED_CLARITY_EDITION:undefined)||token.sessionSeconds!==geminiOwnerPracticeWindow(program,r.courseSessionId,r.personaId,captureSpec.releaseId)||
      !Number.isSafeInteger(token.expiresAtMs)||token.expiresAtMs<=now||(token.transportSeconds!==undefined&&token.transportSeconds!==geminiOwnerTransportWindow(program,r.courseSessionId,r.personaId,captureSpec.releaseId))||token.expiresAtMs-now>(token.transportSeconds??token.sessionSeconds)*1000||
      !Number.isSafeInteger(token.connectUntilMs)||token.connectUntilMs<=now||token.connectUntilMs>=token.expiresAtMs)throw Error()
   // Both the selected persona and its approved locale voice are immutable
   // for this native session, including every resumption.
   if(token.voiceName!==lockedCoachSessionVoice(r.personaId,r.locale))throw Error()
   if(!r.ownedRelay)geminiLiveSocketUrl(token.token)
   geminiOwnerPracticeSetup(token.model,token.voiceName,r.locale,r.program,r.courseSessionId,null,token.turnDirector??null,r.personaId,token.navigationMode??null,token.transcriptionVocabularyProfile??null,token.scenarioReleaseId)
   if(token.turnDirector!==undefined){
    if(token.turnDirector!==FREE_TURN_DIRECTOR_VERSION||!freeTurnDirectorEligible(r.program,r.courseSessionId,r.personaId))throw Error()
    // Only the explicitly enabled controlled pilot reads the private history.
    // The greeting can connect while the read is in flight; unavailable history blocks practice.
    r.configureDirector=()=>{
     r.turnDirector=createFreeTurnDirector({capture:r.protocolCapture,coachId:r.personaId,practiceGate:timing=>r.livePracticeGate?.(timing)??null})
    void import('@/lib/coaching/express-live-practice-selection.mjs').then(async ({loadExpressLivePracticeMemory,createExpressLivePracticeGate})=>{
     if(!current())return
     const memory=await loadExpressLivePracticeMemory({fetcher:appFetch,accountId:r.accountId,signal:r.abort.signal,isCurrent:current})
     if(current()&&memory?.complete===true)r.livePracticeGate=createExpressLivePracticeGate({spec:r.captureSpec,capture:r.protocolCapture,memory})
    }).catch(()=>{})
    }
     if(r.pendingRecovery)r.turnDirector=createFreeTurnDirector({capture:{planHumanReply:()=>({instruction:'Wait silently for the separate application navigation decision. Do not speak or begin practice.',holdAudio:true}),verifiedContinuation:()=>null}})
     else r.configureDirector()
    }
    r.player?.setVoicePreferences(token.voicePreferences);r.token=Object.freeze(token);r.expiresAtMs=token.expiresAtMs;r.expiryMonotonic=performance.now()+Math.max(0,token.expiresAtMs-now)
    if(!token.caesarVideoGrant&&token.motionTicket&&r.personaId==='caesar')
     r.motion=createCaesarMotionSource(token.motionTicket,()=>current()&&r.ready&&r.entryReady&&!r.parked&&!r.outputMuted&&!r.earlyCompleted)
    r.ownerSimliOpeningStartedAt=performance.now();r.ownerSimliOpeningDeadline=Math.min(r.ownerSimliOpeningStartedAt+CAESAR_VIDEO_OPENING_BUDGET_MS,r.expiryMonotonic)
   
   const tick=()=>{if(current()&&!r.earlyCompleted){
    // A healthy socket can stop producing Phase 0 events while the local
    // microphone turn remains open. Do not strand the on-screen choice.
    // Never replay an unverified choice or an already audible acknowledgement.
    if(r.pendingRecovery&&r.ready&&!r.parked&&!r.resolvingRecovery&&r.socket?.readyState===1&&!r.player?.playing&&r.inputGate.phaseZeroReplyStalled(performance.now())){
     if(!r.inputGate.navigationAudioSent&&!r.phaseZeroStallRecovered&&canResumeNativePractice(r)){
      r.phaseZeroStallRecovered=true
      publish(r,{notice:r.locale==='ru'?'Gemini задерживает ответ. Восстанавливаем связь; выбор ещё не подтверждён.':'Gemini is taking too long to reply. Reconnecting; your choice is not yet confirmed.'})
      reconnect(r);return
     }
     // A slow model reply is not a WebSocket failure. Without a usable
     // handle, retain this admitted socket and accept its late final event.
     // Do not strand the original reservation by closing a healthy channel.
     if(!r.phaseZeroStallNotified){
      r.phaseZeroStallNotified=true
      publish(r,{notice:r.locale==='ru'?'Gemini задерживает ответ. Связь и сохранённая сессия остаются открытыми.':'Gemini is taking longer to reply. Your connection and saved session remain open.'})
     }
     // Keep accepting a late final event. Also let an explicit screen
     // decision supersede the stalled voice turn, without a second invite.
     if(!r.micMuted&&!r.presentation.micReady)publish(r,{micReady:true})
    }
    const pendingAccent=r.pendingBackgroundAccent
    // A delayed one-shot correction belongs only to the same unanswered
    // point. Its local evidence never enters the provider checkpoint.
    if(pendingAccent&&(r.turnDirector||!r.entryReady||r.pendingRecovery||r.inputGate.userSpeech||!r.inputGate.mayRepairQuestion()||
     pendingAccent.capture!==r.protocolCapture||pendingAccent.cursor!==r.protocolCapture?.checkpointCursor?.()||
     pendingAccent.evidence!==JSON.stringify(r.protocolCapture?.snapshot?.()?.rows?.find(row=>row.fieldId===pendingAccent.fieldId)??null)))r.pendingBackgroundAccent=null
    const now=Date.now(),monotonicNow=performance.now(),remaining=r.attemptClock.remaining(monotonicNow),clockView=nativeClockView(r,monotonicNow)
     if(nativeGoAwayReady(r,now)){reconnect(r);return}
    publish(r,clockView)
    // User navigation and a confirmed farewell already have independent
    // recovery. Include the initial invitation when no response ever arrives.
    if(r.ready&&!r.parked&&!r.resolvingRecovery&&!r.completionFarewellPending&&!r.practiceCueWatchdog?.isPending()&&r.socket?.readyState===1&&
       !r.player?.playing&&(r.entryReady||r.pendingRecovery&&!r.inputGate.userSpeech&&!r.recoveryAction)&&
       remaining>0&&now<r.expiresAtMs){
     const reason=r.inputGate.stalledReply(monotonicNow)
     if(reason){retireStalledReply(r,reason);return}
    }
     if(r.entryReady){
     const passed=clockView.elapsed
     if(r.reviewedSave&&passed-r.lastClockCheckpoint>=(token.sessionSeconds<=180?15:30)){
      r.lastClockCheckpoint=passed;r.reviewedSave.setElapsed(r.protocolCapture.snapshot(),passed)
     }
     if(r.attemptClock.exhausted(performance.now())){finishProviderWindow(r);return}
     const pacingTransportReady=!r.parked&&r.ready&&r.socket?.readyState===1&&!r.micMuted&&!r.outputMuted&&Math.min(r.expiresAtMs-now,remaining*1000)>10000
     const canRetryPractice=pacingTransportReady&&!r.inputGate.stalledAwaitInput&&r.inputGate.canSend(monotonicNow)&&!r.inputGate.userSpeech&&!r.inputGate.isReflecting()&&!r.completionGate.awaitingConfirmation()&&!r.completionFarewellPending&&!r.completionRepairPending&&(!r.inputGate.waitingForAnswer()||isDeepRestSpec(r.captureSpec)||r.attunedRelax)&&(!r.turnDirector||r.turnDirector.allowPacing())
     const practiceDelivery=r.practiceCueWatchdog?.poll(monotonicNow,canRetryPractice)
     if(practiceDelivery?.kind==='stalled'){
      // Never invent an audible reply or claim completion. The existing
      // interruption path retains the same draft for an explicit resume.
      interruptTransport(r,'provider',({ru:'Коуч не смог продолжить после паузы. Можно возобновить незавершённую сессию.',en:'The coach could not continue after the pause. The unfinished session can be resumed.',es:'El coach no pudo continuar después de la pausa. Puedes reanudar la sesión pendiente.'})[r.locale]);return
     }
     if(practiceDelivery?.kind==='retry'){
      const cue=practiceDelivery.cue
      if(r.attunedRelax&&!r.practicePacer.retryAuthorized(cue,passed,Math.min(remaining,(r.expiresAtMs-now)/1000))){r.practiceCueWatchdog.cancel();return}
      try{if(r.socket.bufferedAmount>200000)throw Error();r.turnDirector?.appTurn(cue);r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(cue));publish(r,{phase:'thinking',micReady:false})}catch{interruptTransport(r,'buffer')}
      return
     }
     // A pending practice reply owns this application turn. Human speech
     // remains interruptible; do not send unrelated automatic cues over it.
     if(r.practiceCueWatchdog?.isPending())return
     if(pacingTransportReady){
      if(!r.inputGate.stalledAwaitInput&&r.inputGate.canSend(performance.now())&&!r.inputGate.userSpeech&&!r.inputGate.isReflecting()){
       // No protocol, pacing or reminder cue competes with a delivered closure question.
       if(r.completionGate.awaitingConfirmation()||r.completionFarewellPending)return
       if(r.attunedRelax&&!r.completionRepairPending){
        // Same socket, input gate, clock and player. A checkpoint is
        // consumed only when there is capacity to deliver the next cue.
        if(r.socket.bufferedAmount>200000)return
        const boundary=r.protocolCapture.takeBoundaryCue()
        if(!boundary&&r.inputGate.questionsBlocked())return
        const timeLeft=Math.min(remaining,(r.expiresAtMs-now)/1000)
        const cue=boundary||nextAttunedRelaxCue(r.protocolCapture,r.turnDirector,now,passed,timeLeft)
        if(cue)try{
         if(r.protocolCapture.checkpointCursor()==='practice_feedback'&&r.reviewedSave&&r.reviewedSave.status().cursor!=='practice_feedback'){
          if(!r.reviewedSave.setCursor(r.protocolCapture.snapshot(),'practice_feedback',passed)){interruptTransport(r,'protocol-recovery');return}
         }
         r.turnDirector?.appTurn(cue);r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(cue))
         if(r.practicePacer.ownsCue(cue))r.practiceCueWatchdog?.arm(cue,performance.now())
         publish(r,{matchedStageId:r.protocolCapture.dialogueStageId(),phase:'thinking',micReady:false})
        }catch{interruptTransport(r)}
        return
       }
       const verified=r.turnDirector?.nextContinuation({elapsedSeconds:passed,remainingSeconds:Math.min(remaining,(r.expiresAtMs-now)/1000)})
       const correction=r.inputGate.mayRepairQuestion()&&!verified?r.protocolCapture?.nextCorrection?.():null
       // Ordinary replies belong to Gemini. Only explicit review and
       // separately consented practice pacing open application turns.
       const nextAccent=!r.turnDirector?nativeBackgroundAccent(correction):null
       if(correction)r.pendingBackgroundAccent=null
       if(nextAccent?.text&&nextAccent.text!==r.lastBackgroundAccent)r.pendingBackgroundAccent={...nextAccent,capture:r.protocolCapture,cursor:r.protocolCapture?.checkpointCursor?.(),evidence:JSON.stringify(r.protocolCapture?.snapshot?.()?.rows?.find(row=>row.fieldId===nextAccent.fieldId)??null)}
       const accent=nextAccent?.explicitReview?nextAccent:r.pendingBackgroundAccent
       const requiredCorrection=(r.turnDirector||accent?.explicitReview)?correction:null
       const completionRepair=r.completionRepairPending?{realtimeInput:{text:'[APPLICATION CLOSURE CHECK — NOT HUMAN SPEECH OR CONSENT] Do not end or restart the session. The client has not confirmed readiness to finish. Respond to their actual feedback; if the guided practice is still active, continue gently without rushing. Otherwise ask the mandatory readiness-to-finish question exactly once and wait. Do not read this event aloud.'}}:null
       const pacing=!completionRepair&&!verified&&!requiredCorrection&&(!r.inputGate.waitingForAnswer()||isDeepRestSpec(r.captureSpec)&&r.practicePacer?.isActive())&&(!r.turnDirector||r.turnDirector.allowPacing())?r.practicePacer?.nextCue(now,passed,Math.min(remaining,(r.expiresAtMs-now)/1000)):null
       const cue=completionRepair||verified||requiredCorrection||pacing||(r.turnDirector?r.inputGate.nextQuestionReminder(performance.now()):null)
       if(completionRepair){r.completionRepairPending=false;r.completionRepairSent=true}
       // Optional guidance never marks the mic busy or opens a model turn.
       // nextCorrection consumes its one allowed repair; retain that accent
       // through temporary traffic, partial noise or a competing app cue.
       if(!cue&&accent?.text&&r.inputGate.voicedMs===0&&r.socket.bufferedAmount<=200000&&r.lastBackgroundAccent!==accent.text){
        try{r.socket.send(JSON.stringify(geminiLiveDirectorMessage(accent.text)));r.lastBackgroundAccent=accent.text;r.pendingBackgroundAccent=null}catch{}
       }
       if(cue)try{if(r.socket.bufferedAmount>200000)throw Error();r.turnDirector?.appTurn(cue);r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(cue));if(cue===pacing)r.practiceCueWatchdog?.arm(cue,performance.now());r.protocolCapture?.noteApplicationCue?.(cue);publish(r,{...(cue===pacing?{phase:'thinking',micReady:false}:{}),matchedStageId:r.protocolCapture?.dialogueStageId?.()||r.protocolCapture?.stageId()||null})}catch{stop(r,'error','buffer')}
      }
     }else if(!r.parked||!r.practiceHoldSocket)r.practicePacer?.reset()
    }
   }}
   tick();r.interval=setInterval(tick,1000)
   r.timer=setTimeout(()=>finishProviderWindow(r),Math.max(1,r.expiresAtMs-now))
   connect(r)
  }catch{stop(r,'error',step)}
 }
 function chooseRecoveryManually(e,action){
  if(!e.nativeEvent.isTrusted||!choice)return
  const r=active.current
  if(r?.pendingRecovery){
   if(r.ready&&!r.parked&&!r.resolvingRecovery&&!r.player?.playing&&!r.recoveryAction&&
      r.inputGate.phaseZeroReplyStalled(performance.now())){
    clearSemanticNavigation(r);r.turnDirector?.reset();r.bargeFence.reset()
    r.inputGate.finishCoachTurn();r.captionCapture.reset()
   }
   if(r.ready&&!r.parked&&r.inputGate.canSend(performance.now())&&!r.inputGate.userSpeech)void r.resolveRecovery(action,'manual')
   return
  }
  if(!ongoing)void start(true,choice.courseSessionId,{...choice,action})
 }
 function cancelSessionTypeSwitch(){
  if(endBusyRef.current)return
  deferredSessionSwitchRef.current=null
  setSessionSwitchRetry(null);setReviewPrompt('');setEndError(false)
 }
 function reviewBeforeLeave(requireSaved=false,sessionHref=null){
  const block=nativeProtocolNavigationBlock(sampleProtocol,accountId,protocolReviewRef.current?.getState(),{requireSaved})
  if(!block)return false
  setEndActionsOpen(false);setProtocolOpen(true)
  if(sessionHref&&block==='review'){
   // Resume only after the exact captured answers are explicitly reviewed.
   deferredSessionSwitchRef.current={href:sessionHref,view:viewRef.current,sessionId:sampleProtocol.id,accountId}
   setReviewPrompt(({ru:'Подтвердите или пропустите распознанные ответы. После сохранения откроется выбранная сессия.',en:'Confirm or skip the captured answers. The selected session will open after saving.',es:'Confirma u omite las respuestas capturadas. La sesión elegida se abrirá después de guardar.'})[locale])
   showNativeChat(true)
   return true
  }
  setReviewPrompt(block==='review'?(ru?'Перед выходом или новой сессией подтвердите распознанные ответы либо явно пропустите их. Затем повторите действие.':'Before leaving or starting another session, confirm the captured answers or explicitly skip them. Then repeat your action.'):(ru?'Дождитесь подтверждения сохранения ответов или повторите сохранение.':'Wait for the answers to be saved or retry the save.'))
  setChatOpen(false)
  return true
 }
 function backFromNative(){
  if(deferredSessionSwitchRef.current)cancelSessionTypeSwitch()
  if(!active.current&&reviewBeforeLeave(true))return
  onBack?.()
 }
 useEffect(()=>{if(running)setSessionSwitchRetry(null)},[running])
 function requestSessionTypeSwitch(target){
  if(!target?.href||endBusyRef.current||switchOpen||pendingCoachSwitchRef.current||pendingSessionSwitchRef.current||deferredSessionSwitchRef.current)return false
  const r=active.current
  if(r&&(r!==nativeWindow||r.closed||r.view!==viewRef.current))return false
  if(!r&&ongoing)return false
  setSessionSwitchRetry(target)
  setEndActionsOpen(false)
  if(r){
   // Changing type is not completion consent. Stop the exact current window only after confirmation.
   pendingSessionSwitchRef.current=target
   stop(r,'ended',null,null,false,true)
  }else void chooseEndAction('session-type',target.href)
  return true
 }
 async function chooseEndAction(action,targetHref=null){
  if(endBusyRef.current)return
  if(action==='switch'&&phase==='paused'){
   const r=active.current
   if(!r||r!==nativeWindow||r.closed||!r.parked||pendingCoachSwitchRef.current)return
   // Retire this exact paused transport, without treating a coach change as
   // confirmation of course completion. Review the fresh snapshot next render.
   pendingCoachSwitchRef.current=true
   stop(r,'ended',null,null,false,true)
   return
  }
  // An interrupted connection already stopped locally. Leaving this view is
  // not completion consent and cannot release an uncertain provider reserve.
  const leavingInterrupted=phase==='error'&&!active.current&&(action==='switch'||action==='exit')
  if(phase!=='ended'&&action!=='session-type'&&!leavingInterrupted)return
  if(action==='session-type'&&active.current)return
  if(action==='results'){
   setEndActionsOpen(false);setProtocolOpen(true)
   showNativeChat(true);return
  }
  const lang=['en','ru','es'].includes(locale)?locale:'en'
  const expressPracticeHref=phase==='ended'&&mini&&spec?.protocolCourseId==='express-relax'&&spec.coachId===personaId?expressRelaxPracticeCourseHref(lang,personaId):null
  const href=action==='session-type'?(typeof targetHref==='string'&&targetHref.startsWith('/'+lang+'/')?targetHref:null):action==='chat'?(accountId&&coachSessionHref(lang,personaId)&&sampleProtocol?.id?coachSessionHref(lang,personaId)+'&entry=written-chat':null):action==='next-lesson'?(nextLessonCoachId?expressRelaxCompletionTarget(lang,nextLessonCoachId,spec.releaseId)?.href:null):action==='exercises'?expressPracticeHref:action==='cabinet'?(nextLessonCoachId?'/'+lang+'/app/portrait':null):{switch:'/'+lang+'/my-coach',daybook:expressPracticeHref?(nextLessonCoachId?'/'+lang+'/app/daybook?program=express-relax&view=reports':expressPracticeHref):'/'+lang+'/app/daybook',exit:'/'+lang}[action]
  if(!href)return
  if(action!=='session-type')cancelSessionTypeSwitch()
  if(reviewBeforeLeave(false,action==='session-type'?href:null))return
  setReviewPrompt('')
  endBusyRef.current=true;setEndSaving(true);setEndError(false)
  const currentView=viewRef.current
  try{
   if(!await flushNativeReviewedScope(accountId,spec))throw Error('NATIVE_END_SAVE_UNCONFIRMED')
   const pendingRaw=await Promise.all([...pendingDraftWriters].filter(task=>task.accountId===accountId&&task.writer.matches(spec,sampleProtocol?.id)).map(flushPendingDraftWriter))
   if(pendingRaw.some(saved=>!saved))throw Error('NATIVE_DRAFT_RECOVERY_PENDING')
   const raw=await recoverNativeDraftOutbox({fetcher:appFetch,accountId,selection:spec,sessionId:sampleProtocol?.id})
   if(raw.blocked.length)throw Error('NATIVE_DRAFT_RECOVERY_PENDING')
   // Keep this document alive until the bounded server close handshake finishes.
   if(currentView?.relayClosing)await currentView.relayClosing
   if(viewRef.current===currentView&&!active.current){if(action==='session-type'){deferredSessionSwitchRef.current=null;setSessionSwitchRetry(null)}window.location.assign(href)}
  }catch{if(viewRef.current===currentView)setEndError(true)}finally{if(viewRef.current===currentView){endBusyRef.current=false;setEndSaving(false)}}
 }
 // Stop publishes the final snapshot and clears active.current synchronously.
 // Only the committed render may use the existing review/save/navigation path.
 useEffect(()=>{
  if(phase!=='ended'||active.current)return
  if(pendingSessionSwitchRef.current){
   const target=pendingSessionSwitchRef.current;pendingSessionSwitchRef.current=null
   setEndActionsOpen(false)
   void chooseEndAction('session-type',target.href)
   return
  }
  if(!pendingCoachSwitchRef.current)return
  pendingCoachSwitchRef.current=false
  void chooseEndAction('switch')
 })
 // Status is owned by the review panel's controller, so its committed change
 // (not a timeout or guessed completion) wakes the parent navigation.
 useEffect(()=>{
  const deferred=deferredSessionSwitchRef.current
  if(!deferred||endBusyRef.current||active.current||ongoing)return
  if(deferred.view!==viewRef.current||deferred.accountId!==accountId||deferred.sessionId!==sampleProtocol?.id){
   cancelSessionTypeSwitch();return
  }
  if(nativeProtocolNavigationBlock(sampleProtocol,accountId,protocolReviewRef.current?.getState()))return
  deferredSessionSwitchRef.current=null
  void chooseEndAction('session-type',deferred.href)
 },[reviewRevision,reviewPrompt,sampleProtocol,accountId,ongoing])
 useImperativeHandle(ref,()=>({start:(trusted,playback)=>void (playback?start(trusted,topic,null,true,false,playback):start(trusted,topic,null,true))}))
 if(!t||!ids||!spec)return null
 const unavailable=Boolean(capability&&!available&&!ongoing)
 const previous=progress?.sessions?.some(s=>s.elapsedSeconds>0)
 const seconds=geminiOwnerPracticeWindow(program,topic,personaId,spec?.releaseId)
 const stageRail=nativeRehearsalStageRail(spec,sampleProtocol,matchedStageId,program==='anti-stress'?elapsed:null)
 // Present observed dialogue progress without changing protocol evidence or completion.
 const observedStage=stageRail.blockedByProtocol&&Number.isInteger(stageRail.observedPosition)&&
  stageRail.observedPosition>stageRail.position&&stageRail.observedPosition<=stageRail.rows.length?stageRail.observedPosition:stageRail.position
 const observedDescription=stageRail.rows[observedStage-1]?.label||stageRail.description
 const observedRows=observedStage===stageRail.position?stageRail.rows:
  stageRail.rows.map((row,index)=>({...row,active:index+1===observedStage}))
 const sessionName=mini||program==='acquaintance'?title:t.topics[program]?.[ids.indexOf(topic)]||title
 const recoveryPreview=choice?.preview??null
  const previousPreview=recoveryPreview?{...recoveryPreview,remaining:choice.remaining}:(previousProtocol?.accountId===accountId&&previousProtocol.personaId===personaId&&previousProtocol.locale===locale&&previousProtocol.program===program&&previousProtocol.courseSessionId===topic?previousProtocol.preview:null)
 const selecting=Boolean(recoveryPreview&&navigationElapsed!==null)
 const displayElapsed=selecting?navigationElapsed:elapsed
 const minuteRuler=coachMinuteRuler(displayElapsed,seconds)
 const entryClockLabel=({ru:'Вход',en:'Entry',es:'Inicio'})[locale]||'Entry'
 const entryMinutesLabel=({ru:'Минуты диалога при входе',en:'Entry dialogue minutes',es:'Minutos de diálogo de inicio'})[locale]||'Entry dialogue minutes'
 const timerText=selecting?entryClockLabel+' · '+clock(displayElapsed):clock(remaining??seconds)
 const protocolLabel=recoveryPreview?(ru?'Предыдущий протокол':'Previous protocol')+' · '+recoveryPreview.rows.length+'/'+recoveryPreview.fields.length:(mini?(ru?'Протокол релакса':'Relax protocol'):(ru?'Учебный протокол':'Practice protocol'))+' · '+stageRail.recorded+'/'+stageRail.total
 const stageTitle=recoveryPreview?(ru?'Проверка сессии':'Session entry')+' · '+sessionName:(ru?'Шаг ':'Step ')+observedStage+(ru?' из ':' of ')+stageRail.rows.length+' · '+sessionName
 // The native voice surface uses the same silent, approved reaction director as the other dialogue surface.
 // Use local, already-filtered caption cues only; never couple decorative video to audio or send cues to a provider.
 const lastTurn=turns[turns.length-1]
 // An unfinished bubble must not bring an older reaction back into scope.
 const latestClient=[...turns].reverse().find(turn=>turn.role==='user')
 const lastUserTurn=latestClient?.pending?'':latestClient?.text||''
 const clientText=drafts.user||((phase==='speaking'||phase==='thinking'||lastTurn?.role==='user')?lastUserTurn:'')
 const coachText=drafts.assistant||(phase==='speaking'&&lastTurn?.role==='assistant'?lastTurn.text:'')
 const reactionIntent=coachReactionIntent({phase,paused,opening:phase==='speaking'&&!turns.length,
  micActive:phase==='listening'&&!micMuted&&Boolean(drafts.user),clientText,coachText,
  coachScene:phase==='speaking'?(active.current?.turnDirector?.activeScene()||selectCoachVisualScene({phase,text:coachText})):selectCoachVisualScene({phase,text:coachText}),turnKey:turns.filter(turn=>turn.role==='user').length})
 const chatCopy=({ru:{myCoach:'Мой коуч',voice:'К голосовому управлению',written:'Продолжить в чате',saveError:'Не удалось сохранить. Откройте протокол.'},en:{myCoach:'My Coach',voice:'Back to voice controls',written:'Continue in written chat',saveError:'Save not confirmed. Open the protocol.'},es:{myCoach:'Mi coach',voice:'Volver a los controles de voz',written:'Continuar en el chat escrito',saveError:'Guardado sin confirmar. Abre el protocolo.'}})[locale]||{myCoach:'My Coach',voice:'Back to voice controls',written:'Continue in written chat',saveError:'Save not confirmed. Open the protocol.'}
 const openNativeChat=()=>showNativeChat()
 const ratingReturnRef=useRef(null)
 const returnToPortrait=focusRating=>{
  if(endBusyRef.current)return
  if(deferredSessionSwitchRef.current)cancelSessionTypeSwitch()
  cancelAnimationFrame(chatFrame.current)
  setChatOpen(false)
  chatFrame.current=requestAnimationFrame(()=>{
   const wave=waveRef.current
   const rating=focusRating===true?ratingReturnRef.current:null
   const focusTarget=rating||wave?.querySelector('[data-coach-dock-chat]')
   focusTarget?.focus({preventScroll:true})
  })
 }
 // Next-window availability must not cover the completed call's actions or
 // an explicit protocol review. Actual admission and wait state stay intact.
 const firstScreenHint=deferredSessionSwitchRef.current&&reviewPrompt?'review':switchOpen&&!ongoing?'switch':
  reviewPrompt?'review':sessionSwitchRetry&&!ongoing?'retry':
  !ongoing&&!(phase==='ended'&&endActionsOpen)&&(unavailable||checkingWindow||waitSeconds>0||notice===safeError(t,'NATIVE_TOKEN_BUSY'))?'window':
  choice?'choice':null
 const recoveryPresentation=choice?nativeResumeChoicePresentation({requiresEditionChoice:choice.requiresEditionChoice,phase,micReady,micMuted,outputMuted,stalled:active.current?.phaseZeroStallNotified===true}):null
 const hintCopy=({
  ru:{title:{switch:'Переход к другому коучу',window:nextVoiceLabel,review:'Проверка протокола',retry:'Переход к другой сессии',choice:'Выбор сессии'},switch:'Предыдущий разговор ещё открыт. Завершите его, чтобы начать новый.',end:'Завершить предыдущий разговор',back:'К выбору сессий',checking:'Проверяем доступность…',check:'Проверить доступность',saving:'Сохраняем текущую сессию…',retryNote:'Сохраните или подтвердите ответы, затем повторите переход.',retry:'Повторить переход',voice:'Можно ответить голосом.',waiting:'Коуч подготовит голосовой вопрос.',edition:'Выберите версию сессии.',manual:'Голосовой выбор сейчас недоступен.',paused:'Разговор на паузе.',muted:'Для голосового ответа включите звук и микрофон.',stalled:'Ответ задерживается. Можно выбрать вручную.',options:'Выбрать на экране'},
  en:{title:{switch:'Switch coaches',window:nextVoiceLabel,review:'Review protocol',retry:'Switch sessions',choice:'Session choice'},switch:'The previous call is still open. End it to start a new one.',end:'End previous conversation',back:'Back to sessions',checking:'Checking availability…',check:'Check availability',saving:'Saving the current session…',retryNote:'Save or review the current answers, then retry switching.',retry:'Retry switching',voice:'You can answer by voice.',waiting:'Preparing the spoken question.',edition:'Choose the session edition.',manual:'Voice choice is currently unavailable.',paused:'The conversation is paused.',muted:'Turn on sound and microphone to answer by voice.',stalled:'The reply is delayed. You can choose manually.',options:'Choose on screen'},
  es:{title:{switch:'Cambiar de coach',window:nextVoiceLabel,review:'Revisar el protocolo',retry:'Cambiar de sesión',choice:'Elección de sesión'},switch:'La llamada anterior sigue abierta. Finalízala para comenzar otra.',end:'Finalizar la conversación anterior',back:'Volver a las sesiones',checking:'Comprobando disponibilidad…',check:'Comprobar disponibilidad',saving:'Guardando la sesión actual…',retryNote:'Guarda o revisa las respuestas y vuelve a intentar el cambio.',retry:'Reintentar el cambio',voice:'Puedes responder por voz.',waiting:'Preparando la pregunta por voz.',edition:'Elige la versión de la sesión.',manual:'La opción por voz no está disponible ahora.',paused:'La conversación está en pausa.',muted:'Activa el sonido y el micrófono para responder por voz.',stalled:'La respuesta se retrasa. Puedes elegir manualmente.',options:'Elegir en pantalla'}
 })[locale]
 const attunedLiveRating=Boolean(liveRating&&assessment&&isAttunedRelaxRatingRelease(spec?.releaseId))
 const renderLiveRating=(surface,liveCompact)=>liveRating?<ExpressRelaxTension key={accountId+':'+sampleProtocol.id+'-rating-'+(assessment?.sequence??0)+'-'+surface}
   spec={spec} snapshot={sampleProtocol} accountId={accountId} liveCompact={liveCompact}
   beforeOpen={liveRating==='before'} afterOpen={liveRating==='after'} finished={false}
   assessment={assessment} isAssessmentCurrent={isAssessmentCurrent} onAssessmentDecision={recordPrivateAssessment} localVoiceReady={!assessment?.skipOnly&&phase==='listening'&&!active.current?.player?.playing}/>:null
 const renderChatTurn=(role,text,key,pending=false)=><div key={key} className={styles.nativeChatRow} data-native-chat-role={role} data-native-chat-pending={pending?'true':undefined}>
  {role==='assistant'&&<span className={styles.nativeChatAvatar}><CoachChatPortrait key={personaId} coachId={personaId}/></span>}
  <div data-native-chat-bubble><strong>{role==='user'?t.you:name}</strong><p>{text}</p></div>
 </div>
 return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program} data-native-session-topic={topic} data-owner-direct-audio="true" data-coach-call-dock-restored data-native-immersive-call data-caesar-opening-result={active.current?.ownerSimliOpeningResult} data-caesar-opening-ms={active.current?.ownerSimliOpeningMs}>
  <CoachCallPortrait locale={locale} personaId={personaId} name={name} sessionName={sessionName} seconds={seconds} unit={unit}
   expanded={expanded} setExpanded={setExpanded} portraitVisible={portraitVisible} setPortraitVisible={setPortraitVisible}
   onBack={onBack?backFromNative:null} openNativeChat={openNativeChat} swipeTranscript chatOpen={chatOpen} waveRef={waveRef}
   showLiveVideo={showLiveVideo} hideVideo={controls.hideVideo}
   hangupDisabled={!ongoing&&!switchOpen} onHangup={()=>{if(active.current)stop(active.current);else if(switchOpen)endPrevious()}}
   hangupLabel={switchOpen&&!ongoing?(ru?'Завершить предыдущий разговор':'End previous conversation'):t.stop}
   wideStatus={!firstScreenHint&&(attunedLiveRating||notice||paused||unavailable||phase==='thinking'||phase==='ended')}
   media={dionVideoStyle=><>
   {portraitVisible?showLiveVideo?null:<MyCoachMotionMedia personaId={personaId} phase={phase==='speaking'||phase==='listening'||phase==='thinking'?phase:'idle'} reactionIntent={reactionIntent} context="session" dionVideoStyle={dionVideoStyle}/>:<div className={styles.nativePortraitOff}><VideoOff size={36} aria-hidden="true"/><span>{controls.video}</span></div>}
   {personaId==='caesar'&&process.env.NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT==='true'&&<div ref={setOwnerSimliPortrait} style={{position:'absolute',inset:0,zIndex:0,pointerEvents:'none'}}/>}
   {motionActive&&<CaesarMotionPortrait source={caesarRun.motion} locale={locale} onLive={setMotionLive}/>}
   {caesarBound&&<CaesarVideoLayer ref={caesarVideo} available requested locale={locale} identity={accountId+'|'+caesarRun.videoProtocolId} onState={next=>{setCaesarState(next);if(['ended','failed','unavailable','unconfirmed'].includes(next))setCaesarChoice(null)}} onCancel={()=>setCaesarChoice(null)}/>}
   {caesarEligible&&portraitVisible&&!caesarBound&&<button type="button" style={{position:'absolute',right:12,top:76,zIndex:3,pointerEvents:'auto',minHeight:44,padding:'8px 12px',borderRadius:24,background:'#06563d',color:'white'}} data-native-caesar-video-entry onClick={()=>void requestCaesarVideo()}>{({ru:'Включить живое видео',en:'Enable live video',es:'Activar vídeo en directo'})[locale]||'Enable live video'}</button>}
  {caesarNotice&&<p role="status">{caesarNotice}</p>}
    {ownerSimliUnavailable&&!caesarEligible&&!motionActive&&<small role="status" data-caesar-video-status="voice-only" style={{position:'absolute',top:66,left:12,right:12,zIndex:2,color:'white',textShadow:'0 1px 4px #000',fontSize:12}}>{active.current?.ownerSimliOpeningResult==='timeout'?({ru:'Видео не успело подключиться · продолжаем голосом',en:'Video did not become ready · continuing with voice',es:'El vídeo no está listo · seguimos con voz'})[locale]:({ru:'Только голос · живое видео недоступно для этого режима.',en:'Voice only · live video is unavailable for this session mode.',es:'Solo voz · vídeo en directo no disponible en este modo.'})[locale]||'Voice only · live video unavailable.'}</small>}
   </>}
   picker={<NativeSessionTypePicker key={accountId+'|'+personaId+'|'+locale+'|'+program+'|'+topic} locale={locale} personaId={personaId} currentName={sessionName} currentId={mini?'express-relax':null} live={phase==='listening'||phase==='speaking'} badgeClass={styles.nativeHeroBadge} disabled={endSaving||switchOpen||Boolean(pendingSessionSwitchRef.current)} onConfirm={requestSessionTypeSwitch}/>}
   timer={phase!=='ended'&&<time className={styles.nativePortraitStatus} role="timer" data-coach-clock-mode={selecting?'entry':'practice'}>{timerText}</time>}
   microphone={<button type="button" className={styles.nativeCallMic} disabled={attunedLiveRating||endSaving||Boolean(pendingSessionSwitchRef.current)||(running?!['listening','speaking'].includes(phase):!paused&&(skillPreference.status==='loading'||skillPreference.status==='error'||skillPreference.busy||capability?.available===false||checkingWindow||waitSeconds>0&&!switchOpen))} aria-label={attunedLiveRating?(ru?'Оценка напряжения вводится отдельно':'Tension rating uses separate controls'):paused?continueLabel:running?(micMuted?controls.unmute:controls.mute):t.start} aria-pressed={running&&!micMuted} onClick={e=>running?toggleMic():void start(e.nativeEvent.isTrusted)} data-coach-microphone-icon>{phase==='connecting'||phase==='reconnecting'?<LoaderCircle size={27}/>:running?(micMuted?<MicOff size={28}/>:<Mic size={28}/>):<Play size={26} fill="currentColor"/>}</button>}
   status={firstScreenHint&&phase!=='ended'?null:<div className={styles.nativeCallStatus}><p className={styles.nativeCallStatus} role="status">{notice||(phase==='ended'?t.ended:attunedLiveRating?(ru?'Выберите 0–10 на экране или «Пропустить».':'Choose 0–10 on screen or tap Skip.'):(paused?pausedLabel:unavailable?safeError(t,capability.reason):micMuted?controls.muted:phase==='idle'?t.start:listeningLabel||t.ended))}</p>
    {!chatOpen&&!endActionsOpen&&(phase==='ended'||phase==='error'||paused)&&<button type="button" data-native-reopen-end-actions className={styles.nativeCallBack} style={{margin:'6px auto 0'}} disabled={endSaving} onClick={()=>setEndActionsOpen(true)}>{({ru:'Дальнейшие действия',en:'Next actions',es:'Siguientes acciones'})[locale]||'Next actions'}</button>}
   </div>}
  >
   {firstScreenHint&&<section className={styles.phaseZeroHints} data-coach-first-screen-suggestions
    data-native-resume-choice={firstScreenHint==='choice'?true:undefined} data-express-resume-choice={firstScreenHint==='choice'&&mini?true:undefined}
    data-native-session-switch={firstScreenHint==='switch'?true:undefined}
    data-native-voice-window={firstScreenHint==='window'?true:undefined}
    data-native-session-type-switch-pending={firstScreenHint==='retry'?true:undefined}
    data-native-review-before-leave={firstScreenHint==='review'?true:undefined}
    aria-label={hintCopy.title[firstScreenHint]}>
    {firstScreenHint==='switch'?<>
     <p role="status">{hintCopy.switch}</p>
     <button type="button" data-native-end-previous onClick={endPrevious}>{hintCopy.end}</button>
     {onBack&&<button type="button" onClick={backFromNative}>{hintCopy.back}</button>}
    </>:firstScreenHint==='window'?<>
     <p role="status">{checkingWindow?hintCopy.checking:waitSeconds>0?<>{waitLabel} <time>{clock(waitSeconds)}</time></>:unavailable?safeError(t,capability.reason):safeError(t,'NATIVE_TOKEN_BUSY')}</p>
     <button type="button" disabled={checkingWindow} data-native-voice-window-check onClick={refreshWindow}>{hintCopy.check}</button>
    </>:firstScreenHint==='review'?<>
     <p role="status">{reviewPrompt}</p>
     <button type="button" onClick={reviewPausedProtocol}>{({ru:'Открыть протокол',en:'Open protocol',es:'Abrir el protocolo'})[locale]}</button>
    </>:firstScreenHint==='retry'?<>
     <p role="status">{sessionSwitchRetry.title}. {endSaving?hintCopy.saving:hintCopy.retryNote}</p>
     {!endSaving&&<button type="button" onClick={()=>requestSessionTypeSwitch(sessionSwitchRetry)}>{hintCopy.retry}</button>}
    </>:<>
     <p role="status" data-native-entry-awaiting-choice>{hintCopy[recoveryPresentation.hint]}</p>
     <details key={choice.id+'|'+choice.revision+'|'+recoveryPresentation.manualOpen} className={styles.phaseZeroManualChoice} data-native-manual-resume-choice open={recoveryPresentation.manualOpen}>
      <summary>{hintCopy.options}</summary>
      <div>
       <button type="button" data-express-resume-continue disabled={choice.remaining===0||ongoing&&!micReady} onClick={e=>chooseRecoveryManually(e,'continue')}>{ru?'Продолжить':locale==='es'?'Continuar':'Continue'}</button>
       <button type="button" data-express-resume-restart disabled={ongoing&&!micReady} onClick={e=>chooseRecoveryManually(e,'restart')}>{ru?'Начать заново':locale==='es'?'Empezar de nuevo':'Start over'}</button>
      </div>
     </details>
    </>}
   </section>}
   {liveRating&&!chatOpen&&<div className={styles.nativePortraitRating} ref={ratingReturnRef} data-native-rating-return-target tabIndex={-1}>{renderLiveRating('portrait',true)}</div>}
  </CoachCallPortrait>
  {!expanded&&!chatOpen&&<section className={`${dialogue.liveTranscript} ${styles.nativeInlineTranscript}`} data-native-inline-current-transcript aria-label={t.transcript}>
   <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
    <strong>{t.transcript}</strong>
    <button type="button" className={styles.nativeCallBack} onClick={openNativeChat}>{({ru:'Открыть чат',en:'Open chat',es:'Abrir chat'})[locale]||'Open chat'}</button>
   </header>
   <div ref={inlineChatRef} className={`${dialogue.transcriptFeed} ${styles.nativePracticeFeed}`} role="log" aria-live="polite" aria-relevant="additions text" onScroll={event=>{
    const feed=event.currentTarget
    inlineChatFollowsLatest.current=feed.scrollHeight-feed.clientHeight-feed.scrollTop<48
   }}>
    {turns.map((turn,i)=><div key={i} className={turn.role==='user'?dialogue.transcriptUser:dialogue.transcriptCoach} data-native-chat-pending={turn.pending?'true':undefined}><strong>{turn.role==='user'?t.you:name}</strong><p>{turn.text}</p></div>)}
    {drafts.user&&<div className={dialogue.transcriptInterim} data-native-chat-pending="true"><strong>{t.you}</strong><p>{drafts.user}</p></div>}
    {drafts.assistant&&<div className={dialogue.transcriptCoach} data-native-chat-pending="true"><strong>{name}</strong><p>{drafts.assistant}</p></div>}
    {!turns.length&&!drafts.user&&!drafts.assistant&&<p>{t.empty}</p>}
   </div>
  </section>}
   {chatOpen&&createPortal(<dialog ref={chatScreenRef} className={styles.nativeChatScreen} data-native-chat-screen aria-label={t.transcript}
   lang={locale} onCancel={event=>{event.preventDefault();event.stopPropagation();returnToPortrait()}}>
   <header className={styles.nativeChatHeader}>
    <button type="button" className={styles.nativeChatBack} data-native-chat-back onClick={returnToPortrait} aria-label={chatCopy.voice}><ArrowLeft size={22} aria-hidden="true"/></button>
    <span className={styles.nativeChatAvatar}><CoachChatPortrait key={personaId} coachId={personaId}/></span>
    <div><h2>{name}</h2><p>{chatCopy.myCoach}</p></div>
    {liveRating?<button type="button" className={styles.nativeChatRatingAction} data-native-chat-rate onClick={()=>returnToPortrait(true)}
     aria-label={ru?'Открыть оценку напряжения от 0 до 10':locale==='es'?'Abrir valoración de tensión de 0 a 10':'Open the 0 to 10 tension rating'}>0–10</button>:
     running&&<span className={styles.nativeChatStatus}>{micMuted?controls.muted:listeningLabel}</span>}
   </header>
   {liveRating&&<div className={styles.nativeChatPrivateRating}>{renderLiveRating('chat',true)}</div>}
  <div ref={chatBodyRef} className={styles.nativeChatBody} data-native-chat-scroll onScroll={event=>{
   const body=event.currentTarget
   chatFollowsLatest.current=body.scrollHeight-body.clientHeight-body.scrollTop<48
  }}>
  {(turnTiming.length>0||turnAccounting?.attempted>0)&&<details className={styles.nativeSessionProgress} data-native-turn-timing aria-label={ru?'Локальные замеры задержки':'Local voice timing'}>
   <summary>{ru?'Диагностика задержки ответа':'Reply timing diagnostics'}</summary>
   <small>{ru?'Локальные замеры, мс. Время только для завершённых реплик; планирование звука не измеряет динамик.':'Local timings, ms. Timings cover completed turns only; scheduling does not prove audible output.'}</small>
   {turnAccounting?.attempted>0&&<div data-native-turn-accounting>
    <small>{ru?'Локально допущенные начала речи, не подтверждённые слова. Незавершённые попытки не исключены.':'Locally admitted speech onsets, not verified words. Incomplete attempts remain counted.'}</small>
    {[
     ['attempted',ru?'Попытки':'Attempts'],
     ['finalAsr',ru?'Финальный ASR':'Final ASR'],
     ['providerAudio',ru?'Звук от модели':'Provider audio'],
     ['playbackScheduled',ru?'Звук запланирован':'Playback scheduled'],
     ['providerCompleted',ru?'Модель завершила ответ':'Provider completed'],
     ['micReopened',ru?'Микрофон снова доступен':'Microphone reopened'],
     ['retired',ru?'Прерванные / незавершённые':'Retired / incomplete'],
     ['pending',ru?'В процессе':'In progress']
    ].map(([key,label])=><div key={key}><span>{label}</span><strong>{turnAccounting[key]}</strong></div>)}
   </div>}
   {turnTiming.map((row,index)=><div key={index} data-native-turn-timing-row>
    <strong>{ru?'Реплика':'Turn'} {index+1}</strong>
    {[
     ['voiceToFinalAsrMs',ru?'Речь → финальное распознавание':'Speech → final ASR'],
     ['voiceToProviderAudioMs',ru?'Речь → звук от модели':'Speech → provider audio'],
     ['providerAudioToGateMs',ru?'Модель → допуск звука':'Provider → released audio'],
     ['gateToPlaybackMs',ru?'Допуск звука → план воспроизведения':'Released audio → playback scheduling'],
     ['voiceToPlaybackMs',ru?'Речь → план воспроизведения':'Speech → playback scheduling'],
     ['playbackToMicMs',ru?'Конец звука → микрофон':'Playback end → microphone'],
     ['providerCompleteToMicMs',ru?'Конец ответа модели → микрофон':'Provider end → microphone']
    ].map(([key,label])=><div key={key}><span>{label}</span><strong>{row[key]??'—'}</strong></div>)}
   </div>)}
  </details>}
  {ownerSimliReceipt&&personaId==='caesar'&&mini&&<details className={styles.nativeSessionProgress} data-caesar-media-receipt>
   <summary>{ru?'Диагностика видео · Simli':'Video diagnostics · Simli'}</summary>
   <div className={styles.nativeProgressDetails}>
    <small>{ru?'Локальные замеры от начала подключения. Сигнал речи Simli — не измерение движения губ.':'Local timings from connection start. Simli speech signal is not a measurement of lip movement.'}</small>
    <div><strong>{ru?'Состояние':'State'}</strong><span>{({connecting:ru?'Подключение':'Connecting',live:ru?'Кадры получены':'Frames received',stopped:ru?'Остановлено локально':'Stopped locally',failed:ru?'Ошибка':'Failed'})[ownerSimliReceipt.status]}</span></div>
    {[[ 'sdk','SDK'],['token',ru?'Токен':'Token'],['transport','WebRTC'],['frame',ru?'Живые кадры':'Live frames'],['geminiScheduled',ru?'Звук Gemini запланирован':'Gemini audio scheduled'],['simliSent',ru?'Первый PCM отправлен':'First PCM sent'],['simliSpeaking',ru?'Сигнал речи Simli':'Simli speech signal']].map(([key,label])=><div key={key}><span>{label}</span><span>{Number.isFinite(ownerSimliReceipt[key])?ownerSimliReceipt[key]+' ms':'—'}</span></div>)}
    {Number.isFinite(ownerSimliReceipt.simliSpeaking)&&Number.isFinite(ownerSimliReceipt.geminiScheduled)&&<div><span>{ru?'Сигнал относительно плана звука':'Signal relative to audio schedule'}</span><span>{ownerSimliReceipt.simliSpeaking-ownerSimliReceipt.geminiScheduled} ms</span></div>}
    {ownerSimliReceipt.reason&&<small>{ownerSimliReceipt.reason}</small>}
   </div>
  </details>}
  {program==='anti-stress'&&!mini&&<small>{ANTI_STRESS_COURSE.durationSeconds/60} {unit} · {ru?'три занятия по 15 мин':'three 15-minute lessons'}</small>}
  {ids.length>1&&<select value={topic} disabled={ongoing} onChange={e=>{const next=e.target.value;if(e.nativeEvent.isTrusted){void start(true,next)}}} aria-label={title}>
   {ids.map((id,i)=><option key={id} value={id}>{program==='anti-stress'?(i+1)+'. ':''}{t.topics[program][i]} · {geminiOwnerPracticeWindow(program,id,personaId,id===ANTI_STRESS_MINI_SESSION_ID?spec?.releaseId:undefined)/60} {unit}</option>)}
  </select>}
  {guidedPracticeActive&&running&&<button type="button" className={styles.nativeMeditationEntry} data-native-meditation-dim onClick={()=>setDarkPractice(true)}><Moon size={18} aria-hidden="true"/>{meditationCopy.dark}</button>}
  <dialog ref={darkPracticeRef} className={styles.nativeMeditationDialog} data-native-meditation-dark aria-label={meditationCopy.active} onClose={()=>setDarkPractice(false)}>
   <div className={styles.nativeMeditationCenter}>
    <Moon size={34} aria-hidden="true"/><strong>{meditationCopy.active}</strong>
    <time>{practiceQuiet&&practicePauseSeconds!==null?clock(practicePauseSeconds):timerText}</time>
    <small role="status">{practiceQuiet?(practiceSilent?meditationSoundCopy.quiet:meditationSoundCopy.music):phase==='thinking'?meditationSoundCopy.returning:meditationCopy.active}</small>
    <button type="button" role="switch" aria-checked={!practiceSilent} className={styles.nativeMeditationSwitch} data-native-practice-music onClick={togglePracticeSound}><span aria-hidden="true"/>{meditationSoundCopy.label}</button>
    <small>{meditationLockAllowed?meditationLockCopy?.note:meditationCopy.note}</small>
    {meditationLockCopy&&<button type="button" role="switch" aria-checked={meditationLockAllowed} className={styles.nativeMeditationSwitch} data-native-meditation-lock onClick={toggleMeditationLock}><span aria-hidden="true"/>{meditationLockCopy.label}</button>}
   </div>
   <div className={styles.nativeMeditationActions}>
    <button type="button" autoFocus onClick={()=>setDarkPractice(false)}>{meditationCopy.back}</button>
    <button type="button" onClick={()=>{setDarkPractice(false);if(active.current)park(active.current,{keepPractice:true})}}>{meditationCopy.pause}</button>
    <button type="button" onClick={()=>{setDarkPractice(false);if(active.current)stop(active.current)}}>{meditationCopy.end}</button>
   </div>
  </dialog>
  {ownerSimliEligible&&ownerSimliPortrait&&<SimliDialoguePilot ref={ownerSimliPilot} target="coach" personaId="caesar" locale={locale} phase={phase} revision={accountId+'|'+personaId+'|'+locale+'|'+topic} portraitTarget={ownerSimliPortrait} videoGrant={ownerSimliReceiptRun?.token?.caesarVideoGrant} autoStart onAutoAttempt={()=>{const r=active.current;if(!r||r.ownerSimliOpeningDisabled||r.ownerSimliAttempted||r.view!==viewRef.current||!syntheticNativeCaesarPreconnectAllowed(ownerSimliScope.current,r))return false;r.ownerSimliAttempted=true;return true}} onDiagnostics={receipt=>{
   const r=ownerSimliReceiptRun
   if(!r?.view||r.view!==viewRef.current||!r.ownerSimliAttempted||active.current&&active.current!==r)return
   setOwnerSimliReceipt(receipt)
  }}/>}
  {!ongoing&&!switchOpen&&skillPreference.status==='error'&&<div role="alert" data-coach-preference-load-error><p>{({ru:'Не удалось подготовить разговор.',en:'Could not prepare the conversation.',es:'No se pudo preparar la conversación.'})[locale]||'Could not prepare the conversation.'}</p><button type="button" onClick={skillPreference.reload}>{({ru:'Повторить',en:'Retry',es:'Reintentar'})[locale]||'Retry'}</button></div>}
  {(phase==='ended'||phase==='error'||paused)&&<button type="button" data-native-reopen-end-actions className={styles.nativeCallBack} onClick={()=>setEndActionsOpen(true)}>{({ru:'Дальнейшие действия',en:'Next actions',es:'Siguientes acciones'})[locale]||'Next actions'}</button>}
   {closedReview&&<section className={styles.nativeSessionProgress} data-native-closed-draft-review>
    <strong>{ru?'Проверка завершённой сессии':'Review the completed session'}</strong>
    <p>{ru?'Черновик сохранён. Проверьте поздние уточнения в протоколе ниже; исходные слова доступны в Daybook.':'The draft is saved. Review later clarifications in the protocol below; the original words are available in Daybook.'}</p>
    {closedReview.unresolvedRaw&&<p>{ru?'Часть последних слов не удалось сопоставить с полями. Их можно проверить в полной расшифровке.':'Some later words could not be matched to a field. You can check them in the full transcript.'}</p>}
    <button type="button" onClick={e=>void start(e.nativeEvent.isTrusted,topic,{closedDraftKey:closedReview.key})}>{ru?'Начать новую беседу':'Start a new conversation'}</button>
   </section>}
   <section className={styles.nativeSessionProgress} data-native-session-progress
   data-coach-stage-source={mini?'native-relax-observed':'native-example-provisional'} data-coach-stage-index={observedStage} aria-label={ru?'Прогресс сессии и учебного протокола':'Session and practice protocol progress'}>
   <button type="button" className={`${styles.nativeProgressToggle} ${dialogue.sessionProgressSummary}`} aria-expanded={protocolOpen} aria-controls="native-live-protocol" onClick={()=>setProtocolOpen(v=>!v)}>
    <div className={dialogue.sessionProgressText}>
     <strong>{stageTitle}</strong>
     <span>{observedDescription} · {protocolLabel}</span>
     {draftSaveStatus?.state==='error'&&<span data-native-chat-draft-alert role="alert">{chatCopy.saveError}</span>}
     {!recoveryPreview&&stageRail.blockedByProtocol&&<span data-native-protocol-gap role="status">{(ru?'В протоколе ещё нужно заполнить шаг ':'Protocol still needs step ')+stageRail.position+(stageRail.description?' · '+stageRail.description:'')}</span>}
    </div>
    <div className={dialogue.sessionProgressRuler} data-coach-progress-ruler>
     <SessionProgressRail className={dialogue.sessionProgressSegments} label={ru?'Этапы сценария (учебный пример)':'Practice scenario stages'} locale={locale}
      stages={observedRows} position={observedStage} description={observedDescription} dialogueProgress/>
     <div className={dialogue.sessionMinuteDots} data-coach-minute-ruler role="progressbar"
      aria-label={selecting?entryMinutesLabel:({ru:'Минуты голосовой практики',en:'Voice practice minutes',es:'Minutos de práctica por voz'})[locale]||'Voice practice minutes'}
      aria-valuemin={0} aria-valuemax={minuteRuler.total} aria-valuenow={minuteRuler.completed}>
      {Array.from({length:minuteRuler.total},(_,index)=><i key={index} aria-hidden="true"
       data-coach-minute={index+1} data-elapsed={index<minuteRuler.completed?'true':'false'}/>)}
     </div>
    </div>
    <ChevronDown className={dialogue.sessionProgressChevron} size={20} aria-hidden="true"/>
   </button>
   <div id="native-live-protocol" className={styles.nativeProgressDetails} hidden={!protocolOpen}>
    {sessionSwitchRetry&&!ongoing&&<section data-native-session-switch-review>
     <p role="status">{sessionSwitchRetry.title}. {endSaving?hintCopy.saving:reviewPrompt||hintCopy.retryNote}</p>
     {!endSaving&&<button type="button" onClick={cancelSessionTypeSwitch}>{({ru:'Отменить переход',en:'Cancel switch',es:'Cancelar cambio'})[locale]}</button>}
     {endError&&!endSaving&&<button type="button" onClick={()=>requestSessionTypeSwitch(sessionSwitchRetry)}>{hintCopy.retry}</button>}
    </section>}
    <div><strong>{protocolLabel}</strong><span>{selecting?entryClockLabel+' · '+clock(displayElapsed):clock(displayElapsed)+' / '+clock(seconds)}</span></div>
     <small>{ru?'Зелёная шкала показывает ход диалога, а не подтверждение ответов. Статус проверки данных указан отдельно в протоколе. Таймер не заполняет протокол.':'The green rail shows dialogue progress, not answer verification. Review status remains separate in the protocol. The timer does not fill the protocol.'}</small>
  {!ongoing&&!switchOpen&&<p className={styles.nativeLocalNotice} data-native-protocol-storage-notice>{ru?'Речь сохраняется в защищённом Daybook. После записи черновика проверенные обычные ответы автоматически переходят в чистовой протокол; автосохранение можно отключить. Согласия и оценки подтверждаются отдельно.':'Speech is stored in your protected Daybook. After the draft is saved, verified informational answers are added automatically to the reviewed protocol; you can turn this off. Consent and ratings require separate confirmation.'}</p>}
   {ongoing&&!choice&&sampleProtocol?.id&&active.current?.draftRecorder&&<label className={styles.nativeLocalNotice} data-native-neutral-autosave>
    <input type="checkbox" checked={autoSaveProtocol} onChange={toggleAutoSaveProtocol} disabled={!active.current?.entryReady||!active.current?.reviewedSave}/>
    {ru?'Автоматически сохранять проверенные обычные ответы после записи черновика (можно отключить). Согласия, оценки и спорные исправления проверяются отдельно.':'Automatically save verified informational answers after draft storage (you can turn this off). Consent, ratings and disputed corrections are reviewed separately.'}
   </label>}
   {draftSaveStatus&&<section className={styles.nativeSessionProgress} data-native-draft-status={draftSaveStatus.state} aria-label={ru?'Черновой протокол':'Draft protocol'}>
    <strong>{ru?'Черновой протокол':'Draft protocol'}</strong>
    <p role={draftSaveStatus.state==='error'?'alert':'status'}>{draftSaveStatus.state==='saved'?(ru?'Исходная расшифровка сохранена. Проверка ответов — отдельно.':'The original transcript is saved. Answer verification is separate.'):draftSaveStatus.state==='error'?(ru?'Запись черновика ещё не подтверждена. Повторите сохранение; не очищайте данные сайта до подтверждения.':'Draft storage is not yet confirmed. Retry saving; do not clear site data before confirmation.'):draftSaveStatus.state==='idle'?(ru?'Ожидаем первую реплику.':'Waiting for the first turn.'):draftSaveStatus.state==='deleted'?(ru?'Черновик удалён из Daybook.':'The draft was deleted from Daybook.'):(ru?'Сохраняем черновую расшифровку…':'Saving the draft transcript…')}</p>
    {draftSaveStatus.recheck?.rows.length>0&&<p>{ru?'Найдено ответов для проверки: ':'Answers available for review: '}{draftSaveStatus.recheck.rows.length}</p>}
    {draftSaveStatus.state==='error'&&<button type="button" onClick={()=>void retryDraftSave()}>{ru?'Повторить запись и проверку':'Retry saving and rechecking'}</button>}
    {draftSaveStatus.state==='saved'&&<a target="_blank" rel="noopener noreferrer" href={'/'+locale+'/app/daybook'}>{ru?'Открыть Daybook в новой вкладке':'Open Daybook in a new tab'}</a>}
   </section>}
   {reviewAvailable&&running&&<div data-express-independent-review>
    <button type="button" aria-pressed={reviewEnabled} onClick={toggleReview}>{ru?(reviewEnabled?'Отключить проверку речи':'Включить проверку речи'):(reviewEnabled?'Disable speech review':'Enable speech review')}</button>
    <small className={styles.nativeLocalNotice}>{ru?'Whisper через Groq: только нейтральные тренировочные фразы до 12 секунд, без личных данных. Проверка не сохраняется в протоколе.':'Whisper via Groq: neutral rehearsal phrases up to 12 seconds only, no personal details. Review is not saved to the protocol.'}</small>
    {reviewStatus&&<small role="status" className={styles.nativeLocalNotice}>{reviewStatus.kind==='checking'?(ru?'Проверяем фразу…':'Checking phrase…'):reviewStatus.kind==='match'?(ru?'Две расшифровки совпали.':'Both captions agree.'):reviewStatus.kind==='different'||reviewStatus.kind==='candidate'?(ru?'Возможная расшифровка (не подтверждена): ':'Possible transcription (not confirmed): ')+reviewStatus.text:(ru?'Независимая проверка недоступна.':'Independent review unavailable.')}</small>}
   </div>}
    <small className={styles.nativeLocalNotice}>{t.local}</small>
    {!recoveryPreview&&sampleProtocol?.id&&elapsed>0&&phase==='ended'&&sampleProtocol.rows.length===0&&<p role="alert" data-native-empty-protocol>{ru?'Разговор завершён, но ответы ещё не сопоставлены с полями протокола. Откройте черновую расшифровку и проверьте нужные пункты.':'The conversation ended, but answers have not yet been matched to protocol fields. Open the draft transcript and review the relevant points.'}</p>}
    <NativeRehearsalProtocol key={accountId+'|'+personaId+'|'+locale+'|'+program+'|'+topic+'|'+(sampleProtocol?.id||'pending')} spec={spec} snapshot={sampleProtocol} previousProtocol={previousPreview} awaitingChoice={Boolean(choice)} accountId={accountId} running={ongoing} reviewStateRef={protocolReviewRef} onReviewChange={notifyReviewChange} reviewOnlyEntry={closedReview?.entry??null}
     onSaveError={revealSaveError} savedHref={protocolPageHref(locale,sampleProtocol?.id)}
     history={accountId&&protocolOpen?<SessionProtocolHistory key={accountId+':'+personaId} accountId={accountId} coachId={personaId} locale={locale} currentId={sampleProtocol?.id} collapsed={Boolean(previousPreview)}/>:null}/>
   </div>
  </section>
  <section className={dialogue.liveTranscript} data-coach-live-transcript aria-label={t.transcript}>
   <div className={`${dialogue.transcriptFeed} ${styles.nativePracticeFeed}`} role="log" aria-live="polite" aria-relevant="additions text">
    {turns.map((turn,i)=>renderChatTurn(turn.role,turn.text,i,turn.pending))}
    {drafts.user&&renderChatTurn('user',drafts.user,'draft-user',true)}
    {drafts.assistant&&renderChatTurn('assistant',drafts.assistant,'draft-coach',true)}
    {!turns.length&&!drafts.user&&!drafts.assistant&&<p>{t.empty}</p>}
   </div>
   {captionIssue&&ongoing&&<small className={styles.nativeLocalNotice} role="status" data-native-caption-repair>{ru?'Последняя фраза не распознана надёжно. Если коуч уточнит, повторите её.':'The last phrase was not reliably recognized. Repeat it if the coach asks.'}</small>}
  </section>
  {mini&&!nextLessonCoachId&&spec.coachId&&sampleProtocol&&phase==='ended'&&<ExpressRelaxTension key={accountId+':'+sampleProtocol.id} spec={spec} snapshot={sampleProtocol} accountId={accountId} beforeOpen={false} afterOpen finished/>}
  {unavailable&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t.retry}</button>}
  {previous&&<details><summary>{t.prior}</summary>{progress.sessions.map((session,i)=><p key={session.id}>{t.topics.clarity[i]} · {clock(session.elapsedSeconds)} / 20:00</p>)}</details>}
  </div>
   <div className={styles.nativeChatFooter} data-native-chat-audio={running?'true':undefined}>
    {phase==='ended'&&accountId&&sampleProtocol?.id?<button type="button" disabled={endSaving} data-native-chat-continue-written onClick={()=>void chooseEndAction('chat')}><MessageCircle size={21} aria-hidden="true"/><span>{chatCopy.written}</span></button>:<button type="button" onClick={returnToPortrait}><Mic size={21} aria-hidden="true"/><span>{chatCopy.voice}</span></button>}
    {running&&<button type="button" aria-label={outputMuted?controls.speakerOn:controls.speaker} aria-pressed={!outputMuted} onClick={toggleSpeaker} data-native-chat-speaker data-coach-dock-speaker>{outputMuted?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>}
    {endError&&<p role="alert">{chatCopy.saveError}</p>}
   </div>
  </dialog>,document.body)}
  {/* The terminal menu belongs to the call, not its optional transcript. */}
  {(phase==='ended'||phase==='paused'||phase==='error')&&endActionsOpen&&createPortal(<MyCoachEarlyExit locale={locale} seconds={elapsed} sessionSeconds={seconds} nativeEnd nextLessonCoachId={nextLessonCoachId} chatAvailable={Boolean(accountId&&sampleProtocol?.id)} releaseId={spec?.releaseId} expressFeedback={nextLessonCoachId&&sampleProtocol?.id&&accountId?<ExpressRelaxTension key={accountId+':'+sampleProtocol.id} spec={spec} snapshot={sampleProtocol} accountId={accountId} beforeOpen={false} afterOpen finished compact navigationBusy={endSaving} onContinue={()=>void chooseEndAction('next-lesson')}/>:null} onReviewProtocol={reviewPausedProtocol} nativePaused={paused} nativeInterrupted={phase==='error'} voiceNotice={phase==='error'||paused?notice:''} voiceWaitSeconds={waitSeconds} checkingVoice={checkingWindow} onCheckVoice={refreshWindow} resumeDisabled={phase==='error'&&(checkingWindow||waitSeconds>0||capability?.available===false)} onResume={e=>void start(e.nativeEvent.isTrusted,topic,null,false,true)} onFinish={()=>{if(active.current)stop(active.current)}} saving={endSaving} error={endError} onDismiss={()=>{if(!endBusyRef.current)setEndActionsOpen(false)}} onChoice={chooseEndAction}/>,document.body)}
 </section>
})

