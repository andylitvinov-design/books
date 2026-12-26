'use client'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import {ArrowLeft, BellRing, CheckCheck, RefreshCw, Search, Send, Settings2, SlidersHorizontal, X} from 'lucide-react'
import styles from './crm-messenger.module.css'
import CrmTelegramPhoto from './crm-telegram-photo'
import MessagesContactCard from './messages-contact-card'
import CrmSalesbotAssist from './crm-salesbot-assist'
import {TELEGRAM_SERVICE_OPTIONS} from '@/lib/assist/telegram-service-options.mjs'
const ReikiCourseEvent=dynamic(()=>import('./crm-reiki-course-event'))
const copy={
  en:{title:'Messages',sub:'Telegram, WhatsApp, Instagram & Messenger — one private inbox',all:'All',
    empty:'No conversations yet. Incoming conversations appear after a verified channel is connected and customers message you.',
    select:'Select a conversation',reply:'Your reply',send:'Send reply',refresh:'Refresh',loading:'Loading conversations…',
    pending:'Connection requires official provider credentials.',connect:'Connect',pilotStart:'Start owner pilot in Telegram',guestInviteTitle:'Test from a second Telegram account',guestInviteNote:'Copy this private 15-minute invitation and open it in your other Telegram account. One invited tester at a time; no public launch.',guestInviteCopy:'Copy test invitation',guestInviteCopied:'Invitation copied',pilotSteps:'In your own Telegram chat: Start → /agree → /situation → short non-sensitive question → /skip. Refresh Messages here after each step. Use /stop to end contact.',verifyBot:'Verify Telegram bot',botVerified:'Telegram identity verified',businessReady:'Secretary Mode available',businessMissing:'Secretary Mode NOT enabled',businessSubscribed:'Business events subscribed',businessNotSubscribed:'Business events NOT subscribed',businessSubscriptionUnknown:'Business subscription unverified',businessServerOn:'Server auto-replies enabled',businessServerOff:'Server auto-replies OFF',syncBusiness:'Repair Business webhook subscription',botStates:{connected:'Webhook connected',not_set:'Webhook not configured',in_use_elsewhere:'Webhook belongs to another app — do not replace',unknown:'Webhook status unknown'},connected:'Registered in CRM · test delivery',none:'Not configured',
    manual:'Manual customer replies only. Do not enter medical details, reports or secret client links.',
    failed:'Messages are temporarily unavailable.',unknown:'Delivery not confirmed. Do not resend automatically.',
    accepted:'Message accepted by the provider.',blocked:'This reply is unavailable.',read:'Mark read',
    channels:'Channels',customers:'Customer messages',waiting:'Awaiting reply',sendError:'Message was not sent.',
    loadThreads:'More conversations',loadMessages:'Earlier messages',historyError:'Could not load older history. Try again.'},
  ru:{title:'Сообщения',sub:'Telegram, WhatsApp, Instagram и Messenger — единый защищённый inbox',all:'Все',
    empty:'Переписок пока нет. Входящие появятся после подключения канала и первого сообщения от клиента.',
    select:'Выберите переписку',reply:'Ваш ответ',send:'Отправить ответ',refresh:'Обновить',loading:'Загружаю переписки…',
    pending:'Для подключения нужны официальные ключи провайдера.',connect:'Подключить',pilotStart:'Начать личный тест в Telegram',guestInviteTitle:'Проверить со второго Telegram-аккаунта',guestInviteNote:'Скопируйте личное приглашение на 15 минут и откройте во втором аккаунте. Только один дополнительный тестовый чат; публичный запуск выключен.',guestInviteCopy:'Копировать приглашение',guestInviteCopied:'Ссылка скопирована',pilotSteps:'В своём чате Telegram: Старт → /agree → /situation → краткий вопрос без чувствительных данных → /skip. Затем обновите «Сообщения» в CRM. /stop прекращает переписку.',verifyBot:'Проверить Telegram-бота',botVerified:'Telegram-бот подтверждён',businessReady:'Secretary Mode доступен',businessMissing:'Secretary Mode НЕ включён',businessSubscribed:'События Business подключены',businessNotSubscribed:'События Business НЕ подключены',businessSubscriptionUnknown:'Подписка Business не подтверждена',businessServerOn:'Серверные автоответы включены',businessServerOff:'Автоответы сервера выключены',syncBusiness:'Восстановить подписку Business webhook',botStates:{connected:'Webhook подключён',not_set:'Webhook ещё не настроен',in_use_elsewhere:'Webhook принадлежит другому приложению — не заменять',unknown:'Статус webhook не определён'},connected:'Зарегистрирован в CRM · проверьте доставку',none:'Не настроен',
    manual:'Только ответы на обращения клиентов. Не отправляйте медицинские сведения, отчёты или секретные ссылки.',
    failed:'Переписки временно недоступны.',unknown:'Доставка не подтверждена. Не повторяйте отправку автоматически.',
    accepted:'Сообщение принято провайдером.',blocked:'Сейчас ответ недоступен.',read:'Отметить прочитанным',
    channels:'Каналы',customers:'Сообщения клиентов',waiting:'Ждут ответа',sendError:'Сообщение не отправлено.',
    loadThreads:'Ещё диалоги',loadMessages:'Ранние сообщения',historyError:'Не удалось загрузить историю. Повторите попытку.'},
  es:{title:'Mensajes',sub:'Telegram, WhatsApp, Instagram y Messenger — bandeja privada',all:'Todos',
    empty:'Aún no hay conversaciones. Aparecerán cuando el canal esté conectado y un cliente escriba.',
    select:'Selecciona una conversación',reply:'Tu respuesta',send:'Enviar respuesta',refresh:'Actualizar',loading:'Cargando conversaciones…',
    pending:'Se necesitan credenciales oficiales del proveedor.',connect:'Conectar',pilotStart:'Iniciar prueba personal en Telegram',guestInviteTitle:'Probar desde otra cuenta de Telegram',guestInviteNote:'Copia esta invitación privada de 15 minutos y ábrela desde tu segunda cuenta. Solo una cuenta adicional, sin lanzamiento público.',guestInviteCopy:'Copiar invitación',guestInviteCopied:'Invitación copiada',pilotSteps:'En tu chat personal: Inicio → /agree → /situation → pregunta breve sin datos sensibles → /skip. Actualiza Mensajes después. /stop detiene el contacto.',verifyBot:'Verificar bot de Telegram',botVerified:'Identidad del bot verificada',businessReady:'Secretary Mode disponible',businessMissing:'Secretary Mode NO habilitado',businessSubscribed:'Eventos Business suscritos',businessNotSubscribed:'Eventos Business NO suscritos',businessSubscriptionUnknown:'Suscripción Business sin verificar',businessServerOn:'Respuestas automáticas activadas',businessServerOff:'Respuestas automáticas desactivadas',syncBusiness:'Reparar suscripción webhook Business',botStates:{connected:'Webhook conectado',not_set:'Webhook sin configurar',in_use_elsewhere:'Webhook pertenece a otra aplicación — no reemplazar',unknown:'Estado del webhook desconocido'},connected:'Registrado en CRM · comprobar entrega',none:'Sin configurar',
    manual:'Solo respuestas a clientes. No incluyas datos médicos, informes ni enlaces privados.',
    failed:'Los mensajes no están disponibles temporalmente.',unknown:'Entrega no confirmada. No reenviar automáticamente.',
    accepted:'Mensaje aceptado por el proveedor.',blocked:'Esta respuesta no está disponible.',read:'Marcar leído',
    channels:'Canales',customers:'Mensajes de clientes',waiting:'Esperando respuesta',sendError:'No se envió el mensaje.',
    loadThreads:'Más conversaciones',loadMessages:'Mensajes anteriores',historyError:'No se pudo cargar el historial. Inténtalo de nuevo.'},
}
const names={telegram:'Telegram · bot',telegram_business:'Telegram · @holistichouse',whatsapp:'WhatsApp',instagram:'Instagram · @tao.ideas',messenger:'Facebook Messenger'}
const verifiedGoogleLabel={en:'Verified Google account',ru:'Google-аккаунт подтверждён',es:'Cuenta Google verificada'}
const serviceStageLabels={
  review_understanding:{en:'Understanding',ru:'Понимание ситуации',es:'Comprender la situación'},
  review_outcome:{en:'Desired outcome',ru:'Желаемый результат',es:'Resultado deseado'},
  review_action:{en:'Next step',ru:'Следующий шаг',es:'Siguiente paso'},
  confirm:{en:'Awaiting confirmation',ru:'Ожидает подтверждения',es:'Pendiente de confirmación'},
  submitted:{en:'Enquiry submitted',ru:'Запрос отправлен',es:'Solicitud enviada'},
  cancelled:{en:'Cancelled',ru:'Отменено',es:'Cancelada'},
  stopped:{en:'Automation stopped',ru:'Автоответы остановлены',es:'Automatización detenida'},
  not_started:{en:'Reply unavailable',ru:'Ответ недоступен',es:'Respuesta no disponible'},
}
const setupText={
  en:{
    intro:'No channels are connected yet. You can prepare them here without sending a message.',
    instructions:'Connect an account',missing:'Missing server settings',configured:'Credentials present — verify the provider first',
    disabled:'Channel activation is off',approval:'Public sending is off until the test is approved',
    pilot:'Pilot mode: only the allowlisted Telegram chat can send or receive messages',
    waPilotRegistered:'WhatsApp verified for identity-link pilot · sending still disabled',
    testHint:'Do one controlled test conversation before enabling live client replies.',
    channelKeys:'Server settings in Vercel Production',copyUrl:'Copy webhook URL',
    copied:'Webhook URL copied',copyError:'Copy failed; use the URL shown below.',
    openPortal:'Open official provider setup',notVerified:'Never paste tokens into ChatGPT or GitHub. Use Vercel encrypted Environment Variables.',
    telegramCaution:'Use the existing @holistichouse_bot. Enable Secretary Mode in BotFather, then allow ONLY new chats under Telegram Chat Automation; the server cannot verify this chat scope.',
    pilotKeys:'For a safe Telegram pilot also set',
    globalKeys:'For real-client sending after testing, explicitly review',
    connectReady:'After setup, select Connect to verify your account.',
    instagramSetup:'@tao.ideas only · switch to Professional, enable Connected Tools message access, authorize the Meta Instagram Business Login messaging permission, subscribe messages on the official app, then Connect. DMs and story replies are not Instagram comments. Older chats are not guaranteed to sync.',
  },
  ru:{
    intro:'Пока нет подключённых каналов. Подготовьте их здесь — сообщения клиентам не отправляются.',
    instructions:'Как подключить',missing:'Не хватает настроек сервера',configured:'Ключи добавлены — проверьте доступ провайдера',
    disabled:'Активация канала выключена',approval:'Отправка клиентам отключена до подтверждённого теста',
    pilot:'Пилот: Telegram доступен только одному разрешённому тестовому аккаунту',
    waPilotRegistered:'WhatsApp подключён для подтверждения личности · отправка выключена',
    testHint:'Сначала проведите одну тестовую переписку и проверьте получение ответа.',
    channelKeys:'Переменные в Vercel Production',copyUrl:'Копировать адрес webhook',
    copied:'Адрес webhook скопирован',copyError:'Не удалось скопировать. Адрес указан ниже.',
    openPortal:'Открыть официальный кабинет',notVerified:'Не передавайте токены в чат или GitHub. Добавляйте их только в секретные Environment Variables Vercel.',
    telegramCaution:'Используйте существующего @holistichouse_bot. Включите Secretary Mode в BotFather, затем разрешите ТОЛЬКО новые чаты в Telegram Chat Automation; сервер не видит эту настройку.',
    pilotKeys:'Для безопасного Telegram-теста дополнительно задайте',
    globalKeys:'Для отправки клиентам после теста отдельно согласуйте',
    connectReady:'После настройки нажмите «Подключить» для проверки аккаунта.',
    instagramSetup:'Только @tao.ideas · профессиональный аккаунт, доступ к сообщениям для Connected Tools, разрешение Meta Instagram Business Login на Direct, подписка приложения на messages. Затем «Подключить». Комментарии не являются Direct; история старых переписок не гарантирована.',
  },
  es:{
    intro:'Aún no hay canales conectados. Prepáralos aquí sin enviar mensajes a clientes.',
    instructions:'Cómo conectar',missing:'Falta configuración del servidor',configured:'Credenciales cargadas; verifica el proveedor',
    disabled:'La activación del canal está deshabilitada',approval:'El envío público está desactivado hasta completar la prueba',
    pilot:'Piloto: solo una cuenta de prueba autorizada puede usar Telegram',
    waPilotRegistered:'WhatsApp conectado para verificar identidad · envío desactivado',
    testHint:'Realiza una conversación de prueba controlada antes de activar respuestas reales.',
    channelKeys:'Variables del servidor en Vercel Production',copyUrl:'Copiar URL del webhook',
    copied:'URL copiada',copyError:'No se pudo copiar. Usa la URL mostrada.',
    openPortal:'Abrir configuración oficial',notVerified:'No compartas tokens en el chat ni en GitHub. Usa Environment Variables cifradas en Vercel.',
    telegramCaution:'Usa el @holistichouse_bot existente. Activa Secretary Mode en BotFather y permite SOLO chats nuevos en Telegram Chat Automation; el servidor no puede comprobar este ajuste.',
    pilotKeys:'Para un piloto seguro en Telegram configura también',
    globalKeys:'Para clientes reales, revisa por separado',
    connectReady:'Después de configurar, pulsa Conectar para verificar la cuenta.',
    instagramSetup:'Solo @tao.ideas · cuenta profesional, acceso a mensajes para Connected Tools, permiso de mensajes de Instagram Business Login y suscripción a messages. Después pulsa Conectar. Los comentarios no son DMs y el historial antiguo no está garantizado.',
  },
}
const officialPortal={
  telegram:'https://t.me/BotFather',
  whatsapp:'https://developers.facebook.com/apps/',
  instagram:'https://developers.facebook.com/apps/',
  messenger:'https://developers.facebook.com/apps/',
}

const messageStatuses={
  received:{en:'Received',ru:'Получено',es:'Recibido'},
  processed:{en:'Processed',ru:'Обработано',es:'Procesado'},
  send_pending:{en:'Reply sending',ru:'Ответ отправляется',es:'Enviando respuesta'},
  provider_accepted:{en:'Reply accepted by Telegram',ru:'Telegram принял ответ',es:'Telegram aceptó la respuesta'},
  delivery_unknown:{en:'Reply delivery unknown — no auto retry',ru:'Доставка ответа неизвестна — без автоповтора',es:'Entrega desconocida — sin reintento automático'},
  draft:{en:'Draft',ru:'Черновик',es:'Borrador'},
  queued:{en:'Processing',ru:'Обрабатывается',es:'Procesando'},
  accepted:{en:'Accepted by provider',ru:'Принято сервисом',es:'Aceptado por el proveedor'},
  delivered:{en:'Delivered',ru:'Доставлено',es:'Entregado'},
  read:{en:'Read',ru:'Прочитано',es:'Leído'},
  failed:{en:'Not sent',ru:'Не отправлено',es:'No enviado'},
  blocked:{en:'Blocked',ru:'Заблокировано',es:'Bloqueado'},
  unknown:{en:'Unconfirmed — do not resend',ru:'Не подтверждено — не повторяйте',es:'Sin confirmar — no reenviar'},
}
const statusLabel=(status,locale)=>messageStatuses[status]?.[locale]||status
// Photo-only Telegram events carry a private attachment, not display text.
const photoOnlyMessage=/^\[(?:Voluntary photo attached for private review|Additional voluntary photo|Client portrait photo, shared voluntarily for private review|ME-GOAL-OBSTACLE drawing, shared voluntarily for private review|Additional voluntary drawing\/photo)\]$/
function mergeThreadPages(older=[],fresh=[]){
  const index=new Map(older.map(thread=>[thread.id,thread]))
  for(const thread of fresh)index.set(thread.id,thread)
  return [...index.values()].sort((a,b)=>{
    const dates=Date.parse(b.lastMessageAt)-Date.parse(a.lastMessageAt)
    return dates||b.id.localeCompare(a.id)
  })
}
function postgresMicroseconds(stamp){
  const fraction=String(stamp).match(/\.(\d+)/)?.[1]
  return fraction?Number(fraction.padEnd(6,'0')):0
}
function mergeMessagePages(older=[],fresh=[]){
  const index=new Map(older.map(message=>[message.id,message]))
  for(const message of fresh)index.set(message.id,message)
  return [...index.values()].sort((a,b)=>{
    const dates=Date.parse(a.createdAt)-Date.parse(b.createdAt)
    // The DB cursor keeps PostgreSQL microseconds. A batch of course
    // events can share one JS millisecond but still has an exact order.
    return dates||postgresMicroseconds(a.createdAt)-postgresMicroseconds(b.createdAt)||a.id.localeCompare(b.id)
  })
}

const workflowCopy={
  en:{stage:'Contact stage',lead:'Interested',client:'Client',archived:'Archived',
    archiveConfirm:'Archive this contact? Replies will be disabled while archived.',
    followups:'Next actions',schedule:'Create task',complete:'Complete',noFollowups:'No open tasks.',
    reply:'Reply to client',call:'Call client',booking:'Follow up about booking',checkIn:'Check in',
    due:'Date',added:'Task saved.',completed:'Task completed.',
    note:'Internal note',noteHint:'Only business notes, no health information. Never sent to the client.',
    notePlaceholder:'Example: send information about available appointments',saveNote:'Save internal note',
    noteSaved:'Internal note saved.',failure:'Could not save. Refresh and try again.',
    conflict:'This contact changed in another tab. Refresh its data.',
    loadingThread:'Opening conversation…',notesBadge:'Internal · not sent',
    overview:'Contact workflow',stageSaved:'Contact updated.'},
  ru:{stage:'Статус контакта',lead:'Интересуется',client:'Клиент',archived:'Архив',
    archiveConfirm:'Перенести контакт в архив? Ответы этому контакту будут запрещены.',
    followups:'Следующие действия',schedule:'Создать задачу',complete:'Выполнено',noFollowups:'Открытых задач нет.',
    reply:'Ответить клиенту',call:'Позвонить',booking:'Уточнить запись',checkIn:'Связаться повторно',
    due:'Дата',added:'Задача создана.',completed:'Задача завершена.',
    note:'Внутренняя заметка',noteHint:'Только деловые заметки, без информации о здоровье. Клиенту не отправляется.',
    notePlaceholder:'Например: уточнить удобное время для консультации',saveNote:'Сохранить заметку',
    noteSaved:'Внутренняя заметка сохранена.',failure:'Не удалось сохранить. Обновите переписку.',
    conflict:'Контакт был изменён в другой вкладке. Обновите данные.',
    loadingThread:'Открываю переписку…',notesBadge:'Внутренняя · не отправлено',
    overview:'Работа с контактом',stageSaved:'Статус контакта обновлён.'},
  es:{stage:'Estado del contacto',lead:'Interesado',client:'Cliente',archived:'Archivado',
    archiveConfirm:'¿Archivar este contacto? Se bloquearán las respuestas.',
    followups:'Próximas acciones',schedule:'Crear tarea',complete:'Completar',noFollowups:'No hay tareas pendientes.',
    reply:'Responder al cliente',call:'Llamar',booking:'Confirmar reserva',checkIn:'Seguimiento',
    due:'Fecha',added:'Tarea creada.',completed:'Tarea completada.',
    note:'Nota interna',noteHint:'Solo notas profesionales, sin datos médicos. No se envía al cliente.',
    notePlaceholder:'Por ejemplo: confirmar una hora disponible',saveNote:'Guardar nota',
    noteSaved:'Nota interna guardada.',failure:'No se pudo guardar. Actualiza la conversación.',
    conflict:'El contacto cambió en otra pestaña. Actualiza los datos.',
    loadingThread:'Abriendo conversación…',notesBadge:'Interno · no enviado',
    overview:'Gestión del contacto',stageSaved:'Estado actualizado.'},
}
// Neutral replies only; explicit owner send is always required.
const quickReplies={
  en:[
    {label:'Thank you',text:'Thank you for reaching out. I can share available appointment times.'},
    {label:'Scheduling',text:'Which day would work best for a conversation?'},
    {label:'Program details',text:'Thank you for your interest. I can share the program details.'},
  ],
  ru:[
    {label:'Благодарность',text:'Спасибо, что написали. Могу предложить свободное время для встречи.'},
    {label:'Уточнить время',text:'Какой день вам удобен для разговора?'},
    {label:'О программе',text:'Спасибо за интерес. Могу прислать описание программы.'},
  ],
  es:[
    {label:'Gracias',text:'Gracias por escribirnos. Puedo compartir los horarios disponibles.'},
    {label:'Horario',text:'¿Qué día te vendría mejor para conversar?'},
    {label:'Programa',text:'Gracias por tu interés. Puedo compartir los detalles del programa.'},
  ],
}
const workflowErrors={
  TELEGRAM_BOT_IDENTITY_MISMATCH:{en:'This token belongs to a different Telegram bot. Check the dedicated BotFather token.',ru:'Этот токен принадлежит другому боту. Проверьте токен в BotFather.',es:'El token pertenece a otro bot. Comprueba el token dedicado en BotFather.'},
  PRIVATE_CONTENT_BLOCKED:{en:'Remove private report links or medical details.',ru:'Уберите приватные ссылки и медицинские сведения.',es:'Elimina enlaces privados o datos médicos.'},
  NOTE_DAILY_LIMIT:{en:'Daily limit of internal notes reached.',ru:'Достигнут суточный лимит заметок.',es:'Límite diario de notas alcanzado.'},
  CRM_FOLLOWUP_LIMIT:{en:'This contact has too many open tasks.',ru:'У этого контакта слишком много открытых задач.',es:'Este contacto tiene demasiadas tareas pendientes.'},
  INVALID_FOLLOWUP:{en:'Check the task type and date.',ru:'Проверьте вид действия и дату.',es:'Comprueba el tipo de tarea y la fecha.'},
  INVALID_MESSAGE:{en:'Check the text and length.',ru:'Проверьте текст и его длину.',es:'Comprueba el texto y la longitud.'},
  CRM_CONTACT_ARCHIVED:{en:'This contact is archived.',ru:'Контакт находится в архиве.',es:'Contacto archivado.'},
  INSTAGRAM_ACCOUNT_MISMATCH:{en:'The token is not for the verified @tao.ideas professional account.',ru:'Токен не принадлежит подтверждённому профессиональному аккаунту @tao.ideas.',es:'El token no corresponde a la cuenta profesional @tao.ideas.'},
  INSTAGRAM_MESSAGES_NOT_SUBSCRIBED:{en:'Subscribe the Instagram account to messages in Meta developer settings.',ru:'Подпишите аккаунт Instagram на события messages в Meta Developers.',es:'Suscribe la cuenta de Instagram a messages en Meta Developers.'},
  MESSENGER_DAILY_LIMIT:{en:'Daily message limit reached.',ru:'Достигнут суточный лимит сообщений.',es:'Límite diario de mensajes alcanzado.'},
}
function torontoTomorrow(now=new Date()){
  const d=new Date(now.getTime()+86400000)
  const parts=new Intl.DateTimeFormat('en-US',{
    timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',
  }).formatToParts(d)
  const get=type=>parts.find(part=>part.type===type)?.value||''
  return [get('year'),get('month'),get('day')].join('-')
}
function replyReason(reason,lang){
  const labels={
    CUSTOMER_MUST_START:{en:'Customer must message first',ru:'Клиент должен написать первым',es:'El cliente debe escribir primero'},
    REPLY_WINDOW_CLOSED:{en:'Response window closed',ru:'Окно ответа закрыто',es:'Ventana de respuesta cerrada'},
    CONTACT_BLOCKED:{en:'Contact opted out',ru:'Контакт заблокировал сообщения',es:'Contacto bloqueado'},
    CHANNEL_NOT_CONNECTED:{en:'Provider not connected',ru:'Канал ещё не подключён',es:'Canal no conectado'},
    CONSENT_REQUIRED:{en:'Client must confirm /agree in Telegram. Refresh this chat afterward.',ru:'Клиенту нужно подтвердить /agree в Telegram. Затем обновите чат.',es:'El cliente debe confirmar /agree en Telegram. Actualiza el chat después.'},
    REPLY_BLOCKED:{en:'Reply blocked. Check consent and channel status.',ru:'Отправка заблокирована. Проверьте согласие и канал.',es:'Respuesta bloqueada. Revisa el consentimiento y el canal.'},
    PROVIDER_REJECTED:{en:'Provider rejected this message; check the channel.',ru:'Провайдер отклонил сообщение. Проверьте канал.',es:'El proveedor rechazó el mensaje. Revisa el canal.'},
    PROVIDER_STATUS_UNKNOWN:{en:'Delivery result unknown. Do not resend automatically.',ru:'Результат отправки неизвестен. Не повторяйте автоматически.',es:'Resultado desconocido. No reenvíes automáticamente.'},
    TEST_RECIPIENT_ONLY:{en:'This channel is limited to approved test recipients.',ru:'Канал ограничен разрешёнными тестовыми получателями.',es:'El canal está limitado a destinatarios de prueba autorizados.'},
  }
  return labels[reason]?.[lang]||reason||''
}
export default function CrmMessengerPanel({accountId,locale='en',onCrmChange,onThreadsLoaded,initialThreadId='',initialThreadSequence=0,compact=false,onOpenChange,conversationOnly=false,onPortraitFound,refreshNonce=0}){
  const lang=copy[locale]?locale:'en',t=copy[lang],w=workflowCopy[lang]
  const [data,setData]=useState(null),[active,setActive]=useState(''),[text,setText]=useState('')
  const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [botCheck,setBotCheck]=useState(null)
  const [noticeBusy,setNoticeBusy]=useState(false)
  const [noticeFeedback,setNoticeFeedback]=useState('')
  const [copiedChannel,setCopiedChannel]=useState('')
  const pendingRequest=useRef(null)
  const focusRefreshAt=useRef(0)
  const parentRefreshSeen=useRef(refreshNonce)
  const pendingNote=useRef(null)
  const pendingFollowup=useRef(null)
  const activeRef=useRef('')
  const [threadLoading,setThreadLoading]=useState(false)
  const [noteText,setNoteText]=useState('')
  const [followupKind,setFollowupKind]=useState('reply')
  const [dueOn,setDueOn]=useState(()=>torontoTomorrow())
  const [search,setSearch]=useState('')
  const [channelFilter,setChannelFilter]=useState('all')
  const [unreadOnly,setUnreadOnly]=useState(false)
  const [threadsBusy,setThreadsBusy]=useState(false)
  const [messagesBusy,setMessagesBusy]=useState(false)
  const [needsReplyOnly,setNeedsReplyOnly]=useState(false)
  const [showSettings,setShowSettings]=useState(false)
  const [showFilters,setShowFilters]=useState(false)
  const [showTools,setShowTools]=useState(false)
  const [showQuickReplies,setShowQuickReplies]=useState(false)
  const [showContactCard,setShowContactCard]=useState(false)
  useEffect(()=>{onOpenChange?.(Boolean(active))},[active,onOpenChange])
  useEffect(()=>{
    if(!showSettings)return
    const onEscape=event=>{if(event.key==='Escape')setShowSettings(false)}
    document.addEventListener('keydown',onEscape)
    return()=>document.removeEventListener('keydown',onEscape)
  },[showSettings])
  const load=useCallback(async(threadId='',signal,{threadsBefore=null,messagesBefore=null}={})=>{
    const params=new URLSearchParams()
    if(threadId)params.set('thread',threadId)
    if(threadsBefore)params.set('threadsBefore',threadsBefore)
    if(messagesBefore)params.set('messagesBefore',messagesBefore)
    const url='/api/app/crm/messenger'+(params.size?'?'+params.toString():'')
    const result=await fetch(url,{cache:'no-store',credentials:'same-origin',
      headers:{'X-HH-Account-Id':accountId},signal})
    if(!result.ok)throw new Error('UNAVAILABLE')
    const page=await result.json()
    if(!threadsBefore&&!messagesBefore&&Array.isArray(page.threads))
      onThreadsLoaded?.({loading:false,error:false,threads:page.threads,
        partial:Boolean(page.nextThreadsCursor)})
    return page
  },[accountId,onThreadsLoaded])
  useEffect(()=>{
    if(!accountId)return
    const ctrl=new AbortController()
    pendingRequest.current=null
    pendingNote.current=null
    pendingFollowup.current=null
    activeRef.current=''
    setData(null);setActive('');setText('');setNoteText('');setError('');setStatus('');setCopiedChannel('');setBotCheck(null)
    setSearch('');setChannelFilter('all');setUnreadOnly(false);setNeedsReplyOnly(false);setShowContactCard(false)
    setThreadsBusy(false);setMessagesBusy(false)
    load('',ctrl.signal).then(result=>{
      if(ctrl.signal.aborted)return
      if(!activeRef.current)setData(result)
      // Full CRM opens an unread conversation; compact Messenger opens the
      // conversation list first. Neither mode sends to a provider on open.
      if(initialThreadId){
        if(activeRef.current!==initialThreadId)void selectThread(initialThreadId)
      }else if(!activeRef.current&&!compact){
        const next=result.threads?.find(item=>item.needsReply||Number(item.unreadCount)>0)||
          result.threads?.[0]
        if(next?.id)void selectThread(next.id)
      }
    }).catch(e=>{
      if(e.name!=='AbortError'&&!activeRef.current){
        setError('unavailable')
        onThreadsLoaded?.({loading:false,error:true,threads:[],partial:false})
      }
    })
    return ()=>ctrl.abort()
  },[accountId,load,initialThreadId,initialThreadSequence,onThreadsLoaded])
  // Parent refresh reloads in place rather than remounting the editor.
  useEffect(()=>{
    if(!accountId||busy||threadLoading||parentRefreshSeen.current===refreshNonce)return
    parentRefreshSeen.current=refreshNonce
    void refresh(activeRef.current)
  },[accountId,refreshNonce,busy,threadLoading,load])
  // No always-on push: refresh an OPEN, VISIBLE owner inbox every 45 seconds.
  useEffect(()=>{
    if(!accountId)return
    const timer=window.setInterval(()=>{
      if(document.visibilityState!=='visible'||busy||threadLoading)return
      const now=Date.now()
      if(now-focusRefreshAt.current<40000)return
      focusRefreshAt.current=now
      void refresh(activeRef.current)
    },45000)
    return ()=>window.clearInterval(timer)
  },[accountId,load,busy,threadLoading])
  // Refresh immediately on focus; never poll while the tab is hidden.
  useEffect(()=>{
    if(!accountId)return
    const onVisible=()=>{
      if(document.visibilityState!=='visible')return
      const now=Date.now()
      if(now-focusRefreshAt.current<4000)return
      focusRefreshAt.current=now
      void refresh(activeRef.current)
    }
    document.addEventListener('visibilitychange',onVisible)
    window.addEventListener('focus',onVisible)
    return()=>{
      document.removeEventListener('visibilitychange',onVisible)
      window.removeEventListener('focus',onVisible)
    }
  },[accountId,load])
  async function copyWebhook(channel){
    const url=data?.channels?.find(item=>item.channel===channel)?.callbackUrl
    if(!url)return
    try{
      if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(url)
      setCopiedChannel(channel)
    }catch{setStatus(setupText[lang].copyError)}
  }
  async function refresh(id=activeRef.current){
    try {
      const result=await load(id)
      if(id===activeRef.current){
        setData(previous=>{
          if(previous?.historyRevision>result.historyRevision)return previous
          const keepHistory=id&&previous?.historyRevision===result.historyRevision
          return {
            ...result,
            threads:mergeThreadPages(previous?.threads,result.threads),
            nextThreadsCursor:previous?.nextThreadsCursor===undefined
              ?result.nextThreadsCursor:previous.nextThreadsCursor,
            // An erasure invalidates previous pages of this conversation.
            messages:keepHistory?mergeMessagePages(previous?.messages,result.messages):result.messages,
            nextMessagesCursor:keepHistory&&previous?.messages?.length>result.messages.length
              ?previous.nextMessagesCursor:result.nextMessagesCursor,
          }
        })
        setError('')
      }
    }catch{if(id===activeRef.current)setError('unavailable')}
  }
  async function selectThread(id){
    activeRef.current=id
    pendingRequest.current=null
    pendingNote.current=null
    pendingFollowup.current=null
    setActive(id);setText('');setNoteText('');setStatus('');setError('')
    setShowTools(false);setShowQuickReplies(false);setShowContactCard(false)
    setThreadLoading(true)
    // Never display messages belonging to the previous client while B is loading.
    setData(previous=>previous?{...previous,messages:[],followups:[],nextMessagesCursor:null}:previous)
    try{
      const result=await load(id)
      if(activeRef.current===id){
        setData(previous=>({
          ...result,
          threads:mergeThreadPages(previous?.threads,result.threads),
          nextThreadsCursor:previous?.nextThreadsCursor===undefined
            ?result.nextThreadsCursor:previous.nextThreadsCursor,
        }))
        // Portraits remain behind the existing authenticated CRM photo proxy.
        const portrait=[...(result.messages||[])].reverse().find(m=>m.photo&&m.photoPurpose==='portrait')
        if(portrait&&result.threads?.some(thread=>thread.id===id&&['telegram','telegram_business'].includes(thread.transport||thread.channel)))
          onPortraitFound?.({threadId:id,messageId:portrait.id})
        setError('')
      }
    }catch{if(activeRef.current===id)setError('unavailable')}
    finally{if(activeRef.current===id)setThreadLoading(false)}
  }
  function backToList(){
    activeRef.current=''
    setActive('');setText('');setStatus('');setThreadLoading(false)
    setShowTools(false);setShowQuickReplies(false)
    pendingRequest.current=null
  }
  async function loadMoreThreads(){
    const cursor=data?.nextThreadsCursor,selectedId=activeRef.current
    if(!cursor||threadsBusy)return
    setThreadsBusy(true)
    try{
      const page=await load('',undefined,{threadsBefore:cursor})
      if(selectedId!==activeRef.current)return
      setData(previous=>previous?{
        ...previous,threads:mergeThreadPages(previous.threads,page.threads),
        nextThreadsCursor:page.nextThreadsCursor,
      }:previous)
    }catch{if(selectedId===activeRef.current)setStatus(t.historyError)}
    finally{setThreadsBusy(false)}
  }
  async function loadOlderMessages(){
    const threadId=activeRef.current,cursor=data?.nextMessagesCursor
    if(!threadId||!cursor||messagesBusy)return
    setMessagesBusy(true)
    try{
      const page=await load(threadId,undefined,{messagesBefore:cursor})
      if(threadId!==activeRef.current)return
      setData(previous=>previous&&previous.historyRevision===page.historyRevision?{
        ...previous,
        threads:mergeThreadPages(previous.threads,page.threads),
        messages:mergeMessagePages(page.messages,previous.messages),
        nextMessagesCursor:page.nextMessagesCursor,
      }:previous)
    }catch{if(threadId===activeRef.current)setStatus(t.historyError)}
    finally{setMessagesBusy(false)}
  }
  async function action(name,payload){
    if(busy)return null
    const requestThreadId=payload?.threadId||activeRef.current
    setBusy(true);setStatus('')
    try{
      const response=await fetch('/api/app/crm/messenger',{method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json','X-HH-Account-Id':accountId},
        body:JSON.stringify({action:name,payload})})
      const value=await response.json().catch(()=>({}))
      if(!response.ok)throw new Error(value.error||'UNAVAILABLE')
      await refresh(activeRef.current)
      if(['set_stage','create_followup','complete_followup'].includes(name))
        onCrmChange?.()
      return value
    }catch(e){
      if(activeRef.current===requestThreadId)
        setStatus(e.message==='CONFLICT'?w.conflict:
          workflowErrors[e.message]?.[lang]||replyReason(e.message,lang)||w.failure)
      return null
    }
    finally{setBusy(false)}
  }
  async function send(){
    const body=text.trim(),threadId=activeRef.current
    if(!threadId||!body)return
    // Keep the same idempotency key after a lost HTTP reply, network failure
    // or an uncertain provider response. Repeated clicks must never create
    // another provider request for an unchanged draft.
    const old=pendingRequest.current
    const pending=(old&&old.threadId===threadId&&old.text===body)
      ?old:{threadId,text:body,id:crypto.randomUUID()}
    pendingRequest.current=pending
    const result=await action('send',{threadId,text:body,
      requestId:pending.id,purpose:'customer_reply'})
    if(!result||activeRef.current!==threadId)return
    if(result.status==='accepted'||result.status==='delivered'||result.status==='read'){
      setText('')
      pendingRequest.current=null
      setStatus(t.accepted)
    }else if(result.status==='failed'||result.status==='blocked'){
      // A terminal result can be retried with a new ID after the cause is fixed.
      // Uncertain/queued results keep their ID to prevent duplicate delivery.
      pendingRequest.current=null
      setStatus(result.status==='blocked'?replyReason(result.reason,lang)||t.sendError:t.sendError)
    }else setStatus(t.unknown)
  }

  async function saveNote(){
    const body=noteText.trim(),threadId=activeRef.current
    if(!threadId||!body)return
    const old=pendingNote.current
    const pending=old&&old.threadId===threadId&&old.text===body
      ?old:{threadId,text:body,id:crypto.randomUUID()}
    pendingNote.current=pending
    const result=await action('note',{threadId,noteId:pending.id,text:body})
    if(!result||activeRef.current!==threadId)return
    pendingNote.current=null
    setNoteText('')
    setStatus(w.noteSaved)
  }
  async function changeStage(nextValue){
    if(!selected||busy||nextValue===selected.lifecycle)return
    const threadId=selected.id
    if(nextValue==='archived'&&!window.confirm(w.archiveConfirm))return
    const result=await action('set_stage',{
      threadId,lifecycle:nextValue,expectedRevision:selected.contactRevision,
    })
    if(result&&activeRef.current===threadId)setStatus(w.stageSaved)
  }
  async function createFollowup(){
    if(!selected||!dueOn||busy)return
    const args={threadId:selected.id,kind:followupKind,dueOn}
    const old=pendingFollowup.current
    const pending=old&&old.threadId===args.threadId&&old.kind===args.kind&&old.dueOn===args.dueOn
      ?old:{...args,id:crypto.randomUUID()}
    pendingFollowup.current=pending
    const result=await action('create_followup',pending)
    if(result&&activeRef.current===args.threadId){pendingFollowup.current=null;setStatus(w.added)}
  }
  async function completeFollowup(item){
    if(!selected||busy)return
    const threadId=selected.id
    const result=await action('complete_followup',{
      threadId,id:item.id,expectedRevision:item.revision,
    })
    if(result&&activeRef.current===threadId)setStatus(w.completed)
  }
  const noticeActions={
    en:{button:'Recover missed enquiry alerts',busy:'Checking…',none:'No unattempted enquiry alerts.',
      off:'Pending enquiries cannot be delivered through Telegram currently.',
      result:(accepted,attempted)=>'Telegram accepted '+accepted+' of '+attempted+
        ' attempts. This does not confirm delivery or reading.',error:'Could not check missed alerts.'},
    ru:{button:'Проверить пропущенные уведомления',busy:'Проверка…',none:'Пропущенных попыток уведомления нет.',
      off:'Есть заявки, но отправка через Telegram сейчас недоступна.',
      result:(accepted,attempted)=>'Telegram принял '+accepted+' из '+attempted+
        ' попыток. Это не подтверждает доставку или прочтение.',error:'Не удалось проверить уведомления.'},
    es:{button:'Revisar avisos no enviados',busy:'Comprobando…',none:'No hay avisos pendientes sin intento.',
      off:'Hay solicitudes pero el envío por Telegram no está disponible.',
      result:(accepted,attempted)=>'Telegram aceptó '+accepted+' de '+attempted+
        ' intentos. No confirma entrega ni lectura.',error:'No se pudieron revisar los avisos.'},
  }[lang]
  async function recoverPendingNotices(){
    if(busy||noticeBusy||!accountId||!data)return
    setNoticeBusy(true);setNoticeFeedback('')
    try{
      const response=await fetch('/api/app/crm/notification-recovery',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'X-HH-Account-Id':accountId},
      })
      if(!response.ok)throw new Error('NOTICE_RECOVERY_UNAVAILABLE')
      const report=await response.json()
      if(report?.mode!=='manual_missing_claims_only'||
        !Number.isInteger(report.scanned)||!Number.isInteger(report.attempted)||
        !Number.isInteger(report.accepted))throw new Error('INVALID_NOTICE_RECOVERY')
      setNoticeFeedback(report.scanned===0?noticeActions.none:report.attempted===0?
        noticeActions.off:noticeActions.result(report.accepted,report.attempted))
    }catch{setNoticeFeedback(noticeActions.error)}
    finally{setNoticeBusy(false)}
  }
  const threads=data?.threads||[]
  const selected=threads.find(item=>item.id===active)
  const unread=threads.filter(item=>item.unreadCount>0).length
  const waitingReply=threads.filter(item=>item.needsReply).length
  const visibleThreads=threads.filter(item=>
    (channelFilter==='all'||(item.transport||item.channel)===channelFilter)
    &&(!unreadOnly||item.unreadCount>0)
    &&(!needsReplyOnly||item.needsReply)
    &&(!search.trim()||item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  )
  return <section className={conversationOnly?styles.detailOnly:styles.panel} aria-label={t.title}
    data-compact={compact||undefined}>
    {!conversationOnly&&<header className={styles.top}>
      {!compact&&<div><h3 id="crm-messenger-title">{t.title}</h3><p>{t.sub}</p></div>}
      <div className={styles.topActions}>
        {compact&&<button type="button" className={styles.settingsButton}
          aria-expanded={showSettings} aria-controls="hh-crm-channel-settings"
          onClick={()=>setShowSettings(value=>!value)}>
          <Settings2 size={16} aria-hidden="true"/>{t.channels}
          <span>{data?.accounts?.filter(item=>item.connected).length||0}/4</span>
        </button>}
        <button type="button" className={styles.plainButton}
          aria-label={noticeActions.button} title={noticeActions.button}
          disabled={busy||noticeBusy||!data} onClick={()=>void recoverPendingNotices()}>
          {compact?<BellRing size={17} aria-hidden="true"/>:
            noticeBusy?noticeActions.busy:noticeActions.button}
        </button>
        <button type="button" aria-label={t.refresh} className={styles.plainButton}
          disabled={busy} onClick={()=>refresh()}>
          {compact?<RefreshCw size={17} aria-hidden="true"/>:t.refresh}
        </button>
      </div>
    </header>}
    {!conversationOnly&&noticeFeedback&&<p className={styles.notice} role="status">{noticeFeedback}</p>}
    {!conversationOnly&&data&&data.accounts?.length===0&&
      <p className={styles.setupIntro}>{setupText[lang].intro}</p>}
    {!conversationOnly&&(!compact||showSettings)&&<div id="hh-crm-channel-settings" className={styles.settingsHost}>
      {compact&&<button type="button" className={styles.closeSettings}
        onClick={()=>setShowSettings(false)} aria-label={lang==='ru'?'Закрыть настройки':lang==='es'?'Cerrar ajustes':'Close settings'}>
        <X size={18} aria-hidden="true"/></button>}
    <details className={styles.channels} open={compact}>
      <summary>{t.channels} · {data?.accounts?.filter(item=>item.connected).length||0}/4 · {setupText[lang].instructions}</summary>
      <div className={styles.channelGrid}>
        {(data?.channels||['telegram','whatsapp','instagram','messenger'].map(channel=>({channel,providerConfigured:false,missingKeys:[]}))).map(channel=>{
          const guide=setupText[lang]
          const registered=data?.accounts?.find(a=>a.channel===channel.channel)
          const ok=registered?.connected===true
          const missing=channel.missingKeys||[]
          const isPilot=channel.channel==='telegram'&&channel.pilot
          const waRegistered=channel.channel==='whatsapp'&&channel.pilotConnectReady&&registered?.registered===true
          const statusLabel=ok?t.connected:waRegistered?guide.waPilotRegistered:missing.length?guide.missing:isPilot?guide.pilot:
            !channel.enabled?guide.disabled:
            !channel.liveApproved?guide.approval:guide.configured
          return <div className={styles.channel} key={channel.channel}>
            <strong>{names[channel.channel]}</strong>
            <span>{statusLabel}</span>
            {channel.channel==='telegram'&&ok&&isPilot&&channel.pilotLinks?.[lang]&&
              <div className={styles.pilotStart}>
                <a href={channel.pilotLinks[lang]} target="_blank"
                  rel="noopener noreferrer nofollow" referrerPolicy="no-referrer"
                  className={styles.pilotAction}>{t.pilotStart}</a>
                <p>{t.pilotSteps}</p>
              </div>}
            {channel.channel==='telegram'&&ok&&isPilot&&data?.guestInvites?.[lang]?.url&&
              <div className={styles.guestPilot}>
                <strong>{t.guestInviteTitle}</strong>
                <p>{t.guestInviteNote}</p>
                <button type="button" className={styles.guestPilotButton}
                  onClick={async()=>{
                    try{
                      await navigator.clipboard.writeText(data.guestInvites[lang].url)
                      setCopiedChannel('guest-pilot')
                    }catch{setCopiedChannel('')}
                  }}>
                  {copiedChannel==='guest-pilot'?t.guestInviteCopied:t.guestInviteCopy}
                </button>
                <small>{new Intl.DateTimeFormat(lang,{
                  timeStyle:'short',timeZone:'America/Toronto'
                }).format(new Date(data.guestInvites[lang].expiresAt))}</small>
              </div>}
            {channel.channel==='telegram'&&<button type="button" className={styles.copyButton}
              disabled={busy||missing.length>0||!channel.enabled}
              onClick={async()=>{
                setBotCheck(null)
                const checked=await action('verify_telegram',{channel:'telegram'})
                if(checked?.verified===true)setBotCheck(checked)
              }}>{t.verifyBot}</button>}
            {channel.channel==='telegram'&&botCheck?.verified&&<p role="status">
              {t.botVerified} · @{botCheck.username} ·
              {' '}{t.botStates[botCheck.webhookState]||t.botStates.unknown}
              {botCheck.webhookDeliveryError?' · '+t.botStates.unknown:''}
              {' · '}{botCheck.businessCapable?t.businessReady:t.businessMissing}
              {' · '}{botCheck.businessUpdatesReady===true?t.businessSubscribed:
                botCheck.businessUpdatesReady===false?t.businessNotSubscribed:t.businessSubscriptionUnknown}
              {' · '}{botCheck.businessAutoReplyServerEnabled?t.businessServerOn:t.businessServerOff}
            </p>}
            {channel.channel==='telegram'&&botCheck?.webhookState==='connected'&&
              botCheck.businessCapable===true&&botCheck.businessUpdatesReady!==true&&
              <button type="button" className={styles.copyButton} disabled={busy}
                onClick={async()=>{
                  const checked=await action('sync_telegram_business_updates',{channel:'telegram'})
                  if(checked?.verified===true)setBotCheck(checked)
                }}>{t.syncBusiness}</button>}
            {!ok&&!waRegistered&&<button type="button" disabled={busy||!channel.providerConfigured}
              onClick={()=>action('connect',{channel:channel.channel})}>{t.connect}</button>}
            <details className={styles.channelGuide}>
              <summary>{guide.instructions}</summary>
              <div className={styles.guideBody}>
                <a href={officialPortal[channel.channel]} target="_blank" rel="noopener noreferrer">{guide.openPortal}</a>
                {channel.channel==='telegram'&&<p>{guide.telegramCaution}</p>}
                {channel.channel==='instagram'&&<p>{guide.instagramSetup} <a href="https://www.instagram.com/tao.ideas/" target="_blank" rel="noopener noreferrer">@tao.ideas</a></p>}
                <p>{guide.notVerified}</p>
                <strong>{guide.channelKeys}</strong>
                {missing.length?<ul>{missing.map(key=><li key={key}><code>{key}</code></li>)}</ul>:
                  <p>{guide.configured}</p>}
                {!channel.enabled&&<code className={styles.settingKey}>{'HH_CRM_MSG_'+channel.channel.toUpperCase()+'_ENABLED=true'}</code>}
                {channel.channel==='telegram'&&<div className={styles.pilotKeys}>
                  <strong>{guide.pilotKeys}</strong>
                  <code>HH_CRM_MSG_TELEGRAM_PILOT_ENABLED=true</code>
                  <code>HH_CRM_MSG_TELEGRAM_PILOT_CHAT_ID</code>
                </div>}
                {!channel.liveApproved&&<p>{guide.globalKeys} <code>{channel.channel==='instagram'?'HH_CRM_MSG_INSTAGRAM_INBOX_APPROVED=true':'HH_CRM_MSG_PRODUCTION_APPROVED=true'}</code>.</p>}
                <span>{guide.testHint}</span>
                <code className={styles.callbackUrl}>{channel.callbackUrl||'https://holistichouse.vercel.app/api/app/crm/messenger/webhook/'+channel.channel}</code>
                <button type="button" className={styles.copyButton} onClick={()=>copyWebhook(channel.channel)}>
                  {copiedChannel===channel.channel?guide.copied:guide.copyUrl}
                </button>
                <p>{guide.connectReady}</p>
              </div>
            </details>
          </div>
        })}
      </div>
    </details>
    </div>}
    {!data&&!error&&<p role="status" className={styles.notice}>{t.loading}</p>}
    {error&&<p role="alert" className={styles.notice}>{t.failed}</p>}
    {data&&<div className={conversationOnly?styles.detailLayout:styles.layout}
      data-chat-open={Boolean(selected)}>
      {!conversationOnly&&<div className={styles.list} aria-label={t.customers}>
        <div className={styles.listHead}>
          <strong>{t.customers} <span className={styles.listCount}>{threads.length}</span></strong>
          {compact?<button type="button" className={styles.filterButton}
            aria-label={lang==='ru'?'Фильтры переписок':lang==='es'?'Filtrar conversaciones':'Conversation filters'}
            aria-expanded={showFilters} aria-controls="hh-crm-filter-options"
            onClick={()=>setShowFilters(value=>!value)}><SlidersHorizontal size={16} aria-hidden="true"/>
            {(unreadOnly||needsReplyOnly||channelFilter!=='all')&&<span aria-hidden="true">•</span>}
          </button>:<small>{t.waiting}: {unread} · {lang==='ru'?'Ждут ответа':lang==='es'?'Esperan respuesta':'Awaiting reply'}: {waitingReply}</small>}
        </div>
        <div className={styles.inboxFilters}>
          <label className={styles.searchField}>
            <Search size={17} aria-hidden="true"/>
            <input type="search" value={search} onChange={event=>setSearch(event.target.value)}
              aria-label={lang==='ru'?'Поиск переписок':lang==='es'?'Buscar conversaciones':'Search conversations'}
              placeholder={lang==='ru'?'Поиск клиента…':lang==='es'?'Buscar cliente…':'Search client…'} />
          </label>
          {(!compact||showFilters)&&<div className={styles.filtersExtra} id="hh-crm-filter-options">
            <select aria-label={lang==='ru'?'Канал сообщений':lang==='es'?'Canal de mensajes':'Message channel'}
              value={channelFilter} onChange={event=>setChannelFilter(event.target.value)}>
              <option value="all">{t.all}</option>
              {Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}
            </select>
            <label><input type="checkbox" checked={unreadOnly} onChange={event=>setUnreadOnly(event.target.checked)} />
              {lang==='ru'?'Непрочитанные':lang==='es'?'Sin leer':'Unread only'}</label>
            <label><input type="checkbox" checked={needsReplyOnly} onChange={event=>setNeedsReplyOnly(event.target.checked)} />
              {lang==='ru'?'Ждут ответа':lang==='es'?'Esperan respuesta':'Needs reply'}</label>
          </div>}
        </div>
        {visibleThreads.length===0&&<p className={styles.empty}>{threads.length===0?t.empty:lang==='ru'?'Нет совпадений среди загруженных диалогов. Можно загрузить ещё.':lang==='es'?'No hay coincidencias entre los diálogos cargados. Puedes cargar más.':'No matching loaded conversations. You can load more.'}</p>}
        {visibleThreads.map(thread=><button type="button" key={thread.id}
          className={active===thread.id?styles.threadActive:styles.thread} onClick={()=>selectThread(thread.id)}>
          <span className={styles.avatar} aria-hidden="true">{thread.name?.slice(0,1).toUpperCase()||'?'}</span>
          <span className={styles.threadInfo}><strong>{thread.name}</strong>
            <small>{names[thread.transport||thread.channel]} · {thread.lifecycle}{thread.linkedGoogleAccount?' · '+verifiedGoogleLabel[lang]:''}</small>
            {thread.selectedOfferId&&<small>
              {TELEGRAM_SERVICE_OPTIONS[thread.selectedOfferId]?.titles?.[lang]||thread.selectedOfferId}
              {serviceStageLabels[thread.serviceDialogueStage]?.[lang]
                ?' · '+serviceStageLabels[thread.serviceDialogueStage][lang]:''}
            </small>}
            {thread.needsReply&&<small className={styles.replyIndicator}>
              {lang==='ru'?'Нужно ответить':lang==='es'?'Responder':'Needs reply'}</small>}
          </span>
          {thread.unreadCount>0&&<span className={styles.count}>{thread.unreadCount}</span>}
        </button>)}
        {data.nextThreadsCursor&&<button type="button" className={styles.historyButton}
          disabled={threadsBusy||busy} onClick={loadMoreThreads}>
          {threadsBusy?t.loading:t.loadThreads}
        </button>}
      </div>}
      <div className={conversationOnly?styles.detailConversation:styles.conversation}>
        {!selected?<p className={styles.empty}>{t.select}</p>:showContactCard&&!conversationOnly?
          <MessagesContactCard key={accountId+':'+selected.id} accountId={accountId} locale={lang}
            item={{key:'crm:'+selected.id,kind:'crm',id:selected.id,contactId:selected.contactId,
              name:selected.name,source:names[selected.transport||selected.channel]}} onBack={()=>setShowContactCard(false)}/>:<>
          {(!conversationOnly||selected.unreadCount>0)&&<div className={styles.chatHeader}>
            {compact&&!conversationOnly&&<button type="button" className={styles.backButton} onClick={backToList}
              aria-label={lang==='ru'?'К списку переписок':lang==='es'?'Volver a conversaciones':'Back to conversations'}>
              <ArrowLeft size={19} aria-hidden="true"/></button>}
            {!conversationOnly&&<div className={styles.chatIdentity}>
              <strong>{selected.name}</strong>
              <span>{names[selected.transport||selected.channel]} · {selected.reply.ok?(lang==='ru'?'Ответ доступен':lang==='es'?'Respuesta disponible':'Reply available'):replyReason(selected.reply.reason,lang)}</span>
            </div>}
            {selected.unreadCount>0&&<button disabled={busy} type="button"
              className={styles.plainButton} aria-label={t.read} title={t.read}
              onClick={()=>action('read',{threadId:selected.id})}>
              <CheckCheck size={18} aria-hidden="true"/>
              <span className={styles.readLabel}>{t.read}</span>
            </button>}
          </div>}
          {!conversationOnly&&<div className={styles.contactActions}>
            <label>{w.stage}
              <select value={selected.lifecycle} disabled={busy||threadLoading}
                onChange={event=>changeStage(event.target.value)}>
                <option value="lead">{w.lead}</option>
                <option value="client">{w.client}</option>
                <option value="archived">{w.archived}</option>
              </select>
            </label>
            <button type="button" className={styles.profileAction} onClick={()=>setShowContactCard(true)}>
              {lang==='ru'?'Карточка':lang==='es'?'Ficha':'Client card'}
            </button>
            {compact&&<button type="button" className={styles.toolsButton}
              aria-expanded={showTools} aria-controls="hh-crm-conversation-tools"
              onClick={()=>setShowTools(value=>!value)}>
              {lang==='ru'?'Действия':lang==='es'?'Acciones':'Actions'}
            </button>}
            {!compact&&<span className={styles.smallHint}>{selected.suppressed?
              (lang==='ru'?'Общение заблокировано':lang==='es'?'Contacto bloqueado':'Contact blocked'):
              w.overview}</span>}
          </div>}
          {['telegram','whatsapp'].includes(selected.channel)&&<div className={styles.contactActions}
            aria-label={lang==='ru'?'Управление беседой':lang==='es'?'Control de conversación':'Conversation control'}>
            <button type="button" className={styles.profileAction}
              disabled={busy||threadLoading}
              aria-pressed={selected.humanTakeover===true}
              onClick={()=>void action('set_human_takeover',{threadId:selected.id,enabled:!selected.humanTakeover})}>
              {selected.humanTakeover
                ?(lang==='ru'?'Вернуть боту':lang==='es'?'Devolver al bot':'Return to bot')
                :(lang==='ru'?'Отвечаю лично':lang==='es'?'Responder personalmente':'I’ll reply personally')}
            </button>
            <small role="status">{selected.humanTakeover
              ?(lang==='ru'?'Бот приостановлен для этого клиента':lang==='es'?'Bot pausado para este cliente':'Bot paused for this client')
              :(lang==='ru'?'Бот может продолжать диалог':lang==='es'?'El bot puede continuar':'Bot may continue')}
              {!selected.historyShared&&' · '+(lang==='ru'?'Клиент должен разрешить передачу следующих сообщений: /share_chat':
                lang==='es'?'Para compartir mensajes: /share_chat':'To share next messages: /share_chat')}</small>
          </div>}
          <div className={styles.messages} role="log" aria-live="polite" aria-busy={threadLoading}>
            {threadLoading&&<p className={styles.empty}>{w.loadingThread}</p>}
            {!threadLoading&&data?.nextMessagesCursor&&<button type="button"
              className={styles.historyButton} disabled={messagesBusy||busy}
              onClick={loadOlderMessages}>{messagesBusy?t.loading:t.loadMessages}</button>}
            {!threadLoading&&(data?.messages||[]).map(m=><div key={m.id}
              className={m.direction==='note'?styles.internalNote:m.direction==='out'?styles.outbound:styles.inbound}>
              {m.direction==='note'&&!m.courseEvent&&<strong className={styles.noteBadge}>{w.notesBadge}</strong>}
              {m.sender==='bot'&&<small>{lang==='ru'?'Ответ бота':lang==='es'?'Respuesta del bot':'Bot reply'}</small>}
              {m.courseEvent&&<ReikiCourseEvent event={m.courseEvent} locale={lang}/>}
              {!m.courseEvent&&(!m.photo||!photoOnlyMessage.test(String(m.text||'').trim()))&&<p>{m.text}</p>}
              {m.photo&&['telegram','whatsapp'].includes(selected.channel)&&<CrmTelegramPhoto
                accountId={accountId} threadId={selected.id} messageId={m.id} locale={lang}
                purpose={m.photoPurpose==='drawing'?'drawing':'portrait'}/>}
              <small>{new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short',timeZone:'America/Toronto'}).format(new Date(m.courseEvent?.occurredAt||m.createdAt))}
                {m.direction==='note'?'': ' · '+statusLabel(m.status,lang)}</small>
              {m.failure?.code&&<small>{replyReason(m.failure.code,lang)||t.sendError}</small>}
            </div>)}
          </div>
          {!conversationOnly&&(!compact||showTools)&&<div className={styles.workflowActions} id="hh-crm-conversation-tools">
            <details className={styles.actionDetails}>
              <summary>{w.followups} · {(data?.followups||[]).length}</summary>
              <div className={styles.actionBody}>
                {(data?.followups||[]).length===0&&<p className={styles.smallHint}>{w.noFollowups}</p>}
                {(data?.followups||[]).map(item=><div className={styles.followupRow} key={item.id}>
                  <span>{({
                    reply:w.reply,call:w.call,booking:w.booking,check_in:w.checkIn,
                  })[item.kind]||item.kind} · {item.dueOn}</span>
                  <button type="button" disabled={busy} onClick={()=>completeFollowup(item)}>{w.complete}</button>
                </div>)}
                <div className={styles.taskForm}>
                  <label>{w.followups}
                    <select value={followupKind} disabled={busy}
                      onChange={event=>{setFollowupKind(event.target.value);pendingFollowup.current=null}}>
                      <option value="reply">{w.reply}</option>
                      <option value="call">{w.call}</option>
                      <option value="booking">{w.booking}</option>
                      <option value="check_in">{w.checkIn}</option>
                    </select>
                  </label>
                  <label>{w.due}
                    <input type="date" value={dueOn} disabled={busy}
                      onChange={event=>{setDueOn(event.target.value);pendingFollowup.current=null}}/>
                  </label>
                  <button type="button" disabled={busy||!dueOn} onClick={createFollowup}>{w.schedule}</button>
                </div>
              </div>
            </details>
            <details className={styles.actionDetails}>
              <summary>{w.note}</summary>
              <div className={styles.actionBody}>
                <p className={styles.smallHint}>{w.noteHint}</p>
                <textarea value={noteText} maxLength={800} rows={2} disabled={busy}
                  placeholder={w.notePlaceholder} aria-label={w.note}
                  onChange={event=>{
                    if(pendingNote.current&&pendingNote.current.text!==event.target.value.trim())pendingNote.current=null
                    setNoteText(event.target.value)
                  }}/>
                <button type="button" disabled={busy||!noteText.trim()} onClick={saveNote}>{w.saveNote}</button>
              </div>
            </details>
          </div>}
          <div className={styles.compose}>
            <label className={conversationOnly?styles.srOnly:undefined} htmlFor="crm-messenger-compose">{t.reply}</label>
            {compact&&!conversationOnly&&<button type="button" className={styles.repliesToggle}
              aria-expanded={showQuickReplies} aria-controls="hh-crm-quick-replies"
              onClick={()=>setShowQuickReplies(value=>!value)}>
              {lang==='ru'?'Шаблоны':lang==='es'?'Respuestas rápidas':'Quick replies'}
            </button>}
            {!conversationOnly&&(!compact||showQuickReplies)&&<div id="hh-crm-quick-replies" className={styles.quickReplies}
              role="group" aria-label={lang==='ru'?'Быстрые ответы':lang==='es'?'Respuestas rápidas':'Quick replies'}>
              {quickReplies[lang].map(item=><button type="button" key={item.label}
                disabled={busy||threadLoading||!selected.reply.ok}
                onClick={()=>{pendingRequest.current=null;setText(item.text);setShowQuickReplies(false)}}>{item.label}</button>)}
            </div>}
            {(conversationOnly||compact)&&status&&<p className={styles.composeNotice} role="status">{status}</p>}
            <textarea id="crm-messenger-compose" value={text} disabled={!selected.reply.ok||busy||threadLoading}
              maxLength={1200} rows={conversationOnly?2:compact?1:3} onChange={e=>{
                if(pendingRequest.current&&pendingRequest.current.text!==e.target.value.trim())
                  pendingRequest.current=null
                setText(e.target.value)
              }} placeholder={conversationOnly||compact?(lang==='ru'?'Написать сообщение…':lang==='es'?'Escribe un mensaje…':'Write a message…'):t.manual}/>
            <button disabled={busy||threadLoading||!selected.reply.ok||!text.trim()}
              type="button" onClick={send} aria-label={t.send}>
              {conversationOnly||compact?<Send size={20} aria-hidden="true"/>:t.send}
            </button>
            {!selected.reply.ok&&<small>{replyReason(selected.reply.reason,lang)}</small>}
            {selected.reply.ok&&<div className={styles.salesbotAssistSlot}>
              <CrmSalesbotAssist key={`${accountId}:${selected.id}`} accountId={accountId}
                threadId={selected.id} locale={lang} disabled={busy||threadLoading}
                iconOnly={conversationOnly}
                onInsert={draft=>{
                  // Nothing is sent here; the owner must review and press Send.
                  if(activeRef.current!==selected.id||busy||threadLoading||!selected.reply.ok)return false
                  if(text.trim()&&!window.confirm(lang==='ru'?'Заменить текущий черновик?':
                    lang==='es'?'¿Reemplazar el borrador actual?':'Replace your current draft?'))return false
                  pendingRequest.current=null
                  setText(draft)
                  return true
                }}/>
            </div>}
          </div>
        </>}
      </div>
    </div>}
    {!conversationOnly&&!compact&&status&&<p role="status" className={styles.notice}>{status}</p>}
    {!compact&&!conversationOnly&&<p className={styles.disclaimer}>{t.manual}</p>}
  </section>
}
