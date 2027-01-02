'use client'
import {standardVoiceNotice} from '@/lib/coaching/standard-voice-status.mjs'
import {getScenarioModule,scenarioModuleRequiresDedicatedRuntime} from '@/lib/coaching/scenario-module-catalog.mjs'
import {clarityCourseId,clarityCourseDay,clarityReturnHref,clarityCoachHref,clarityHomeworkCandidates,CLARITY_COURSE_SECONDS} from '@/lib/coaching/clarity-course.mjs'

import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {isCoachFeedOrigin,coachFeedBackHref} from '@/lib/coaching/coach-feed-navigation.mjs'
import {flushSync} from 'react-dom'
import {appFetch,getCabinetBootstrap} from '@/lib/app/client-fetch'
import {claritySessionTemplate,createClarityGreetingPreflight} from '@/lib/coaching/clarity-protocol-template.mjs'
import {miniLiveRecoveryMatches} from '@/lib/coaching/anti-stress-mini-live-view.mjs'
import MyCoachCourseBatchReview from './my-coach-course-batch-review'
import CoachChatHistory from './app/coach-chat-history'
import {useCoachChatLiveReceipt} from './app/coach-chat-live-receipt'
import {pendingCourseBatchRows,courseBatchFacts,courseBatchPrompt,courseBatchCopy,courseBatchDecisions,courseBatchDecisionText,clarityCourseBatchPending,clarityCourseBatchReceipt} from '@/lib/coaching/course-batch-review.mjs'
import {validBoundClarityStart} from '@/lib/coach-course-session-progress.mjs'
import {coachPrivateMemoryRecipient} from '@/lib/coaching/coach-staged-memory.mjs'
import MyCoachContext from '@/components/app/my-coach-context'
import AcquaintanceFreePilot from '@/components/app/my-coach-acquaintance-free-pilot'
import AcquaintanceQuestionVoice,{AcquaintanceDraftDictation,acquaintanceVoiceCopy} from './my-coach-acquaintance-question-voice'
import MyPageAcquaintanceReview from '@/components/app/my-page-acquaintance-review'
import Link from 'next/link'
import CoachChatProtocolCards,{SessionProtocolHistory} from './coach-chat-protocol-cards'
import CoachChatTelegram from './coach-chat-telegram'
import MyCoachExpressStart from './my-coach-express-start'
import dynamic from 'next/dynamic'
const AntiStressMiniLive=dynamic(()=>import('./anti-stress-mini-live'),{ssr:false})
import {TAROT_SESSION_ID,TAROT_REQUEST_FIELD_ID,TAROT_SELECTION_FIELD_ID} from '@/lib/coaching/coach-tarot-session-id.mjs'
import {tarotGateReading,tarotQuestionForPicker,tarotOfflineReply} from '@/lib/coaching/coach-tarot-reading.mjs'
import {captureTarotLivePrompt,currentTarotLivePrompt} from '@/lib/coaching/coach-tarot-live-picker.mjs'
const CoachTarotLauncher=dynamic(()=>import('./coach-tarot-picker'),{ssr:false})
const CoachTarotConfirmedSelection=dynamic(()=>import('./coach-tarot-picker').then(m=>m.CoachTarotConfirmedSelection),{ssr:false})
import {ArrowLeft,ChevronDown,ArrowRight,Heart,Home,Keyboard,Leaf,Languages,LockKeyhole,MessageCircle,Pencil,Send,ShieldCheck,Sparkles,Target,UserRound,Video,Volume2,Play,LoaderCircle,Zap,Download,Printer,FileText,Maximize2,Minimize2,Pause,PhoneOff,VolumeX,Plus} from 'lucide-react'
import {getCoachPersona,localCoachText,coachStagePrompt,resolveCoachMethodId,coachSessionHref} from '@/lib/coaching/persona-registry.mjs'
import {coachTimeboxState,coachMinuteRuler} from '@/lib/coaching/session-timebox.mjs'
import {acquaintanceDialogueProgress,ACQUAINTANCE_COPY,ACQUAINTANCE_TEXT_POLICY_VERSION,ACQUAINTANCE_LIVE_NOTICE,ACQUAINTANCE_PRIVATE_POLICY_VERSION,COACH_ACQUAINTANCE_ID,COACH_ACQUAINTANCE_TARGET_SECONDS} from '@/lib/coaching/coach-acquaintance.mjs'
import {createCoachActiveClock} from '@/lib/coaching/coach-active-clock.mjs'
import {coachDraftClockPolicy,COACH_DRAFT_CLOCK_INTERVAL_MS} from '@/lib/coaching/coach-draft-clock.mjs'
import {createCoachDraftClockClient,validCoachDraftLogicalTime} from '@/lib/personal-coaching/protocol-draft-clock-client.mjs'
import {coachingBrainSafety,coachingBrainBoundary,coachingBrainStageDecision,offlineCoachingBrainReply,selectCoachingBrainMethod} from '@/lib/personal-coaching/coaching-brain.mjs'
import {coachSessionDirective,directedCoachOfflineReply} from '@/lib/coaching/coach-session-director.mjs'
import {classifyWisdomRequest} from '@/lib/coaching/wisdom-retrieval.mjs'
import {coachCharacterObservedIds} from '@/lib/coaching/coach-character-signature.mjs'
import {coachTurnWindow} from '@/lib/coaching/coach-turn-window.mjs'
import {coachAudibleTurns,coachProviderHistory,markLatestCoachReplyInterrupted} from '@/lib/coaching/coach-audible-history.mjs'
import {coachEphemeralContext} from '@/lib/coaching/coach-ephemeral-context.mjs'
import {coachModelProbeRetryAllowed} from '@/lib/coaching/coach-model-recovery.mjs'
import {readCoachEntryCapabilities} from '@/lib/coaching/coach-entry-capability-budget.mjs'
import {coachSessionVisibleStageIds} from '@/lib/coaching/coach-session-progress.mjs'
import {createCoachDirectRecoveryClient} from '@/lib/coaching/coach-direct-recovery-client.mjs'
import SessionProgressRail from './session-progress-rail'
import {openingStagePosition,profileStagePosition,methodStagePosition,courseStagePosition,savedProfileStagePosition,openingCapturedAnswers,courseCapturedRows,groupedSessionPosition,boundTranscriptReview,clarityVersionedStageView} from '@/lib/coaching/coach-session-stage-view.mjs'
import {checkpointQuestionMatches,checkpointConfirmationMatches,checkpointConfirmedTranscriptQuestion} from '@/lib/coaching/coach-course-question-binding.mjs'
import {clarityReleaseGateFields} from '@/lib/coaching/clarity-scenario-releases-content.mjs'
import {thematicScenarioVersion,THEMATIC_EXPANDED_VERSION,THEMATIC_TRANSCRIPT_REVIEW_VERSION} from '@/lib/coaching/session-blueprint.mjs'
import {projectClarityPanelClock,restoredClarityRelayBinding} from '@/lib/coaching/clarity-relay-client.mjs'
import {protocolAnswerClass} from '@/lib/coaching/coach-protocol-validation-gate.mjs'
import {COACH_PROFILE_AXES} from '@/lib/coaching/coach-profile-intake.mjs'
import {clarityDialogueScope,clarityPlaybackRelease} from '@/lib/coaching/clarity-dialogue-scope.mjs'
import {coachSessionOpeningLine,coachSessionNameSalutation,coachOpeningProgress,coachOpeningProtocolSnapshot,coachExplicitNameCorrection,coachNameCorrectionDecision,coachNameCorrectionQuestion,coachOpeningFirstNameCandidate,coachOpeningNextReply} from '@/lib/coaching/coach-opening-protocol.mjs'
import {coachProfileProgress,coachProfileProtocolSnapshot} from '@/lib/coaching/coach-profile-intake.mjs'
import {COACH_PROFILE_REVIEW_VERSION,coachProfileReviewProgress,coachProfileReviewNextReply,
  coachProfileReviewProtocolSnapshot} from '@/lib/coaching/coach-profile-review.mjs'
import {coachOpeningTurn} from '@/lib/coaching/coach-opening-entry.mjs'
import {coachGoalTurn} from '@/lib/coaching/goal-turn.mjs'
import {understandCoachingTurn} from '@/lib/personal-coaching/coaching-turn-understanding.mjs'
import styles from './my-coach-live-dialogue.module.css'
import CoachCallPortrait,{DionCallVideoSelector} from './coach-call-portrait'
import {dionCallVideoOptions,dionCallVideoChoice} from '@/lib/coaching/dion-call-video-variants.mjs'
import {CoachCallPanel} from './coach-call-portrait'
import NativeSessionTypePicker from './native-session-type-picker'
import nativeStyles from './my-coach-greeting-gate.module.css'
import callStyles from './my-coach-call-dock.module.css'
import MyCoachEarlyExit from './my-coach-early-exit'
import {coachCompletionDestination,coachEarlyExitDestination,coachShouldOfferEarlyExit} from '@/lib/coaching/coach-early-exit.mjs'
import {BASIC_GOAL_MEASURED_RELEASE,BASIC_GOAL_MEASURED_VERSION} from '@/lib/coaching/basic-coaching-measurements.mjs'
import BasicGoalTelegramCompletion from './basic-goal-telegram-completion'
import MyCoachGeminiLive from './my-coach-gemini-live'
import {shouldReviewSpeech,observeSpeechCandidate,canObserveOrdinarySpeech,visibleSpeechReview} from '@/lib/coaching/coach-speech-evidence.mjs'
import {addSpeechAmendment} from '@/lib/personal-coaching/speech-amendments.mjs'
import {archivedSpeechSuggestion} from '@/lib/personal-coaching/speech-dictionary.mjs'
import MyCoachStagedMemoryControls,{coachContextTopicOptions} from './my-coach-staged-memory-controls'
import {coachExplicitRecall,privateCoachEntryText,privateCoachRecallText,coachReturningSalutation,coachReturningEntryRecall} from '@/lib/coaching/coach-private-recall.mjs'
import AntiStressMemoryPanel from './app/anti-stress-memory-panel'
import {ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,ANTI_STRESS_MINI_SECONDS} from '@/lib/coaching/anti-stress-course.mjs'
import MyCoachSessionStateCard from './my-coach-session-state-card'
import {startCoachingMp3Playback,unlockCoachingAudioContext,shouldUseCoachingWebAudio} from '@/lib/personal-coaching/streamed-mp3-playback.mjs'
import {setCoachIos27AudioSession,refreshCoachIos27PlaybackRoute} from '@/lib/personal-coaching/coach-ios-audio-route.mjs'
import {coachSpokenText} from '@/lib/coaching/coach-spoken-text.mjs'
import {coachRequestSignal,readCoachTurnStream} from '@/lib/coaching/coach-stream-client.mjs'
import {coachLooksLikeProtocolText} from '@/lib/coaching/coach-stream-format.mjs'
import {coachGeminiVoiceOptions,lockedCoachSessionVoice,selectGeminiCoachVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {detectedSpeechLocale} from '@/lib/personal-coaching/my-coach-dictation.mjs'
import {coachSessionOpeningAudioPath,findAcquaintanceGreeting,startDirectCoachIntroAudio} from '@/lib/personal-coaching/direct-coach-intro-audio.mjs'
import CoachingAvatar from '@/components/app/coaching-avatar'
import MyCoachMotionMedia from '@/components/my-coach-motion-media'
import MyCoachGreetingGate from './my-coach-greeting-gate'
import CoachExpressPanel from './my-coach-express-panel'
import {markCoachGreetingConnected} from '@/lib/coaching/coach-greeting-visit.mjs'
import MyCoachCourseJourney from './my-coach-course-journey'
import {isMyCoachProtocolId} from '@/lib/personal-coaching/protocol-archive.mjs'
import {businessDaybookCoachSession} from '@/lib/coaching/business-daybook-coach-scenarios.mjs'
import {DEFAULT_COACH_COURSE_SESSION_ID,INTRODUCTORY_COACH_SESSION_ID,coachCourseFocusLabel,coachCourseScenarioFirst,COACH_PROGRAM_GROUPS} from '@/lib/coaching/coach-course-journey.mjs'
import {goalTopicById,goalCoachHref} from '@/lib/coaching/coach-program-topics.mjs'
import {primeStandardVoiceOutput} from '@/lib/coaching/standard-voice-gesture.mjs'
import {STANDARD_SCENARIO_SECONDS,canAutoEnterStandardScenario,standardSessionVoiceFirst,standardScenarioInteraction,standardScenarioTopic} from '@/lib/coaching/standard-scenario-public.mjs'
import {coachChannelHref,introductoryCoachHref} from '@/lib/coaching/goal-entry-link.mjs'
import {writtenChatSendScope,writtenChatSendIntent,writtenChatSendDecision} from '@/lib/coaching/written-chat-send-intent.mjs'
import {chatPersonalizationPayload} from '@/lib/coaching/coach-chat-personalization.mjs'
import MyCoachChatPersonalization,{useCoachChatPreferences} from './my-coach-chat-personalization'
import MyCoachWrittenChatAssist,{CoachWrittenChatWelcome} from './my-coach-written-chat-assist'
import CoachChatPortrait from './app/coach-chat-portrait'
import MyCoachCompactProfile from './my-coach-compact-profile'
import {selectCoachVisualScene} from '@/lib/coaching/coach-visual-cues.mjs'
import {coachReactionIntent,coachExplicitFarewell} from '@/lib/coaching/coach-reaction-director.mjs'
import useCoachReactionActivity from './use-coach-reaction-activity'
import {downloadCoachingSessionPdf,openCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import {myCoachProtocolPdfOptions,normalizeMyCoachProtocol,MY_COACH_PROTOCOL_MAX_TURNS,MY_COACH_PROTOCOL_MAX_CHARS,MY_COACH_PROTOCOL_MAX_TURN_CHARS} from '@/lib/personal-coaching/session-protocol.mjs'
import MyCoachCourseFieldReview from './my-coach-course-field-review'
import MyCoachCourseGateVoice from './my-coach-course-gate-voice'
import CoachRecoveryActions from './coach-recovery-actions'
import {acquaintanceRecoveryChoices} from '@/lib/coaching/coach-private-greeting.mjs'
import MyCoachResultPreview from './my-coach-result-preview'
import {coachCourseProtocolRows,coachCourseProtocolSchema,resolveSessionContract,normalizeCoachCourseFieldReview,coachCourseGateHandoffRequired,coachStoredScenarioVersion,coachStoredCourseContract,coachCourseReviewMatchesContract,coachSessionAllowsProfile,coachExpandedGateReadbackMatches,deriveClarityRelayReview,nextClarityQuestionAfterBatch} from '@/lib/coaching/coach-course-protocol-schema.mjs'
import {normalizeMyCoachDraft,coachDraftMinuteLabel,coachDraftReceiptMatches} from '@/lib/personal-coaching/protocol-draft.mjs'
import {coachProfileArchiveEnvelope} from '@/lib/coaching/coach-profile-archive-v3.mjs'
import {coachProfileTrackForCourse,MEANING_AXES_COACH_SESSION_ID} from '@/lib/coaching/coach-profile-session-v3.mjs'
import MyCoachCourseProgress from './my-coach-course-progress'
import {coachSavedProfileV3,coachSavedProfileV3Text} from '@/lib/coaching/coach-profile-report-v3.mjs'
import {recoverPrivateOpeningScope} from '@/lib/personal-coaching/private-draft-resume.mjs'
import {sendCoachCourseStep,readCoachCourseAnswer,clearCoachCourseAnswers,createCoachDraftQueue,coachDraftOutbox,coachDraftDiscardOutbox,discardCoachDraftOutbox,recoverCoachDraftOutbox} from '@/lib/personal-coaching/protocol-draft-queue.mjs'
import {coachDraftAcknowledgmentFromPage} from '@/lib/personal-coaching/protocol-draft-ack.mjs'
import {profileDraftActionOutbox,createProfileDraftAction,sendProfileDraftAction,recoverProfileDraftActions,
  rebaseProfileDraftAction,discardProfileDraftActions} from '@/lib/personal-coaching/profile-draft-outbox.mjs'
import {coachTranscriptQualityFields,pendingCoachSpeechReviewRows} from '@/lib/personal-coaching/protocol-quality.mjs'
import {coachProtocolCanAppend,coachProtocolRoomForExchange} from '@/lib/personal-coaching/protocol-capture.mjs'

const copy={
  en:{
    badge:'Generative AI dialogue · when available',title:'Let’s talk',
    disclosure:'I’m a fictional AI coach, not a therapist. Choose a goal, a challenge, or an optional short personal profile. You set the pace.',
    consent:'I agree to send this conversation text to GroqCloud GPT-OSS (only after the site verifies the free tier and account-level Zero Data Retention), or a verified free OpenRouter fallback. Nothing is sent until I press Send or start voice mode. Browser speech recognition may send microphone audio to its provider. Do not share passwords or document numbers.',
    field:'Your message',placeholder:'What’s on your mind?…',
    send:'Send',sending:'Thinking…',verifying:'Checking the free model before sending any personal text…',verified:'Free privacy-checked AI is ready.',user:'You',coach:'AI coach',ai:'Model response',wisdom:'Wisdom Library',offline:'Offline coaching question',crisis:'Safety pause',
    plan:'Possible next step — your choice',evidence:'Based on your words',back:'Back to coach',guided:'Use the guided session instead',
    privacy:'Guest conversation history stays in this tab. With your consent, brief earlier client statements may accompany later messages to the selected AI provider. For verified accounts, session text is automatically saved privately when you start a session. Pending text is temporarily encrypted in this browser for recovery after a connection failure. Audio is not stored. A separately confirmed step can be saved in a private session.',
    login:'Please sign in to Holistic House before using the live model.',loginLink:'Open sign in',
    error:'No reply received. You can try again.',
    unavailable:'AI is unavailable right now. The question below is authored, not generated by a model.',
    disabled:'Generative AI is not enabled on the server.',config:'The AI service is not configured.',limit:'The free model limit has been reached.',
    protected:'No eligible free model with verified privacy routing is available.',cost:'Zero-cost processing could not be verified.',
    failed:'The model reply could not be validated.',retry:'AI service temporarily unavailable.',goal:'Start by telling me your goal.',
  },
  ru:{
    badge:'Генеративный AI-диалог · при доступности модели',title:'Давай поговорим',
    disclosure:'Я AI-персонаж, не психотерапевт. Вы сами выбираете: цель, проблема или короткий личный профиль — в комфортном темпе.',
    consent:'Я согласен(на) отправлять текст этого разговора в GroqCloud GPT-OSS (только после проверки бесплатного тарифа и Zero Data Retention для аккаунта) либо в проверенную бесплатную модель OpenRouter. До нажатия «Отправить» или начала голосового режима ничего не передаётся. Браузер может отправлять звук поставщику распознавания речи. Не вводите пароли и номера документов.',
    field:'Ваше сообщение',placeholder:'Что сейчас у вас на уме?…',
    send:'Отправить',sending:'Думаю…',verifying:'Проверяем бесплатную модель без передачи ваших сообщений…',verified:'Бесплатная AI-модель проверена и готова.',user:'Вы',coach:'AI-коуч',ai:'Ответ модели',wisdom:'Библиотека мудрости',offline:'Офлайн-вопрос коуча',crisis:'Пауза для безопасности',
    plan:'Возможный следующий шаг — решаете вы',evidence:'Основание — ваши слова',back:'Назад к коучу',guided:'Пройти пошаговую программу',
    privacy:'История гостевого диалога хранится только в этой вкладке. С вашего согласия короткие выдержки из ранних сообщений могут передаваться AI-модели вместе с новыми репликами. Для подтверждённых аккаунтов текст сессии автоматически сохраняется в личном кабинете после начала сессии. До подтверждения сервером текст временно хранится в этом браузере в зашифрованном виде для восстановления после обрыва. Аудиозапись не сохраняется. Шаг сохраняется только после отдельного подтверждения.',
    login:'Для общения с AI-моделью сначала войдите в Holistic House.',loginLink:'Открыть вход',
    error:'Ответ не пришёл. Можно повторить попытку.',
    unavailable:'AI сейчас недоступен. Вопрос ниже подготовлен заранее, а не сгенерирован моделью.',
    disabled:'Генеративный AI не включён на сервере.',config:'AI-сервис не настроен.',limit:'Лимит бесплатной модели исчерпан.',
    protected:'Нет подходящей бесплатной модели с подтверждённой защитой данных.',cost:'Не удалось подтвердить нулевую стоимость ответа.',
    failed:'Ответ AI не прошёл проверку.',retry:'AI временно недоступен.',goal:'Начните с цели разговора.',
  },
  es:{
    badge:'Diálogo generativo de IA · sujeto a disponibilidad',title:'Hablemos',
    disclosure:'Soy un coach ficticio de IA, no terapeuta. Puedes explorar una meta, un problema o crear un perfil personal breve, a tu ritmo.',
    consent:'Consiento enviar el texto de este diálogo a GroqCloud GPT-OSS (solo tras verificar el nivel gratuito y Zero Data Retention de la cuenta) o a un modelo gratuito verificado de OpenRouter. No se envía nada hasta pulsar Enviar o iniciar el modo de voz. El navegador puede procesar mi voz. No incluyas contraseñas ni números de documentos.',
    field:'Tu mensaje',placeholder:'¿Qué tienes en mente?…',
    send:'Enviar',sending:'Pensando…',verifying:'Verificando el modelo gratuito sin enviar tus mensajes…',verified:'El modelo gratuito con privacidad verificada está listo.',user:'Tú',coach:'Coach IA',ai:'Respuesta del modelo',wisdom:'Biblioteca de sabiduría',offline:'Pregunta preparada',crisis:'Pausa de seguridad',
    plan:'Posible siguiente paso — tú decides',evidence:'Basado en tus palabras',back:'Volver al coach',guided:'Usar sesión guiada',
    privacy:'El historial de invitado permanece solo en esta pestaña. Con tu consentimiento, fragmentos anteriores de tus propias palabras pueden acompañar los nuevos mensajes enviados al proveedor de IA. En cuentas verificadas, el texto se guarda automáticamente en privado al iniciar la sesión. El texto pendiente se cifra temporalmente en este navegador para recuperarlo tras un fallo de conexión. No se guarda audio.',
    login:'Inicia sesión en Holistic House antes de usar el modelo IA.',loginLink:'Abrir acceso',
    error:'No se recibió respuesta. Puedes volver a intentarlo.',
    unavailable:'La IA no está disponible. Esta pregunta es preparada, no generada por un modelo.',
    disabled:'La IA generativa no está activada.',config:'El servicio IA no está configurado.',limit:'Se agotó el límite del modelo gratuito.',
    protected:'No hay un modelo gratuito con privacidad verificada.',cost:'No se pudo verificar que el coste sea cero.',
    failed:'La respuesta IA no pasó la validación.',retry:'El servicio IA está temporalmente inaccesible.',goal:'Comienza por tu objetivo.',
  },
}
// Speech services receive only their minimum necessary data after a real
// Play gesture. Keep full disclosures in the optional Privacy details.
const avatarVisuals={
  mira:'warm',max:'clear',sofia:'calm',alex:'clear',merlin:'calm',harry:'clear',genie:'warm',caesar:'clear',
  lea:'calm',noah:'warm',iris:'warm',ray:'clear',
}
const avatarNotice={
  en:'Animated 2D coach · device voice, not a video call.',
  ru:'Анимированный 2D-коуч · голос устройства, не видеозвонок.',
  es:'Coach animado en 2D · voz del dispositivo, no videollamada.',
}

const sessionUi={
en:{choose:'Choose another coach',mode:'AI COACH · LIVE DIALOGUE',step:'Step',of:'of',topics:'What would you like to explore?',stress:'Relieve stress',energy:'Restore energy',relationships:'Improve relationships',goal:'My goal',goalPlaceholder:'Add or edit your goal…',type:'Write a message',keyboardShort:'Text',captions:'Toggle subtitles',captionsShort:'CC',replayShort:'Replay',end:'End session',replay:'Hear the coach reply',voice:'Start voice conversation',home:'Home',coaching:'My Coach',practice:'Practices',video:'Video',profile:'Profile',disclosure:'A fictional AI coach, not a therapist. For verified accounts, the session text is saved privately; guest sessions remain in this tab.',guided:'Use the guided session instead',stages:['Clarify','Explore','Awareness','New perspective','Options','Next step'],stageQuestion:'Conversation progress',safety:'Safety pause',chooseTopic:'Choose a topic to add it to your draft. Nothing is sent until you press Send.',typedGoal:'Your goal is added to your next sent message (text or voice). It is saved privately with your session if your account is verified.',goalDeferred:'Your goal was not included because the message is too long; it can be included with a shorter next message.'},
ru:{choose:'Выбрать другого коуча',mode:'AI-КОУЧ · ЖИВОЙ ДИАЛОГ',step:'Шаг',of:'из',topics:'Что хотите исследовать?',stress:'Снизить стресс',energy:'Вернуть энергию',relationships:'Улучшить отношения',goal:'Моя цель',goalPlaceholder:'Добавьте или измените цель…',type:'Написать сообщение',keyboardShort:'Текст',captions:'Переключить субтитры',captionsShort:'CC',replayShort:'Повтор',end:'Завершить сессию',replay:'Прослушать ответ коуча',voice:'Начать голосовой разговор',home:'Главная',coaching:'Мой коуч',practice:'Практики',video:'Видео',profile:'Профиль',disclosure:'Вымышленный AI-коуч, не психотерапевт. Текст сессии подтверждённого аккаунта сохраняется приватно; гостевой диалог остаётся в этой вкладке.',guided:'Перейти к пошаговой сессии',stages:['Прояснение','Исследование','Осознание','Новый взгляд','Варианты','Следующий шаг'],stageQuestion:'Прогресс разговора',safety:'Пауза для безопасности',chooseTopic:'Выберите тему — она добавится в черновик. Ничего не отправится без нажатия «Отправить».',typedGoal:'Цель добавится в ваше следующее отправленное сообщение (текстом или голосом). При подтверждённом аккаунте она сохраняется приватно вместе с сессией.',goalDeferred:'Цель не добавлена: сообщение слишком длинное. Она может войти в следующее короткое сообщение.'},
es:{choose:'Elegir otro coach',mode:'COACH IA · DIÁLOGO EN VIVO',step:'Paso',of:'de',topics:'¿Qué te gustaría explorar?',stress:'Reducir el estrés',energy:'Recuperar energía',relationships:'Mejorar relaciones',goal:'Mi objetivo',goalPlaceholder:'Añade o edita tu objetivo…',type:'Escribir mensaje',keyboardShort:'Texto',captions:'Activar o desactivar subtítulos',captionsShort:'CC',replayShort:'Repetir',end:'Terminar sesión',replay:'Escuchar la respuesta',voice:'Iniciar conversación por voz',home:'Inicio',coaching:'Mi coach',practice:'Prácticas',video:'Vídeo',profile:'Perfil',disclosure:'Coach ficticio de IA, no terapeuta. El texto de la sesión se guarda en privado en cuentas verificadas; las sesiones de invitado permanecen en esta pestaña.',guided:'Usar la sesión guiada',stages:['Aclarar','Explorar','Conciencia','Nueva perspectiva','Opciones','Siguiente paso'],stageQuestion:'Progreso de la conversación',safety:'Pausa de seguridad',chooseTopic:'Elige un tema para añadirlo al borrador. Nada se envía hasta pulsar Enviar.',typedGoal:'Tu objetivo se añadirá al próximo mensaje que envíes (por texto o voz). Se guarda en privado con tu sesión si tu cuenta está verificada.',goalDeferred:'El objetivo no se incluyó porque el mensaje es demasiado largo; podrás enviarlo en uno más corto.'}
}
const methodStepTitles={
  en:{
    topic:'Choose a topic',goal:'Clarify the goal',reality:'Explore the situation',options:'Explore possibilities',
    way_forward:'Choose a next step',review:'Reflect and review',wish:'Name a wish',outcome:'Desired outcome',
    internal_obstacle:'Inner obstacle',if_then:'If–then plan',scaling:'Where you are now',
    know_how:'What already helps',affirm_action:'Chosen action',preferred_future:'Preferred future',
    exceptions:'When it worked',strengths:'Strengths',experiment:'Small experiment',
    discover:'Discover',dream:'Imagine',design:'Create options',deliver:'Put into practice',
    complete:'Summary confirmed'
  },
  ru:{
    topic:'Выбор темы',goal:'Прояснение цели',reality:'Исследование ситуации',options:'Поиск возможностей',
    way_forward:'Выбор следующего шага',review:'Подведение итогов',wish:'Ваше желание',
    outcome:'Желаемый результат',internal_obstacle:'Внутреннее препятствие',if_then:'План «если — то»',
    scaling:'Оценка состояния',know_how:'Что уже помогает',affirm_action:'Выбранное действие',
    preferred_future:'Желаемое будущее',exceptions:'Когда уже получалось',
    strengths:'Ваши ресурсы',experiment:'Малый эксперимент',
    discover:'Исследование',dream:'Образ будущего',design:'Варианты решений',
    deliver:'Переход к действию',complete:'Итоги подтверждены'
  },
  es:{
    topic:'Elegir el tema',goal:'Aclarar el objetivo',reality:'Explorar la situación',options:'Explorar opciones',
    way_forward:'Elegir un paso',review:'Reflexión final',wish:'El deseo',outcome:'Resultado deseado',
    internal_obstacle:'Obstáculo interior',if_then:'Plan si–entonces',scaling:'Situación actual',
    know_how:'Lo que ya ayuda',affirm_action:'Acción elegida',preferred_future:'Futuro preferido',
    exceptions:'Cuando funcionó',strengths:'Fortalezas',experiment:'Pequeño experimento',
    discover:'Descubrir',dream:'Imaginar',design:'Diseñar opciones',deliver:'Poner en práctica',
    complete:'Resumen confirmado'
  }
}
const stageProgressHelp={
  en:'Stages advance when your own answers support the next method step, not because time passed or the coach spoke.',
  ru:'Этап меняется, когда ваши ответы подтверждают следующий шаг методики, а не из-за времени или слов коуча.',
  es:'Los pasos cambian cuando tus respuestas sustentan el siguiente paso del método, no por el tiempo ni por lo que diga el coach.'
}

const semanticStageTitles={
 en:{contact:'Contact & request',goal:'Goal',reality:'Reality',options:'Possibilities',integration:'Decision & integration'},
 ru:{contact:'Контакт и запрос',goal:'Цель',reality:'Реальность',options:'Возможности',integration:'Решение и интеграция'},
 es:{contact:'Contacto y solicitud',goal:'Objetivo',reality:'Realidad',options:'Posibilidades',integration:'Decisión e integración'}
}
const coachMethodNames={
 grow:'GROW',tgrow:'T-GROW',woop:'WOOP',oskar:'OSKAR',
 solution_focused:'Solution-focused',appreciative_inquiry:'Appreciative inquiry'
}
const transcriptUi={
  en:{heading:'Conversation · transcript',listening:'Listening',languageLabel:'Speech and coach voice language',autoLanguage:'Use page language',hint:'Your spoken words will appear here. Or type your reply below.',consentShort:'I agree to send my text to the eligible free AI; browser recognition may process my voice.',details:'Privacy and data processing'},
  ru:{heading:'Диалог · расшифровка',listening:'Слушаю',languageLabel:'Язык расшифровки и голоса коуча',autoLanguage:'Язык страницы',hint:'Здесь появятся ваши слова. Можно также написать ответ ниже.',consentShort:'Согласен(на) отправлять текст бесплатной AI-модели; браузер может обрабатывать мой голос.',details:'Приватность и обработка данных'},
  es:{heading:'Diálogo · transcripción',listening:'Escuchando',languageLabel:'Idioma de transcripción y voz del coach',autoLanguage:'Idioma de la página',hint:'Aquí aparecerán tus palabras. También puedes escribir abajo.',consentShort:'Acepto enviar mi texto a la IA gratuita; el navegador puede procesar mi voz.',details:'Privacidad y procesamiento'},
}
const geminiTextPrivacyDetails={
  ru:{free:'Вы отдельно соглашаетесь передавать текст этого диалога в Gemini Free. В бесплатном API Google может использовать содержание для улучшения моделей. При отказе текст не отправляется. Без автоматического перехода на платный тариф.',
    paid:'Текст этого разговора передаётся в Gemini Paid только после вашего согласия. По условиям платного API Google не использует отправленный контент для улучшения моделей. Расходы ограничены на сервере; автоматической смены тарифа нет.'},
  en:{free:'You separately consent to sending this dialogue text to Gemini Free. Google may use Free API content to improve its models. No content is sent until you consent; no automatic upgrade to Paid.',
    paid:'This conversation text goes to Gemini Paid only with your consent. Paid API content is not used to improve Google models. Server request caps apply; no automatic tier switch.'},
  es:{free:'Aceptas enviar este texto a Gemini gratuito. Google puede usar el contenido del nivel gratuito para mejorar sus modelos. Sin consentimiento no se envía el texto ni se cambia al plan de pago.',
    paid:'Este texto se envía a Gemini de pago solo con tu consentimiento. Google no lo usa para mejorar sus modelos. Hay límites de solicitudes y no se cambia automáticamente de plan.'},
}
const geminiVoicePrivacyDetails={
  ru:'При Play для распознавания микрофона могут использоваться браузер или Groq Whisper. Holistic House не сохраняет запись. Проверенный текст ответа коуча отправляется отдельно в выбранный Gemini TTS для озвучивания; бесплатный режим может использовать данные для улучшения моделей, платный — нет. В запросах к Interactions API отключено сохранение взаимодействий.',
  en:'On Play, microphone speech may be transcribed by the browser or Groq Whisper; Holistic House does not store the recording. Separately consented validated coach replies go to the chosen Gemini TTS for speech. Free API data may be used to improve models; Paid API data is not. Interactions API storage is disabled.',
  es:'Al pulsar Play, el navegador o Groq Whisper pueden transcribir el micrófono; Holistic House no guarda la grabación. Las respuestas validadas se envían a Gemini TTS seleccionado con consentimiento. El nivel gratuito puede usar datos para mejorar modelos y el de pago no. El almacenamiento de Interactions está desactivado.',
}
const voiceProviderDetails={
  en:'Play starts the conversation. On iPhone Safari, each short spoken answer may be sent to Groq Whisper under the verified free quota to transcribe, without storage by Holistic House. The audio provider has its own privacy policy. Browser speech recognition may process microphone audio. If a natural voice is available, coach-generated text is sent to Google Chirp or Fish Audio; Fish may use the text to train models. Holistic House does not store a microphone recording.',
  ru:'Нажатие Play начинает диалог. На iPhone Safari короткие голосовые ответы могут передаваться в Groq Whisper для расшифровки в пределах подтверждённого бесплатного лимита. Holistic House не сохраняет аудио; у провайдера своя политика конфиденциальности. Браузер может обрабатывать звук микрофона для распознавания речи. При доступности естественного голоса текст коуча передаётся Google Chirp или Fish Audio; Fish может использовать текст для обучения моделей. Holistic House не сохраняет запись микрофона.',
  es:'Play inicia el diálogo. En iPhone Safari, las respuestas breves pueden enviarse a Groq Whisper para transcribirlas dentro de la cuota gratuita verificada. Holistic House no almacena el audio; el proveedor tiene su propia política de privacidad. El navegador puede procesar el micrófono para reconocer voz. Si hay voz natural disponible, el texto del coach se envía a Google Chirp o Fish Audio; Fish puede usar ese texto para entrenar modelos. Holistic House no guarda ninguna grabación del micrófono.',
}
const voiceGateText={
 en:{title:'Before voice conversation',cancel:'Not now',agree:'Agree and talk',tapToHear:'Tap to hear the coach',playbackUnavailable:'Audio playback is unavailable in this browser. Try Safari or use text.',naturalUnavailable:'Quality coach voice is temporarily unavailable. Try again or type your message.'},
 ru:{title:'Перед голосовым разговором',cancel:'Не сейчас',agree:'Согласен и начать',tapToHear:'Нажмите, чтобы услышать коуча',playbackUnavailable:'В этом браузере не работает озвучивание. Попробуйте Safari или текстовый диалог.',naturalUnavailable:'Качественный голос коуча временно недоступен. Попробуйте ещё раз или напишите сообщение.'},
 es:{title:'Antes de hablar por voz',cancel:'Ahora no',agree:'Aceptar y hablar',tapToHear:'Toca para escuchar al coach',playbackUnavailable:'La reproducción de voz no está disponible aquí. Prueba Safari o escribe.',naturalUnavailable:'La voz natural del coach no está disponible ahora. Vuelve a intentarlo o escribe.'},
}
const keyInfoCopy={
  en:{title:'Key Information',show:'Show key information',hide:'Hide key information',finish:'Session Insight',goal:'Goal / Result',motivation:'Motivation',obstacles:'Obstacles',resources:'Resources',situation:'Current Situation',nextSteps:'Next Steps',complete:'Captured',partial:'Partly clarified',missing:'Not yet clarified'},
  ru:{title:'Ключевая информация',show:'Показать ключевую информацию',hide:'Скрыть ключевую информацию',finish:'Инсайт сессии',goal:'Цель / Результат',motivation:'Мотивация',obstacles:'Препятствия',resources:'Ресурсы',situation:'Текущая ситуация',nextSteps:'Следующие шаги',complete:'Получено',partial:'Частично',missing:'Не выяснено'},
  es:{title:'Información clave',show:'Mostrar información clave',hide:'Ocultar información clave',finish:'Insight de sesión',goal:'Objetivo / Resultado',motivation:'Motivación',obstacles:'Obstáculos',resources:'Recursos',situation:'Situación actual',nextSteps:'Próximos pasos',complete:'Recogido',partial:'Parcial',missing:'Sin aclarar'}
}
const protocolCopy={
  en:{title:'Your session protocol',subtitle:'Review and keep a private record of the conversation.',turns:'Recorded exchanges',empty:'No completed conversation turns to include yet.',download:'Download PDF',print:'Print / Open PDF',save:'Save in my private account',saving:'Saving…',saved:'Saved privately to your account',consent:'I agree to save this complete text dialogue in my private Holistic House account. Audio is not stored.',consentRequired:'Tick the box to save your protocol.',error:'Could not save this report. Download the PDF instead or try again.',pdfError:'Could not create the PDF. Your dialogue is still visible in this tab.',close:'Back to coaches',resume:'Continue conversation',privacy:'Only the conversation shown here is exported. AI suggestions are not confirmed decisions. No recording or hidden AI reasoning is included.',unsent:'There is an unfinished message or reply. Finish it before ending the session.',limit:'The dialogue is full. Finish and export the protocol before continuing.'},
  ru:{title:'Протокол вашей коучинг-сессии',subtitle:'Проверьте диалог и сохраните его для себя.',turns:'Реплики в протоколе',empty:'Пока нет завершённых реплик для протокола.',download:'Скачать PDF',print:'Распечатать / открыть PDF',save:'Сохранить в личном кабинете',saving:'Сохраняем…',saved:'Протокол сохранён в личном кабинете',consent:'Я согласен(на) сохранить весь текст этого диалога в личном кабинете Holistic House. Аудиозапись не сохраняется.',consentRequired:'Для сохранения в кабинете отметьте согласие.',error:'Не удалось сохранить отчёт. Скачайте PDF либо повторите попытку.',pdfError:'Не удалось создать PDF. Диалог остаётся в этой вкладке.',close:'Вернуться к коучам',resume:'Продолжить беседу',privacy:'В протокол попадают только отображённые здесь реплики. Предложения ИИ не считаются подтверждёнными решениями. Аудиозапись и скрытые рассуждения ИИ не включены.',unsent:'Есть незавершённая реплика. Дождитесь окончания ответа, затем завершите сессию.',limit:'Достигнут лимит реплик. Завершите сессию и сохраните протокол.'},
  es:{title:'Protocolo de tu sesión',subtitle:'Revisa y conserva una copia privada del diálogo.',turns:'Intervenciones guardadas',empty:'Aún no hay intervenciones terminadas.',download:'Descargar PDF',print:'Imprimir / abrir PDF',save:'Guardar en mi cuenta privada',saving:'Guardando…',saved:'Protocolo guardado en tu cuenta',consent:'Acepto guardar el texto completo del diálogo en mi cuenta privada de Holistic House. No se guarda audio.',consentRequired:'Acepta para guardar el protocolo.',error:'No fue posible guardar. Descarga el PDF o vuelve a intentarlo.',pdfError:'No se pudo crear el PDF. Tu diálogo sigue en esta pestaña.',close:'Volver a los coaches',resume:'Continuar hablando',privacy:'Solo se incluye el diálogo visible. Las sugerencias de IA no son decisiones confirmadas. No se incluye audio ni razonamiento oculto.',unsent:'Hay un turno sin terminar. Termínalo antes de cerrar.',limit:'Se alcanzó el límite de turnos. Termina y exporta el protocolo.'}
}
const quickTopics=[{id:'stress',icon:Leaf,art:'stones'},{id:'energy',icon:Zap,art:'sunrise'},{id:'relationships',icon:Heart,art:'lotus'}]
// Stationary without real microphone samples; bars respond only to input RMS.
const microphoneWaveGains=Object.freeze([.28,.36,.45,.57,.78,.64,.49,.74,.95,1.12,.81,.55,.39,.62,.87,1.05,.88,.68,.53,.72,.9,.59,.44,.33,.26])

const reasons={
  feature_disabled:'disabled',server_not_configured:'config',rate_limited:'limit',
  privacy_model_unavailable:'protected',cost_unverified:'cost',
  response_unverified:'failed',model_unavailable:'retry',
}
// Metadata-only read: never send a session transcript or microphone audio.
async function readGeminiEngineStatus(signal,accountId){
  try{
    const response=await fetch('/api/app/my-coach/engines',{
      credentials:'same-origin',cache:'no-store',signal,
      headers:accountId?{'X-HH-Account-ID':accountId}:{},
    })
    if(response.status===401||response.status===409)return {kind:'login'}
    if(!response.ok)return {kind:'unavailable'}
    const data=await response.json().catch(()=>null)
    if(data?.schema!=='HH_MY_COACH_ENGINES_V1'||typeof data.native_practice_access!=='boolean'||typeof data.native_free_owner!=='boolean')return {kind:'unavailable'}
    return {kind:'ok',capabilities:{
      gemini_free:data.gemini_free===true,gemini_paid:data.gemini_paid===true,
      gemini_tts_free:data.gemini_tts_free===true,
      gemini_tts_paid:data.gemini_tts_paid===true,
      gemini_live_free:data.gemini_live_free===true,
      standard_module_live:data.standard_module_live===true,
      standard_module_live_reason:data.standard_module_live_reason,
      native_practice_access:data.native_practice_access===true,
      native_free_owner:data.native_free_owner===true,
      clarity_live_ready:data.clarity_live_ready===true,
      speech_review_free:data.speech_review_free===true,
      speech_review_ordinary:data.speech_review_ordinary===true,
      speech_review_gemini:data.speech_review_gemini===true,
    }}
  }catch{return {kind:'unavailable'}}
}

const assistantText=(result)=>result.mode==='ai'
  ? typeof result.message==='string'&&!coachLooksLikeProtocolText(result.message)?result.message:''
  : [result.reflection,result.hypothesis,result.question].filter(Boolean).join('\n\n')

const sessionRatingCopy={
  en:{title:'How was your coach?',subtitle:'Your feedback helps improve future sessions.',character:'Character',intelligence:'Intelligence',impression:'Overall impression',send:'Send rating',sending:'Saving…',saved:'Thank you — your rating was saved privately.',error:'Could not save your rating. You can retry or skip.',skip:'Skip',done:'Done',stars:'Overall rating',privacy:'Only numeric ratings are saved in your private account. No conversation text or audio is sent.'},
  ru:{title:'Оцените работу коуча',subtitle:'Ваш отзыв помогает улучшать коучинг.',character:'Характер',intelligence:'Интеллект',impression:'Общее впечатление',send:'Отправить оценку',sending:'Сохраняем…',saved:'Спасибо! Ваша оценка сохранена приватно.',error:'Не удалось сохранить оценку. Можно повторить или пропустить.',skip:'Пропустить',done:'Готово',stars:'Оценка коуча',privacy:'В вашем закрытом профиле сохраняются только числовые оценки — без текста разговора и аудио.'},
  es:{title:'Valora a tu coach',subtitle:'Tu opinión ayuda a mejorar las sesiones.',character:'Carácter',intelligence:'Inteligencia',impression:'Impresión general',send:'Enviar valoración',sending:'Guardando…',saved:'Gracias. Se guardó tu valoración de forma privada.',error:'No se pudo guardar. Puedes reintentar u omitir.',skip:'Omitir',done:'Listo',stars:'Valoración del coach',privacy:'Solo se guardan números en tu cuenta privada; no se envían conversaciones ni audio.'},
}

const connectionRatingCopy={
 en:{title:'Quality of contact (optional)',unanswered:'Not answered',heard:'I felt heard',understood:'The coach understood me',comfort:'I felt comfortable speaking openly',pace:'The coach respected my pace and choices',useful:'The conversation was useful'},
 ru:{title:'Качество контакта (необязательно)',unanswered:'Без оценки',heard:'Меня услышали',understood:'Коуч правильно понял меня',comfort:'Мне было комфортно говорить открыто',pace:'Коуч уважал мой темп и выбор',useful:'Разговор был полезным'},
 es:{title:'Calidad del contacto (opcional)',unanswered:'Sin respuesta',heard:'Me sentí escuchado/a',understood:'El coach me comprendió',comfort:'Me sentí a gusto hablando',pace:'El coach respetó mi ritmo y elección',useful:'La conversación fue útil'}
}
const connectionRatingKeys=['heard','understood','comfort','pace','useful']

const checkpointMemoryCopy={
  en:{show:'View saved answer',label:'Saved answer from an earlier session',no_match:'No saved answer for this checkpoint.',not_authorized:'Allow sensitive memory in Memory permissions to view saved answers.',partial:'Only part of your selected memory could be checked.',unavailable:'The saved answer is unavailable.'},
  ru:{show:'Посмотреть сохранённый ответ',label:'Сохранённый ответ из прошлой сессии',no_match:'Для этого пункта нет сохранённого ответа.',not_authorized:'Разрешите чувствительную память в настройках, чтобы просматривать сохранённые ответы.',partial:'Удалось проверить только часть выбранной памяти.',unavailable:'Сохранённый ответ недоступен.'},
  es:{show:'Ver respuesta guardada',label:'Respuesta guardada de una sesión anterior',no_match:'No hay una respuesta guardada para este punto.',not_authorized:'Activa el permiso de memoria sensible para ver las respuestas guardadas.',partial:'Solo se pudo revisar una parte de tu memoria seleccionada.',unavailable:'La respuesta guardada no está disponible.'},
}
const protocolMemoryCopy={
  en:{select:'Keep confirmed answers from this session in My Memory',saved:n=>'Added to My Memory: '+n+'.',
    partial:n=>'Added to My Memory: '+n+'. My Memory reached its limit.',no_change:'No new confirmed answers were added.',
    already_saved:'This protocol was already saved. Check My Memory for its answers.',
    not_authorized:'Memory permissions no longer allow this selection.',stale_consent:'Memory permissions changed. You can select answers later in My Memory.',unavailable:'The protocol was saved. Adding its answers to My Memory was unavailable.'},
  ru:{select:'Сохранить подтверждённые ответы этой сессии в Моей памяти',saved:n=>'Добавлено в Мою память: '+n+'.',
    partial:n=>'Добавлено: '+n+'. Достигнут лимит Моей памяти.',no_change:'Новых подтверждённых ответов для памяти нет.',
    already_saved:'Протокол уже сохранён. Проверьте его ответы в Моей памяти.',
    not_authorized:'Текущие разрешения не позволяют добавить ответы в память.',stale_consent:'Разрешения памяти изменились. Ответы можно выбрать позже в Моей памяти.',unavailable:'Протокол сохранён. Добавить ответы в Мою память не удалось.'},
  es:{select:'Guardar las respuestas confirmadas de esta sesión en Mi memoria',saved:n=>'Respuestas añadidas a Mi memoria: '+n+'.',
    partial:n=>'Respuestas añadidas: '+n+'. Se alcanzó el límite de Mi memoria.',no_change:'No se añadieron nuevas respuestas confirmadas.',
    already_saved:'Este protocolo ya estaba guardado. Comprueba sus respuestas en Mi memoria.',
    not_authorized:'Los permisos actuales no permiten añadir estas respuestas.',stale_consent:'Los permisos de memoria cambiaron. Puedes seleccionar las respuestas después en Mi memoria.',unavailable:'El protocolo se guardó. No se pudieron añadir sus respuestas a Mi memoria.'},
}
function CoachCheckpointMemory({accountId,id,revision,promptId,locale}){
  const text=checkpointMemoryCopy[locale]||checkpointMemoryCopy.en
  const pending=useRef(null),[busy,setBusy]=useState(false),[result,setResult]=useState(null)
  useEffect(()=>{
    function hide(){
      if(!document.hidden)return
      pending.current?.abort()
      pending.current=null
      setResult(null);setBusy(false)
    }
    document.addEventListener('visibilitychange',hide)
    return()=>{
      document.removeEventListener('visibilitychange',hide)
      pending.current?.abort()
    }
  },[])
  async function read(){
    if(!accountId||pending.current)return
    const controller=new AbortController()
    pending.current=controller;setBusy(true);setResult(null)
    try{
      const value=await appFetch('my-coach/draft',{action:'course-gate-recall',consent:true,id,revision,promptId},'POST',
        {accountId,signal:controller.signal})
      if(!controller.signal.aborted)setResult(value)
    }catch{
      if(!controller.signal.aborted)setResult({status:'unavailable'})
    }finally{
      if(pending.current===controller){pending.current=null;setBusy(false)}
    }
  }
  return <aside>
    <button type="button" disabled={busy} onClick={()=>void read()}>{text.show}</button>
    {result&&<div aria-live="polite">{result.status==='ok'&&result.item?
      <><small>{text.label} · {result.item.sessionEndedAt.slice(0,10)}</small><p>{result.item.value}</p></>:
      <p>{text[result.status]||text.unavailable}</p>}</div>}
  </aside>
}

export default function MyCoachLiveDialogue({expressAvailable=false,locale='en',personaId='mira',settings={},methodPreference,onClose,onGuided,initialGoalCourseId=null,initialBusinessCourseId=null,businessRunId=null,continueAcquaintance=false,clarityDay=null,courseRunId=null,channelEntry=null}){
  const writtenChatEntry=channelEntry?.kind==='written-chat'
  const exactChannelDraftId=channelEntry?.draftId||null
  const lang=copy[locale]?locale:'en',t=copy[lang]
  const persona=getCoachPersona(personaId)
  const [draft,setDraft]=useState('')
  const [speechReviewConsent,setSpeechReviewConsent]=useState(false)
  const [speechReviewAll,setSpeechReviewAll]=useState(false)
  const observationBudgetRef=useRef({sessionId:null,count:0})
  const [speechReviewProvider,setSpeechReviewProvider]=useState('groq')
  const geminiReviewOffered=process.env.NEXT_PUBLIC_HH_MY_COACH_GEMINI_TRANSCRIBE_ENABLED==='true'
  const [speechReviews,setSpeechReviews]=useState([])
  const [lastSpeechReviewModel,setLastSpeechReviewModel]=useState('')
  const visibleSpeechReviews=speechReviews.filter(visibleSpeechReview)
  const speechReviewActivity=visibleSpeechReviews.map(row=>row.id+':'+(row.pending?'pending':row.candidate?'candidate':'review')).join('|')
  const speechReviewSerial=useRef(0)
  const speechDictionaryRef=useRef(null),speechDictionaryRequest=useRef(null)
  const [speechDictionaryState,setSpeechDictionaryState]=useState('off')
  const speechAmendmentsRef=useRef([])
  const [speechAmendments,setSpeechAmendments]=useState([])
  function restoreSpeechAmendments(value){const rows=value||[];speechAmendmentsRef.current=rows;setSpeechAmendments(rows)}
  useEffect(()=>{setSpeechReviews([]);setLastSpeechReviewModel('');setSpeechReviewConsent(false);setSpeechReviewAll(false);setSpeechReviewProvider('groq')},[personaId,locale])
  const [moduleExpanded,setModuleExpanded]=useState(true)
  const [modulePortrait,setModulePortrait]=useState(true)
  const [legacyDionVideoStyle,setLegacyDionVideoStyle]=useState('seated')
  const [viewExpanded,setViewExpanded]=useState(true)
  // Public greeting remains a separate, free pre-session screen. No Google
  // token, microphone or coaching clock starts until the user opts in.
  const [greetingAccepted,setGreetingAccepted]=useState(false)
  // The public feed marker never changes the selected coach or starts a session.
  const [feedOrigin,setFeedOrigin]=useState(false)
  useEffect(()=>{
    const sync=()=>setFeedOrigin(isCoachFeedOrigin(window.location.pathname+window.location.search+window.location.hash))
    sync();window.addEventListener('hashchange',sync)
    return()=>window.removeEventListener('hashchange',sync)
  },[personaId,lang])
  const greetingEntered=useRef(false)
  const [expressOpen,setExpressOpen]=useState(false)
  const startFreshVoiceRef=useRef(null)
  const [selectedMethod,setSelectedMethod]=useState(()=>methodPreference&&resolveCoachMethodId(personaId,methodPreference)||'')
  const [methodSession,setMethodSession]=useState(null)
  const [emotionRelease,setEmotionRelease]=useState(null)
  const [emotionDecision,setEmotionDecision]=useState(null)
  const [emotionSuspended,setEmotionSuspended]=useState(false)
  const emotionReleaseRef=useRef(null)
  const emotionMethodScope=useRef(null)
  emotionMethodScope.current={personaId,sessionId:methodSession?.methodSessionId||null,accountId:methodSession?.accountId||null}
  // Visual state is local to this accepted visit. Never add it to turns,
  // protocol drafts, shared memory, Daybook or provider messages.
  function applyEmotionResponse(result,{initial=false,sessionId=null,entry=null}={}){
    // A delayed accepted handshake still has the old render's closure. Fence
    // its optional visuals against the current visit before pinning or pausing.
    const scope=emotionMethodScope.current
    if(scope?.personaId!==personaId)return
    if(entry){
      if(currentAcquaintanceEntry.current!==entry||protocolOwnerRef.current!==entry.accountId)return
    }else{
      const receivedSession=sessionId||result?.emotionState?.sessionId||emotionReleaseRef.current?.sessionId
      if(currentAcquaintanceEntry.current||!methodSession||scope.sessionId!==methodSession.methodSessionId||
         scope.accountId!==methodSession.accountId||!scope.sessionId||scope.sessionId!==receivedSession||
         scope.accountId!==protocolOwnerRef.current)return
    }
    const previous=emotionReleaseRef.current
    const candidate=result?.emotionVideo
    if(initial&&candidate?.personaId===personaId&&candidate.sessionId===sessionId&&
       candidate.status==='published'&&candidate.enabled===true){
      if(!previous||previous.sessionId!==candidate.sessionId){
        emotionReleaseRef.current=candidate;setEmotionRelease(candidate);setEmotionDecision(null);setEmotionSuspended(false)
      }else if(previous.releaseId!==candidate.releaseId||previous.revision!==candidate.revision){
        setEmotionSuspended(true);return
      }
    }
    const pinned=emotionReleaseRef.current
    const state=result?.emotionState
    if(!pinned)return
    if(!state?.enabled||state.sessionId!==pinned.sessionId||state.releaseId!==pinned.releaseId){
      setEmotionSuspended(true);return
    }
    if(state.decision?.personaId!==personaId||state.decision.sessionId!==pinned.sessionId)return
    setEmotionDecision(old=>!old||state.decision.sequence>old.sequence?state.decision:old)
    if(!previous||previous===pinned)setEmotionSuspended(false)
  }
  useEffect(()=>{
    emotionReleaseRef.current=null;setEmotionRelease(null);setEmotionDecision(null);setEmotionSuspended(false)
  },[personaId,methodSession?.methodSessionId,methodSession?.accountId])
  const methodHandshake=useRef(null)
  const directRecovery=useRef(null)
  const directRecoveryOrigin=useRef(null)
  const protocolOwnerRef=useRef(null)
  if(!directRecovery.current)directRecovery.current=createCoachDirectRecoveryClient(()=>protocolOwnerRef.current)
  const [coachProfileOpen,setCoachProfileOpen]=useState(false)
  const coachProfileOpenRef=useRef(false)
  const [speechPreview,setSpeechPreview]=useState('')
  const [streamingPreview,setStreamingPreview]=useState('')
  // Native duplex Gemini Live is the preferred coach; no mic opens on mount.
  const [coachEngine,setCoachEngine]=useState('gemini_live_free')
  const engineManuallySelectedRef=useRef(false)
  const [geminiCapabilities,setGeminiCapabilities]=useState({
    gemini_free:false,gemini_paid:false,gemini_tts_free:false,gemini_tts_paid:false,
    gemini_live_free:false,standard_module_live:false,clarity_live_ready:false,speech_review_free:false,speech_review_gemini:false,speech_review_ordinary:false,
  })
  const [nativeOwnerStatus,setNativeOwnerStatus]=useState(null)
  const geminiAvailabilityInFlightRef=useRef(null)
  const [geminiConsent,setGeminiConsent]=useState(false)
  const [geminiLiveConsent,setGeminiLiveConsent]=useState(false)
  const [liveDirectorProgress,setLiveDirectorProgress]=useState(null)
  const [geminiVoiceTier,setGeminiVoiceTier]=useState('existing')
  const [geminiVoiceConsent,setGeminiVoiceConsent]=useState(false)
  // Explicit auditions are scoped by both persona and language; defaults are owner-approved.
  const [geminiVoiceByLocale,setGeminiVoiceByLocale]=useState({})
  const [streamingReady,setStreamingReady]=useState(false)
  const [cloudAvailable,setCloudAvailable]=useState(false)
  const [cloudAgreed,setCloudAgreed]=useState(false)
  const [cloudProvider,setCloudProvider]=useState(null)
  // Route language is authoritative on entry; the visitor may explicitly
  // switch languages without changing the rest of the site's navigation.
  // Never silently pick the iPhone's language over /en, /ru or /es.
  const [sessionPin,setSessionPin]=useState(null)
  const [speechLocale,setSpeechLocale]=useState(lang)
  useEffect(()=>{setSpeechLocale(lang)},[lang])
  const conversationLang=sessionPin?.locale||(['en','ru','es'].includes(speechLocale)?speechLocale:lang)
  useEffect(()=>{
    speechDictionaryRequest.current?.abort();speechDictionaryRequest.current=null;speechDictionaryRef.current=null;setSpeechDictionaryState('off')
    setSpeechReviews(rows=>rows.map(row=>({...row,previous:''})))
    return()=>{speechDictionaryRequest.current?.abort();speechDictionaryRequest.current=null;speechDictionaryRef.current=null}
  },[personaId,conversationLang])
  const [showCaptions,setShowCaptions]=useState(false)
  const [turns,setTurns]=useState([])
  const turnsRef=useRef(turns),tarotLivePromptRef=useRef(null)
  const [traversal,setTraversal]=useState(null)
  const traversalStart=traversal?.startTurnIndex??0
  const activeTurns=traversalStart?turns.slice(traversalStart):turns
  // Every transcript mutation updates this ref synchronously before React renders.
  const turnRequestRef=useRef(0)
  const inFlightClientRef=useRef(null) // client message awaiting a genuine coach reply
  const [protocolOpen,setProtocolOpen]=useState(false)
  const [memorySettingsRevision,setMemorySettingsRevision]=useState(null)
  const [protocolMemorySelected,setProtocolMemorySelected]=useState(false)
  const [protocolMemoryResult,setProtocolMemoryResult]=useState(null)
  const protocolMemoryRevisionRef=useRef(undefined)
  const memoryCopy=protocolMemoryCopy[lang]
  const memoryMessage=protocolMemoryResult&&(memoryCopy[protocolMemoryResult.status]||memoryCopy.unavailable)
  const [earlyExit,setEarlyExit]=useState(null),[earlyExitBusy,setEarlyExitBusy]=useState(false),[earlyExitError,setEarlyExitError]=useState(false)
  const earlyExitBusyRef=useRef(false)
  const [protocolEditing,setProtocolEditing]=useState(false)
  const [ratingOpen,setRatingOpen]=useState(false)
  const [rating,setRating]=useState({stars:0,character:3,intelligence:3,impression:3,connection:{}})
  const [ratingSaving,setRatingSaving]=useState(false)
  const [ratingSaved,setRatingSaved]=useState(false)
  const [ratingError,setRatingError]=useState(false)
  const [autoSaveEnabled,setAutoSaveEnabled]=useState(false)
  const [autoArchive,setAutoArchive]=useState(null),autoArchiveAttempt=useRef(null)
  const [restoredDraft,setRestoredDraft]=useState(false)
  const [freshPrivateProfile,setFreshPrivateProfile]=useState(false)
  const [courseGate,setCourseGate]=useState(null),courseGateRef=useRef(null)
  const [courseGateRecallEnabled,setCourseGateRecallEnabled]=useState(false)
  const [courseGateEnabled,setCourseGateEnabled]=useState(false),[courseGateBusy,setCourseGateBusy]=useState(false),courseGateBusyRef=useRef(false)
  const [courseGateError,setCourseGateError]=useState(false),courseGateAttemptRef=useRef(null)
  const [courseGateAnswer,setCourseGateAnswer]=useState('')
  const [courseResumeRequired,setCourseResumeRequired]=useState(false)
  const [restoredClarityTimeKnown,setRestoredClarityTimeKnown]=useState(false)
  const [restoredRelay,setRestoredRelay]=useState(false)
  const [restoredPrivateVoice,setRestoredPrivateVoice]=useState(false)
  const [restoredStandardVoice,setRestoredStandardVoice]=useState(false)
  const [restoredWrittenChat,setRestoredWrittenChat]=useState(false)
  const privateTextOnly=(restoredDraft&&!restoredRelay)||freshPrivateProfile||scenarioModuleRequiresDedicatedRuntime(initialGoalCourseId)||Boolean(courseGate)||courseGateBusy||Boolean(courseGateAttemptRef.current)
  const initialDraftRevision=useRef(0)
  const restoredOpeningScope=useRef(null),restoredProfileCheckin=useRef(null),restoredMethod=useRef(null)
  // Only the existing server-verified archive may supply a structured result.
  // Keep the opaque proof in the local private-save path, never model context.
  const restoredProfileProof=useRef(null)
  const [profileV3,setProfileV3]=useState(null),profileV3Ref=useRef(null)
  const [profileV3Enabled,setProfileV3Enabled]=useState(false)
  const [profileV3CanStart,setProfileV3CanStart]=useState(false)
  const [profileV3Busy,setProfileV3Busy]=useState(false),profileV3BusyRef=useRef(false)
  const [profileV3Fault,setProfileV3Fault]=useState(false),profileV3FaultRef=useRef(false)
  const [profileV3Pending,setProfileV3Pending]=useState(null),profileV3PendingRef=useRef(null),profileActionOutboxRef=useRef(null),profileRecoveryPendingRef=useRef(null),profileRetryBlockedRef=useRef(false),profileRetryBudgetRef=useRef(0)
  const [profileV3Error,setProfileV3Error]=useState(false)
  const [profileV3Answer,setProfileV3Answer]=useState(''),[profileV3Correction,setProfileV3Correction]=useState('')
  const privateResumeVoice=restoredDraft&&(restoredPrivateVoice||restoredStandardVoice)&&!restoredRelay&&!freshPrivateProfile&&
    !profileV3&&!profileV3Busy&&!profileV3Fault&&!courseGate&&!courseGateBusy&&!courseGateAttemptRef.current
  const resumeInFlight=useRef(false)
  const [resumeList,setResumeList]=useState(null)
  const [,refreshGreetingClarity]=useState(0)
  const greetingClarityScope=useRef(null),greetingClarityReader=useRef(null)
  if(!greetingClarityReader.current)greetingClarityReader.current=createClarityGreetingPreflight({
    readScope:()=>greetingClarityScope.current,onState:()=>refreshGreetingClarity(value=>value+1),
  })
  const [draftRecovery,setDraftRecovery]=useState(null)
  const draftRecoveryRef=useRef(null)
  const [freshRecovery,setFreshRecovery]=useState(null)
  const [trainingPreview,setTrainingPreview]=useState(null)
  const freshRecoveryRef=useRef(null)
  const freshRecoveryAttempt=useRef(null)
  const standardOutputRef=useRef(null)
  const standardRelayScopeRef=useRef(null),standardRelayAttemptRef=useRef(null)
  const continuationOpened=useRef(false)
  const [resumePending,setResumePending]=useState(false)
  const [restoredQuestion,setRestoredQuestion]=useState(null)
  const resumeLoadedFor=useRef(null)
  const checkpointNowRef=useRef(null),manualDraftSaveRef=useRef(false)
  const [resumeBusy,setResumeBusy]=useState(false)
  const [resumeError,setResumeError]=useState(false)
  const [autoSaveStatus,setAutoSaveStatus]=useState('idle')
  const autoSaveRef=useRef(false),autoSaveQueueRef=useRef(null),draftMountedRef=useRef(true),draftOutboxRef=useRef(null),draftDiscardOutboxRef=useRef(null)
  const headerBackPendingRef=useRef(false)
  useEffect(()=>{draftMountedRef.current=true;return()=>{checkpointNowRef.current?.({freeze:true,closing:true});draftMountedRef.current=false;retireGeminiAvailabilityCheck()}},[])
  const [courseFieldReview,setCourseFieldReview]=useState(null)
  const [protocolSummary,setProtocolSummary]=useState('')
  const [protocolNextStep,setProtocolNextStep]=useState('')
  const [protocolSaving,setProtocolSaving]=useState(false)
  const [protocolSaved,setProtocolSaved]=useState(false)
  const [protocolSaveLocked,setProtocolSaveLocked]=useState(false)
  const protocolSaveSnapshotRef=useRef(null)
  const protocolSaveRequestRef=useRef(null)
  const protocolSaveInFlightRef=useRef(false)
  // Bind private writes to the verified account before any dialogue is collected.
  // Do not rebind an existing in-tab transcript after a sign-in/account change.
  const [protocolOwnerReady,setProtocolOwnerReady]=useState(false)
  useEffect(()=>()=>{standardOutputRef.current?.cancel()},[personaId,conversationLang,protocolOwnerReady])
  const [protocolError,setProtocolError]=useState('')
  const [protocolFinishedAt,setProtocolFinishedAt]=useState(null)
  const protocolIdRef=useRef(null)
  const chatReceipt=useCoachChatLiveReceipt({enabled:writtenChatEntry&&greetingAccepted&&protocolOwnerReady&&autoSaveEnabled&&autoSaveStatus==='saved',accountId:protocolOwnerRef.current,coachId:personaId,draftId:protocolIdRef.current,turns})
  const relayClockRef=useRef(null),protocolOriginPersonaRef=useRef(null)
  const draftClockRef=useRef(null),draftClockSnapshotRef=useRef(null),draftClockCanRunRef=useRef(()=>false)
  const [draftClockSnapshot,setDraftClockSnapshot]=useState(null)
  const clarityBatchRef=useRef(null)
  const [clarityBatch,setClarityBatch]=useState(null)
  const [restoredCourseRunId,setRestoredCourseRunId]=useState(null)
  const activeCourseRunId=restoredCourseRunId||courseRunId
  const protocolStartedRef=useRef(null)
  const [sessionClockStarted,setSessionClockStarted]=useState(false)
  // Connected-session marker contains a persona ID only, never user data.
  // Gemini sets this consent flag only after an actual Live setupComplete.
  useEffect(()=>{
    if(geminiLiveConsent&&sessionClockStarted)
      markCoachGreetingConnected(personaId)
  },[geminiLiveConsent,sessionClockStarted,personaId])
  const [introComplete,setIntroComplete]=useState(false)
  const [activeSessionSeconds,setActiveSessionSeconds]=useState(0)
  const activeClockRef=useRef(null)
  if(!activeClockRef.current)activeClockRef.current=createCoachActiveClock()
  // Separate advisory contact clock; never added to the paid/course ledger.
  const contactClockRef=useRef(null)
  if(!contactClockRef.current)contactClockRef.current=createCoachActiveClock()
  const [contactElapsedSeconds,setContactElapsedSeconds]=useState(0)
  const voicePauseRef=useRef(false),pauseActionRef=useRef(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [authRequired,setAuthRequired]=useState(false)
  const [readiness,setReadiness]=useState({status:'unavailable',reason:''})
  const [paused,setPaused]=useState(false)
  const [voiceState,setVoiceState]=useState({phase:'idle',beat:0})
  const [outputMuted,setOutputMuted]=useState(false)
  const outputMutedRef=useRef(false)
  outputMutedRef.current=outputMuted
  const [moreOptionsOpen,setMoreOptionsOpen]=useState(false)
  const reactionActivity=useCoachReactionActivity(voiceState.phase,personaId)
  const voicePaused=voiceState.phase==='paused'
  const [editablePlan,setEditablePlan]=useState('')
  const [selectedGoal,setSelectedGoal]=useState('')
  const goalTopic=clarityDay||courseRunId||businessRunId?null:goalTopicById(initialGoalCourseId)
  const [selectedCourseId,setSelectedCourseId]=useState(()=>channelEntry?INTRODUCTORY_COACH_SESSION_ID:clarityCourseId(clarityDay)||businessDaybookCoachSession(initialBusinessCourseId)?.id||goalTopic?.id||DEFAULT_COACH_COURSE_SESSION_ID)
  const [acquaintanceEntry,setAcquaintanceEntry]=useState(null)
  const [miniEntry,setMiniEntry]=useState(null),miniPreparation=useRef(null)
  useEffect(()=>{
    setMiniEntry(null)
    return()=>{miniPreparation.current?.controller.abort();miniPreparation.current=null}
  },[personaId,conversationLang,protocolOwnerReady,protocolOwnerRef.current])
  const [freePilotAccount,setFreePilotAccount]=useState(null)
  const [freePilotPreview,setFreePilotPreview]=useState(null)
  const acquaintanceEncounterRef=useRef(null)
  const acquaintanceSnapshotRef=useRef(null)
  const acquaintanceVoiceEnd=useRef(null)
  const currentAcquaintanceEntry=useRef(null)
  currentAcquaintanceEntry.current=acquaintanceEntry
  const [acquaintanceArchive,setAcquaintanceArchive]=useState(null)
  const acquaintanceTextOperation=useRef(null)
  const acquaintanceReviewOperation=useRef(null)
  const acquaintanceBusyRef=useRef(false)
  const [acquaintanceSnapshot,setAcquaintanceSnapshot]=useState(null)
  const [acquaintanceLoading,setAcquaintanceLoading]=useState(true)
  const [acquaintanceTextBusy,setAcquaintanceTextBusy]=useState(false)
  const [acquaintanceResult,setAcquaintanceResult]=useState(null)
  const [acquaintanceDeadline,setAcquaintanceDeadline]=useState(null)
  const [acquaintanceRemaining,setAcquaintanceRemaining]=useState(COACH_ACQUAINTANCE_TARGET_SECONDS)
  const [acquaintanceError,setAcquaintanceError]=useState('')
  const clarityTimeLimit=useRef(false)
  const [clarityHomeworkAccepted,setClarityHomeworkAccepted]=useState(false)
  const lastSharedGoalRef=useRef('')
  const modelProbeRef=useRef({lastAttempt:0,controller:null})
  const semanticHintsRef=useRef([]) // short-lived in-tab hints only; not persisted or exported
  const [replaying,setReplaying]=useState(false)
  const [ratedCoachAnswer,setRatedCoachAnswer]=useState(null)
  const [coachQualityPending,setCoachQualityPending]=useState(false)
  const [coachQualityError,setCoachQualityError]=useState(false)
  const [replayBlocked,setReplayBlocked]=useState(false)
  const [playbackNotice,setPlaybackNotice]=useState('')
  const [standardHandoffFailed,setStandardHandoffFailed]=useState(false)
  useEffect(()=>{
    if(voiceState.phase==='listening'||voiceState.phase==='speaking')setStandardHandoffFailed(false)
  },[voiceState.phase])
  const pending=useRef(null),composerRef=useRef(null),transcriptRef=useRef(null)
  const entryChatOptionsRef=useRef(null),entryChatInputRef=useRef(null),writtenSendRef=useRef(null)
  const [greetingIdentity,setGreetingIdentity]=useState({status:'loading',name:''})
  const [greetingIdentityAttempt,setGreetingIdentityAttempt]=useState(0)
  const [engineAttempt,setEngineAttempt]=useState(0)
  const entryAccess=protocolOwnerReady&&nativeOwnerStatus?.accountId===protocolOwnerRef.current?nativeOwnerStatus:null
  function retryEntryAccess(){
    if(greetingAccepted||protocolStartedRef.current||turnsRef.current.length||!entryAccess?.failure)return
    if(entryAccess.failure==='login'){retryGreetingIdentity();return}
    // A network retry only checks metadata. Keep the account and its history.
    setNativeOwnerStatus(null)
    setEngineAttempt(attempt=>attempt+1)
  }
  function retireGeminiAvailabilityCheck(){
    const pending=geminiAvailabilityInFlightRef.current
    geminiAvailabilityInFlightRef.current=null
    pending?.controller.abort()
  }
  function retryGreetingIdentity(){
    if(greetingAccepted||protocolStartedRef.current||turnsRef.current.length)return
    retireGeminiAvailabilityCheck()
    protocolOwnerRef.current=null
    if(writtenChatEntry)setDraft('')
    setProtocolOwnerReady(false)
    setNativeOwnerStatus(null)
    setGeminiCapabilities({})
    setGreetingIdentity({status:'loading',name:''})
    setGreetingIdentityAttempt(attempt=>attempt+1)
  }
  const [privateRecall,setPrivateRecall]=useState(null)
  const [entryMemoryGrant,setEntryMemoryGrant]=useState(null)
  const [entryContextTopic,setEntryContextTopic]=useState('')
  const entryMemoryRequest=useRef(null)
  useEffect(()=>()=>{entryMemoryRequest.current?.abort();entryMemoryRequest.current=null},[])
  async function approveEntryMemory(approved){
    entryMemoryRequest.current?.abort()
    entryMemoryRequest.current=null
    const owner=protocolOwnerRef.current,provider=memoryProvider
    if(!approved||!owner||!coachPrivateMemoryRecipient(provider)){setEntryMemoryGrant(null);return}
    const controller=new AbortController()
    entryMemoryRequest.current=controller
    setEntryMemoryGrant({owner,provider,status:'loading'})
    const timeout=setTimeout(()=>controller.abort(),4500)
    try{
      const consent={sessionAccepted:true,providerSharing:true,priorSessions:true}
      const contextSessionToken=entryContextTopic&&contextSession?.accountId===owner&&!contextSession.expired&&
        contextSession.expiresAt>Date.now()?contextSession.token:undefined
      const scope=entryContextTopic?{topicKey:entryContextTopic,...(contextSessionToken?{contextSessionToken}:{})}:{}
      const result=await appFetch('my-coach/staged-memory',{stage:'identity',provider,entry:true,consent,...scope},'POST',{accountId:owner,signal:controller.signal})
      if(entryMemoryRequest.current!==controller||protocolOwnerRef.current!==owner)return
      if(result?.schema!=='hh-my-coach-staged-memory-v1'||result.stage!=='identity'||
         typeof result.stageToken!=='string'||!result.stageToken||result.stageToken.length>140)throw Error('INVALID_STAGE')
      const reviewed=result.prior?.previous?.[0]
      const topic=reviewed?.topic||result.prior?.foundation?.topic
      const reviewedEntry=reviewed?.provenance==='client_reviewed_dialogue'?{provenance:reviewed.provenance,date:reviewed.date,topic:String(reviewed.topic||'').slice(0,120),clientConclusions:String(reviewed.clientConclusions||'').slice(0,160),clientNextStep:String(reviewed.clientNextStep||'').slice(0,160)}:null
      setEntryMemoryGrant({owner,provider,status:'ready',token:result.stageToken,scope,topic:typeof topic==='string'?topic.slice(0,140):'',reviewedEntry})
      setContextPaused(false)
    }catch{
      if(entryMemoryRequest.current===controller&&protocolOwnerRef.current===owner)
        setEntryMemoryGrant({owner,provider,status:'unavailable'})
    }finally{clearTimeout(timeout)}
  }
  const recallRequestRef=useRef(null)
  useEffect(()=>()=>recallRequestRef.current?.abort(),[])
  const namePreferenceVersion=useRef(null),nameCorrectionRef=useRef(null),confirmedNameRef=useRef('')
  const [allowOpeningPrior,setAllowOpeningPrior]=useState(false)
  const [stagedMemory,setStagedMemory]=useState(null)
  // A private preview is latched at the exact conversational turn at which
  // consented data was loaded. Earlier numbers cannot be reassigned to axes.
  const [profileReviewStart,setProfileReviewStart]=useState(null)
  const [contextTopic,setContextTopic]=useState('')
  const [contextAssessments,setContextAssessments]=useState(false)
  const [contextPaused,setContextPaused]=useState(false)
  const [contextSession,setContextSession]=useState(null)
  const [contextSessionLoading,setContextSessionLoading]=useState(false)
  const [contextSessionError,setContextSessionError]=useState(false)
  const [contextRevision,setContextRevision]=useState(0)
  useEffect(()=>{
    if(!contextSession||contextSession.expired)return
    const timer=setTimeout(()=>{
      setContextSession(current=>current===contextSession?{...current,expired:true}:current)
      setStagedMemory(null)
      cancelPendingCoachTurn()
    },Math.max(0,contextSession.expiresAt-Date.now()))
    return ()=>clearTimeout(timer)
  },[contextSession])
  const composerDetailsRef=useRef(null),speechRef=useRef(null)
  const replayControllerRef=useRef(null),replayPlayerRef=useRef(null)
  const micWaveRef=useRef(null)
  const sessionRootRef=useRef(null)
  const replayAudioContextRef=useRef(null)
  // Preserve the partial interval on pause; the server controls actual quotas.
  function freezeActiveClock(){
    const seconds=activeClockRef.current.setRunning(window.performance.now(),false)
    setActiveSessionSeconds(seconds)
    return seconds
  }
  useEffect(()=>{
    // Preserve the current exact Play/MP3 and microphone handlers untouched.
    // The voice loop publishes loading on first Play and listening after intro.
    if(acquaintanceEntry)return
    if(clarityCourseDay(selectedCourseId)&&!relayClockRef.current)return
    if(voiceState.phase==='loading'||voiceState.phase==='listening')setSessionClockStarted(true)
    if((voiceState.phase==='loading'||voiceState.phase==='listening')&&!protocolStartedRef.current)
      protocolStartedRef.current=new Date().toISOString()
    if(voiceState.phase==='listening')setIntroComplete(true)
  },[voiceState.phase,selectedCourseId,acquaintanceEntry])
  useEffect(()=>{replayPlayerRef.current?.setMuted?.(outputMuted)},[outputMuted])
  useEffect(()=>{
    // The iOS software keyboard resizes the visual viewport but not always
    // CSS 100dvh. Keep the composer anchored to actual visible pixels.
    const root=sessionRootRef.current,viewport=window.visualViewport
    const sync=()=>{
      const height=viewport?.height||window.innerHeight
      if(root&&Number.isFinite(height)&&height>250)
        root.style.setProperty('--hh-coach-visible-height',Math.floor(height)+'px')
    }
    sync()
    viewport?.addEventListener('resize',sync)
    viewport?.addEventListener('scroll',sync)
    window.addEventListener('resize',sync)
    return()=>{
      viewport?.removeEventListener('resize',sync)
      viewport?.removeEventListener('scroll',sync)
      window.removeEventListener('resize',sync)
    }
  },[])
  useEffect(()=>()=>pending.current?.abort(),[])
  useEffect(()=>{
    let active=true
    const controller=new AbortController()
    let owner=null
    // Give each read its own deadline. A slow account check must not consume
    // the time available for owner-scoped history, and unmount cancels both.
    async function readEntry(read){
      for(let attempt=0;attempt<2;attempt++){
        const request=new AbortController()
        const cancel=()=>request.abort()
        controller.signal.addEventListener('abort',cancel,{once:true})
        const timer=setTimeout(cancel,8000)
        try{return await read(request.signal)}
        catch(error){
          if(controller.signal.aborted||attempt===1||(error.status>=400&&error.status<500))throw error
        }finally{
          clearTimeout(timer)
          controller.signal.removeEventListener('abort',cancel)
        }
      }
    }
    async function loadEntry(){
      try{
        const bootstrap=await readEntry(signal=>appFetch('bootstrap?view=portrait',undefined,'GET',{signal}))
        if(!active||turnsRef.current.length||protocolStartedRef.current)return
        const id=bootstrap?.account?.id
        if(bootstrap?.account?.onboardingState!=='active'){
          // Do not start private reads that would turn an incomplete account
          // into a misleading sign-in failure. The explicit CTA resumes setup.
          retireGeminiAvailabilityCheck()
          protocolOwnerRef.current=null
          setProtocolOwnerReady(false)
          setGreetingIdentity({status:'ready',name:''})
          return
        }
        if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
          setGreetingIdentity({status:'ready',name:''})
          return
        }
        owner=id
        if(protocolOwnerRef.current!==id){
          retireGeminiAvailabilityCheck()
          if(writtenChatEntry)setDraft('')
          directRecovery.current.reset()
          emotionReleaseRef.current=null;setEmotionRelease(null);setEmotionDecision(null);setEmotionSuspended(false)
        }
        protocolOwnerRef.current=id
        setProtocolOwnerReady(true)
        const value=await readEntry(signal=>appFetch('my-coach/protocol?view=greeting-identity&includeContext=true',undefined,'GET',{accountId:id,signal}))
        if(!active||protocolOwnerRef.current!==id||protocolStartedRef.current||turnsRef.current.length)return
        if(!value.entryContext)throw Error('GREETING_CONTEXT_UNAVAILABLE')
        namePreferenceVersion.current=value.preferenceVersion||null
        setGreetingIdentity({status:'ready',owner:id,name:typeof value.preferredName==='string'?value.preferredName:'',nameSource:value.source,hasPreviousProtocol:value.hasPreviousProtocol===true,entryContext:value.entryContext,entryMemoryEnabled:value.entryMemoryEnabled===true,smartStartHistory:value.smartStartHistory})
      }catch(error){
        if(!active||protocolStartedRef.current||turnsRef.current.length||protocolOwnerRef.current!==owner)return
        if(error.status===401||error.status===409){
          directRecovery.current.reset()
          retireGeminiAvailabilityCheck()
          protocolOwnerRef.current=null
          if(writtenChatEntry)setDraft('')
          emotionReleaseRef.current=null;setEmotionRelease(null);setEmotionDecision(null);setEmotionSuspended(false)
          setProtocolOwnerReady(false)
          setGreetingIdentity({status:'ready',name:''})
        }else setGreetingIdentity({status:'unavailable',owner,name:''})
      }
    }
    void loadEntry()
    return()=>{active=false;controller.abort()}
  },[greetingIdentityAttempt])
  useEffect(()=>{
    if(!protocolOwnerReady||greetingAccepted)return
    const owner=protocolOwnerRef.current,controller=new AbortController()
    fetch('/api/app/my-coach/draft?view=capabilities',{credentials:'same-origin',cache:'no-store',signal:controller.signal,
      headers:{'X-HH-Account-ID':owner}}).then(async response=>{
        if(!response.ok)return
        const result=await response.json()
        if(!controller.signal.aborted&&protocolOwnerRef.current===owner&&!protocolStartedRef.current){
          setProfileV3Enabled(result.profileV3Enabled===true)
          setCourseGateEnabled(result.courseGateEnabled===true)
          setCourseGateRecallEnabled(result.courseGateRecallEnabled===true)
        }
      }).catch(()=>{})
    return()=>controller.abort()
  },[protocolOwnerReady,greetingAccepted])
  // Clarity uses its own Live transport. Acquaintance uses Live or its
  // first-party text protocol. Neither entry needs the general text provider.
  const privateTherapyEntry=ANTI_STRESS_SESSION_IDS.includes(selectedCourseId)||selectedCourseId===ANTI_STRESS_MINI_SESSION_ID
  const prepareTextModel=!writtenChatEntry&&greetingAccepted&&!acquaintanceEntry&&!clarityCourseDay(selectedCourseId)&&!privateTherapyEntry
  useEffect(()=>{
    if(!prepareTextModel)return
    setReadiness({status:'checking',reason:''})
    const probe=modelProbeRef.current
    void checkTextModel(probe)
    return ()=>{probe.controller?.abort();probe.controller=null}
  },[prepareTextModel])
  // Read capabilities only after account bootstrap. A transient initial
  // auth/network failure must not permanently select Basic over Free Live.
  useEffect(()=>{
    if(!protocolOwnerReady||!protocolOwnerRef.current)return
    const owner=protocolOwnerRef.current
    const controller=new AbortController()
    const current=()=>!controller.signal.aborted&&protocolOwnerRef.current===owner
    const canChoose=()=>current()&&!engineManuallySelectedRef.current&&!protocolStartedRef.current&&!turnsRef.current.length
    async function check(){
      const status=await readCoachEntryCapabilities(signal=>readGeminiEngineStatus(signal,owner),{signal:controller.signal})
      if(!current())return
      if(status.kind==='ok'){
        setNativeOwnerStatus({accountId:owner,allowed:status.capabilities.native_practice_access===true,quotaOwner:status.capabilities.native_free_owner===true})
        setGeminiCapabilities(status.capabilities)
        if(canChoose()){
          setAuthRequired(false)
          setCoachEngine(clarityDay?'gemini_live_free':status.capabilities.gemini_live_free?'gemini_live_free':'groq_stream')
        }
      }else{
        // Unknown is distinct from a verified non-owner. Never start a
        // different voice path on failed discovery or a changed account.
        setNativeOwnerStatus({accountId:owner,allowed:null,failure:status.kind})
        setGeminiCapabilities(previous=>({...previous,standard_module_live:false,standard_module_live_reason:status.kind}))
        if(status.kind==='login'){setAuthRequired(true);return}
        if(!canChoose()||clarityDay)return
        setCoachEngine('groq_stream')
        setPlaybackNotice(({ru:'Не удалось проверить Gemini Live. Нажмите Pro для повторной проверки.',en:'Could not verify Gemini Live. Tap Pro to retry.',es:'No se pudo verificar Gemini Live. Pulsa Pro para reintentar.'})[lang])
      }
    }
    void check()
    return ()=>controller.abort()
  },[protocolOwnerReady,greetingIdentityAttempt,engineAttempt])
  useEffect(()=>{if(transcriptRef.current)transcriptRef.current.scrollTop=transcriptRef.current.scrollHeight},[turns,speechPreview,streamingPreview,speechReviewActivity,speechAmendments.length])
  useEffect(()=>{
    if(['idle','paused','ready'].includes(voiceState.phase)){
      micWaveRef.current?.style.setProperty('--coach-mic-level','0')
      if(micWaveRef.current)micWaveRef.current.dataset.voiceDetected='false'
    }
  },[voiceState.phase])
  // My Coach live speech uses only an eligible Free Live connection. Never
  // probe or enable a secondary dynamic TTS provider from old preferences.
  const name=persona?localCoachText(persona.name,conversationLang):t.coach
  // A restored historical utterance must never be renamed to the newly selected coach.
  const turnCoachName=turn=>{
    const author=turn.authorPersonaId!==undefined
      ?(turn.authorPersonaId===turn.coachId?turn.authorPersonaId:null)
      :(turn.coachId!==undefined?turn.coachId:(restoredDraft?null:personaId))
    return localCoachText(getCoachPersona(author)?.name,conversationLang)||t.coach
  }
  const entryKindFor=(id,privateProfile)=>privateProfile||id===MEANING_AXES_COACH_SESSION_ID?'profile':
    id===INTRODUCTORY_COACH_SESSION_ID?'free-method':'course'
  const resolveEntry=(id,privateProfile,pin)=>resolveSessionContract({
    entryKind:entryKindFor(id,privateProfile),courseSessionId:id,locale:conversationLang,...pin
  })
  const storedTemplate=acquaintanceSnapshot?.template||acquaintanceEntry?.template
  const greetingClarityOwner=protocolOwnerReady?protocolOwnerRef.current:null
  greetingClarityScope.current=greetingClarityOwner?{accountId:greetingClarityOwner,personaId,locale:conversationLang}:null
  const preparedGreetingClarity=greetingClarityReader.current.read()
  useEffect(()=>{greetingClarityReader.current.syncScope()},[greetingClarityOwner,personaId,conversationLang])
  useEffect(()=>()=>{greetingClarityReader.current.cancel(false)},[])
  const preflightTemplate=resumeList?.owner===protocolOwnerRef.current?
    resumeList.boundStart?.protocolTemplate||resumeList.clarityProtocolTemplate:null
  const selectedClarityTemplate=clarityCourseDay(selectedCourseId)?claritySessionTemplate(selectedCourseId,
    sessionPin?.templateOwner===protocolOwnerRef.current&&sessionPin?.template?sessionPin.template:preflightTemplate,
    sessionPin?.dialogueRelease??(sessionPin?.resume?null:preflightTemplate?.releaseId),sessionPin?.scenarioVersion):null
  const legacyClarityAllowed=protocolOwnerReady&&!sessionPin?.template&&!preflightTemplate&&
    (sessionPin?.templateOwner===protocolOwnerRef.current&&sessionPin.legacyClarity===true||
      (sessionPin?.resume?sessionPin.legacyClarity===true:resumeList?.owner===protocolOwnerRef.current&&resumeList.clarityRegistryRequired===false))
  const sessionContract=acquaintanceEntry&&storedTemplate?{...storedTemplate,kind:'acquaintance',scenarioVersion:storedTemplate.version}:
    acquaintanceEntry?resolveSessionContract({entryKind:'acquaintance',locale:conversationLang,...(acquaintanceSnapshot?{scenarioVersion:acquaintanceSnapshot.scenarioVersion,resume:true}:{})}):clarityCourseDay(selectedCourseId)&&!selectedClarityTemplate&&!legacyClarityAllowed?
      {kind:'course-unavailable',courseSessionId:selectedCourseId,reason:'REGISTRY_PIN_REQUIRED'}:
      resolveEntry(selectedCourseId,freshPrivateProfile,{...sessionPin,...(selectedClarityTemplate?{template:selectedClarityTemplate}:{})})
  const acquaintanceText=acquaintanceSnapshot?.transport==='first_party_text'
  const acquaintanceTextChoice=Boolean(acquaintanceEntry?.text||acquaintanceText)
  // The private text host has no dynamic question-voice admission. A positive
  // editorial capability must not suppress its separate recorded greeting.
  const freshGreeting=acquaintanceTextChoice&&!acquaintanceEntry?.restoreId&&!acquaintanceResult&&
    !acquaintanceSnapshot?.turns?.some(turn=>turn.role==='user')
  const archivedGreeting=freshGreeting&&acquaintanceArchive?.entry===acquaintanceEntry&&
    acquaintanceArchive.locale===conversationLang&&acquaintanceArchive.personaId===personaId?acquaintanceArchive.path:null
  const acquaintancePlayback=Boolean(archivedGreeting)
  const questionLabels=acquaintanceVoiceCopy[conversationLang]
  const acquaintancePlayLabel=acquaintanceSnapshot?questionLabels.replayGreeting:questionLabels.greeting
  useEffect(()=>{
    if(!freshGreeting||!acquaintanceEntry)return
    const controller=new AbortController()
    findAcquaintanceGreeting(personaId,conversationLang,controller.signal).then(path=>{
      if(!controller.signal.aborted)setAcquaintanceArchive({entry:acquaintanceEntry,personaId,locale:conversationLang,path})
    })
    return ()=>controller.abort()
  },[acquaintanceEntry,freshGreeting,personaId,conversationLang])
  // Synthetic preview only drives this local display. It is never assigned to the
  // private encounter, editable transcript, protocol store or shared memory.
  const pilotView=freePilotPreview&&acquaintanceEntry?.accountId===freePilotPreview.accountId&&
    freePilotPreview.personaId===personaId&&freePilotPreview.locale===conversationLang&&!acquaintanceSnapshot?freePilotPreview:null
  const displayedContract=pilotView?.protocol?.scenarioVersion?resolveSessionContract({entryKind:'acquaintance',locale:conversationLang,
    scenarioVersion:pilotView.protocol.scenarioVersion,resume:true}):sessionContract
  const displayedAcquaintance=pilotView||acquaintanceSnapshot
  const displayedRemaining=pilotView?.remaining??acquaintanceRemaining
  const acquaintanceProgress=acquaintanceEntry&&displayedContract.kind==='acquaintance'?acquaintanceDialogueProgress(displayedContract,displayedAcquaintance,conversationLang):null
  const reviewableAcquaintanceFields=(acquaintanceSnapshot?.candidates||[]).flatMap(candidate=>{
    const answer=acquaintanceSnapshot.protocol?.answers.find(row=>row.id===candidate.turnId&&row.field===candidate.field&&row.status==='needs_review')
    const field=acquaintanceProgress?.fields.find(row=>row.id===candidate.field)
    return answer&&field?[{fieldId:candidate.field,answerId:answer.id,label:field.label,quote:answer.evidenceQuote}]:[]
  })
  const acquaintanceStageIndex=acquaintanceProgress?acquaintanceProgress.position.rows.findIndex(row=>row.active)+1:0
  const trainingEntry=Boolean(freshRecovery?.status==='training'&&protocolOwnerReady&&protocolOwnerRef.current&&freshRecovery.owner===protocolOwnerRef.current)
  const trainingView=trainingEntry&&
    trainingPreview?.accountId===freshRecovery.owner&&trainingPreview.personaId===personaId&&trainingPreview.locale===conversationLang?trainingPreview:null
  const trainingContract=trainingView?resolveSessionContract({entryKind:'acquaintance',locale:conversationLang,
    ...(trainingView.protocol?.scenarioVersion?{scenarioVersion:trainingView.protocol.scenarioVersion,resume:true}:{})}):null
  const trainingProgress=trainingContract?.kind==='acquaintance'?acquaintanceDialogueProgress(trainingContract,trainingView,conversationLang):null
  const acquaintanceTextNotice=({
    en:'Your conversation is saved in your private account. Only details you confirm are added to your coaching profile.',
    ru:'Разговор сохраняется в личном кабинете. В профиль коучинга попадут только сведения, которые вы подтвердите.',
    es:'La conversación se guarda en tu cuenta privada. Solo se añaden a tu perfil los datos que confirmes.',
  })[lang]
  const acquaintancePlaybackNotice=[archivedGreeting?questionLabels.archive:'',acquaintanceTextNotice].filter(Boolean).join(' ')
  const courseUnavailable=['course-unavailable','acquaintance-unavailable'].includes(sessionContract.kind)
  const unavailableCourseText=({ru:'Не удалось открыть протокол этой сессии. Вернитесь к выбору сессий или откройте сохранённую сессию снова.',en:'This session protocol could not be opened. Return to session selection or reopen the saved session.',es:'No se pudo abrir el protocolo de esta sesión. Vuelve a la selección de sesiones o abre de nuevo la sesión guardada.'})[lang]
  const dialogueRelease=sessionContract.dialogueRelease??null
  const clarityMethod=clarityPlaybackRelease(selectedCourseId,dialogueRelease)
  const clarityGateFields=clarityMethod?clarityReleaseGateFields(selectedCourseId,clarityMethod.id):[]
  const openingScope=clarityDialogueScope(selectedCourseId,dialogueRelease)
  const opening=persona?localCoachText(persona.opening,conversationLang):t.goal
  const memoryProvider=coachEngine==='gemini_live_free'||coachEngine==='gemini_free'
    ?'gemini_free':coachEngine==='gemini_paid'?'gemini_paid':'groq'
  const entryRecall=coachReturningEntryRecall({identity:greetingIdentity,grant:entryMemoryGrant,owner:protocolOwnerRef.current,provider:memoryProvider,paused:contextPaused},conversationLang)
  const recoverySalutation=greetingIdentity.status==='ready'&&greetingIdentity.owner===protocolOwnerRef.current&&
    ['confirmed_preference','protocol'].includes(greetingIdentity.nameSource)?coachSessionNameSalutation(greetingIdentity.name,conversationLang):''
  const standardModule=standardScenarioTopic(selectedCourseId)
  useLayoutEffect(()=>{
    const scope={personaId,locale:conversationLang,courseSessionId:selectedCourseId}
    standardRelayScopeRef.current=scope
    return ()=>{if(standardRelayScopeRef.current===scope)standardRelayScopeRef.current=null}
  },[personaId,conversationLang,selectedCourseId])
  const privateSalutation=standardModule?'':[coachReturningSalutation(coachSessionNameSalutation(greetingIdentity.name,conversationLang),greetingIdentity.hasPreviousProtocol,conversationLang),entryRecall].filter(Boolean).join(' ')
  const introduction=[privateSalutation,coachSessionOpeningLine(personaId,conversationLang,'',openingScope)].filter(Boolean).join(' ')
  const privateEntry=greetingIdentity.owner===protocolOwnerRef.current
    ?privateCoachEntryText(greetingIdentity.status==='unavailable'?{kind:'unavailable'}:greetingIdentity.entryContext,conversationLang)
    :''
  const ui=sessionUi[conversationLang]||sessionUi.en
  const voiceGate=voiceGateText[lang]||voiceGateText.en
  const liveVoiceSelected=Boolean(acquaintanceEntry)||coachEngine==='gemini_live_free'
  // Restore reads private history; only a deliberate Play can resume the voice clock.
  const reviewVoiceStart=resumePending&&protocolOwnerReady&&(privateResumeVoice||restoredRelay)&&
    !earlyExit&&!protocolOpen&&!protocolSaved&&!protocolSaveLocked&&!clarityTimeLimit.current
  const voiceStartHeld=paused&&!reviewVoiceStart
  const speechReviewAvailable=speechReviewProvider==='gemini'?geminiReviewOffered&&geminiCapabilities.speech_review_gemini===true:geminiCapabilities.speech_review_free===true
  // Voice uses only the admitted Free Live transport; no supplementary paid or other-provider audio request.
  const activeSpeechReviewConsent=false
  const activeOrdinaryReview=activeSpeechReviewConsent&&speechReviewProvider==='groq'&&speechReviewAll&&geminiCapabilities.speech_review_ordinary===true
  useEffect(()=>{if(!activeSpeechReviewConsent||speechReviewProvider!=='groq')setLastSpeechReviewModel('')},[activeSpeechReviewConsent,speechReviewProvider])
  // Pressing Play affirmatively consents to live voice use, disclosed beside
  // the control. Availability alone never starts streaming or contacts Google.
  const standardModuleVoiceAdmitted=Boolean(standardModule&&geminiCapabilities.standard_module_live===true&&protocolOwnerReady&&
    (!restoredDraft||restoredStandardVoice&&privateResumeVoice)&&!freshPrivateProfile&&!courseGate&&
    sessionContract.template?.sessionId===selectedCourseId&&['ru','en'].includes(conversationLang)&&lockedCoachSessionVoice(personaId,conversationLang))
  const liveVoiceReady=acquaintanceEntry?acquaintancePlayback&&Boolean(archivedGreeting)&&!pilotView?.busy&&protocolOwnerReady&&protocolOwnerRef.current===acquaintanceEntry.accountId&&!acquaintanceResult&&!acquaintanceLoading&&!acquaintanceTextBusy&&
    (acquaintancePlayback?(!acquaintanceSnapshot||acquaintanceRemaining>35):!acquaintanceTextChoice):
    liveVoiceSelected&&(standardModule?standardModuleVoiceAdmitted:clarityCourseDay(selectedCourseId)?geminiCapabilities.clarity_live_ready:geminiCapabilities.gemini_live_free)
  const courseVoiceUnavailable=Boolean(clarityCourseDay(selectedCourseId))&&liveVoiceSelected&&!liveVoiceReady&&!acquaintanceEntry
  const canReplayCourseOpening=courseVoiceUnavailable&&!restoredDraft&&!privateTextOnly&&!turns.length
  const standardModuleVoiceUnavailable=Boolean(standardModule)&&!liveVoiceReady&&!acquaintanceEntry
  const standardVoiceDenial=['ru','en'].includes(conversationLang)&&standardVoiceNotice(geminiCapabilities.standard_module_live_reason,conversationLang)
  const moduleVoiceNotice=liveVoiceSelected?(standardVoiceDenial||({ru:'Живая голосовая связь сейчас недоступна. Повторите подключение.',en:'Live voice is unavailable right now. Retry the connection.',es:'La voz en directo no está disponible. Vuelve a conectar.'})[lang]):({ru:'Голосовой канал пока недоступен. Повторите подключение.',en:'Live audio is unavailable. Retry the connection.',es:'El audio en directo no está disponible. Vuelve a conectar.'})[lang]
  const standardEntryVoiceUnavailable=standardVoiceDenial||({ru:'Живой голос для этой сессии сейчас недоступен.',en:'Live voice is currently unavailable for this session.',es:'La voz en directo no está disponible para esta sesión.'})[lang]
  const standardModuleConsentNotice=({ru:'Play запускает неперсональную голосовую практику Gemini Free (возможное обучение моделей); не сообщайте личные или конфиденциальные сведения. Черновик сохраняется в личном кабинете, ответы проверяются отдельно.',en:'Play starts a nonpersonal Gemini Free voice practice (audio may be used for model training); do not share personal or confidential details. Drafts stay in your private account and answers are reviewed separately.',es:'Play inicia una práctica de voz no personal en Gemini Free (el audio puede usarse para entrenamiento); no compartas datos personales o confidenciales.'})[lang]
  const standardVoiceOffer=Boolean(entryAccess?.allowed===true&&geminiCapabilities.standard_module_live===true&&
    ['ru','en'].includes(conversationLang)&&lockedCoachSessionVoice(personaId,conversationLang)&&
    !channelEntry&&!businessRunId&&!courseRunId&&!clarityDay)
  const standardVoiceDisclosure=conversationLang==='ru'?
    'Микрофон · Gemini Free может использовать аудио для обучения. Без личных данных.':
    'Microphone · Gemini Free may use audio for training. Avoid personal data.'
  const hearOpening=({ru:'Прослушать приветствие',en:'Hear the session greeting',es:'Escuchar el saludo de la sesión'})[lang]
  const courseVoiceOffline=standardModuleVoiceUnavailable?moduleVoiceNotice:(nativeOwnerStatus?.accountId===protocolOwnerRef.current&&nativeOwnerStatus?.allowed?({ru:'Приватный голосовой канал недоступен. Для неперсональной практики Gemini Live вернитесь к выбору голосовой сессии.',en:'Private live voice is unavailable. Return to session selection for nonpersonal Gemini Live practice.',es:'La voz privada no está disponible. Vuelve a elegir sesión para la práctica de voz no personal con Gemini Live.'}):({ru:'Голосовая связь сейчас недоступна.',en:'Live voice is unavailable right now.',es:'La conexión de voz no está disponible ahora.'}))[lang]
  const selectedGeminiEngine=coachEngine==='gemini_free'||coachEngine==='gemini_paid'
  const geminiEngineReady=selectedGeminiEngine&&geminiCapabilities[coachEngine]===true&&geminiConsent
  const restoredGeminiChatAuthorized=writtenChatEntry&&restoredWrittenChat&&restoredDraft&&coachEngine==='gemini_paid'&&geminiEngineReady&&!freshPrivateProfile&&!courseGate&&!profileV3
  const geminiVoices=coachGeminiVoiceOptions(personaId)
  const voiceSelectionKey=personaId+':'+conversationLang
  const lockedSessionVoice=lockedCoachSessionVoice(personaId,conversationLang)
  const selectedGeminiVoice=selectGeminiCoachVoice(personaId,conversationLang,geminiVoiceByLocale[voiceSelectionKey])
  const geminiVoiceReady=false
  const captions=transcriptUi[lang]||transcriptUi.en
  const latestCoachTurn=[...activeTurns].reverse().find(turn=>turn.role==='assistant')
  const latestCoachText=latestCoachTurn?.content||(acquaintanceEntry?(sessionContract.stages?.[0]?.question||''):introduction)
  // Hero Play is the main session entry. It invokes the same imperative
  // voice runner synchronously, keeping Safari's user-activation gesture.
  function startSessionFromPortrait(){
    if(pilotView?.busy)return
    if(acquaintanceEntry){speechRef.current?.startSession?.();return}
    if(greetingIdentity.status==='loading'||courseUnavailable||gateConflict)return
    if(nameCorrectionRef.current){toggleComposer();return}
    if(standardModule&&liveVoiceSelected&&!liveVoiceReady){setEngineAttempt(attempt=>attempt+1);return}
    if((privateTextOnly&&!privateResumeVoice)||courseGateRequired){toggleComposer();return}
    if(busy||voiceStartHeld||coachProfileOpenRef.current||replaying||!['idle','paused'].includes(voiceState.phase)||(selectedGeminiEngine&&!geminiEngineReady))return
    if(!protocolStartedRef.current)protocolStartedRef.current=new Date().toISOString()
    if(!selectedGoal&&selectedCourseId!==INTRODUCTORY_COACH_SESSION_ID)setSelectedGoal(coachCourseFocusLabel(selectedCourseId,conversationLang))
    speechRef.current?.startSession?.(introduction,{naturalVoice:true})
  }
  const acquaintanceUnavailable=({
    en:'Private live voice is unavailable for this introduction. Choose private text or return to session selection for an eligible nonpersonal voice practice.',
    ru:'Приватный голос недоступен для знакомства. Выберите приватный текстовый режим или вернитесь к выбору сессий для доступной неперсональной голосовой практики.',
    es:'La voz privada no está disponible para esta presentación. Elige el texto privado o vuelve a la selección de sesiones para una práctica de voz no personal disponible.',
  })[lang]
  const acquaintanceConsentRequired=({
    en:'Allow private storage and external AI processing in My Page before starting this introduction.',
    ru:'Разрешите приватное сохранение и обработку внешним ИИ в личном кабинете, чтобы начать знакомство.',
    es:'Autoriza el guardado privado y el tratamiento externo por IA en Mi página para iniciar la presentación.',
  })[lang]
  useEffect(()=>{
    if(!acquaintanceDeadline)return
    const tick=()=>setAcquaintanceRemaining(Math.max(0,Math.ceil((acquaintanceDeadline-performance.now())/1000)))
    tick();const timer=setInterval(tick,250)
    return ()=>clearInterval(timer)
  },[acquaintanceDeadline])
  useEffect(()=>{
    if(!acquaintanceEntry||protocolOwnerRef.current===acquaintanceEntry.accountId)return
    speechRef.current?.stop?.()
    acquaintanceEncounterRef.current=null;acquaintanceSnapshotRef.current=null;setAcquaintanceSnapshot(null)
    setAcquaintanceEntry(null);setAcquaintanceResult(null);setAcquaintanceDeadline(null);setAcquaintanceError('')
    turnsRef.current=[];setTurns([]);setTraversal(null);greetingEntered.current=false;setSessionPin(null);setGreetingAccepted(false)
  },[acquaintanceEntry,protocolOwnerReady])
  function applyAcquaintanceSnapshot(result,entry,{restore=false,expectedId=null}={}){
    const encounter=result.encounter
    const current=acquaintanceSnapshotRef.current
    if(protocolOwnerRef.current!==entry.accountId||!encounter||
       encounter.personaId!==personaId||encounter.locale!==conversationLang||
       !['first_party_text','gemini_live_duplex'].includes(encounter.transport)||
       !Number.isSafeInteger(encounter.revision)||!Number.isSafeInteger(encounter.deadlineAt)||
       (expectedId&&encounter.id!==expectedId)||(current&&(current.id!==encounter.id||current.revision>encounter.revision)))return false
    applyEmotionResponse(result,{initial:Boolean(result.emotionVideo),sessionId:encounter.id,entry})
    acquaintanceSnapshotRef.current=encounter;setAcquaintanceSnapshot(encounter)
    if(Number.isSafeInteger(result.serverTime))acquaintanceVoiceEnd.current=performance.now()+encounter.deadlineAt-result.serverTime-35000
    acquaintanceEncounterRef.current={encounterId:encounter.id,personaId,locale:conversationLang}
    if(restore&&Array.isArray(encounter.turns)){turnsRef.current=encounter.turns;setTurns(encounter.turns)}
    if(encounter.phase==='ended'){
      setAcquaintanceResult(encounter.id);setAcquaintanceRemaining(0);setAcquaintanceDeadline(null)
    }else if(Number.isSafeInteger(result.serverTime)){
      setAcquaintanceDeadline(performance.now()+Math.max(0,Math.min(180000,encounter.deadlineAt-result.serverTime)))
    }
    return true
  }
  async function refreshAcquaintance(entry,{signal,expectedId,restore=false}={}){
    const data=await appFetch('my-coach/acquaintance',undefined,'GET',{accountId:entry.accountId,signal:signal??AbortSignal.timeout(8000)})
    if(!signal?.aborted&&protocolOwnerRef.current===entry.accountId)
      setFreePilotAccount(data.freePilotAvailable===true?entry.accountId:null)
    if(!signal?.aborted&&(!restore||expectedId||data.encounter?.reviewed!==true))
      applyAcquaintanceSnapshot(data,entry,{restore,expectedId})
  }
  useEffect(()=>{
    if(!acquaintanceEntry?.restoreId||acquaintanceEntry.text)return
    const controller=new AbortController()
    setAcquaintanceLoading(true)
    const timeout=setTimeout(()=>{controller.abort();setAcquaintanceLoading(false)},8000)
    refreshAcquaintance(acquaintanceEntry,{signal:controller.signal,restore:true,expectedId:acquaintanceEntry.restoreId})
      .catch(()=>{}).finally(()=>{clearTimeout(timeout);if(!controller.signal.aborted)setAcquaintanceLoading(false)})
    return ()=>{clearTimeout(timeout);controller.abort()}
    // Entering the scenario reads an existing encounter without starting either transport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[acquaintanceEntry,personaId,conversationLang])
  async function prepareAcquaintanceSession(signal){
    if(pilotView?.busy)throw Error('ACQUAINTANCE_PILOT_RUNNING')
    setFreePilotPreview(null)
    const {accountId,operationId,recoveryProof,recoveryMode}=acquaintanceEntry
    setAcquaintanceError('')
    try{
      const started=await appFetch('my-coach/session',{
        entryKind:'acquaintance',personaId,locale:conversationLang,methodSessionId:operationId,accepted:true,privateSave:true,
        reuseProfile:true,policyVersion:ACQUAINTANCE_PRIVATE_POLICY_VERSION,settings,voiceName:selectedGeminiVoice,recoveryProof,recoveryMode,
      },'POST',{accountId,signal})
      const encounter=started.encounter
      if(signal.aborted||started.entryKind!=='acquaintance'||encounter?.transport!=='gemini_live_duplex'||
         !applyAcquaintanceSnapshot(started,acquaintanceEntry,{restore:true}))throw Error('INVALID_ACQUAINTANCE')
      if(encounter.phase==='ended')throw Error('ACQUAINTANCE_ENDED')
      return {accountId,encounterId:encounter.id,deadlineAt:encounter.deadlineAt,personaId,locale:conversationLang}
    }catch(error){
      if(!signal.aborted&&protocolOwnerRef.current===accountId&&error.message!=='ACQUAINTANCE_ENDED'){
        setAcquaintanceError(error.code==='MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED'?acquaintanceConsentRequired:
          error.code==='MY_COACH_ACQUAINTANCE_VOICE_REGION_UNAVAILABLE'?({
            en:'Private voice is unavailable in this region.',ru:'Приватный голос недоступен в этом регионе.',es:'La voz privada no está disponible en esta región.',
          })[lang]:acquaintanceUnavailable)
      }
      throw error
    }
  }
  async function prepareTrainingPilot(accountId){
    try {
      const result=await appFetch('my-coach/acquaintance/free-pilot',undefined,'GET',{accountId,signal:AbortSignal.timeout(8000)})
      return result?.available===true
    } catch { return false }
  }
  async function prepareAcquaintanceRecovery(accountId,text){
    const {recovery}=await appFetch('my-coach/session',{entryKind:'acquaintance',action:text?'prepare-text':'prepare',personaId,
      locale:conversationLang,reuseProfile:true,policyVersion:text?ACQUAINTANCE_TEXT_POLICY_VERSION:ACQUAINTANCE_PRIVATE_POLICY_VERSION,
    },'POST',{accountId,signal:AbortSignal.timeout(12000)})
    if(!recovery?.proof||!recovery.modes?.length)throw Error('RECOVERY_UNAVAILABLE')
    return {...recovery,text}
  }
  async function startAcquaintanceText({fromVoice=false,signal}={}){
    if(pilotView?.busy)return
    setFreePilotPreview(null)
    if(acquaintanceBusyRef.current||speechRef.current?.isConnected?.())return
    if(!fromVoice)speechRef.current?.stop?.()
    const entry=acquaintanceEntry
    const {accountId}=entry
    const expectedId=acquaintanceEncounterRef.current?.encounterId
    acquaintanceBusyRef.current=true;setAcquaintanceTextBusy(true);setAcquaintanceError('')
    try{
      let {operationId,recoveryProof,recoveryMode}=entry
      if(!entry.text){
        const preview=await prepareAcquaintanceRecovery(accountId,true)
        if(expectedId&&preview.encounterId===expectedId&&preview.modes.includes('continue')){
          recoveryMode='continue'
        }else if(!expectedId&&preview.modes.length===1&&preview.modes[0]==='start'){
          recoveryMode='start'
        }else{
          throw Error('RECOVERY_UNAVAILABLE')
        }
        operationId=crypto.randomUUID()
        recoveryProof=preview.proof
      }
      if(signal?.aborted||protocolOwnerRef.current!==accountId||!draftMountedRef.current)return
      const started=await appFetch('my-coach/session',{
        entryKind:'acquaintance',action:'start-text',personaId,locale:conversationLang,methodSessionId:operationId,
        accepted:true,privateSave:true,reuseProfile:true,policyVersion:ACQUAINTANCE_TEXT_POLICY_VERSION,recoveryProof,recoveryMode,
      },'POST',{accountId,signal:coachRequestSignal(12000,signal)})
      if(!signal?.aborted&&draftMountedRef.current&&currentAcquaintanceEntry.current===entry&&
         applyAcquaintanceSnapshot(started,entry,{restore:true,expectedId:expectedId||entry.restoreId})){
        if(!entry.text)setAcquaintanceEntry({...entry,text:true,publicQuestionVoiceAvailable:started.publicQuestionVoiceAvailable===true})
        requestAnimationFrame(toggleComposer)
        return started.encounter
      }
    }catch(error){
      if(!signal?.aborted&&protocolOwnerRef.current===accountId)setAcquaintanceError(error.code==='MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED'?({
        en:'Allow private storage in My Page to start in text.',ru:'Разрешите приватное сохранение в личном кабинете, чтобы начать текстом.',
        es:'Autoriza el guardado privado en Mi página para empezar por texto.',
      })[lang]:t.error)
    }finally{acquaintanceBusyRef.current=false;setAcquaintanceTextBusy(false)}
  }
  async function reviewAcquaintanceFields(choices){
    const encounter=acquaintanceSnapshotRef.current,entry=acquaintanceEntry
    if(!encounter||!entry||protocolOwnerRef.current!==entry.accountId||acquaintanceBusyRef.current||encounter.phase==='ended')return
    const decisions=reviewableAcquaintanceFields.map(({fieldId,answerId},i)=>{
      const choice=choices?.[i]
      return {field:fieldId,answerId,decision:choice?.decision||'confirm',...(choice?.decision==='correct'?{value:choice.value}:{})}
    })
    const payload={action:'reviewFields',encounterId:encounter.id,revision:encounter.revision,scenarioVersion:encounter.protocol.scenarioVersion,
      templateVersion:encounter.protocol.templateVersion??null,decisions}
    const key=JSON.stringify(payload)
    if(acquaintanceReviewOperation.current?.key!==key)acquaintanceReviewOperation.current={key,id:crypto.randomUUID()}
    acquaintanceBusyRef.current=true;setAcquaintanceTextBusy(true);setAcquaintanceError('')
    try{
      const result=await appFetch('my-coach/acquaintance',{...payload,operationId:acquaintanceReviewOperation.current.id},'POST',{accountId:entry.accountId,signal:AbortSignal.timeout(12000)})
      applyAcquaintanceSnapshot(result,entry,{restore:true,expectedId:encounter.id})
    }catch{
      if(protocolOwnerRef.current===entry.accountId){
        setAcquaintanceError({en:'Could not save this review. Check the latest details and try again.',ru:'Не удалось сохранить сверку. Проверьте актуальные сведения и повторите.',es:'No se pudo guardar la revisión. Comprueba los datos actuales y vuelve a intentarlo.'}[conversationLang])
        await refreshAcquaintance(entry,{expectedId:encounter.id,restore:true}).catch(()=>{})
      }
    }finally{acquaintanceBusyRef.current=false;setAcquaintanceTextBusy(false)}
  }
  async function sendAcquaintanceText(){
    const encounter=acquaintanceSnapshotRef.current
    const message=draft.trim()
    if(!message||acquaintanceBusyRef.current||encounter?.transport!=='first_party_text'||encounter.phase==='ended')return
    const {accountId}=acquaintanceEntry,answerTo=encounter.protocol?.currentQuestion?.questionId
    if(!answerTo)return
    speechRef.current?.stopQuestion?.()
    const key=JSON.stringify([encounter.id,encounter.revision,answerTo,message])
    if(acquaintanceTextOperation.current?.key!==key)acquaintanceTextOperation.current={key,id:crypto.randomUUID()}
    acquaintanceBusyRef.current=true;setAcquaintanceTextBusy(true);setAcquaintanceError('')
    try{
      const result=await appFetch('my-coach/acquaintance',{
        action:'text-turn',encounterId:encounter.id,operationId:acquaintanceTextOperation.current.id,
        revision:encounter.revision,message,answerTo,
      },'POST',{accountId,signal:AbortSignal.timeout(12000)})
      if(draftMountedRef.current&&currentAcquaintanceEntry.current===acquaintanceEntry&&applyAcquaintanceSnapshot(result,acquaintanceEntry,{restore:true,expectedId:encounter.id})){
        setDraft('')
        if(result.encounter.phase!=='ended')speechRef.current?.nextQuestion?.(result.encounter)
      }
    }catch{
      if(protocolOwnerRef.current===accountId)setAcquaintanceError(t.error)
    }finally{acquaintanceBusyRef.current=false;setAcquaintanceTextBusy(false)}
  }
  async function finishAcquaintance(){
    const accountId=acquaintanceEntry.accountId
    if(acquaintanceResult||acquaintanceBusyRef.current)return
    if(speechRef.current?.finishAcquaintance?.())return
    speechRef.current?.stop?.()
    const encounter=acquaintanceEncounterRef.current
    if(!encounter){
      setAcquaintanceEntry(null);setAcquaintanceDeadline(null);setAcquaintanceError('')
      setSessionClockStarted(false);setIntroComplete(false);turnsRef.current=[];setTurns([]);setTraversal(null);greetingEntered.current=false;setSessionPin(null);setGreetingAccepted(false)
      return
    }
    try{
      const result=await appFetch('my-coach/session',{entryKind:'acquaintance',action:acquaintanceText?'finish-text':'finish',...encounter},'POST',{accountId,signal:AbortSignal.timeout(12000)})
      applyAcquaintanceSnapshot(result,acquaintanceEntry,{expectedId:encounter.encounterId,restore:true})
    }catch{if(protocolOwnerRef.current===accountId)setAcquaintanceError(t.error)}
  }
  // Explicit logical start shared by text, streaming and Live. Never reselect on resume.
  async function ensureCoachMethodSession(){
    if(!methodSession)return true
    const old=methodHandshake.current
    if(old?.id===methodSession.methodSessionId&&old.promise)return old.promise
    const controller=new AbortController()
    const deadline=setTimeout(()=>controller.abort(),15000)
    const promise=(async()=>{
      const origin=directRecoveryOrigin.current
      const course={courseSessionId:selectedCourseId,
        ...(conversationalScenarioVersion?{courseScenarioVersion:conversationalScenarioVersion}:{})}
      const recoveryHeaders=await directRecovery.current.headers({personaId,...course,...origin})
      if(controller.signal.aborted)return false
      const response=await fetch('/api/app/my-coach/session',{
        method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,
        headers:{'Content-Type':'application/json','X-HH-Account-ID':methodSession.accountId,...recoveryHeaders},
        body:JSON.stringify({personaId,methodId:methodSession.methodId,methodSessionId:methodSession.methodSessionId,...course}),
      })
      const data=await response.json().catch(()=>null)
      const accepted=response.ok&&data?.started===true&&data.methodId===methodSession.methodId&&data.methodSessionId===methodSession.methodSessionId
      if(accepted&&protocolOwnerRef.current===methodSession.accountId&&methodHandshake.current?.id===methodSession.methodSessionId)
        applyEmotionResponse(data,{initial:true,sessionId:methodSession.methodSessionId})
      return accepted
    })().catch(()=>false).finally(()=>clearTimeout(deadline))
    methodHandshake.current={id:methodSession.methodSessionId,promise}
    const ok=await promise
    if(!ok&&methodHandshake.current?.promise===promise)methodHandshake.current=null
    return ok
  }
  async function rateCoachAnswer(signal){
    if(!latestCoachTurn||coachQualityPending||ratedCoachAnswer===latestCoachText)return
    setCoachQualityPending(true);setCoachQualityError(false)
    try{
      const response=await fetch('/api/holistic-agent/quality',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({channel:'my_coach',locale:lang,signal,consent:true}),
      })
      const result=await response.json().catch(()=>null)
      if(response.status!==201||result?.saved!==true)throw Error('QUALITY_NOT_AVAILABLE')
      setRatedCoachAnswer(latestCoachText)
    }catch{setCoachQualityError(true)}
    finally{setCoachQualityPending(false)}
  }
  const currentStage=latestCoachTurn?.stage||'clarify'
  // Read the last Director-authored milestone snapshot; model prose cannot
  // advance the bar. Safety replies with no milestone keep the last step.
  const storedDirectorProgress=[...activeTurns].reverse().find(turn=>
      turn.role==='assistant'&&turn.sessionProgress?.source==='director-client-evidence')?.sessionProgress
  const lastRecordedProgress=liveVoiceSelected?(liveDirectorProgress||storedDirectorProgress):storedDirectorProgress
  const progressValid=lastRecordedProgress?.source==='director-client-evidence'&&
    ['grow','tgrow','woop','oskar','solution_focused','appreciative_inquiry'].includes(lastRecordedProgress.methodId)&&Number.isInteger(lastRecordedProgress?.index)&&
    lastRecordedProgress.index>=0&&lastRecordedProgress.index<=5
  const meaningProgress=lastRecordedProgress?.journey
  const meaningProgressValid=progressValid&&
    meaningProgress?.source==='director-client-evidence'&&
    meaningProgress.total===5&&Number.isInteger(meaningProgress.index)&&
    meaningProgress.index>=0&&meaningProgress.index<5
  // Old server snapshots stay compatible; locally generated dialogue is
  // provisional and cannot award confirmed evidence.
  const fallbackStageIndex={
    goal:0,reality:1,resources:2,options:3,action:4,review:4,safety:0,
    clarify:0,explore:1,awareness:2,reframe:3,choice:4,planning:4,
    commitment:4,integration:4
  }
  const provisionalIndex=fallbackStageIndex[latestCoachTurn?.stage]??0
  const visibleStageIndex=meaningProgressValid?meaningProgress.index:
    progressValid?lastRecordedProgress.index:provisionalIndex
  const visibleMethodId=(progressValid?lastRecordedProgress.methodId:null)||methodSession?.methodId||restoredMethod.current||(protocolOwnerReady&&!greetingAccepted?selectedMethod:'')||
    ({GROW:'grow',TGROW:'tgrow',WOOP:'woop',OSKAR:'oskar',
      'Solution-focused':'solution_focused',
      'Appreciative inquiry':'appreciative_inquiry'})[persona?.methods?.[0]]||'grow'
  const visibleMethodName=coachMethodNames[visibleMethodId]||'GROW'
  const memoryProviderLabel=memoryProvider==='groq'?'Groq':'Gemini Paid'
  const lastMemoryProviderRef=useRef(memoryProvider)
  useEffect(()=>{
    // A prior opt-in to Groq is never automatically an opt-in to Gemini Free,
    // Paid or any provider with a different data-use policy.
    if(lastMemoryProviderRef.current===memoryProvider)return
    lastMemoryProviderRef.current=memoryProvider
    entryMemoryRequest.current?.abort()
    entryMemoryRequest.current=null
    setEntryMemoryGrant(null)
    setAllowOpeningPrior(false)
    setStagedMemory(null)
    setContextTopic('')
    setContextAssessments(false)
    setContextPaused(true)
  },[memoryProvider])
  const shareSavedMemory=coachPrivateMemoryRecipient(memoryProvider)
  const memoryReady=Boolean(stagedMemory?.stageToken)&&stagedMemory?.provider===memoryProvider
  const openingPrior=memoryReady&&allowOpeningPrior?{
    name:String(stagedMemory?.prior?.preferredName||'').slice(0,60),
    topic:String(stagedMemory?.prior?.previous?.[0]?.topic||'').slice(0,140)
  }:null
  const confirmedClientTurns=activeTurns.filter(turn=>turn.role==='user'&&turn.unanswered!==true)
  const openingHistory=confirmedClientTurns.slice(0,32)
    .map(turn=>String(turn.content||'').slice(0,160))
  // The preferred name stays first-party; sharing past-session context remains opt-in.
  const entryMemoryReady=shareSavedMemory&&entryMemoryGrant?.status==='ready'&&entryMemoryGrant.owner===protocolOwnerRef.current&&entryMemoryGrant.provider===memoryProvider
  const entryTopic=entryMemoryReady?entryMemoryGrant.topic:''
  const localNameScope=writtenChatEntry&&coachEngine==='gemini_free'?{allowPrior:false,priorSession:{}}:{
    allowPrior:allowOpeningPrior||Boolean(greetingIdentity.name||entryTopic),
    priorSession:{name:greetingIdentity.name||openingPrior?.name||'',topic:openingPrior?.topic||entryTopic},
  }
  const localOpeningScope=privateTextOnly?(restoredOpeningScope.current||localNameScope):localNameScope
  const openingEvidencePersonaId=traversal?.coachId||protocolOriginPersonaRef.current||personaId
  const openingProgress=coachOpeningProgress({turns:activeTurns,locale:conversationLang,
    personaId:openingEvidencePersonaId,...localOpeningScope})
  const clarityCourseActive=Boolean(clarityCourseDay(selectedCourseId))
  const clarityOpeningReady=openingProgress.completed&&!openingProgress.declined&&Boolean(openingProgress.answers?.confirmation?.quote)
  const clarityVoiceActive=['listening','thinking','speaking'].includes(voiceState.phase)
  const clarityTimeUnknown=clarityCourseActive&&!restoredClarityTimeKnown
  const draftClockEligible=Boolean(coachDraftClockPolicy({courseSessionId:selectedCourseId,
    privateProfileV3Requested:freshPrivateProfile,protocol:{courseScenarioVersion:sessionContract.scenarioVersion??null}},sessionContract.template))
  const logicalTime=draftClockSnapshot?.owner===protocolOwnerRef.current&&draftClockSnapshot.id===protocolIdRef.current?draftClockSnapshot.time:null
  const sessionTimeUnknown=clarityTimeUnknown||draftClockEligible&&!logicalTime?.historyKnown
  // Restore/recap is not active coaching. Preserve any verified saved time
  // without crediting a safety hold, missing time proof or unaccepted resume.
  const courseClockHeld=courseResumeRequired||Boolean(courseGate?.step.paused)||clarityTimeUnknown
  // Presentation clock only. The trusted encrypted server clock remains the
  // sole authority for course grants, completion and homework.
  useEffect(()=>{
    const clock=activeClockRef.current
    // New bound course time is displayed from committed relay receipts only.
    if(clarityCourseActive||draftClockEligible){clock.setRunning(window.performance.now(),false);return}
    const limit=clarityCourseActive?CLARITY_COURSE_SECONDS:7200
    const sample=()=>Math.min(limit,clock.sample(window.performance.now()))
    const canRun=()=>sessionClockStarted&&openingProgress.completed&&!openingProgress.declined&&!resumePending&&document.visibilityState==='visible'&&!paused&&!voicePaused&&!voicePauseRef.current&&!coachProfileOpenRef.current&&!courseClockHeld&&
      (!clarityCourseActive||(clarityOpeningReady&&clarityVoiceActive&&speechRef.current?.isConnected?.()===true))
    const tick=()=>{const now=window.performance.now();clock.setRunning(now,canRun());setActiveSessionSeconds(sample())}
    const onVisibility=()=>{clock.setRunning(window.performance.now(),canRun());setActiveSessionSeconds(sample())}
    onVisibility()
    const timer=window.setInterval(tick,1000)
    document.addEventListener('visibilitychange',onVisibility)
    return()=>{
      clock.setRunning(window.performance.now(),false)
      window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisibility)
    }
  },[sessionClockStarted,paused,voicePaused,coachProfileOpen,openingProgress.completed,openingProgress.declined,clarityCourseActive,draftClockEligible,clarityOpeningReady,clarityVoiceActive,courseClockHeld,resumePending,restoredDraft])
  const draftClockRecoveryText=({ru:'Таймер остановлен. Откройте сохранённую сессию снова, чтобы сверить контекст и продолжить.',en:'The timer is paused. Reopen this saved session to review its context and continue.',es:'El temporizador está en pausa. Abre de nuevo esta sesión guardada para revisar el contexto y continuar.'})[conversationLang]
  function acceptDraftClockTime(owner,id,time){
    if(!draftMountedRef.current||protocolOwnerRef.current!==owner||protocolIdRef.current!==id)return
    if(!validCoachDraftLogicalTime(time)){setPaused(true);setError(timeUnverifiedText);return}
    const previous=draftClockSnapshotRef.current
    if(previous?.owner===owner&&previous.id===id&&previous.time.revision>time.revision)return
    if(['active','not_started','time_limit'].includes(time.status))setError(previous=>[timeUnverifiedText,draftClockRecoveryText].includes(previous)?'':previous)
    const snapshot={owner,id,time};draftClockSnapshotRef.current=snapshot;setDraftClockSnapshot(snapshot)
    draftClockRef.current?.adopt(time)
    if(time.historyKnown)setActiveSessionSeconds(activeClockRef.current.restore(time.elapsedSeconds))
    if(time.status==='time_limit'){
      setPaused(true);setProtocolFinishedAt(new Date().toISOString());setProtocolEditing(false);setProtocolOpen(true)
    }
  }
  useEffect(()=>{
    const binding=draftClockSnapshotRef.current
    if(!draftClockEligible||!autoSaveEnabled||!binding||binding.owner!==protocolOwnerRef.current||binding.id!==protocolIdRef.current)return
    const {owner,id}=binding
    const client=createCoachDraftClockClient({id,
      send:async body=>{
        if(protocolOwnerRef.current!==owner||protocolIdRef.current!==id)throw Error('ACCOUNT_CHANGED')
        const recoveryHeaders=await structuredRecoveryHeaders()
        if(protocolOwnerRef.current!==owner||protocolIdRef.current!==id)throw Error('ACCOUNT_CHANGED')
        const response=await fetch('/api/app/my-coach/draft',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:true,
          headers:{'Content-Type':'application/json','X-HH-Account-ID':owner,...recoveryHeaders},body:JSON.stringify(body)})
        const result=await response.json().catch(()=>null)
        if(!response.ok)throw Object.assign(Error(result?.error||'DRAFT_CLOCK_UNAVAILABLE'),{status:response.status})
        return result
      },notify:time=>acceptDraftClockTime(owner,id,time),failed:error=>{
        if(draftMountedRef.current&&protocolOwnerRef.current===owner&&protocolIdRef.current===id){
          setPaused(true);setError(error?.message==='COACH_RECOVERY_REQUIRED'?draftClockRecoveryText:timeUnverifiedText)
        }
      }})
    client.adopt(binding.time);draftClockRef.current=client
    return()=>{if(draftClockRef.current===client)draftClockRef.current=null;void client.pause().finally(()=>client.close())}
  },[draftClockEligible,autoSaveEnabled,draftClockSnapshot?.owner,draftClockSnapshot?.id])
  draftClockCanRunRef.current=()=>sessionClockStarted&&openingProgress.completed&&!openingProgress.declined&&!resumePending&&
    document.visibilityState==='visible'&&navigator.onLine!==false&&!paused&&!voicePaused&&!voicePauseRef.current&&
    !coachProfileOpenRef.current&&!courseClockHeld&&!protocolOpen&&!protocolSaved&&!earlyExit&&!ratingOpen&&
    (!liveVoiceSelected||['listening','thinking','speaking'].includes(voiceState.phase)&&speechRef.current?.isConnected?.()===true)
  useEffect(()=>{
    const client=draftClockRef.current
    if(!client)return
    if(draftClockCanRunRef.current())void client.start();else void client.pause()
  },[draftClockSnapshot?.owner,draftClockSnapshot?.id,autoSaveEnabled,sessionClockStarted,openingProgress.completed,openingProgress.declined,
    resumePending,paused,voicePaused,coachProfileOpen,courseClockHeld,protocolOpen,protocolSaved,earlyExit,ratingOpen,liveVoiceSelected,voiceState.phase])
  useEffect(()=>{
    const client=draftClockRef.current
    if(!client)return
    // Keep the observation cadence stable across listening/thinking/speaking.
    const heartbeat=()=>{if(draftClockCanRunRef.current())void client.observe()}
    // Offline/hidden transitions require an explicit Continue in the same UI.
    // Returning online cannot silently spend the gap under the previous lease.
    const stop=()=>{void client.pause();setPaused(true)}
    const visibility=()=>{if(document.visibilityState==='hidden')stop()}
    const timer=window.setInterval(heartbeat,COACH_DRAFT_CLOCK_INTERVAL_MS)
    window.addEventListener('offline',stop);window.addEventListener('pagehide',stop)
    document.addEventListener('visibilitychange',visibility)
    return()=>{window.clearInterval(timer);window.removeEventListener('offline',stop);window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',visibility)}
  },[draftClockSnapshot?.owner,draftClockSnapshot?.id,autoSaveEnabled,draftClockEligible])
  const contactConnected=sessionClockStarted&&!protocolOpen&&!protocolSaved&&!earlyExit&&!ratingOpen&&(liveVoiceSelected?['listening','thinking','speaking'].includes(voiceState.phase):turns.length>0)
  useEffect(()=>{
    const clock=contactClockRef.current
    const tick=()=>setContactElapsedSeconds(clock.sample(window.performance.now()))
    const visibility=()=>setContactElapsedSeconds(clock.setRunning(window.performance.now(),contactConnected&&!openingProgress.declined&&!resumePending&&document.visibilityState==='visible'&&!paused&&!voicePaused&&!voicePauseRef.current&&!coachProfileOpenRef.current))
    visibility();const timer=window.setInterval(tick,1000)
    document.addEventListener('visibilitychange',visibility)
    return()=>{clock.setRunning(window.performance.now(),false);window.clearInterval(timer);document.removeEventListener('visibilitychange',visibility)}
  },[contactConnected,openingProgress.declined,resumePending,paused,voicePaused,coachProfileOpen])
  // A local preview is not a trusted time-limit receipt. No automatic close
  // on a browser clock or provider timeout while the transport gate is off.
  const timeUnverifiedText=({ru:'Время сессии не подтверждено',en:'Session time not verified',es:'Tiempo de sesión no verificado'})[conversationLang]
  const sessionTimebox=coachTimeboxState(sessionClockStarted&&openingProgress.completed&&!openingProgress.declined&&!sessionTimeUnknown?Math.floor(activeSessionSeconds):null,selectedCourseId)
  const minuteRuler=coachMinuteRuler(sessionTimebox.elapsedSeconds,getScenarioModule(selectedCourseId)?.time.target??logicalTime?.budgetSeconds)
  const openingActive=!openingProgress.completed
  // Session 0 is distinct from method coaching. Existing saved values are
  // consulted ONLY in an owner-authorized preview, never from model prose.
  const profileSelected=coachSessionAllowsProfile(selectedCourseId)&&openingProgress.completed&&openingProgress.answers.focus?.kind==='profile'
  const profileEvidence=confirmedClientTurns.map(turn=>String(turn.content||'').slice(0,300))
  const profileHistory=profileEvidence.slice(openingProgress.consumedTurns)
  const newProfileProgress=profileSelected&&!freshPrivateProfile&&!profileV3&&!restoredProfileProof.current
    ?coachProfileProgress({locale:conversationLang,turns:profileHistory}):null
  const approvedProfileAudit=memoryReady&&stagedMemory?.allowProfile===true&&
    stagedMemory?.personal?.stage==='personal'
      ?stagedMemory.personal.profileAudit:null
  useEffect(()=>{
    if(freshPrivateProfile||!profileSelected||approvedProfileAudit?.status!=='available'||
       !stagedMemory?.stageToken)return
    // Once a new profile already started, do not retroactively reinterpret
    // those spoken numbers as updates against saved profile fields.
    if(profileReviewStart===null&&newProfileProgress?.ratings.length)return
    if(profileReviewStart?.token!==stagedMemory.stageToken||
       profileReviewStart?.provider!==memoryProvider){
      setProfileReviewStart({from:profileEvidence.length,token:stagedMemory.stageToken,provider:memoryProvider})
    }
  },[freshPrivateProfile,profileSelected,approvedProfileAudit,stagedMemory?.stageToken,memoryProvider,
    newProfileProgress?.ratings.length,profileEvidence.length,profileReviewStart])
  const reviewAvailable=profileSelected&&profileReviewStart!==null&&
    approvedProfileAudit?.status==='available'&&
    profileReviewStart.token===stagedMemory?.stageToken&&
    profileReviewStart.provider===memoryProvider
  const profileReviewProgress=reviewAvailable
    ?coachProfileReviewProgress({audit:approvedProfileAudit,
      turns:profileEvidence.slice(profileReviewStart.from),locale:conversationLang})
    :null
  const profileProgress=profileReviewProgress||
    (profileReviewStart!==null?{version:COACH_PROFILE_REVIEW_VERSION,
      completed:false,finished:false,ratings:[],total:8,step:1,
      current:'permission',axisTitle:({ru:'Проверка доступа',en:'Access review',es:'Revisión de acceso'})[lang]}:
      newProfileProgress)
  const persistedScenarioVersion=sessionContract.scenarioVersion??null
  const clarityPinnedVersion=clarityCourseDay(selectedCourseId)&&persistedScenarioVersion===clarityMethod?.scenarioVersion?persistedScenarioVersion:null
  const conversationReviewAlreadyStarted=courseFieldReview?.version===THEMATIC_TRANSCRIPT_REVIEW_VERSION&&courseFieldReview.events?.length>0
  // The admitted, successfully started standard voice lane verifies the same
  // authored questions through the existing deterministic transcript review.
  // A committed structured gate always retains authority.
  const standardLiveTranscriptReview=Boolean(standardModuleVoiceAdmitted&&geminiLiveConsent&&sessionClockStarted&&!courseGate)
  const standardResumeAwaitingPlay=Boolean(restoredStandardVoice&&resumePending&&liveVoiceReady&&!courseGate)
  const courseGateRequired=!standardLiveTranscriptReview&&!clarityPinnedVersion&&!standardResumeAwaitingPlay&&!conversationReviewAlreadyStarted&&!freshPrivateProfile&&!profileV3&&coachCourseGateHandoffRequired({enabled:courseGateEnabled,autosave:autoSaveEnabled,courseSessionId:selectedCourseId,locale:conversationLang,opening:openingProgress})
  const courseGateCanStart=Boolean(courseGateRequired&&!courseGate&&!courseGateAttemptRef.current&&voiceState.phase==='idle'&&!busy&&!paused&&!protocolOpen)
  const geminiChatEntryVisible=!acquaintanceEntry&&(!privateTextOnly||writtenChatEntry&&restoredWrittenChat)&&!courseGateRequired&&!clarityCourseDay(selectedCourseId)&&!paused&&voiceState.phase==='idle'
  const chatPreferences=useCoachChatPreferences(protocolOwnerReady?protocolOwnerRef.current:null,coachEngine==='gemini_paid'&&geminiConsent&&geminiCapabilities.gemini_paid===true,selectedCourseId===INTRODUCTORY_COACH_SESSION_ID&&(writtenChatEntry||selectedGeminiEngine))
  const freeWrittenChatAllowed=!restoredDraft&&(coachEngine==='gemini_free'||turns.length===0)
  const writtenChannelReady=geminiEngineReady&&(!restoredDraft||restoredGeminiChatAuthorized)
  const channelHref=(kind,id=null)=>coachChannelHref(coachSessionHref(lang,personaId,settings),kind,id)
  const writtenCallHref=writtenChatEntry?introductoryCoachHref(coachSessionHref(lang,personaId,settings)):null
  const switchChannelId=!protocolSaved&&!protocolOpen&&autoSaveEnabled&&turns.length>0&&selectedCourseId===INTRODUCTORY_COACH_SESSION_ID&&!freshPrivateProfile&&!courseGate&&!profileV3&&protocolIdRef.current?protocolIdRef.current:null
  // Never let the free dialogue ask another core question while the server gate is required.
  useEffect(()=>{
    if(courseGateRequired&&!courseGate&&!busy&&voiceState.phase!=='idle')speechRef.current?.stop?.()
  },[courseGateRequired,courseGate,busy,voiceState.phase])
  const profileV3Active=Boolean(profileV3&&!profileV3.step.closed)
  const freshProfileAwaiting=Boolean(freshPrivateProfile&&profileSelected&&!profileV3&&!profileV3Fault)
  const structuredProfileCanStart=freshPrivateProfile?Boolean(freshProfileAwaiting&&autoSaveEnabled&&profileV3Enabled&&coachProfileTrackForCourse(selectedCourseId)):restoredDraft&&profileV3CanStart
  const profileActive=Boolean(profileSelected&&profileProgress&&!profileV3&&!restoredProfileProof.current)
  const continuityChoice=openingProgress.answers.continuity?.kind||''
  const personalApproved=shareSavedMemory&&memoryReady&&openingProgress.checkmarks.name&&
    openingProgress.checkmarks.continuity&&openingProgress.checkmarks.focus&&
    stagedMemory?.sharePersonal===true&&stagedMemory?.personal?.stage==='personal'
  const memorySharePrior=shareSavedMemory&&memoryReady&&allowOpeningPrior&&stagedMemory?.sharePrior===true&&continuityChoice==='previous'
  const memoryShareGoals=Boolean(personalApproved&&stagedMemory?.allowGoals&&!contextPaused)
  const memoryShareTests=Boolean(personalApproved&&stagedMemory?.assessmentsAllowed&&!contextPaused)
  const entryMemoryToken=entryMemoryReady&&!contextPaused&&!openingProgress.declined&&
    (continuityChoice!=='new'||openingProgress.answers.continuity?.automatic===true)?entryMemoryGrant.token:''
  // An optional, very soft acknowledgment on the FOUR lit milestones only.
  // The feelings checkbox (step 5) has no sound or lamp by design.
  const previousOpeningLamps=useRef(null)
  useEffect(()=>{
    const current=openingProgress.lamps,old=previousOpeningLamps.current
    previousOpeningLamps.current=current
    if(!old||!sessionClockStarted||paused||voiceState.phase==='speaking'||
      !['invitation','identity','focus','confirmation'].some(key=>current[key]&&!old[key]))return
    try{
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio)return
      const ctx=new Audio(),osc=ctx.createOscillator(),gain=ctx.createGain()
      const now=ctx.currentTime
      osc.type='sine';osc.frequency.setValueAtTime(680,now)
      osc.frequency.exponentialRampToValueAtTime(880,now+0.075)
      gain.gain.setValueAtTime(0.0001,now)
      gain.gain.exponentialRampToValueAtTime(0.013,now+0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001,now+0.11)
      osc.connect(gain);gain.connect(ctx.destination)
      osc.onended=()=>{void ctx.close().catch(()=>{})}
      osc.start(now);osc.stop(now+0.12)
    }catch{/* Sound is optional; the visual checkpoint is authoritative. */}
  },[openingProgress.lamps.invitation,openingProgress.lamps.identity,
    openingProgress.lamps.focus,openingProgress.lamps.confirmation,sessionClockStarted,paused,voiceState.phase])
  // Render finalized submitted input immediately, even before a provider or
  // encrypted gate receipt. This display-only list never authorizes a fact.
  const pendingProtocolInput=inFlightClientRef.current?.message||
    (courseGateAttemptRef.current?.action==='course-gate-answer'?courseGateAttemptRef.current.content:'')
  const protocolDisplayTurns=pendingProtocolInput?[...turns,{role:'user',content:pendingProtocolInput,unanswered:true}]:turns
  const openingCaptured=openingCapturedAnswers(protocolDisplayTurns.slice(traversalStart),history=>coachOpeningProgress({turns:history,locale:conversationLang,personaId,...localOpeningScope}))
  const openingPosition=openingStagePosition(openingProgress,conversationLang,openingCaptured)
  const profilePosition=profileStagePosition(profileProgress,COACH_PROFILE_AXES,conversationLang)
  const stageIds=coachSessionVisibleStageIds(visibleMethodId,{legacy:progressValid&&!meaningProgressValid})
  const stageChecklistTitles=stageIds.map((stepId,index)=>semanticStageTitles[conversationLang]?.[stepId]||
    methodStepTitles[conversationLang]?.[stepId]||ui.stages[index]||stepId)
  const methodPosition=methodStagePosition(stageIds,stageChecklistTitles,
    Math.max(0,Math.min(stageIds.length-1,visibleStageIndex)),progressValid,lastRecordedProgress?.completed)
  // Use acknowledged server review when present. Never allow a stale local
  // review or temporarily inconsistent turn snapshot to crash the session.
  const visibleClarityBatch=clarityBatch&&clarityBatchStillBound(clarityBatch,turns)?clarityBatch:null
  const coursePrompt=courseGate?.step.prompt||visibleClarityBatch?.prompt
  let courseRows=[],clarityNextQuestion=null,reviewedTerminalBatch=false
  let effectiveCourseReview=courseGate?courseGate.step.review:courseFieldReview
  const conversationalScenarioVersion=clarityCourseDay(selectedCourseId)?null:persistedScenarioVersion
  const courseScenarioVersion=persistedScenarioVersion
  const courseSchema=sessionContract.schema??null
  const selectedCourseProtocol=sessionContract.kind==='course-ready'
  const gateProtocol=courseGate?.protocol
  const gateConflict=Boolean(courseGate&&(
    (courseGate.step.scenarioVersion??null)!==courseScenarioVersion||
    gateProtocol?.courseSessionId!==selectedCourseId||
    (gateProtocol.dialogueRelease??null)!==dialogueRelease||
    (protocolIdRef.current&&gateProtocol.id!==protocolIdRef.current)
  ))
  let courseReviewInvalid=courseUnavailable||gateConflict||!coachCourseReviewMatchesContract(effectiveCourseReview,sessionContract)
  if(courseReviewInvalid)effectiveCourseReview=null
  const authoredGoalProtocol=selectedCourseId==='goal_result'&&courseSchema?.source===thematicScenarioVersion(selectedCourseId)
  // Do not use opening answers as core field candidates. Retain original indices.
  let openingEnd=traversalStart-1,openingCount=0
  for(let i=traversalStart;i<turns.length&&openingCount<openingProgress.consumedTurns;i++){
    if(turns[i].role==='user'&&turns[i].unanswered!==true){openingCount++;openingEnd=i}
  }
  if(openingProgress.completed&&!profileSelected&&courseSchema&&!courseReviewInvalid){
    try{
      const schemas=['ru','en','es'].map(locale=>({locale,schema:coachCourseProtocolSchema(selectedCourseId,locale,{scenarioVersion:courseScenarioVersion,dialogueRelease,template:sessionContract.template||selectedClarityTemplate})}))
      const across=(row,test)=>schemas.some(({locale,schema})=>{
        const field=schema?.checkpoints.find(x=>x.id===row.id)
        return field&&test(field,locale)
      })
      // Match the same spoken Tarot question as the encrypted draft. The
      // coach may acknowledge the client before asking the exact question.
      const tarotTranscript=selectedCourseId===TAROT_SESSION_ID&&courseScenarioVersion===THEMATIC_EXPANDED_VERSION&&!courseGate&&!courseGateRequired
      const transcriptQuestion=(field,locale,text)=>{
        if(checkpointQuestionMatches(field,locale,text))return text
        return tarotTranscript&&[TAROT_REQUEST_FIELD_ID,TAROT_SELECTION_FIELD_ID].includes(field.id)?checkpointConfirmedTranscriptQuestion(field,locale,text):null
      }
      const matches=(row,text)=>typeof text==='string'&&across(row,(field,locale)=>transcriptQuestion(field,locale,text.trim())!==null)
      if(!courseGate&&!courseGateRequired&&clarityPinnedVersion){
        effectiveCourseReview=deriveClarityRelayReview(selectedCourseId,turns,openingEnd,dialogueRelease,selectedClarityTemplate)
      }else if(!courseGate&&!courseGateRequired&&(!courseScenarioVersion||conversationalScenarioVersion===courseScenarioVersion)){
        // Existing explicit review events win. Reconstruct only exact spoken/
        // typed question + literal answer + exact echo + explicit assent.
        // No inference from the currently suggested field and no new provider.
        effectiveCourseReview=boundTranscriptReview({courseId:selectedCourseId,turns,fields:courseSchema.checkpoints,
          existing:effectiveCourseReview||(conversationalScenarioVersion?{version:THEMATIC_TRANSCRIPT_REVIEW_VERSION,courseSessionId:selectedCourseId,events:[]}:null),afterIndex:openingEnd,matchQuestion:matches,
          ...(conversationalScenarioVersion?{reviewVersion:THEMATIC_TRANSCRIPT_REVIEW_VERSION}:{}),
          matchEcho:(row,q,quote,echo)=>typeof echo==='string'&&across(row,(field,locale)=>{
            const canonical=transcriptQuestion(field,locale,q)
            return canonical!==null&&checkpointConfirmationMatches(field,canonical,quote,locale,echo)
          }),
          answerClass:protocolAnswerClass,normalize:(value,id,history)=>normalizeCoachCourseFieldReview(value,id,history,sessionContract.template)})
      }
      courseRows=coachCourseProtocolRows(selectedCourseId,turns,effectiveCourseReview?.courseSessionId===selectedCourseId?effectiveCourseReview:null,conversationLang,{scenarioVersion:courseScenarioVersion,dialogueRelease,template:sessionContract.template||selectedClarityTemplate})
      if(clarityPinnedVersion&&selectedClarityTemplate){
        reviewedTerminalBatch=Boolean(effectiveCourseReview?.events?.some(event=>
          event.binding?.method==='owner_batch'&&event.binding.confirmationTurnIndex===turns.length-1))
        if(reviewedTerminalBatch)clarityNextQuestion=nextClarityQuestionAfterBatch(selectedClarityTemplate,effectiveCourseReview,courseRows,turns,conversationLang)
      }
      courseRows=courseCapturedRows(courseRows,protocolDisplayTurns,matches,{afterIndex:openingEnd,livePrompt:coursePrompt})
      courseRows=pendingCourseBatchRows(courseRows,coursePrompt)
    }catch{
      courseReviewInvalid=true
      courseRows=courseSchema.checkpoints.map(row=>({...row,status:'not_explored',turnIndex:null,quote:''}))
    }
  }
  const coursePosition=courseStagePosition(courseRows.length?courseRows:selectedCourseProtocol?courseSchema.checkpoints.map(row=>({...row,status:'not_explored',quote:'',turnIndex:null})):[],{promptId:courseReviewInvalid?null:coursePrompt?.fieldId||clarityNextQuestion?.fieldId,
    paused:courseReviewInvalid||courseGate?.step.paused,completed:!courseReviewInvalid&&courseGate?.step.completed,
    allowProvisional:openingProgress.completed&&!openingProgress.declined&&!courseGate&&!courseGateRequired&&!courseReviewInvalid&&!reviewedTerminalBatch})
  const savedProfile=profileV3?coachSavedProfileV3(profileV3.protocol,conversationLang):null
  const savedProfilePosition=savedProfileStagePosition(savedProfile,profileV3?.step,conversationLang)
  const profileMode=savedProfile?'profile-v3':profileActive?'profile':'method'
  const coreMode=({
    'course-ready':'course','course-unavailable':'course-unavailable',acquaintance:'acquaintance',
    profile:profileMode,'free-method':profileMode
  })[sessionContract.kind]
  const progressMode=openingActive&&!courseUnavailable?'opening':coreMode
  const detailPosition=coreMode==='profile-v3'?savedProfilePosition:coreMode==='profile'?profilePosition:
    coreMode==='course'?(openingActive?courseStagePosition((courseSchema?.checkpoints||[]).map(row=>({...row,status:'not_explored',quote:'',turnIndex:null})),{allowProvisional:false}):coursePosition):coreMode==='course-unavailable'?coursePosition:methodPosition
  const approvedClarity=coreMode==='course'&&(selectedClarityTemplate||courseScenarioVersion===clarityMethod?.scenarioVersion&&Boolean(courseScenarioVersion))?clarityVersionedStageView(selectedCourseId,openingPosition,detailPosition,conversationLang,openingActive&&!openingProgress.declined,dialogueRelease,selectedClarityTemplate):null
  const stagePosition=acquaintanceProgress?.position||approvedClarity?.position||groupedSessionPosition(openingPosition,detailPosition,{mode:coreMode,courseId:selectedCourseId,locale:conversationLang,courseStages:sessionContract.stages,openingActive:openingActive&&!openingProgress.declined})
  const visibleProgressStep=stagePosition.step
  const visibleProgressTotal=stagePosition.total
  const visibleProgressName=approvedClarity||coreMode==='course'&&authoredGoalProtocol?coachCourseFocusLabel(selectedCourseId,conversationLang):progressMode==='opening'?({ru:'Начало сессии',en:'Session opening',es:'Inicio de sesión'}[conversationLang]):
    progressMode==='profile-v3'?savedProfile.title:progressMode==='profile'?({ru:'Личный профиль',en:'Personal profile',es:'Perfil personal'}[conversationLang]):
    progressMode==='course'?({ru:'Пункты протокола',en:'Session checkpoints',es:'Puntos de la sesión'}[conversationLang]):visibleMethodName
  const stageDescription=methodPosition.rows[methodPosition.index]?.label||methodPosition.rows.at(-1)?.label||''
  const plannedCourse=progressMode==='course'&&!courseGate&&!reviewedTerminalBatch&&detailPosition.index>=0
  const visibleProgressDescription=stagePosition.index>=0?
    (plannedCourse?({ru:'Ориентир: ',en:'Suggested checkpoint: ',es:'Punto orientativo: '}[conversationLang]):'')+stagePosition.rows[stagePosition.index].label+' · '+stagePosition.rows[stagePosition.index].recorded+'/'+stagePosition.rows[stagePosition.index].total:
    courseReviewInvalid&&progressMode==='course'?({ru:'Ожидаем подтверждённый протокол',en:'Waiting for the verified protocol',es:'Esperando el protocolo verificado'}[conversationLang]):
    stagePosition.finished?({ru:'Пункты обработаны',en:'Steps reviewed',es:'Pasos revisados'}[conversationLang]):
    openingProgress.declined?({ru:'Сессия не начата',en:'Session not started',es:'Sesión no iniciada'}[conversationLang]):
    ({ru:'Ожидание следующего этапа',en:'Waiting for next step',es:'En espera del siguiente paso'}[conversationLang])
  const keyInfoUi=keyInfoCopy[lang]
  const goalPrompts={
    en:{stress:'I would like to feel less stressed. Can we explore what is weighing on me?',energy:'I would like to restore my energy. Can we explore what is draining it?',relationships:'I would like to improve an important relationship. Can we explore what matters most?'},
    ru:{stress:'Я хочу снизить стресс. Давайте разберём, что сейчас на меня давит.',energy:'Я хочу восстановить энергию. Давайте посмотрим, что её забирает.',relationships:'Я хочу улучшить важные для меня отношения. Давайте разберёмся, что сейчас важнее всего.'},
    es:{stress:'Quiero reducir el estrés. Exploremos qué me está pesando.',energy:'Quiero recuperar mi energía. Exploremos qué me la está quitando.',relationships:'Quiero mejorar una relación importante. Exploremos qué es lo más importante.'}
  }[lang]||{}
  const goalLabels={stress:ui.stress,energy:ui.energy,relationships:ui.relationships}
  function chooseTopic(id){
    setSelectedGoal(goalLabels[id]||'')
    setDraft(previous=>previous.trim()?previous:(goalPrompts[id]||''))
    setError('')
  }
  function ensureReplayAudioOutput(){
    refreshCoachIos27PlaybackRoute(window.navigator)
    if(shouldUseCoachingWebAudio(window.navigator)&&
      (!replayAudioContextRef.current||replayAudioContextRef.current.state==='closed'))
      replayAudioContextRef.current=unlockCoachingAudioContext()
  }
  function previewGeminiCoachVoice(){
    setPlaybackNotice(courseVoiceOffline)
  }

  async function replayCoachReply(overrideText,{freshOpening=false,archiveOnly=false}={}){
    if(privateTextOnly||outputMutedRef.current||voicePauseRef.current||paused)return
    // Only an exact authored public greeting may use its saved recording or
    // local accessibility voice. Dynamic/private replies remain available as text.
    const spokenText=typeof overrideText==='string'?overrideText:latestCoachText
    if(speechRef.current?.resumeVoice?.())return
    if(replayBlocked&&replayPlayerRef.current){
      setReplayBlocked(false);setReplaying(true);setPlaybackNotice('')
      void replayPlayerRef.current.resume()
      return
    }
    if(!spokenText||replaying)return
    ensureReplayAudioOutput() // Reuse Web Audio unlocked in this Replay/Send gesture.
    setPlaybackNotice('');setReplayBlocked(false)
    // Read the synchronous transcript: typed Send can call this before React
    // renders the newly committed local identity answer. Only the exact public
    // editorial introduction may use its static MP3. Never replay a private
    // opening/name correction through cloud synthesis or a generic greeting.
    const replayTurn=[...turnsRef.current].reverse().find(turn=>turn.role==='assistant')
    const publicOpening=spokenText===coachSessionOpeningLine(personaId,conversationLang,'',openingScope)
    const privateOpening=!publicOpening&&(!replayTurn||
      (replayTurn.content===spokenText&&(replayTurn.stage==='opening'||Boolean(replayTurn.openingProgress))))
    if(privateOpening){
      setPlaybackNotice(({ru:'Персональное приветствие или уточнение имени доступно в тексте. Оно не отправляется в голосовой сервис.',en:'Your private greeting or name clarification remains available as text. It is not sent to a voice service.',es:'El saludo privado o la aclaración del nombre sigue disponible en texto. No se envía a un servicio de voz.'})[conversationLang])
      return
    }
    const replayingIntro=publicOpening&&(!replayTurn||replayTurn.stage==='opening')
    if(!replayingIntro){
      setPlaybackNotice(courseVoiceOffline)
      return
    }
    const controller=new AbortController()
    replayControllerRef.current=controller
    setReplaying(true)
    const fail=()=>{
      if(controller.signal.aborted||replayControllerRef.current!==controller)return
      replayControllerRef.current=null
      replayPlayerRef.current?.cancel();replayPlayerRef.current=null
      setReplayBlocked(false);setReplaying(false)
      setVoiceState({phase:'idle',beat:0})
      setCoachIos27AudioSession(window.navigator,'auto')
      setPlaybackNotice(voiceGate.naturalUnavailable)
    }
    if(replayingIntro){
      const introUrl=coachSessionOpeningAudioPath(personaId,conversationLang,openingScope)
      if(!introUrl){fail();return}
      // An absent archive uses only the existing local accessibility path;
      // this My Coach action cannot generate or charge for a new recording.
      try{
        replayPlayerRef.current=startDirectCoachIntroAudio(introUrl,{
          fallbackText:spokenText,locale:conversationLang,muted:outputMutedRef.current,archiveOnly:true,
          onStart:source=>{
            if(controller.signal.aborted||replayControllerRef.current!==controller)return
            setReplayBlocked(false);setReplaying(true)
            if(freshOpening)setIntroComplete(true)
            setPlaybackNotice(source==='device'?({ru:'Приветствие читает голос устройства.',en:'Your device is reading the greeting.',es:'El dispositivo está leyendo el saludo.'})[lang]:'')
            setVoiceState({phase:'speaking',beat:0})
          },
          onEnd:()=>{
            if(replayControllerRef.current!==controller)return
            replayControllerRef.current=null;replayPlayerRef.current=null
            setReplayBlocked(false);setReplaying(false)
            setVoiceState({phase:'idle',beat:0})
          },
          onBlocked:fail,onError:fail,
        })
      }catch{fail()}
      return
    }
  }
  // flushSync below commits the selected contract and its voice control during
  // the original tap. Read only that committed scope, including a bound release.
  useLayoutEffect(()=>{
    startFreshVoiceRef.current=(id,liveConsent,output)=>{
      const entryBlocked=!greetingAccepted||id!==selectedCourseId||restoredDraft||privateTextOnly||courseGateRequired||
        courseUnavailable||gateConflict||nameCorrectionRef.current||busy||paused||coachProfileOpen||
        replaying||document.visibilityState==='hidden'
      if(output||standardModule){
        const started=!entryBlocked&&Boolean(output)&&standardModuleVoiceAdmitted&&standardVoiceOffer&&liveVoiceReady&&liveConsent&&
          speechRef.current?.startStandardSession?.(output,{owner:protocolOwnerRef.current,personaId,
            locale:conversationLang,courseSessionId:id,protocolId:protocolIdRef.current})===true
        if(output&&greetingAccepted&&id===selectedCourseId)setStandardHandoffFailed(!started)
        return started
      }
      if(entryBlocked)return false
      if(liveConsent&&liveVoiceReady&&speechRef.current?.startSession?.()===true)return
      const openingLine=coachSessionOpeningLine(personaId,conversationLang,'',openingScope)
      replayCoachReply(openingLine,{freshOpening:true})
    }
    return ()=>{startFreshVoiceRef.current=null}
  })
  useEffect(()=>{
    const stopReplay=()=>{
      replayControllerRef.current?.abort()
      replayPlayerRef.current?.cancel()
      replayControllerRef.current=null;replayPlayerRef.current=null
      setCoachIos27AudioSession(window.navigator,'auto')
      const context=replayAudioContextRef.current
      replayAudioContextRef.current=null
      if(context)try{void context.close?.().catch?.(()=>{})}catch{}
      setReplayBlocked(false);setReplaying(false)
    }
    const onHidden=()=>{
      if(!document.hidden)return
      stopReplay()
      // Gemini owns its phase; never overwrite a synchronous pause with idle.
      pauseActionRef.current?.()
      if(!speechRef.current?.hasLiveSession?.())setVoiceState({phase:'idle',beat:0})
    }
    // A brief radio handoff or BFCache transition is not a transport failure.
    // Pause capture immediately, but let the socket close naturally if necessary.
    const onOffline=()=>pauseActionRef.current?.()
    const onPageHide=event=>{stopReplay();pauseActionRef.current?.({disconnect:event?.persisted!==true})}
    document.addEventListener('visibilitychange',onHidden)
    window.addEventListener('offline',onOffline)
    window.addEventListener('pagehide',onPageHide)
    return()=>{
      document.removeEventListener('visibilitychange',onHidden)
      window.removeEventListener('offline',onOffline)
      window.removeEventListener('pagehide',onPageHide)
      replayControllerRef.current?.abort()
      replayPlayerRef.current?.cancel()
      if(replayAudioContextRef.current)
        try{void replayAudioContextRef.current.close?.().catch?.(()=>{})}catch{}
      replayAudioContextRef.current=null
    }
  },[])

  function openCoachProfile(){
    coachProfileOpenRef.current=true
    // Profile is not End. Both transports preserve the current logical session.
    const kept=speechRef.current?.pauseSession?.()===true
    if(!kept&&!speechRef.current?.hasLiveSession?.())speechRef.current?.stop?.()
    cancelPendingCoachTurn()
    replayControllerRef.current?.abort()
    replayPlayerRef.current?.cancel()
    replayControllerRef.current=null
    replayPlayerRef.current=null
    setReplaying(false)
    if(!kept&&!speechRef.current?.hasLiveSession?.())setVoiceState({phase:'idle',beat:0})
    setCoachProfileOpen(true)
  }
  function toggleComposer(){
    const details=composerDetailsRef.current
    if(!details)return
    details.open=true
    if(viewExpanded){
      setViewExpanded(false)
      window.requestAnimationFrame(()=>composerRef.current?.focus())
    }else composerRef.current?.focus()
  }

  function queueWrittenSend(raw){
    const message=String(raw||'').trim(),owner=protocolOwnerRef.current
    if(!message||!owner||!protocolOwnerReady||authRequired||busy||resumeBusy||entryRecoveryVisible||greetingIdentity.status==='loading')return
    const scope=writtenChatSendScope({owner,coachId:personaId,locale:conversationLang,draftId:exactChannelDraftId})
    const next=writtenChatSendIntent(scope,message)
    if(!next||writtenChatSendDecision(writtenSendRef.current,{scope,draft:message,blocked:false,ready:true})==='send')return
    writtenSendRef.current=next
    setDraft(message);setError('')
    if(greetingAccepted)return
    if(exactChannelDraftId){
      if(!resumeError&&resumeList?.owner===owner&&resumeList.items.length===1)void restorePrivateDraft(resumeList.items[0])
    }else if(geminiCapabilities.gemini_free===true){
      offerFreshSession(INTRODUCTORY_COACH_SESSION_ID,{writtenChatEngine:'gemini_free'})
    }else if(entryChatOptionsRef.current){
      entryChatOptionsRef.current.open=true
      entryChatOptionsRef.current.querySelector('button:not(:disabled)')?.focus()
      entryChatOptionsRef.current.scrollIntoView({block:'nearest'})
    }
  }
  // A deliberate Send or suggestion can wait for the existing explicit consent,
  // but never survives a scope change, an edit, or a second provider submission.
  useEffect(()=>{
    const queued=writtenSendRef.current,owner=protocolOwnerRef.current
    if(!queued)return
    const scope=writtenChatEntry?writtenChatSendScope({owner,coachId:personaId,locale:conversationLang,draftId:exactChannelDraftId}):null
    const decision=writtenChatSendDecision(queued,{scope,draft,ready:writtenChannelReady,
      blocked:!protocolOwnerReady||!greetingAccepted||resumePending||entryRecoveryVisible||busy||authRequired||paused||voicePauseRef.current||protocolOpen||courseUnavailable||courseGateRequired||courseGateRef.current||courseGateAttemptRef.current||courseGateBusyRef.current})
    if(decision==='drop'){writtenSendRef.current=null;return}
    if(decision==='wait')return
    if(decision==='consent'){
      if(!queued.connectionShown){
        const pane=document.querySelector('[data-coach-gemini-chat-entry]')
        if(pane){queued.connectionShown=true;pane.scrollIntoView({block:'nearest'})}
      }
      return
    }
    writtenSendRef.current=null
    void sendMessage(queued.message)
  })
  async function send(event){
    event.preventDefault()
    if(acquaintanceEntry)return await sendAcquaintanceText()
    if(courseGateRequired||courseGateRef.current||courseGateBusyRef.current)return null
    if(voicePauseRef.current){
      if(liveVoiceSelected&&speechRef.current?.isResumeUnavailable?.()){
        if(!draft.trim())return null
        // Explicit local text continuation; never mint a second voice grant.
        speechRef.current.stop?.();voicePauseRef.current=false
        setVoiceState({phase:'idle',beat:0})
        return await sendMessage(draft.trim(),{forceLocal:true})
      }
      setError(({ru:'Нажмите Play, чтобы продолжить прежний разговор.',en:'Tap Play to resume the previous conversation.',es:'Pulsa Play para continuar la conversación anterior.'})[lang])
      return null
    }
    // An explicit typed archive lookup never interrupts either voice engine.
    if(!nameCorrectionRef.current&&!openingProgress.pendingNameCorrection&&handlePrivateLiveRecall(draft.trim())){
      setDraft('');setError('');return {mode:'private-archive'}
    }
    if(writtenChatEntry){
      if(!writtenChannelReady){queueWrittenSend(draft);return null}
      writtenSendRef.current=null
      return await sendMessage(draft.trim())
    }
    if(privateTextOnly&&!privateResumeVoice)return await sendMessage(draft.trim(),{forceLocal:true})
    // An explicitly chosen written Gemini channel never starts audio or TTS.
    // A running native Live session keeps its existing same-socket text path.
    if(geminiChatEntryVisible&&selectedGeminiEngine){
      if(!geminiEngineReady){setError(({ru:'Сначала разрешите обработку текста выбранным Gemini.',en:'First allow text processing by the selected Gemini service.',es:'Primero autoriza el procesamiento de texto por el servicio Gemini seleccionado.'})[lang]);return null}
      return await sendMessage(draft.trim())
    }
    if(liveVoiceSelected){
      // Typed turns go over the SAME Gemini Live WebSocket, never the old
      // text-model + WAV-TTS pipeline. Do not charge another provider.
      const message=draft.trim()
      if(!message)return null
      if(nameCorrectionRef.current||openingProgress.pendingNameCorrection||coachExplicitNameCorrection(message)||(coachExplicitRecall(message)&&(coachingBrainSafety({locale:conversationLang,message,turns:turnsRef.current})||coachingBrainBoundary({locale:conversationLang,message,turns:turnsRef.current})))){
        speechRef.current?.stop?.();voicePauseRef.current=false
        setVoiceState({phase:'idle',beat:0})
        return await sendMessage(message,{forceLocal:true})
      }
      // An unavailable or stopped transport must not lock the text composer.
      // The same first-party coach continues locally; no other provider is called.
      if(!liveVoiceReady||voiceState.phase==='idle'||
         (voicePaused&&speechRef.current?.isResumeUnavailable?.()))return await sendMessage(message,{forceLocal:true})
      const accepted=speechRef.current?.sendText?.(message)===true
      if(accepted){setDraft('');setError('');return {mode:'live'}}
      if(voicePaused){setError(({ru:'Нажмите Play, чтобы продолжить прежний разговор.',en:'Tap Play to resume the previous conversation.',es:'Pulsa Play para continuar la conversación anterior.'})[lang]);return null}
      setError(({ru:'Сначала начните живую голосовую сессию.',
        en:'Start the live voice session first.',
        es:'Primero inicia la sesión de voz en vivo.'})[lang])
      return null
    }
    // Preserve Safari's unlocked audio output through the asynchronous model
    // round trip. The old stop() destroyed it and left typed replies silent.
    const liveVoice=speechRef.current?.pauseForTypedTurn?.()===true
    if(!liveVoice&&!privateResumeVoice)ensureReplayAudioOutput()
    const result=await sendMessage(draft.trim())
    if(result?.reply){
      const spokeInSession=liveVoice&&speechRef.current?.speakReply?.(result)
      if(!privateResumeVoice&&!spokeInSession&&!['safety','boundary','identity'].includes(result.mode))
        replayCoachReply(result.reply)
      if(liveVoice&&!spokeInSession)speechRef.current?.resumeAfterTypedFailure?.()
    }else if(liveVoice)speechRef.current?.resumeAfterTypedFailure?.()
    return result
  }
  async function retryCoachModelAfterOutage(){
    // A synthetic readiness recheck is allowed only on a new submitted user turn,
    // never in the background. It sends no client message or conversation history.
    if(!prepareTextModel||authRequired||!coachModelProbeRetryAllowed(readiness,modelProbeRef.current.lastAttempt,Date.now())||
      modelProbeRef.current.controller)return false
    modelProbeRef.current.lastAttempt=Date.now()
    // A slow synthetic recheck can only enable a later turn. Never replay
    // the message already answered locally or start a second probe.
    let timer
    try{
      return await Promise.race([checkTextModel(modelProbeRef.current),
        new Promise(resolve=>{timer=setTimeout(()=>resolve(false),2000)})])
    }finally{clearTimeout(timer)}
  }
  async function checkTextModel(probe){
    const controller=new AbortController()
    probe.controller=controller
    // Up to two 12 s synthetic checks plus network overhead.
    try{
      const signal=coachRequestSignal(26000,controller.signal)
      const response=await fetch('/api/app/my-coach/probe',{
        method:'POST',credentials:'same-origin',cache:'no-store',signal,
        headers:{'Content-Type':'application/json'},body:'{}',
      })
      if(controller.signal.aborted)return false
      if(response.status===401){setAuthRequired(true);throw Error('PROBE_UNAUTHORIZED')}
      const result=await response.json().catch(()=>null)
      if(controller.signal.aborted)return false
      const next=response.ok&&result?.schema==='HH_COACHING_BRAIN_PROBE_V1'
        ?{status:result.status==='verified'?'verified':'unavailable',reason:result.reason||''}
        :{status:'unavailable',reason:'model_unavailable'}
      if(next.status!=='verified')probe.lastAttempt=Date.now()
      setReadiness(next)
      setStreamingReady(next.status==='verified'&&result?.privacyRouting==='account_zdr_owner_confirmed')
      return next.status==='verified'
    }catch{
      if(controller.signal.aborted)return false
      probe.lastAttempt=Date.now()
      setReadiness({status:'unavailable',reason:'model_unavailable'})
      setStreamingReady(false)
      return false
    }finally{
      if(probe.controller===controller)probe.controller=null
    }
  }
  // The first-party archive and provider consent remain separate. Save the
  // actual finalized client words even when the model never replies.

  function acceptClarityRelayClock(ack,selection){
    if(!draftMountedRef.current||!autoSaveRef.current||(restoredDraft&&!restoredRelay)||protocolSaved||
      clarityCourseDay(selectedCourseId)!==selection?.day)return false
    const owner=protocolOwnerRef.current
    const next=projectClarityPanelClock({previous:relayClockRef.current,selection,owner,ack})
    if(!next||next.coachId!==personaId||!next.visitId||(protocolIdRef.current&&protocolIdRef.current!==next.protocolId)||
       (activeCourseRunId&&activeCourseRunId!==next.runId))return false
    const firstRelayAck=!relayClockRef.current
    if(firstRelayAck&&!protocolStartedRef.current)protocolStartedRef.current=new Date().toISOString()
    relayClockRef.current=next;protocolIdRef.current=next.protocolId
    if(!protocolOriginPersonaRef.current)protocolOriginPersonaRef.current=personaId
    setRestoredCourseRunId(next.runId);setRestoredClarityTimeKnown(true)
    setActiveSessionSeconds(activeClockRef.current.restore(Math.floor(next.elapsedMs/1000)))
    setSessionClockStarted(true)
    if(turnsRef.current.length)queuePrivateDraft(turnsRef.current)
    if(next.status==='time_limit'){
      clarityTimeLimit.current=true
      setProtocolFinishedAt(new Date().toISOString());setProtocolEditing(false);setPaused(true);setProtocolOpen(true)
    }
    return true
  }

  function clarityBatchStillBound(batch,rows){
    const clock=relayClockRef.current
    return Boolean(batch&&clock&&draftMountedRef.current&&autoSaveRef.current&&
      !protocolSaved&&!protocolSaving&&!protocolSaveLocked&&!protocolSaveSnapshotRef.current&&
      clock.accountId===protocolOwnerRef.current&&clock.accountId===batch.clock.accountId&&
      clock.runId===activeCourseRunId&&clock.runId===batch.clock.runId&&
      clock.protocolId===protocolIdRef.current&&clock.protocolId===batch.clock.protocolId&&
      clock.visitId===batch.clock.visitId&&clock.coachId===personaId&&clock.coachId===batch.clock.coachId&&
      ['active','pausing','paused'].includes(clock.status)&&clock.day===clarityCourseDay(selectedCourseId)&&
      selectedClarityTemplate?.templateVersion===batch.templateVersion&&selectedClarityTemplate.releaseId===dialogueRelease&&
      rows===batch.source)
  }
  function offerClarityBatch(rows){
    const clock=relayClockRef.current
    if(!clarityPinnedVersion||!selectedClarityTemplate||clock?.status!=='active'||!openingProgress.completed||
      openingProgress.declined||courseReviewInvalid||courseGate||courseGateRequired)return false
    const user=rows.at(-1)
    if(!user||user.visitId!==clock.visitId||user.coachId!==clock.coachId)return false
    const prompt=clarityCourseBatchPending(selectedClarityTemplate,rows,conversationLang,effectiveCourseReview)
    if(!prompt)return false
    const batch={clock,source:rows,templateVersion:selectedClarityTemplate.templateVersion,prompt}
    if(!clarityBatchStillBound(batch,rows))return false
    clarityBatchRef.current=batch;setClarityBatch(batch)
    return true
  }
  async function submitClarityBatch(batch,decision,choices){
    if(batch!==clarityBatchRef.current||batch.busy||!clarityBatchStillBound(batch,turnsRef.current))return
    if(decision==='individual'&&!batch.next){clarityBatchRef.current=null;setClarityBatch(null);return}
    let attempt=batch
    if(!attempt.next){
      if(!['confirm','review'].includes(decision))return
      const {prompt,clock}=batch
      let content
      try{
        content=decision==='confirm'?courseBatchCopy(conversationLang).accept:
          courseBatchDecisionText(prompt.fields,courseBatchDecisions(prompt.fields,choices),conversationLang)
      }catch{const failed={...batch,error:true};clarityBatchRef.current=failed;setClarityBatch(failed);return}
      const scope={coachId:clock.coachId,visitId:clock.visitId}
      const entries=[{...scope,role:'assistant',authorPersonaId:clock.coachId,mode:'offline',content:prompt.text},
        {...scope,role:'user',content}]
      if(!coachProtocolCanAppend(batch.source,entries)){setError(protocolCopy[lang].limit);return}
      attempt={...batch,next:[...batch.source,...entries]}
    }
    attempt={...attempt,busy:true,error:false}
    clarityBatchRef.current=attempt;setClarityBatch(attempt)
    const queued=queuePrivateDraft(attempt.next)
    const revision=queued?await autoSaveQueueRef.current?.flush():null
    if(clarityBatchRef.current!==attempt||!clarityBatchStillBound(attempt,turnsRef.current))return
    if(!Number.isInteger(revision)){
      const failed={...attempt,busy:false,error:true}
      clarityBatchRef.current=failed;setClarityBatch(failed);return
    }
    turnsRef.current=attempt.next;setTurns(attempt.next)
    clarityBatchRef.current=null;setClarityBatch(null)
  }

  function privateDraftOutbox(){return draftOutboxRef.current??(draftOutboxRef.current=coachDraftOutbox())}
  function privateDraftDiscardOutbox(){return draftDiscardOutboxRef.current??(draftDiscardOutboxRef.current=coachDraftDiscardOutbox())}
  function privateProfileActionOutbox(){return profileActionOutboxRef.current??(profileActionOutboxRef.current=profileDraftActionOutbox())}
  async function clearPrivateProfileActions(owner,id){
    try{await clearCoachCourseAnswers(owner,id)}
    catch(error){if(error?.code!=='COACH_OUTBOX_STORAGE')throw error}
    try{await discardProfileDraftActions(owner,id,privateProfileActionOutbox())}
    catch(error){if(error?.code!=='COACH_OUTBOX_STORAGE')throw error}
  }
  async function sendPrivateDraftCheckpoint(owner,revision,snapshot,{signal}={}){
    if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
    const cancellations=await privateDraftDiscardOutbox().list(owner).catch(error=>{if(error?.code==='COACH_OUTBOX_STORAGE')return [];throw error})
    if(cancellations.some(op=>op.value?.id===snapshot.protocol.id))throw Object.assign(Error('DRAFT_DISCARD_PENDING'),{code:'DRAFT_DISCARD_PENDING'})
    if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
    const recoveryHeaders=revision===1&&directRecoveryOrigin.current?.protocolId===snapshot.protocol.id
      ?await structuredRecoveryHeaders():{}
    const body=JSON.stringify({action:'checkpoint',consent:true,revision,value:snapshot})
    const response=await fetch('/api/app/my-coach/draft',{
      method:'POST',credentials:'same-origin',cache:'no-store',signal,
      headers:{'Content-Type':'application/json','X-HH-Account-ID':owner,...recoveryHeaders},
      body,keepalive:new TextEncoder().encode(body).length<60000,
    })
    let result=await response.json().catch(()=>null)
    if(!response.ok){
      const failed=Object.assign(Error('DRAFT_SAVE_FAILED'),{code:result?.error,status:response.status})
      if(response.status!==409||result?.error!=='MY_COACH_DRAFT_CONFLICT')throw failed
      if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
      const readback=await fetch('/api/app/my-coach/protocol?view=page&id='+encodeURIComponent(snapshot.protocol.id),{
        credentials:'same-origin',cache:'no-store',signal,headers:{'X-HH-Account-ID':owner}})
      const page=await readback.json().catch(()=>null)
      if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
      const receipt=readback.ok?coachDraftAcknowledgmentFromPage(revision,snapshot,page):null
      if(!receipt)throw failed
      result=receipt
    }
    if(result?.logicalTime)acceptDraftClockTime(owner,snapshot.protocol.id,result.logicalTime)
    return result
  }
  async function sendPrivateDraftDiscard(owner,id,{signal}={}){
    if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
    const response=await fetch('/api/app/my-coach/draft',{method:'POST',credentials:'same-origin',cache:'no-store',signal,
      headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},
      body:JSON.stringify({action:'discard',confirmed:true,id})})
    const result=await response.json().catch(()=>null)
    if(!response.ok)throw Object.assign(Error('DRAFT_DISCARD_FAILED'),{code:result?.error,status:response.status})
    return result
  }
  async function recoverPendingPrivateDrafts(owner,signal){
    let result
    try{result=await recoverCoachDraftOutbox({ownerId:owner,outbox:privateDraftOutbox(),discardOutbox:privateDraftDiscardOutbox(),signal,
      sendDiscard:(id,options)=>sendPrivateDraftDiscard(owner,id,options),
      afterDiscard:id=>clearPrivateProfileActions(owner,id),
      send:(revision,value,options)=>sendPrivateDraftCheckpoint(owner,revision,value,options)})}
    catch(error){
      // Restricted browsers may have no local storage. Direct acknowledged
      // server saves remain available; never describe them as locally durable.
      if(error?.code==='COACH_OUTBOX_STORAGE'){setAutoSaveStatus('error');return}
      throw error
    }
    if(result.blocked.length)throw Error('DRAFT_RECOVERY_PENDING')
    try{
      // Without a current recovery proof this can only read an already applied
      // request receipt. An uncommitted answer remains pending for Continue.
      const profile=await recoverProfileDraftActions({ownerId:owner,outbox:privateProfileActionOutbox(),signal,
        readPage:async(id,{signal})=>{
          if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
          const response=await fetch('/api/app/my-coach/protocol?view=page&id='+encodeURIComponent(id),{
            credentials:'same-origin',cache:'no-store',signal,headers:{'X-HH-Account-ID':owner}})
          const page=await response.json().catch(()=>null)
          if(!response.ok||protocolOwnerRef.current!==owner)throw Error('PROFILE_READBACK_INVALID')
          return page
        },
        send:(request,options)=>sendPrivateProfileRequest(owner,request,options)})
      if(protocolOwnerRef.current===owner)profileRecoveryPendingRef.current={owner,operations:profile.pending}
    }catch(error){if(error?.code!=='COACH_OUTBOX_STORAGE')throw error}
  }
  function queuePrivateDraft(rows){
    // A pause acknowledgment or pagehide can offer the source again during this write.
    const review=clarityBatchRef.current
    if(review?.next&&clarityBatchStillBound(review,rows))rows=review.next
    if(courseGateRef.current||courseGateAttemptRef.current||courseGateBusyRef.current)return false
    if(profileV3BusyRef.current||profileV3FaultRef.current||(profileV3Ref.current&&!profileV3Ref.current.step.closed))return false
    const owner=protocolOwnerRef.current
    if(!autoSaveRef.current||!owner||protocolSaved||!rows.length)return
    if(clarityCourseDay(selectedCourseId)&&!restoredDraft&&(!relayClockRef.current||relayClockRef.current.accountId!==owner))return false
    if(!protocolIdRef.current)protocolIdRef.current=crypto.randomUUID()
    if(!protocolStartedRef.current)protocolStartedRef.current=new Date().toISOString()
    const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({
      turns:rows.slice(traversalStart),locale:conversationLang,
      personaId:openingEvidencePersonaId,...localOpeningScope,
    }))
    if(confirmedNameRef.current&&opening.checkmarks.name)opening.name=confirmedNameRef.current
    const terminalReceipt=selectedClarityTemplate&&rows.at(-1)?.role==='user'&&
      clarityCourseBatchReceipt(selectedClarityTemplate,rows,conversationLang,null,rows.length-3)
    let value
    try{
      value=normalizeMyCoachDraft({courseSessionId:selectedCourseId,...(freshPrivateProfile?{privateProfileV3Requested:true}:{}),protocol:{
        id:protocolIdRef.current,personaId:protocolOriginPersonaRef.current||personaId,methodId:restoredMethod.current||visibleMethodId,locale:restoredProfileProof.current?.value.block.locale||conversationLang,
        courseSessionId:selectedCourseId,...(persistedScenarioVersion?{courseScenarioVersion:persistedScenarioVersion}:{}),
        ...(dialogueRelease?{dialogueRelease}:{}),
        startedAt:protocolStartedRef.current,completedAt:new Date().toISOString(),
        durationSeconds:Math.floor(activeClockRef.current.sample(window.performance.now())),turnLayout:'chronological',
        ...(speechAmendmentsRef.current.length?{speechAmendments:speechAmendmentsRef.current}:{}),
        opening,...(restoredProfileProof.current?{[restoredProfileProof.current.key]:restoredProfileProof.current.value}:{}),
        turns:rows.map((row,index)=>({role:row.role,content:row.content,...coachTranscriptQualityFields(row),
          ...(row.visitId?{coachId:row.coachId,visitId:row.visitId,...(row.role==='assistant'?{authorPersonaId:row.authorPersonaId}:{})}:{}),
          ...(row.role==='assistant'&&typeof row.stage==='string'?{stage:row.stage.slice(0,64)}:{}),
          ...(row.role==='assistant'&&typeof row.suggestion==='string'?{suggestion:row.suggestion.slice(0,300)}:{}),
          ...(row.role==='user'&&(row.unanswered===true||index===rows.length-1&&!terminalReceipt)?{unanswered:true}:{}),
          ...(row.role==='assistant'&&row.interrupted===true?{interrupted:true}:{}),
          ...(row.role==='assistant'&&['ai','offline','wisdom','safety','boundary'].includes(row.mode)?{mode:row.mode}:{}),
        }))
      }},sessionContract.template||selectedClarityTemplate)
      // A malformed derived profile candidate cannot erase the raw conversation.
      const profile=restoredProfileCheckin.current|| (profileReviewProgress?coachProfileReviewProtocolSnapshot(profileReviewProgress):
        profileProgress&&profileReviewStart===null?coachProfileProtocolSnapshot(profileProgress):null)
      if(profile&&!restoredProfileProof.current){try{value=normalizeMyCoachDraft({...value,protocol:{...value.protocol,profileCheckin:profile}})}catch{/* retain the transcript */}}
    }catch{setAutoSaveStatus('error');return false}
    if(!autoSaveQueueRef.current){
      const id=protocolIdRef.current
      const queue=createCoachDraftQueue(
        (revision,snapshot,options)=>sendPrivateDraftCheckpoint(owner,revision,snapshot,options),
        state=>{
          if(draftMountedRef.current&&autoSaveRef.current&&autoSaveQueueRef.current===queue&&
             protocolOwnerRef.current===owner&&protocolIdRef.current===id)setAutoSaveStatus(state)
        },initialDraftRevision.current,{ownerId:owner,outbox:privateDraftOutbox()})
      autoSaveQueueRef.current=queue
    }
    try{return autoSaveQueueRef.current.offer(value)!==false}
    catch{setAutoSaveStatus('error');return false}
  }
  function retainPendingClient(){
    const pendingClient=inFlightClientRef.current
    if(!pendingClient)return true
    const rows=turnsRef.current,entry={role:'user',content:pendingClient.message,...pendingClient.capture,unanswered:true}
    // An authorized streamed sentence may already be audible when a request
    // is cancelled. Preserve it as interrupted, never as a verified full answer.
    const entries=pendingClient.approvedReply?[{...entry,unanswered:true},pendingClient.approvedReply]:[entry]
    if(!coachProtocolCanAppend(rows,entries)){setError(protocolCopy[lang].limit);return false}
    inFlightClientRef.current=null
    const next=[...rows,...entries]
    turnsRef.current=next;setTurns(next);queuePrivateDraft(next)
    return true
  }
  // The last reply must be captured even if the user leaves before React
  // commits a render. Do not rotate the archive or discard its first turns.
  function commitCompletedClientTurn(requestId,message,reply){
    if(turnRequestRef.current!==requestId||inFlightClientRef.current?.requestId!==requestId)return false
    const rows=turnsRef.current,entries=[{role:'user',content:message,...inFlightClientRef.current.capture},
      {...reply,coachId:personaId,capturedAt:new Date().toISOString()}]
    if(!coachProtocolCanAppend(rows,entries)){
      retainPendingClient();setError(protocolCopy[lang].limit);return false
    }
    const next=[...rows,...entries]
    inFlightClientRef.current=null
    turnsRef.current=next;setTurns(next);queuePrivateDraft(next)
    return true
  }
  async function discardPrivateDraft(){
    if(profileV3BusyRef.current||courseGateBusyRef.current)return
    if(autoSaveRef.current&&!window.confirm(({ru:'Остановить автосохранение и удалить незавершённую запись?',en:'Stop autosaving and discard this unfinished record?',es:'¿Detener el guardado automático y eliminar este borrador?'})[lang]))return
    autoSaveRef.current=false;setAutoSaveEnabled(false);setAutoArchive(null);autoSaveQueueRef.current?.stop()
    const owner=protocolOwnerRef.current,id=protocolIdRef.current
    if(!owner||!id){setAutoSaveStatus('idle');return}
    try{
      await discardCoachDraftOutbox({ownerId:owner,id,outbox:privateDraftOutbox(),discardOutbox:privateDraftDiscardOutbox(),
        settleLocal:()=>autoSaveQueueRef.current?.settleLocal?.(),
        afterDiscard:draftId=>clearPrivateProfileActions(owner,draftId),
        sendDiscard:(draftId,options)=>sendPrivateDraftDiscard(owner,draftId,options)})
      await autoSaveQueueRef.current?.discard?.()
      if(protocolOwnerRef.current!==owner||protocolIdRef.current!==id||!draftMountedRef.current)return
      profileV3Ref.current=null;setProfileV3(null);setProfileV3CanStart(false)
      profileV3FaultRef.current=false;setProfileV3Fault(false);restoredProfileProof.current=null
      profileV3PendingRef.current=null;setProfileV3Pending(null)
      // Explicit discard tombstones the old ID. A later voluntary manual
      // report is a new save decision, never a retry of the erased record.
      protocolSaveSnapshotRef.current=null
      restoreSpeechAmendments([]);setSpeechReviews([]);setLastSpeechReviewModel('')
      setProtocolSaveLocked(false)
      courseGateRef.current=null;courseGateAttemptRef.current=null;setCourseGate(null);setCourseGateAnswer('');setCourseGateError(false);setCourseFieldReview(null)
      setAutoSaveStatus('discarded')
    }catch{if(draftMountedRef.current&&protocolOwnerRef.current===owner&&protocolIdRef.current===id)setAutoSaveStatus('discard_error')}
  }
  useEffect(()=>{
    if(autoSaveStatus!=='discard_error')return
    const owner=protocolOwnerRef.current,id=protocolIdRef.current
    const retry=()=>{if(document.visibilityState==='visible'&&protocolOwnerRef.current===owner&&protocolIdRef.current===id)void discardPrivateDraft()}
    // One delayed retry, then only connectivity/visibility or an explicit tap.
    const timer=window.setTimeout(retry,5000)
    window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry)
    return()=>{window.clearTimeout(timer);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)}
  },[autoSaveStatus])
  useEffect(()=>{
    if(!autoSaveEnabled||protocolSaved)return
    const pendingClient=inFlightClientRef.current
    const rows=pendingClient?[...turns,{role:'user',content:pendingClient.message,...pendingClient.capture,unanswered:true}]:turns
    queuePrivateDraft(rows)
  },[turns,autoSaveEnabled,protocolSaved])
  // Time-only checkpoints must reach the same encrypted draft/CAS row.
  // Do not send a heartbeat each second; 30s cadence plus exact pause/exit.
  // The latest closure is used rather than stale opening/provider state.
  checkpointNowRef.current=({freeze=false,closing=false,manual=false}={})=>{
    if(!autoSaveRef.current||protocolSaved||resumePending)return
    if(freeze)freezeActiveClock()
    if(closing){
      // Actual page departure: commit received Live captions and any approved
      // streamed sentence before requesting the last private checkpoint.
      speechRef.current?.stop?.()
      cancelPendingCoachTurn()
      retainPendingClient()
    }
    const waiting=inFlightClientRef.current
    const offered=queuePrivateDraft(waiting?[...turnsRef.current,{role:'user',content:waiting.message,...waiting.capture,unanswered:true}]:turnsRef.current)
    // A receipt for an older draft cannot confirm a rejected current offer.
    if(manual&&!offered)return
    return autoSaveQueueRef.current?.flush()
  }
  useEffect(()=>{
    if(!autoSaveEnabled)return
    const retry=()=>{if(document.visibilityState==='visible')void autoSaveQueueRef.current?.flush()}
    const leave=()=>checkpointNowRef.current?.({freeze:true,closing:true})
    const hidden=()=>{if(document.visibilityState==='hidden')checkpointNowRef.current?.({freeze:true});else retry()}
    const heartbeat=()=>{if(document.visibilityState==='visible')checkpointNowRef.current?.()}
    window.addEventListener('online',retry);window.addEventListener('pagehide',leave)
    document.addEventListener('visibilitychange',hidden)
    const timeTimer=draftClockEligible?null:window.setInterval(heartbeat,30000)
    return()=>{window.clearInterval(timeTimer);window.removeEventListener('online',retry);window.removeEventListener('pagehide',leave);document.removeEventListener('visibilitychange',hidden)}
  },[autoSaveEnabled,draftClockEligible])
  // Private facts are kept out of model history and provider recovery.
  async function loadPrivateRecall(locale,{structured=false}={}){
    recallRequestRef.current?.abort()
    const controller=new AbortController();recallRequestRef.current=controller
    let timedOut=false
    const deadline=setTimeout(()=>{timedOut=true;controller.abort()},8000)
    const owner=protocolOwnerRef.current
    const sessionId=protocolIdRef.current
    setPrivateRecall(null)
    let result={kind:owner?'unavailable':'guest'}
    if(owner)try{
      const query=new URLSearchParams({view:'previous-context'})
      if(sessionId)query.set('exclude',sessionId)
      const response=await fetch('/api/app/my-coach/protocol?'+query,{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'X-HH-Account-ID':owner}})
      if(response.ok)result=await response.json()
    }catch{/* failure is not absence */}
    clearTimeout(deadline)
    if(recallRequestRef.current!==controller||(controller.signal.aborted&&!timedOut))return null
    if(protocolOwnerRef.current!==owner||protocolIdRef.current!==sessionId)return null
    const reply=privateCoachRecallText(result,locale)
    setPrivateRecall({owner,sessionId,reply})
    return structured?{reply,record:result.kind==='reviewed'?result:null,owner}:reply
  }
  function privateRecallReceipt(locale){return ({ru:'Я проверю предыдущую запись отдельно. Мы можем продолжать разговор.',en:'I’ll check the previous record separately. We can keep talking.',es:'Consultaré el registro anterior por separado. Podemos seguir hablando.'})[locale]}
  function handlePrivateLiveRecall(text){
    const guard={locale:conversationLang,message:text,turns:turnsRef.current}
    if(!coachExplicitRecall(text)||coachingBrainSafety(guard)||coachingBrainBoundary(guard))return false
    // No speech state, protocol receipt, busy flag or audio API is touched.
    // The account-bound lookup only updates the collapsed owner preview.
    void loadPrivateRecall(conversationLang)
    return true
  }
  function captureBasicIntroduction(){
    if(clarityCourseDay(selectedCourseId))return // local-only name salutation is captured by the voice runner
    if(turnsRef.current.length||courseGateRef.current||profileV3Ref.current)return
    const content=String(introduction||'').trim()
    if(!content)return
    const next=[{role:'assistant',content,locale:conversationLang,coachId:personaId,capturedAt:new Date().toISOString(),mode:'offline',stage:'opening',requestedSavedContext:Boolean(privateSalutation)}]
    if(!coachProtocolCanAppend([],next))return
    turnsRef.current=next;setTurns(next);queuePrivateDraft(next)
  }
  function capturePrivateLiveSalutation(){
    if(turnsRef.current.length||courseGateRef.current||profileV3Ref.current)return
    const content=privateSalutation
    if(!content)return
    const next=[{role:'assistant',content,locale:conversationLang,coachId:personaId,capturedAt:new Date().toISOString(),mode:'offline',stage:'opening',privateGreetingPrefix:true,requestedSavedContext:true}]
    if(!coachProtocolCanAppend([],next))return
    turnsRef.current=next;setTurns(next);queuePrivateDraft(next)
  }
  async function toggleSpeechDictionary(enabled){
    speechDictionaryRequest.current?.abort();speechDictionaryRequest.current=null;speechDictionaryRef.current=null
    setSpeechReviews(rows=>rows.map(row=>({...row,previous:''})))
    if(!enabled){setSpeechDictionaryState('off');return}
    const owner=protocolOwnerRef.current
    if(!owner){setSpeechDictionaryState('error');return}
    const controller=new AbortController(),locale=conversationLang
    speechDictionaryRequest.current=controller;setSpeechDictionaryState('loading')
    try{
      const response=await fetch('/api/app/my-coach/protocol',{method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},body:JSON.stringify({action:'speech-dictionary',consent:true,locale})})
      if(!response.ok)throw Error('DICTIONARY_UNAVAILABLE')
      const data=await response.json()
      if(controller.signal.aborted||speechDictionaryRequest.current!==controller||protocolOwnerRef.current!==owner)return
      if(data.locale!==locale||!Array.isArray(data.terms)||data.terms.length>32)throw Error('DICTIONARY_UNAVAILABLE')
      speechDictionaryRef.current={owner,locale,terms:data.terms};setSpeechDictionaryState('ready')
    }catch{if(!controller.signal.aborted&&speechDictionaryRequest.current===controller)setSpeechDictionaryState('error')}
  }
  function confirmSpeechAmendment(row){
    if(protocolSaved||protocolSaving||protocolSaveSnapshotRef.current||protocolSaveLocked||courseGateRef.current||courseGateAttemptRef.current||courseGateBusyRef.current||profileV3BusyRef.current||profileV3FaultRef.current||(profileV3Ref.current&&!profileV3Ref.current.step.closed)||row.pending||row.sessionId!==protocolIdRef.current||!turnsRef.current.length)return
    const text=String(row.edited??row.candidate??'').trim()
    if(!text)return
    try{
      const next=addSpeechAmendment(speechAmendmentsRef.current,{id:row.amendmentId,sessionId:row.sessionId,afterTurnCount:row.afterTurnCount,raw:row.raw,text,source:'client_confirmed',locale:row.locale,confirmedAt:new Date().toISOString()},turnsRef.current,protocolIdRef.current)
      restoreSpeechAmendments(next)
      setSpeechReviews(rows=>rows.filter(item=>item.id!==row.id))
      queuePrivateDraft(turnsRef.current)
    }catch{setError(({ru:'Не удалось сохранить уточнение.',en:'Could not keep the correction.',es:'No se pudo conservar la corrección.'})[lang])}
  }
  function appendLiveTranscript(role,text,{interrupted=false,requestedSavedContext=false,recognitionUncertain=false}={}){
    if(courseGateRef.current||courseGateAttemptRef.current||courseGateBusyRef.current)return
    const value=String(text||'').trim()
    if(!value)return
    // The transport emits final utterances once; identical consecutive words
    // can be legitimate client answers. Preserve them and the original opening.
    // Use the synchronous ref so End immediately after an audio packet sees it.
    const relayVisit=clarityCourseDay(selectedCourseId)?relayClockRef.current:null
    if(clarityCourseDay(selectedCourseId)&&(!relayVisit?.visitId||relayVisit.coachId!==personaId))return false
    const entry={role,content:value,locale:conversationLang,capturedAt:new Date().toISOString(),
      ...(role==='user'&&recognitionUncertain?{recognitionUncertain:true,unanswered:true}:{}),
      ...(relayVisit?{visitId:relayVisit.visitId,coachId:relayVisit.coachId,...(role==='assistant'?{authorPersonaId:relayVisit.coachId}:{})}:{}),
      ...(role==='assistant'?{coachId:personaId,mode:'ai',...(acquaintanceEntry?{}:{inference:{
        provider:'gemini_live_free',model:'gemini-3.1-flash-live-preview'}}),
        ...(interrupted?{interrupted:true}:{}),...(requestedSavedContext?{requestedSavedContext:true}:{})}:{})}
    if(!coachProtocolCanAppend(turnsRef.current,[entry])){
      setError(protocolCopy[lang].limit)
      queueMicrotask(()=>speechRef.current?.stop?.());return
    }
    if(role==='user')turnsRef.current=beforeClientTurn(turnsRef.current)
    const next=[...turnsRef.current,entry]
    turnsRef.current=next
    setTurns(next)
    if(!acquaintanceEntry)queuePrivateDraft(next)
    setSessionClockStarted(true)
    setIntroComplete(true)
    if(role==='user'){setSpeechPreview('')}
    else setStreamingPreview('')
    // Leave room for the last interrupted output when stopping; never silently
    // roll the report window and erase the first client statements.
    if(next.length>=MY_COACH_PROTOCOL_MAX_TURNS-2||next.reduce((sum,row)=>sum+String(row.content||'').length+String(row.suggestion||'').length,0)>=MY_COACH_PROTOCOL_MAX_CHARS-MY_COACH_PROTOCOL_MAX_TURN_CHARS*2){
      setError(protocolCopy[lang].limit)
      queueMicrotask(()=>speechRef.current?.stop?.())
    }
    return true
  }
  // A live caption can be followed by another client turn on the same
  // socket or in the text fallback after disconnect. Only a coach reply
  // can clear the pending marker on a previously checkpointed caption.
  function beforeClientTurn(rows){
    const prior=rows.at(-1)
    if(acquaintanceEntry||prior?.role!=='user'||prior.unanswered||rows.length-1<traversalStart||
       (selectedClarityTemplate&&clarityCourseBatchReceipt(selectedClarityTemplate,rows,conversationLang,null,rows.length-3)))return rows
    return [...rows.slice(0,-1),{...prior,unanswered:true}]
  }
  function markCoachSpeechInterrupted(spokenText){
    // The response remains in the report as visible text but is not reused as
    // something the client fully heard. Preserve the production barge-in logic.
    const next=markLatestCoachReplyInterrupted(turnsRef.current,spokenText)
    if(next===turnsRef.current)return
    turnsRef.current=next;setTurns(next)
    const waiting=inFlightClientRef.current
    queuePrivateDraft(waiting?[...next,{role:'user',content:waiting.message,...waiting.capture,unanswered:true}]:next)
  }
  function cancelPendingCoachTurn(){
    setStreamingPreview('')
    turnRequestRef.current+=1
    const active=pending.current
    if(active){pending.current=null;active.abort();setBusy(false)}
  }
  function handleVoiceStateChange(next){
    if(['idle','paused','loading'].includes(next.phase))tarotLivePromptRef.current=null
    const wasPaused=voicePauseRef.current
    if(reviewVoiceStart&&!liveVoiceSelected&&next.phase==='listening'){
      setResumePending(false);setPaused(false)
    }
    voicePauseRef.current=next.phase==='paused'
    setVoiceState(next)
    if(next.phase==='idle'||next.phase==='paused')setSpeechReviews(rows=>rows.filter(row=>!(row.observationOnly&&row.pending&&row.edited==null)).map(row=>row.pending?{...row,pending:false}:row))
    if(!voicePauseRef.current||wasPaused)return
    freezeActiveClock()
    cancelPendingCoachTurn()
    retainPendingClient()
    replayControllerRef.current?.abort();replayPlayerRef.current?.cancel()
    setReplaying(false)
    // Existing consented owner-only checkpoint, not a finished report.
    queuePrivateDraft(turnsRef.current)
    void autoSaveQueueRef.current?.flush()
  }
  function pauseVoiceConversation(options){
    return speechRef.current?.pauseSession?.(options)===true
  }
  pauseActionRef.current=pauseVoiceConversation
  function courseGateHandoffText(locale){return ({ru:'Вступление завершено. Продолжим в режиме проверяемого протокола: сначала ответ, затем проверка и сохранение. Вы можете начать или закончить сессию.',en:'The opening is complete. Continue in verified protocol mode: answer, verify, then save. You can start or finish the session.',es:'La introducción ha terminado. Continúa con el protocolo verificado: responder, verificar y guardar. Puedes empezar o terminar la sesión.'})[locale]}
  function courseGateOpeningAfter(rows,locale){
    const opening=coachOpeningProgress({turns:rows.slice(traversalStart),locale,personaId:openingEvidencePersonaId,...localOpeningScope})
    return !standardLiveTranscriptReview&&!clarityPinnedVersion&&!standardResumeAwaitingPlay&&!conversationReviewAlreadyStarted&&!freshPrivateProfile&&!profileV3&&coachCourseGateHandoffRequired({enabled:courseGateEnabled,autosave:autoSaveRef.current,courseSessionId:selectedCourseId,locale,opening})
  }
  async function sendMessage(raw,{voiceTurn=false,utteranceLocale=null,onApprovedPhrase=null,forceLocal=false}={}){
    if(courseUnavailable||courseGateRequired||courseGateRef.current||courseGateAttemptRef.current||courseGateBusyRef.current)return null
    if(profileV3BusyRef.current||profileV3FaultRef.current||(profileV3Ref.current&&!profileV3Ref.current.step.closed))return null
    if(privateTextOnly&&voiceTurn&&!privateResumeVoice)return null
    if(restoredDraft&&!restoredGeminiChatAuthorized)forceLocal=true
    if(freshPrivateProfile)forceLocal=true
    if(freshProfileAwaiting)return null
    let message=String(raw||'').trim()
    // The manual recognizer reports the locale its capture used. Ignore an
    // old recognizer callback instead of changing this encounter's language.
    if(voiceTurn&&utteranceLocale&&utteranceLocale!==conversationLang)return null
    const responseLocale=conversationLang
    // Tapping the mic affirms the inline disclosure. Typed turns keep their
    // separate checkbox. Never contact a model if consent is absent.
    if(!message||paused||voicePauseRef.current||protocolOpen||(!voiceTurn&&busy))return null
    if(voiceTurn&&pending.current)cancelPendingCoachTurn()
    // Never replace a submitted client utterance just because the previous reply failed.
    if(inFlightClientRef.current&&!retainPendingClient())return null
    const requestId=++turnRequestRef.current
    const conversationTurns=coachAudibleTurns(turnsRef.current.slice(traversalStart))
    if(turnsRef.current.length>=MY_COACH_PROTOCOL_MAX_TURNS){setError(protocolCopy[lang].limit);return null}
    if(!protocolStartedRef.current)protocolStartedRef.current=new Date().toISOString()
    setSessionClockStarted(true);setIntroComplete(true)
    // Explicit quote requests use only the already-authenticated first-party
    // Wisdom Library. They do not require a free model or contact OpenRouter.
    const wisdomRequested=Boolean(classifyWisdomRequest({
      locale:responseLocale,message,turns:conversationTurns.map(({role,content})=>({role,content})),
    }))
    // The user sees the authored goal in the resulting transcript. No hidden
    // additional model input: only one explicit Send / consented mic turn.
    const goalTurn=coachGoalTurn({
      message,goal:selectedGoal,lastSharedGoal:lastSharedGoalRef.current,
      locale:responseLocale,turns:conversationTurns,skip:wisdomRequested,
    })
    // A preselected goal cannot rewrite a simple invitation reply like 'yes'.
    const pendingName=nameCorrectionRef.current||openingProgress.pendingNameCorrection
    const initialName=coachOpeningFirstNameCandidate({turns:turnsRef.current.slice(traversalStart),message,locale:responseLocale,personaId,...localOpeningScope})
    const correctionName=coachExplicitNameCorrection(message)||initialName
    const isNameCorrection=Boolean(pendingName||initialName||(correctionName&&(openingProgress.current!=='name'||localOpeningScope.priorSession?.name)))
    const goalEligible=!isNameCorrection&&!coachExplicitRecall(message)&&openingProgress.completed&&!profileSelected
    message=goalEligible?goalTurn.message:message
    if(!coachProtocolRoomForExchange(turnsRef.current,message)){setError(protocolCopy[lang].limit);return null}
    const checkpointRows=beforeClientTurn(turnsRef.current)
    if(checkpointRows!==turnsRef.current){turnsRef.current=checkpointRows;setTurns(checkpointRows)}
    inFlightClientRef.current={requestId,message,capture:{locale:responseLocale,capturedAt:new Date().toISOString()}}
    queuePrivateDraft([...turnsRef.current,{role:'user',content:message,...inFlightClientRef.current.capture,unanswered:true}])
    if(message.length>1200){
      retainPendingClient()
      setError(({en:'Your full statement is retained in the conversation. Please send a shorter message so the coach can reply.',ru:'Ваш ответ сохранён в диалоге целиком. Отправьте более короткую реплику, чтобы коуч мог ответить.',es:'Tu intervención completa se conserva en el diálogo. Envía un mensaje más breve para que el coach pueda responder.'})[lang])
      return null
    }
    // A new focus requires the client to choose which saved topic to use again.
    const contextFocusChanged=['correction','topic_shift'].includes(
      understandCoachingTurn({locale:responseLocale,message}).act)
    if(contextFocusChanged){
      semanticHintsRef.current=[]
      setContextTopic('')
      setContextAssessments(false)
      setContextPaused(true)
    }
    const commitGoalTurn=()=>{
      if(!goalEligible)return
      if(goalTurn.goalIncluded)lastSharedGoalRef.current=goalTurn.goal
      if(goalTurn.clearGoal){
        lastSharedGoalRef.current=''
        setSelectedGoal(current=>current===selectedGoal?'':current)
      }
      if(goalTurn.deferredGoal)setError(ui.goalDeferred)
    }
    // Client safety and explicit stop always win over a synthetic retry.
    // The local guard sends no client text to a provider and cannot wait for it.
    const currentInput={locale:responseLocale,message,
      turns:conversationTurns.map(({role,content})=>({role,content}))}
    const localInterruption=forceLocal||readiness.status!=='verified'
      ?(coachingBrainSafety(currentInput)||coachingBrainBoundary(currentInput)):null
    if(coachExplicitRecall(message)&&!coachingBrainSafety(currentInput)&&!coachingBrainBoundary(currentInput)){
      void loadPrivateRecall(responseLocale)
      const acknowledgment=privateRecallReceipt(responseLocale)
      if(!commitCompletedClientTurn(requestId,message,{role:'assistant',content:acknowledgment,locale:responseLocale,mode:'offline',stage:'memory',requestedSavedContext:true}))return null
      setDraft('');setSpeechPreview('')
      return {reply:acknowledgment,mode:'identity',locale:responseLocale}
    }
    // Confirm preferred-name changes locally, before any model or unrelated stage.
    if(isNameCorrection&&!coachingBrainSafety(currentInput)&&!coachingBrainBoundary(currentInput)){
      const candidate=correctionName||pendingName?.name
      const decision=correctionName?'pending':coachNameCorrectionDecision(message)
      let answer
      if(decision==='confirm'){
        const owner=protocolOwnerRef.current
        if(owner){
          setBusy(true)
          try{
            const response=await fetch('/api/app/my-coach/protocol',{method:'POST',credentials:'same-origin',cache:'no-store',
              signal:AbortSignal.timeout(12000),
              headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},
              body:JSON.stringify({action:'set-preferred-name',name:candidate,confirmed:true,expectedPreferenceVersion:namePreferenceVersion.current})})
            const result=await response.json()
            if(!response.ok||result.saved!==true||result.preferredName!==candidate||protocolOwnerRef.current!==owner)throw Error('NAME_NOT_SAVED')
            namePreferenceVersion.current=result.preferenceVersion
          }catch{
            retainPendingClient()
            setDraft('');setSpeechPreview('')
            return {reply:({ru:'Не удалось сохранить имя в профиле. Попробуйте подтвердить ещё раз.',en:'I could not save the name in your profile. Please confirm again.',es:'No pude guardar el nombre en tu perfil. Confírmalo otra vez.'})[responseLocale],mode:'identity',locale:responseLocale}
          }finally{setBusy(false)}
        }
        confirmedNameRef.current=candidate
        nameCorrectionRef.current=null
        answer=owner?({ru:'Имя '+candidate+' сохранено в вашем профиле.',en:'Your preferred name '+candidate+' is saved in your profile.',es:'El nombre '+candidate+' está guardado en tu perfil.'})[responseLocale]:
          ({ru:'Буду обращаться к вам: '+candidate+'. Войдите, чтобы сохранить имя для следующих сессий.',en:'I will call you '+candidate+'. Sign in to keep this name for future sessions.',es:'Te llamaré '+candidate+'. Inicia sesión para guardarlo para otras sesiones.'})[responseLocale]
        if(openingProgress.current==='name'){
          const nextOpening=coachOpeningProgress({turns:[...turnsRef.current.slice(traversalStart),{role:'user',content:message}],locale:responseLocale,personaId,...localOpeningScope})
          if(nextOpening.checkmarks.name&&!nextOpening.completed&&!nextOpening.declined)answer+=' '+coachOpeningNextReply(nextOpening,openingScope)
        }
      }else if(decision==='reject'){
        nameCorrectionRef.current=null
        answer=({ru:'Не меняю имя. Скажите: «Называйте меня…» и назовите верное имя.',en:'I will not change the name. Please say “Call me…” and the correct name.',es:'No cambiaré el nombre. Di «Llámame…» y tu nombre correcto.'})[responseLocale]
      }else{
        nameCorrectionRef.current={name:candidate}
        answer=coachNameCorrectionQuestion(candidate,responseLocale)
      }
      if(!commitCompletedClientTurn(requestId,message,{role:'assistant',content:answer,locale:responseLocale,mode:'offline',stage:'opening'}))return null
      setDraft('');setSpeechPreview('');return {reply:answer,mode:'identity',locale:responseLocale}
    }
    // The last opening turn is answered locally before any generative provider
    // can race ahead into the next protocol question. Safety and stop still win.
    if(courseGateOpeningAfter([...turnsRef.current,{role:'user',content:message}],responseLocale)&&
       !coachingBrainSafety(currentInput)&&!coachingBrainBoundary(currentInput)){
      const answer=courseGateHandoffText(responseLocale)
      if(!commitCompletedClientTurn(requestId,message,{role:'assistant',content:answer,locale:responseLocale,mode:'offline',stage:'opening'}))return null
      setDraft('');setSpeechPreview('');setStreamingPreview('');return {reply:answer,mode:'offline',locale:responseLocale}
    }
    if(greetingIdentity.name&&!openingProgress.completed&&!coachingBrainSafety(currentInput)&&!coachingBrainBoundary(currentInput)){
      const firstParty=coachOpeningTurn({...openingScope,locale:responseLocale,message,openingHistory:restoredDraft?conversationTurns:openingHistory,openingEvidencePersonaId,openingTurns:turnsRef.current.slice(traversalStart),
        openingPrior:localOpeningScope.priorSession,allowOpeningPrior:localOpeningScope.allowPrior,deferProfileToPrivateDirector:freshPrivateProfile},personaId)
      if(firstParty){
        const answer=firstParty.message
        if(!commitCompletedClientTurn(requestId,message,{role:'assistant',content:answer,locale:responseLocale,mode:'offline',stage:firstParty.stage,openingProgress:firstParty.openingProgress,requestedSavedContext:true}))return null
        setDraft('');setSpeechPreview('');return {reply:answer,mode:'identity',locale:responseLocale}
      }
    }
    // The review of an existing profile remains first-party and deterministic.
    // Never send saved axis values or unapproved goals/tests to any model.
    if(privateTextOnly&&(restoredProfileCheckin.current||restoredProfileProof.current)&&profileSelected&&!localInterruption){
      const answer=({ru:'Сохранённые уточнения осей остаются в протоколе. Для новых оценок требуется отдельная проверка профиля; сейчас можно завершить и сохранить этот разговор.',en:'Your saved axis updates remain in this protocol. New ratings need a separate profile review; you can finish and save this conversation.',es:'Las actualizaciones guardadas siguen en el protocolo. Las nuevas valoraciones necesitan otra revisión; puedes terminar y guardar esta conversación.'})[responseLocale]
      if(!commitCompletedClientTurn(requestId,message,{role:'assistant',content:answer,locale:responseLocale,mode:'offline',stage:'profile_review'}))return null
      setDraft('');setSpeechPreview('');return {reply:answer,mode:'offline',locale:responseLocale}
    }
    if(profileReviewProgress&&!localInterruption){
      const upcoming=coachProfileReviewProgress({
        audit:approvedProfileAudit,
        turns:[...profileEvidence.slice(profileReviewStart.from),message],
        locale:responseLocale,
      })
      const answer=coachProfileReviewNextReply(upcoming,{
        goals:approvedProfileAudit.goals,measurements:approvedProfileAudit.measurements,
      }).slice(0,900)
      if(!commitCompletedClientTurn(requestId,message,{
        role:'assistant',content:answer,locale:responseLocale,mode:'offline',
        stage:'profile_review',
      }))return null
      setDraft('');setSpeechPreview('');setError('')
      return {reply:answer,mode:'offline',locale:responseLocale}
    }
    if(profileReviewStart!==null&&!profileReviewProgress&&!localInterruption){
      const answer=({ru:'Доступ к сохранённому профилю недоступен или отозван. Можно снова разрешить просмотр в «Памяти коуча», либо завершить беседу.',
        en:'Saved-profile access is unavailable or withdrawn. You may grant it again in Coach memory, or end the session.',
        es:'No hay acceso al perfil guardado o se revocó. Puedes autorizar de nuevo o terminar.'})[responseLocale]
      if(!commitCompletedClientTurn(requestId,message,{role:'assistant',
        content:answer,locale:responseLocale,mode:'offline',stage:'profile_review'}))return null
      setDraft('');setSpeechPreview('');return {reply:answer,mode:'offline',locale:responseLocale}
    }
    const needsVerifiedModel=!wisdomRequested&&!localInterruption&&
      (selectedGeminiEngine?!geminiEngineReady:readiness.status!=='verified')
    const modelReady=!forceLocal&&(!needsVerifiedModel||
      (!selectedGeminiEngine&&await retryCoachModelAfterOutage()))
    if(turnRequestRef.current!==requestId)return null
    if(forceLocal||localInterruption||authRequired||(!modelReady&&!wisdomRequested)){
      // Guests and temporarily unavailable AI still get private local coaching;
      // microphone recognition must not wait for model readiness.
      // Local-only authored fallback. NEVER send private text to an unverified model.
      // Same editorial persona prompts, same browser-only conversation history.
      const input=currentInput
      const interruption=coachingBrainSafety(input)||coachingBrainBoundary(input)
      // Use the shared evidence-led protocol, never advance on message count.
      // This stays in the browser; unverified models receive no client text.
      const semanticStage=coachingBrainStageDecision(input).stage
      const legacyStage={clarify:'goal',explore:'reality',awareness:'resources',
        reframe:'options',choice:'options',planning:'action',commitment:'action',integration:'action'}
      const stage=legacyStage[semanticStage]||'goal'
      const offlineOpening=!interruption?coachOpeningTurn({...openingScope,locale:responseLocale,
        message,openingHistory:restoredDraft?conversationTurns:openingHistory,openingEvidencePersonaId,openingTurns:turnsRef.current.slice(traversalStart),openingPrior:localOpeningScope.priorSession,allowOpeningPrior:localOpeningScope.allowPrior,
        deferProfileToPrivateDirector:freshPrivateProfile},personaId):null
      // The local transcript has no authoritative next checkpoint or elapsed time.
      // The course Director can acknowledge a turn without issuing a method question.
      let courseReply=null
      const courseOwned=clarityPinnedVersion||selectedCourseProtocol&&coachCourseScenarioFirst(selectedCourseId,conversationalScenarioVersion)
      if(courseOwned&&!interruption&&!offlineOpening){
        const courseInput=clarityPinnedVersion?{...input,...openingScope}:
          {...input,courseSessionId:selectedCourseId,courseScenarioVersion:conversationalScenarioVersion}
        const directive=coachSessionDirective(courseInput,{personaId,allowedMethods:persona.methods,settings})
        courseReply=directedCoachOfflineReply(courseInput,directive)
      }else if(!clarityPinnedVersion&&!interruption&&!offlineOpening&&selectedCourseId===TAROT_SESSION_ID&&openingProgress.completed&&!openingProgress.declined){
        courseReply=tarotOfflineReply(message,responseLocale)
      }
      const offlineReply=interruption||offlineOpening||courseReply||
        offlineCoachingBrainReply(input,selectCoachingBrainMethod(input),semanticStage)
      const offlinePrompt=courseOwned||interruption?offlineReply.question||'':String(offlineReply.question||coachStagePrompt(personaId,stage,responseLocale,settings)||t.goal)
      // Offline: only an explicit client request can prompt a reflective close.
      const requestedWrap=/(?:подвед[её]м? итог|подвести итог|заверш(?:им|ить)|summari[sz]e|wrap up|close the session|resumir|cerrar la sesi[oó]n)/iu.test(message)
      const reflectiveClose={
        ru:'Мы можем завершить бережно. Что сегодня стало яснее, что осталось открытым и хотите ли вы сами выбрать следующий шаг?',
        en:'We can close gently. What became clearer, what remains open, and would you like to choose a next step of your own?',
        es:'Podemos cerrar con calma. ¿Qué te quedó más claro, qué sigue abierto y quieres elegir un próximo paso por tu cuenta?'
      }[responseLocale]
      const answer=(offlineOpening?offlineOpening.message:interruption||courseReply?[offlineReply.reflection,offlinePrompt].filter(Boolean).join(' '):
        requestedWrap&&sessionTimebox.offerWrapUp?reflectiveClose:offlinePrompt).slice(0,900)
      const mode=offlineReply.mode||'offline'
      if(!commitCompletedClientTurn(requestId,message,{
          role:'assistant',content:answer,locale:responseLocale,reflection:offlineReply.reflection||'',
          question:offlinePrompt,
          mode,reason:mode==='offline'?(readiness.reason||'model_unavailable'):'',
          ...(!courseReply?{stage:offlineReply.stage||semanticStage}:{}),
          ...(offlineOpening?{openingProgress:offlineOpening.openingProgress}:{}),
      }))return null
      if(mode==='safety'||mode==='boundary')semanticHintsRef.current=[]
      if(mode==='safety'||(mode==='boundary'&&interruption?.boundary==='stop'))setPaused(true)
      setDraft('')
      setSpeechPreview('')
      commitGoalTurn()
      return {reply:answer,mode,locale:responseLocale}
    }
    const controller=new AbortController()
    pending.current?.abort()
    pending.current=controller
    setBusy(true);setError('');setStreamingPreview('')
    const sessionValid=!contextSession||(!contextSession.expired&&contextSession.expiresAt>Date.now())
    const requestedSavedContext=shareSavedMemory&&!contextFocusChanged&&!contextPaused&&memoryReady&&sessionValid&&
      (memorySharePrior||memoryShareGoals||memoryShareTests)
    const sessionToken=contextSession&&!contextSession.expired&&contextSession.expiresAt>Date.now()
      ?contextSession.token:undefined
    // A previous reply may quote a saved item whose grant has since changed.
    // Keep it in the local transcript and resolve approved items again server-side.
    const providerHistory=coachProviderHistory(conversationTurns)
    const providerWindow=coachTurnWindow(providerHistory.filter(row=>row.content.length<=1200),10)
    const useStreaming=coachEngine==='groq_stream'&&streamingReady&&!wisdomRequested
    try{
      if(methodSession&&!await ensureCoachMethodSession())throw Error('COACH_METHOD_SESSION_UNAVAILABLE')
      const recoveryHeaders=await directRecovery.current.headers({personaId,courseSessionId:selectedCourseId,...directRecoveryOrigin.current,
        ...(conversationalScenarioVersion?{courseScenarioVersion:conversationalScenarioVersion}:{})})
      if(controller.signal.aborted||turnRequestRef.current!==requestId)return null
      // Allow the server's 18 s generation budget plus transport overhead.
      // A deadline reports a missing answer. User cancellation stays silent.
      const signal=coachRequestSignal(22000,controller.signal)
      const requestOptions={
        method:'POST',credentials:'same-origin',cache:'no-store',signal,
        headers:{'Content-Type':'application/json',...recoveryHeaders,...(methodSession?{'X-HH-Account-ID':methodSession.accountId}:{})},
        body:JSON.stringify({
          personaId,settings,locale:responseLocale,consent:true,message,voiceTurn:voiceTurn===true,
          ...(clarityCourseDay(selectedCourseId)?{dialogueRelease}:{}),
          courseSessionId:selectedCourseId,...(conversationalScenarioVersion?{courseScenarioVersion:conversationalScenarioVersion}:{}),
          ...(methodSession?{methodId:methodSession.methodId,methodSessionId:methodSession.methodSessionId}:{}),
          ...(!liveVoiceSelected&&entryMemoryToken&&!contextFocusChanged?{
            memoryEntryStageToken:entryMemoryToken,
            ...(entryMemoryGrant.scope.topicKey?{memoryEntryTopic:entryMemoryGrant.scope.topicKey}:{}),
            ...(entryMemoryGrant.scope.contextSessionToken?{memoryEntryContextSessionToken:entryMemoryGrant.scope.contextSessionToken}:{}),
          }:{}),
          ...(requestedSavedContext&&contextTopic&&(memoryShareGoals||memoryShareTests)?{contextTopic}:{}),
          ...(requestedSavedContext&&contextTopic==='personal_growth'&&memoryShareTests?{contextAssessments:true}:{}),
          ...(requestedSavedContext?{
            memoryStageToken:stagedMemory.stageToken,memorySharePrior,
            memoryShareGoals,memoryShareTests,
            ...(memorySharePrior&&memoryProvider==='groq'&&voiceTurn!==true&&sessionToken&&
              stagedMemory?.shareReviewedFields===true?{memoryShareReviewedFields:true}:{}),
            ...(sessionToken?{contextSessionToken:sessionToken}:{}),
          }:{}),
          ...(selectedGeminiEngine?{
            ...(geminiEngineReady&&!forceLocal&&chatPreferences.ready?{chatPersonalization:chatPersonalizationPayload(chatPreferences.values,{engine:coachEngine,voiceTurn,courseSessionId:selectedCourseId,geminiConsent})}:{}),
            engine:coachEngine,geminiConsent:true,
            ...(coachEngine==='gemini_free'?{geminiFreeDataConsent:true}:{})
          }:{}),
          elapsedSeconds:draftClockEligible?logicalTime?.elapsedSeconds??undefined:sessionClockStarted?Math.floor(activeClockRef.current.sample(window.performance.now())):0,
          contactElapsedSeconds:Math.min(7200,Math.floor(contactClockRef.current.sample(window.performance.now()))),
          openingHistory,
          // The deterministic server opening needs the same name-only context.
          // External-provider memory sharing still requires its separate consent.
          ...(coachEngine!=='gemini_free'&&shareSavedMemory&&localOpeningScope.allowPrior&&localOpeningScope.priorSession?{openingPrior:localOpeningScope.priorSession,allowOpeningPrior:true}:{}),
          sessionContext:coachEphemeralContext(providerHistory,providerWindow,responseLocale,message),
          semanticHints:semanticHintsRef.current,
          characterSeenIds:coachCharacterObservedIds(providerHistory),
          turns:providerWindow
            .map(({role,content})=>({role,content})), // Preserve the latest client-stated active goal, not a greeting.
        }),
      }
      // The same consented payload and guard apply to both engines: only
      // the transport changes. Keep literal strict path for signed-in fallback.
      const response=useStreaming
        ?await fetch('/api/app/my-coach/stream',requestOptions)
        :await fetch('/api/app/my-coach/turn',requestOptions)
      if(response.status===401){
        if(inFlightClientRef.current?.requestId===requestId)retainPendingClient()
        setAuthRequired(true);return null
      }
      const result=useStreaming?await readCoachTurnStream(response,{
        signal,
        onApprovedPhrase:phrase=>{
          if(voiceTurn&&typeof onApprovedPhrase==='function'&&
             !controller.signal.aborted&&turnRequestRef.current===requestId){
            const waiting=inFlightClientRef.current
            if(waiting?.requestId===requestId)waiting.approvedReply={role:'assistant',content:phrase,locale:responseLocale,coachId:personaId,capturedAt:new Date().toISOString(),mode:'ai',interrupted:true}
            onApprovedPhrase(phrase,responseLocale)
          }
        },
        onPreview:preview=>{
          if(!controller.signal.aborted&&turnRequestRef.current===requestId)setStreamingPreview(preview)
        },
      }):await response.json().catch(()=>null)
      if(!response.ok||!result?.mode||result.personaId!==personaId)throw Error('COACH_REPLY_UNAVAILABLE')
      if(controller.signal.aborted||turnRequestRef.current!==requestId)return null
      if(selectedGeminiEngine&&!voiceTurn&&result.mode==='offline'&&result.offlineReason&&result.offlineReason!=='structured_opening'){
        retainPendingClient();setDraft('');setSpeechPreview('')
        setError(({ru:'Gemini не ответил. Ваше сообщение осталось в истории без ответа; другой AI не был запущен.',en:'Gemini did not answer. Your message remains unanswered in the transcript; no other AI was started.',es:'Gemini no respondió. Tu mensaje queda sin respuesta en el historial; no se inició otra IA.'})[lang])
        return null
      }
      const answer=assistantText(result)
      if(!answer||answer.length>900)throw Error('COACH_REPLY_UNAVAILABLE')
      if(result.mode==='ai'&&result.semanticEvidence&&
        typeof result.semanticEvidence.kind==='string'&&
        typeof result.semanticEvidence.quote==='string'){
        const hint=result.semanticEvidence
        semanticHintsRef.current=[...semanticHintsRef.current.filter(h=>
          h.kind!==hint.kind||h.quote!==hint.quote),hint].slice(-3)
      }
      if(!commitCompletedClientTurn(requestId,message,{
          role:'assistant',content:answer,locale:responseLocale,reflection:result.reflection,question:result.question,
          hypothesis:result.hypothesis||'',mode:result.mode,requestedSavedContext,
          reason:result.offlineReason||'',stage:result.stage||'',
          sessionProgress:result.sessionProgress?.source==='director-client-evidence'
            ?result.sessionProgress:null,
          suggestion:result.planSuggestion||'',evidence:result.evidenceQuote||'',
          inference:result.mode==='ai'&&['groq','openrouter','gemini_free','gemini_paid'].includes(result.inference?.provider)&&
            typeof result.inference?.model==='string'&&result.inference.model.length<=128
            ?result.inference:null,
      }))return null
      applyEmotionResponse(result)
      setDraft('')
      setSpeechPreview('')
      commitGoalTurn()
      // An unsuccessful in-flight model must not strand the same hands-free
      // voice session in repeated failed calls or permanent offline mode.
      if(result.mode==='offline'&&result.offlineReason&&result.offlineReason!=='structured_opening'){
        modelProbeRef.current.lastAttempt=Date.now()
        setReadiness({status:'unavailable',reason:result.offlineReason})
      }
      if(result.mode==='safety'||result.mode==='boundary')semanticHintsRef.current=[]
      if(result.mode==='safety'||(result.mode==='boundary'&&result.boundary==='stop'))setPaused(true)
      if(result.mode==='ai'&&result.planSuggestion)setEditablePlan(result.planSuggestion)
      return {reply:answer,mode:result.mode,locale:responseLocale,
        approvedSpokenPrefix:result.approvedSpokenPrefix||''}
    }catch{
      if(inFlightClientRef.current?.requestId===requestId)retainPendingClient()
      if(!controller.signal.aborted&&turnRequestRef.current===requestId){
        setError(t.error)
        if(draftClockEligible){setPaused(true);void draftClockRef.current?.pause()}
      }
      return null
    }finally{
      if(pending.current===controller){pending.current=null;setBusy(false);setStreamingPreview('')}
    }
  }
  // End is not navigation: stop the microphone, then let the client review and
  // download a complete local PDF, independently of optional account retention.
  function openHangupMenu(){
    if(acquaintanceEntry){
      void finishAcquaintance()
      return
    }
    if(earlyExitBusyRef.current||earlyExit||profileV3BusyRef.current||profileV3FaultRef.current||courseGateBusyRef.current||courseGateAttemptRef.current)return
    const elapsed=Math.floor(activeClockRef.current.sample(window.performance.now()))
    const review=courseGateRef.current?.step
    const reviewComplete=Boolean(review&&!review.paused&&!review.prompt&&review.total>0&&review.acceptedCount===review.total)
    const completion=clarityCourseActive?clarityTimeLimit.current===true:!coachShouldOfferEarlyExit(elapsed,{reviewComplete})
    const seconds=Math.floor(freezeActiveClock())
    speechRef.current?.pauseSession?.()
    replayControllerRef.current?.abort();replayPlayerRef.current?.cancel()
    cancelPendingCoachTurn()
    if(!retainPendingClient())return
    queuePrivateDraft(turnsRef.current)
    setEarlyExitError(false)
    // The time threshold selects the closing UI only, never a trusted completion or quota grant.
    if(completion){
      if(!protocolStartedRef.current)protocolStartedRef.current=new Date().toISOString()
      if(!protocolIdRef.current)protocolIdRef.current=crypto.randomUUID()
      setProtocolFinishedAt(new Date().toISOString())
      setProtocolError('');setProtocolEditing(false)
    }
    setEarlyExit({seconds,wasPaused:paused,completion,reviewComplete,verifiedTime:clarityCourseActive&&(restoredDraft&&restoredClarityTimeKnown||clarityTimeLimit.current===true)})
    setPaused(true)
  }
  function dismissHangupMenu(){
    if(earlyExitBusyRef.current||!earlyExit||(protocolSaveLocked&&!protocolSaved))return
    if(earlyExit.completion)setProtocolFinishedAt(null)
    setPaused(earlyExit.wasPaused);setEarlyExit(null);setEarlyExitError(false)
  }
  async function leaveEarlySession(choice){
    if(!earlyExit||earlyExitBusyRef.current||profileV3BusyRef.current||courseGateBusyRef.current)return
    earlyExitBusyRef.current=true;setEarlyExitBusy(true);setEarlyExitError(false)
    try{
      if(standardModule&&speechRef.current?.finishStandardSession)await speechRef.current.finishStandardSession()
      if(clarityCourseDay(selectedCourseId)&&speechRef.current?.finishCourseSegment&&!await speechRef.current.finishCourseSegment(choice==='switch'))throw Error('COURSE_STOP_UNVERIFIED')
      freezeActiveClock();speechRef.current?.stop?.();cancelPendingCoachTurn()
      if(!retainPendingClient())throw Error('PENDING_CLIENT')
      if(earlyExit.completion&&choice==='results'){
        setProtocolOpen(true);setEarlyExit(null);return
      }
      if(choice==='results'&&!earlyExit.completion&&!clarityCourseActive&&!clarityCourseDay(selectedCourseId)&&turnsRef.current.length>0){
        // A deliberate early Results choice is review, not completion consent.
        // Timed Clarity remains resumable and keeps its existing save fence.
        endWithProtocol();setEarlyExit(null);return
      }
      if(choice==='chat'&&!protocolOwnerReady)throw Error('CHAT_ACCOUNT_REQUIRED')
      if(earlyExit.completion?!['daybook','exit','chat'].includes(choice):!['switch','exit'].includes(choice))throw Error('INVALID_DESTINATION')
      // Leaving is not a review. Retain only the consented, acknowledged draft;
      // a reviewed report requires the explicit Results/Save action.
      if(autoSaveRef.current&&!protocolSaved&&turnsRef.current.length){
        const structured=profileV3Ref.current
        const queued=!profileV3FaultRef.current&&!(structured&&!structured.step.closed)&&queuePrivateDraft(turnsRef.current)
        const revision=courseGateAttemptRef.current?null:courseGateRef.current?courseGateRef.current.revision:profileV3FaultRef.current?null:structured&&!structured.step.closed?structured.revision:queued?await autoSaveQueueRef.current?.flush():null
        if(!revision)throw Error('DRAFT_NOT_SYNCED')
      }
      const currentDay=clarityCourseDay(selectedCourseId)
      window.location.assign(choice==='chat'?channelHref('written-chat',switchChannelId):earlyExit.completion?(choice==='daybook'&&currentDay&&activeCourseRunId?clarityReturnHref(lang,currentDay,activeCourseRunId):coachCompletionDestination(lang,choice)):choice==='switch'&&currentDay?clarityCoachHref('/'+lang+'/my-coach',currentDay,activeCourseRunId):coachEarlyExitDestination(lang,selectedCourseId,choice))
    }catch{setEarlyExitError(true)}finally{earlyExitBusyRef.current=false;setEarlyExitBusy(false)}
  }
  function endWithProtocol(){
    if(profileV3BusyRef.current||profileV3FaultRef.current||courseGateBusyRef.current||courseGateAttemptRef.current)return
    freezeActiveClock()
    speechRef.current?.stop?.()
    replayControllerRef.current?.abort()
    replayPlayerRef.current?.cancel()
    cancelPendingCoachTurn()
    // End may cancel a pending model call. Keep the actual last client words,
    // explicitly UNANSWERED; never manufacture an assistant message.
    if(!retainPendingClient())return
    queuePrivateDraft(turnsRef.current)
    if(!protocolStartedRef.current)protocolStartedRef.current=new Date().toISOString()
    if(!protocolIdRef.current)protocolIdRef.current=crypto.randomUUID()
    setProtocolFinishedAt(new Date().toISOString())
    setProtocolError('')
    setPaused(true)
    setProtocolEditing(false)
    setProtocolOpen(true)
  }
  // Keep the active coach document across navigation, including the existing
  // public/private CSP reload boundary. No private data in the destination URL.
  function pauseForNavigation(event){
    if(!keepCoachTab||event.defaultPrevented)return
    speechRef.current?.pauseSession?.()
    const waiting=inFlightClientRef.current
    queuePrivateDraft(waiting?[...turnsRef.current,{role:'user',content:waiting.message,...waiting.capture,unanswered:true}]:turnsRef.current)
    void autoSaveQueueRef.current?.flush()
  }
  function interceptSessionExit(event){
    if(acquaintanceEntry){speechRef.current?.pauseSession?.();return}
    // The explicit Close/Back choice from the already-open Summary means
    // leaving without account retention; do not trap the client in a loop.
    if(protocolOpen||ratingOpen)return
    if(!protocolSaved&&(turnsRef.current.length>0||speechRef.current?.hasLiveSession?.())){event.preventDefault();endWithProtocol()}
  }
  // Header Back is navigation, never an entry point to the Insight dialog.
  // With prior private-save consent, wait for the existing checkpoint ACK.
  async function navigateBackToCoaches(event){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    if(headerBackPendingRef.current||profileV3BusyRef.current||courseGateBusyRef.current)return
    if(writtenChatEntry&&draft.trim()&&!window.confirm(({ru:'Неотправленное сообщение будет потеряно. Перейти?',en:'Your unsent message will be lost. Continue?',es:'El mensaje sin enviar se perderá. ¿Continuar?'})[lang]))return
    return leaveCoachSession(event.currentTarget.href)
  }
  async function leaveCoachSession(href){
    if(!href||headerBackPendingRef.current||profileV3BusyRef.current||courseGateBusyRef.current)return
    headerBackPendingRef.current=true
    try{
      if(standardModule&&speechRef.current?.finishStandardSession)await speechRef.current.finishStandardSession()
      if(clarityCourseDay(selectedCourseId)&&speechRef.current?.finishCourseSegment&&!await speechRef.current.finishCourseSegment(true)){
        setError(({ru:'Остановка не подтверждена. Откройте сохранённую сессию из Daybook после обновления страницы.',en:'Stop is unverified. Reopen the saved session from Daybook after refreshing.',es:'No se confirmó el cierre. Actualiza y abre la sesión guardada en Daybook.'})[lang]);return
      }
      if(!writtenChatEntry)freezeActiveClock()
      speechRef.current?.stop?.()
      replayControllerRef.current?.abort()
      replayPlayerRef.current?.cancel()
      cancelPendingCoachTurn()
      if(!retainPendingClient())return
      setPaused(true)
      if(autoSaveRef.current&&!protocolSaved&&turnsRef.current.length){
        const structured=profileV3Ref.current
        // Typed profile writes are already acknowledged by the existing draft CAS.
        const queued=!profileV3FaultRef.current&&!(structured&&!structured.step.closed)&&queuePrivateDraft(turnsRef.current)
        const revision=courseGateAttemptRef.current?null:courseGateRef.current?courseGateRef.current.revision:profileV3FaultRef.current?null:structured&&!structured.step.closed?structured.revision:queued?await autoSaveQueueRef.current?.flush():null
        if(!revision&&!window.confirm(({en:'Your latest private checkpoint could not be confirmed. Leave anyway? Cancel to retry.',
          ru:'Не удалось подтвердить сохранение последних данных. Всё равно выйти? Отмените, чтобы повторить.',
          es:'No se pudo confirmar el último guardado privado. ¿Salir de todos modos? Cancela para reintentar.'})[lang])){
          // Cancelling a call must leave an active written conversation usable.
          if(writtenChatEntry&&!paused)setPaused(false)
          return
        }
      }
      if(writtenChatEntry)freezeActiveClock()
      window.location.assign(href)
    }finally{headerBackPendingRef.current=false}
  }
  function resumeFromProtocol(){
    if(resumePending||protocolSaved||protocolSaveLocked||clarityTimeLimit.current||logicalTime?.status==='time_limit')return // A saved or server-ended session cannot be restarted here.
    if(!autoSaveRef.current&&turnsRef.current.at(-1)?.unanswered===true){
      const last=turnsRef.current.at(-1)
      const recovered=turnsRef.current.slice(0,-1)
      turnsRef.current=recovered
      setTurns(recovered)
      setDraft(previous=>previous.trim()?previous:last.content)
    }
    clarityTimeLimit.current=false
    setClarityHomeworkAccepted(false)
    setCourseFieldReview(previous=>courseGateRef.current?.step.review||previous) // preserve acknowledged thematic answers on continuation
    setProtocolOpen(false)
    setProtocolFinishedAt(null)
    setPaused(false)
  }
  function currentProtocol(){
    if(!protocolFinishedAt||!protocolIdRef.current)throw Error('MY_COACH_PROTOCOL_NOT_FINAL')
    const locked=courseGateRef.current?.protocol
    return normalizeMyCoachProtocol({
      id:protocolIdRef.current,personaId:locked?.personaId||protocolOriginPersonaRef.current||personaId,methodId:locked?.methodId||restoredMethod.current||visibleMethodId,locale:locked?.locale||restoredProfileProof.current?.value.block.locale||conversationLang,
      courseSessionId:selectedCourseId,...(persistedScenarioVersion?{courseScenarioVersion:persistedScenarioVersion}:{}),
      ...(dialogueRelease?{dialogueRelease}:{}),
      startedAt:protocolStartedRef.current||protocolFinishedAt,
      completedAt:protocolFinishedAt,durationSeconds:Math.floor(clarityCourseDay(selectedCourseId)?activeSessionSeconds:activeClockRef.current.sample(window.performance.now())),
      ...(clarityTimeLimit.current&&clarityCourseDay(selectedCourseId)?{clarityTimeLimitReached:true,clarityHomeworkAccepted}:{}),
      goal:selectedGoal,clientSummary:protocolSummary,clientNextStep:protocolNextStep,
      ...(speechAmendmentsRef.current.length?{speechAmendments:speechAmendmentsRef.current}:{}),
      ...(effectiveCourseReview?.courseSessionId===selectedCourseId?{courseFieldReview:effectiveCourseReview}:{}),
      ...(turns.some((row,index)=>row.unanswered===true||row.role!==(index%2===0?'user':'assistant'))||
         turns.at(-1)?.role==='user'?{turnLayout:'chronological'}:{}),
      opening:courseGateRef.current?.protocol.opening||{...coachOpeningProtocolSnapshot(openingProgress),...(confirmedNameRef.current&&openingProgress.checkmarks.name?{name:confirmedNameRef.current}:{})},
      ...(restoredProfileProof.current?{[restoredProfileProof.current.key]:restoredProfileProof.current.value}:
        restoredProfileCheckin.current?{profileCheckin:restoredProfileCheckin.current}:profileReviewProgress
        ?{profileCheckin:coachProfileReviewProtocolSnapshot(profileReviewProgress)}:
          (profileReviewStart!==null?{}:
            profileProgress?{profileCheckin:coachProfileProtocolSnapshot(profileProgress)}:{})),
      turns:turns.map((row,index)=>({
        role:row.role,content:row.content,...coachTranscriptQualityFields(row),
        ...(row.visitId?{coachId:row.coachId,visitId:row.visitId,...(row.role==='assistant'?{authorPersonaId:row.authorPersonaId}:{})}:{}),
        ...(row.role==='user'&&row.unanswered===true?{unanswered:true}:{}),
        ...(row.role==='assistant'?{
          ...(['ai','offline','wisdom','safety','boundary'].includes(row.mode)?{mode:row.mode}:{}),
          ...(typeof row.stage==='string'?{stage:row.stage.slice(0,64)}:{}),
          ...(typeof row.suggestion==='string'?{suggestion:row.suggestion.slice(0,300)}:{}),
          ...(row.interrupted===true?{interrupted:true}:{}),
        }:{}),
      })),
    },sessionContract.template||selectedClarityTemplate)
  }
  function exportProtocol(print=false,documentKind='protocol'){
    try{
      const options=myCoachProtocolPdfOptions(protocolSaveSnapshotRef.current||currentProtocol(),{locale:conversationLang,documentKind,template:sessionContract.template||selectedClarityTemplate})
      if(print)openCoachingSessionPdf(options)
      else downloadCoachingSessionPdf(options)
      setProtocolError('')
    }catch{setProtocolError(protocolCopy[lang].pdfError)}
  }
  useEffect(()=>{
    if(!protocolOpen||!protocolOwnerReady||!courseGateRecallEnabled||protocolSaveLocked||protocolSaved)return
    const owner=protocolOwnerRef.current,controller=new AbortController()
    setMemorySettingsRevision(null);setProtocolMemorySelected(false);setProtocolMemoryResult(null)
    appFetch('my-coach/memory-selection',{action:'permissions'},'POST',{accountId:owner,signal:controller.signal})
      .then(result=>{
        if(!controller.signal.aborted&&protocolOwnerRef.current===owner&&result.allowed===true&&Number.isInteger(result.settingsRevision))
          setMemorySettingsRevision(result.settingsRevision)
      }).catch(()=>{})
    return()=>controller.abort()
  },[protocolOpen,protocolOwnerReady,courseGateRecallEnabled,protocolSaveLocked,protocolSaved])
  async function saveProtocol(){
    if(protocolSaveInFlightRef.current||protocolSaving||protocolSaved||profileV3BusyRef.current||profileV3FaultRef.current||courseGateBusyRef.current||courseGateAttemptRef.current)return false
    const owner=protocolOwnerRef.current
    if(!owner){setProtocolError(({ru:'Не удалось подтвердить аккаунт в начале разговора. Скачайте PDF, чтобы не потерять отчёт.',en:'The account was not verified at the start of this conversation. Download the PDF to keep your report.',es:'No se verificó la cuenta al inicio de la conversación. Descarga el PDF para conservar tu informe.'})[lang]);return}
    let protocol
    try{
      if(!protocolSaveSnapshotRef.current&&autoSaveStatus==='discarded'){
        if(businessRunId){setProtocolError(({en:'This private session was erased.',ru:'Эта личная сессия удалена.',es:'Esta sesión privada se ha eliminado.'})[lang]);return false}
        // Explicitly erased record cannot authorize a new logical ID.
        restoredProfileProof.current=null
        protocolIdRef.current=crypto.randomUUID()
      }
      if(!protocolSaveSnapshotRef.current)
        protocolMemoryRevisionRef.current=protocolMemorySelected&&Number.isInteger(memorySettingsRevision)?memorySettingsRevision:undefined
      protocol=protocolSaveSnapshotRef.current||currentProtocol()
      protocolSaveSnapshotRef.current=protocol // idempotent retry even after timeout
      setProtocolSaveLocked(true)
    }catch{setProtocolError(protocolCopy[lang].error);return}
    protocolSaveInFlightRef.current=true
    setProtocolSaving(true);setProtocolError('')
    try{
      // A response can be lost AFTER atomic draft promotion. Retry the exact
      // previously acknowledged revision and payload, not a fresh checkpoint.
      // The finalized row intentionally rejects all further draft writes.
      let request=protocolSaveRequestRef.current
      if(request&&request.owner!==owner)throw Error('ACCOUNT_CHANGED')
      if(!request){
      let draftRevision
      if(autoSaveRef.current){
        const structured=profileV3Ref.current
        if(courseGateRef.current)draftRevision=courseGateRef.current.revision
        else if(structured&&!structured.step.closed)draftRevision=structured.revision
        else{
          if(!queuePrivateDraft(turnsRef.current))throw Error('DRAFT_NOT_SYNCED')
          draftRevision=await autoSaveQueueRef.current?.flush()
        }
        if(draftRevision===null||draftRevision===undefined)throw Error('DRAFT_NOT_SYNCED')
      }
      request={owner,body:JSON.stringify({action:'save',consent:true,protocol,...(draftRevision!==undefined?{draftRevision}:{}),
        ...(protocolMemoryRevisionRef.current!==undefined?{expectedMemorySettingsRevision:protocolMemoryRevisionRef.current}:{})})}
      protocolSaveRequestRef.current=request
      }
      const response=await fetch('/api/app/my-coach/protocol',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},
        body:request.body,...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(20000)}:{}),
      })
      const result=await response.json().catch(()=>null)
      if(response.status===409&&result?.error==='CLARITY_SESSION_STILL_OPEN'){
        // Explicit rejected promotion: the durable draft still exists. This
        // is distinct from an ambiguous timeout where the snapshot stays locked.
        protocolSaveRequestRef.current=null;protocolSaveSnapshotRef.current=null;setProtocolSaveLocked(false)
        setProtocolError(({ru:'Сессия сохранена как незавершённая. Продолжите оставшееся время перед итоговым отчётом.',en:'Your unfinished session is saved. Continue its remaining time before saving the final report.',es:'La sesión pendiente está guardada. Continúa el tiempo restante antes de guardar el informe final.'})[lang])
        return false
      }
      if(!response.ok||result?.saved!==true||result.id!==protocol.id)throw Error(result?.error||'SAVE_FAILED')
      if(courseGateRef.current)void clearCoachCourseAnswers(owner,protocol.id).catch(()=>{})
      autoSaveQueueRef.current?.stop();autoSaveRef.current=false;setAutoSaveEnabled(false)
      profileV3Ref.current=null;setProfileV3(null);setProfileV3CanStart(false)
      courseGateRef.current=null;setCourseGate(null)
      setProtocolMemoryResult(result.memorySelection||null)
      setProtocolSaved(true)
      setProtocolEditing(false)
      return true
    }catch{
      // Before a final POST is prepared there can be no ambiguous archive commit.
      // Release the UI so the client can edit or retry after checkpoint failure.
      // Once prepared, retain the exact request and snapshot for an idempotent retry.
      if(!protocolSaveRequestRef.current){
        protocolSaveSnapshotRef.current=null;setProtocolSaveLocked(false)
      }
      setProtocolError(protocolCopy[lang].error);return false
    }
    finally{protocolSaveInFlightRef.current=false;setProtocolSaving(false)}
  }

  async function closeProtocolToRating(){
    // Cancel is not Save. An uncertain attempted save must be retried
    // against the same snapshot; never claim it did not commit.
    if(protocolSaving||(protocolSaveLocked&&!protocolSaved))return
    setProtocolEditing(false)
    if(!protocolSaved){
      if(clarityTimeLimit.current){
        // The verified timed end cannot be reopened; leave the existing private
        // draft intact. Cancel is never an implicit reviewed-report approval.
        const day=clarityCourseDay(selectedCourseId)
        window.location.assign(day&&activeCourseRunId?clarityReturnHref(lang,day,activeCourseRunId):coachCompletionDestination(lang,'daybook'))
        return
      }
      resumeFromProtocol()
      setPaused(true)
      return // retain separately consented draft; never finalize or publish
    }
    setProtocolOpen(false)
    setRatingError(false)
    setRatingOpen(true)
  }
  async function submitSessionRating(){
    if(ratingSaving||ratingSaved||rating.stars<1||!protocolIdRef.current)return
    const ratingOwner=protocolOwnerRef.current
    const ratingSession=protocolIdRef.current
    if(!ratingOwner){setRatingError(true);return}
    setRatingSaving(true)
    setRatingError(false)
    try{
      const response=await fetch('/api/app/my-coach/rating',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json','X-HH-Account-ID':ratingOwner},
        body:JSON.stringify({sessionId:ratingSession,personaId,
          stars:rating.stars,character:rating.character,
          intelligence:rating.intelligence,impression:rating.impression,
          ...(Object.keys(rating.connection).length?{connection:rating.connection}:{})}),
      })
      const data=await response.json().catch(()=>null)
      if(!response.ok||data?.saved!==true||
        data.sessionId!==ratingSession||protocolIdRef.current!==ratingSession||protocolOwnerRef.current!==ratingOwner)throw Error('RATING_NOT_SAVED')
      setRatingSaved(true)
    }catch{setRatingError(true)}
    finally{setRatingSaving(false)}
  }
  const ratingUi=sessionRatingCopy[lang]
  const protocolUi=protocolCopy[lang]
  // Reuse existing normalized protocol/PDF projection, not a second AI
  // extractor. The method overview is explicitly provisional, not verified.
  let insightOverview='',insightResult=null,insightRows=[],insightProfile=null
  if(protocolOpen&&protocolFinishedAt&&turns.length){
    try{
      insightResult=protocolSaveSnapshotRef.current||currentProtocol()
      insightOverview=myCoachProtocolPdfOptions(insightResult,{locale:conversationLang,template:sessionContract.template||selectedClarityTemplate}).protocolOverview||''
      const contract=coachStoredCourseContract(insightResult,conversationLang,sessionContract.template||selectedClarityTemplate)
      if(contract.kind==='course-ready'){
        const review=insightResult.courseFieldReview
        const compatibleReview=coachCourseReviewMatchesContract(review,contract)?review:null
        insightRows=coachCourseProtocolRows(contract.courseSessionId,insightResult.turns,compatibleReview,conversationLang,contract)
      }
      insightProfile=coachSavedProfileV3(insightResult,conversationLang)
    }catch{/* show unavailable, retain original dialogue */}
  }

  // Explicit per-session archive opt-in, separate from provider sharing and memory.
  // Only fully reviewed authored checkpoints can trigger the existing final save.
  const autoArchiveEligible=Boolean(protocolOpen&&protocolFinishedAt&&protocolOwnerReady&&autoSaveEnabled&&!protocolSaved&&!protocolSaving&&!protocolSaveLocked&&!protocolEditing&&!courseReviewInvalid&&!gateConflict&&!acquaintanceEntry&&insightResult?.id&&autoArchive?.owner===protocolOwnerRef.current&&autoArchive?.courseSessionId===selectedCourseId&&autoArchive?.id===insightResult.id&&autoArchive?.locale===conversationLang&&autoArchive?.scenarioVersion===courseScenarioVersion&&autoArchive?.dialogueRelease===dialogueRelease&&insightRows.length>0&&insightRows.some(row=>row.status==='confirmed')&&insightRows.every(row=>['confirmed','skipped_by_client'].includes(row.status))&&(!clarityCourseDay(selectedCourseId)||clarityTimeLimit.current===true)&&!protocolMemorySelected&&!clarityHomeworkAccepted)
  useEffect(()=>{
    if(!autoArchiveEligible||autoArchiveAttempt.current===insightResult.id)return
    autoArchiveAttempt.current=insightResult.id
    void saveProtocol()
  },[autoArchiveEligible,insightResult?.id])

  // Preserve the approved pre-session profile until voice or a client turn starts.
  const sessionHasStarted=sessionClockStarted||voiceState.phase!=='idle'||turns.length>0
  // Explicit entry, not the provider's transient connection phase, owns profile visibility.
  const showCoachProfile=!greetingAccepted&&!sessionHasStarted
  useEffect(()=>{
    if(!showCoachProfile){coachProfileOpenRef.current=false;setCoachProfileOpen(false)}
  },[showCoachProfile])
  async function loadPrivateResume(cursor=null){
    const owner=protocolOwnerRef.current
    if(!owner||resumeBusy||protocolStartedRef.current)return
    setResumeBusy(true);setResumeError(false);setDraftRecovery(null)
    const controller=new AbortController()
    const deadline=window.setTimeout(()=>controller.abort(),10000)
    try{
      await recoverPendingPrivateDrafts(owner,controller.signal)
      if(!draftMountedRef.current||protocolOwnerRef.current!==owner||protocolStartedRef.current)return
      if(businessRunId){
        const lesson=businessDaybookCoachSession(initialBusinessCourseId)?.number
        const query=new URLSearchParams({run:businessRunId,lesson:String(lesson),view:'entry'})
        const response=await fetch('/api/app/business-course/lesson?'+query,{signal:controller.signal,credentials:'same-origin',cache:'no-store',headers:{'X-HH-Account-ID':owner}})
        const data=await response.json().catch(()=>null)
        if(!response.ok||data?.accountId!==owner||data.binding?.runId!==businessRunId||data.binding.lesson!==lesson||data.binding.courseSessionId!==initialBusinessCourseId||!isMyCoachProtocolId(data.binding.protocolId)||typeof data.completed!=='boolean'||(data.draft!==null&&data.draft?.id!==data.binding.protocolId))throw Error('BUSINESS_RUN_UNAVAILABLE')
        if(draftMountedRef.current&&protocolOwnerRef.current===owner&&!protocolStartedRef.current)setResumeList({owner,items:data.draft?[data.draft]:[],cursor:null,businessBinding:data.binding,businessCompleted:data.completed})
        return
      }
      const query=exactChannelDraftId?new URLSearchParams({view:'summary',draftId:exactChannelDraftId}):clarityDay?new URLSearchParams({view:'summary',personaId,...(clarityDay?{courseSessionId:clarityCourseId(clarityDay)}:{}),...(courseRunId?{courseRunId}:{}),...(cursor||{})}):new URLSearchParams({view:'summary',...(cursor||{})})
      const response=await fetch('/api/app/my-coach/draft?'+query.toString(),{signal:controller.signal,credentials:'same-origin',cache:'no-store',headers:{'X-HH-Account-ID':owner}})
      const result=await response.json().catch(()=>null)
      if(!response.ok||!Array.isArray(result?.drafts))throw Error('RESUME_LOAD')
      if(!draftMountedRef.current||protocolOwnerRef.current!==owner||protocolStartedRef.current)return
      const items=result.drafts.filter(row=>(!exactChannelDraftId||row.id===exactChannelDraftId&&row.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(row.activeCoachId||row.personaId)===personaId)&&getCoachPersona(row?.personaId)&&Number.isInteger(row.turnCount)&&row.turnCount>0&&(!goalTopic||row.courseSessionId===goalTopic.id)&&(!courseRunId||row.courseRunId===courseRunId)&&(!clarityDay||((row?.personaId===personaId||(clarityDay&&(row?.crossCoach===true||row?.relayHandoff===true)))&&row.courseSessionId===clarityCourseId(clarityDay))))
      const boundStart=!cursor&&!result.nextCursor&&result.drafts.length===0&&validBoundClarityStart(result.boundStart,courseRunId,clarityCourseId(clarityDay))?result.boundStart:null
      setResumeList(previous=>({owner,items:cursor&&previous?.owner===owner?[...new Map([...previous.items,...items].map(x=>[x.id,x])).values()]:items,cursor:result.nextCursor||null,boundStart,clarityProtocolTemplate:result.clarityProtocolTemplate||null,clarityRegistryRequired:result.clarityRegistryRequired}))
    }catch{if(draftMountedRef.current&&protocolOwnerRef.current===owner)setResumeError(true)}
    finally{window.clearTimeout(deadline);if(draftMountedRef.current)setResumeBusy(false)}
  }
  useEffect(()=>{
    if(!protocolOwnerReady||greetingAccepted||resumeLoadedFor.current===protocolOwnerRef.current)return
    resumeLoadedFor.current=protocolOwnerRef.current
    void loadPrivateResume()
  },[protocolOwnerReady,greetingAccepted])
  function readProfileV3Step(item,protocol){
    if(!item.profileStep)return null
    const step=item.profileStep,q=step.pending
    if(!Number.isInteger(item.revision)||item.revision<1||item.revision>9999||
       step.track!==coachProfileTrackForCourse(protocol.courseSessionId)||typeof step.closed!=='boolean'||
       (q!==null&&(!q||typeof q.id!=='string'||typeof q.turnId!=='string'||typeof q.text!=='string'||
       !['current','desired','pair','priority'].includes(q.slot))))throw Error('PROFILE_READBACK_INVALID')
    return {step,revision:item.revision,protocol}
  }
  // This is the existing private resumed dialogue, not a second coach or
  // provider. The draft CAS row owns the outstanding question and all ratings.
  function structuredRecoveryHeaders(){
    if(clarityCourseDay(selectedCourseId))return {}
    const stored=courseGateRef.current?.protocol||profileV3Ref.current?.protocol
    const version=stored?stored.courseScenarioVersion:conversationalScenarioVersion
    return directRecovery.current.headers({personaId,courseSessionId:selectedCourseId,
      ...(version?{courseScenarioVersion:version}:{}),...directRecoveryOrigin.current})
  }
  function currentPrivateProfileSource(){
    return profileV3Ref.current?.protocol||{id:protocolIdRef.current,personaId:protocolOriginPersonaRef.current||personaId,
      locale:conversationLang,methodId:restoredMethod.current||visibleMethodId,startedAt:protocolStartedRef.current,
      courseSessionId:selectedCourseId,...(persistedScenarioVersion?{courseScenarioVersion:persistedScenarioVersion}:{}),
      ...(dialogueRelease?{dialogueRelease}:{}),turns:turnsRef.current}
  }
  async function sendPrivateProfileRequest(owner,request,{signal,headers={}}={}){
    if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
    const cancellations=await privateDraftDiscardOutbox().list(owner).catch(error=>{if(error?.code==='COACH_OUTBOX_STORAGE')return [];throw error})
    if(cancellations.some(op=>op.value?.id===request.id))throw Object.assign(Error('DRAFT_DISCARD_PENDING'),{code:'DRAFT_DISCARD_PENDING'})
    if(protocolOwnerRef.current!==owner)throw Error('ACCOUNT_CHANGED')
    const response=await fetch('/api/app/my-coach/draft',{method:'POST',credentials:'same-origin',cache:'no-store',signal,
      headers:{'Content-Type':'application/json','X-HH-Account-ID':owner,...headers},body:JSON.stringify(request)})
    const result=await response.json().catch(()=>null)
    if(!response.ok)throw Object.assign(Error('PROFILE_STEP_NOT_ACKNOWLEDGED'),{code:result?.error,status:response.status})
    return result
  }
  function applyPrivateProfileReceipt(owner,result){
    const item=result?.draft,recovered=normalizeMyCoachDraft(item),p=recovered.protocol
    if(!draftMountedRef.current||protocolOwnerRef.current!==owner||p.id!==protocolIdRef.current||
       p.personaId!==(protocolOriginPersonaRef.current||personaId)||(item.privateCoachId||p.personaId)!==personaId||
       recovered.courseSessionId!==selectedCourseId)throw Error('ACCOUNT_CHANGED')
    const next=readProfileV3Step(item,p)
    if(!next)throw Error('PROFILE_READBACK_INVALID')
    restoredProfileProof.current=coachProfileArchiveEnvelope(p);restoredProfileCheckin.current=null
    initialDraftRevision.current=item.revision;profileV3Ref.current=next;turnsRef.current=p.turns
    restoreSpeechAmendments(p.speechAmendments)
    setProfileV3(next);setProfileV3CanStart(false);setTurns(p.turns);setAutoSaveStatus('saved')
    profileV3PendingRef.current=null;setProfileV3Pending(null);profileRetryBlockedRef.current=false
    profileV3FaultRef.current=false;setProfileV3Fault(false);setProfileV3Error(false)
    setProfileV3Answer('');setProfileV3Correction('')
  }
  async function sendPendingPrivateProfile(owner,value){
    return sendProfileDraftAction({ownerId:owner,value,outbox:privateProfileActionOutbox(),
      send:async(request,options)=>sendPrivateProfileRequest(owner,request,{...options,headers:await structuredRecoveryHeaders()})})
  }
  async function retryPrivateProfileAction(manual=false){
    const owner=protocolOwnerRef.current,original=profileV3PendingRef.current
    if(!owner||!original||original.scope.id!==protocolIdRef.current||!autoSaveRef.current||!profileV3Enabled||
       paused||resumePending||profileV3BusyRef.current||(!manual&&profileRetryBlockedRef.current))return false
    profileV3BusyRef.current=true;setProfileV3Busy(true);setProfileV3Error(false)
    try{
      let result
      try{result=await sendPendingPrivateProfile(owner,original)}
      catch(error){
        if(error?.status!==409||error?.code!=='MY_COACH_DRAFT_CONFLICT')throw error
        const rebased=await rebaseProfileDraftAction(original,{protocol:currentPrivateProfileSource(),step:profileV3Ref.current?.step??null,
          revision:profileV3Ref.current?.revision??initialDraftRevision.current,activeCoachId:personaId,traversalStart})
        if(!rebased)throw error
        profileV3PendingRef.current=rebased;setProfileV3Pending(rebased)
        result=await sendPendingPrivateProfile(owner,rebased)
      }
      applyPrivateProfileReceipt(owner,result);return true
    }catch(error){
      profileRetryBlockedRef.current=[401,403,404,409,410].includes(error?.status)||error?.message==='ACCOUNT_CHANGED'
      if(draftMountedRef.current&&protocolOwnerRef.current===owner){profileV3FaultRef.current=true;setProfileV3Fault(true);setProfileV3Error(true);setAutoSaveStatus('error')}
      return false
    }finally{profileV3BusyRef.current=false;if(draftMountedRef.current&&protocolOwnerRef.current===owner)setProfileV3Busy(false)}
  }
  async function runProfileV3(action,extra={}){
    const owner=protocolOwnerRef.current,id=protocolIdRef.current
    const start=action==='profile-start'
    if(!privateTextOnly||!profileV3Enabled||!autoSaveRef.current||!owner||!id||busy||
       paused||protocolOpen||profileV3BusyRef.current||profileV3FaultRef.current)return false
    if(start){
      if(!structuredProfileCanStart||profileV3Ref.current||!profileSelected||draft.trim()||
         profileProgress?.ratings?.length||restoredProfileProof.current)return false
      queuePrivateDraft(turnsRef.current)
    }else if(!profileV3Ref.current||profileV3Ref.current.step.closed)return false
    profileV3BusyRef.current=true;setProfileV3Busy(true);setProfileV3Error(false)
    let attempted=false
    try{
      let revision=profileV3Ref.current?.revision
      if(start){
        revision=await autoSaveQueueRef.current?.flush()
        if(!Number.isInteger(revision))throw Error('DRAFT_NOT_SYNCED')
        autoSaveQueueRef.current?.stop();autoSaveQueueRef.current=null
      }
      if(!Number.isInteger(revision)||revision<1||revision>=9999)throw Error('PROFILE_REVISION_INVALID')
      const pending=await createProfileDraftAction({request:{action,id,revision,consent:true,...extra,requestId:crypto.randomUUID()},
        protocol:currentPrivateProfileSource(),step:profileV3Ref.current?.step??null,activeCoachId:personaId,traversalStart})
      profileV3PendingRef.current=pending;setProfileV3Pending(pending);profileRetryBudgetRef.current=0;profileRetryBlockedRef.current=false
      attempted=true
      const result=await sendPendingPrivateProfile(owner,pending)
      applyPrivateProfileReceipt(owner,result)
      return true
    }catch(error){
      // The immutable pending action can retry its exact receipt; a new action
      // cannot assume the failed request's revision or use a legacy profile.
      if(attempted){profileV3FaultRef.current=true;setProfileV3Fault(true)}
      profileRetryBlockedRef.current=[401,403,404,409,410].includes(error?.status)||error?.message==='ACCOUNT_CHANGED'
      if(draftMountedRef.current&&protocolOwnerRef.current===owner){setProfileV3Error(true);setAutoSaveStatus('error')}
      return false
    }finally{profileV3BusyRef.current=false;if(draftMountedRef.current)setProfileV3Busy(false)}
  }
  useEffect(()=>{
    if(!profileV3Pending||profileV3Busy||!profileV3Enabled||paused||resumePending)return
    const retry=()=>{if(document.visibilityState==='visible')void retryPrivateProfileAction()}
    const delays=[1500,5000,15000]
    const timer=!profileRetryBlockedRef.current&&profileRetryBudgetRef.current<delays.length?
      window.setTimeout(retry,delays[profileRetryBudgetRef.current++]):null
    window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry)
    return()=>{if(timer!==null)window.clearTimeout(timer);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)}
  },[profileV3Pending,profileV3Busy,profileV3Enabled,paused,resumePending])
  function readCourseGateStep(item,protocol,template=item.template||sessionContract.template){
    if(!item.courseGateStep)return null
    const step=item.courseGateStep,q=step.prompt
    if(!Number.isInteger(item.revision)||item.revision<1||item.revision>9999||
       typeof step.paused!=='boolean'||typeof step.completed!=='boolean'||
       (q!==null&&(!q||typeof q.id!=='string'||typeof q.fieldId!=='string'||typeof q.text!=='string'||
       !['answer','confirm','batch'].includes(q.kind))))throw Error('COURSE_GATE_READBACK')
    if(q?.kind==='batch'){
      const source=protocol.turns[q.sourceTurnIndex]
      const facts=courseBatchFacts(template,protocol.locale,source?.content)
      if(source?.role!=='user'||source.unanswered||source.interim||q.sourceTurnIndex!==q.turnIndex-1||
        q.turnIndex!==protocol.turns.length-1||facts.length<2||q.fields?.length!==facts.length||
        facts.some((f,i)=>f.fieldId!==q.fields[i].fieldId||f.quote!==q.fields[i].quote||f.label!==q.fields[i].label)||
        q.text!==courseBatchPrompt(facts,protocol.locale))throw Error('COURSE_GATE_READBACK')
    }
    if(step.volunteeredAnswer!==undefined){
      const {quote,sourceTurnIndex}=step.volunteeredAnswer||{}
      const source=protocol.turns[sourceTurnIndex]
      if(q?.kind!=='answer'||typeof quote!=='string'||quote.length<3||quote.length>300||
         !Number.isInteger(sourceTurnIndex)||sourceTurnIndex<0||sourceTurnIndex>=q.turnIndex||
         source?.role!=='user'||source.unanswered===true||!source.content.includes(quote))throw Error('COURSE_GATE_READBACK')
    }
    const review=normalizeCoachCourseFieldReview(step.review,protocol.courseSessionId,protocol.turns,template)
    if(!coachExpandedGateReadbackMatches(protocol.courseSessionId,protocol.locale,protocol.turns,{...step,review},template))throw Error('COURSE_GATE_READBACK')
    if((step.scenarioVersion||step.crossCoach||step.activeCoachId)&&(!getCoachPersona(step.activeCoachId)||(step.crossCoach===true&&(!step.resumeText||step.paused))))throw Error('COURSE_GATE_READBACK')
    return {step:{...step,review},revision:item.revision,protocol}
  }
  async function runCourseGate(action,extra={}){
    const owner=protocolOwnerRef.current,id=protocolIdRef.current
    if(courseUnavailable||gateConflict||!courseGateEnabled||!autoSaveRef.current||!owner||!id||courseGateBusyRef.current||
       paused||protocolOpen||busy||profileV3Ref.current)return false
    const retry=action==='retry',start=action==='course-gate-start',continuing=action==='course-gate-continue'
    if(!retry&&courseResumeRequired!==continuing)return false
    if(retry&&!courseGateAttemptRef.current)return false
    if(!retry&&courseGateAttemptRef.current)return false
    if(start){
      if(!courseGateCanStart||courseGateRef.current||inFlightClientRef.current)return false
      if(!queuePrivateDraft(turnsRef.current)){setCourseGateError(true);return false}
    }else if(!retry&&(!courseGateRef.current||courseGateRef.current.step.paused))return false
    courseGateBusyRef.current=true;setCourseGateBusy(true);setCourseGateError(false)
    try{
      let payload=courseGateAttemptRef.current
      if(!payload){
        const revision=start?await autoSaveQueueRef.current?.flush():courseGateRef.current?.revision
        if(!Number.isInteger(revision)||revision<1)throw Error('COURSE_GATE_NOT_SYNCED')
        if(start){autoSaveQueueRef.current?.stop();autoSaveQueueRef.current=null;speechRef.current?.stop?.()}
        payload={action,id,revision,consent:true,requestId:crypto.randomUUID(),...(courseGateRef.current?.step.crossCoach?{coachId:personaId}:{}),...(continuing?{resumeConfirmed:true}:{}),...extra}
        courseGateAttemptRef.current=payload
      }
      const gate=courseGateRef.current
      const current=()=>draftMountedRef.current&&autoSaveRef.current&&protocolOwnerRef.current===owner&&
        protocolIdRef.current===id&&courseGateRef.current===gate&&courseGateAttemptRef.current===payload
      const result=await sendCoachCourseStep({ownerId:owner,gate,coachId:personaId,traversalStart,request:payload,send:async(value,{signal})=>{
        const recoveryHeaders=await structuredRecoveryHeaders()
        if(!current()||signal.aborted)throw Error('ACCOUNT_CHANGED')
        const response=await fetch('/api/app/my-coach/draft',{method:'POST',credentials:'same-origin',cache:'no-store',signal,
          headers:{'Content-Type':'application/json','X-HH-Account-ID':owner,...recoveryHeaders},body:JSON.stringify(value)})
        if(!response.ok)throw Error('COURSE_GATE_NOT_ACKNOWLEDGED')
        return response.json()
      }})
      const item=result?.draft
      if(!current()||item?.id!==id||item.revision!==payload.revision+1)throw Error('COURSE_GATE_NOT_ACKNOWLEDGED')
      const recovered=normalizeMyCoachDraft(item),p=recovered.protocol
      if(p.id!==id||p.personaId!==(gate?.protocol.personaId||protocolOriginPersonaRef.current||personaId)||
         recovered.courseSessionId!==selectedCourseId)throw Error('ACCOUNT_CHANGED')
      if(item.logicalTime)acceptDraftClockTime(owner,id,item.logicalTime)
      const next=readCourseGateStep(item,p);if(!next||(next.step.activeCoachId&&next.step.activeCoachId!==personaId))throw Error('COURSE_GATE_READBACK')
      if(payload.action==='course-gate-continue')setCourseResumeRequired(false)
      const previous=gate?.step.prompt,prompt=next.step.prompt
      const retainAnswer=payload.action==='course-gate-continue'&&previous&&prompt&&previous.fieldId===prompt.fieldId&&previous.kind===prompt.kind&&previous.text===prompt.text
      if(payload.action==='course-gate-answer')void clearCoachCourseAnswers(owner,id,payload.revision).catch(()=>{})
      initialDraftRevision.current=item.revision
      courseGateRef.current=next;courseGateAttemptRef.current=null;turnsRef.current=p.turns
      restoreSpeechAmendments(p.speechAmendments)
      setCourseGate(next);setCourseFieldReview(next.step.review);setTurns(p.turns)
      if(!retainAnswer)setCourseGateAnswer(payload.action==='course-gate-start'?draft.trim():'')
      if(payload.action==='course-gate-start')setDraft('')
      setAutoSaveStatus(retainAnswer&&courseGateAnswer?'error':'saved')
      return true
    }catch{if(draftMountedRef.current&&protocolOwnerRef.current===owner&&protocolIdRef.current===id){setCourseGateError(true);setAutoSaveStatus('error')}return false}
    finally{courseGateBusyRef.current=false;if(draftMountedRef.current)setCourseGateBusy(false)}
  }
  function canResumeWithSelectedCoach(item){
    if(channelEntry)return item.id===exactChannelDraftId&&item.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId&&item.privateHandoff===true
    if(businessRunId&&(resumeList?.owner!==protocolOwnerRef.current||item.id!==resumeList?.businessBinding?.protocolId||item.courseSessionId!==initialBusinessCourseId))return false
    if(goalTopic&&item.courseSessionId!==goalTopic.id)return false
    if(clarityDay)return item.courseSessionId===clarityCourseId(clarityDay)&&
      (item.personaId===personaId||item.crossCoach===true||item.relayHandoff===true)
    return item.personaId===personaId||(!clarityCourseDay(item.courseSessionId)&&
      (item.privateHandoff===true||item.crossCoach===true))
  }
  useEffect(()=>{
    if(!draftRecovery||draftRecovery.owner!==protocolOwnerRef.current)return
    draftRecoveryRef.current?.focus({preventScroll:true})
    sessionRootRef.current?.scrollTo?.({top:0})
  },[draftRecovery])
  useEffect(()=>{
    if(freshRecovery?.owner===protocolOwnerRef.current&&freshRecovery.status!=='confirming'){
      freshRecoveryRef.current?.focus({preventScroll:true})
      sessionRootRef.current?.scrollTo?.({top:0})
    }
  },[freshRecovery])
  // An explicitly requested voice restore may fail because the saved draft
  // belongs to text or its voice allowance has expired. Prepare a fresh offer
  // now, without a microphone, provider or confirmed entry. The visible final
  // disclosed Start button remains the only action that commits a new session.
  useEffect(()=>{
    if(!freshRecovery?.standardVoiceDraftUnavailable||freshRecovery.owner!==protocolOwnerRef.current||
       !standardVoiceOffer||!protocolOwnerReady||resumeBusy||resumeInFlight.current||freshRecoveryAttempt.current||
       draftRecovery?.owner===protocolOwnerRef.current||greetingEntered.current||
       channelEntry||courseRunId||businessRunId||!standardScenarioTopic(freshRecovery.id))return
    const id=freshRecovery.id
    offerFreshSession(id,{freshStandardVoice:true,intent:{accountId:freshRecovery.owner,personaId,courseRunId:null,courseSessionId:id,kind:'course',startVoice:true,autoEnterModule:false}})
  },[freshRecovery,standardVoiceOffer,protocolOwnerReady,resumeBusy,draftRecovery,channelEntry,courseRunId,businessRunId,personaId])
  function prepareStandardOutput(id,owner,scope){
    if(!standardVoiceOffer||!standardScenarioTopic(id)||owner!==protocolOwnerRef.current||
       scope.courseSessionId!==id||scope.personaId!==personaId)return null
    standardOutputRef.current?.cancel()
    const output=primeStandardVoiceOutput({owner,personaId,locale:conversationLang,courseSessionId:id,protocolId:scope.protocolId})
    standardOutputRef.current=output
    return output
  }
  function retryFreshRecovery(recovery){
    if(!recovery||recovery.owner!==protocolOwnerRef.current||freshRecoveryAttempt.current)return
    if(recovery.standardVoiceUnavailable&&!standardVoiceOffer){
      // Retry only capability discovery. Keep the original session and do not
      // start audio, repeat consent or automatically switch to a text provider.
      setEngineAttempt(attempt=>attempt+1)
      return
    }
    offerFreshSession(recovery.id,recovery.options)
  }
  function closeFreshRecovery(){
    standardOutputRef.current?.cancel()
    freshRecoveryAttempt.current=null
    directRecovery.current.reset()
    setFreshRecovery(null)
    setTrainingPreview(null)
  }
  async function restorePrivateDraft(item,selection=null,requireVoice=false){
    const owner=protocolOwnerRef.current
    if(!owner||!item||greetingEntered.current||resumeList?.owner!==owner||!resumeList.items.includes(item)||
       (courseRunId&&item.courseRunId!==courseRunId)||!canResumeWithSelectedCoach(item)||resumeBusy||resumeInFlight.current||protocolStartedRef.current||turnsRef.current.length)return
    const voiceOnly=selection?draftRecovery?.requireStandardVoice===true:requireVoice===true
    const voiceScope=voiceOnly?{requireStandardVoice:true}:{}
    resumeInFlight.current=true;setResumeBusy(true);setResumeError(false)
    if(freshRecovery)closeFreshRecovery()
    try{
      const identity=await getCabinetBootstrap('portrait',{refresh:true})
      if(identity?.account?.id!==owner)throw Error('ACCOUNT_CHANGED')
      await recoverPendingPrivateDrafts(owner)
      if(!draftMountedRef.current||protocolOwnerRef.current!==owner||greetingEntered.current)return
      const scope={
        ...(item.privateHandoff===true||item.crossCoach===true||item.relayHandoff===true?{coachId:personaId}:{}),
        ...(item.courseRunId?{courseRunId:item.courseRunId}:{}),
      }
      if(!selection){
        // Pause only this tab's own lease; preparing another device's S00 is read-only.
        if(draftClockSnapshotRef.current?.id===item.id)await draftClockRef.current?.pause()
        const prepared=await fetch('/api/app/my-coach/draft',{method:'POST',credentials:'same-origin',cache:'no-store',
          headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},
          body:JSON.stringify({action:'prepare-resume',id:item.id,revision:item.revision,...scope,...voiceScope})})
        const {recovery}=await prepared.json().catch(()=>({}))
        if(!prepared.ok||recovery?.id!==item.id||recovery.revision!==item.revision||recovery.courseSessionId!==item.courseSessionId||
           recovery.courseRunId!==(item.courseRunId||null)||typeof recovery.proof!=='string'||!Array.isArray(recovery.modes))throw Error('RESUME_CONFLICT')
        if(draftMountedRef.current&&protocolOwnerRef.current===owner&&!protocolStartedRef.current)setDraftRecovery({owner,item,recovery,requireStandardVoice:voiceOnly})
        return
      }
      if(draftRecovery?.owner!==owner||draftRecovery.item.id!==item.id||!draftRecovery.recovery.modes.includes(selection))throw Error('RESUME_CONFLICT')
      const response=await fetch('/api/app/my-coach/draft',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},
        body:JSON.stringify({action:'resume',id:item.id,revision:item.revision,confirmed:true,
          ...scope,...voiceScope,recoveryMode:selection,recoveryProof:draftRecovery.recovery.proof})})
      const result=await response.json().catch(()=>null)
      if(!draftMountedRef.current||protocolOwnerRef.current!==owner||protocolStartedRef.current)return
      if(voiceOnly&&result?.standardVoiceResume!==true)throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
      const restored=result?.draft
      const approvedHandoff=item.privateHandoff===true&&!clarityCourseDay(item.courseSessionId)
        ?(restored?.privateCoachId||restored?.protocol?.personaId)===personaId
        :(item.crossCoach===true&&restored?.courseGateStep?.crossCoach===true&&!restored.courseGateStep.paused)||
          (item.relayHandoff===true&&result?.relayHandoff===true)
      if(!response.ok||!coachDraftReceiptMatches(item,restored,personaId,approvedHandoff,result.continuity)||result.continuity?.mode!==selection||
         (result.courseRunId||null)!==(item.courseRunId||null)||(result.courseOrdinal||null)!==(item.courseOrdinal||null)||
         ((item.personaId!==personaId||item.privateHandoff===true)&&!approvedHandoff))throw Error('RESUME_CONFLICT')
      if(!draftMountedRef.current||protocolOwnerRef.current!==owner||protocolStartedRef.current)return
      const recovered=normalizeMyCoachDraft(result.draft,result.protocolTemplate||restored.template),p=recovered.protocol
      const boundary=restored.traversal||null
      if(boundary&&(!Number.isInteger(boundary.startTurnIndex)||boundary.startTurnIndex<1||boundary.startTurnIndex>p.turns.length||
          !getCoachPersona(boundary.coachId)))throw Error('RESUME_CONFLICT')
      if(selection==='restart'&&(!boundary||boundary.startTurnIndex!==p.turns.length||boundary.coachId!==personaId))throw Error('RESUME_CONFLICT')
      const restoredClarityTemplate=clarityCourseDay(recovered.courseSessionId)?
        claritySessionTemplate(recovered.courseSessionId,result.protocolTemplate||restored.template,p.dialogueRelease??null,p.courseScenarioVersion):null
      if(clarityCourseDay(recovered.courseSessionId)&&!restoredClarityTemplate&&
        (result.clarityRegistryRequired!==false||result.protocolTemplate||restored.template||p.templateVersion))throw Error('RESUME_CONFLICT')
      const restoredTemplate=clarityCourseDay(recovered.courseSessionId)?restoredClarityTemplate:restored.template
      const restoredPin={locale:p.locale,legacyClarity:!restoredClarityTemplate&&result.clarityRegistryRequired===false,...(restoredTemplate?{template:restoredTemplate,templateOwner:owner}:{}),resume:true,scenarioVersion:p.courseScenarioVersion??restored.courseGateStep?.scenarioVersion??coachStoredScenarioVersion(p),dialogueRelease:p.dialogueRelease??null}
      const restoredContract=resolveEntry(recovered.courseSessionId,recovered.privateProfileV3Requested,restoredPin)
      if(recovered.courseSessionId!==item.courseSessionId||restoredContract.kind==='course-unavailable')throw Error('RESUME_CONFLICT')
      const thematic=readCourseGateStep(restored,p)
      const structured=readProfileV3Step(restored,p)
      if(thematic&&structured)throw Error('RESUME_CONFLICT')
      if(restoredContract.kind==='course-ready'&&
        (!coachCourseReviewMatchesContract(thematic?.step.review||restored.draftCourseReview,restoredContract)||
         (thematic?.step.scenarioVersion!=null&&thematic.step.scenarioVersion!==restoredContract.scenarioVersion)))throw Error('RESUME_CONFLICT')
      const restoredTime=result.clarityTime
      const restoredLogicalTime=result.logicalTime||restored.logicalTime
      if(restoredLogicalTime&&!validCoachDraftLogicalTime(restoredLogicalTime))throw Error('RESUME_CONFLICT')
      const isClarity=Boolean(clarityCourseDay(recovered.courseSessionId))
      if(voiceOnly&&(writtenChatEntry||isClarity||thematic||structured||recovered.privateProfileV3Requested||!standardScenarioTopic(recovered.courseSessionId)))throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
      const timeKnown=isClarity&&Number.isInteger(restoredTime?.elapsedSeconds)&&restoredTime.elapsedSeconds>=0&&restoredTime.elapsedSeconds<=CLARITY_COURSE_SECONDS&&restoredTime.remainingSeconds===CLARITY_COURSE_SECONDS-restoredTime.elapsedSeconds
      // Only the owner-scoped, revision-bound resume response can report a
      // completed logical clock. A local 20-minute counter is not proof.
      const timedEnd=timeKnown&&restoredTime.status==='time_limit'&&restoredTime.elapsedSeconds===CLARITY_COURSE_SECONDS&&restoredTime.remainingSeconds===0
      // A local answer can only repopulate the editable field after verified
      // Continue. It cannot enter the reviewed protocol or advance the course.
      const pendingCourseAnswer=!timedEnd&&thematic&&selection==='continue'&&result.courseGateEnabled===true
        ?await readCoachCourseAnswer({ownerId:owner,gate:thematic,coachId:personaId,traversalStart:boundary?.startTurnIndex??0})
          .catch(error=>{if(error?.code==='COACH_OUTBOX_STORAGE')return '';throw error}):''
      if(!draftMountedRef.current||protocolOwnerRef.current!==owner||protocolStartedRef.current)return
      if(selection==='restart')void clearCoachCourseAnswers(owner,p.id,item.revision).catch(()=>{})
      greetingEntered.current=true
      setRestoredClarityTimeKnown(timeKnown)
      speechRef.current?.stop?.();cancelPendingCoachTurn()
      recallRequestRef.current?.abort();setPrivateRecall(null)
      protocolIdRef.current=p.id;protocolStartedRef.current=p.startedAt
      draftClockRef.current?.close();draftClockRef.current=null
      draftClockSnapshotRef.current=null;setDraftClockSnapshot(null)
      if(restoredLogicalTime)acceptDraftClockTime(owner,p.id,restoredLogicalTime)
      protocolOriginPersonaRef.current=p.personaId
      setRestoredCourseRunId(result.courseRunId||null)
      restoreSpeechAmendments(p.speechAmendments)
      setSpeechReviews(pendingCoachSpeechReviewRows(p).map(row=>({...row,id:++speechReviewSerial.current,
        amendmentId:crypto.randomUUID(),sessionId:p.id,provider:'groq',candidate:'',previous:'',edited:null,pending:false})))
      setLastSpeechReviewModel('')
      initialDraftRevision.current=result.draft.revision
      restoredOpeningScope.current=recoverPrivateOpeningScope(boundary?{...p,personaId:boundary.coachId,turns:p.turns.slice(boundary.startTurnIndex)}:p)
      const resumedMethod=resolveCoachMethodId(personaId,p.methodId)||resolveCoachMethodId(personaId)
      restoredMethod.current=p.methodId
      methodHandshake.current=null
      // Sparse historical-review ratings cannot be replayed against a new
      // baseline. Keep the saved updates and require a fresh review later.
      restoredProfileProof.current=coachProfileArchiveEnvelope(p)
      courseGateRef.current=thematic;courseGateAttemptRef.current=null;setCourseGate(thematic);setCourseGateError(false);setCourseGateAnswer(pendingCourseAnswer)
      setCourseFieldReview(thematic?.step.review||result.draft.draftCourseReview||null);setCourseGateEnabled(result.courseGateEnabled===true)
      setCourseResumeRequired(Boolean(!timedEnd&&thematic?.step.crossCoach&&!thematic.step.paused))
      setCourseGateRecallEnabled(result.courseGateRecallEnabled===true)
      const ordinaryVoice=Boolean(approvedHandoff&&item.privateHandoff&&!isClarity&&!thematic&&!structured&&!recovered.privateProfileV3Requested&&
        !p.profileCheckin&&!coachProfileArchiveEnvelope(p)&&!boundary?.profileTrack)
      // Keep the server-confirmed voice mode even if capabilities have not
      // loaded yet. The live admission below still checks current availability.
      const standardVoice=Boolean(result.standardVoiceResume===true&&standardScenarioTopic(recovered.courseSessionId)&&
        !writtenChatEntry&&!isClarity&&!thematic&&!structured&&!recovered.privateProfileV3Requested)
      setRestoredStandardVoice(standardVoice)
      setRestoredPrivateVoice(ordinaryVoice)
      setRestoredWrittenChat(Boolean(writtenChatEntry&&ordinaryVoice&&item.id===exactChannelDraftId&&recovered.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId))
      const relay=restoredClarityRelayBinding({owner,runId:result.courseRunId,protocol:p,courseSessionId:recovered.courseSessionId,time:restoredTime,personaId,handoff:result.relayHandoff===true,structured:Boolean(thematic||structured||recovered.privateProfileV3Requested)})
      relayClockRef.current=relay;setRestoredRelay(Boolean(relay))
      profileV3Ref.current=structured;setProfileV3(structured)
      setProfileV3Enabled(result.profileV3Enabled===true)
      setProfileV3CanStart(Boolean(!structured&&!restoredProfileProof.current&&!p.profileCheckin?.ratings?.length&&
        coachProfileTrackForCourse(recovered.courseSessionId)&&p.opening?.completed&&p.opening.focus==='profile'))
      const pendingProfile=profileRecoveryPendingRef.current?.owner===owner?profileRecoveryPendingRef.current.operations
        .filter(op=>op.value.request.id===p.id).sort((a,b)=>b.revision-a.revision)[0]?.value:null
      profileV3PendingRef.current=pendingProfile||null;setProfileV3Pending(pendingProfile||null)
      profileRetryBlockedRef.current=false;profileRetryBudgetRef.current=0
      profileV3FaultRef.current=Boolean(pendingProfile);setProfileV3Fault(Boolean(pendingProfile))
      restoredProfileCheckin.current=p.profileCheckin?.version===COACH_PROFILE_REVIEW_VERSION?p.profileCheckin:null
      autoSaveRef.current=true;engineManuallySelectedRef.current=true;turnsRef.current=p.turns
      directRecovery.current.reset()
      directRecoveryOrigin.current={protocolId:p.id,draftId:p.id,mode:selection}
      setDraftRecovery(null)
      flushSync(()=>{
        setTraversal(boundary);setLiveDirectorProgress(null)
        setRestoredQuestion(selection==='continue'&&draftRecovery.recovery.pendingQuestion?{text:draftRecovery.recovery.pendingQuestion,from:p.turns.length}:null)
        setSessionPin(restoredPin)
        setRestoredDraft(true);setFreshPrivateProfile(recovered.privateProfileV3Requested===true);setAutoSaveEnabled(true);setAutoSaveStatus(pendingProfile||pendingCourseAnswer?'error':'saved')
        setMethodSession(!isClarity&&!thematic&&!structured&&!recovered.privateProfileV3Requested&&resumedMethod
          ?{methodId:resumedMethod,methodSessionId:p.id,accountId:owner}:null)
        setTurns(p.turns);setSelectedCourseId(recovered.courseSessionId);setSpeechLocale(p.locale)
        setSelectedGoal('')
        if(restoredProfileCheckin.current)setProfileReviewStart({from:p.turns.filter(row=>row.role==='user'&&row.unanswered!==true).length,token:null,provider:null})
        setActiveSessionSeconds(activeClockRef.current.restore(timeKnown?restoredTime.elapsedSeconds:restoredLogicalTime?.historyKnown?restoredLogicalTime.elapsedSeconds:p.durationSeconds||0));setSessionClockStarted(true)
        setGreetingAccepted(true);setIntroComplete(true)
        if(writtenChatEntry||standardScenarioTopic(recovered.courseSessionId))setViewExpanded(false)
        if(timedEnd){
          clarityTimeLimit.current=true
          setResumePending(false);setPaused(true)
          setProtocolFinishedAt(new Date().toISOString());setProtocolEditing(false);setProtocolOpen(true)
        }else if(thematic?.step.crossCoach&&!thematic.step.paused){setResumePending(false);setPaused(false)}
        else{setResumePending(true);setPaused(true)}
        setAllowOpeningPrior(false);setStagedMemory(null);setContextTopic('');setContextPaused(true)
        setGeminiLiveConsent(false);setGeminiConsent(false);setCoachEngine(!writtenChatEntry&&(relay||standardVoice||(ordinaryVoice&&geminiCapabilities.gemini_live_free===true))?'gemini_live_free':'groq_stream');setDraft(previous=>writtenChatEntry&&ordinaryVoice&&item.id===exactChannelDraftId&&recovered.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId?previous:'')
      })
      if(!timedEnd&&thematic?.step.crossCoach&&!thematic.step.paused)toggleComposer()
    }catch{if(draftMountedRef.current&&protocolOwnerRef.current===owner){
      setDraftRecovery(null);setResumeError(true)
      if(voiceOnly)setFreshRecovery({owner,id:item.courseSessionId,native:false,status:'error',standardVoiceDraftUnavailable:true})
    }}
    finally{resumeInFlight.current=false;if(draftMountedRef.current&&protocolOwnerRef.current===owner)setResumeBusy(false)}
  }
  function beginRestoredConversation(){
    if(!resumePending||!protocolOwnerRef.current||!restoredDraft||clarityTimeLimit.current||logicalTime?.status==='time_limit')return
    setResumePending(false);setPaused(false)
    if(!restoredRelay&&!restoredStandardVoice)toggleComposer() // Voice requires explicit Play with visible provider consent.
  }
  // Fresh Clarity drafts cannot enter the save queue until the server binds this visit.
  const draftDisplayStatus=autoSaveEnabled&&autoSaveStatus==='idle'&&clarityCourseActive&&!restoredDraft&&
    (!relayClockRef.current||relayClockRef.current.accountId!==protocolOwnerRef.current)?'awaiting_course':autoSaveStatus
  const manualDraftOwner=protocolOwnerReady?protocolOwnerRef.current:null,manualDraftId=protocolIdRef.current
  const showDraftSave=Boolean(autoSaveEnabled&&manualDraftOwner&&manualDraftId&&protocolDisplayTurns.length&&
    !protocolOpen&&!protocolSaved&&!protocolSaving&&!protocolSaveLocked&&!resumePending&&!earlyExit&&
    !courseGate&&!courseGateBusy&&!courseGateAttemptRef.current&&!profileV3Active&&!profileV3Busy&&!profileV3Fault&&
    draftDisplayStatus!=='awaiting_course'&&!autoSaveQueueRef.current?.isStopped())
  async function savePrivateDraftNow(){
    const current=()=>draftMountedRef.current&&autoSaveRef.current&&protocolOwnerRef.current===manualDraftOwner&&
      protocolIdRef.current===manualDraftId&&!protocolSaveInFlightRef.current&&!protocolSaveSnapshotRef.current
    if(!showDraftSave||draftDisplayStatus==='pending'||manualDraftSaveRef.current||!current())return
    const queue=autoSaveQueueRef.current
    if(queue?.isStopped())return
    manualDraftSaveRef.current=true
    try{
      // Retry an unacknowledged revision unchanged. Otherwise sample the latest
      // dialogue, including the unanswered client turn, without stopping voice.
      const revision=await (queue?.pending()?queue.flush():checkpointNowRef.current({manual:true}))
      if(!revision)throw Error('DRAFT_NOT_SYNCED')
    }catch{
      if(current()&&(!queue||queue===autoSaveQueueRef.current))setAutoSaveStatus('error')
    }finally{manualDraftSaveRef.current=false}
  }
  const keepCoachTab=(liveVoiceSelected||voiceState.phase!=='idle')&&sessionHasStarted&&!earlyExit&&!protocolOpen&&!ratingOpen&&!protocolSaved
  const browseTitle=keepCoachTab?({ru:'Открыть в новой вкладке, сохранив разговор',en:'Open in a new tab and keep your conversation',es:'Abrir en otra pestaña y conservar la conversación'})[lang]:undefined
  const browseProps=keepCoachTab?{target:'_blank',rel:'noopener noreferrer',title:browseTitle,onClick:pauseForNavigation}:{onClick:interceptSessionExit}
  useEffect(()=>{
    if(!continueAcquaintance||!protocolOwnerReady||greetingAccepted||continuationOpened.current||
       greetingIdentity.status==='loading'||entryMemoryGrant?.status==='loading')return
    continuationOpened.current=true
    offerFreshSession(COACH_ACQUAINTANCE_ID,{requireContinue:true})
  },[continueAcquaintance,protocolOwnerReady,greetingAccepted,greetingIdentity.status,entryMemoryGrant?.status])
  function offerFreshSession(id=INTRODUCTORY_COACH_SESSION_ID,options={},standardTap=false){
    const boundCourseId=clarityCourseId(clarityDay)||initialBusinessCourseId||goalTopic?.id
    if(boundCourseId&&id!==boundCourseId)return false
    const owner=protocolOwnerRef.current
    const intent=options.intent||{accountId:owner,personaId,courseRunId:courseRunId||null,courseSessionId:id,
      kind:id===COACH_ACQUAINTANCE_ID?'acquaintance':entryKindFor(id,options.privateProfile)}
    if(!owner||intent.accountId!==owner||intent.personaId!==personaId||intent.courseSessionId!==id||intent.courseRunId!==(courseRunId||null))return false
    if(clarityCourseDay(id))return enterCoachingFromGreeting(intent,options)
    // The explicit ordinary introductory action starts a new encounter. A saved
    // draft is only opened through the separate archive/Continue action.
    const freshOrdinary=intent.kind==='free-method'&&id==='introductory'&&!courseRunId&&!businessRunId&&!options.privateProfile&&!options.requireContinue
    const smartFresh=intent.smartStartNew===true&&intent.kind==='course'&&intent.autoEnterModule===true&&
      !boundCourseId&&!courseRunId&&!businessRunId&&!options.privateProfile&&!options.requireContinue&&Boolean(standardScenarioTopic(id))
    // Explicitly starting a new authorized voice session is independent of
    // the incompatible saved draft; the old record is never discarded.
    const voiceFresh=options.freshStandardVoice===true&&intent.startVoice===true&&intent.kind==='course'&&
      !channelEntry&&!courseRunId&&!businessRunId&&!options.privateProfile&&!options.requireContinue&&standardVoiceOffer&&Boolean(standardScenarioTopic(id))
    const freshModule=smartFresh||voiceFresh
    if(intent.smartStartNew===true&&!smartFresh||options.freshStandardVoice===true&&!voiceFresh)return false
    if(freshRecoveryAttempt.current||resumeInFlight.current||(!freshOrdinary&&draftRecovery?.owner===owner))return false
    // An explicit voice request must not proceed into a text-only recovery or
    // manufacture a fresh protocol when this owner/locale has no voice offer.
    if(intent.startVoice===true&&standardScenarioTopic(id)&&!standardVoiceOffer){
      setFreshRecovery({owner,id,intent,options:{...options,intent},native:false,status:'error',standardVoiceUnavailable:true})
      return false
    }
    const businessBinding=businessRunId?resumeList?.businessBinding:null
    if(businessRunId&&(intent.kind!=='course'||id!==initialBusinessCourseId||resumeBusy||resumeError||
       resumeList?.owner!==owner||businessBinding?.runId!==businessRunId||businessBinding.courseSessionId!==id||
       resumeList.businessCompleted||!isMyCoachProtocolId(businessBinding.protocolId)))return false
    const saved=!freshOrdinary&&!freshModule&&resumeList?.owner===owner?resumeList.items.find(item=>item.courseSessionId===id&&canResumeWithSelectedCoach(item)):null
    if(saved){void restorePrivateDraft(saved,null,intent.startVoice===true&&Boolean(standardScenarioTopic(id)));return false}
    if(freshOrdinary&&draftRecovery?.owner===owner)setDraftRecovery(null)
    const native=id===COACH_ACQUAINTANCE_ID
    if(businessBinding&&resumeList.items.length)return false
    const version=businessBinding?.courseScenarioVersion??(native?null:resolveEntry(id,options.privateProfile,{}).scenarioVersion)
    const protocolId=businessBinding?.protocolId??(!native&&!clarityCourseDay(id)?crypto.randomUUID():null)
    const scope={personaId,courseSessionId:id,...(version?{courseScenarioVersion:version}:{}),
      ...(protocolId?{protocolId}:{})}
    const output=standardTap&&!native&&!freshModule&&!options.privateProfile?prepareStandardOutput(id,owner,scope):null
    const attempt={owner,id,intent,options,scope,native,freshOrdinary,freshModule}
    freshRecoveryAttempt.current=attempt
    setTrainingPreview(null)
    setFreshRecovery({...attempt,status:'loading'})
    const canResume=preview=>preview.modes.includes('continue')&&
      Number.isInteger(preview.remainingSeconds)&&preview.remainingSeconds>0
    const request=native?(async()=>{
      // The acquaintance CTA is a voice intent. A private text encounter is
      // available only after an explicit text selection, never as a fallback.
      // The explicitly enabled, staff-only training mode is a synthetic pilot.
      // It neither reads nor initializes a private acquaintance encounter.
      if(!options.textOnly){
        if(!options.requireContinue&&await prepareTrainingPilot(owner))return {training:true}
        // The private native adapter cannot become Gemini Free by relabelling it.
        // Only the existing verified nonpersonal pilot is eligible for Free voice.
        const error=Error('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE')
        error.code='MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE'
        throw error
      }
      const preview=await prepareAcquaintanceRecovery(owner,true)
      if(options.requireContinue&&!canResume(preview))throw Error('RECOVERY_UNAVAILABLE')
      return preview
    })():directRecovery.current.prepare(scope)
    request.then(async preview=>{
      if(freshRecoveryAttempt.current!==attempt||protocolOwnerRef.current!==owner||!draftMountedRef.current)return
      if(!native&&canAutoEnterStandardScenario(id,intent,preview,{locale:conversationLang,voiceOutputReady:output?.isAvailable()===true})&&!options.privateProfile&&!businessRunId&&!courseRunId&&nativeRecoveryReady()){
        setFreshRecovery({...attempt,status:'confirming',preview})
        await directRecovery.current.confirm(scope)
        if(freshRecoveryAttempt.current!==attempt||protocolOwnerRef.current!==owner||!draftMountedRef.current)return
        if(!output?.isAvailable()){
          setFreshRecovery({...attempt,status:'ready',preview,voiceOutputExpired:true})
          return
        }
        const courseTemplate=directRecovery.current.template(scope)
        if(!courseTemplate||courseTemplate.sessionId!==id||enterCoachingFromGreeting(intent,{...options,confirmedFresh:true,recoveryProtocolId:scope.protocolId,courseTemplate,output})!==true)throw Error('RECOVERY_ENTRY_CHANGED')
        setFreshRecovery(null)
        return
      }
      setFreshRecovery({...attempt,status:preview?.training===true&&native?'training':'ready',preview:preview??{kind:'unavailable'},
        voiceOutputExpired:Boolean(output&&!output.isAvailable())})
    }).catch(error=>{
      if(freshRecoveryAttempt.current===attempt&&protocolOwnerRef.current===owner&&draftMountedRef.current)
        setFreshRecovery({...attempt,status:'error',
          textConsentRequired:native&&options.textOnly===true&&error?.code==='MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',
          voiceError:native&&!options.textOnly?error?.code||'RECOVERY_UNAVAILABLE':null})
    }).finally(()=>{output?.cancel();if(freshRecoveryAttempt.current===attempt)freshRecoveryAttempt.current=null})
    return false
  }
  function nativeRecoveryReady(){
    return protocolOwnerReady&&greetingIdentity.status!=='loading'&&entryMemoryGrant?.status!=='loading'
  }
  async function confirmFreshSession(recoveryMode,trustedVoiceStart=false){
    const prepared=freshRecovery
    if(prepared?.status!=='ready'||prepared.owner!==protocolOwnerRef.current||freshRecoveryAttempt.current)return
    if(prepared.native){
      if(!prepared.preview.modes.includes(recoveryMode)||!nativeRecoveryReady())return
      // Use only the final, disclosed native voice choice as the activation
      // gesture. Active continuations first load their verified history.
      const startVoice=trustedVoiceStart===true&&prepared.preview.text===false&&
        (recoveryMode==='start'||recoveryMode==='restart'||(recoveryMode==='continue'&&prepared.preview.remainingSeconds===0))
      const select=()=>{
        const entered=enterCoachingFromGreeting(prepared.intent,{nativeRecovery:{...prepared.preview,mode:recoveryMode}})
        if(entered)setFreshRecovery(null)
        else if(prepared.owner===protocolOwnerRef.current&&draftMountedRef.current)
          setFreshRecovery(current=>current===prepared?{...current,status:'error',voiceError:null}:current)
        return entered
      }
      if(startVoice){
        let entered=false
        flushSync(()=>{entered=select()})
        if(entered===true)speechRef.current?.startSession?.()
      }else select()
      return
    }
    const voiceFirst=standardSessionVoiceFirst(prepared.id,conversationLang)
    const startVoice=trustedVoiceStart===true&&recoveryMode==='standard-voice'&&prepared.intent?.kind==='course'
    // A practice can only confirm a live voice start on a trusted tap.
    if(voiceFirst&&!startVoice)return
    const saved=!prepared.freshOrdinary&&!prepared.freshModule&&resumeList?.owner===prepared.owner?resumeList.items.find(item=>item.courseSessionId===prepared.id&&canResumeWithSelectedCoach(item)):null
    if(saved){await restorePrivateDraft(saved,null,startVoice&&voiceFirst);return}
    const output=startVoice?prepareStandardOutput(prepared.id,prepared.owner,prepared.scope):null
    if(voiceFirst&&startVoice&&!output){
      setFreshRecovery({...prepared,status:'error',standardVoiceUnavailable:true})
      return
    }
    freshRecoveryAttempt.current=prepared
    setFreshRecovery({...prepared,status:'confirming'})
    try{
      await directRecovery.current.confirm(prepared.scope)
      if(freshRecoveryAttempt.current!==prepared||protocolOwnerRef.current!==prepared.owner||!draftMountedRef.current)return
      if(startVoice&&!output?.isAvailable()){
        setFreshRecovery({...prepared,status:'ready',voiceOutputExpired:true})
        return
      }
      if(prepared.preview.kind==='unavailable'){
        setGreetingIdentity({status:'unavailable',owner:prepared.owner,name:''})
        setAllowOpeningPrior(false);setEntryMemoryGrant(null);setStagedMemory(null);setContextPaused(true)
      }
      if(enterCoachingFromGreeting(prepared.intent,{...prepared.options,confirmedFresh:true,output,recoveryProtocolId:prepared.scope.protocolId,courseTemplate:directRecovery.current.template(prepared.scope)})!==true)throw Error('RECOVERY_ENTRY_CHANGED')
      setFreshRecovery(null)
    }catch{
      if(freshRecoveryAttempt.current===prepared&&protocolOwnerRef.current===prepared.owner&&draftMountedRef.current)
        setFreshRecovery({...prepared,status:'error'})
    }finally{output?.cancel();if(freshRecoveryAttempt.current===prepared)freshRecoveryAttempt.current=null}
  }
  async function acceptRelaxIntent(intent){
    if(channelEntry)return false
    if(!draftMountedRef.current||greetingEntered.current||resumeInFlight.current||!protocolOwnerReady||
      intent?.accountId!==protocolOwnerRef.current||intent.personaId!==personaId||intent.locale!==conversationLang||
      intent.kind!=='anti-stress-mini'||intent.courseSessionId!==ANTI_STRESS_MINI_SESSION_ID||
      intent.scenarioVersion!==ANTI_STRESS_MINI_VERSION||intent.programType!=='therapy'||intent.durationSeconds!==ANTI_STRESS_MINI_SECONDS)return false
    if(miniEntry||miniPreparation.current||freshRecovery||freshRecoveryAttempt.current||speechRef.current?.hasLiveSession?.())return false
    const entry={accountId:intent.accountId,personaId,locale:conversationLang},controller=new AbortController()
    const attempt={entry,controller};miniPreparation.current=attempt;setMiniEntry(entry)
    const timeout=setTimeout(()=>controller.abort(),10000)
    try{
      const result=await appFetch('my-coach/anti-stress-mini',{action:'prepare',personaId,locale:conversationLang},'POST',
        {accountId:entry.accountId,signal:controller.signal})
      if(controller.signal.aborted||miniPreparation.current!==attempt||protocolOwnerRef.current!==entry.accountId||!draftMountedRef.current){
        if(miniPreparation.current===attempt&&draftMountedRef.current)setMiniEntry(null)
        return false
      }
      if(!miniLiveRecoveryMatches(result?.recovery,entry))throw Error('MINI_SESSION_UNAVAILABLE')
      setMiniEntry({...entry,initialRecovery:result.recovery})
      return 'pending'
    }catch{
      if(miniPreparation.current===attempt&&draftMountedRef.current)setMiniEntry(null)
      return 'unavailable'
    }finally{
      clearTimeout(timeout)
      if(miniPreparation.current===attempt)miniPreparation.current=null
    }
  }
  function acceptGreetingIntent(intent){
    if(channelEntry)return false
    const accountId=protocolOwnerRef.current
    if(!draftMountedRef.current||greetingEntered.current||resumeInFlight.current||!accountId||!protocolOwnerReady||
      intent?.accountId!==accountId||intent.personaId!==personaId||intent.courseRunId!==(courseRunId||null))return false
    const {courseSessionId:id,kind}=intent,privateProfile=kind==='profile'
    const expected=id===COACH_ACQUAINTANCE_ID?'acquaintance':entryKindFor(id,privateProfile)
    const boundCourse=clarityCourseId(clarityDay)||initialBusinessCourseId||goalTopic?.id
    if(typeof id!=='string'||!id||kind!==expected||(boundCourse&&id!==boundCourse)||
      (kind==='acquaintance'&&courseRunId))return false
    if(privateProfile&&(!profileV3Enabled||!coachProfileTrackForCourse(id)))return false
    if(kind==='acquaintance'&&intent.textOnly===true){
      if(intent.startVoice!==false||entryAccess?.quotaOwner!==false||entryAccess.accountId!==accountId)return false
      offerFreshSession(id,{intent,privateProfile:false,textOnly:true})
      return 'pending'
    }
    if(intent.standardVoiceTap===true&&intent.startVoice===true&&intent.autoEnterModule===true&&
       kind==='course'&&!intent.smartStartNew&&standardVoiceOffer&&standardScenarioTopic(id)){
      offerFreshSession(id,{intent,privateProfile},true)
      return 'pending'
    }
    const entered=offerFreshSession(id,{intent,privateProfile})
    return entered||'pending'
  }
  function enterCoachingFromGreeting(intent,{recoveryProtocolId=null,confirmedFresh=false,output=null,nativeRecovery=null,courseTemplate=null,writtenChatEngine=null}={}){
    if(!draftMountedRef.current||greetingEntered.current||resumeInFlight.current)return false
    if(greetingIdentity.status==='loading'||entryMemoryGrant?.status==='loading')return false
    const accountId=protocolOwnerRef.current
    if(!accountId||!protocolOwnerReady||intent?.accountId!==accountId||intent.personaId!==personaId)return false
    const {courseSessionId:id,kind}=intent
    if(scenarioModuleRequiresDedicatedRuntime(id)){setError(({ru:'Приватный голосовой запуск этой практики пока недоступен.',en:'Private live voice for this practice is not yet available.',es:'La voz privada para esta práctica aún no está disponible.'})[conversationLang]);return false}
    if(typeof id!=='string'||!id||intent.courseRunId!==(courseRunId||null))return false
    const boundCourseId=clarityCourseId(clarityDay)||initialBusinessCourseId||goalTopic?.id
    if(boundCourseId&&id!==boundCourseId)return false
    if(kind==='acquaintance'){
      if(id!==COACH_ACQUAINTANCE_ID||courseRunId)return false
      if(!nativeRecovery?.proof)return false
      greetingEntered.current=true
      autoSaveRef.current=false
      acquaintanceEncounterRef.current=null;acquaintanceSnapshotRef.current=null;acquaintanceTextOperation.current=null
      const restoreId=nativeRecovery.mode==='continue'&&nativeRecovery.remainingSeconds>0?nativeRecovery.encounterId:null
      const select=()=>{
        setAcquaintanceSnapshot(null);setAcquaintanceLoading(Boolean(restoreId&&!nativeRecovery.text));setDraft('')
        turnsRef.current=[];setTurns([]);setTraversal(null)
        setAutoSaveEnabled(false);setAcquaintanceError('');setAcquaintanceResult(null)
        setAcquaintanceDeadline(null);setAcquaintanceRemaining(COACH_ACQUAINTANCE_TARGET_SECONDS)
        setFreePilotAccount(null);setFreePilotPreview(null)
        setAcquaintanceEntry({accountId,operationId:crypto.randomUUID(),recoveryProof:nativeRecovery.proof,recoveryMode:nativeRecovery.mode,text:nativeRecovery.text,publicQuestionVoiceAvailable:nativeRecovery.publicQuestionVoiceAvailable===true,restoreId,
          template:restoreId?nativeRecovery.continueTemplate:nativeRecovery.startTemplate})
        setSelectedCourseId(INTRODUCTORY_COACH_SESSION_ID);setSelectedGoal('');setSessionPin({locale:conversationLang})
        setMethodSession(null);setGreetingAccepted(true)
      }
      select()
      return true
    }
    if(draftRecovery?.owner===accountId)return false
    const privateProfile=kind==='profile'
    if(id===COACH_ACQUAINTANCE_ID||kind!==entryKindFor(id,privateProfile))return false
    if(writtenChatEntry&&(!confirmedFresh||id!==INTRODUCTORY_COACH_SESSION_ID||privateProfile||!['gemini_free','gemini_paid'].includes(writtenChatEngine)||geminiCapabilities[writtenChatEngine]!==true))return false
    if(privateProfile&&(!profileV3Enabled||!coachProfileTrackForCourse(id)))return false
    if(businessDaybookCoachSession(id)&&!businessRunId)return
    if(businessRunId){
      const binding=resumeList?.businessBinding
      if(privateProfile||resumeBusy||resumeError||!protocolOwnerRef.current||resumeList?.owner!==protocolOwnerRef.current||
         binding?.runId!==businessRunId||binding.courseSessionId!==id||resumeList.businessCompleted||resumeList.items.length||
         !isMyCoachProtocolId(binding.protocolId)||!confirmedFresh||recoveryProtocolId!==binding.protocolId)return
    }
    if(courseRunId&&(privateProfile||resumeBusy||resumeError||resumeList?.owner!==accountId||resumeList.cursor||resumeList.items.length!==0||!validBoundClarityStart(resumeList.boundStart,courseRunId,id)))return false
    const boundRelease=courseRunId?resumeList.boundStart.dialogueRelease??null:undefined
    const boundPin=businessRunId?{resume:true,scenarioVersion:resumeList.businessBinding.courseScenarioVersion}:boundRelease===null
      ?{resume:true,scenarioVersion:clarityPlaybackRelease(id,null)?.scenarioVersion??null,dialogueRelease:null}
      :{dialogueRelease:boundRelease}
    if(clarityCourseDay(id)){
      const prepared=!clarityDay&&!courseRunId?preparedGreetingClarity:null
      if(!clarityDay&&!courseRunId&&(prepared?.status!=='ready'||prepared.sessionId!==id)){
        setError(unavailableCourseText);return false
      }
      const entryTemplate=prepared?prepared.template:preflightTemplate
      const registryRequired=prepared?prepared.registryRequired:resumeList?.clarityRegistryRequired
      const selected=claritySessionTemplate(id,entryTemplate,boundRelease)
      if(!selected&&(entryTemplate||registryRequired!==false)||resumeBusy||resumeError||resumeList?.owner!==protocolOwnerRef.current){
        setError(unavailableCourseText);return false
      }
      boundPin.legacyClarity=!selected
      boundPin.template=selected
      boundPin.templateOwner=protocolOwnerRef.current
    }else if(courseTemplate){
      boundPin.template=courseTemplate
      boundPin.templateOwner=protocolOwnerRef.current
    }
    const nextContract=resolveEntry(id,privateProfile,boundPin)
    if(nextContract.kind==='course-unavailable'){setError(unavailableCourseText);return false}
    if(intent.smartStartNew===true){
      if(!confirmedFresh||!isMyCoachProtocolId(recoveryProtocolId)||!standardScenarioTopic(id)||courseTemplate?.sessionId!==id||
         activeCourseRunId||businessRunId||boundCourseId||protocolStartedRef.current||sessionClockStarted||turnsRef.current.length)return false
      // Only the presentation clocks reset. The new UUID binds its own
      // encrypted logical clock; no existing time ledger is modified.
      setActiveSessionSeconds(activeClockRef.current.restore(0))
      setContactElapsedSeconds(contactClockRef.current.restore(0))
    }
    greetingEntered.current=true
    // The exact next-day receipt was issued by the private server lookup.
    if(courseRunId)protocolIdRef.current=resumeList.boundStart.protocolId
    clarityTimeLimit.current=false
    setClarityHomeworkAccepted(false)
    // Mount Director, progress and provider controls with one registry pin.
    // Only an explicit fresh voice entry can start audio after the commit.
    const focus=id===INTRODUCTORY_COACH_SESSION_ID||privateProfile?'':coachCourseFocusLabel(id,conversationLang)
    const method=selectedMethod&&resolveCoachMethodId(personaId,selectedMethod)
    const locked=method&&protocolOwnerRef.current?{methodId:method,methodSessionId:crypto.randomUUID(),accountId:protocolOwnerRef.current}:null
    // Starting a session after the private-storage notice enables first-party archival only.
    const saveToAccount=Boolean(protocolOwnerRef.current)
    if(!confirmedFresh)directRecovery.current.reset()
    restoredMethod.current=null
    const allocatedProtocol=recoveryProtocolId
    if(allocatedProtocol)protocolIdRef.current=allocatedProtocol
    directRecoveryOrigin.current=allocatedProtocol?{protocolId:allocatedProtocol}:null
    autoSaveRef.current=saveToAccount
    flushSync(()=>{
      if(clarityCourseDay(id)||standardScenarioTopic(id)){engineManuallySelectedRef.current=true;setCoachEngine('gemini_live_free')}
      setAutoSaveEnabled(saveToAccount)
      setFreshPrivateProfile(privateProfile)
      if(privateProfile){
        engineManuallySelectedRef.current=true
        setCoachEngine('groq_stream');setGeminiLiveConsent(false);setGeminiConsent(false);setGeminiVoiceConsent(false)
        setAllowOpeningPrior(false);setStagedMemory(null);setContextPaused(true)
      }
      setMethodSession(privateProfile?null:locked)
      setSessionPin({...boundPin,locale:conversationLang,resume:boundPin.resume,scenarioVersion:nextContract.scenarioVersion,dialogueRelease:nextContract.dialogueRelease})
      setSelectedCourseId(id)
      setSelectedGoal(focus)
      setGreetingAccepted(true)
      if(writtenChatEntry){
        engineManuallySelectedRef.current=true
        setCoachEngine(writtenChatEngine);setGeminiConsent(false);setGeminiLiveConsent(false);setGeminiVoiceConsent(false)
        setAllowOpeningPrior(false);setEntryMemoryGrant(null);setStagedMemory(null);setContextTopic('');setContextPaused(true)
        setViewExpanded(false)
      }else if(!privateProfile)setViewExpanded(!standardScenarioTopic(id))
    })
    if(privateProfile){toggleComposer();return true}
    // Clarity's first protocol is allocated by the authenticated relay. A
    // local UUID (even for a returning client) would reject its first ACK.
    if(!clarityCourseDay(id)&&saveToAccount&&greetingIdentity.hasPreviousProtocol&&!protocolIdRef.current)
      protocolIdRef.current=crypto.randomUUID()
    if(writtenChatEntry){toggleComposer();return true}
    if(output&&confirmedFresh&&standardScenarioTopic(id)&&courseTemplate?.sessionId===id)
      startFreshVoiceRef.current?.(id,true,output)
    else if(intent.startVoice===true&&!confirmedFresh)startFreshVoiceRef.current?.(id,intent.liveConsent===true)
    return true
  }
  const motionPhase=trainingEntry?(trainingView?.busy===true?(trainingView.playbackPhase==='speaking'?'speaking':'thinking'):'idle'):
    paused||voiceState.phase==='paused'?'idle':voiceState.phase==='speaking'?'speaking':
    voiceState.phase==='listening'?'listening':
    (voiceState.phase==='thinking'||busy)?'thinking':!introComplete?'greeting':'idle'
  // The visual director observes real speech ownership and the current turn only.
  // Existing turn, microphone and playback handlers remain authoritative.
  const reactionLastTurn=activeTurns.at(-1)
  const reactionReplyText=streamingPreview||
    (!inFlightClientRef.current&&reactionLastTurn?.role==='assistant'&&!reactionLastTurn.interrupted?reactionLastTurn.content:(!introComplete?introduction:''))
  const reactionStage=!inFlightClientRef.current&&reactionLastTurn?.role==='assistant'&&!reactionLastTurn.interrupted?reactionLastTurn.stage||'':''
  const reactionClientText=motionPhase==='listening'?speechPreview:
    ['thinking','speaking'].includes(motionPhase)?
      (inFlightClientRef.current?.message||[...turns].reverse().find(turn=>turn.role==='user')?.content||''):''
  const reactionReplyScene=selectCoachVisualScene({phase:motionPhase,text:reactionReplyText,stage:reactionStage})
  // Training reactions are isolated from private turns, microphone state and
  // personal emotion decisions. The existing character media remains a mirror.
  const observedReactionIntent=trainingEntry?coachReactionIntent({
    phase:motionPhase,micActive:false,coachScene:selectCoachVisualScene({phase:motionPhase,text:'',stage:''}),
    turnKey:trainingView?.turns?.length||0,
  }):coachReactionIntent({
    phase:voiceState.phase==='loading'?'loading':motionPhase,micActive:reactionActivity.micActive,
    clientText:reactionClientText,coachText:reactionReplyText,coachScene:reactionReplyScene,stage:reactionStage,
    paused:paused||voicePaused,opening:!restoredDraft&&(!introComplete||(!turns.length&&!inFlightClientRef.current)),
    closing:reactionStage==='closing'||reactionStage==='farewell'||coachExplicitFarewell(reactionClientText),
    turnKey:turns.filter(turn=>turn.role==='user').length+(inFlightClientRef.current?1:0)
  })
  const reactionIntent=trainingEntry?observedReactionIntent:{...observedReactionIntent,
    ...(emotionRelease?{emotionDecision}:{}),
    ...(emotionRelease&&emotionSuspended?{kind:'hold',reason:'emotion-release-disabled'}:{})}
  const visualScene=reactionIntent.scene
  const portraitCaption=trainingEntry?(trainingView?.turns?.at(-1)?.role==='assistant'?trainingView.turns.at(-1).content:''):latestCoachText
  const speakerLabel=outputMuted?({ru:'Включить звук коуча',en:'Unmute coach audio',es:'Activar sonido del coach'})[lang]:({ru:'Выключить звук коуча',en:'Mute coach audio',es:'Silenciar al coach'})[lang]
  const hangupLabel=({ru:'Завершить диалог',en:'End conversation',es:'Finalizar conversación'})[lang]
  const videoViewLabel=viewExpanded?
    ({ru:'Свернуть портрет коуча',en:'Collapse coach portrait',es:'Contraer el retrato del coach'})[lang]:
    ({ru:'Развернуть портрет коуча',en:'Expand coach portrait',es:'Ampliar el retrato del coach'})[lang]
  const coachContextReview=<>
          <button type="button" disabled={contextSessionLoading||busy||Boolean(contextSession&&contextSession.expiresAt>Date.now())} onClick={async()=>{
            setContextSessionLoading(true)
            setContextSessionError(false)
            try{
              const {account:{id:accountId}}=await getCabinetBootstrap('portrait')
              const [session,plan]=await Promise.all([
                appFetch('coaching-context/session',{},'POST',{accountId}),
                appFetch('coaching-life-plan?locale='+lang,undefined,'GET',{accountId}),
              ])
              if(protocolOwnerRef.current!==accountId)return
              if(!greetingAccepted)void approveEntryMemory(false)
              setContextSession({...session,accountId,domains:plan.domains})
            }catch{setContextSessionError(true)}
            finally{setContextSessionLoading(false)}
          }}>
            {({en:'Review context for this conversation',ru:'Проверить контекст для этой беседы',
              es:'Revisar el contexto de esta conversación'})[lang]}
          </button>
          {contextSessionError&&<p role="status">
            {({en:'Session context is unavailable.',ru:'Контекст беседы недоступен.',
              es:'El contexto de la conversación no está disponible.'})[lang]}
          </p>}
          {contextSession?.expired&&<p role="status">
            {({en:'Session permission expired. Review again to share saved context.',ru:'Разрешение для беседы истекло. Повторите проверку, чтобы поделиться контекстом.',
              es:'El permiso de esta conversación venció. Revisa el contexto antes de compartirlo de nuevo.'})[lang]}
          </p>}
          {contextSession&&!contextSession.expired&&<MyCoachContext key={contextSession.sessionId}
            accountId={contextSession.accountId} locale={lang} domains={contextSession.domains}
            contextSessionToken={contextSession.token} onGrantChange={()=>{
              cancelPendingCoachTurn();setStagedMemory(null);setContextRevision(value=>value+1)
              if(!greetingAccepted)void approveEntryMemory(false)
            }}/>}
  </>
  // S00 stays a private, revision-bound admission gate. Show it beside the
  // existing session portrait instead of below discovery and unrelated drafts.
  const pendingStandardModule=!writtenChatEntry&&freshRecovery?.owner===protocolOwnerRef.current&&
    ['loading','confirming'].includes(freshRecovery?.status)?standardScenarioTopic(freshRecovery?.id):null
  const miniRecoveryVisible=Boolean(!channelEntry&&miniEntry?.initialRecovery&&miniEntry.accountId===protocolOwnerRef.current&&
    miniEntry.personaId===personaId&&miniEntry.locale===conversationLang)
  const entryRecoveryVisible=Boolean(!greetingAccepted&&!expressOpen&&protocolOwnerReady&&protocolOwnerRef.current&&
    (freshRecovery?.owner===protocolOwnerRef.current||draftRecovery?.owner===protocolOwnerRef.current||miniRecoveryVisible))
  const entryRecoveryPanel=entryRecoveryVisible&&!pendingStandardModule?<section className={styles.entryRecoveryPanel} data-coach-entry-recovery-panel aria-label={({ru:'Подготовка разговора',en:'Conversation setup',es:'Preparar la conversación'})[lang]}>
        {miniRecoveryVisible&&<AntiStressMiniLive key={[miniEntry.accountId,personaId,conversationLang].join('/')} {...miniEntry} outputMuted={outputMuted} onClose={()=>setMiniEntry(null)}/>}
        {freshRecovery?.owner===protocolOwnerRef.current&&<section ref={freshRecoveryRef} tabIndex={-1} data-coach-fresh-s00
          aria-label={({ru:'Контекст перед началом',en:'Context before starting',es:'Contexto antes de comenzar'})[lang]}>
          <p>{freshRecovery.native?ACQUAINTANCE_COPY.title[conversationLang]:coachCourseFocusLabel(freshRecovery.id,conversationLang)}</p>
          {['loading','confirming'].includes(freshRecovery.status)&&<p role="status">{({ru:'Проверяем контекст сессии…',en:'Checking your session context…',es:'Comprobando el contexto de tu sesión…'})[lang]}</p>}
          {freshRecovery.status==='training'&&freshRecovery.native&&<section data-coach-acquaintance-training>
            <strong>{({ru:'Тренировочная аудиосессия',en:'Training voice session',es:'Sesión de voz de entrenamiento'})[lang]} · Gemini Live Free</strong>
            <p>{({ru:'Вымышленный клиент. Тест не использует микрофон, личный профиль или историю.',en:'Fictional client. The test does not use your microphone, personal profile or history.',es:'Cliente ficticio. La prueba no usa tu micrófono, perfil personal ni historial.'})[lang]}</p>
            <AcquaintanceFreePilot key={'training:'+freshRecovery.owner+':'+personaId+':'+conversationLang}
              accountId={freshRecovery.owner} locale={conversationLang} personaId={personaId} muted={outputMuted} onPreview={setTrainingPreview}/>
            <button type="button" data-coach-acquaintance-training-text
              onClick={()=>offerFreshSession(freshRecovery.id,{...freshRecovery.options,textOnly:true})}>
              {({ru:'Выбрать текстовый режим',en:'Choose text mode',es:'Elegir modo de texto'})[lang]}
            </button>
            {trainingProgress&&<>
              <time role="timer">{Math.floor(trainingView.remaining/60)}:{String(trainingView.remaining%60).padStart(2,'0')}</time>
              <MyCoachSessionStateCard locale={conversationLang} contractKind="acquaintance" showLocalDraftNote={true}
                turns={trainingView.turns||[]} stageLabel={trainingContract.title} stagePosition={trainingProgress.position} scenarioFields={trainingProgress.fields}/>
            </>}
          </section>}
          {freshRecovery.status==='ready'&&freshRecovery.native&&<>
            {!freshRecovery.preview.text&&<p>{({ru:'Живое голосовое знакомство с ',en:'Live voice introduction with ',es:'Presentación por voz en directo con '})[lang]}{name}. {ACQUAINTANCE_LIVE_NOTICE[lang]}</p>}
            {!nativeRecoveryReady()&&<p role="status">{({ru:'Проверяем контекст сессии…',en:'Checking your session context…',es:'Comprobando el contexto de tu sesión…'})[lang]}</p>}
            {acquaintanceRecoveryChoices(freshRecovery.preview,conversationLang).choices.map(({id,label})=>
              <button key={id} type="button" disabled={!nativeRecoveryReady()} onClick={event=>void confirmFreshSession(id,event.nativeEvent?.isTrusted===true)}>{label}</button>)}
            {freshRecovery.preview.text?<p>{acquaintanceTextNotice}</p>:
              <button type="button" onClick={()=>offerFreshSession(freshRecovery.id,{...freshRecovery.options,textOnly:true})}>
                {({ru:'Выбрать текстовый режим',en:'Choose text mode',es:'Elegir modo de texto'})[lang]}
              </button>}
          </>}
          {freshRecovery.status==='ready'&&!freshRecovery.native&&<>
            {freshRecovery.options?.freshStandardVoice===true&&<p role="status">{({ru:'Предыдущий диалог сохранён. Можно начать новый голосовой диалог.',en:'The previous conversation is preserved. You can start a new voice session.',es:'La conversación anterior se conserva. Puedes iniciar una nueva sesión de voz.'})[lang]}</p>}
            {freshRecovery.voiceOutputExpired&&<p role="status">{({ru:'Аудио не успело запуститься. Нажмите «Начать голосом» ещё раз.',en:'Audio did not start in time. Select Start voice session again.',es:'El audio no se inició a tiempo. Selecciona iniciar por voz de nuevo.'})[lang]}</p>}
            <p>{privateCoachEntryText(freshRecovery.preview,conversationLang)||({ru:'Можно начать новую сессию.',en:'You can start a new session.',es:'Puedes comenzar una nueva sesión.'})[lang]}</p>
            {standardVoiceOffer&&standardScenarioTopic(freshRecovery.id)&&<>
              <p id="hh-standard-voice-disclosure">{standardVoiceDisclosure}</p>
              <button type="button" data-coach-standard-voice-start aria-describedby="hh-standard-voice-disclosure"
                onClick={event=>{if(event.nativeEvent.isTrusted)void confirmFreshSession('standard-voice',true)}}>
                {freshRecovery.options?.freshStandardVoice===true?
                  (conversationLang==='ru'?'Начать новую голосовую сессию':'Start a new voice session'):
                  ['unavailable','disabled'].includes(freshRecovery.preview.kind)?
                  (conversationLang==='ru'?'Начать голосом без истории':'Start voice without history'):
                  (conversationLang==='ru'?'Начать голосом':'Start voice session')}
              </button>
            </>}
            {standardSessionVoiceFirst(freshRecovery.id,conversationLang)?<>
              {!standardVoiceOffer&&<><p role="status">{standardEntryVoiceUnavailable}</p>
                <button type="button" onClick={()=>setEngineAttempt(attempt=>attempt+1)}>{lang==='ru'?'Проверить голосовой канал':'Check live voice again'}</button></>}
            </>:<button type="button" onClick={()=>void confirmFreshSession()}>{(['unavailable','disabled'].includes(freshRecovery.preview.kind)?
              {ru:'Начать без истории',en:'Start without history',es:'Comenzar sin historial'}:{ru:'Начать сессию',en:'Start session',es:'Comenzar sesión'})[lang]}</button>}
          </>}
          {freshRecovery.status==='error'&&<div role="alert">
            <p>{freshRecovery.standardVoiceDraftUnavailable?({ru:'Не удалось продолжить сохранённую сессию голосом. Она не открыта в текстовом режиме. Вернитесь к выбору сессий.',en:'The saved session cannot be continued by voice. It has not been opened as text. Return to session selection.',es:'No se pudo continuar la sesión guardada por voz. No se abrió como texto. Vuelve a elegir una sesión.'})[lang]:freshRecovery.standardVoiceUnavailable?standardEntryVoiceUnavailable:freshRecovery.textConsentRequired?<>{({ru:'Для знакомства в чате нужно разрешить сохранение разговора в личном кабинете.',en:'This introduction requires permission to save the chat in your private account.',es:'Para esta presentación necesitas permitir que se guarde el chat en tu cuenta privada.'})[lang]} <Link href={'/'+lang+'/app/profile'}>{ui.profile}</Link></>:freshRecovery.voiceError==='MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED'?acquaintanceConsentRequired:
              freshRecovery.voiceError?acquaintanceUnavailable:({ru:'Контекст изменился или недоступен.',en:'The context changed or is unavailable.',es:'El contexto cambió o no está disponible.'})[lang]}</p>
            {freshRecovery.standardVoiceUnavailable&&standardVoiceOffer&&<p role="status">{({ru:'Голосовая связь снова доступна.',en:'Live voice is available again.',es:'La voz en directo vuelve a estar disponible.'})[lang]}</p>}
            {freshRecovery.standardVoiceDraftUnavailable&&standardVoiceOffer&&standardScenarioTopic(freshRecovery.id)&&!courseRunId&&!businessRunId&&
              <button type="button" data-coach-new-standard-voice onClick={event=>{if(event.nativeEvent.isTrusted)offerFreshSession(freshRecovery.id,{freshStandardVoice:true,intent:{accountId:protocolOwnerRef.current,personaId,courseRunId:null,courseSessionId:freshRecovery.id,kind:'course',startVoice:true,autoEnterModule:false}})}}>
                {({ru:'Перейти к подготовке новой голосовой сессии',en:'Prepare a new voice session',es:'Preparar una nueva sesión de voz'})[lang]}
              </button>}
            {!freshRecovery.standardVoiceDraftUnavailable&&<button type="button" onClick={()=>retryFreshRecovery(freshRecovery)}>{(freshRecovery.standardVoiceUnavailable&&standardVoiceOffer?
              {ru:'К запуску голосом',en:'Continue to voice setup',es:'Continuar a la preparación de voz'}:
              {ru:'Проверить снова',en:'Check again',es:'Volver a comprobar'})[lang]}</button>}
            {freshRecovery.native&&freshRecovery.voiceError&&<button type="button" onClick={()=>offerFreshSession(freshRecovery.id,{...freshRecovery.options,textOnly:true})}>
              {({ru:'Выбрать текстовый режим',en:'Choose text mode',es:'Elegir modo de texto'})[lang]}
            </button>}
          </div>}
          <button type="button" disabled={freshRecovery.status==='confirming'} onClick={closeFreshRecovery}>{({ru:'К выбору сессий',en:'Back to sessions',es:'Volver a las sesiones'})[lang]}</button>
        </section>}
        {draftRecovery?.owner===protocolOwnerRef.current&&<section ref={draftRecoveryRef} tabIndex={-1} data-coach-draft-s00>
          <p>{coachCourseFocusLabel(draftRecovery.recovery.courseSessionId,conversationLang)}</p>
          <CoachRecoveryActions key={draftRecovery.recovery.proof} compact locale={conversationLang} disabled={resumeBusy} muted={outputMuted}
            salutation={recoverySalutation} previousCoachName={localCoachText(getCoachPersona(draftRecovery.recovery.previousCoach)?.name,conversationLang)}
            previousMeetingAt={draftRecovery.recovery.previousMeetingAt} secondsSincePreviousMeeting={draftRecovery.recovery.secondsSincePreviousMeeting}
            elapsedSeconds={draftRecovery.recovery.elapsedSeconds}
            remainingSeconds={draftRecovery.recovery.remainingSeconds}
            facts={draftRecovery.recovery.confirmed?.map(fact=>fact.label+': '+fact.quote)}
            pendingQuestion={draftRecovery.recovery.pendingQuestion}
            choices={draftRecovery.recovery.modes.map(id=>({id,label:({
              continue:{ru:'Продолжить',en:'Continue',es:'Continuar'},restart:{ru:'Начать заново',en:'Restart',es:'Empezar de nuevo'},
            })[id][lang]}))} onChoose={id=>void restorePrivateDraft(draftRecovery.item,id)}/>
          <button type="button" disabled={resumeBusy} onClick={()=>setDraftRecovery(null)}>{({ru:'К выбору сессий',en:'Back to sessions',es:'Volver a las sesiones'})[lang]}</button>
        </section>}
  </section>:null
  const tarotInteraction=standardScenarioInteraction(selectedCourseId,'tarot-selection-v1')
  // Card browsing remains optional in an admitted call. Auto-open and
  // submit only at the actual fresh card question, not at the greeting,
  // generic introduction, or a saved question from another attempt.
  const nativeTarotPresentation=Boolean(tarotInteraction&&(standardLiveTranscriptReview||standardModuleVoiceAdmitted&&liveVoiceSelected))
  const nativeTarotPicker=Boolean(nativeTarotPresentation&&standardLiveTranscriptReview&&geminiLiveConsent&&['listening','thinking','speaking'].includes(voiceState.phase)&&speechRef.current?.isConnected?.()===true)
  const tarotLiveScope={owner:protocolOwnerRef.current,protocol:protocolIdRef.current,coach:personaId,locale:conversationLang,course:selectedCourseId}
  const nativeTarotPrompt=voiceState.phase==='listening'&&!speechPreview&&!courseReviewInvalid
    ?currentTarotLivePrompt(tarotLivePromptRef.current,tarotLiveScope,turns):null
  const tarotAvailable=Boolean(protocolOwnerReady&&protocolOwnerRef.current&&greetingAccepted&&(nativeTarotPresentation?nativeTarotPicker:openingProgress.completed)&&!openingProgress.declined&&(selectedCourseId===INTRODUCTORY_COACH_SESSION_ID||Boolean(tarotInteraction))&&!courseUnavailable&&!acquaintanceEntry&&(!privateTextOnly||standardModuleVoiceAdmitted&&geminiLiveConsent&&liveVoiceReady)&&!resumePending&&!entryRecoveryVisible&&!paused&&!voicePaused&&!protocolOpen&&!protocolSaved&&!protocolSaving&&!earlyExit&&!ratingOpen&&!courseGateRequired&&!courseGate&&!courseGateBusy&&!courseGateAttemptRef.current&&!freshPrivateProfile&&!freshProfileAwaiting&&!profileV3Active&&!profileV3Busy&&!profileV3Fault&&!nameCorrectionRef.current&&(!writtenChatEntry||writtenChannelReady))
  const tarotCanChoose=tarotAvailable&&!busy&&!authRequired
  const tarotCanInsert=tarotCanChoose&&(nativeTarotPresentation?Boolean(nativeTarotPrompt&&nativeTarotPicker):openingProgress.completed)&&!draft.trim()
  const insertTarotDraft=text=>{
    if(!tarotCanInsert||typeof text!=='string'||!text||text.length>1200)return false
    if(nativeTarotPresentation){
      // The picker submits only its literal versioned card selection, with
      // no copied private question/history and no hidden text fallback.
      const current=currentTarotLivePrompt(tarotLivePromptRef.current,{...tarotLiveScope,owner:protocolOwnerRef.current,protocol:protocolIdRef.current},turnsRef.current)
      if(!current||current!==nativeTarotPrompt||voicePauseRef.current||courseGateRef.current||courseGateAttemptRef.current||courseGateBusyRef.current)return false
      if(speechRef.current?.sendTarotSelection?.(text,current.turn.content)!==true){
        setPlaybackNotice(({ru:'Дождитесь окончания реплики или завершите свой ответ, затем отправьте карты.',en:'Wait for the current turn to finish, then send the cards.'})[conversationLang]||moduleVoiceNotice);return false
      }
      tarotLivePromptRef.current=null;setPlaybackNotice('');setError('');return true
    }
    setDraft(previous=>previous.trim()?previous:text);setError('');toggleComposer();return true
  }
  const tarotReading=selectedCourseId===TAROT_SESSION_ID
  const tarotQuestion=tarotReading&&!courseReviewInvalid?tarotQuestionForPicker(courseRows,turns,openingEnd):''
  const tarotGatePrompt=courseGate?.step.prompt
  const tarotGuide=tarotReading&&!courseReviewInvalid&&!courseResumeRequired&&!paused&&!courseGate?.step.paused
    ?tarotGateReading(courseRows,tarotGatePrompt,conversationLang):null
  const tarotGateAvailable=Boolean(tarotInteraction&&protocolOwnerReady&&protocolOwnerRef.current&&!courseUnavailable&&!gateConflict&&!paused&&!courseResumeRequired&&!courseGateBusy&&!courseGateError&&courseGateEnabled&&courseGate&&!courseGate.step.paused&&!courseGateAttemptRef.current&&tarotGatePrompt?.kind==='answer'&&tarotGatePrompt.fieldId===tarotInteraction.fieldId)
  const insertTarotCheckpoint=text=>{
    if(!tarotGateAvailable||courseGateAnswer.trim()||typeof text!=='string'||!text||text.length>900||courseGateRef.current?.step.prompt?.id!==tarotGatePrompt.id)return false
    setCourseGateAnswer(previous=>previous.trim()?previous:text);return true
  }
  const voiceControl=writtenChatEntry?<span data-coach-written-channel>{({ru:'Текстовый чат',en:'Written chat',es:'Chat escrito'})[lang]}</span>:acquaintancePlayback&&!acquaintanceResult?<AcquaintanceQuestionVoice key={acquaintanceEntry.operationId+':'+personaId+':'+conversationLang} ref={speechRef}
            accountId={acquaintanceEntry.accountId} locale={conversationLang} available={false} archive={archivedGreeting} playLabel={acquaintancePlayLabel}
            muted={outputMuted} disabled={!liveVoiceReady||pilotView?.busy} className={styles.keyboardControl}
            voiceDeadline={acquaintanceDeadline===null?null:acquaintanceDeadline-35000}
            isOwner={()=>protocolOwnerRef.current===acquaintanceEntry.accountId} snapshot={()=>acquaintanceSnapshotRef.current}
            voiceRemaining={()=>Math.max(0,(acquaintanceVoiceEnd.current??0)-performance.now())}
            startText={signal=>startAcquaintanceText({fromVoice:true,signal})} onPhase={setVoiceState}
          />:acquaintanceTextChoice?<span data-acquaintance-private-text>{({ru:'Текст',en:'Text',es:'Texto'})[lang]}</span>:
          privateTextOnly&&!privateResumeVoice?<span data-coach-private-text-resume>{({ru:'Текст',en:'Text',es:'Texto'})[lang]}</span>:canReplayCourseOpening?<div data-my-coach-voice={voiceState.phase} data-coach-course-opening-replay>
            <button type="button" aria-label={hearOpening} title={hearOpening} disabled={outputMuted||replaying||busy||paused||protocolOpen}
              onClick={()=>replayCoachReply(coachSessionOpeningLine(personaId,conversationLang,'',openingScope),{freshOpening:true,archiveOnly:true})}>
              <Volume2 size={20} aria-hidden="true"/><span>{hearOpening}</span>
            </button>
          </div>:courseVoiceUnavailable?<span data-coach-course-text-only>{({ru:'Текст',en:'Text',es:'Texto'})[lang]}</span>:liveVoiceSelected&&liveVoiceReady?<MyCoachGeminiLive ref={speechRef} outputMuted={outputMuted} contextRevision={contextRevision}
            locale={conversationLang} personaId={personaId} settings={settings}
            courseSessionId={acquaintanceEntry?null:selectedCourseId} courseScenarioVersion={acquaintanceEntry?null:conversationalScenarioVersion} dialogueRelease={dialogueRelease}
            nativeAcquaintance={acquaintanceEntry?{prepare:prepareAcquaintanceSession,unavailable:acquaintanceUnavailable,
              onCommit:ack=>{void refreshAcquaintance(acquaintanceEntry,{expectedId:ack.encounterId}).catch(()=>{})},
              onClock:ack=>{
                if(protocolOwnerRef.current!==acquaintanceEntry.accountId)return
                void refreshAcquaintance(acquaintanceEntry,{expectedId:ack.encounterId,restore:ack.status!=='active'}).catch(()=>{})
                if(ack.status==='active')return
                setAcquaintanceResult(ack.encounterId)
                if(ack.status==='time_limit')setAcquaintanceRemaining(0)
                if(ack.status==='safety')setAcquaintanceError(({
                  en:'Coaching has ended. If you may be in immediate danger, contact local emergency services or a trusted person.',
                  ru:'Коучинг завершён. Если вам грозит непосредственная опасность, обратитесь в местную экстренную службу или к человеку, которому доверяете.',
                  es:'La sesión ha terminado. Si estás en peligro inmediato, contacta con los servicios de emergencia locales o con una persona de confianza.',
                })[lang])
                setAcquaintanceDeadline(null)
              },onClose:receipt=>{
                if(!receipt.terminalVerified&&receipt.reason!=='detached'&&protocolOwnerRef.current===acquaintanceEntry.accountId)setAcquaintanceError(acquaintanceUnavailable)
              }}:null}
            standardModuleLive={standardModuleVoiceAdmitted?(()=>{
              // Scope each terminal receipt to the exact entry object returned
              // for that relay, even if this descriptor is reused. A delayed
              // receipt cannot touch a replacement attempt or another view.
              const receipts=new WeakMap()
              const descriptorOwner=protocolOwnerRef.current,descriptorProtocol=protocolIdRef.current,descriptorOrigin=directRecoveryOrigin.current
              const current=attempt=>Boolean(attempt&&standardRelayAttemptRef.current===attempt&&draftMountedRef.current&&
                protocolOwnerRef.current===attempt.owner&&protocolIdRef.current===attempt.protocolId&&
                directRecoveryOrigin.current===attempt.origin&&standardRelayScopeRef.current?.personaId===personaId&&
                standardRelayScopeRef.current?.locale===conversationLang&&standardRelayScopeRef.current?.courseSessionId===selectedCourseId)
              return {mode:'standard',unavailable:moduleVoiceNotice,prepare:async signal=>{
                const origin=directRecoveryOrigin.current
                const scope={personaId,courseSessionId:selectedCourseId,courseScenarioVersion:sessionContract.scenarioVersion,protocolId:protocolIdRef.current,...(restoredDraft?origin:{})}
                const owner=protocolOwnerRef.current,templateVersion=sessionContract.template?.templateVersion
                if(restoredDraft&&(!restoredStandardVoice||!['continue','restart'].includes(scope.mode)||scope.draftId!==scope.protocolId))throw Error('COACH_RECOVERY_REQUIRED')
                if(signal.aborted||!owner||!scope.protocolId||!templateVersion||!draftMountedRef.current||
                  owner!==descriptorOwner||scope.protocolId!==descriptorProtocol||origin!==descriptorOrigin||
                  standardRelayScopeRef.current?.personaId!==personaId||standardRelayScopeRef.current?.locale!==conversationLang||
                  standardRelayScopeRef.current?.courseSessionId!==selectedCourseId)throw Error('COACH_RECOVERY_REQUIRED')
                const attempt={owner,protocolId:scope.protocolId,origin}
                standardRelayAttemptRef.current=attempt
                // Called only after a trusted voice action, with the explicit owner
                // recovery choice already committed. No archived text is sent.
                const h=restoredDraft?await directRecovery.current.headers(scope):await directRecovery.current.authorizedHeaders(scope)
                if(signal.aborted||!current(attempt))throw Error('COACH_RECOVERY_REQUIRED')
                const entry={type:'hh_standard_module_enter',accountId:owner,personaId,locale:conversationLang,courseSessionId:scope.courseSessionId,courseScenarioVersion:scope.courseScenarioVersion,templateVersion,protocolId:scope.protocolId,sessionId:h['X-HH-Coach-Session-ID'],recoveryProof:h['X-HH-Coach-Recovery'],adult:true,nonpersonalOnly:true,voiceConsent:true,trainingUseConsent:true,...(restoredDraft?{draftId:scope.draftId,recoveryMode:scope.mode}:{})}
                receipts.set(entry,attempt)
                return entry
              },onClose:(receipt,entry)=>{
                const attempt=receipts.get(entry)
                if(!current(attempt))return
                receipts.delete(entry)
                standardRelayAttemptRef.current=null
                const failure=standardVoiceNotice(receipt.reason,conversationLang)
                if(failure||!receipt.terminalVerified)setPlaybackNotice(failure||moduleVoiceNotice)
                void autoSaveQueueRef.current?.flush()
              }}
            })():null}
            clarityRelaySelection={clarityCourseActive&&(selectedClarityTemplate||legacyClarityAllowed)&&protocolOwnerReady&&(!restoredDraft||restoredRelay)?{accountId:protocolOwnerRef.current,personaId,day:clarityCourseDay(selectedCourseId),runId:activeCourseRunId||null,protocolId:protocolIdRef.current,...(selectedClarityTemplate?{expectedTemplateVersion:selectedClarityTemplate.templateVersion}:{}),minimumElapsedMs:relayClockRef.current?.elapsedMs||0}:null}
            onClarityRelayClock={acceptClarityRelayClock}
            methodSession={methodSession} prepareMethodSession={ensureCoachMethodSession}
            getRecoveryHeaders={scope=>directRecovery.current.headers({...scope,...directRecoveryOrigin.current})}
            voiceName={selectedGeminiVoice} elapsedSeconds={activeSessionSeconds} contactElapsedSeconds={contactElapsedSeconds}
            enabled={liveVoiceReady} canStart={acquaintanceEntry?liveVoiceReady:!courseUnavailable&&!gateConflict&&!visibleClarityBatch&&!nameCorrectionRef.current&&!courseGateRequired&&!busy&&!voiceStartHeld&&!coachProfileOpen&&!replaying&&liveVoiceReady}
            restoredConversation={restoredDraft&&(!traversal||activeTurns.length>0)}
            localRecoveryTurns={restoredDraft?[]:standardModule?[]:coachProviderHistory(turns.filter(row=>!row.privateGreetingPrefix))}
            privateGreetingText={!acquaintanceEntry&&!turns.length?privateSalutation:''}
            onPrivateGreeting={capturePrivateLiveSalutation}
            onPrivateRecallRequest={acquaintanceEntry?undefined:handlePrivateLiveRecall}
            onUnconfirmedInput={acquaintanceEntry?undefined:text=>setDraft(previous=>previous.trim()?previous:text)}
            onSessionStart={()=>{
              tarotLivePromptRef.current=null
              if(reviewVoiceStart){setResumePending(false);setPaused(false)}
              setLastSpeechReviewModel('');setGeminiLiveConsent(true);setSessionClockStarted(true);setIntroComplete(true)
            }}
            onVoiceStateChange={handleVoiceStateChange}
            onMicLevel={level=>{
              reactionActivity.observe(level)
              const wave=micWaveRef.current
              if(!wave)return
              const rms=Math.min(1,Math.max(0,Number(level)||0))
              // Display-only gain: do not modify STT/VAD or reaction activity.
              wave.style.setProperty('--coach-mic-level',String(Math.min(1,rms*3)))
              wave.dataset.voiceDetected=rms>0.025?'true':'false'
            }}
            onInputInterim={setSpeechPreview}
            speechReviewConsent={!acquaintanceEntry&&activeSpeechReviewConsent}
            speechReviewProvider={speechReviewProvider}
            speechReviewAll={activeOrdinaryReview}
            onSpeechReviewCandidate={(id,text,model)=>{
              const actualModel=model==='whisper-large-v3'||model==='whisper-large-v3-turbo'?model:''
              if(activeSpeechReviewConsent&&speechReviewProvider==='groq'&&text&&actualModel)setLastSpeechReviewModel(actualModel)
              setSpeechReviews(rows=>rows.map(row=>row.id===id?(row.observationOnly&&!activeOrdinaryReview?null:observeSpeechCandidate({...row,model:actualModel},text)):row).filter(Boolean))
            }}
            onInputFinal={(text,details)=>{
              tarotLivePromptRef.current=null
              if(acquaintanceEntry){appendLiveTranscript('user',text);return false}
              // Lifecycle drainage keeps the actual final caption without
              // restarting dialogue, granting consent or scheduling a provider.
              if(details?.boundaryOnly===true){appendLiveTranscript('user',text);return false}
              // A recognized explicit correction stops the current transport before
              // its next reply is accepted. Confirmation is a local text turn;
              // never mint another grant automatically or let a model save a name.
              const candidate=coachExplicitNameCorrection(text)||coachOpeningFirstNameCandidate({
                turns:turnsRef.current.slice(traversalStart),message:text,locale:conversationLang,personaId,...localOpeningScope})
              const guard={locale:conversationLang,message:text,turns:turnsRef.current}
              const recallRequested=handlePrivateLiveRecall(text)
              if(details?.source==='speech'&&!recallRequested&&!candidate&&shouldReviewSpeech(text,conversationLang,activeSpeechReviewConsent)&&
                !['ru','en','es'].some(locale=>coachingBrainSafety({...guard,locale})||coachingBrainBoundary({...guard,locale}))){
                // Save the original first. Its explicit uncertainty remains in
                // the draft; a later correction is a separate client annotation.
                if(!appendLiveTranscript('user',text,{recognitionUncertain:true}))return true
                const id=++speechReviewSerial.current
                if(!protocolIdRef.current)protocolIdRef.current=crypto.randomUUID()
                const amendmentId=crypto.randomUUID(),sessionId=protocolIdRef.current,afterTurnCount=turnsRef.current.length
                const dictionary=speechDictionaryRef.current
                const previous=archivedSpeechSuggestion({current:speechAmendmentsRef.current,turns:turnsRef.current,sessionId,raw:text,locale:conversationLang,archive:dictionary?.owner===protocolOwnerRef.current&&dictionary?.locale===conversationLang?dictionary.terms:[]})
                setSpeechReviews(rows=>[...rows,{id,amendmentId,sessionId,afterTurnCount,locale:conversationLang,provider:speechReviewProvider,raw:text,candidate:'',previous,edited:null,pending:details.reviewAvailable===true}])
                setSpeechPreview('')
                return {transcriptReview:id}
              }
              // The spoken question already reached the live provider. Capture
              // normally, without suppressing PCM or awaiting the archive.
              if(candidate&&!coachingBrainSafety(guard)&&!coachingBrainBoundary(guard)){
                if(!appendLiveTranscript('user',text))return true
                const question=coachNameCorrectionQuestion(candidate,conversationLang)
                const reply={role:'assistant',content:question,mode:'offline',stage:'opening',requestedSavedContext:true,locale:conversationLang,coachId:personaId,capturedAt:new Date().toISOString()}
                if(coachProtocolCanAppend(turnsRef.current,[reply])){
                  nameCorrectionRef.current={name:candidate}
                  const next=[...turnsRef.current,reply];turnsRef.current=next;setTurns(next);queuePrivateDraft(next)
                  setDraft('');setStreamingPreview('');setSpeechPreview('');toggleComposer()
                }
                return true
              }
              const captured=appendLiveTranscript('user',text)
              // A bound relay must not keep consuming time when the opening
              // was declined or the finalized transcript could not be retained.
              // Safety/boundary responses take precedence over this local guard.
              if(clarityCourseDay(selectedCourseId)||standardModuleVoiceAdmitted){
                if(!captured)return true
                const declined=coachOpeningProgress({turns:turnsRef.current.slice(traversalStart),locale:conversationLang,personaId:openingEvidencePersonaId,...localOpeningScope}).declined
                if(declined&&!coachingBrainSafety(guard)&&!coachingBrainBoundary(guard)){
                  setPaused(true);setStreamingPreview('');return true
                }
              }
              // Capture the issued question and finalized response before the relay can
              // consume its next output. The owner resumes voice explicitly after review.
              if(captured&&!recallRequested&&!candidate&&
                !coachingBrainSafety(guard)&&!coachingBrainBoundary(guard)&&offerClarityBatch(turnsRef.current)){
                setStreamingPreview('');return true
              }
              // Current client corrections/topic changes outrank all old memory.
              if(!recallRequested&&['correction','topic_shift'].includes(
                understandCoachingTurn({locale:conversationLang,message:text}).act)){
                setContextTopic('')
                setContextAssessments(false)
                setContextPaused(true)
              }
              if(captured&&!recallRequested&&courseGateOpeningAfter(turnsRef.current,conversationLang)){
                const guard={locale:conversationLang,message:text,turns:turnsRef.current.filter(row=>row.role==='user')}
                if(coachingBrainSafety(guard)||coachingBrainBoundary(guard))return false
                const handoff={role:'assistant',content:courseGateHandoffText(conversationLang),mode:'offline',locale:conversationLang}
                if(!coachProtocolCanAppend(turnsRef.current,[handoff]))return false
                const next=[...turnsRef.current,handoff];turnsRef.current=next;setTurns(next);queuePrivateDraft(next)
                setStreamingPreview('');return true // transport stops before accepting this model response
              }
              // Observe ordinary committed turns only after all existing safety,
              // recall, name and course handoff logic. No second message or
              // mutation of the original transcript/evidence.
              const sessionId=protocolIdRef.current
              if(captured&&sessionId&&observationBudgetRef.current.sessionId!==sessionId)observationBudgetRef.current={sessionId,count:0}
              if(captured&&sessionId&&canObserveOrdinarySpeech({enabled:activeOrdinaryReview,source:details?.source,reviewAvailable:details?.reviewAvailable,sensitive:Boolean(recallRequested||candidate),raw:text,count:observationBudgetRef.current.count})&&
                !['ru','en','es'].some(locale=>coachingBrainSafety({...guard,locale})||coachingBrainBoundary({...guard,locale}))){
                observationBudgetRef.current.count++
                const id=++speechReviewSerial.current
                setSpeechReviews(rows=>[...rows,{id,amendmentId:crypto.randomUUID(),sessionId,afterTurnCount:turnsRef.current.length,locale:conversationLang,provider:'groq',raw:text,candidate:'',previous:'',edited:null,pending:true,observationOnly:true}])
                return {transcriptReview:id,observationOnly:true}
              }
              return false
            }}
            onOutputInterim={setStreamingPreview}
            onOutputFinal={(text,details)=>{
              const captured=appendLiveTranscript('assistant',text,{interrupted:details?.interrupted===true,requestedSavedContext:details?.requestedSavedContext===true})
              tarotLivePromptRef.current=captured&&standardModuleVoiceAdmitted&&liveVoiceSelected&&selectedCourseId===TAROT_SESSION_ID
                ?captureTarotLivePrompt(turnsRef.current.at(-1),courseSchema?.checkpoints.find(row=>row.id===TAROT_SELECTION_FIELD_ID),{owner:protocolOwnerRef.current,protocol:protocolIdRef.current,coach:personaId,locale:conversationLang,course:selectedCourseId}):null
              return captured
            }}
            onInterrupted={()=>{tarotLivePromptRef.current=null;setStreamingPreview('');setPlaybackNotice('')}}
            onDirectorProgress={setLiveDirectorProgress}
            onEmotionProgress={applyEmotionResponse}
            onNotice={setPlaybackNotice}
          />:standardModuleVoiceUnavailable?<button type="button" className={styles.keyboardControl} data-coach-standard-live-retry disabled={busy||protocolOpen} onClick={()=>setEngineAttempt(attempt=>attempt+1)}>{({ru:"Проверить голосовую связь",en:"Retry live voice",es:"Volver a comprobar la voz"})[lang]}</button>:<span data-coach-free-live-unavailable role="status" aria-label={courseVoiceOffline}>{({ru:'Нет связи',en:'Offline',es:'Sin conexión'})[lang]}</span>
  const preparingModule=entryRecoveryVisible&&pendingStandardModule
  const callModule=!writtenChatEntry&&(greetingAccepted?standardModule:preparingModule)
  const legacyDionOptions=!callModule&&!writtenChatEntry&&liveVoiceSelected&&liveVoiceReady&&!entryRecoveryVisible&&!trainingEntry?dionCallVideoOptions(personaId):[]
  const legacyDionChoice=dionCallVideoChoice(legacyDionOptions,legacyDionVideoStyle)
  const moduleRemaining=Math.max(0,STANDARD_SCENARIO_SECONDS-Math.floor(greetingAccepted?activeSessionSeconds:0))
  const moduleTitle=callModule?coachCourseFocusLabel(callModule.id,conversationLang):''
  const moduleBusy=Boolean(protocolOpen||earlyExit||protocolSaving||courseGateBusy||busy)
  const moduleWait=({ru:'Подготовка сессии…',en:'Preparing session…',es:'Preparando sesión…'})[lang]
  const moduleText=({ru:'Текстовый чат',en:'Text chat',es:'Chat de texto'})[lang]
  const moduleIdle=({ru:'Начать голосом',en:'Start voice',es:'Iniciar voz'})[lang]
  const canSwipeModuleTranscript=Boolean(greetingAccepted&&!preparingModule&&!courseGateRequired&&!courseGate&&!paused&&!protocolOpen&&!earlyExit)
  const openModuleTranscript=()=>{
    if(!canSwipeModuleTranscript)return
    sessionRootRef.current?.querySelector('[data-coach-live-transcript]')?.scrollIntoView({block:'start'})
  }
  const openModuleChat=()=>{
    if(courseGateRequired||courseGate||paused||protocolOpen){
      sessionRootRef.current?.querySelector('[data-coach-progress-accordion]')?.scrollIntoView({block:'start'})
      return
    }
    toggleComposer()
  }
  const messageComposer=((acquaintanceText&&!acquaintanceResult)||(!acquaintanceEntry&&!courseGateRequired&&!courseGate&&!courseGateBusy&&!courseGateAttemptRef.current&&!paused&&!freshProfileAwaiting&&!profileV3Active&&!profileV3Busy&&!profileV3Fault)||(writtenChatEntry&&restoredWrittenChat&&resumePending))&&<form className={`${styles.composer} ${callStyles.composer}`} onSubmit={send} data-coach-chat-active-composer={writtenChatEntry?'true':undefined}>
          <label htmlFor="hh-my-coach-live-input">{t.field}</label>
          <button type="button" className={callStyles.moreButton} aria-controls="hh-coach-more-options" aria-expanded={moreOptionsOpen} aria-label={({ru:'Дополнительные настройки',en:'More options',es:'Más opciones'})[lang]} onClick={()=>{setMoreOptionsOpen(value=>!value);if(writtenChatEntry&&!moreOptionsOpen)requestAnimationFrame(()=>document.getElementById('hh-coach-more-options')?.scrollIntoView({block:'nearest'}))}}><Plus size={23} aria-hidden="true"/></button>
          <textarea ref={composerRef} id="hh-my-coach-live-input" data-coach-composer-field value={draft} maxLength={acquaintanceText?600:1200} rows={2}
            placeholder={t.placeholder} disabled={busy||authRequired||acquaintanceTextBusy}
            onChange={event=>{writtenSendRef.current=null;setDraft(event.target.value);setError('')}}/>
          {/* Keep Send in place during the mouse press, including the press generated by a tap. */}
          <button className={styles.send} type="submit"
            onMouseDown={event=>{if(event.button===0&&document.activeElement===composerRef.current)event.preventDefault()}}
            disabled={busy||resumePending||acquaintanceTextBusy||(acquaintanceText&&!acquaintanceSnapshot?.protocol?.currentQuestion?.questionId)||!draft.trim()||authRequired||(!writtenChatEntry&&selectedGeminiEngine&&!geminiEngineReady&&!liveVoiceSelected)}>
            <span>{busy?t.sending:t.send}</span><ArrowRight size={20} aria-hidden="true"/>
          </button>
        </form>
  return <section ref={sessionRootRef} className={`${styles.root} ${callStyles.rootV6}`} lang={lang} data-coach-dock-v6 data-coach-dialogue-active={sessionHasStarted?'true':'false'} data-my-coach-live-dialogue={personaId} data-coach-session-kind={acquaintanceEntry?'acquaintance':undefined} data-my-coach-immersive-session data-session-visual-v2 data-session-visual-v3 data-session-visual-v4 data-session-visual-v5 data-coach-view-expanded={viewExpanded?'true':'false'} data-coach-session-started={sessionClockStarted?'true':'false'} data-coach-prestart-profile={showCoachProfile?'true':'false'} data-coach-showcase={introComplete?'false':'true'}
    data-standard-call={callModule?.id||undefined}
    data-standard-module-entry={standardScenarioTopic(freshRecovery?.id)?'true':undefined}
    data-coach-greeting-stage={greetingAccepted?'session':'introduction'} data-coach-entry-recovery={entryRecoveryVisible?'true':undefined} data-coach-written-chat={writtenChatEntry?'true':undefined}>
    {writtenChatEntry?<header className={`${styles.sessionTopbar} ${styles.writtenChatTopbar}`} data-written-chat-header>
      <Link className={styles.writtenChatHeaderBack} href={'/'+lang+'/app/messages?section=chats'} onClick={navigateBackToCoaches} prefetch={false} aria-label={({ru:'К чатам',en:'Back to chats',es:'Volver a chats'})[lang]}><ArrowLeft size={20} aria-hidden="true"/></Link>
      <div className={styles.writtenChatIdentity}><CoachChatPortrait key={personaId} coachId={personaId}/><div><strong>{name}</strong><small>{({ru:'Мой коуч',en:'My Coach',es:'Mi coach'})[lang]}</small></div></div>
      <details className={styles.writtenChatHeaderMenu}><summary aria-label={({ru:'Настройки и архив чата',en:'Chat settings and archive',es:'Configuración y archivo del chat'})[lang]}>···</summary><div>
        {showCoachProfile&&<button type="button" className={styles.headerProfileControl} data-coach-profile-open onClick={openCoachProfile}>{ui.profile}</button>}
        <label className={styles.languageControl} data-coach-language-control title={captions.languageLabel+' · '+conversationLang.toUpperCase()}><Languages size={16} aria-hidden="true"/><select aria-label={captions.languageLabel} value={conversationLang} disabled={greetingAccepted||sessionHasStarted} onChange={event=>setSpeechLocale(event.target.value)}><option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option></select></label>
        {writtenCallHref&&<Link href={writtenCallHref} prefetch={false} onClick={navigateBackToCoaches} data-coach-switch-channel>{({ru:'Начать звонок',en:'Start a call',es:'Iniciar llamada'})[lang]}</Link>}
        {greetingAccepted&&<button type="button" onClick={openHangupMenu} disabled={Boolean(acquaintanceResult)||protocolOpen||Boolean(earlyExit)} data-coach-finish-with-protocol>{hangupLabel}</button>}
        {protocolOwnerReady&&<><CoachChatTelegram key={protocolOwnerRef.current+'/'+personaId} accountId={protocolOwnerRef.current} coachId={personaId} locale={lang} compact/>
        <CoachChatProtocolCards key={protocolOwnerRef.current+':'+personaId} accountId={protocolOwnerRef.current} coachId={personaId} locale={lang} revisionKey={protocolSaved?(protocolIdRef.current||'saved'):''} currentDraftId={greetingAccepted?(!protocolSaved?protocolIdRef.current:null):exactChannelDraftId}/></>}
      </div></details>
    </header>:<header className={styles.sessionTopbar}>
      <Link className={styles.sessionBrand} href={'/'+lang} {...browseProps} onClick={keepCoachTab?pauseForNavigation:navigateBackToCoaches} aria-label="Holistic House">
        <span className={styles.sessionBrandMark} aria-hidden="true">✿</span><span>Holistic House</span>
      </Link>
      <div className={styles.sessionTopbarActions}>
        {showCoachProfile&&<button type="button" className={styles.headerProfileControl} data-coach-profile-open
          onClick={openCoachProfile} aria-label={lang==='ru'?'Профиль коуча':lang==='es'?'Perfil del coach':'Coach profile'} title={ui.profile}>
          <UserRound size={18} aria-hidden="true"/><span>{ui.profile}</span>
        </button>}
        <label className={styles.languageControl}
          title={captions.languageLabel+' · '+conversationLang.toUpperCase()} data-coach-language-control>
          <Languages size={16} aria-hidden="true"/>
          <span className={styles.languageChoice}>
            <select aria-label={captions.languageLabel} value={conversationLang} disabled={greetingAccepted||sessionHasStarted}
              onChange={event=>setSpeechLocale(event.target.value)}>
              <option value="en">EN</option>
              <option value="ru">RU</option>
              <option value="es">ES</option>
            </select>
          </span>
        </label>
        <Link className={styles.chooseCoach} href={writtenChatEntry?'/'+lang+'/app/messages?section=chats':coachFeedBackHref(lang,goalCoachHref(clarityCoachHref('/'+lang+'/my-coach',clarityDay||clarityCourseDay(selectedCourseId),activeCourseRunId),selectedCourseId),feedOrigin,Boolean(showCoachProfile&&!entryRecoveryVisible&&!expressOpen&&!channelEntry&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!goalTopic&&!continueAcquaintance&&!restoredDraft))} data-coach-feed-back={feedOrigin&&(showCoachProfile&&!entryRecoveryVisible&&!expressOpen&&!channelEntry&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!goalTopic&&!continueAcquaintance&&!restoredDraft)?'true':undefined} onClick={navigateBackToCoaches} aria-label={{ru:'Назад',en:'Back',es:'Volver'}[lang]}>
          <ArrowLeft size={16} aria-hidden="true"/>
          <span className={styles.chooseCoachFull}>{{ru:'Назад',en:'Back',es:'Volver'}[lang]}</span>
          <span className={styles.chooseCoachShort} aria-hidden="true">{{ru:'Назад',en:'Back',es:'Volver'}[lang]}</span>
        </Link>
      </div>
    </header>}
    {!greetingAccepted&&businessRunId&&resumeList?.owner===protocolOwnerRef.current&&resumeList?.businessCompleted&&<Link href={'/'+lang+'/app/daybook/business?businessRunId='+encodeURIComponent(businessRunId)+'&week='+resumeList.businessBinding.lesson} prefetch={false}>{{en:'Open this lesson in your Business daybook',ru:'Открыть этот урок в бизнес-дневнике',es:'Abrir esta lección en tu diario de negocios'}[lang]}</Link>}
    {expressOpen&&<CoachExpressPanel key={personaId+'-'+conversationLang} personaId={personaId} locale={conversationLang} name={name} voiceName={selectedGeminiVoice} settings={settings} onClose={()=>setExpressOpen(false)}/>}
    {/* A fresh document is intentional: written chat and the portrait's course picker must not share pending client-router transitions. */}
    {!greetingAccepted&&!expressOpen&&!channelEntry&&!entryRecoveryVisible&&!clarityDay&&!courseRunId&&!businessRunId&&!goalTopic&&<a className={styles.chooseCoach} href={channelHref('written-chat')} data-coach-open-written-chat aria-label={({ru:'Чат с коучем',en:'Chat with coach',es:'Chat con el coach'})[lang]}><MessageCircle size={18} aria-hidden="true"/>{lang==='ru'?'Чат':'Chat'}</a>}
    {writtenChatEntry&&!greetingAccepted&&protocolOwnerReady&&<CoachChatHistory key={protocolOwnerRef.current+'/'+personaId} accountId={protocolOwnerRef.current} coachId={personaId} locale={lang} offerContinue={!exactChannelDraftId&&!entryRecoveryVisible} embeddedHeader onNavigate={navigateBackToCoaches}/>}
    {writtenChatEntry&&entryRecoveryPanel}
    {!greetingAccepted&&channelEntry&&!entryRecoveryVisible&&<section className={styles.entryRecoveryPanel} data-coach-channel-entry={channelEntry.kind}>
      <h2 hidden={writtenChatEntry&&protocolOwnerReady}>{name} · {writtenChatEntry?({ru:'Чат',en:'Chat',es:'Chat'})[lang]:({ru:'Звонок',en:'Call',es:'Llamada'})[lang]}</h2>
      {writtenChatEntry&&!exactChannelDraftId&&<CoachWrittenChatWelcome personaId={personaId} locale={conversationLang}/>}
      {!writtenChatEntry&&<p>{({ru:'Открытие страницы не отправляет историю внешнему AI и не запускает звонок.',en:'Opening this page does not send history to external AI or start a call.',es:'Abrir esta página no envía el historial a la IA externa ni inicia una llamada.'})[lang]}</p>}
      <div hidden={protocolOwnerReady}><MyCoachExpressStart locale={lang} className="" href={channelHref(channelEntry.kind,exactChannelDraftId)}>{({ru:'Войти в личный кабинет',en:'Sign in to your account',es:'Iniciar sesión'})[lang]}</MyCoachExpressStart></div>
      {!protocolOwnerReady?<button type="button" onClick={retryGreetingIdentity}>{({ru:'Проверить вход',en:'Check sign-in',es:'Comprobar sesión'})[lang]}</button>:exactChannelDraftId?<>
        {resumeError?<p role="alert">{({ru:'Не удалось проверить сохранённый чат.',en:'Could not check the saved chat.',es:'No se pudo verificar el chat guardado.'})[lang]}</p>:resumeBusy||resumeList?.owner!==protocolOwnerRef.current?<p role="status">{({ru:'Проверяем выбранную сессию…',en:'Checking selected session…',es:'Comprobando sesión…'})[lang]}</p>:resumeList.items.length===1?(writtenChatEntry?null:<button type="button" disabled={resumeBusy||greetingIdentity.status==='loading'} onClick={()=>void restorePrivateDraft(resumeList.items[0])}>{({ru:'Открыть сохранённую сессию',en:'Open saved session',es:'Abrir sesión guardada'})[lang]}</button>):<p role="status">{({ru:'Эта сессия недоступна для продолжения.',en:'This session is not available to continue.',es:'Esta sesión no está disponible para continuar.'})[lang]}</p>}
        {resumeError&&<button type="button" onClick={()=>void loadPrivateResume()}>{({ru:'Повторить проверку',en:'Check again',es:'Comprobar de nuevo'})[lang]}</button>}
        {writtenChatEntry&&<details className={styles.writtenChatOptions}><summary>{({ru:'Настройки чата',en:'Chat options',es:'Opciones del chat'})[lang]}</summary><p>{({ru:'Открытие чата не отправляет историю внешнему ИИ.',en:'Opening the chat does not send history to external AI.',es:'Abrir el chat no envía el historial a la IA externa.'})[lang]}</p><Link href={channelHref('written-chat')} prefetch={false}>{({ru:'Новая беседа',en:'New conversation',es:'Nueva conversación'})[lang]}</Link></details>}
      </>:<>
        <details ref={entryChatOptionsRef} className={styles.writtenChatOptions} open={!writtenChatEntry||undefined}><summary>{({ru:'Подключение чата и приватность',en:'Chat connection and privacy',es:'Conexión y privacidad del chat'})[lang]}</summary>
        {['gemini_free','gemini_paid'].map(engine=><button type="button" key={engine} data-coach-new-chat-engine={engine} disabled={greetingIdentity.status==='loading'||resumeBusy||!geminiCapabilities[engine]} onClick={()=>offerFreshSession(INTRODUCTORY_COACH_SESSION_ID,{writtenChatEngine:engine})}>{engine==='gemini_free'?({ru:'Новый чат · Gemini Free',en:'New chat · Gemini Free',es:'Nuevo chat · Gemini gratuito'})[lang]:({ru:'Новый приватный чат · Gemini Paid',en:'New private chat · Gemini Paid',es:'Nuevo chat privado · Gemini de pago'})[lang]}</button>)}
        <p>{geminiTextPrivacyDetails[lang].free} {({ru:'Для Free используйте только неперсональные примеры.',en:'Use nonpersonal examples only with Free.',es:'Usa solo ejemplos no personales con Free.'})[lang]}</p>
        {entryAccess?.failure&&<button type="button" onClick={retryEntryAccess}>{entryAccess.failure==='login'?({ru:'Проверить вход',en:'Check sign-in',es:'Comprobar sesión'})[lang]:({ru:'Проверить снова',en:'Check again',es:'Volver a comprobar'})[lang]}</button>}
        {!geminiCapabilities.gemini_free&&!geminiCapabilities.gemini_paid&&<p role="status">{({ru:'Gemini пока недоступен.',en:'Gemini is not available yet.',es:'Gemini no está disponible todavía.'})[lang]}</p>}
        </details>
      </>}
      {!writtenChatEntry&&<Link href={'/'+lang+'/app/messages?section=chats'} prefetch={false}>{({ru:'К чатам',en:'Back to Chats',es:'Volver a Chats'})[lang]}</Link>}
    </section>}
    {writtenChatEntry&&!greetingAccepted&&protocolOwnerReady&&<div className={styles.writtenChatFooter} data-coach-chat-footer="entry">
      <MyCoachWrittenChatAssist personaId={personaId} locale={conversationLang} opening={openingProgress} restoring={Boolean(exactChannelDraftId)}
        disabled={resumeBusy||entryRecoveryVisible} hasDraft={Boolean(draft.trim())}
        onSend={queueWrittenSend} callHref={writtenCallHref} onNavigate={navigateBackToCoaches}/>
      <form className={styles.writtenChatEntryComposer} data-coach-entry-composer onSubmit={event=>{event.preventDefault();queueWrittenSend(draft)}}>
        <textarea ref={entryChatInputRef} data-coach-entry-message value={draft} rows={1} maxLength={1200}
          aria-label={({ru:'Сообщение коучу',en:'Message to coach',es:'Mensaje al coach'})[lang]}
          placeholder={({ru:'Написать ',en:'Message ',es:'Escribir a '})[lang]+name+'…'}
          onChange={event=>{writtenSendRef.current=null;setDraft(event.target.value);setError('')}}/>
        <button type="submit" aria-label={({ru:'Продолжить чат',en:'Continue chat',es:'Continuar chat'})[lang]}
          disabled={!draft.trim()||resumeBusy||entryRecoveryVisible||greetingIdentity.status==='loading'||Boolean(exactChannelDraftId&&(resumeError||resumeList?.owner!==protocolOwnerRef.current||resumeList?.items?.length!==1))}><ArrowRight size={22} aria-hidden="true"/></button>
      </form>
      {entryRecoveryVisible&&<small role="status">{({ru:'Подтвердите продолжение выше. Набранный текст останется в поле.',en:'Confirm the setup above. Your typed message stays in the field.',es:'Confirma la preparación arriba. Tu mensaje se conserva en el campo.'})[lang]}</small>}
    </div>}
    {!greetingAccepted&&!expressOpen&&!channelEntry&&!(businessRunId&&resumeList?.owner===protocolOwnerRef.current&&resumeList?.businessCompleted)&&<MyCoachGreetingGate goalTopic={goalTopic} entryRecoveryVisible={entryRecoveryVisible}
      smartTextAvailable={geminiCapabilities.gemini_free===true&&freeWrittenChatAllowed}
      standardVoiceNotice={standardVoiceOffer?standardVoiceDisclosure:''}
      standardVoiceUnavailable={standardEntryVoiceUnavailable}
      onRetryStandardVoice={()=>{if(entryAccess?.allowed!==true)retryEntryAccess();else setEngineAttempt(attempt=>attempt+1)}}
      clarityLiveReady={geminiCapabilities.clarity_live_ready}
      nativePracticeAccess={entryAccess?.allowed??null} nativeFreeOwner={entryAccess?.quotaOwner??null} accessFailure={entryAccess?.failure} onRetryAccess={retryEntryAccess}
      clarityPreparation={preparedGreetingClarity} onPrepareClaritySession={(id,options)=>{void greetingClarityReader.current.prepare(id,options)}}
      personaId={personaId} locale={conversationLang} pageLocale={lang} onRestoreLocale={setSpeechLocale} name={name}
      onRetryGreetingIdentity={retryGreetingIdentity}
      methodId={visibleMethodId} onStart={acceptGreetingIntent} onRelaxStart={acceptRelaxIntent} expressAvailable={expressAvailable&&!clarityDay&&!courseRunId} onExpressStart={async({personaId:expressPersonaId})=>{
        const response=await fetch('/api/app/my-coach/express-token?personaId='+encodeURIComponent(expressPersonaId),{credentials:'same-origin',cache:'no-store'})
        if(!response.ok)return false
        const status=await response.json()
        if(status.used)return 'used'
        if(!status.available)return false
        setExpressOpen(true);return true
      }} entryPending={Boolean(miniEntry)||greetingIdentity.status==='loading'||entryMemoryGrant?.status==='loading'} accountSaving={protocolOwnerReady} accountId={protocolOwnerReady?protocolOwnerRef.current:null} clarityDay={clarityDay} courseRunId={courseRunId} initialBusinessCourseId={initialBusinessCourseId} businessRunId={businessRunId}
      selectedMethod={selectedMethod} onMethodSelect={setSelectedMethod}
      speechReviewControl={protocolOwnerReady&&liveVoiceSelected&&geminiCapabilities.speech_review_free===true&&<label data-coach-preplay-speech-review style={{display:'flex',alignItems:'flex-start',gap:8,fontSize:12,lineHeight:1.35,padding:'6px 0',overflowWrap:'anywhere'}}>
        <input type="checkbox" checked={activeSpeechReviewConsent&&speechReviewProvider==='groq'} onChange={event=>{setSpeechReviewProvider('groq');setSpeechReviewConsent(event.target.checked);if(!event.target.checked)setSpeechReviewAll(false)}} style={{flex:'none',width:18,height:18}}/>
        <span>{({ru:'Улучшенная расшифровка (Whisper): отправлять сомнительные фрагменты Groq. Необязательно.',en:'Enhanced transcription (Whisper): send suspect speech clips to Groq. Optional.',es:'Transcripción mejorada (Whisper): enviar fragmentos dudosos a Groq. Opcional.'})[lang]} <a href="https://groq.com/privacy-policy/" target="_blank" rel="noreferrer" style={{color:'inherit',textDecoration:'underline'}}>Groq</a></span>
      </label>}
      methodSelectionEnabled={protocolOwnerReady}
      privateProfileEnabled={protocolOwnerReady&&profileV3Enabled}
      draftCourses={resumeList?.owner===protocolOwnerRef.current?resumeList.items.map(item=>item.courseSessionId):[]}
      savedSessions={resumeList?.owner===protocolOwnerRef.current?resumeList.items:[]}
      smartStartHistory={protocolOwnerReady&&greetingIdentity.status==='ready'&&greetingIdentity.owner===protocolOwnerRef.current&&greetingIdentity.entryMemoryEnabled===true?greetingIdentity.smartStartHistory:null}
      resumeLookupReady={Boolean(resumeList&&resumeList.owner===protocolOwnerRef.current)} resumeBusy={resumeBusy} resumeError={resumeError}
      boundStart={resumeList?.owner===protocolOwnerRef.current?resumeList.boundStart:null}
      resumeCursor={resumeList?.owner===protocolOwnerRef.current?resumeList.cursor:null} onResumeSession={restorePrivateDraft} onReloadSessions={cursor=>loadPrivateResume(cursor||null)} canResume={canResumeWithSelectedCoach}
      resumeControl={protocolOwnerReady&&<div data-coach-resume-choices style={{padding:12}}>
        {shareSavedMemory&&greetingIdentity.entryMemoryEnabled&&<>
          <label>
            {({ru:'Тема для разрешённых записей',en:'Topic for approved items',es:'Tema para elementos autorizados'})[lang]}
            <select value={entryContextTopic} onChange={event=>{void approveEntryMemory(false);setEntryContextTopic(event.target.value)}}>
              <option value="">{({ru:'Только история сессий',en:'Session history only',es:'Solo historial de sesiones'})[lang]}</option>
              {coachContextTopicOptions.map(([key,en,ru,es])=><option key={key} value={key}>{{en,ru,es}[lang]}</option>)}
            </select>
          </label>
          {entryContextTopic&&<details>
            <summary>{({ru:'Проверить цели, результаты и фрагменты дневника',en:'Review goals, results and Daybook excerpts',es:'Revisar metas, resultados y fragmentos del diario'})[lang]}</summary>
            {coachContextReview}
          </details>}
          <label>
            <input type="checkbox" checked={['loading','ready'].includes(entryMemoryGrant?.status)}
              onChange={event=>void approveEntryMemory(event.target.checked)}/>
            {({ru:`Разрешить ${memoryProviderLabel} использовать проверенные итоги прошлых сессий в этой беседе, начиная с первого ответа.`,en:`Allow ${memoryProviderLabel} to use reviewed past-session results in this conversation, starting with its first reply.`,
                es:`Permitir que ${memoryProviderLabel} use resultados revisados anteriores en esta conversación desde su primera respuesta.`})[lang]}
          </label>
          {entryContextTopic&&<p>{({ru:'К первому ответу этого провайдера можно подключить только записи, которые вы отдельно разрешили для выбранной темы.',
            en:'Only items you individually approved for this topic can be sent to this provider before its first reply.',
            es:'Solo los elementos que autorizaste para este tema pueden enviarse a este proveedor antes de su primera respuesta.'})[lang]}</p>}
          {entryMemoryGrant?.status==='unavailable'&&<p role="status">
            {({ru:'Контекст недоступен. Можно продолжить без передачи истории.',en:'Context is unavailable. You can continue without sharing history.',
              es:'El contexto no está disponible. Puedes continuar sin compartir el historial.'})[lang]}
          </p>}
        </>}
        <button type="button" disabled={resumeBusy} onClick={()=>void loadPrivateResume()}>{({ru:'Продолжить сохранённую сессию',en:'Continue a saved session',es:'Continuar una sesión guardada'})[lang]}</button>
        {resumeBusy&&<p role="status">{({ru:'Проверяем сохранённые сессии…',en:'Checking saved sessions…',es:'Buscando sesiones guardadas…'})[lang]}</p>}
        {resumeList?.items.length>0&&<p>{({ru:'Сохранённая история остаётся приватной. Для доступной голосовой сессии потребуется новое явное нажатие Play.',en:'Saved history remains private. Available voice continuation requires a new explicit Play.',es:'El historial guardado sigue siendo privado. Para continuar por voz, pulsa Play de nuevo.'})[lang]}</p>}
        {resumeList?.owner===protocolOwnerRef.current&&resumeList.items.map(item=>{
          const previousCoach=localCoachText(getCoachPersona(item.activeCoachId||item.personaId)?.name,conversationLang)||item.personaId
          const title=coachCourseFocusLabel(item.courseSessionId,conversationLang),day=clarityCourseDay(item.courseSessionId)
          const duration=day?(Number.isInteger(item.clarityTime?.elapsedSeconds)?coachDraftMinuteLabel(item.clarityTime.elapsedSeconds,lang,Boolean(item.courseRunId)):timeUnverifiedText):coachDraftMinuteLabel(item.logicalTime?item.logicalTime.elapsedSeconds:item.durationSeconds,lang)
          const completedReview=day&&item.clarityTime?.status==='time_limit'&&item.clarityTime.elapsedSeconds===CLARITY_COURSE_SECONDS&&item.clarityTime.remainingSeconds===0
          const label=<><strong>{(completedReview?{ru:'Открыть итоги',en:'Open results',es:'Abrir resultados'}:{ru:'Продолжить сессию',en:'Continue session',es:'Continuar sesión'})[lang]} · <span data-clarity-resume-time={day?true:undefined}>{duration}</span>{!item.courseRunId&&' · '+protocolUi.turns+': '+item.turnCount}</strong><br/><small>{item.courseOrdinal?('#'+item.courseOrdinal+' · '):''}{title} · {previousCoach} · {new Date(item.updatedAt).toLocaleDateString(lang)}</small></>
          const direct=canResumeWithSelectedCoach(item)
          return direct?<button key={item.id} type="button" disabled={resumeBusy} data-coach-resume-minutes={day?item.clarityTime?.elapsedSeconds??'':item.durationSeconds??''} onClick={()=>void restorePrivateDraft(item)} style={{display:'block',marginTop:8,textAlign:'start'}}>{label}{!completedReview&&item.activeCoachId&&item.activeCoachId!==personaId&&<><br/><small>
              {({ru:'Продолжить с ',en:'Continue with ',es:'Continuar con '})[lang]}{name}
            </small></>}</button>:
            <Link key={item.id} href={goalCoachHref(clarityCoachHref(coachSessionHref(lang,item.personaId)||'/'+lang+'/my-coach',day,item.courseRunId),item.courseSessionId)} style={{display:'block',marginTop:8}}>{label}<br/><small>{({ru:'Открыть у прежнего коуча',en:'Open with previous coach',es:'Abrir con el coach anterior'})[lang]}</small></Link>
        })}
        {resumeList&&resumeList.items.length===0&&<p>{({ru:'На этой странице нет незавершённых сессий.',en:'No unfinished sessions on this page.',es:'No hay sesiones pendientes en esta página.'})[lang]}</p>}
        {resumeList?.cursor&&<button type="button" disabled={resumeBusy} onClick={()=>void loadPrivateResume(resumeList.cursor)}>{({ru:'Ранние сессии',en:'Earlier sessions',es:'Sesiones anteriores'})[lang]}</button>}
        {resumeError&&<p role="alert">{({ru:'Сессия изменилась или недоступна. Обновите список.',en:'Session changed or is unavailable. Refresh the list.',es:'La sesión cambió o no está disponible. Actualiza la lista.'})[lang]}</p>}
      </div>}
      />}
    {/* Keep Live mounted for Safari audio activation, but hide all legacy
        controls until the cinematic greeting is explicitly accepted. */}
    {callModule?<div className={nativeStyles.screen} data-standard-call-screen>
      <CoachCallPanel>
        <CoachCallPortrait locale={conversationLang} personaId={personaId} name={name} sessionName={moduleTitle}
          seconds={STANDARD_SCENARIO_SECONDS} unit={conversationLang==='ru'?'мин':'min'}
          expanded={moduleExpanded} setExpanded={setModuleExpanded} portraitVisible={modulePortrait} setPortraitVisible={setModulePortrait}
          onBack={preparingModule?closeFreshRecovery:()=>void leaveCoachSession(coachFeedBackHref(lang,goalCoachHref('/'+lang+'/my-coach',selectedCourseId),feedOrigin,false))}
          openNativeChat={openModuleChat} swipeTranscript={canSwipeModuleTranscript} onTranscriptSwipe={openModuleTranscript}
          pending={Boolean(preparingModule)} waveRef={micWaveRef}
          hangupDisabled={!preparingModule&&Boolean(protocolOpen||earlyExit)}
          onHangup={preparingModule?closeFreshRecovery:openHangupMenu} hangupLabel={hangupLabel}
          media={dionVideoStyle=>modulePortrait?<MyCoachMotionMedia personaId={personaId} phase={motionPhase} context="session" scene={visualScene} reactionIntent={reactionIntent} emotionRelease={emotionRelease} dionVideoStyle={dionVideoStyle}/>:
            <div className={nativeStyles.nativePortraitOff}><UserRound size={36}/></div>}
          picker={<NativeSessionTypePicker key={personaId+'|'+conversationLang+'|'+callModule.id} locale={conversationLang} personaId={personaId} currentName={moduleTitle}
            currentId={callModule.id} live={['listening','speaking'].includes(voiceState.phase)}
            badgeClass={nativeStyles.nativeHeroBadge} disabled={Boolean(preparingModule)||moduleBusy}
            onConfirm={row=>{if(row.href?.startsWith('/'+conversationLang+'/'))void leaveCoachSession(row.href)}}/>}
          timer={<time className={nativeStyles.nativePortraitStatus} role="timer">{restoredDraft&&sessionTimeUnknown?'—':Math.floor(moduleRemaining/60)+':'+String(moduleRemaining%60).padStart(2,'0')}</time>}
          microphone={preparingModule?<button type="button" disabled className={nativeStyles.nativeCallMic} aria-label={moduleWait}><LoaderCircle size={27}/></button>:voiceControl}
          status={(preparingModule||!liveVoiceReady||voiceState.phase==='idle')&&<p className={nativeStyles.nativeCallStatus} data-module-status role="status">{preparingModule?moduleWait:liveVoiceReady?moduleIdle:liveVoiceSelected?standardEntryVoiceUnavailable:moduleText}</p>}>
          {!preparingModule&&<div className={styles.moduleActions} data-coach-standard-module-controls>
            {showCaptions&&portraitCaption&&<span>{portraitCaption.slice(-160)}</span>}
            {standardModuleVoiceAdmitted&&!geminiLiveConsent&&voiceState.phase==='idle'&&<span id="hh-coach-voice-play-notice">{standardModuleConsentNotice}</span>}
            {standardModuleVoiceUnavailable&&!liveVoiceSelected&&<span role="status" data-coach-standard-voice-status>{moduleVoiceNotice}</span>}
            {standardHandoffFailed&&standardModuleVoiceAdmitted&&voiceState.phase==='idle'&&
              <span role="status" data-coach-standard-retry>{({ru:'Голос не запустился. Нажмите кнопку запуска аудио, чтобы повторить.',en:'Voice did not start. Tap the audio start button to retry.',es:'No se inició la voz. Pulsa el botón de audio para reintentar.'})[conversationLang]}</span>}
            <div>
              {greetingAccepted&&standardModule&&selectedCourseProtocol&&!courseUnavailable&&!gateConflict&&<button type="button" data-coach-standard-open-protocol onClick={()=>{
                  setViewExpanded(false)
                  window.requestAnimationFrame(()=>{
                    const panel=sessionRootRef.current?.querySelector('[data-coach-progress-accordion]')
                    if(panel){panel.open=true;panel.querySelector('summary')?.focus({preventScroll:true});panel.scrollIntoView({block:'start'})}
                  })
                }}>{({ru:'Протокол',en:'Protocol',es:'Protocolo'})[lang]}</button>}
              {tarotAvailable&&<button type="button" disabled={nativeTarotPicker?!tarotCanChoose:!tarotCanInsert} onClick={()=>{
                const launcher=sessionRootRef.current?.querySelector('[data-coach-tarot-entry][data-placement="meditation"],[data-coach-tarot-entry][data-placement="dock"]')
                if(launcher?.getAttribute('aria-expanded')==='false')launcher.click()
                window.requestAnimationFrame(()=>{
                  const panel=sessionRootRef.current?.querySelector('[data-coach-tarot-picker][data-placement="meditation"]:not([hidden])')
                  ;(panel||launcher)?.scrollIntoView({block:'start'})
                })
              }}>{({ru:'Карты',en:'Cards',es:'Cartas'})[lang]}</button>}
              <button type="button" aria-label={speakerLabel} aria-pressed={!outputMuted} disabled={protocolOpen} onClick={()=>setOutputMuted(value=>!value)}>{outputMuted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button>
            </div>
          </div>}
        </CoachCallPortrait>
      </CoachCallPanel>
    </div>:<div className={greetingAccepted?styles.sessionScroll:styles.sessionScrollAwaitingGreeting}
      data-coaching-session-scroll={greetingAccepted?'true':undefined} data-coach-entry-preview={entryRecoveryVisible?'true':undefined}
      style={writtenChatEntry||!greetingAccepted&&!entryRecoveryVisible?{display:'none'}:undefined}
      inert={!greetingAccepted} aria-hidden={!greetingAccepted}>
    {!writtenChatEntry&&<section className={styles.sessionHero} aria-label={name} data-voice-phase={trainingEntry?motionPhase:voiceState.phase}>
      <div className={styles.sessionPortrait} data-persona={personaId}
        data-coach-motion-video={['mira','max','sofia','alex','merlin','harry','genie'].includes(personaId)?'true':undefined}
        role="img" aria-label={name}>
        <MyCoachMotionMedia personaId={personaId} phase={motionPhase} context="session" scene={visualScene} reactionIntent={reactionIntent} emotionRelease={trainingEntry?null:emotionRelease} dionVideoStyle={legacyDionChoice?.style} />
      </div>
      <div className={styles.sessionHeroShade} aria-hidden="true"/>
      <button type="button" className={styles.heroViewToggle} data-coach-view-toggle
        aria-label={videoViewLabel} title={videoViewLabel} aria-pressed={viewExpanded}
        onClick={()=>{
          if(!viewExpanded)composerRef.current?.blur()
          setViewExpanded(value=>!value)
        }}>
        {viewExpanded?<Minimize2 size={21} aria-hidden="true"/>:<Maximize2 size={21} aria-hidden="true"/>}
      </button>
      {legacyDionChoice&&<DionCallVideoSelector locale={conversationLang} options={legacyDionOptions} selected={legacyDionChoice} onSelect={setLegacyDionVideoStyle} className={styles.heroDionVideoOptions}/>}
      <div className={styles.sessionHeroCopy}>
        <span className={styles.sessionHeroBadge}><Sparkles size={14} aria-hidden="true"/>{entryRecoveryVisible?({ru:'Подготовка разговора',en:'Conversation setup',es:'Preparar la conversación'})[lang]:acquaintanceEntry?sessionContract.title:standardModule?coachCourseFocusLabel(selectedCourseId,conversationLang):ui.mode}</span>
        <h1>{name}</h1>
        {acquaintanceEntry&&<time role="timer" data-coach-acquaintance-timer>{Math.floor(displayedRemaining/60)}:{String(displayedRemaining%60).padStart(2,'0')}</time>}
      </div>
      <div className={styles.sessionAvatar}>
        <CoachingAvatar locale={lang} avatarId={avatarVisuals[personaId]||'warm'} personaId={personaId} displayName={name}
          showPicker={false} size="large"
          phase={trainingEntry?motionPhase:voiceState.phase==='speaking'?'speaking':paused?'paused':busy?'thinking':voiceState.phase} beat={trainingEntry?null:voiceState.beat} scene={visualScene}/>
      </div>
      {!writtenChatEntry&&!entryRecoveryVisible&&!acquaintanceResult&&(acquaintancePlayback||!acquaintanceTextChoice)&&!replaying&&(liveVoiceSelected&&liveVoiceReady)&&((!introComplete&&['idle','loading'].includes(voiceState.phase))||voiceState.phase==='paused')&&
        <button type="button" className={styles.heroPlayControl}
          data-coach-hero-play aria-describedby="hh-coach-voice-play-notice" aria-label={acquaintancePlayback?acquaintancePlayLabel:voiceState.phase==='paused'?({ru:'Продолжить разговор',en:'Continue conversation',es:'Continuar conversación'})[lang]:lang==='ru'?'Начать голосовую сессию':lang==='es'?'Iniciar sesión de voz':'Start coaching session'}
          title={acquaintancePlayback?acquaintancePlayLabel:voiceState.phase==='paused'?({ru:'Продолжить разговор',en:'Continue conversation',es:'Continuar conversación'})[lang]:lang==='ru'?'Начать сессию':lang==='es'?'Iniciar sesión':'Start session'}
          disabled={(acquaintanceEntry&&!liveVoiceReady)||(acquaintancePlayback&&outputMuted)||voiceState.phase==='loading'||busy||voiceStartHeld||replaying||(!acquaintanceEntry&&selectedGeminiEngine&&!geminiEngineReady)}
          onClick={event=>{if(!standardModule||event.nativeEvent?.isTrusted===true)startSessionFromPortrait()}}>
          {voiceState.phase==='loading'?<LoaderCircle size={40} aria-hidden="true"/>:
            <Play size={42} fill="currentColor" aria-hidden="true"/>}
        </button>}
      {showCaptions&&(!trainingEntry||portraitCaption)&&<div className={styles.heroSubtitle} aria-hidden="true">
        <span className={styles.promptWave}><i/><i/><i/><i/><i/></span>
        <p>{portraitCaption.length>160?portraitCaption.slice(0,157).trimEnd()+'…':portraitCaption}</p>
      </div>}
    </section>}
    </div>}
    {!writtenChatEntry&&entryRecoveryPanel}
    <section className={`${styles.voiceWorkspace} ${callStyles.workspace}`} aria-label={ui.voice}>
      {!acquaintanceEntry&&sessionClockStarted&&sessionTimebox.offerWrapUp&&turns.length>0&&
        <div className={styles.sessionTimeboxNotice} role="status" data-coach-timebox-phase={sessionTimebox.phase}>
          <span>{sessionTimebox.targetReached?
            ({ru:'20 минут — можно подвести итог или продолжить.',en:'20 minutes — you can close gently or continue.',es:'20 minutos: puedes cerrar con calma o continuar.'}[lang]):
            ({ru:'Приближаемся к завершению мини-сессии.',en:'Approaching the close of our short session.',es:'Nos acercamos al cierre de la sesión breve.'}[lang])}</span>
          <button type="button" onClick={()=>{
            setDraft(previous=>previous.trim()?previous:({
              ru:'Давайте подведём итог: что я прояснил, что осталось открытым и какой шаг я сам готов выбрать?',
              en:'Can we reflect on what became clearer, what remains open, and any next step I might choose?',
              es:'¿Podemos resumir lo que aclaré, lo que queda abierto y qué paso quiero elegir yo?'
            }[lang]))
            toggleComposer()
          }}>{({ru:'Подвести итог',en:'Reflect & close',es:'Resumir y cerrar'}[lang])}</button>
        </div>}
      {!writtenChatEntry&&switchChannelId&&<Link href={channelHref('written-chat',switchChannelId)} prefetch={false} onClick={navigateBackToCoaches} data-coach-switch-channel>{writtenChatEntry?({ru:'Начать звонок',en:'Start a call',es:'Iniciar llamada'})[lang]:({ru:'Продолжить в чате',en:'Continue in chat',es:'Continuar en chat'})[lang]}</Link>}
      {tarotAvailable&&!writtenChatEntry&&<CoachTarotLauncher key={protocolOwnerRef.current+':'+personaId+':'+conversationLang+':'+(protocolIdRef.current||'new')} accountId={protocolOwnerRef.current} locale={conversationLang} reading={tarotReading} question={tarotQuestion} disabled={nativeTarotPicker?!tarotCanChoose:!tarotCanInsert} submitDisabled={!tarotCanInsert} placement={nativeTarotPresentation?'meditation':'dock'} purpose={nativeTarotPresentation?'checkpoint':'dialogue'} initialOpen={Boolean(nativeTarotPrompt&&nativeTarotPicker)} revealOnPick={nativeTarotPresentation} onDraft={insertTarotDraft}/>}
      {!writtenChatEntry&&!callModule&&<div className={`${styles.voiceControls} ${callStyles.dock}`} data-coach-inline-voice data-coach-call-dock>
        <div className={`${styles.voiceCenter} ${callStyles.center}`} data-voice-active={voiceState.phase!=='idle'?'true':undefined}>
          {voiceControl}
        </div>
        <div className={`${styles.microphoneWave} ${callStyles.wave}`} ref={micWaveRef} data-coach-live-wave
          data-mic-phase={voiceState.phase}
          aria-label={{ru:'Индикатор громкости микрофона',en:'Live microphone volume',es:'Volumen del micrófono'}[lang]}
          role="img">
          {['left','right'].map(side=><span key={side} className={`${styles.waveBars} ${callStyles.bars}`} data-coach-wave-side={side} aria-hidden="true">
            {microphoneWaveGains.slice(side==='left'?0:12,side==='left'?13:25).map((gain,index)=><i key={index}
              style={{'--wave-gain':String(gain)}}/>)}
          </span>)}
        </div>
        <button type="button" className={`${styles.keyboardControl} ${callStyles.video}`} data-coach-dock-video
          onClick={()=>{composerRef.current?.blur();setViewExpanded(value=>!value)}} aria-label={videoViewLabel} title={videoViewLabel} aria-pressed={viewExpanded}>
          <UserRound size={22} aria-hidden="true"/>
        </button>
        <button type="button" className={callStyles.speaker} data-coach-dock-speaker
          disabled={(acquaintanceText&&!acquaintancePlayback)||(privateTextOnly&&!privateResumeVoice)||protocolOpen} aria-pressed={!outputMuted} aria-label={speakerLabel} title={speakerLabel}
          onClick={()=>setOutputMuted(value=>!value)}>
          {outputMuted?<VolumeX size={24} aria-hidden="true"/>:<Volume2 size={24} aria-hidden="true"/>}
        </button>
        <button type="button" className={`${styles.endControl} ${callStyles.hangup}`} onClick={openHangupMenu} aria-label={hangupLabel} title={hangupLabel} disabled={Boolean(acquaintanceResult)||protocolOpen||Boolean(earlyExit)} data-coach-finish-with-protocol>
          <PhoneOff size={24} aria-hidden="true"/><span>{hangupLabel}</span>
        </button>
      </div>}

      {!callModule&&<p className={styles.voicePlayNotice} data-coach-voice-consent-one-play id="hh-coach-voice-play-notice"
        style={restoredDraft&&(privateResumeVoice||restoredRelay)&&voiceState.phase==='idle'?{order:-4}:undefined}>{acquaintanceEntry?(acquaintanceTextChoice?acquaintancePlaybackNotice:ACQUAINTANCE_LIVE_NOTICE[lang]):standardModuleVoiceAdmitted?standardModuleConsentNotice:courseVoiceUnavailable?courseVoiceOffline:restoredDraft&&liveVoiceSelected&&(privateResumeVoice||restoredRelay)?({
        en:'Play continues with Google Gemini Free. New speech and text may be used to train its models. Your saved transcript stays private.',
        ru:'Play продолжает разговор через Google Gemini Free. Google может использовать новые реплики и текст для обучения моделей. Сохранённая переписка остаётся приватной.',
        es:'Play continúa con Google Gemini Free. Google puede usar la voz y el texto nuevos para entrenar sus modelos. El historial guardado permanece privado.',
      })[lang]:privateResumeVoice?({
        en:'Play resumes this draft by voice. The browser’s speech provider or Groq Whisper may transcribe new microphone audio. Saved history stays in this private dialogue. Replies use a local device voice when available.',
        ru:'Play продолжает этот черновик голосом. Новые реплики может расшифровывать служба распознавания браузера или Groq Whisper. Сохранённая история остаётся в приватном диалоге. Для ответов используется локальный голос устройства, если он доступен.',
        es:'Play continúa este borrador por voz. El servicio de voz del navegador o Groq Whisper pueden transcribir el audio nuevo. El historial guardado permanece en este diálogo privado. Las respuestas usan una voz local si está disponible.',
      })[lang]:freshPrivateProfile?({ru:'Приватная текстовая сессия. Ответы не передаются внешнему ИИ. После знакомства выберите исследование профиля.',en:'Private text session. Answers are not sent to an external AI. Choose personal profile during the introduction.',es:'Sesión privada de texto. Las respuestas no se envían a una IA externa. Elige el perfil personal durante la introducción.'})[lang]:restoredDraft&&!restoredRelay?({ru:'Восстановлен приватный черновик. Продолжайте текстом без передачи истории внешнему ИИ; неясные сведения уточняются.',en:'Private draft restored. Continue in text without sharing history with an external AI; clarify uncertain details.',es:'Borrador privado restaurado. Continúa en texto sin compartir el historial con IA externa.'})[lang]:liveVoiceSelected?({
        ru:'Play отправляет голос и текст Google Gemini Free (возможно обучение моделей). Говорите в любой момент, чтобы перебить коуча.',
        en:'Play sends voice and transcripts to Google Gemini Free (may train models). Speak anytime to interrupt the coach.',
        es:'Play envía voz y texto a Google Gemini Free (puede entrenar modelos). Habla cuando quieras para interrumpir.',
      })[lang]:courseVoiceOffline}{!privateTextOnly&&!liveVoiceSelected&&lockedSessionVoice&&geminiCapabilities.gemini_tts_free===true&&' '+({ru:'Для сохранения тембра при Play озвучка ответов передаётся Gemini Free (данные могут использоваться для улучшения моделей). При недоступности выбранного голоса ответы остаются текстом.',en:'To preserve the coach voice, Play sends coach replies to Gemini Free TTS (data may improve models). If the approved voice is unavailable, replies stay in text.',es:'Para conservar la voz, Play envía las respuestas a Gemini Free (los datos pueden mejorar modelos). Si la voz aprobada no está disponible, las respuestas quedan en texto.'})[lang]}</p>}
      {acquaintanceEntry&&acquaintanceEntry.accountId===freePilotAccount&&protocolOwnerRef.current===freePilotAccount&&
        !acquaintanceSnapshot&&!acquaintanceLoading&&!acquaintanceTextBusy&&!acquaintanceResult&&voiceState.phase==='idle'&&
        <AcquaintanceFreePilot key={freePilotAccount+':'+personaId+':'+conversationLang}
          accountId={freePilotAccount} locale={conversationLang} personaId={personaId} muted={outputMuted} onPreview={setFreePilotPreview}/>}
      {acquaintanceEntry&&!acquaintanceText&&!acquaintanceLoading&&!acquaintanceResult&&['idle','paused'].includes(voiceState.phase)&&
        <button type="button" className={styles.keyboardControl} disabled={acquaintanceTextBusy||pilotView?.busy}
          onClick={()=>void startAcquaintanceText()}><Keyboard size={17} aria-hidden="true"/>{(acquaintanceSnapshot||acquaintanceEntry.restoreId?{en:'Continue in text',ru:'Продолжить текстом',es:'Continuar por texto'}:
            {en:'Start in text',ru:'Начать текстом',es:'Empezar por texto'})[lang]}</button>}
      {acquaintanceError&&<p className={styles.error} role="alert">{acquaintanceError} <Link href={'/'+lang+'/app/profile'}>{ui.profile}</Link></p>}
      {acquaintanceEntry&&acquaintanceEntry.accountId===protocolOwnerRef.current&&acquaintanceSnapshot&&
        !acquaintanceResult&&acquaintanceSnapshot.phase!=='ended'&&reviewableAcquaintanceFields.length>0&&
        <section><p>{{en:'Review these details in this session. You can choose what to share with your coaching profile at the end.',
          ru:'Уточните сведения в этой встрече. В конце вы сможете выбрать, что сохранить в профиле коучинга.',
          es:'Revisa los datos de esta sesión. Al final podrás elegir qué guardar en tu perfil de coaching.'}[conversationLang]}</p>
          <MyCoachCourseBatchReview key={JSON.stringify([acquaintanceEntry.accountId,acquaintanceSnapshot.id,reviewableAcquaintanceFields.map(f=>f.answerId)])}
            prompt={{fields:reviewableAcquaintanceFields}} allowQuestionByQuestion={false} locale={conversationLang} disabled={acquaintanceTextBusy||acquaintanceSnapshot.pending}
            onReview={(decision,choices)=>{if(decision==='confirm'||decision==='review')void reviewAcquaintanceFields(choices)}}/></section>}
      {acquaintanceResult&&acquaintanceEntry?.accountId===protocolOwnerRef.current&&
        <MyPageAcquaintanceReview key={acquaintanceResult} accountId={acquaintanceEntry.accountId} encounterId={acquaintanceResult} locale={lang}
          onReviewed={()=>{void refreshAcquaintance(acquaintanceEntry,{expectedId:acquaintanceResult,restore:true}).catch(()=>{})}}/>}
      {(autoSaveEnabled||autoSaveStatus==='discard_error')&&<p className={styles.voicePlayNotice} role="status" data-coach-autosave-status={draftDisplayStatus}>
        {({ru:{awaiting_course:'Пока черновик только в этой вкладке.',idle:'Автосохранение включено',pending:'Сохраняем черновик…',saved:'Черновик сохранён в профиле',error:'Не всё синхронизировано. Оставьте страницу открытой для повтора.',discard_error:'Не удалось удалить черновик.'},
          en:{awaiting_course:'Your draft is currently only in this tab.',idle:'Private autosave enabled',pending:'Saving draft…',saved:'Draft saved in your profile',error:'Not fully synced. Keep this page open to retry.',discard_error:'Could not discard the draft.'},
          es:{awaiting_course:'Por ahora, tu borrador está solo en esta pestaña.',idle:'Guardado privado activo',pending:'Guardando borrador…',saved:'Borrador guardado en tu perfil',error:'Sincronización incompleta. Mantén la página abierta.',discard_error:'No se pudo eliminar el borrador.'}})[lang][draftDisplayStatus]}
        {showDraftSave&&<> <button type="button" data-coach-save-draft disabled={draftDisplayStatus==='pending'} onClick={savePrivateDraftNow}
          style={{minHeight:44,padding:'6px 10px',border:0,borderRadius:12,background:'#076853',color:'#fff',fontSize:13,fontWeight:600}}>
          {(draftDisplayStatus==='error'?{ru:'Повторить сохранение',en:'Retry saving',es:'Reintentar guardado'}:
            {ru:'Сохранить черновик',en:'Save draft',es:'Guardar borrador'})[lang]}
        </button></>}
        {' '}<button type="button" onClick={discardPrivateDraft}>{({ru:'Отключить и удалить',en:'Stop and discard',es:'Detener y eliminar'})[lang]}</button>
      </p>}
      {restoredDraft&&restoredQuestion&&!turns.slice(restoredQuestion.from).some(row=>row.role==='user')&&!courseGate&&!profileV3&&<p className={styles.voicePlayNotice} data-coach-recovery-question>{restoredQuestion.text}</p>}
      {resumePending&&<section data-coach-resume-review style={{padding:12,display:'grid',gap:8}} aria-label={({ru:'Продолжение сессии',en:'Session continuation',es:'Continuación de sesión'})[lang]}>
        <strong>{({ru:'Восстановлен прежний протокол',en:'Previous protocol restored',es:'Protocolo anterior restaurado'})[lang]} · {sessionTimeUnknown?timeUnverifiedText:coachDraftMinuteLabel(Math.floor(activeSessionSeconds),lang,Boolean(clarityCourseActive&&activeCourseRunId))}</strong>
        <small>{({ru:'Таймер остановлен. Сначала сверим сохранённое.',en:'Timer paused. Review the saved information first.',es:'Temporizador en pausa. Revisa primero los datos guardados.'})[lang]}</small>
        {courseRows.filter(row=>row.status==='confirmed'&&row.quote).slice(-4).map(row=><div key={row.id}><b>{row.label}</b><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.quote}</p></div>)}
        {courseRows.some(row=>row.status==='confirmed'&&row.quote)||!confirmedClientTurns.length?null:<p>{({ru:'Последние слова клиента:',en:'Your last recorded words:',es:'Tus últimas palabras registradas:'})[lang]} {turns.filter(row=>row.role==='user').at(-1)?.content}</p>}
        {(courseGate?.step.prompt?.text||profileV3?.step.pending?.text)&&<p>{({ru:'Сохранённый незакрытый вопрос:',en:'Saved pending question:',es:'Pregunta pendiente guardada:'})[lang]} {courseGate?.step.prompt?.text||profileV3?.step.pending?.text}</p>}
        {clarityNextQuestion?<p>{clarityNextQuestion.text}</p>:!courseGate&&!profileV3&&detailPosition.rows.find(row=>row.active)&&<p>{({ru:'Следующий пункт для уточнения:',en:'Suggested next checkpoint:',es:'Siguiente punto sugerido:'})[lang]} {detailPosition.rows.find(row=>row.active).label}</p>}
        <button type="button" data-coach-resume-confirm onClick={beginRestoredConversation}>{({ru:'Продолжить сессию',en:'Continue session',es:'Continuar sesión'})[lang]}</button>
      </section>}
      {!writtenChatEntry&&sessionContract.kind==='free-method'&&!initialGoalCourseId&&!clarityDay&&!restoredDraft&&!sessionHasStarted&&<MyCoachCourseJourney locale={conversationLang}
        value={selectedCourseId} onSelect={id=>{
          if(protocolStartedRef.current)return
          if(clarityCourseDay(id)){
            window.location.assign(clarityCoachHref(coachSessionHref(lang,personaId,settings),clarityCourseDay(id)));return
          }
          const next=resolveEntry(id,false)
          if(next.kind!=='course-ready')return
          setSessionPin({locale:conversationLang,scenarioVersion:next.scenarioVersion,dialogueRelease:next.dialogueRelease})
          setSelectedCourseId(id)
          setSelectedGoal(coachCourseFocusLabel(id,conversationLang))
        }}/>}
      {courseUnavailable&&<p className={styles.error} role="alert">{unavailableCourseText}</p>}
      {sessionHasStarted&&courseReviewInvalid&&!courseUnavailable&&<p className={styles.error} role="status">{({ru:'Данные протокола не совпадают с этой сессией. Откройте сохранённую сессию снова.',en:'The protocol data does not match this session. Reopen the saved session.',es:'Los datos del protocolo no corresponden a esta sesión. Abre de nuevo la sesión guardada.'})[lang]}</p>}
      {(acquaintanceProgress||((greetingAccepted&&selectedCourseProtocol||sessionHasStarted)&&!courseUnavailable&&!gateConflict))&&<details className={styles.sessionProgress} data-coach-progress-accordion
        lang={conversationLang} data-coach-contract-kind={sessionContract.kind} data-coach-course-session-id={sessionContract.courseSessionId}
        data-coach-scenario-version={displayedContract.scenarioVersion} data-coach-dialogue-release={displayedContract.dialogueRelease}
        open={acquaintanceProgress?true:undefined}
        aria-label={ui.stageQuestion}
        data-coach-stage-index={acquaintanceProgress?acquaintanceStageIndex:visibleProgressStep}
        data-coach-stage-source={acquaintanceProgress?'acquaintance-protocol':selectedCourseProtocol?(courseGate?'saved-course-gate':'course-review-provisional'):progressMode==='opening'?'client-evidence-opening':progressMode==='profile'?'client-evidence-profile':progressMode==='profile-v3'?'saved-profile':progressValid?'director-client-evidence':'local-provisional'}
        title={stageProgressHelp[conversationLang]}>
        <summary className={styles.sessionProgressSummary}>
          <div className={styles.sessionProgressText} aria-live="polite">
            <strong>{acquaintanceProgress?ui.step+' '+acquaintanceStageIndex+' '+ui.of+' '+acquaintanceProgress.position.rows.length+' · '+acquaintanceProgress.position.rows[acquaintanceStageIndex-1]?.label:
              (visibleProgressStep>0?ui.step+' '+visibleProgressStep+' '+ui.of+' '+visibleProgressTotal+' · ':'')+visibleProgressName}</strong>
            <span>{acquaintanceProgress?sessionContract.title:visibleProgressDescription}</span>
          </div>
          <div className={styles.sessionProgressRuler} data-coach-progress-ruler>
          <SessionProgressRail className={styles.sessionProgressSegments} label={ui.stageQuestion} locale={lang}
            stages={acquaintanceProgress?.position.rows??stagePosition.rows}
            position={acquaintanceProgress?acquaintanceStageIndex:visibleProgressStep}
            description={acquaintanceProgress?.position.rows[acquaintanceStageIndex-1]?.label??visibleProgressDescription}/>
          {!acquaintanceProgress&&<div className={styles.sessionMinuteDots} data-coach-minute-ruler role="progressbar"
            aria-label={sessionTimeUnknown?timeUnverifiedText:({ru:'Активные минуты сессии',en:'Active session minutes',es:'Minutos activos de la sesión'})[conversationLang]}
            aria-valuetext={sessionTimeUnknown?timeUnverifiedText:undefined}
            aria-valuemin={0} aria-valuemax={minuteRuler.total} aria-valuenow={minuteRuler.completed}>
            {Array.from({length:minuteRuler.total},(_,index)=><i key={index} aria-hidden="true"
              data-coach-minute={index+1} data-elapsed={index<minuteRuler.completed?'true':'false'}/>)}
          </div>}
          </div>
          <ChevronDown className={styles.sessionProgressChevron} size={20} aria-hidden="true"/>
        </summary>
        {protocolOwnerReady&&<SessionProtocolHistory key={protocolOwnerRef.current+':'+personaId} accountId={protocolOwnerRef.current} coachId={personaId} locale={lang} currentId={protocolIdRef.current} collapsed/>}
        <MyCoachSessionStateCard locale={conversationLang} contractKind={sessionContract.kind} showLocalDraftNote={!autoSaveEnabled&&!protocolSaved&&autoSaveStatus!=='discard_error'} {...(acquaintanceProgress?{
          turns:displayedAcquaintance?.turns||[],stageLabel:sessionContract.title,stagePosition:acquaintanceProgress.position,
          scenarioFields:acquaintanceProgress.fields,
        }:{
          turns:protocolDisplayTurns,progress:progressValid?lastRecordedProgress:null,stageLabel:stageDescription,
          opening:openingProgress,profile:profileProgress,openingPosition,profilePosition,stagePosition:detailPosition,
          progressMode,stageGroups:stagePosition.rows,compactOpening:selectedCourseProtocol&&(Boolean(approvedClarity)||authoredGoalProtocol),
        })}/>
        {!acquaintanceProgress&&coreMode==='course'&&<MyCoachCourseProgress courseSessionId={selectedCourseId} turns={turns} review={effectiveCourseReview} locale={conversationLang} position={approvedClarity?.core||detailPosition} groups={stagePosition.rows.filter(row=>row.coreChildren.length>0).map(row=>({...row,children:row.coreChildren}))} provisional={plannedCourse}/>}
        {!acquaintanceProgress&&coreMode==='course'&&autoSaveEnabled&&protocolOwnerReady&&protocolIdRef.current&&<button type="button" data-coach-auto-archive aria-pressed={autoArchive?.id===protocolIdRef.current&&autoArchive?.owner===protocolOwnerRef.current} onClick={()=>{
          const id=protocolIdRef.current,owner=protocolOwnerRef.current
          if(!id||!owner)return
          setAutoArchive(previous=>previous?.id===id&&previous.owner===owner?null:{id,owner,courseSessionId:selectedCourseId,locale:conversationLang,scenarioVersion:courseScenarioVersion,dialogueRelease})
        }}>{autoArchive?.id===protocolIdRef.current&&autoArchive?.owner===protocolOwnerRef.current?({ru:'Автосохранение итогового протокола включено',en:'Automatic final protocol saving enabled',es:'Guardado automático del protocolo final activado'})[lang]:({ru:'Автоматически сохранить проверенный протокол при завершении',en:'Automatically save reviewed protocol on completion',es:'Guardar automáticamente el protocolo revisado al finalizar'})[lang]}</button>}
        {!acquaintanceProgress&&profileV3&&<p data-coach-profile-v3-progress style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{coachSavedProfileV3Text(profileV3.protocol,conversationLang)}</p>}
      </details>}
      {protocolOwnerReady&&process.env.NEXT_PUBLIC_HH_ANTI_STRESS_MEMORY_ENABLED==='true'&&<AntiStressMemoryPanel key={'shared-memory:'+protocolOwnerRef.current+':'+(protocolIdRef.current||'')} accountId={protocolOwnerRef.current} exclude={protocolIdRef.current} locale={conversationLang}/>}
      <MyCoachStagedMemoryControls key={memoryProvider} locale={conversationLang} provider={memoryProvider}
        invitationAccepted={openingProgress.checkmarks.invitation&&!openingProgress.declined}
        identityConfirmed={openingProgress.checkmarks.name&&openingProgress.checkmarks.continuity}
        focusConfirmed={openingProgress.checkmarks.focus}
        priorAllowed={allowOpeningPrior} onPriorAllowed={value=>{
          setAllowOpeningPrior(value)
          if(!value)cancelPendingCoachTurn()
        }}
        topicKey={contextTopic} onTopicKey={value=>{
          setContextTopic(value);setContextAssessments(false)
        }}
        assessmentsAllowed={contextAssessments} onAssessmentsAllowed={setContextAssessments}
        contextSessionToken={contextSession?.token}
        reviewedSessionActive={Boolean(contextSession&&!contextSession.expired)}
        contextAccountId={contextSession?.accountId} contextRevision={contextRevision}
        onReviewedFieldsWithdraw={cancelPendingCoachTurn}
        onMemoryChange={setStagedMemory}>
          {greetingAccepted&&coachContextReview}
      </MyCoachStagedMemoryControls>
      <details className={styles.voicePrivacyDetails}>
        <summary>{lang==='ru'?'Приватность голоса':lang==='es'?'Privacidad de voz':'Voice privacy'}</summary>
        <p>{acquaintanceEntry?(acquaintanceTextChoice?acquaintancePlaybackNotice:ACQUAINTANCE_LIVE_NOTICE[lang]):courseVoiceUnavailable?courseVoiceOffline:liveVoiceSelected?({
          ru:'Gemini Free Live передаёт живой микрофон и расшифровки Google; данные Free могут использоваться для улучшения моделей. Аудио не записывается на сайте.',
          en:'Gemini Free Live streams microphone audio and transcripts to Google; Free inputs may improve models. Holistic House does not record the audio.',
          es:'Gemini Free Live transmite el micrófono y transcripciones a Google. Los datos Free pueden mejorar modelos. No almacenamos audio.',
        })[lang]:courseVoiceOffline}</p>
      </details>
      {playbackNotice&&<p className={styles.playbackNotice} role="status">{playbackNotice}</p>}
      <div className={`${styles.conversationPanel} ${callStyles.conversation}`}>
      <section className={styles.liveTranscript} aria-label={captions.heading} data-coach-live-transcript>
        <div className={styles.transcriptHeading}><MessageCircle size={15} aria-hidden="true"/>
          <strong>{captions.heading}</strong>
          {voiceState.phase==='listening'&&<span role="status">{captions.listening}</span>}
        </div>
        <div className={`${styles.transcriptFeed} ${callStyles.feed}`} ref={transcriptRef} role="log" aria-live="polite" aria-relevant="additions">
          {!turns.length&&(!writtenChatEntry||!restoredDraft&&!exactChannelDraftId)&&<div className={styles.transcriptCoach}><strong>{name}</strong>{writtenChatEntry&&!restoredDraft&&!exactChannelDraftId?<CoachWrittenChatWelcome personaId={personaId} locale={conversationLang}/>:<p>{introduction}</p>}</div>}
          {greetingAccepted&&!writtenChatEntry&&privateEntry&&!entryRecall&&turns.length<=1&&<p data-coach-private-entry-context>{privateEntry}</p>}
          {writtenChatEntry&&greetingAccepted&&protocolOwnerReady&&<CoachChatHistory key={protocolOwnerRef.current+'/'+personaId} accountId={protocolOwnerRef.current} coachId={personaId} locale={lang} excludeId={protocolIdRef.current} compact onNavigate={navigateBackToCoaches}/>}
          {turns.map((turn,index)=><div key={index} ref={writtenChatEntry&&index===chatReceipt.index?chatReceipt.ref:undefined}
            className={turn.role==='user'?styles.transcriptUser:styles.transcriptCoach}>
            <strong>{turn.role==='user'?t.user:turnCoachName(turn)}
              {turn.role==='assistant'&&turn.inference?.model&&
                <span className={styles.responseSource} data-coach-answer-source={turn.inference.provider}>
                  {' · '}{turn.inference.provider==='groq'?'Groq':turn.inference.provider?.startsWith('gemini_')?'Gemini':'OpenRouter'} · {turn.inference.model}
                  {turn.inference.reasoningEffort?' · '+turn.inference.reasoningEffort:''}
                </span>}
              {turn.role==='assistant'&&turn.mode==='wisdom'&&
                <span className={styles.responseSource}> · {t.wisdom}</span>}
              {turn.role==='assistant'&&turn.mode==='offline'&&turn.stage!=='opening'&&
                <span className={styles.responseSource}> · {t.offline}</span>}
            </strong><p>{turn.content}</p>
            {turn.recognitionUncertain===true&&<small data-coach-speech-needs-review>{({ru:'Черновая расшифровка · требуется проверка',en:'Draft transcription · review required',es:'Transcripción provisional · requiere revisión'})[lang]}</small>}
          </div>)}
          {streamingPreview&&<div className={styles.transcriptCoach} data-coach-stream-preview aria-live="off">
            <strong>{name} · {{ru:'Черновик ответа',en:'Draft reply',es:'Borrador de respuesta'}[lang]}</strong>
            <p>{streamingPreview}</p>
          </div>}
          {speechPreview&&<div className={styles.transcriptInterim} aria-live="off">
            <strong>{t.user} · {captions.listening}</strong><p>{speechPreview}</p>
          </div>}
        {visibleSpeechReviews.length>0&&<section data-coach-visible-speech-review aria-label={({ru:'Уточнение речи',en:'Speech review',es:'Revisión de voz'})[lang]}>
          {visibleSpeechReviews.map(row=><div key={row.id} className={styles.transcriptUser} style={{padding:'8px',overflowWrap:'anywhere'}}>
            <small>{({ru:'Проверьте расшифровку',en:'Review transcription',es:'Revisa la transcripción'})[lang]}: {row.raw}</small>
            {row.pending&&<small> · {({ru:'Уточняется…',en:'Checking…',es:'Comprobando…'})[lang]}</small>}
            {row.candidate&&<p data-coach-unconfirmed-speech-candidate><strong>{({ru:'Уточнённый вариант (не подтверждён)',en:'Suggested transcription (unconfirmed)',es:'Transcripción sugerida (sin confirmar)'})[lang]}</strong><br/>{row.provider==='gemini'?'Gemini 3.5 Transcribe':row.model==='whisper-large-v3'?'Whisper Large V3':row.model==='whisper-large-v3-turbo'?'Whisper Large V3 Turbo':'Whisper'}: {row.candidate}</p>}
            {row.previous&&row.previous!==row.candidate&&<button type="button" onClick={()=>setSpeechReviews(rows=>rows.map(item=>item.id===row.id?{...item,edited:row.previous}:item))}>{({ru:'Прежнее исправление (не проверено по новому аудио)',en:'Previous correction (not verified against new audio)',es:'Corrección anterior (no verificada con el audio nuevo)'})[lang]}: {row.previous}</button>}
            <textarea rows={2} maxLength={1200} aria-label={({ru:'Правильный текст',en:'Correct transcription',es:'Texto correcto'})[lang]} value={row.edited??row.candidate} onChange={event=>{const text=event.target.value;setSpeechReviews(rows=>rows.map(item=>item.id===row.id?{...item,edited:text}:item))}}/>
            <button type="button" disabled={row.pending||!(row.edited??row.candidate).trim()||!turns.length||protocolSaving||protocolSaved||protocolSaveLocked||Boolean(courseGate)} onClick={()=>confirmSpeechAmendment(row)}>{({ru:'Подтвердить для протокола',en:'Confirm for transcript',es:'Confirmar para la transcripción'})[lang]}</button>
            {!row.observationOnly&&<button type="button" disabled={Boolean(draft.trim())||busy||row.pending} onClick={()=>{if(draft.trim())return;setDraft(row.edited??(row.candidate||row.raw));setSpeechReviews(rows=>rows.filter(item=>item.id!==row.id))}}>{({ru:'Уточнить и повторить текстом',en:'Edit and repeat as text',es:'Editar y repetir por texto'})[lang]}</button>}
            <button type="button" onClick={()=>setSpeechReviews(rows=>rows.filter(item=>item.id!==row.id))}>{({ru:'Скрыть',en:'Dismiss',es:'Descartar'})[lang]}</button>
          </div>)}
        </section>}
          {speechAmendments.length>0&&<div className={styles.transcriptUser} data-coach-latest-confirmed-speech><small>{({ru:'Последнее подтверждённое уточнение',en:'Latest confirmed correction',es:'Última corrección confirmada'})[lang]}</small><p>{speechAmendments.at(-1).text}</p></div>}
          
        </div>
      </section>
          {privateRecall&&privateRecall.owner===protocolOwnerRef.current&&privateRecall.sessionId===protocolIdRef.current&&<details className={styles.voicePrivacyDetails} data-coach-private-recall>
            <summary>{({ru:'Приватная память',en:'Private memory',es:'Memoria privada'})[lang]}</summary>
            <p>{privateRecall.reply}</p>
            <small>{({ru:'Приватный просмотр из вашего кабинета. Только подтверждённые итоги с отдельным разрешением могут прозвучать голосом коуча; черновики остаются локальными.',en:'Private account preview. Only reviewed conclusions with separate sharing permission can be spoken in the coach voice; drafts stay local.',es:'Vista privada de tu cuenta. Solo las conclusiones revisadas con permiso separado pueden leerse con la voz del coach; los borradores quedan en el dispositivo.'})[lang]}</small>
          </details>}
      <details ref={composerDetailsRef} className={styles.textComposer} open>
        <summary>{ui.type}</summary>
        {authRequired?<div className={styles.auth} role="status"><LockKeyhole size={20} aria-hidden="true"/>
          <span>{t.login}</span>{writtenChatEntry?
            <MyCoachExpressStart locale={lang} className="" href={channelHref('written-chat',exactChannelDraftId)}>{t.loginLink}<ArrowRight size={16}/></MyCoachExpressStart>:
            <Link href={'/'+lang+'/my-coach'} onClick={interceptSessionExit}>{t.loginLink}<ArrowRight size={16}/></Link>}</div>:null}
        {privateTextOnly&&(profileV3Active||profileV3Fault||freshProfileAwaiting||(profileV3Enabled&&structuredProfileCanStart&&profileSelected&&!profileProgress?.ratings?.length))&&
          <section className={styles.protocolReview} data-coach-private-profile-v3>
            <strong>{({ru:'Приватное исследование профиля',en:'Private profile check-in',es:'Revisión privada del perfil'})[lang]}</strong>
            {freshProfileAwaiting&&(!profileV3Enabled||!autoSaveEnabled)&&<p role="status">{({ru:'Приватное исследование сейчас недоступно. Можно сохранить или завершить текущий разговор.',en:'Private check-in is not available right now. You can save or finish the current conversation.',es:'La revisión privada no está disponible ahora. Puedes guardar o terminar la conversación.'})[lang]}</p>}
            <p>{({ru:'Ответы сохраняются в этой сессии и не отправляются внешнему ИИ. Можно пропустить вопрос или завершить исследование.',en:'Answers stay in this session and are not sent to an external AI. You can skip a question or finish.',es:'Las respuestas quedan en esta sesión y no se envían a una IA externa. Puedes omitir una pregunta o terminar.'})[lang]}</p>
            {profileV3Fault?<><p role="alert">{(profileV3Pending?{ru:'Сохранение отправленного ответа ещё не подтверждено. Повтор проверит тот же запрос и не добавит ответ дважды.',en:'The submitted answer is not yet confirmed saved. Retrying checks the same request without adding it twice.',es:'Aún no se ha confirmado el guardado de la respuesta enviada. El reintento comprueba la misma solicitud sin duplicarla.'}:{ru:'Не удалось подтвердить ревизию. Откройте сохранённую сессию заново.',en:'The saved revision could not be confirmed. Reopen the saved session.',es:'No se pudo confirmar la revisión. Vuelve a abrir la sesión guardada.'})[lang]}</p>
              {profileV3Pending?.request.content&&<p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{profileV3Pending.request.content}</p>}
              {profileV3Pending&&<button type="button" disabled={profileV3Busy||!profileV3Enabled||paused||resumePending} onClick={()=>void retryPrivateProfileAction(true)}>{({ru:'Повторить сохранение',en:'Retry saving',es:'Reintentar guardado'})[lang]}</button>}
              <button type="button" onClick={()=>window.location.reload()}>{({ru:'Открыть заново',en:'Reopen',es:'Volver a abrir'})[lang]}</button></>:
            profileV3Active?<div>
              {profileV3.step.pending?<form onSubmit={event=>{event.preventDefault();const q=profileV3Ref.current?.step.pending
                if(q&&profileV3Answer.trim())void runProfileV3('profile-answer',{questionId:q.id,questionTurnId:q.turnId,content:profileV3Answer.trim()})}}>
                <label><span>{profileV3.step.pending.text}</span><textarea rows={2} maxLength={1200} value={profileV3Answer} disabled={profileV3Busy||!profileV3Enabled||paused}
                  onChange={event=>setProfileV3Answer(event.target.value)}/></label>
                <button type="submit" disabled={!profileV3Answer.trim()||profileV3Busy||!profileV3Enabled||paused}>{t.send}</button>
                <button type="button" disabled={profileV3Busy||!profileV3Enabled||paused} onClick={()=>{const q=profileV3Ref.current?.step.pending
                  if(q)void runProfileV3('profile-answer',{questionId:q.id,questionTurnId:q.turnId,content:({ru:'пропустить',en:'skip',es:'omitir'})[lang]})}}>{({ru:'Пропустить',en:'Skip',es:'Omitir'})[lang]}</button>
              </form>:<p>{({ru:'Оценки собраны; можно завершить или уточнить.',en:'Ratings collected; finish or correct a rating.',es:'Valoraciones recogidas; termina o corrige una valoración.'})[lang]}</p>}
              {profileV3.step.canPrioritize&&<button type="button" disabled={profileV3Busy||!profileV3Enabled||paused} onClick={()=>void runProfileV3('profile-priority')}>{({ru:'Перейти к приоритетам',en:'Choose priorities',es:'Elegir prioridades'})[lang]}</button>}
              {coachSavedProfileV3Text(profileV3.protocol,conversationLang)&&<p style={{whiteSpace:'pre-wrap'}}>{coachSavedProfileV3Text(profileV3.protocol,conversationLang)}</p>}
              {coachSavedProfileV3(profileV3.protocol,conversationLang)&&<label>{({ru:'Уточнить оценку',en:'Correct a rating',es:'Corregir valoración'})[lang]}
                <select value={profileV3Correction} onChange={event=>setProfileV3Correction(event.target.value)} disabled={profileV3Busy||!profileV3Enabled||paused}>
                  <option value="">—</option>
                  {coachSavedProfileV3(profileV3.protocol,conversationLang).rows.flatMap(row=>['current','desired'].filter(slot=>row[slot].status==='confirmed').map(slot=><option key={row.id+':'+slot} value={row.id+':'+slot}>{row.label} · {slot==='current'?({ru:'Сейчас',en:'Now',es:'Ahora'})[lang]:({ru:'Желаемое',en:'Desired',es:'Deseado'})[lang]}</option>))}
                </select>
                <button type="button" disabled={!profileV3Correction||profileV3Busy||!profileV3Enabled||paused} onClick={()=>{const [axis,slot]=profileV3Correction.split(':');void runProfileV3('profile-correct',{axis,slot})}}>{({ru:'Уточнить',en:'Correct',es:'Corregir'})[lang]}</button>
              </label>}
              <button type="button" disabled={profileV3Busy||!profileV3Enabled||paused} onClick={()=>void runProfileV3('profile-close')}>{({ru:'Завершить исследование',en:'Finish check-in',es:'Terminar revisión'})[lang]}</button>
            </div>:<button type="button" disabled={!structuredProfileCanStart||profileV3Busy||busy||paused||Boolean(draft.trim())} onClick={()=>void runProfileV3('profile-start')}>{({ru:'Начать приватное исследование',en:'Start private check-in',es:'Iniciar revisión privada'})[lang]}</button>}
            {profileV3Error&&!profileV3Fault&&<p role="alert">{({ru:'Не удалось подтвердить сохранение. Повторите попытку.',en:'Saving could not be confirmed. Please retry.',es:'No se pudo confirmar el guardado. Inténtalo de nuevo.'})[lang]}</p>}
          </section>}
        {visibleClarityBatch&&!protocolOpen&&<section className={styles.protocolReview} data-coach-clarity-batch>
          <MyCoachCourseBatchReview key={visibleClarityBatch.clock.visitId+visibleClarityBatch.prompt.id}
            locale={conversationLang} prompt={visibleClarityBatch.prompt} disabled={Boolean(visibleClarityBatch.next)}
            onReview={(decision,choices)=>void submitClarityBatch(visibleClarityBatch,decision,choices)}/>
          {visibleClarityBatch.error&&<p role="alert">{({ru:'Запись не подтверждена.',en:'The review has not been saved.',es:'No se ha confirmado el guardado.'})[lang]}
            {visibleClarityBatch.next&&<button type="button" onClick={()=>void submitClarityBatch(visibleClarityBatch,'retry')}>
              {({ru:'Повторить',en:'Retry',es:'Reintentar'})[lang]}</button>}</p>}
        </section>}
        {!gateConflict&&(courseGateRequired||courseGateCanStart||courseGate||courseGateBusy||courseGateError)&&!protocolOpen&&<section className={styles.protocolReview} data-coach-course-gate>
          <strong>{({ru:'Проверка ответов протокола',en:'Verify session answers',es:'Verificar respuestas de la sesión'})[lang]}</strong>
          <p>{({ru:'Ответ будет принят только после проверки и записи. Можно включить непрерывный голосовой режим устройства или отвечать текстом. Это не Gemini Live.',en:'Answers advance only after validation and saving. Use continuous device voice or text. This is not Gemini Live.',es:'Las respuestas avanzan solo tras verificarse y guardarse. Usa voz continua del dispositivo o texto. No es Gemini Live.'})[lang]}</p>
          {courseGateError&&<p role="alert">{({ru:'Запись не подтверждена. Следующий вопрос заблокирован. Повторите тот же запрос или откройте сохранённую сессию заново.',en:'Save not acknowledged. The next question is blocked. Retry the same request or reopen the saved session.',es:'Guardado sin confirmar. La siguiente pregunta está bloqueada. Reintenta la misma solicitud o reabre la sesión guardada.'})[lang]}</p>}
          {courseGateError&&courseGateAttemptRef.current?<><button type="button" disabled={courseGateBusy||!courseGateEnabled||paused} onClick={()=>void runCourseGate('retry')}>{({ru:'Повторить',en:'Retry',es:'Reintentar'})[lang]}</button>
            <button type="button" onClick={()=>window.location.reload()}>{({ru:'Открыть сохранённую сессию',en:'Reopen saved session',es:'Reabrir sesión guardada'})[lang]}</button></>:
          courseGate?<div>
            <p role="status">{courseGate.step.acceptedCount}/{courseGate.step.total} {({ru:'пунктов обработано',en:'checkpoints reviewed',es:'puntos revisados'})[lang]}</p>
            {courseResumeRequired?<section data-coach-resume-consent><p style={{whiteSpace:'pre-wrap'}}>{courseGate.step.resumeText}</p><button type="button" disabled={courseGateBusy||!courseGateEnabled||paused} onClick={()=>void runCourseGate('course-gate-continue')}>{({ru:'Да, продолжить эту сессию',en:'Yes, continue this session',es:'Sí, continuar esta sesión'})[lang]}</button></section>:courseGate.step.prompt?.kind==='batch'&&!courseGate.step.paused?<MyCoachCourseBatchReview key={courseGate.step.prompt.id}
              locale={conversationLang} prompt={courseGate.step.prompt} disabled={courseGateBusy||!courseGateEnabled||paused}
              onReview={(decision,choices)=>void runCourseGate('course-gate-batch',
                {promptId:courseGate.step.prompt.id,decision,...(choices?{choices}:{})})}/>:courseGate.step.prompt&&!courseGate.step.paused?<form onSubmit={event=>{event.preventDefault();const q=courseGateRef.current?.step.prompt
              if(q&&courseGateAnswer.trim())void runCourseGate('course-gate-answer',{promptId:q.id,content:courseGateAnswer.trim()})}}>
              {tarotGuide&&<div data-coach-tarot-reading role="status">
                {tarotGuide.available&&<CoachTarotConfirmedSelection fieldId={tarotInteraction.fieldId} rows={courseRows} locale={conversationLang}/>}
                <p style={{whiteSpace:'pre-line',overflowWrap:'anywhere'}}>{tarotGuide.text}</p>
              </div>}
              <label><span>{courseGate.step.prompt.text}</span><textarea rows={2} maxLength={900} value={courseGateAnswer} disabled={courseGateBusy||!courseGateEnabled||paused} onChange={event=>setCourseGateAnswer(event.target.value)}/></label>
              {tarotGateAvailable&&<CoachTarotLauncher key={protocolOwnerRef.current+':'+protocolIdRef.current+':'+tarotGatePrompt.id} accountId={protocolOwnerRef.current} locale={conversationLang} purpose="checkpoint" reading={tarotReading} disabled={Boolean(courseGateAnswer.trim())} onDraft={insertTarotCheckpoint}/>}
              {courseGate.step.volunteeredAnswer&&<div data-coach-volunteered-answer>
                <p>{({ru:'Вы уже сказали',en:'You already said',es:'Ya dijiste'})[lang]} · <q>{courseGate.step.volunteeredAnswer.quote}</q></p>
                <button type="button" disabled={courseGateBusy||!courseGateEnabled||paused||Boolean(courseGateAnswer.trim())}
                  onClick={()=>{const step=courseGateRef.current?.step
                    if(step?.prompt?.kind==='answer'&&step.volunteeredAnswer)
                      void runCourseGate('course-gate-answer',{promptId:step.prompt.id,content:step.volunteeredAnswer.quote})}}>
                  {({ru:'Использовать этот ответ',en:'Use this answer',es:'Usar esta respuesta'})[lang]}
                </button>
              </div>}
              <button type="submit" disabled={!courseGateAnswer.trim()||courseGateBusy||!courseGateEnabled||paused}>{t.send}</button>
              {courseGate.step.prompt.repairAction==='leave_open'&&<p role="status" data-coach-repair-open>{({ru:'Пока оставим этот пункт открытым. Можно уточнить ответ текстом или пропустить его.',en:'We can leave this point open for now. You can clarify in writing or skip it.',es:'Podemos dejar este punto abierto por ahora. Puedes aclararlo por escrito u omitirlo.'})[lang]}</p>}
              <MyCoachCourseGateVoice prompt={tarotGuide?{...courseGate.step.prompt,text:tarotGuide.text+' '+courseGate.step.prompt.text}:courseGate.step.prompt} locale={conversationLang}
                waiting={courseGateBusy}
                disabled={!courseGateEnabled||paused||courseGateError||Boolean(courseGateAnswer.trim())||courseGate.step.prompt.repairAction==='leave_open'}
                onDraft={setCourseGateAnswer}
                onSubmit={(promptId,content)=>{if(courseGateRef.current?.step.prompt?.id===promptId&&!courseGateAttemptRef.current)
                  return runCourseGate('course-gate-answer',{promptId,content});return false}}/>
              <button type="button" disabled={courseGateBusy||!courseGateEnabled||paused} onClick={()=>{const q=courseGateRef.current?.step.prompt
                if(q)void runCourseGate('course-gate-answer',{promptId:q.id,content:({ru:'пропустить вопрос',en:'skip this question',es:'omitir la pregunta'})[conversationLang]})}}>{({ru:'Пропустить',en:'Skip',es:'Omitir'})[lang]}</button>
              {(courseGate.step.prompt.kind==='confirm'||clarityGateFields.some(f=>f.id===courseGate.step.prompt.fieldId&&['consent','review'].includes(f.kind)))&&<button type="button" disabled={courseGateBusy||!courseGateEnabled||paused} onClick={()=>{const q=courseGateRef.current?.step.prompt
                if(q)void runCourseGate('course-gate-answer',{promptId:q.id,content:({ru:'да',en:'yes',es:'sí'})[conversationLang]})}}>{({ru:'Подтверждаю',en:'Confirm',es:'Confirmar'})[lang]}</button>}
              {clarityGateFields.some(f=>f.id===courseGate.step.prompt.fieldId&&f.kind==='consent')&&<button type="button" disabled={courseGateBusy||!courseGateEnabled||paused} onClick={()=>{const q=courseGateRef.current?.step.prompt;if(q)void runCourseGate('course-gate-answer',{promptId:q.id,content:({ru:'нет',en:'no',es:'no'})[conversationLang]})}}>{({ru:'Нет',en:'No',es:'No'})[lang]}</button>}
            </form>:<p>{courseGate.step.paused||courseGate.step.completed!==true?({ru:'Проверка приостановлена. Можно завершить сессию.',en:'Review paused. You can finish the session.',es:'Revisión pausada. Puedes terminar la sesión.'})[lang]:({ru:'Проверка пунктов завершена. Можно уточнить ответ или завершить.',en:'Checkpoint review complete. Correct an answer or finish.',es:'Revisión completa. Corrige una respuesta o termina.'})[lang]}</p>}
            {!courseResumeRequired&&courseGateRecallEnabled&&courseGateEnabled&&!courseGateBusy&&!courseGateError&&!paused&&!courseGate.step.paused&&
              courseGate.step.canRecall===true&&courseGate.step.prompt?.kind==='answer'&&<CoachCheckpointMemory
                key={protocolIdRef.current+':'+courseGate.revision+':'+courseGate.step.prompt.id}
                accountId={protocolOwnerRef.current} id={protocolIdRef.current} revision={courseGate.revision}
                promptId={courseGate.step.prompt.id} locale={lang}/>}
            {!courseResumeRequired&&!courseGate.step.paused&&coachCourseProtocolRows(selectedCourseId,turns,effectiveCourseReview,conversationLang,{scenarioVersion:courseScenarioVersion,dialogueRelease,template:sessionContract.template||selectedClarityTemplate}).filter(row=>['confirmed','skipped_by_client'].includes(row.status)&&(!courseScenarioVersion||!row.requiresConsent||courseGate.step.review?.events?.findLast(e=>e.fieldId===row.requiresConsent)?.binding?.decision==='accepted')).map(row=>
              <button key={row.id} type="button" disabled={courseGateBusy||!courseGateEnabled||paused} onClick={()=>void runCourseGate('course-gate-correct',{fieldId:row.id})}>{({ru:'Уточнить',en:'Correct',es:'Corregir'})[lang]}: {row.label}</button>)}
          </div>:<button type="button" disabled={!courseGateCanStart||courseGateBusy} onClick={()=>void runCourseGate('course-gate-start')}>{({ru:'Проверить ответы по протоколу',en:'Start verified checkpoints',es:'Iniciar puntos verificados'})[lang]}</button>}
        </section>}
        {geminiChatEntryVisible&&!freshProfileAwaiting&&!profileV3Active&&!profileV3Busy&&!profileV3Fault&&<section data-coach-gemini-chat-entry className={styles.coachEnginePicker} aria-label={({ru:'Текстовый чат с коучем',en:'Written chat with coach',es:'Chat escrito con el coach'})[lang]}>
          <strong>{({ru:'Чат с коучем · Gemini',en:'Coach chat · Gemini',es:'Chat con el coach · Gemini'})[lang]}</strong>
          <div className={callStyles.providerRow}>
            {['gemini_free','gemini_paid'].map(engine=><button key={engine} type="button" className={styles.experienceModeControl}
              data-coach-gemini-chat-engine={engine} aria-pressed={coachEngine===engine}
              disabled={busy||authRequired||!geminiCapabilities[engine]||(engine==='gemini_free'&&!freeWrittenChatAllowed)} onClick={()=>{
                if(coachEngine===engine)return
                engineManuallySelectedRef.current=true
                speechRef.current?.stop?.();cancelPendingCoachTurn()
                setGeminiLiveConsent(false);setLiveDirectorProgress(null)
                setGeminiVoiceTier('existing');setGeminiVoiceConsent(false)
                setCoachEngine(engine);setGeminiConsent(false);setPlaybackNotice('')
                toggleComposer()
              }}>{engine==='gemini_free'?({ru:'Free · без личных данных',en:'Free · nonpersonal',es:'Free · sin datos personales'})[lang]:({ru:'Paid · приватный чат',en:'Paid · private chat',es:'Paid · chat privado'})[lang]}</button>)}
          </div>
          {!geminiCapabilities.gemini_free&&!geminiCapabilities.gemini_paid&&<small role="status">{({ru:'Gemini сейчас недоступен. Текущий режим не изменён.',en:'Gemini is currently unavailable. Your existing mode is unchanged.',es:'Gemini no está disponible ahora. Tu modo actual no cambia.'})[lang]}</small>}
          {restoredDraft&&<p>{({ru:'Прежняя приватная переписка не передаётся в Gemini Free. Для продолжения нужны разрешённый Gemini Paid и новое согласие на передачу сообщений этой сессии.',en:'Private saved messages are not sent to Gemini Free. Continuation requires approved Gemini Paid and new consent to send messages from this session.',es:'Los mensajes privados guardados no se envían a Gemini gratuito. Se requiere Gemini de pago autorizado y nuevo consentimiento para enviar mensajes de esta sesión.'})[lang]}</p>}
          {writtenChatEntry&&writtenSendRef.current&&!geminiConsent&&<small role="status">{({ru:'Набранная реплика отправится один раз после вашего согласия.',en:'Your pending message will be sent once after you consent.',es:'Tu mensaje pendiente se enviará una vez cuando des tu consentimiento.'})[lang]}</small>}
          {selectedGeminiEngine&&<label>
            <input type="checkbox" checked={geminiConsent} disabled={busy} onChange={event=>setGeminiConsent(event.target.checked)}/>
            <span>{geminiTextPrivacyDetails[lang][coachEngine==='gemini_free'?'free':'paid']}{coachEngine==='gemini_free'?' '+({ru:'Используйте только неперсональные примеры; не сообщайте личные или чувствительные сведения.',en:'Use nonpersonal examples only; do not share personal or sensitive information.',es:'Usa solo ejemplos no personales; no compartas información personal o sensible.'})[lang]:''}</span>
          </label>}
        </section>}
        {geminiChatEntryVisible&&(writtenChatEntry||selectedGeminiEngine)&&selectedCourseId===INTRODUCTORY_COACH_SESSION_ID&&!freshProfileAwaiting&&!profileV3Active&&!profileV3Busy&&!profileV3Fault&&<MyCoachChatPersonalization key={protocolOwnerReady?protocolOwnerRef.current:'guest'} locale={lang} preferences={chatPreferences} disabled={busy||authRequired} canShare={coachEngine==='gemini_paid'&&geminiEngineReady} profileName={greetingIdentity.owner===protocolOwnerRef.current?greetingIdentity.name:''} canSaveName={coachEngine==='gemini_paid'&&protocolOwnerReady&&greetingIdentity.status==='ready'&&greetingIdentity.owner===protocolOwnerRef.current} onSaveName={async candidate=>{
          const owner=protocolOwnerRef.current
          if(!owner||!protocolOwnerReady||greetingIdentity.owner!==owner||greetingIdentity.status!=='ready')throw Error('NAME_NOT_SAVED')
          const response=await fetch('/api/app/my-coach/protocol',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},body:JSON.stringify({action:'set-preferred-name',name:candidate,confirmed:true,expectedPreferenceVersion:namePreferenceVersion.current})})
          const result=await response.json()
          if(!response.ok||result.saved!==true||result.preferredName!==candidate||protocolOwnerRef.current!==owner)throw Error('NAME_NOT_SAVED')
          namePreferenceVersion.current=result.preferenceVersion
          setGreetingIdentity(old=>old.owner===owner?{...old,name:candidate}:old)
        }}/>}
        {tarotAvailable&&writtenChatEntry&&<CoachTarotLauncher key={protocolOwnerRef.current+':'+personaId+':'+conversationLang+':'+(protocolIdRef.current||'new')} accountId={protocolOwnerRef.current} locale={conversationLang} reading={tarotReading} question={tarotQuestion} disabled={!tarotCanInsert} onDraft={insertTarotDraft}/>}
        {!writtenChatEntry&&messageComposer}
        {acquaintanceText&&!acquaintanceResult&&acquaintanceSnapshot.protocol?.currentQuestion?.questionId&&
          <AcquaintanceDraftDictation key={[acquaintanceEntry.accountId,acquaintanceSnapshot.id,conversationLang,acquaintanceSnapshot.revision].join(':')}
            locale={conversationLang} deadline={acquaintanceDeadline} disabled={acquaintanceTextBusy||acquaintanceRemaining<=35||voiceState.phase!=='idle'}
            onDraft={words=>{
              if(protocolOwnerRef.current!==acquaintanceEntry.accountId||acquaintanceBusyRef.current||acquaintanceSnapshotRef.current?.revision!==acquaintanceSnapshot.revision)return
              setDraft(previous=>[previous.trimEnd(),words].filter(Boolean).join(' ').slice(0,600))
              toggleComposer()
            }}/>
        }
        {activeSpeechReviewConsent&&speechReviewProvider==='groq'&&lastSpeechReviewModel&&<small data-coach-stt-observed-model={lastSpeechReviewModel} role="status">{({ru:'Последняя фоновая расшифровка',en:'Last background transcription',es:'Última transcripción en segundo plano'})[lang]}: {lastSpeechReviewModel==='whisper-large-v3'?'Whisper Large V3':'Whisper Large V3 Turbo'}</small>}
        {error&&!writtenChatEntry&&<p className={styles.error} role="alert">{error}</p>}
        <details className={styles.sessionMore} id="hh-coach-more-options" open={moreOptionsOpen} onToggle={event=>setMoreOptionsOpen(event.currentTarget.open)}><summary>{lang==='ru'?'Дополнительно':lang==='es'?'Más opciones':'More options'}</summary>
      {!privateTextOnly&&!selectedGeminiEngine&&!liveVoiceSelected&&
        <p className={styles.voicePlayNotice} data-coach-pro-same-tap-disclosure id="hh-coach-pro-disclosure">{({
          ru:'Нажатие Pro включает Gemini Free и голос. Текст диалога и озвучки передаётся Google и может использоваться для улучшения моделей. Возврат к Basic — одним нажатием.',
          en:'Tap Pro to enable Gemini Free text and speech. Dialogue and speech text go to Google, which may use Free data to improve models. Tap Basic to stop.',
          es:'Pulsa Pro para activar texto y voz de Gemini gratuito. Google puede usar el texto para mejorar modelos. Pulsa Basic para salir.',
        })[lang]}</p>}
          <div className={callStyles.providerRow}>
        {(!privateTextOnly||privateResumeVoice)&&!paused&&!voicePaused&&voiceState.phase!=='idle'&&<button type="button"
          className={styles.keyboardControl} data-coach-pause-control onClick={()=>pauseVoiceConversation()}
          aria-label={({ru:'Поставить разговор на паузу',en:'Pause conversation',es:'Pausar conversación'})[lang]}>
          <Pause size={17} aria-hidden="true"/><span>{({ru:'Пауза',en:'Pause',es:'Pausa'})[lang]}</span>
        </button>}
        <button type="button" className={styles.experienceModeControl} data-coach-basic-pro-toggle aria-describedby={!privateTextOnly&&!selectedGeminiEngine&&!liveVoiceSelected?'hh-coach-pro-disclosure':undefined}
          aria-label={(selectedGeminiEngine||liveVoiceSelected)?(
            {ru:'Вернуться к Basic · Groq',en:'Switch to Basic · Groq',es:'Cambiar a Basic · Groq'}[lang]):(
            {ru:'Перейти на Pro · Gemini',en:'Switch to Pro · Gemini',es:'Cambiar a Pro · Gemini'}[lang])}
          aria-pressed={selectedGeminiEngine||liveVoiceSelected}
          disabled={privateTextOnly||replaying||paused||voicePaused||protocolOpen||clarityCourseActive||writtenChatEntry}
          onClick={async ()=>{
            // Leaving Pro immediately cancels its in-flight model/audio, but
            // simply opening Pro must NEVER silence a healthy Basic microphone.
            if(selectedGeminiEngine){
              retireGeminiAvailabilityCheck()
              engineManuallySelectedRef.current=true
              if(voiceState.phase==='speaking'&&latestCoachText)
                markCoachSpeechInterrupted(latestCoachText)
              speechRef.current?.stop?.()
              cancelPendingCoachTurn()
              setGeminiLiveConsent(false)
              setLiveDirectorProgress(null)
              setCoachEngine('groq_stream')
              setGeminiConsent(false)
              setGeminiVoiceTier('existing')
              setGeminiVoiceConsent(false)
              
              setPlaybackNotice('')
              return
            }
            if(liveVoiceSelected){
              retireGeminiAvailabilityCheck()
              engineManuallySelectedRef.current=true
              speechRef.current?.stop?.()
              cancelPendingCoachTurn()
              setGeminiLiveConsent(false)
              setLiveDirectorProgress(null)
              setCoachEngine('groq_stream')
              setGeminiConsent(false)
              setGeminiVoiceTier('existing')
              setGeminiVoiceConsent(false)
              
              setPlaybackNotice('')
              return
            }
            const checkOwner=protocolOwnerRef.current,checkProtocol=protocolIdRef.current
            const pendingCheck=geminiAvailabilityInFlightRef.current
            if(pendingCheck&&pendingCheck.owner===checkOwner&&pendingCheck.protocol===checkProtocol)return
            if(pendingCheck)retireGeminiAvailabilityCheck()
            const checkController=new AbortController()
            const checkAttempt={owner:checkOwner,protocol:checkProtocol,controller:checkController}
            geminiAvailabilityInFlightRef.current=checkAttempt
            setPlaybackNotice(({ru:'Проверяю Gemini Free…',en:'Checking Gemini Free…',es:'Verificando Gemini gratuito…'})[lang])
            const deadline=setTimeout(()=>checkController.abort(),8000)
            let status
            try{status=await readGeminiEngineStatus(checkController.signal,checkOwner)}
            catch{status={kind:'unavailable'}}
            finally{clearTimeout(deadline)}
            // Retired checks may settle after an account or conversation changes.
            // They cannot choose a provider, grant consent, or stop the new audio.
            if(geminiAvailabilityInFlightRef.current!==checkAttempt)return
            geminiAvailabilityInFlightRef.current=null
            if(!draftMountedRef.current||protocolOwnerRef.current!==checkOwner||protocolIdRef.current!==checkProtocol)return
            if(checkController.signal.aborted)status={kind:'unavailable'}
            if(status.kind==='login'){
              setAuthRequired(true)
              setPlaybackNotice(({ru:'Для Gemini Free сначала войдите в Holistic House.',en:'Sign in to Holistic House to use Gemini Free.',es:'Inicia sesión para usar Gemini gratuito.'})[lang])
              return
            }
            if(status.kind!=='ok'){
              setPlaybackNotice(({ru:'Не удалось проверить Gemini Free. Нажмите Pro ещё раз — Basic работает.',en:'Could not check Gemini Free. Tap Pro to retry; Basic still works.',es:'No se pudo verificar Gemini. Reintenta Pro; Basic sigue activo.'})[lang])
              return
            }
            setGeminiCapabilities(status.capabilities)
            if(!status.capabilities.gemini_live_free&&(!status.capabilities.gemini_free||!freeWrittenChatAllowed)){
              setPlaybackNotice(({ru:'Gemini Free не готов на сервере. Basic продолжает работать.',en:'Gemini Free is not ready on the server. Basic still works.',es:'Gemini gratuito no está listo en el servidor. Basic sigue activo.'})[lang])
              return
            }
            // Prefer true duplex audio over separate text/TTS when Pro is tapped.
            engineManuallySelectedRef.current=true
            const chooseLive=status.capabilities.gemini_live_free===true
            if(voiceState.phase==='speaking'&&latestCoachText)
              markCoachSpeechInterrupted(latestCoachText)
            const continued=!chooseLive&&speechRef.current?.pauseForTypedTurn?.()===true
            if(!continued)speechRef.current?.stop?.()
            cancelPendingCoachTurn()
            const freeTtsReady=!chooseLive&&status.capabilities.gemini_tts_free===true
            setCoachEngine(chooseLive?'gemini_live_free':'gemini_free')
            setGeminiConsent(!chooseLive)
            setGeminiVoiceTier(freeTtsReady?'gemini_tts_free':'existing')
            setGeminiVoiceConsent(freeTtsReady)
            setGeminiLiveConsent(false)
            if(continued)speechRef.current?.resumeAfterTypedFailure?.()
            setPlaybackNotice(chooseLive?({
              ru:'Gemini Live выбран. Нажмите Play, чтобы начать двусторонний разговор.',
              en:'Gemini Live selected. Tap Play to begin the two-way conversation.',
              es:'Gemini Live elegido. Pulsa Play para iniciar la conversación en vivo.',
            })[lang]:freeTtsReady?'':({
              ru:'Gemini Free включён; голос Gemini недоступен. Можно выбрать текущий голос.',
              en:'Gemini Free is on; Gemini voice is unavailable. You can choose the existing voice.',
              es:'Gemini gratuito activado; su voz no está disponible. Puedes usar la voz anterior.',
            })[lang])
          }}>
          <Zap size={17} aria-hidden="true"/>
          <span>{privateTextOnly?'Private':selectedGeminiEngine||liveVoiceSelected?'Pro':'Basic'}</span>
          <small>{privateTextOnly?(privateResumeVoice&&voiceState.phase!=='idle'?({ru:'Голос',en:'Voice',es:'Voz'})[lang]:'Text'):selectedGeminiEngine||liveVoiceSelected?'Gemini':'Groq'}</small>
        </button>
          </div>
          <label className={styles.contextTopic}>
            {lang==='ru'?'Сохранённый контекст для беседы':lang==='es'?'Contexto guardado para esta conversación':'Saved context for this conversation'}
            <select value={contextTopic} onChange={event=>{
              setContextTopic(event.target.value);setContextAssessments(false)
            }}>
              <option value="">{lang==='ru'?'Выключен':lang==='es'?'Desactivado':'Off'}</option>
              {[
                ['body_health','Body & Health','Тело и здоровье','Cuerpo y salud'],
                ['emotional_wellbeing','Emotional wellbeing','Эмоциональное благополучие','Bienestar emocional'],
                ['relationships','Relationships','Отношения','Relaciones'],
                ['career_business','Career & business','Карьера и бизнес','Carrera y negocio'],
                ['finance','Finances','Финансы','Finanzas'],
                ['personal_growth','Personal growth','Личностный рост','Crecimiento personal'],
                ['lifestyle','Lifestyle','Образ жизни','Estilo de vida'],
                ['meaning_purpose','Meaning & purpose','Смысл и предназначение','Sentido y propósito'],
              ].map(([key,en,ru,es])=><option key={key} value={key}>{lang==='ru'?ru:lang==='es'?es:en}</option>)}
            </select>
          </label>
          {contextTopic==='personal_growth'&&<label>
            <input type="checkbox" checked={contextAssessments} onChange={event=>setContextAssessments(event.target.checked)}/>
            {lang==='ru'?'Использовать одобренные результаты тестов':lang==='es'?'Usar resultados de pruebas autorizados':'Use approved assessment scores'}
          </label>}
          {contextTopic&&<label>
            <input type="checkbox" checked={contextPaused} onChange={event=>setContextPaused(event.target.checked)}/>
            {lang==='ru'?'Приостановить использование контекста в этой беседе':lang==='es'?'Pausar el uso del contexto en esta conversación':'Pause saved context for this conversation'}
          </label>}

        <label className={styles.coachEnginePicker} data-coach-engine-choice>
          <span>{({ru:'Движок диалога',en:'Dialogue engine',es:'Motor de diálogo'})[lang]}</span>
          <select value={coachEngine} disabled={busy||privateTextOnly||courseGateRequired||voicePaused||paused||Boolean(clarityCourseDay(selectedCourseId))||writtenChatEntry} onChange={event=>{
            engineManuallySelectedRef.current=true
            speechRef.current?.stop?.()
            setCoachEngine(event.target.value)
            setGeminiConsent(false)
            setGeminiLiveConsent(false)
            setLiveDirectorProgress(null)
            if(event.target.value==='gemini_free'){
              const tts=geminiCapabilities.gemini_tts_free===true
              setGeminiVoiceTier(tts?'gemini_tts_free':'existing')
              setGeminiVoiceConsent(tts)
            }else if(event.target.value==='gemini_live_free'||event.target.value.startsWith('groq_')){
              setGeminiVoiceTier('existing')
              setGeminiVoiceConsent(false)
            }
          }}>
            <option value="groq_stream">{({ru:'Groq · поток',en:'Groq · streaming',es:'Groq · flujo'})[lang]}</option>
            <option value="groq_strict">{({ru:'Groq · стабильный',en:'Groq · validated',es:'Groq · validado'})[lang]}</option>
            <option value="gemini_free" disabled={!geminiCapabilities.gemini_free||!freeWrittenChatAllowed}>Gemini · Free</option>
            <option value="gemini_paid" disabled={!geminiCapabilities.gemini_paid}>Gemini · Paid</option>
            <option value="gemini_live_free" disabled={!geminiCapabilities.gemini_live_free}>Gemini Live · Free · RU/EN</option>
            <option value="gemini" disabled>{({ru:'Gemini Live · после проверки',en:'Gemini Live · pending approval',es:'Gemini Live · pendiente'})[lang]}</option>
          </select>
        </label>
        {selectedGeminiEngine&&!geminiChatEntryVisible&&<label className={styles.coachEnginePicker} data-gemini-text-consent>
          <input type="checkbox" checked={geminiConsent} onChange={event=>setGeminiConsent(event.target.checked)}/>
          <span>{geminiTextPrivacyDetails[lang][coachEngine==='gemini_free'?'free':'paid']}</span>
        </label>}
        {liveVoiceSelected&&<>
          <label className={styles.coachEnginePicker}>
            <input type="checkbox" checked={activeSpeechReviewConsent&&speechReviewProvider==='groq'} disabled={(!(geminiCapabilities.speech_review_free===true)&&!(speechReviewConsent&&speechReviewProvider==='groq'))||speechReviewConsent&&speechReviewProvider==='gemini'||(!speechReviewConsent&&voiceState.phase!=='idle')} onChange={event=>{setSpeechReviewProvider('groq');setSpeechReviewConsent(event.target.checked&&(geminiCapabilities.speech_review_free===true));if(!event.target.checked){setSpeechReviewAll(false);setSpeechReviews(rows=>rows.filter(row=>!row.observationOnly).map(row=>({...row,pending:false,candidate:''})))}}}/>
            <span>{({ru:'Дополнительное распознавание (Groq Whisper Free): сомнительные фрагменты речи отправляются Groq. Условия обработки данных: ',en:'Optional speech review (Groq Whisper Free): suspect speech clips are sent to Groq. Data terms: ',es:'Revisión opcional (Groq Whisper Free): se envían fragmentos dudosos a Groq. Condiciones: '})[lang]}<a href="https://groq.com/privacy-policy/" target="_blank" rel="noreferrer">Groq</a></span>
          </label>
          {protocolOwnerReady&&<label className={styles.coachEnginePicker} data-coach-archive-speech-dictionary>
            <input type="checkbox" checked={speechDictionaryState==='ready'||speechDictionaryState==='loading'} onChange={event=>void toggleSpeechDictionary(event.target.checked)}/>
            <span>{({ru:'Использовать подтверждённые исправления из предыдущих сессий только как подсказки в этом разговоре. Данные не передаются транскриберу.',en:'Use confirmed corrections from previous sessions only as suggestions in this conversation. These terms are not sent to the transcriber.',es:'Usar correcciones confirmadas de sesiones anteriores solo como sugerencias en esta conversación. No se envían al transcriptor.'})[lang]}</span>
          </label>}
          {speechDictionaryState==='loading'&&<small role="status">{({ru:'Загружаем подсказки…',en:'Loading suggestions…',es:'Cargando sugerencias…'})[lang]}</small>}
          {speechDictionaryState==='error'&&<small role="status">{({ru:'Словарь недоступен. Диалог продолжается.',en:'Dictionary unavailable. The conversation continues.',es:'Diccionario no disponible. La conversación continúa.'})[lang]}</small>}
          {geminiCapabilities.speech_review_ordinary===true&&<label className={styles.coachEnginePicker} data-coach-ordinary-review-consent>
            <input type="checkbox" checked={activeOrdinaryReview} disabled={!activeSpeechReviewConsent||speechReviewProvider!=='groq'||(!speechReviewAll&&voiceState.phase!=='idle')} onChange={event=>{setSpeechReviewAll(event.target.checked);if(!event.target.checked)setSpeechReviews(rows=>rows.filter(row=>!row.observationOnly))}}/>
            <span>{({ru:'Проверять также обычные реплики (до 30 за сессию, при доступной квоте): аудио отправляется Groq, совпадения скрываются; исправления только по подтверждению.',en:'Also review ordinary speech (up to 30 per session, within quota): audio is sent to Groq; matching text stays hidden; corrections require confirmation.',es:'Revisar también las frases normales (hasta 30 por sesión, según cuota): se envía audio a Groq; las coincidencias se ocultan; los cambios requieren confirmación.'})[lang]}</span>
          </label>}
          {geminiReviewOffered&&<label className={styles.coachEnginePicker} data-gemini-transcribe-consent>
            <input type="checkbox" checked={activeSpeechReviewConsent&&speechReviewProvider==='gemini'} disabled={(!(geminiCapabilities.speech_review_gemini===true)&&!(speechReviewConsent&&speechReviewProvider==='gemini'))||speechReviewConsent&&speechReviewProvider==='groq'||(!speechReviewConsent&&voiceState.phase!=='idle')} onChange={event=>{setSpeechReviewProvider('gemini');setSpeechReviewConsent(event.target.checked&&(geminiCapabilities.speech_review_gemini===true));if(!event.target.checked)setSpeechReviews(rows=>rows.map(row=>({...row,pending:false,candidate:''})))}}/>
            <span>{({ru:'Дополнительное распознавание Gemini 3.5 Transcribe: сомнительные фрагменты отправляются Google; бесплатный тариф может использовать данные для улучшения моделей. Необязательно. ',en:'Optional Gemini 3.5 Transcribe: suspect speech clips are sent to Google; free-tier data may be used to improve models. ',es:'Gemini 3.5 Transcribe opcional: los fragmentos dudosos se envían a Google; el nivel gratuito puede usar los datos para mejorar modelos. '})[lang]}<a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Google</a></span>
          </label>}
          <label className={styles.coachEnginePicker} data-gemini-live-free-voice>
            <span>{({ru:'Голос живого коуча',en:'Live coach voice',es:'Voz del coach en vivo'})[lang]}</span>
            <select value={selectedGeminiVoice} disabled={Boolean(lockedSessionVoice)||voiceState.phase!=='idle'}
              onChange={event=>{setGeminiVoiceByLocale(prev=>({...prev,
                [voiceSelectionKey]:event.target.value}));setGeminiLiveConsent(false)}}>
              {geminiVoices.map(v=><option value={v} key={v}>{v}</option>)}
            </select>
          </label>
          <p className={styles.voicePlayNotice} data-gemini-live-free-consent data-consent-on-play
            data-live-consented={geminiLiveConsent?'true':'false'}>
            {({
              ru:'Нажимая Play, вы разрешаете отправлять голос и расшифровки в Google Gemini Free; Google может использовать их для улучшения моделей. Микрофон отключается при завершении разговора.',
              en:'By pressing Play, you agree to stream voice and transcripts to Google Gemini Free; Google may use them to improve models. Ending the call stops the microphone.',
              es:'Al pulsar Play, aceptas enviar voz y transcripciones a Gemini Free; Google puede usarlas para mejorar modelos. Al terminar se apaga el micrófono.'
            })[lang]}
          </p>
        </>}
        {!liveVoiceSelected&&<label className={styles.coachEnginePicker} data-gemini-voice-provider>
          <span>{({ru:'Голос коуча',en:'Coach voice',es:'Voz del coach'})[lang]}</span>
          <select value={geminiVoiceTier} disabled={busy||replaying} onChange={event=>{
            setGeminiVoiceTier(event.target.value);setGeminiVoiceConsent(event.target.value==='gemini_tts_free')
          }}>
            <option value="existing">{lockedSessionVoice?({ru:'Утверждённый голос · Gemini Free',en:'Approved voice · Gemini Free',es:'Voz aprobada · Gemini Free'})[lang]:({ru:'Текущий голос',en:'Current voice',es:'Voz actual'})[lang]}</option>
            <option value="gemini_tts_free" disabled={!geminiCapabilities.gemini_tts_free}>Gemini TTS · Free</option>
            <option value="gemini_tts_paid" disabled={!geminiCapabilities.gemini_tts_paid}>Gemini TTS · Paid</option>
          </select>
        </label>}
        {!liveVoiceSelected&&geminiVoiceTier!=='existing'&&<>
          <label className={styles.coachEnginePicker} data-gemini-voice-name>
            <span>{conversationLang.toUpperCase()} · {({ru:'Выбор тембра',en:'Choose voice',es:'Elegir voz'})[lang]}</span>
            <select value={selectedGeminiVoice} disabled={Boolean(lockedSessionVoice)||busy||replaying} onChange={event=>
              setGeminiVoiceByLocale(prev=>({...prev,[voiceSelectionKey]:event.target.value}))}>
              {geminiVoices.map(name=><option value={name} key={name}>{name}</option>)}
            </select>
          </label>
          {geminiVoiceTier==='gemini_tts_paid'&&<label className={styles.coachEnginePicker} data-gemini-voice-consent>
            <input type="checkbox" checked={geminiVoiceConsent}
              onChange={event=>setGeminiVoiceConsent(event.target.checked)}/>
            <span>{({
              ru:'Согласен(на) на платную озвучку Gemini. Вызовы ограничены бюджетом.',
              en:'I agree to paid Gemini speech. Usage is rate-limited.',
              es:'Acepto la voz Gemini de pago. El uso tiene límites.',
            })[lang]}</span>
          </label>}
          <button type="button" className={styles.captionMore}
            disabled={!geminiVoiceReady||busy||replaying||voiceState.phase!=='idle'}
            onClick={previewGeminiCoachVoice}>{({
              ru:'▶ Прослушать пример',en:'▶ Preview this voice',es:'▶ Escuchar ejemplo'
            }[lang])}</button>
        </>}
        <button type="button" className={styles.captionMore} aria-pressed={showCaptions}
          onClick={()=>setShowCaptions(value=>!value)}>{ui.captions}</button>
        <details className={styles.consentDetails}><summary>{captions.details}</summary>
          <p>{liveVoiceSelected?({
          ru:'Режим прямого потокового аудио с микрофоном и перебиваниями через Gemini Free; Google может использовать переданные данные для улучшения моделей.',
          en:'Direct real-time microphone audio with interruptions via Gemini Free; Google may use submitted data to improve models.',
          es:'Audio directo del micrófono con interrupciones mediante Gemini Free; Google puede usar los datos para mejorar modelos.'
        })[lang]:selectedGeminiEngine?geminiTextPrivacyDetails[lang][coachEngine==='gemini_free'?'free':'paid']:t.consent}</p><p className={styles.privacy}><ShieldCheck size={16} aria-hidden="true"/>{t.privacy}</p>
        </details>
        {onGuided&&<button className={styles.guidedFallback} type="button" onClick={()=>{
          if(turnsRef.current.length>0&&!protocolSaved)endWithProtocol();else onGuided()
        }}>
          {ui.guided}<ArrowRight size={16} aria-hidden="true"/>
        </button>}
        </details>
      </details>
      </div>
    </section>
    <label className={styles.goalRow}><Target size={22} aria-hidden="true"/><span>{ui.goal}</span>
      <input aria-label={ui.goal} value={selectedGoal} maxLength={180} placeholder={ui.goalPlaceholder}
        onChange={event=>setSelectedGoal(event.target.value)}/><Pencil size={17} aria-hidden="true"/>
    </label>
    <small className={styles.goalPrivacy}>{ui.typedGoal}</small>
    {editablePlan&&<label className={styles.plan}>{t.plan}<textarea value={editablePlan} maxLength={300} rows={2}
      onChange={event=>setEditablePlan(event.target.value)}/></label>}
    <p className={styles.sessionDisclosure}>{ui.disclosure}</p>
    {process.env.NEXT_PUBLIC_HH_LEARNING_OBSERVATORY_ENABLED==='true'&&latestCoachTurn&&<div className={styles.hiLearningRating} role="group" aria-label={
      lang==='ru'?'Добровольная оценка вопроса коуча':lang==='es'?'Valoración voluntaria':'Voluntary coach reply rating'}>
      <span>{lang==='ru'?'Анонимная оценка · без текста':lang==='es'?'Valoración anónima · sin texto':'Anonymous rating · no text'}</span>
      {ratedCoachAnswer===latestCoachText?<small>{
        lang==='ru'?'Сохранено':lang==='es'?'Guardado':'Saved'
      }</small>:<>
        <button type="button" disabled={coachQualityPending} onClick={()=>void rateCoachAnswer('helpful')}>👍 {lang==='ru'?'Полезно':lang==='es'?'Útil':'Helpful'}</button>
        <button type="button" disabled={coachQualityPending} onClick={()=>void rateCoachAnswer('unhelpful')}>👎 {lang==='ru'?'Не помогло':lang==='es'?'No ayudó':'Not helpful'}</button>
      </>}
      {coachQualityError&&<small role="status">{
        lang==='ru'?'Не сохранено':lang==='es'?'No guardado':'Not saved'
      }</small>}
    </div>}
      {!turns.length&&<details className={styles.quickGoals}>
        <summary className={styles.quickGoalsHeading}><strong>{ui.topics}</strong><span>{ui.chooseTopic}</span></summary>
        <div className={styles.quickGoalGrid}>
          {quickTopics.map(({id,icon:Icon,art})=><button key={id} type="button"
            className={styles.quickGoalCard} data-art={art} aria-pressed={selectedGoal===goalLabels[id]}
            onClick={()=>chooseTopic(id)}>
            <span className={styles.quickGoalArt} aria-hidden="true"/>
            <span className={styles.quickGoalLabel}><Icon size={19} aria-hidden="true"/>{goalLabels[id]}</span>
          </button>)}
        </div>
      </details>}
    {earlyExit&&<MyCoachEarlyExit locale={lang} chatAvailable={protocolOwnerReady&&Boolean(protocolSaved||autoSaveEnabled&&turns.length>0)} seconds={earlyExit.seconds} completion={earlyExit.completion} earlyReviewAvailable={!clarityCourseActive&&!clarityCourseDay(selectedCourseId)&&turns.length>0} reviewComplete={earlyExit.reviewComplete} claritySession={clarityCourseActive} verifiedTime={earlyExit.verifiedTime===true} crossCoach={courseGate?.step.crossCoach===true&&!courseGate.step.paused} saving={earlyExitBusy||protocolSaving} error={earlyExitError} privateSave={autoSaveEnabled&&protocolOwnerReady&&turns.length>0} saved={protocolSaved} locked={protocolSaveLocked&&!protocolSaved} onDismiss={dismissHangupMenu} onChoice={leaveEarlySession}/>}
    {protocolOpen&&<section className={styles.protocolOverlay} role="dialog" aria-modal="true" aria-label={keyInfoUi.finish} data-my-coach-protocol>
      <div className={styles.protocolCard}>
        <div className={styles.protocolHeading}><FileText size={22}/><div><h2>{({en:'Session Insight',ru:'Инсайт сессии',es:'Insight de sesión'})[lang]}</h2><p>{({en:'Session checkpoints and client statements',ru:'Контрольные точки и слова клиента',es:'Puntos de la sesión y palabras del cliente'})[lang]}</p></div></div>
        {protocolOwnerReady&&<SessionProtocolHistory key={protocolOwnerRef.current+':'+personaId} accountId={protocolOwnerRef.current} coachId={personaId} locale={lang} currentId={protocolIdRef.current} collapsed/>}
        <p className={styles.protocolCount}>{protocolUi.turns}: {turns.length} · {sessionTimeUnknown?timeUnverifiedText:Math.floor(activeSessionSeconds/60)+' min'}</p>
        {insightResult&&<MyCoachResultPreview locale={conversationLang} courseSessionId={insightResult.courseSessionId} title={coachCourseFocusLabel(selectedCourseId,conversationLang)} rows={insightRows} profile={insightProfile} summary={insightResult.clientSummary} nextStep={insightResult.clientNextStep}/>}
        {insightResult&&tarotInteraction&&<CoachTarotConfirmedSelection fieldId={tarotInteraction.fieldId} rows={insightRows} locale={conversationLang}/>}
        {insightResult&&clarityHomeworkCandidates(insightResult,insightRows).length>0&&<details open data-clarity-homework-preview><summary>{({en:'Homework from your personal coach',ru:'Домашнее задание от личного коуча',es:'Tarea de tu coach personal'})[lang]}</summary><p>{({en:'Would you like to explore these remaining topics at your own pace in Daybook?',ru:'Хотите исследовать оставшиеся темы самостоятельно в своём Daybook?',es:'¿Quieres explorar estos temas pendientes a tu ritmo en Daybook?'})[lang]}</p><ul>{clarityHomeworkCandidates(insightResult,insightRows).map(row=><li key={row.id}>{row.question}</li>)}</ul><label><input type="checkbox" checked={clarityHomeworkAccepted} onChange={event=>setClarityHomeworkAccepted(event.target.checked)} disabled={protocolSaved||protocolSaving||protocolSaveLocked}/>{({en:'Add these remaining questions to this day',ru:'Добавить оставшиеся вопросы в этот день',es:'Añadir las preguntas pendientes a este día'})[lang]}</label></details>}
        {insightOverview?<details><summary>{({en:'Session protocol',ru:'Протокол сессии',es:'Protocolo de sesión'})[lang]}</summary><section className={styles.protocolReview} data-coach-insight-overview>
          <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',margin:0}}>{insightOverview}</p>
        </section></details>:<p>{({en:'No structured checkpoints available yet.',ru:'Структурированные контрольные точки пока недоступны.',es:'Aún no hay puntos estructurados disponibles.'})[lang]}</p>}
        {protocolEditing&&!courseGate&&<MyCoachCourseFieldReview expanded courseSessionId={selectedCourseId} turns={turns} locale={conversationLang} value={effectiveCourseReview} scenarioVersion={courseScenarioVersion} onChange={setCourseFieldReview} disabled={protocolSaved||protocolSaving||protocolSaveLocked}/>}
        {turns.length===0?<p>{protocolUi.empty}</p>:
          <details data-coach-insight-transcript>
          <summary>{({en:'View conversation history',ru:'История разговора',es:'Ver historial de conversación'})[lang]}</summary>
          <div className={styles.protocolActions}><button type="button" disabled={protocolSaving} onClick={()=>exportProtocol(false,'transcript')}><Download size={16}/>{({en:'Download transcript PDF',ru:'Скачать стенограмму PDF',es:'Descargar transcripción PDF'})[lang]}</button></div>
          <div className={styles.protocolReview} aria-label={protocolUi.turns}>
            {turns.map((turn,index)=><article key={index} className={styles.protocolTurn}>
              <strong>{turn.role==='user'?({ru:'Вы',en:'You',es:'Tú'}[lang]):turnCoachName(turn)}</strong>
              <p>{turn.content}</p>
              {turn.role==='user'&&turn.unanswered===true&&<small>{
                {ru:'Реплика без ответа ИИ',en:'Submitted, no AI reply',es:'Mensaje sin respuesta de IA'}[lang]
              }</small>}
              {turn.role==='assistant'&&turn.interrupted===true&&<small>{lang==='ru'?'Ответ коуча перебит':lang==='es'?'Respuesta interrumpida':'Coach reply interrupted'}</small>}
              {turn.role==='assistant'&&turn.suggestion&&<small>{({ru:'Предложение, не принятое автоматически',en:'Unconfirmed suggestion',es:'Sugerencia sin confirmar'}[lang])}: {turn.suggestion}</small>}
            </article>)}
          </div></details>}
        {speechAmendments.length>0&&<details data-coach-speech-amendments><summary>{({ru:'Уточнения расшифровки',en:'Transcription corrections',es:'Correcciones de transcripción'})[lang]} · {speechAmendments.length}</summary>{speechAmendments.map(row=><article key={row.id}><small>{({ru:'После реплики',en:'After turn',es:'Tras el turno'})[lang]} {row.afterTurnCount}: {row.raw}</small><p>{row.text}</p></article>)}</details>}
        {protocolEditing&&<><p className={styles.protocolPrivacy}>{({ru:'Итог и следующий шаг сохранятся, когда вы сохраните итоговый протокол. В черновик диалога они не входят.',en:'Save the final protocol to keep your takeaway and next step. The conversation draft does not include them.',es:'Guarda el protocolo final para conservar tu conclusión y tu próximo paso. El borrador de la conversación no los incluye.'})[lang]}</p>
        <label className={styles.protocolTextLabel}>{{ru:'Мой итог сессии (необязательно)',en:'My takeaway (optional)',es:'Mi conclusión (opcional)'}[lang]}
          <textarea rows={2} maxLength={1000} value={protocolSummary} disabled={protocolSaved||protocolSaving||protocolSaveLocked} onChange={e=>setProtocolSummary(e.target.value)} placeholder={{ru:'Что стало яснее?',en:'What is clearer now?',es:'¿Qué quedó más claro?'}[lang]}/>
        </label>
        <label className={styles.protocolTextLabel}>{{ru:'Мой следующий шаг (необязательно)',en:'My next step (optional)',es:'Mi siguiente paso (opcional)'}[lang]}
          <textarea rows={2} maxLength={500} value={protocolNextStep} disabled={protocolSaved||protocolSaving||protocolSaveLocked} onChange={e=>setProtocolNextStep(e.target.value)} placeholder={{ru:'Какой шаг я хочу сделать?',en:'What step would I choose?',es:'¿Qué paso elegiría?'}[lang]}/>
        </label></>}
        <small className={styles.protocolPrivacy}>{({en:'The protocol PDF contains checkpoints and client statements; the full transcript is a separate export. AI suggestions are not confirmed decisions. Audio is not stored.',ru:'PDF протокола содержит контрольные пункты и слова клиента; полная стенограмма скачивается отдельно. Предложения ИИ не являются подтверждёнными решениями. Аудио не хранится.',es:'El PDF contiene puntos de sesión y palabras del cliente; la transcripción completa se descarga por separado. Las sugerencias de IA no son decisiones confirmadas. No se guarda audio.'})[lang]}</small>
        <details><summary>{({en:'Export protocol',ru:'Экспорт протокола',es:'Exportar protocolo'})[lang]}</summary><div className={styles.protocolActions}>
          <button type="button" disabled={!turns.length||protocolSaving} onClick={()=>exportProtocol(false)}><Download size={16}/>{({en:'Download protocol PDF',ru:'Скачать протокол PDF',es:'Descargar protocolo PDF'})[lang]}</button>
          <button type="button" disabled={!turns.length||protocolSaving} onClick={()=>exportProtocol(true)}><Printer size={16}/>{protocolUi.print}</button>
        </div></details>
        {memorySettingsRevision!==null&&insightRows.some(row=>row.status==='confirmed')&&!protocolSaved&&
          <label className={styles.protocolTextLabel}>
            <input type="checkbox" checked={protocolMemorySelected} disabled={protocolSaving||protocolSaveLocked}
              onChange={event=>setProtocolMemorySelected(event.target.checked)}/>
            {memoryCopy.select}
          </label>}
        {protocolSaved&&memoryMessage&&<p role="status">
          {typeof memoryMessage==='function'?memoryMessage(protocolMemoryResult.selected):memoryMessage}
        </p>}
        <div className={styles.protocolActions} data-coach-result-actions style={{position:'sticky',bottom:0,display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,padding:'8px 0',background:'inherit'}}>
          <button type="button" className={styles.protocolSave} disabled={!turns.length||!protocolOwnerReady||protocolSaved||protocolSaving} onClick={saveProtocol}>{protocolSaving?protocolUi.saving:protocolSaved?protocolUi.saved:protocolUi.save}</button>
          <button type="button" data-coach-edit-result disabled={protocolSaved||protocolSaving||protocolSaveLocked} onClick={()=>setProtocolEditing(value=>!value)}>{protocolEditing?({en:'Done',ru:'Готово',es:'Listo'})[lang]:({en:'Edit',ru:'Редактировать',es:'Editar'})[lang]}</button>
          <button type="button" data-coach-close-protocol disabled={protocolSaving||(protocolSaveLocked&&!protocolSaved)} onClick={closeProtocolToRating}>{protocolSaved?protocolUi.close:clarityTimeLimit.current?({en:'Daybook',ru:'В дневник',es:'Al diario'})[lang]:({en:'Cancel',ru:'Отменить',es:'Cancelar'})[lang]}</button>
        </div>
        {protocolSaved&&protocolOwnerReady&&<Link data-coach-saved-protocol-chat href={channelHref('written-chat')} prefetch={false}>{({ru:'Открыть протокол в чате с коучем',en:'Open protocol in coach chat',es:'Abrir protocolo en el chat con el coach'})[lang]}</Link>}
        {protocolSaved&&clarityCourseDay(selectedCourseId)&&<Link href={clarityReturnHref(lang,clarityCourseDay(selectedCourseId),activeCourseRunId)} data-clarity-return>{({en:'Return to course day',ru:'Вернуться в день курса',es:'Volver al día del curso'})[lang]}</Link>}
        {selectedCourseId==='clarity_day_1'&&dialogueRelease===BASIC_GOAL_MEASURED_RELEASE&&courseScenarioVersion===BASIC_GOAL_MEASURED_VERSION&&clarityTimeLimit.current===true&&protocolOwnerReady&&!courseReviewInvalid&&!gateConflict&&insightRows.some(row=>row.status==='confirmed'&&['client_reviewed_quote','server_verified'].includes(row.source))&&
          <BasicGoalTelegramCompletion key={protocolIdRef.current} locale={conversationLang} accountId={protocolOwnerRef.current} saved={protocolSaved} saving={protocolSaving} onSave={saveProtocol} readSavedId={()=>protocolSaveSnapshotRef.current?.id||protocolIdRef.current}/>}
        {protocolSaved&&<p role="status" className={styles.protocolSaved}>{protocolUi.saved} · <Link href={'/'+(lang==='es'?'en':lang)+'/app/my-coaching-plan?tab=reports'}>{lang==='ru'?'Открыть архив':lang==='es'?'Abrir archivo':'Open archive'}</Link></p>}
        {!protocolOwnerReady&&<p role="status">{({ru:'Сохранение в аккаунт недоступно: аккаунт не подтверждён до начала беседы. PDF доступен.',en:'Account saving is unavailable because the account was not verified before the conversation. PDF is available.',es:'No se puede guardar en la cuenta porque no se verificó antes del diálogo. El PDF está disponible.'})[lang]}</p>}
        {protocolError&&<p role="alert" className={styles.protocolError}>{protocolError}</p>}

      </div>
    </section>}
    {ratingOpen&&<section className={styles.ratingOverlay} role="dialog" aria-modal="true"
      aria-label={ratingUi.title} data-my-coach-rating-modal>
      <div className={styles.ratingCard}>
        <div className={styles.ratingCoachHeader}>
          <img className={styles.ratingCoachPortrait}
            src={'/images/holistic-house/my-coach-motion/'+(personaId==='genie'?'genie-still.svg':personaId==='harry'?'harry-soft-still.webp':personaId==='caesar'?'caesar-emblem.svg':personaId+'-still.webp')}
            alt="" width={78} height={78}/>
          <div><h2>{ratingUi.title}</h2><strong>{name}</strong><p>{ratingUi.subtitle}</p></div>
        </div>
        <div className={styles.ratingStars} role="group" aria-label={ratingUi.stars}>
          {[1,2,3,4,5].map(value=><button key={value} type="button"
            aria-label={value+' / 5'} aria-pressed={rating.stars===value}
            data-rating-star={value} disabled={ratingSaving||ratingSaved}
            onClick={()=>setRating(v=>({...v,stars:value}))}>★</button>)}
        </div>
        {rating.stars>0&&<div className={styles.ratingExtra}>
          <label className={styles.ratingScale} data-rating-scale="character">
            <span>{ratingUi.character}<strong>{rating.character}/5</strong></span>
            <input type="range" min="1" max="5" step="1" value={rating.character}
              disabled={ratingSaving||ratingSaved}
              onChange={event=>setRating(v=>({...v,character:Number(event.target.value)}))}/>
          </label>
          <label className={styles.ratingScale} data-rating-scale="intelligence">
            <span>{ratingUi.intelligence}<strong>{rating.intelligence}/5</strong></span>
            <input type="range" min="1" max="5" step="1" value={rating.intelligence}
              disabled={ratingSaving||ratingSaved}
              onChange={event=>setRating(v=>({...v,intelligence:Number(event.target.value)}))}/>
          </label>
          <label className={styles.ratingScale} data-rating-scale="impression">
            <span>{ratingUi.impression}<strong>{rating.impression}/5</strong></span>
            <input type="range" min="1" max="5" step="1" value={rating.impression}
              disabled={ratingSaving||ratingSaved}
              onChange={event=>setRating(v=>({...v,impression:Number(event.target.value)}))}/>
          </label>
        </div>}
        {rating.stars>0&&<details data-coach-connection-feedback>
          <summary>{connectionRatingCopy[lang].title}</summary>
          <div className={styles.ratingExtra}>
            {connectionRatingKeys.map(key=><label className={styles.ratingScale} key={key}>
              <span>{connectionRatingCopy[lang][key]}</span>
              <select value={rating.connection[key]??''} disabled={ratingSaving||ratingSaved}
                onChange={event=>{const value=event.target.value;setRating(v=>{
                  const connection={...v.connection};if(value==='')delete connection[key];else connection[key]=Number(value)
                  return {...v,connection}
                })}}>
                <option value="">{connectionRatingCopy[lang].unanswered}</option>
                {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5</option>)}
              </select>
            </label>)}
          </div>
        </details>}
        <p className={styles.ratingPrivacy}>{ratingUi.privacy}</p>
        {ratingSaved&&<p role="status" className={styles.ratingSaved}>{ratingUi.saved}</p>}
        {ratingError&&<p role="alert" className={styles.ratingError}>{ratingUi.error}</p>}
        <div className={styles.ratingActions}>
          {!ratingSaved&&<button type="button" disabled={!rating.stars||ratingSaving}
            onClick={submitSessionRating}>{ratingSaving?ratingUi.sending:ratingUi.send}</button>}
          {protocolSaved&&protocolOwnerReady&&<Link data-coach-rating-chat href={channelHref('written-chat')} prefetch={false}>{({ru:'Открыть чат с протоколом',en:'Open chat with protocol',es:'Abrir chat con el protocolo'})[lang]}</Link>}
          <Link data-coach-rating-skip href={'/'+lang+'/my-coach'}>
            {ratingSaved?ratingUi.done:ratingUi.skip}
          </Link>
        </div>
      </div>
    </section>}
    {writtenChatEntry&&greetingAccepted&&messageComposer&&!protocolOpen&&!ratingOpen&&!protocolSaved&&<div className={styles.writtenChatFooter} data-coach-chat-footer="active">
        {error&&<small role="alert">{error}</small>}
        {!writtenChannelReady&&!resumePending&&geminiChatEntryVisible&&<button type="button" className={styles.writtenChatConnect} onClick={()=>document.querySelector('[data-coach-gemini-chat-entry]')?.scrollIntoView({block:'center'})}>{({ru:'Подключение чата и приватность',en:'Chat connection & privacy',es:'Conexión y privacidad del chat'})[lang]}</button>}
        {resumePending&&<button type="button" className={styles.writtenChatConnect} onClick={()=>document.querySelector('[data-coach-resume-review]')?.scrollIntoView({block:'center'})}>{({ru:'Подтвердите продолжение сессии',en:'Confirm session continuation',es:'Confirma la continuación de la sesión'})[lang]}</button>}
        {writtenChatEntry&&greetingAccepted&&selectedCourseId===INTRODUCTORY_COACH_SESSION_ID&&<MyCoachWrittenChatAssist key={personaId+':'+conversationLang+':'+(exactChannelDraftId||'new')} personaId={personaId} locale={conversationLang} opening={openingProgress} stageIndex={visibleStageIndex} lastTurn={turns.at(-1)}
          blocked={paused||voicePaused||resumePending||entryRecoveryVisible||protocolOpen||protocolSaved||protocolSaving||courseGateRequired||Boolean(courseGate)||Boolean(courseGateAttemptRef.current)||courseGateBusy||freshProfileAwaiting||freshPrivateProfile||profileSelected||profileV3Active||profileV3Busy||profileV3Fault||Boolean(nameCorrectionRef.current)||Boolean(inFlightClientRef.current)}
          disabled={busy||authRequired} hasDraft={Boolean(draft.trim())} showOffers={writtenChannelReady&&!busy&&!authRequired} onNavigate={navigateBackToCoaches}
          onSend={queueWrittenSend} callHref={writtenCallHref}/>}
        {messageComposer}
    </div>}
    <nav className={styles.sessionBottomNav} aria-label={lang==='ru'?'Нижняя навигация':lang==='es'?'Navegación inferior':'Bottom navigation'}>
      <Link href={'/'+lang} {...browseProps}><Home size={21} aria-hidden="true"/><span>{ui.home}</span></Link>
      <Link href={'/'+lang+'/my-coach'} onClick={interceptSessionExit} aria-current="page"><MessageCircle size={21} aria-hidden="true"/><span>{ui.coaching}</span></Link>
      <Link href={'/'+lang+'/holistic-support/mobile'} {...browseProps}><Leaf size={21} aria-hidden="true"/><span>{ui.practice}</span></Link>
      <Link href={'/'+lang+'/holistic-support/mandala'} {...browseProps}><Video size={21} aria-hidden="true"/><span>{ui.video}</span></Link>
      <Link href={'/'+(lang==='es'?'en':lang)+'/app/portrait'} {...browseProps}><UserRound size={21} aria-hidden="true"/><span>{ui.profile}</span></Link>
    </nav>
    {showCoachProfile&&coachProfileOpen&&<MyCoachCompactProfile personaId={personaId} locale={conversationLang}
      methodId={visibleMethodId}
      onBack={()=>{coachProfileOpenRef.current=false;setCoachProfileOpen(false)}}/>}
  </section>
}
