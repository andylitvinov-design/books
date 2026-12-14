'use client'

import Link from 'next/link'
import {useEffect, useMemo, useState} from 'react'
import {CalendarClock, CalendarDays, Check, CheckCheck, CircleAlert, Copy, Download, Edit3, FileText, Megaphone, Plus, RefreshCcw, Send, ShieldCheck, Trash2} from 'lucide-react'
import {listGrowthStudioPostsAction,updateGrowthStudioPostAction,publishGrowthTelegramNowAction,publishGrowthInstagramNowAction,publishGrowthFacebookNowAction,getGrowthInstagramInsightsAction} from '@/app/admin/growth-studio/actions'
import GrowthStudioBulk from './growth-studio-bulk'
import GrowthStudioManualInbox from './growth-studio-manual-inbox'
import GrowthStudioEvergreen from './growth-studio-evergreen'
import GrowthStudioSourcePicker from './growth-studio-source-picker'
import {nextManualSlot,findManualTimeConflicts,buildManualCalendarIcs} from '@/lib/growth-studio/manual-calendar.mjs'
import GrowthStudioConnections from './growth-studio-connections'
import {CHANNEL_CAPABILITIES,reviewGrowthPublication,publicationStatusLabel} from '@/lib/growth-studio/channel-capabilities.mjs'
import {pinnedInstagramDestination} from '@/lib/growth-studio/carmen-instagram-campaign.mjs'
import {GROWTH_INSTAGRAM_ACCOUNT_TARGETS} from '@/lib/growth-studio/instagram-accounts.mjs'
import {instagramPublishReadiness,facebookPagePublishReadiness} from '@/lib/growth-studio/instagram-publish-readiness.mjs'
import {getInstagramManualHandoff} from '@/lib/growth-studio/instagram-manual-handoff.mjs'
import {GROWTH_BRANDS,GROWTH_CHANNELS,GROWTH_LANGUAGES,publicCampaignLink,orderGrowthPosts} from '@/lib/growth-studio/model.mjs'
import {analyzeGrowthSocialSeo} from '@/lib/growth-studio/social-seo.mjs'
import styles from './growth-studio.module.css'

const BRANDS={holistic_house:'Holistic House',toronto_tantra:'TorontoTantra',psitrends:'PsiTrends',carmen:'Carmen'}
const CHANNELS={
  instagram:'Instagram',facebook:'Facebook',telegram:'Telegram',youtube:'YouTube',
  linkedin:'LinkedIn',threads:'Threads',bluesky:'Bluesky',pinterest:'Pinterest',
  tiktok:'TikTok',eventbrite:'Eventbrite',meetup:'Meetup',manual:'Manual / Other',
  twitter:'X / Twitter',google_business:'Google Business Profile',mastodon:'Mastodon',wordpress:'WordPress',
}
const COPY={
  en:{
    heading:'Content command center',sub:'Prepare public posts quickly, with a clear review before any manual or connected publishing.',
    quickTitle:'Create one post',quickGuide:'Choose a channel, write the title and caption, then save a draft. No social platform is contacted.',
    quickStart:'Create draft',quickPosts:'Open saved posts',storagePending:'Draft storage not yet verified. If this persists, open Connections below and retry its Redis check.',refreshStore:'Reload stored drafts',
    storagePassed:'Protected draft storage verified',moreOptions:'Extra options · brand, language, media and calendar',
    advancedHint:'Optional public content only. Changes to an approved post require a fresh review.',
    draft:'Draft',approved:'Approved',planned_manual:'Manual plan',archived:'Archived',manual_done:'Manually marked done · unverified',
    sending:'Sending — do not retry',published:'Published (provider confirmed)',delivery_unknown:'Delivery uncertain — verify the social account before any retry',
    instagramPublish:'Publish now to Instagram',instagramStoryPublish:'Publish this Story now',instagramStoryResume:'Check Story processing and continue',instagramReelPublish:'Publish this Reel now',instagramReelResume:'Check Reel processing and continue',instagramConfirm:'Publish this exact JPEG post to the selected Instagram account now?',instagramStoryConfirm:'Publish this exact Story to the selected Instagram Business account? Text and links must already be rendered into the photo/video.',instagramReelConfirm:'Publish this exact Reel to the selected Instagram account now, in Reels and Feed? Verify the public MP4 and caption.',instagramSent:'Instagram confirmed publication and returned a post link.',instagram_delivery_unknown:'Instagram delivery is uncertain. Do not retry; inspect the account before taking further action.',instagram_publishing_disabled:'Instagram publishing is disabled until its protected server flag is enabled after commissioning.',instagram_account_not_connected:'Connect and verify this Instagram account in Connections first.',instagram_media_preflight_failed:'Instagram needs a public JPEG (Feed), JPEG/MP4 (Story), or MP4 (Reel). Check public access, MIME and file size.',meta_story_business_required:'Stories require an Instagram Business profile linked to a Facebook Page; a Creator profile cannot publish Stories through this Meta API.',instagram_invalid_approved_post:'Approve this exact Instagram post and select its destination first.',meta_not_configured:'Meta App ID and App Secret are not configured in Vercel Production yet.',meta_account_not_connected:'The selected Meta/Page/Instagram account is not verified. Reconnect it in Connections.',meta_page_publish_access_missing:'The selected Facebook Page has no verified content-creation permission.',meta_token_invalid:'Meta authorization expired. Reconnect this Instagram account.',meta_graph_error:'Meta rejected the publish request. Review the post and connection before retrying.',
    facebookPublish:'Publish to Facebook Page',facebookConfirm:'Publish this exact text and link to the verified Facebook Page now?',
    facebookSent:'Meta confirmed the Facebook Page publication.',facebook_delivery_unknown:'Facebook delivery is uncertain. Check the Page before any retry.',
    facebook_publishing_disabled:'Facebook Page publishing is disabled until its protected server flag is enabled.',
    facebook_account_not_connected:'Verify and authorize the exact Meta/Facebook Page first.',
    facebook_invalid_approved_post:'Save and approve a text-only Facebook Page post first.',
    facebook_media_not_supported:'Facebook image/video publishing is not yet supported by this text-only adapter. Remove media or use assisted posting.',
    meta_page_publish_access_missing:'Meta pages_manage_posts permission or Page content-creation role is missing.',
    manualInbox:'To publish',manualDoneConfirm:'Have you actually posted this exact content in your chosen account? This only records your manual statement; Growth Studio CANNOT verify the social post.',manualDoneNotice:'Marked done manually — not verified by a social platform.',manualDoneButton:'Mark done (manual)',manualUndoConfirm:'Restore this item to the manual publishing queue? It will be counted as pending again.',manualUndoNotice:'Restored to manual posting queue.',manualUndo:'Restore manual task',manualDoneTime:'Owner marked done (not provider verified)',pending:'For review',planned:'Planned for manual posting',noAuto:'No posts are published automatically. Telegram requires a separate confirmed send.',
    telegramReady:'Telegram channel ready',telegramDisabled:'Telegram is not connected. Add the dedicated bot settings.',
    telegramSend:'Publish now to Telegram',telegramConfirm:'Publish this exact post now to the configured public Telegram channel?',
    telegramSent:'Telegram confirmed publication.',telegram_delivery_unknown:'The result is uncertain. Check your channel before taking further action. Do NOT retry.',telegram_unconfigured:'Telegram is not configured.',telegram_invalid_post:'This Telegram post is not ready.',telegram_media_unsupported:'This media format requires manual publication.',telegram_text_too_long:'Telegram caption is too long.',telegram_permission_unverified:'The bot does not have confirmed posting rights for the configured public channel. Check Connections first.',
    unavailable:'Durable storage is not available. Editing is disabled to prevent losing your work.',
    reload:'Refresh',new:'New post',compose:'Editor',calendar:'Calendar',library:'Media',bulk:'Bulk / CSV',export:'Export CSV',
    brand:'Brand',channel:'Channel',language:'Post language',title:'Internal title',caption:'Caption / post text',media:'Public photo/video URL',mediaAlt:'Image description (alt text)',mediaHint:'Use a public JPG, PNG, WEBP, GIF or MP4 file on the selected brand website. Never use private client files.',
    source:'Public landing URL',campaign:'Campaign code (optional)',schedule:'Planned time',scheduleNote:'Input uses your device timezone; calendar is shown in Toronto time.',
    sourceHint:'Use public site URLs only; never include client information in these posts or links.',
    captionHint:'Write platform-specific copy. AI drafting and translation will be added after approvals and account setup.',characterLabel:'Characters for selected channel',characterWithLink:'Includes appended UTM link · draft advisory only',characterWithoutLink:'No campaign link appended · draft advisory only',
    preview:'Post preview',tracking:'Tracked public link',copy:'Copy link',copyPost:'Copy post',copyPostOk:'Post text copied.',save:'Save draft',approve:'Approve saved draft',
    plan:'Add to manual calendar',edit:'Edit',archive:'Archive',reopen:'Reopen draft',
    sourceLabel:'Source',noPosts:'No posts here yet. Create your first draft.',
    notes:'Planning does not publish. Use authorized native Publisher connections or the existing YouTube uploader.',
    selected:'Editing',newDraft:'New draft',clear:'Clear editor',saved:'Draft saved.',
    approvedNotice:'Approved for preparation — not published.',plannedNotice:'Added to the manual calendar, not sent to a social platform.',
    archivedNotice:'Archived.',reopened:'Back in draft.',tryAgain:'Could not save. Refresh and try again.',
    unauthorized:'Admin session expired. Sign in again.',conflict:'This post changed. Refresh before editing again.',
    invalid_transition:'Save and approve the post first; the planned date must be in the future.',
    instagram_account_required:'Choose an Instagram account before saving, approving or planning this draft.',
     facebook_account_required:'Choose the Facebook Page linked to an authorized Meta profile.',
    invalid_post:'Check the required fields, URL, text length and campaign code.',
    storage_unavailable:'Storage is unavailable. No changes were saved.',
    capacity_reached:'The editorial calendar has reached its record limit.',
    not_found:'This post was not found.',invalid_action:'Unsupported action.',
    filter:'Filter',all:'All statuses',allBrands:'All brands',allAccounts:'All accounts',instagramAccount:'Meta account / Page',today:'Today',
    next:'Next month',previous:'Previous month',monthItems:'manual plans',
    other:'Unscheduled / drafts',draftCount:'Drafts',approvedCount:'Approved',
    planCount:'Manual plans',publishedCount:'Confirmed online',notMeasured:'Not integrated',
    links:'Existing tools',youtube:'YouTube upload',videos:'Website videos',materials:'Material library',
    localTime:'Toronto',createGuide:'Choose a public page, prepare the text, save, approve, then add it to your manual calendar.',
    copyOk:'Link copied.',copyFail:'Could not copy automatically.',downloaded:'CSV prepared on your device.',calendarExport:'Export manual reminders (.ics)',calendarDone:'Manual posting calendar saved to your device. Import into your calendar app to receive reminders; this does not publish posts.',planNext:'Find free Toronto time',planNextFound:'Suggested Toronto editorial slot',planNoFree:'No suitable free weekday slot in the next 45 days.',planCollision:'Another manual post for this brand and network is planned within 15 minutes.',
    unsafe:'Do not paste diagnoses, client data, test responses or private material into marketing content.',
    duplicate:'Duplicate into draft',
  },
  ru:{
    heading:'Центр управления контентом',sub:'Создавайте публикации быстро и согласовывайте их перед размещением.',
    quickTitle:'Новая публикация',quickGuide:'Выберите площадку, напишите название и текст, затем сохраните черновик. Ничего не отправляется в соцсети.',
    quickStart:'Создать черновик',quickPosts:'Открыть сохранённые',storagePending:'Хранилище черновиков ещё не проверено. Если надпись не исчезает, откройте «Подключения» ниже и повторите проверку Redis.',refreshStore:'Обновить черновики',
    storagePassed:'Хранилище черновиков проверено',moreOptions:'Дополнительно · проект, язык, медиа и календарь',
    advancedHint:'Только публичные материалы. После изменения одобренного поста требуется новое согласование.',
    draft:'Черновик',approved:'Одобрено',planned_manual:'Ручной план',archived:'Архив',manual_done:'Отмечено вручную · не проверено',
    sending:'Отправка — не повторять',published:'Опубликовано (подтверждено)',delivery_unknown:'Доставка неясна — проверьте соцсеть перед повтором',
    instagramPublish:'Опубликовать сейчас в Instagram',instagramStoryPublish:'Опубликовать Story сейчас',instagramStoryResume:'Проверить обработку Story и продолжить',instagramReelPublish:'Опубликовать Reel сейчас',instagramReelResume:'Проверить обработку Reel и продолжить',instagramConfirm:'Опубликовать этот точный JPEG-пост в выбранный Instagram-аккаунт сейчас?',instagramStoryConfirm:'Опубликовать эту Story в выбранный Instagram Business? Текст и ссылки должны быть уже встроены в фото/видео.',instagramReelConfirm:'Опубликовать этот Reel в выбранном Instagram сейчас, во вкладке Reels и в ленте? Проверьте публичный MP4 и подпись.',instagramSent:'Instagram подтвердил публикацию и вернул ссылку.',instagram_delivery_unknown:'Результат публикации неясен. Не повторяйте отправку; сначала проверьте аккаунт вручную.',instagram_publishing_disabled:'Автопубликация Instagram выключена до завершения настройки и проверки сервера.',instagram_account_not_connected:'Сначала подключите и проверьте этот Instagram-аккаунт в разделе Connections.',instagram_media_preflight_failed:'Для ленты нужен JPEG, для Story — JPEG/MP4, для Reel — публичный MP4. Проверьте доступ, тип файла и размер.',meta_story_business_required:'Для Story через Meta нужен Instagram Business, связанный со страницей Facebook. Creator для Stories не подходит.',instagram_invalid_approved_post:'Сначала согласуйте точный Instagram-пост и выберите аккаунт.',meta_not_configured:'В Vercel Production ещё не настроены Meta App ID и App Secret.',meta_account_not_connected:'Аккаунт Meta/Page/Instagram не подтверждён. Подключите его заново в Connections.',meta_page_publish_access_missing:'У выбранной Facebook Page нет подтверждённого права создавать публикации.',meta_token_invalid:'Авторизация Meta истекла. Подключите Instagram-аккаунт заново.',meta_graph_error:'Meta отклонила запрос. Проверьте публикацию и подключение перед повтором.',
    facebookPublish:'Опубликовать в Facebook Page',facebookConfirm:'Опубликовать этот текст и ссылку на точно проверенной странице Facebook?',
    facebookSent:'Meta подтвердила публикацию Facebook Page.',facebook_delivery_unknown:'Результат доставки Facebook неизвестен. Проверьте страницу до повторной отправки.',
    facebook_publishing_disabled:'Публикация Facebook Page выключена до разрешения защищённой серверной настройки.',
    facebook_account_not_connected:'Сначала авторизуйте и проверьте точную Facebook Page через Meta.',
    facebook_invalid_approved_post:'Сохраните и одобрите текстовую публикацию Facebook Page.',
    facebook_media_not_supported:'Публикация фото и видео в этом текстовом адаптере Facebook пока недоступна. Уберите медиа или используйте ручное размещение.',
    meta_page_publish_access_missing:'Нет разрешения pages_manage_posts или прав создавать контент на Facebook Page.',
    manualInbox:'К публикации',manualDoneConfirm:'Вы действительно разместили этот точный материал в нужном аккаунте? Это только ваша отметка; Growth Studio НЕ проверил пост в соцсети.',manualDoneNotice:'Отмечено вручную. Доставка в соцсеть не подтверждена.',manualDoneButton:'Отметить вручную',manualUndoConfirm:'Вернуть задачу в очередь ручных публикаций? Она снова будет считаться ожидающей.',manualUndoNotice:'Возвращено в очередь ручных публикаций.',manualUndo:'Вернуть задачу',manualDoneTime:'Отмечено вами; провайдер не проверялся',pending:'На согласование',planned:'Запланировано вручную',noAuto:'Автопубликация отключена. Для Telegram требуется отдельное подтверждение отправки.',
    telegramReady:'Канал Telegram подключён',telegramDisabled:'Telegram не подключён — настройте отдельного бота.',
    telegramSend:'Опубликовать сейчас в Telegram',telegramConfirm:'Опубликовать этот точный текст сейчас в настроенном публичном Telegram-канале?',
    telegramSent:'Telegram подтвердил публикацию.',telegram_delivery_unknown:'Результат неизвестен. Проверьте канал. НЕ повторяйте отправку автоматически.',telegram_unconfigured:'Telegram не настроен.',telegram_invalid_post:'Пост не готов к отправке в Telegram.',telegram_media_unsupported:'Этот формат медиа нужно опубликовать вручную.',telegram_text_too_long:'Слишком длинная подпись для Telegram.',telegram_permission_unverified:'У бота нет подтверждённых прав публикации в заданном канале. Проверьте Подключения.',
    unavailable:'Серверное хранилище недоступно. Редактор отключён, чтобы не потерять изменения.',
    reload:'Обновить',new:'Новая публикация',compose:'Редактор',calendar:'Календарь',library:'Медиа',bulk:'Массово / CSV',export:'Экспорт CSV',
    brand:'Проект',channel:'Площадка',language:'Язык публикации',title:'Внутреннее название',caption:'Текст публикации',media:'Публичная ссылка на фото/видео',mediaAlt:'Описание изображения (alt)',mediaHint:'Публичный JPG, PNG, WEBP, GIF или MP4 на сайте выбранного проекта. Не используйте личные файлы клиентов.',
    source:'Публичная ссылка',campaign:'Код кампании (необязательно)',schedule:'Планируемое время',scheduleNote:'Ввод времени по часовому поясу устройства; календарь — по Торонто.',
    sourceHint:'Только открытые страницы сайта. Никаких личных данных клиентов в публикации и ссылке.',
    captionHint:'Пишите текст для конкретной соцсети. AI-генерацию и переводы добавим после настройки аккаунтов.',characterLabel:'Символы для площадки',characterWithLink:'С учётом UTM-ссылки · только проверка черновика',characterWithoutLink:'Без UTM-ссылки · только проверка черновика',
    preview:'Предпросмотр',tracking:'Ссылка с UTM',copy:'Копировать ссылку',copyPost:'Копировать пост',copyPostOk:'Текст публикации скопирован.',save:'Сохранить черновик',approve:'Одобрить сохранённый',
    plan:'В ручной календарь',edit:'Редактировать',archive:'В архив',reopen:'Вернуть в черновики',
    sourceLabel:'Источник',noPosts:'Публикаций пока нет. Создайте первый черновик.',
    notes:'Календарь не публикует посты. Используйте подтверждённые подключения Publisher или загрузчик YouTube.',
    selected:'Редактирование',newDraft:'Новый черновик',clear:'Очистить форму',saved:'Черновик сохранён.',
    approvedNotice:'Одобрено для подготовки, но ещё не опубликовано.',
    plannedNotice:'Добавлено в ручной календарь. В соцсети ничего не отправлено.',
    archivedNotice:'В архиве.',reopened:'Снова черновик.',tryAgain:'Не удалось сохранить. Обновите список и повторите.',
    unauthorized:'Сессия администратора истекла. Войдите ещё раз.',conflict:'Публикация изменилась. Обновите список перед редактированием.',
    invalid_transition:'Сначала сохраните и одобрите текст; дата должна быть в будущем.',
    instagram_account_required:'Выберите Instagram-аккаунт перед сохранением, одобрением или планированием.',
     facebook_account_required:'Выберите Facebook Page, связанную с проверенным профилем Meta.',
    invalid_post:'Проверьте поля, ссылку, длину текста и код кампании.',
    storage_unavailable:'Хранилище недоступно. Изменения не сохранены.',
    capacity_reached:'Достигнут лимит записей календаря.',not_found:'Запись не найдена.',invalid_action:'Недоступное действие.',
    filter:'Фильтр',all:'Все статусы',allBrands:'Все проекты',allAccounts:'Все аккаунты',instagramAccount:'Meta-аккаунт / Page',today:'Сегодня',
    next:'Следующий месяц',previous:'Предыдущий месяц',monthItems:'планов вручную',
    other:'Без даты / черновики',draftCount:'Черновики',approvedCount:'Одобрено',
    planCount:'Ручной план',publishedCount:'Подтверждено онлайн',notMeasured:'Не подключено',
    links:'Готовые инструменты',youtube:'Загрузка YouTube',videos:'Видео сайта',materials:'Медиатека',
    localTime:'Торонто',createGuide:'Выберите открытую страницу, напишите текст, сохраните, одобрите и добавьте в ручной календарь.',
    copyOk:'Ссылка скопирована.',copyFail:'Не удалось скопировать.',downloaded:'CSV подготовлен на устройстве.',calendarExport:'Скачать напоминания (.ics)',calendarDone:'Календарь ручных публикаций сохранён на устройстве. Импортируйте его в приложение-календарь для напоминаний. Автопубликации нет.',planNext:'Найти свободное время в Торонто',planNextFound:'Предлагаемое время по Торонто',planNoFree:'За 45 дней подходящего рабочего слота не найдено.',planCollision:'Другая ручная публикация того же проекта и канала запланирована в пределах 15 минут.',
    unsafe:'Не вставляйте диагнозы, результаты тестов, клиентские данные и частные материалы в рекламный контент.',
    duplicate:'Скопировать как черновик',
  },
}

const CHANNEL_WARNINGS={
  en:{media_required:'Attach a public photo or video.',video_required:'This platform requires MP4 video.',text_too_long:'Text plus tracked link exceeds the supported single-post limit.',pinterest_board_not_configured:'Select a Pinterest board in an authorized publisher.',business_location_not_configured:'A verified business location is needed.',event_details_required:'Real event date, venue and organizer must be verified.',media_type_unsupported:'Unsupported media format.',telegram_media_unsupported:'Telegram supports JPG/PNG photo or MP4 video in this adapter.',telegram_brand_not_configured:'Telegram is configured only for Holistic House.',telegram_not_configured:'Telegram bot environment settings are missing.',telegram_channel_not_verified:'Verify posting rights in Connections.',instagram_image_conversion_required:'Instagram photo requires reviewed JPEG conversion; this editor cannot convert images.',facebook_media_not_supported:'Facebook Page text/link adapter does not support uploaded images or video.',instagram_story_media_unsupported:'Instagram Story requires a public JPEG or MP4.',instagram_reel_mp4_required:'Instagram Reel requires a publicly accessible MP4 video.',google_business_video_unsupported:'Video posting is unavailable for Google Business here; use a verified photo.',image_alt_required:'Add an image description (alt text) before saving the media draft.'},
  ru:{media_required:'Добавьте публичное фото или видео.',video_required:'Для этого канала требуется MP4-видео.',text_too_long:'Текст вместе с UTM-ссылкой превышает ограничение площадки.',pinterest_board_not_configured:'Выберите доску в авторизованном Pinterest.',business_location_not_configured:'Нужен подтверждённый адрес организации.',event_details_required:'Нужна проверенная дата события, место и организатор.',media_type_unsupported:'Неподдерживаемый формат медиа.',telegram_media_unsupported:'Для Telegram разрешены JPG/PNG фото или MP4 видео.',telegram_brand_not_configured:'Бот Telegram настроен только на Holistic House.',telegram_not_configured:'Серверные настройки бота не заданы.',telegram_channel_not_verified:'Проверьте права в разделе подключений.',instagram_image_conversion_required:'Для фото Instagram нужна проверенная конвертация в JPEG; этот редактор не конвертирует изображения.',facebook_media_not_supported:'Для Facebook Page в этом адаптере разрешены только текст и ссылка, не фото/видео.',instagram_story_media_unsupported:'Для Story требуется публичный JPEG или MP4.',instagram_reel_mp4_required:'Для Reel требуется публичный MP4-файл.',google_business_video_unsupported:'Публикация видео в Google Business здесь недоступна; используйте проверенное фото.',image_alt_required:'Добавьте описание изображения (alt) перед сохранением медиа-черновика.'},
}
const METHOD_LABELS={en:{meta_page_opt_in:'Facebook Pages API · owner approval',telegram_opt_in:'Telegram · separate owner approval',existing_uploader:'Separate YouTube uploader, OAuth not verified',manual:'Manual posting; no API connected',event_adapter:'Event publisher / manual event listing'},ru:{meta_page_opt_in:'Facebook Pages API · согласие владельца',telegram_opt_in:'Telegram · отдельное подтверждение',existing_uploader:'Загрузчик YouTube, OAuth ещё не подтверждён',manual:'Ручное размещение; API не подключён',event_adapter:'Модуль событий / ручное размещение'}}
const empty = () => ({
  brand:'holistic_house',channel:'manual',socialAccountId:'',locale:'en',title:'',caption:'',
  sourceUrl:'',campaign:'',scheduledAt:'',mediaUrl:'',mediaAlt:'',placement:'feed',
})
const isoFromLocal = input => {
  if (!input) return ''
  const value=new Date(input)
  return Number.isNaN(value.getTime()) ? '' : value.toISOString()
}
const localFromIso = input => {
  if (!input) return ''
  const date=new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  const offset=date.getTimezoneOffset()*60000
  return new Date(date.getTime()-offset).toISOString().slice(0,16)
}
function torontoKey(iso) {
  if (!iso) return ''
  const fields=new Intl.DateTimeFormat('en-US',{
    timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',
  }).formatToParts(new Date(iso))
  const part=type=>fields.find(x=>x.type===type)?.value||''
  return part('year')+'-'+part('month')+'-'+part('day')
}
function formatTime(iso, locale) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(locale==='ru'?'ru-RU':'en-CA',{
    timeZone:'America/Toronto',dateStyle:'medium',timeStyle:'short',
  }).format(new Date(iso))
}
function csvCell(value) {
  const text=String(value??'')
  const escaped=/^[\s]*[=+\-@]/.test(text)?"'"+text:text
  return '"'+escaped.replaceAll('"','""')+'"'
}
function saveManualReminders(records) {
  const text=buildManualCalendarIcs(records)
  const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}))
  const link=document.createElement('a');link.href=url;link.download='hh-growth-studio-manual-calendar.ics'
  document.body.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function saveCsv(records) {
  const cols=['id','brand','channel','locale','title','caption','sourceUrl','campaign','scheduledAt','mediaUrl','mediaAlt','placement','status','updatedAt']
  const raw='\ufeff'+[cols.join(','),...records.map(x=>cols.map(key=>csvCell(x[key])).join(','))].join('\r\n')
  const url=URL.createObjectURL(new Blob([raw],{type:'text/csv;charset=utf-8;'}))
  const link=document.createElement('a');link.href=url;link.download='hh-growth-studio-editorial.csv'
  document.body.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export default function GrowthStudio({initialLocale='en',initialRecords=[],storageReady=false,telegram={ready:false,channel:null}}) {
  const [locale,setLocale]=useState(initialLocale==='ru'?'ru':'en')
  const t=COPY[locale]
  const [records,setRecords]=useState(initialRecords)
  const [ready,setReady]=useState(storageReady)
  const [telegramVerified,setTelegramVerified]=useState(false)
  const [metaStatus,setMetaStatus]=useState(null)
  const instagramReady=(accountId,placement)=>instagramPublishReadiness(metaStatus,accountId,placement).ready
  const facebookReady=accountId=>facebookPagePublishReadiness(metaStatus,accountId).ready
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [editing,setEditing]=useState(null)
  const [form,setForm]=useState(()=>({...empty(),locale:initialLocale==='ru'?'ru':'en'}))
  const [workspaceOpen,setWorkspaceOpen]=useState(false)
  const [storageVerified,setStorageVerified]=useState(false)
  const [tab,setTab]=useState('compose')
  const [manualHandoffId,setManualHandoffId]=useState(null)
  const [evergreenSource,setEvergreenSource]=useState(null)
  const [filter,setFilter]=useState('active')
  const [brandFilter,setBrandFilter]=useState('all')
  const [accountFilter,setAccountFilter]=useState('all')
  const [month,setMonth]=useState(()=>torontoKey(new Date().toISOString()).slice(0,7))
  const [insights,setInsights]=useState(null)
  const [insightsBusy,setInsightsBusy]=useState(false)
  useEffect(()=>{
    const onLocale=event=>{
      const nextLocale=event.detail==='ru'?'ru':'en'
      setLocale(nextLocale)
      // Do not silently relabel an already written or saved editorial post.
      setForm(previous=>previous.title||previous.caption?previous:{...previous,locale:nextLocale})
    }
    window.addEventListener('holistic-house-ui-locale',onLocale)
    return()=>window.removeEventListener('holistic-house-ui-locale',onLocale)
  },[])
  const sorted=useMemo(()=>orderGrowthPosts(records),[records])
  const visible=useMemo(()=>sorted.filter(post=>{
    if (brandFilter!=='all' && post.brand!==brandFilter) return false
    if (accountFilter!=='all' && post.socialAccountId!==accountFilter) return false
    return filter==='all'||(filter==='active'?post.status!=='archived':post.status===filter)
  }),[sorted,filter,brandFilter,accountFilter])
  const scheduled=useMemo(()=>visible.filter(post=>post.status==='planned_manual'),[visible])
  const library=useMemo(()=>{
    const byUrl=new Map()
    for(const post of records)if(post.mediaUrl && !byUrl.has(post.brand+':'+post.mediaUrl))
      byUrl.set(post.brand+':'+post.mediaUrl,{brand:post.brand,url:post.mediaUrl,alt:post.mediaAlt||post.title})
    return [...byUrl.values()]
  },[records])
  const onCreated=items=>{
    const added=new Set(items.map(item=>item.id))
    setRecords(previous=>orderGrowthPosts([...previous.filter(item=>!added.has(item.id)),...items]))
  }
  const counts=useMemo(()=>({
    draft:records.filter(x=>x.status==='draft').length,
    approved:records.filter(x=>x.status==='approved').length,
    planned_manual:records.filter(x=>x.status==='planned_manual').length,
  }),[records])
  const trackingLink=useMemo(()=>{
    try {return publicCampaignLink({...form,scheduledAt:isoFromLocal(form.scheduledAt)})} catch {return ''}
  },[form])
  const draftPreflight=reviewGrowthPublication({...form,status:'draft'},{telegramConfigured:telegram.ready,telegramChannelVerified:telegramVerified})
  const socialSeo=useMemo(()=>analyzeGrowthSocialSeo({title:form.title,caption:form.caption,
    mediaUrl:form.mediaUrl,mediaAlt:form.mediaAlt,locale}),[form.title,form.caption,form.mediaUrl,form.mediaAlt,locale])
  const plannedConflict=form.scheduledAt?findManualTimeConflicts({records,brand:form.brand,channel:form.channel,
    scheduledAt:isoFromLocal(form.scheduledAt),excludeId:editing?.id}).length:0
  const suggestManualTime=()=>{
    const result=nextManualSlot({brand:form.brand,channel:form.channel,records,excludeId:editing?.id})
    if(!result){setNotice(t.planNoFree);return}
    setForm(old=>({...old,scheduledAt:localFromIso(result.scheduledAt)}))
    setNotice(t.planNextFound+': '+result.localDate+' '+result.localTime+' America/Toronto')
  }
  const applyPublicSource=preview=>{
    if((form.title.trim()||form.caption.trim())&& !window.confirm(locale==='ru'
      ?'Заменить название и текст текущего черновика данными открытой страницы? После изменения ранее одобренного текста потребуется новое согласование.'
      :'Replace the current draft title and caption with public-page metadata? Previously approved content requires review again after an edit.'))return
    setForm(old=>({...old,title:preview.title,caption:preview.description||'',
      sourceUrl:preview.sourceUrl,locale:preview.language||old.locale}))
    setNotice(locale==='ru'
      ?'Текст добавлен только в редактор. Проверьте факты, язык и права на материалы, затем сохраните черновик. В соцсети ничего не отправлено.'
      :'Text copied to editor only. Review facts, language and media rights, then save the draft. Nothing was published.')
  }
  const isEditing=Boolean(editing)
  const openWorkspace=nextTab=>{
    setWorkspaceOpen(true)
    setTab(nextTab)
    setNotice('')
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const target=document.getElementById(nextTab==='compose'?'growth-studio-compose':'growth-studio-posts')
      if(target){
        // Move keyboard/VoiceOver focus into the revealed workspace as well as scrolling.
        target.focus({preventScroll:true})
        target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})
      }
    }))
  }
  // A saved owner-only Growth Studio session is the single publishing surface.
  // No automatic Meta call occurs when starting an Instagram draft.
  const startInstagramPost=()=>{
    if(busy||!ready||!storageVerified)return
    setEditing(null)
    setForm({...empty(),locale,brand:'holistic_house',channel:'instagram',
      socialAccountId:'wizards_secrets',placement:'story'})
    openWorkspace('compose')
  }
  const set=field=>event=>setForm(old=>{
    const value=event.target.value
    if(field==='channel')return {...old,channel:value,socialAccountId:'',placement:'feed'}
    return {...old,[field]:value}
  })
  const reset=()=>{setEditing(null);setForm({...empty(),locale});setNotice('');setTab('compose')}
  const edit=post=>{
    setEditing({id:post.id,revision:post.revision})
    setForm({...post,scheduledAt:localFromIso(post.scheduledAt)})
    openWorkspace('compose')
  }
  const duplicate=post=>{
    setEditing(null)
    setForm({...post,title:post.title+' copy',scheduledAt:'',campaign:post.campaign})
    openWorkspace('compose')
  }
  async function refresh(){
    setBusy(true);setNotice('')
    try {
      const result=await listGrowthStudioPostsAction()
      if (result.ok){setRecords(result.records);setReady(true);setEditing(null)}
      else {setReady(false);setNotice(t[result.error]||t.tryAgain)}
    } catch {setNotice(t.tryAgain)}
    finally {setBusy(false)}
  }
  async function execute(action,post){
    if (!ready||!storageVerified||busy) return
    if(action==='save'&&['instagram','facebook'].includes(form.channel)&&
       !GROWTH_INSTAGRAM_ACCOUNT_TARGETS.some(account=>account.id===form.socialAccountId)){
      setNotice(form.channel==='facebook'?t.facebook_account_required:t.instagram_account_required);return
    }
    setBusy(true);setNotice('')
    try {
      const result=await updateGrowthStudioPostAction(action==='save'
        ? {action:'save',id:editing?.id??null,expectedRevision:editing?.revision??0,
          fields:{brand:form.brand,channel:form.channel,socialAccountId:form.socialAccountId||'',locale:form.locale,title:form.title,
            caption:form.caption,sourceUrl:form.sourceUrl,campaign:form.campaign,
            scheduledAt:isoFromLocal(form.scheduledAt),mediaUrl:form.mediaUrl,mediaAlt:form.mediaAlt,placement:form.placement||'feed'}}
        : {action,id:post.id,expectedRevision:post.revision,
            ...(action==='complete_manual'?{confirmed:true}:{})})
      if (!result.ok){setNotice(t[result.error]||t.tryAgain);return}
      const saved=result.record
      setRecords(previous=>orderGrowthPosts([...previous.filter(item=>item.id!==saved.id),saved]))
      if (action==='save'){
        setEditing({id:saved.id,revision:saved.revision})
        setForm({...saved,scheduledAt:localFromIso(saved.scheduledAt)})
      } else if (editing?.id===saved.id) setEditing({id:saved.id,revision:saved.revision})
      setNotice(action==='save'?t.saved:action==='approve'?t.approvedNotice:
        action==='plan'?t.plannedNotice:action==='complete_manual'?t.manualDoneNotice:
        action==='undo_manual'?t.manualUndoNotice:action==='archive'?t.archivedNotice:t.reopened)
    } catch {setNotice(t.tryAgain)}
    finally {setBusy(false)}
  }
  function markManualDone(post){
    const preview=[t.manualDoneConfirm,BRANDS[post.brand]+' / '+CHANNELS[post.channel],
      post.title,post.caption,publicCampaignLink(post)].filter(Boolean).join('\n\n')
    if(!window.confirm(preview))return
    execute('complete_manual',post)
  }
  function undoManualDone(post){
    if(!window.confirm(t.manualUndoConfirm))return
    execute('undo_manual',post)
  }
  async function sendInstagram(post,resume=false){
    if(busy)return
    const account=GROWTH_INSTAGRAM_ACCOUNT_TARGETS.find(item=>item.id===post.socialAccountId)
    if(!account)return setNotice(t.instagram_invalid_approved_post)
    const prior=instagramPublishReadiness(metaStatus,post.socialAccountId,post.placement)
    if(!prior.ready)return setNotice(t[prior.reason]||t.instagram_account_not_connected)
    // Fresh owner-only readback before displaying the final irreversible confirmation.
    // The server action repeats the identity and revision gate before any Meta write.
    setBusy(true);setNotice('')
    try{
      const response=await fetch('/api/admin/growth-studio/meta/status',
        {credentials:'same-origin',cache:'no-store'})
      if(!response.ok){setNotice(response.status===401?t.unauthorized:t.instagram_account_not_connected);return}
      const snapshot=await response.json()
      if(snapshot?.ok!==true){setNotice(t.instagram_account_not_connected);return}
      const fresh={configuration:snapshot.configuration,accounts:snapshot.accounts}
      setMetaStatus(fresh)
      const checked=instagramPublishReadiness(fresh,post.socialAccountId,post.placement)
      if(!checked.ready){setNotice(t[checked.reason]||t.instagram_account_not_connected);return}
    }catch{setNotice(t.instagram_account_not_connected);return}
    finally{setBusy(false)}
    const exactText=[post.caption,publicCampaignLink(post)].filter(Boolean).join('\n\n')
    const prompt=resume?(post.placement==='reel'?t.instagramReelResume:t.instagramStoryResume):
      post.placement==='story'?t.instagramStoryConfirm:post.placement==='reel'?t.instagramReelConfirm:t.instagramConfirm
     const confirmation=[prompt,account.label,BRANDS[post.brand],post.title,
       ...(post.placement==='story'?[]:[exactText]),post.mediaUrl,post.mediaAlt].filter(Boolean).join('\n\n')
    if(!window.confirm(confirmation))return
    setBusy(true);setNotice('')
    try{
      const result=await publishGrowthInstagramNowAction({id:post.id,expectedRevision:post.revision,confirmed:true,...(resume?{resume:true}:{})})
      if(result.record)onCreated([result.record])
      if(result.ok)setNotice(t.instagramSent)
      else setNotice(t[result.error]||t.instagram_delivery_unknown)
    }catch{setNotice(t.instagram_delivery_unknown)}
    finally{setBusy(false)}
  }
  async function sendFacebook(post){
    if(busy)return
    const account=GROWTH_INSTAGRAM_ACCOUNT_TARGETS.find(item=>item.id===post.socialAccountId)
    if(!account)return setNotice(t.facebook_account_not_connected)
    if(post.mediaUrl)return setNotice(t.facebook_media_not_supported)
    const prior=facebookPagePublishReadiness(metaStatus,post.socialAccountId)
    if(!prior.ready)return setNotice(t[prior.reason]||t.facebook_account_not_connected)
    setBusy(true);setNotice('')
    let fresh
    try{
      const response=await fetch('/api/admin/growth-studio/meta/status',
        {credentials:'same-origin',cache:'no-store'})
      if(!response.ok){setNotice(response.status===401?t.unauthorized:t.facebook_account_not_connected);return}
      const result=await response.json()
      if(result?.ok!==true){setNotice(t.facebook_account_not_connected);return}
      fresh={configuration:result.configuration,accounts:result.accounts}
      setMetaStatus(fresh)
      const verified=facebookPagePublishReadiness(fresh,post.socialAccountId)
      if(!verified.ready){setNotice(t[verified.reason]||t.facebook_account_not_connected);return}
    }catch{setNotice(t.facebook_account_not_connected);return}
    finally{setBusy(false)}
    const page=fresh.accounts.find(item=>item.targetId===post.socialAccountId)
    const confirmation=[t.facebookConfirm,page.pageName,'Page ID: '+page.pageId,
      account.label,post.title,post.caption,publicCampaignLink(post)].filter(Boolean).join('\n\n')
    if(!window.confirm(confirmation))return
    setBusy(true);setNotice('')
    try{
      const result=await publishGrowthFacebookNowAction({
        id:post.id,expectedRevision:post.revision,confirmed:true,
      })
      if(result.record)onCreated([result.record])
      setNotice(result.ok?t.facebookSent:(t[result.error]||t.facebook_delivery_unknown))
    }catch{setNotice(t.facebook_delivery_unknown)}
    finally{setBusy(false)}
  }
  async function sendTelegram(post){
    if(!telegram.ready||!telegramVerified||busy)return
    const destination=telegram.channel||'the configured channel'
    const exactText=[post.caption,publicCampaignLink(post)].filter(Boolean).join('\n\n')
    const confirmation=[t.telegramConfirm,destination,post.title,exactText,post.mediaUrl||''].filter(Boolean).join('\n\n')
    if(!window.confirm(confirmation))return
    setBusy(true);setNotice('')
    try{
      const result=await publishGrowthTelegramNowAction({id:post.id,expectedRevision:post.revision,confirmed:true})
      if(result.record)onCreated([result.record])
      if(result.ok)setNotice(t.telegramSent)
      else setNotice(t[result.error]||t.tryAgain)
    }catch{setNotice(t.telegram_delivery_unknown)}
    finally{setBusy(false)}
  }
  async function copyPost(post){
    try {
      const link=publicCampaignLink(post)
      await navigator.clipboard.writeText([post.caption,link].filter(Boolean).join('\n\n'))
      setNotice(t.copyPostOk)
    } catch {setNotice(t.copyFail)}
  }
  async function copyLink(post){
    try {
      const url=publicCampaignLink(post)
      if (!url) throw new Error('missing_url')
      await navigator.clipboard.writeText(url)
      setNotice(t.copyOk)
    } catch {setNotice(t.copyFail)}
  }
  async function refreshInsights(){
    if(insightsBusy)return
    setInsightsBusy(true)
    try{
      const result=await getGrowthInstagramInsightsAction({})
      if(result.ok)setInsights(result)
      else setInsights({error:result.error,accounts:[]})
    }catch{setInsights({error:'insights_unavailable',accounts:[]})}
    finally{setInsightsBusy(false)}
  }
  const [year,number]=month.split('-').map(Number)
  const firstDay=new Date(Date.UTC(year,number-1,1,12))
  const offset=(firstDay.getUTCDay()+6)%7
  const daysInMonth=new Date(Date.UTC(year,number,0)).getUTCDate()
  const weekLabels=locale==='ru'?['Пн','Вт','Ср','Чт','Пт','Сб','Вс']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
  const monthTitle=new Intl.DateTimeFormat(locale==='ru'?'ru-RU':'en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(firstDay)
  const shiftMonth=delta=>{
    const next=new Date(Date.UTC(year,number-1+delta,1,12))
    setMonth(next.toISOString().slice(0,7))
  }
  const today=torontoKey(new Date().toISOString())
  const scheduledByDay=new Map()
  for(const post of scheduled){
    const day=torontoKey(post.scheduledAt)
    scheduledByDay.set(day,[...(scheduledByDay.get(day)||[]),post])
  }
  return <section className={styles.studio} aria-label="HH Growth Studio">
    {workspaceOpen&&<div className={styles.intro}>
      <div><p className={styles.eyebrow}>HOLISTIC HOUSE · GROWTH STUDIO</p>
        <h2>{t.heading}</h2><p>{t.sub}</p></div>
      <div className={styles.safetyBadge}><ShieldCheck size={18} aria-hidden="true"/>{t.noAuto}</div>
    </div>}
    <div className={styles.quickLaunch}>
      <div className={styles.quickLaunchCopy}>
        <h3>{t.quickTitle}</h3>
        <p>{t.quickGuide}</p>
        <p className={storageVerified&&ready?styles.quickLaunchReady:styles.quickLaunchPending} role="status" aria-live="polite">
          {storageVerified&&ready?t.storagePassed:t.storagePending}
        </p>
      </div>
      <div className={styles.quickLaunchActions}>
        <button type="button" className={styles.quickLaunchPrimary} disabled={!ready||!storageVerified||busy}
          onClick={()=>openWorkspace('compose')}><Plus size={17} aria-hidden="true"/>{t.quickStart}</button>
        <button type="button" className={styles.quickLaunchSecondary} disabled={!ready||!storageVerified||busy}
          onClick={startInstagramPost} data-instagram-practitioner-start>
          <Send size={16} aria-hidden="true"/>{locale==='ru'?'Instagram · новая Story': 'Instagram · new Story'}
        </button>
        {!ready&&<button type="button" className={styles.quickLaunchSecondary}
          onClick={refresh} disabled={busy}><RefreshCcw size={16} aria-hidden="true"/>{t.refreshStore}</button>}
        {records.length>0&&<button type="button" className={styles.quickLaunchSecondary}
          onClick={()=>openWorkspace('posts')}><FileText size={16} aria-hidden="true"/>{t.quickPosts} · {records.length}</button>}
      </div>
    </div>
    <GrowthStudioConnections locale={locale} telegram={telegram}
      onTelegramVerified={setTelegramVerified} onStorageVerified={setStorageVerified}
      onMetaStatus={setMetaStatus}/>
    {workspaceOpen&&<>
    {!ready&&<p className={styles.warning} role="alert"><CircleAlert size={18}/>{t.unavailable}</p>}
    <p className={telegramVerified?styles.connectionReady:styles.connectionUnavailable}>
      <ShieldCheck size={15}/>{telegramVerified?(locale==='ru'?'Права бота Telegram подтверждены':'Telegram bot posting permissions verified'):
        telegram.ready?(locale==='ru'?'Настройки Telegram найдены — сначала проверьте права ниже':'Telegram settings found — verify posting permissions below'):t.telegramDisabled}
    </p>
    <p className={styles.privacyNote}><ShieldCheck size={15} aria-hidden="true"/>{t.unsafe}</p>
    <div className={styles.workspaceClose}>
      <button type="button" onClick={()=>setWorkspaceOpen(false)}>
        {locale==='ru'?'Свернуть':'Collapse'}</button>
    </div>
    <div className={styles.metrics}>
      <div><span>{t.draftCount}</span><strong>{counts.draft}</strong></div>
      <div><span>{t.approvedCount}</span><strong>{counts.approved}</strong></div>
      <div><span>{t.planCount}</span><strong>{counts.planned_manual}</strong></div>
      <div><span>{t.publishedCount}</span><strong>{records.filter(x=>x.status==='published'&&(x.delivery?.messageId||x.delivery?.provider==='meta_graph_api')).length}</strong></div>
    </div>
    <section className={styles.quickLaunch} aria-label="Instagram insights">
      <div className={styles.quickLaunchCopy}>
        <h3>{locale==='ru'?'Instagram · аналитика аккаунтов':'Instagram · account insights'}</h3>
        <p>{locale==='ru'?'Только агрегированные показатели Meta. Данные отдельно по каждому аккаунту; отсутствие доступа не заменяется нулями.':'Aggregated Meta metrics only. Each account is isolated; unavailable data is never represented as zero.'}</p>
        {insights?.period&&<small>{insights.period.since} — {insights.period.until}</small>}
      </div>
      <div className={styles.quickLaunchActions}>
        <button type="button" className={styles.quickLaunchSecondary} onClick={refreshInsights} disabled={insightsBusy}>
          <RefreshCcw size={16} aria-hidden="true"/>{insightsBusy?(locale==='ru'?'Загрузка…':'Loading…'):(locale==='ru'?'Обновить аналитику':'Refresh insights')}
        </button>
      </div>
    </section>
    {insights?.accounts?.length>0&&<div className={styles.metrics}>
      {insights.accounts.map(account=><div key={account.accountId} style={{minWidth:0}}>
        <span>@{account.handle} · {account.status==='available'?(locale==='ru'?'Доступно':'Available'):(locale==='ru'?'Нет доступа':'Unavailable')}</span>
        {account.status==='available'
          ?<strong>{['views','reach','total_interactions','saves'].map(key=>{
            const label={views:locale==='ru'?'Просмотры':'Views',reach:locale==='ru'?'Охват':'Reach',total_interactions:locale==='ru'?'Взаимодействия':'Interactions',saves:locale==='ru'?'Сохранения':'Saves'}[key]
            return label+': '+(account.metrics?.[key]??'—')
          }).join(' · ')}</strong>
          :<strong>{account.error||'unavailable'}</strong>}
      </div>)}
    </div>}
    {insights?.error&&<p className={styles.warning} role="status">{locale==='ru'?'Не удалось получить аналитику Meta: ':'Meta insights unavailable: '}{insights.error}</p>}
    <div className={styles.toolbar}>
      <div className={styles.tabs} role="group" aria-label={t.filter}>
        <button type="button" aria-pressed={tab==='compose'} onClick={()=>setTab('compose')}><Edit3 size={17}/>{t.compose}</button>
        <button type="button" aria-pressed={tab==='bulk'} onClick={()=>setTab('bulk')}><Plus size={17}/>{t.bulk}</button>
        <button type="button" aria-pressed={tab==='calendar'} onClick={()=>setTab('calendar')}><CalendarDays size={17}/>{t.calendar}</button>
        <button type="button" aria-pressed={tab==='inbox'} onClick={()=>setTab('inbox')}><CalendarClock size={17}/>{t.manualInbox}</button>
        <button type="button" aria-pressed={tab==='posts'} onClick={()=>setTab('posts')}><FileText size={17}/>{t.pending}</button>
        <button type="button" aria-pressed={tab==='library'} onClick={()=>setTab('library')}><FileText size={17}/>{t.library}</button>
      </div>
      <div className={styles.actions}>
        <button type="button" disabled={busy} onClick={refresh} title={t.reload}><RefreshCcw size={16}/>{t.reload}</button>
        <button type="button" disabled={!records.length} onClick={()=>{saveCsv(records);setNotice(t.downloaded)}}><Download size={16}/>{t.export}</button>
        <button type="button" disabled={!records.some(post=>post.status==='planned_manual')} onClick={()=>{saveManualReminders(records);setNotice(t.calendarDone)}}><CalendarDays size={16}/>{t.calendarExport}</button>
      </div>
    </div>
    {notice&&<p className={styles.notice} role="status" aria-live="polite">{notice}</p>}
    {tab==='compose'&&<div id="growth-studio-compose" tabIndex={-1} role="region" aria-label={t.compose} className={styles.columns}>
      <div className={styles.editor}>
        <div className={styles.sectionHead}><h3>{isEditing?t.selected:t.newDraft}</h3>
          <button type="button" onClick={reset}><Plus size={15}/>{t.new}</button></div>
        <p className={styles.hint}>{t.quickGuide}</p>
        <div className={styles.quickComposerFields}>
          <label>{t.channel}<select disabled={!ready||!storageVerified||busy} value={form.channel} onChange={set('channel')}>
            {GROWTH_CHANNELS.map(channel=><option key={channel} value={channel}>{CHANNELS[channel]}</option>)}</select></label>
          {['instagram','facebook'].includes(form.channel)&&<label>{form.channel==='facebook'
              ?(locale==='ru'?'Facebook Page, связанная с профилем':'Facebook Page linked to profile')
              :(locale==='ru'?'Аккаунт Instagram':'Instagram account')}
            <select required disabled={!ready||!storageVerified||busy} value={form.socialAccountId||''} onChange={set('socialAccountId')}>
              <option value="">{locale==='ru'?'Выберите аккаунт':'Select an account'}</option>
              {GROWTH_INSTAGRAM_ACCOUNT_TARGETS.map(account=><option key={account.id} value={account.id}>{account.label}</option>)}
            </select>
            <small>{locale==='ru'
              ?form.channel==='facebook'
                ?'Используется только Facebook Page, проверенная через связь с выбранным Instagram. Требуется pages_manage_posts.'
                :'Профиль выбирается для черновика. Публикация требует реального Meta OAuth.'
              :form.channel==='facebook'
                ?'Only the Facebook Page verified as linked to this Instagram profile is eligible. Requires pages_manage_posts.'
                :'Selection sets the draft destination. Publishing requires verified Meta OAuth.'}</small>
          </label>}
          <label>{t.title}<input disabled={!ready||!storageVerified||busy} type="text" maxLength={120} required
            placeholder={locale==='ru'?'Название публикации':'Post title'}
            value={form.title} onChange={set('title')}/></label>
          <label>{t.caption}<textarea disabled={!ready||!storageVerified||busy} maxLength={3500} rows={5} value={form.caption}
            placeholder={locale==='ru'?'Напишите публичный текст...':'Write public post text...'} onChange={set('caption')}/></label>
          {form.channel==='instagram'&&<label>{locale==='ru'?'Формат Instagram':'Instagram destination'}
             <select value={form.placement||'feed'} disabled={!ready||!storageVerified||busy} onChange={set('placement')}>
               <option value="feed">{locale==='ru'?'Лента · JPEG':'Feed · JPEG'}</option>
               <option value="story">{locale==='ru'?'Story · вертикальное JPEG или MP4':'Story · vertical JPEG or MP4'}</option>
               <option value="reel">{locale==='ru'?'Reel · вертикальный MP4':'Reel · vertical MP4'}</option>
             </select>
             <small>{form.placement==='reel'
               ?(locale==='ru'?'Для Reels нужен публичный MP4, рекомендуемый формат 9:16, длительность 3 сек–15 мин. Публикация в Reels и ленте.':
                  'Reels need a public MP4, recommended 9:16, 3 sec–15 min. Published to Reels and Feed.')
               :locale==='ru'
               ?'Story поддерживает только Business-аккаунт. Текст и CTA должны быть встроены в изображение/видео до публикации.'
               :'Story requires a Business account; text and CTA must be embedded in the image/video before posting.'}</small>
           </label>}
           {form.channel==='instagram'&&<div className={styles.publisherDiagnostics} role="status" aria-live="polite">
            <strong>{locale==='ru'?'Social SEO · проверка черновика':'Social SEO · draft check'} — {socialSeo.score}/100</strong>
            <p className={styles.hint}>{socialSeo.disclaimer}</p>
            <p className={styles.hint}>{locale==='ru'?'Ключевые термины в подписи':'Title terms in caption'}: {socialSeo.matchedKeywordCount}/{socialSeo.titleKeywordCount}
              {' · '}{locale==='ru'?'Уникальные хештеги':'Unique hashtags'}: {socialSeo.hashtagCount}</p>
            {socialSeo.recommendations.length>0&&<ul>{socialSeo.recommendations.map((item,index)=><li key={index}>{item}</li>)}</ul>}
          </div>}
        </div>
        <details key={editing?.id||'new'} open={isEditing} className={styles.composerOptions}>
          <summary>{t.moreOptions}{form.mediaUrl?' · 📷':''}{form.scheduledAt?' · 📅':''}</summary>
          <p className={styles.hint}>{t.advancedHint}</p>
          <div className={styles.pair}>
            <label>{t.brand}<select disabled={!ready||!storageVerified||busy} value={form.brand} onChange={set('brand')}>
              {Object.keys(GROWTH_BRANDS).map(brand=><option key={brand} value={brand}>{BRANDS[brand]}</option>)}</select></label>
            <label>{t.language}<select disabled={!ready||!storageVerified||busy} value={form.locale} onChange={set('locale')}>
              {GROWTH_LANGUAGES.map(language=><option key={language} value={language}>{language.toUpperCase()}</option>)}</select></label>
            <label>{t.campaign}<input disabled={!ready||!storageVerified||busy} type="text" maxLength={64} pattern="[a-zA-Z0-9_-]*"
              placeholder="academy_intro_202610" value={form.campaign} onChange={set('campaign')}/></label>
          </div>
          <div className={styles.pair}>
            <label>{t.media}<input disabled={!ready||!storageVerified||busy} type="text" maxLength={500} value={form.mediaUrl||''}
              placeholder={GROWTH_BRANDS[form.brand]+'/images/photo.webp'} onChange={set('mediaUrl')}/></label>
            <label>{t.mediaAlt}<input disabled={!ready||!storageVerified||busy} type="text" maxLength={240} value={form.mediaAlt||''}
              placeholder={locale==='ru'?'Описание изображения':'What the image shows'} onChange={set('mediaAlt')}/></label>
          </div>
          <p className={styles.hint}>{t.mediaHint}</p>
          <label>{t.source}<input disabled={!ready||!storageVerified||busy} type="text" maxLength={500} value={form.sourceUrl}
            placeholder={GROWTH_BRANDS[form.brand]+'/en/academy'} onChange={set('sourceUrl')}/></label>
          <p className={styles.hint}>{t.sourceHint}</p>
          <GrowthStudioSourcePicker brand={form.brand} sourceUrl={form.sourceUrl}
            locale={locale} disabled={!ready||!storageVerified||busy} onApply={applyPublicSource}/>
          <label>{t.schedule}<input disabled={!ready||!storageVerified||busy} type="datetime-local" value={form.scheduledAt} onChange={set('scheduledAt')}/></label>
          <p className={styles.hint}>{t.scheduleNote}</p>
          <div className={styles.manualSlotActions}>
            <button type="button" disabled={!ready||!storageVerified||busy} onClick={suggestManualTime}><CalendarDays size={15}/>{t.planNext}</button>
            <span>{locale==='ru'?'Пн–Пт · 10:00/17:00 по Торонто. Не прогноз лучшего времени.':'Mon–Fri · 10:00/17:00 Toronto. Editorial preset, not an analytics-based best time.'}</span>
          </div>
          <p className={styles.hint}>{t.captionHint}</p>
        </details>
        {plannedConflict>0&&<p className={styles.manualSlotConflict} role="alert">{t.planCollision}</p>}
        <div className={styles.publisherDiagnostics} role="status" aria-live="polite">
          <strong>{CHANNEL_CAPABILITIES[form.channel]?.name || form.channel} · {METHOD_LABELS[locale]?.[CHANNEL_CAPABILITIES[form.channel]?.mode] || METHOD_LABELS.en.manual}</strong>
           {form.channel==='instagram'&&form.placement==='story'&&<p className={styles.hint}>
             {locale==='ru'?'Story: публикуется только сам медиафайл, без подписи и кликабельной ссылки через этот API.':'Story: this API publishes the media only, without a caption or clickable link.'}
           </p>}
          {draftPreflight.characterLimit&&<p className={styles.hint}>{t.characterLabel}: <strong>{draftPreflight.characterCount} / {draftPreflight.characterLimit}</strong> · {draftPreflight.campaignLinkIncluded?t.characterWithLink:t.characterWithoutLink}</p>}
          {draftPreflight.issues.length>0&&<ul>{draftPreflight.issues.map(code=>
              <li key={code}>{CHANNEL_WARNINGS[locale]?.[code]||CHANNEL_WARNINGS.en[code]||code}</li>)}</ul>}
        </div>
        <div className={styles.editorActions}>
          <button className={styles.primary} disabled={!ready||!storageVerified||busy||!form.title.trim()} type="button" onClick={()=>execute('save')}><Check size={16}/>{t.save}</button>
          {isEditing&&<button type="button" disabled={!ready||!storageVerified||busy} onClick={reset}>{t.clear}</button>}
        </div>
        {isEditing&&<p className={styles.hint}>{t.draft}: #{editing.revision}. {t.notes}</p>}
      </div>
      <div className={styles.previewColumn}>
        <div className={styles.preview}>
          <div className={styles.previewTop}><span className={styles.brandDot}>H</span><div><strong>{BRANDS[form.brand]}</strong><small>{CHANNELS[form.channel]} · {form.locale.toUpperCase()}</small></div></div>
          {form.mediaUrl && /\.(?:jpe?g|png|webp|gif)$/i.test(form.mediaUrl)
            && <img className={styles.previewMedia} src={form.mediaUrl} alt={form.mediaAlt||''} loading="lazy" referrerPolicy="no-referrer" />}
          {form.mediaUrl && /\.mp4$/i.test(form.mediaUrl)
            && <div className={styles.previewVideo}>Video reference: {form.mediaUrl.split('/').pop()}</div>}
          <h3>{form.title||'—'}</h3><p className={styles.previewCopy}>{form.caption||'…'}</p>
          {trackingLink&&<div className={styles.tracking}>
            <span>{t.tracking}</span><code>{trackingLink}</code>
          </div>}
        </div>
        <div className={styles.help}>
          <h3>{t.links}</h3>
          <Link href="/admin/youtube-upload"><Send size={16}/>{t.youtube}</Link>
          <Link href="/admin/videos"><Megaphone size={16}/>{t.videos}</Link>
          <Link href="/admin/materials"><FileText size={16}/>{t.materials}</Link>
          <p>{t.notes}</p>
        </div>
      </div>
    </div>}
    {tab==='bulk'&&<GrowthStudioBulk locale={locale} base={form} ready={ready&&storageVerified} onCreated={onCreated}/>}
    {tab==='library'&&<section className={styles.library}>
      <h3>{t.library} · {library.length}</h3>
      <p className={styles.hint}>{t.mediaHint} <Link href="/admin/materials">{t.materials}</Link></p>
      {!library.length&&<p className={styles.empty}>{t.noPosts}</p>}
      <div className={styles.libraryGrid}>{library.map(item=><article key={item.brand+item.url} className={styles.libraryItem}>
        {/\.(?:jpe?g|png|webp|gif)$/i.test(item.url)
          ?<img src={item.url} alt={item.alt} loading="lazy" referrerPolicy="no-referrer"/>
          :<div className={styles.previewVideo}>Video: {item.url.split('/').pop()}</div>}
        <p>{BRANDS[item.brand]} · {item.alt}</p>
        <button type="button" onClick={()=>{
          setForm(old=>({...old,brand:item.brand,sourceUrl:old.brand===item.brand?old.sourceUrl:'',mediaUrl:item.url,mediaAlt:item.alt}))
          setEditing(null);setTab('compose');setNotice('')
        }}>{t.edit}</button></article>)}</div>
    </section>}
    {(tab==='posts'||tab==='calendar'||tab==='inbox')&&<div className={styles.filters}>
      <label>{t.brand}<select value={brandFilter} onChange={event=>setBrandFilter(event.target.value)}>
        <option value="all">{t.allBrands}</option>{Object.keys(BRANDS).map(key=><option key={key} value={key}>{BRANDS[key]}</option>)}</select></label>
      <label>{t.instagramAccount}<select value={accountFilter} onChange={event=>setAccountFilter(event.target.value)}>
        <option value="all">{t.allAccounts}</option>
        {GROWTH_INSTAGRAM_ACCOUNT_TARGETS.map(account=><option key={account.id} value={account.id}>{account.label}</option>)}
      </select></label>
      {tab!=='inbox'&&<label>{t.filter}<select value={filter} onChange={event=>setFilter(event.target.value)}>
        <option value="active">{t.all}</option><option value="all">{t.all} + {t.archived}</option>
        {['draft','approved','planned_manual','manual_done','sending','published','delivery_unknown','archived'].map(status=><option key={status} value={status}>{t[status]}</option>)}
      </select></label>}
    </div>}
    {tab==='inbox'&&<GrowthStudioManualInbox
      records={records.filter(post=>(brandFilter==='all'||post.brand===brandFilter)&&(accountFilter==='all'||post.socialAccountId===accountFilter))}
      locale={locale} ready={ready&&storageVerified} busy={busy}
      onEdit={edit} onMarkDone={markManualDone}/>}
    {tab==='calendar'&&<div className={styles.calendar}>
      <div className={styles.calendarHead}>
        <button type="button" aria-label={t.previous} onClick={()=>shiftMonth(-1)}>‹</button>
        <h3>{monthTitle}</h3>
        <button type="button" aria-label={t.next} onClick={()=>shiftMonth(1)}>›</button>
      </div>
      <div className={styles.calendarGrid}>
        {weekLabels.map(x=><span className={styles.weekday} key={x}>{x}</span>)}
        {Array.from({length:offset},(_,i)=><span key={'pad'+i} className={styles.emptyDay}/>)}
        {Array.from({length:daysInMonth},(_,i)=>{
          const key=month+'-'+String(i+1).padStart(2,'0')
          const items=scheduledByDay.get(key)||[]
          return <div className={key===today?styles.today:styles.day} key={key}>
            <span>{i+1}</span>
            {items.slice(0,3).map(post=><button key={post.id} title={post.title} onClick={()=>edit(post)} type="button">{CHANNELS[post.channel]}{post.socialAccountId?' · '+(GROWTH_INSTAGRAM_ACCOUNT_TARGETS.find(account=>account.id===post.socialAccountId)?.label||pinnedInstagramDestination(post.socialAccountId)?.label||'Instagram'):''} · {post.title}</button>)}
            {items.length>3&&<small>+{items.length-3}</small>}
          </div>
        })}
      </div>
      <p className={styles.hint}>{scheduled.length} {t.monthItems}. {t.notes}</p>
    </div>}
    {tab==='posts'&&evergreenSource&&<GrowthStudioEvergreen key={evergreenSource.id}
      source={evergreenSource} locale={locale} disabled={!ready||!storageVerified||busy}
      onClose={()=>setEvergreenSource(null)}
      onCreated={(items,reused)=>{
        onCreated(items);setEvergreenSource(null)
        setNotice(locale==='ru'
          ?reused?'Пакет повторов уже сохранён, дубли не созданы.':'Повторные черновики созданы. Проверьте и одобрите каждый отдельно.'
          :reused?'Repeat batch already exists — no duplicates.':'Repeat drafts created. Review and approve each separately.')
      }}/>} 
    {tab==='posts'&&<div id="growth-studio-posts" tabIndex={-1} role="region" aria-label={t.pending} className={styles.postList}>
      {!visible.length&&<p className={styles.empty}>{t.noPosts}</p>}
      {visible.map(post=><article key={post.id} className={styles.post}>
        <div className={styles.postHeading}><div><span className={styles.status} data-state={post.status}>{publicationStatusLabel(post.status,locale)}</span>
          <h3>{post.title}</h3><p>{BRANDS[post.brand]} · {CHANNELS[post.channel]}{post.socialAccountId?' · '+(GROWTH_INSTAGRAM_ACCOUNT_TARGETS.find(account=>account.id===post.socialAccountId)?.label||pinnedInstagramDestination(post.socialAccountId)?.label||'Instagram'):''} · {post.locale.toUpperCase()}</p>
          {post.scheduledAt&&<small>{formatTime(post.scheduledAt,locale)} · {t.localTime}</small>}</div>
          {!pinnedInstagramDestination(post.socialAccountId)&&!['sending','published','delivery_unknown','manual_done'].includes(post.status)
            && <button type="button" disabled={busy} onClick={()=>edit(post)}><Edit3 size={15}/>{t.edit}</button>}</div>
        <p className={styles.postExcerpt}>{post.caption||'—'}</p>
        {post.status==='published'&&post.delivery?.provider==='meta_graph_api'&&
          <p className={styles.verifiedText}>
            {post.channel==='facebook'?(locale==='ru'?'Публикация Facebook Page подтверждена Meta':'Facebook Page post confirmed by Meta'):post.delivery.mediaProductType==='STORY'?(locale==='ru'?'Story подтверждена Meta':'Story confirmed by Meta'):post.delivery.mediaProductType==='REELS'?(locale==='ru'?'Reel подтверждён Meta':'Reel confirmed by Meta'):(locale==='ru'?'Пост подтверждён Meta':'Post confirmed by Meta')}
            {' · ID: '+post.delivery.providerPostId}
            {post.delivery.url&&<> · <a href={post.delivery.url} target="_blank" rel="noopener noreferrer">
              {post.channel==='facebook'?(locale==='ru'?'Открыть в Facebook':'Open on Facebook'):(locale==='ru'?'Открыть в Instagram':'Open in Instagram')} ↗
            </a></>}
          </p>}
        <div className={styles.postButtons}>
          {!pinnedInstagramDestination(post.socialAccountId)&&getInstagramManualHandoff(post)&&
            <button type="button" aria-expanded={manualHandoffId===post.id}
              onClick={()=>setManualHandoffId(current=>current===post.id?null:post.id)}
              data-instagram-manual-open>
              <Send size={15}/>{locale==='ru'?'Передать в Instagram вручную':'Share manually in Instagram'}
            </button>}
          {post.status==='draft'&&<button type="button" disabled={busy||!ready||!storageVerified} onClick={()=>execute('approve',post)}><Check size={15}/>{t.approve}</button>}
          {post.status==='approved'&&!pinnedInstagramDestination(post.socialAccountId)&&<button type="button" disabled={busy||!ready||!storageVerified} onClick={()=>execute('plan',post)}><CalendarDays size={15}/>{t.plan}</button>}
          {post.channel==='instagram'&&post.status==='approved'&&post.socialAccountId&&!pinnedInstagramDestination(post.socialAccountId)&&
            <button type="button" disabled={busy||!ready||!storageVerified||!instagramReady(post.socialAccountId,post.placement)||
                !(post.placement==='story'?/\.(?:jpe?g|mp4)$/i:post.placement==='reel'?/\.mp4$/i:/\.jpe?g$/i).test(new URL(post.mediaUrl||'https://invalid.invalid').pathname)||
                (post.placement!=='reel'&&!post.mediaAlt)}
              title={instagramReady(post.socialAccountId,post.placement)
                ?(post.placement==='story'?t.instagramStoryPublish:post.placement==='reel'?t.instagramReelPublish:t.instagramPublish)
                :(t[instagramPublishReadiness(metaStatus,post.socialAccountId,post.placement).reason]||t.instagram_account_not_connected)}
              onClick={()=>sendInstagram(post)}>
              <Send size={15}/>{post.placement==='story'?t.instagramStoryPublish:post.placement==='reel'?t.instagramReelPublish:t.instagramPublish}</button>}
          {post.channel==='instagram'&&['story','reel'].includes(post.placement)&&post.status==='delivery_unknown'&&
            post.delivery?.providerState==='provider_processing'&&!post.delivery?.providerPostId&&
            <button type="button" disabled={busy||!ready||!storageVerified||!instagramReady(post.socialAccountId,post.placement)}
              title={instagramReady(post.socialAccountId,post.placement)?(post.placement==='reel'?t.instagramReelResume:t.instagramStoryResume):
                (t[instagramPublishReadiness(metaStatus,post.socialAccountId,post.placement).reason]||t.instagram_account_not_connected)} onClick={()=>sendInstagram(post,true)}>
              <RefreshCcw size={15}/>{post.placement==='reel'?t.instagramReelResume:t.instagramStoryResume}</button>}
          {post.channel==='instagram'&&post.status==='approved'&&post.socialAccountId&&!pinnedInstagramDestination(post.socialAccountId)&&
            !instagramReady(post.socialAccountId,post.placement)&&<p className={styles.hint} role="status">
              {t[instagramPublishReadiness(metaStatus,post.socialAccountId,post.placement).reason]||t.instagram_account_not_connected}
              {' · '}{locale==='ru'?'Откройте «Подключения» и обновите статус Meta.':'Open Connections and refresh the Meta account status.'}
            </p>}
          {post.channel==='facebook'&&post.status==='approved'&&post.socialAccountId&&
            <button type="button"
              disabled={busy||!ready||!storageVerified||!facebookReady(post.socialAccountId)||Boolean(post.mediaUrl)}
              title={facebookReady(post.socialAccountId)?t.facebookPublish:
                (t[facebookPagePublishReadiness(metaStatus,post.socialAccountId).reason]||t.facebook_account_not_connected)}
              onClick={()=>sendFacebook(post)}>
              <Send size={15}/>{t.facebookPublish}</button>}
          {post.channel==='facebook'&&post.status==='approved'&&
            (!facebookReady(post.socialAccountId)||Boolean(post.mediaUrl))&&
            <p className={styles.hint} role="status">
              {post.mediaUrl?t.facebook_media_not_supported:
                (t[facebookPagePublishReadiness(metaStatus,post.socialAccountId).reason]||t.facebook_account_not_connected)}
              {' · '}{locale==='ru'?'Откройте «Подключения» и обновите статус Meta.':'Open Connections and refresh Meta.'}
            </p>}
          {post.channel==='telegram'&&post.brand==='holistic_house'&&['approved','planned_manual'].includes(post.status)&&
            <button type="button" disabled={busy||!ready||!storageVerified||!telegramVerified}
              title={telegramVerified?t.telegramSend:locale==='ru'?'Сначала проверьте права бота в разделе подключений':'Verify bot posting rights under Connections first'} onClick={()=>sendTelegram(post)}>
              <Send size={15}/>{t.telegramSend}</button>}
          {post.status==='planned_manual'&&<button type="button" disabled={busy||!ready||!storageVerified}
            onClick={()=>markManualDone(post)}><CheckCheck size={15}/>{t.manualDoneButton}</button>}
          {post.status==='manual_done'&&<button type="button" disabled={busy||!ready||!storageVerified}
            onClick={()=>undoManualDone(post)}><RefreshCcw size={15}/>{t.manualUndo}</button>}
          {post.status==='manual_done'&&<small className={styles.manualDoneTimestamp}>{t.manualDoneTime}: {formatTime(post.manualDoneAt,locale)}</small>}
          {post.status==='published'&&post.delivery?.provider==='telegram'&&post.delivery?.url&&
            <a className={styles.deliveryLink} href={post.delivery.url} target="_blank" rel="noopener noreferrer">Telegram #{post.delivery.messageId} ↗</a>}
          {['approved','planned_manual','archived'].includes(post.status)&&<button type="button" disabled={busy||!ready||!storageVerified} onClick={()=>execute('reopen',post)}><RefreshCcw size={15}/>{t.reopen}</button>}
          {!['archived','sending','published','delivery_unknown','manual_done'].includes(post.status)&&
            <button type="button" disabled={busy||!ready||!storageVerified} onClick={()=>execute('archive',post)}><Trash2 size={15}/>{t.archive}</button>}
          {['approved','planned_manual','published'].includes(post.status)&&
            <button type="button" disabled={busy||!ready||!storageVerified} onClick={()=>{setEvergreenSource(post);setNotice('')}}>
              <RefreshCcw size={15}/>{locale==='ru'?'Подготовить повторы':'Prepare repeats'}</button>}
          <button type="button" onClick={()=>copyPost(post)}><Copy size={15}/>{t.copyPost}</button>
          {post.sourceUrl&&<button type="button" onClick={()=>copyLink(post)}><Copy size={15}/>{t.copy}</button>}
          <button type="button" onClick={()=>duplicate(post)}><Plus size={15}/>{t.duplicate}</button>
        </div>
        {manualHandoffId===post.id&&getInstagramManualHandoff(post)&&
          <section className={styles.help} data-instagram-manual-handoff
            aria-label={locale==='ru'?'Ручная публикация в Instagram':'Manual Instagram publication'}>
            <h3>{getInstagramManualHandoff(post).accountLabel} · {post.placement==='story'?'Story':post.placement==='reel'?'Reel':'Feed'}</h3>
            <p>{locale==='ru'
              ?'Без Meta OAuth публикацию можно завершить в приложении Instagram. Проверьте выбранный профиль перед отправкой.'
              :'Without Meta OAuth you can finish publishing in the Instagram app. Verify the account before posting.'}</p>
            <div className={styles.postButtons}>
              <a href={getInstagramManualHandoff(post).mediaUrl} target="_blank" rel="noopener noreferrer"
                className={styles.deliveryLink}>
                {locale==='ru'?'1 · Открыть и сохранить фото/видео':'1 · Open and save photo/video'}
              </a>
              <button type="button" onClick={()=>copyPost(post)}>
                <Copy size={15}/>{locale==='ru'?'2 · Скопировать текст':'2 · Copy caption'}
              </button>
              <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer"
                className={styles.deliveryLink}>
                {locale==='ru'?'3 · Открыть Instagram':'3 · Open Instagram'}
              </a>
            </div>
            <p className={styles.hint}>{locale==='ru'
              ?'Выберите сохранённый файл в Instagram и подтвердите публикацию там. Для Story текст нужно добавить на изображение или видео. Этот шаг не означает подтверждения от Meta и не меняет статус на «Опубликовано».'
              :'Select the saved file in Instagram and confirm posting there. For Stories, place text on the image or video. This handoff is not a Meta receipt and does not mark the post as published.'}</p>
          </section>}
      </article>)}
    </div>}
    </>}
  </section>
}
