'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight, BarChart3, BookOpen, ChevronRight, ClipboardList,
  FileText, Heart, Home, Leaf, LockKeyhole, MessageCircle, Play, Plus, Settings2, BriefcaseBusiness,
  Sparkles, UserRound, Users
} from 'lucide-react'
import { appFetch } from '@/lib/app/client-fetch'
import styles from './practice-showcase.module.css'
import PracticeWorkProfileIntro, {PracticeWorkProfilePresentation} from './practice-work-profile-intro'
import PracticeSocialProfile from './practice-social-profile'

const COPY = {
  ru: {
    title:'Моё пространство',
    spaceEyebrow:'МОЁ ПРОСТРАНСТВО · РАБОТА', workNavigation:'Разделы рабочего пространства', workTabs:{today:'Сегодня',services:'Услуги',clients:'Клиенты',requests:'Заявки',courses:'Курсы',materials:'Материалы'}, workQuickLabel:'Быстрые действия мастера', workQuick:{services:'Мои услуги',create:'Добавить услугу',course:'Создать курс',requests:'Заявки'}, telegramSignIn:'Войти через Telegram', telegramNote:'Если уже пользуетесь Google, сначала войдите через Google и привяжите Telegram в настройках.', subtitle:'Управляйте своими практиками и услугами',
    preview:'Публичный просмотр', yourProfile:'Ваш профиль', practitioner:'Практик Holistic House',
    profile:'Редактировать профиль', active:'Активно', offers:'услуг', requests:'Заявки',
    new:'новые', add:'Добавить', heroBadge:'ВАШИ ПРАКТИКИ',
    heroTitle:'Добавьте новую практику', heroLead:'Сессии, медитации, рейки и авторские материалы',
    create:'Создать', creations:'Что вы хотите добавить?', myOffers:'Мои предложения',
    allOffers:'Все предложения', tools:'Инструменты практики', clients:'Клиенты',
    contacts:'Контакты', inbox:'Сообщения', inboxLead:'Личный инбокс',
    services:'Услуги', servicesLead:'Мои услуги', materials:'Материалы',
    library:'Библиотека', analytics:'Аналитика', statistics:'Статистика',
    settings:'Профиль', settingsLead:'Настройки', community:'Сообщество',
    mentors:'Наставники', session:'Сессии', meditation:'Медитации',
    talisman:'Талисманы', reiki:'Рейки', course:'Курсы', masters:'Мастера',
    service:'Услуга', meditationOne:'Медитация', talismanOne:'Талисман',
    reikiOne:'Рейки поддержка', courseOne:'Курс', materialOne:'Материал',
    home:'Главная', practice:'Практика', forms:'Заявки', assets:'Материалы',
    signIn:'Войти с Google', signedIn:'Google подключён', gate:'Макет открыт без регистрации. Для создания и управления войдите через Google.',
    hint:'После входа вы вернётесь на эту же страницу. Ваши редакторы и данные остаются в основном кабинете.',
    authCancelled:'Вход не завершён. Можно повторить с любой кнопки.',
    authError:'Не удалось открыть Google-вход. Попробуйте ещё раз.',
    offline:'Не удалось проверить вход. Попробуйте ещё раз.',
    loginPrompt:'Нажмите на нужное действие — откроется вход через Google.',
    promptTitle:'Войти в кабинет практика?', promptText:'Войдите через Google или Telegram, чтобы продолжить выбранное действие. После входа вы вернётесь в Work.', lookAround:'Продолжить просмотр',
    countUnknown:'—', defaultName:'Ваш профиль', emptyName:'Заполните профиль',
    loading:'Проверяем вход…', moderation:'Новые материалы остаются черновиками до проверки и публикации.',
    example:'Пример оформления', editTitle:'Мой профиль', next:'Открыть',
    readyTitle:'Вы вошли в Практику',readyLead:'Главная страница и меню остаются такими же. Можно продолжить выбранное действие.',
    resume:'Продолжить',dismissResume:'Остаться на главной',
  },
  en: {
    title:'My Space',
    spaceEyebrow:'MY SPACE · PROFESSIONAL GROWTH', workNavigation:'Sections of your work space', workTabs:{today:'Today',services:'Services',clients:'Clients',requests:'Requests',courses:'Courses',materials:'Materials'}, workQuickLabel:'Quick practitioner actions', workQuick:{services:'My services',create:'Add service',course:'Create course',requests:'Requests'}, telegramSignIn:'Continue with Telegram', telegramNote:'Already have a Google account here? Sign in with Google first, then link Telegram in Settings.', subtitle:'Manage your practices and offerings',
    preview:'Public preview', yourProfile:'Your profile', practitioner:'Holistic House practitioner',
    profile:'Edit profile', active:'Active', offers:'services', requests:'Requests',
    new:'new', add:'Add', heroBadge:'YOUR PRACTICE',
    heroTitle:'Share a new practice', heroLead:'Sessions, meditations, Reiki and original materials',
    create:'Create', creations:'What would you like to add?', myOffers:'My offerings',
    allOffers:'All offerings', tools:'Practice tools', clients:'Clients',
    contacts:'Contacts', inbox:'Messages', inboxLead:'Private inbox',
    services:'Services', servicesLead:'My offerings', materials:'Materials',
    library:'Library', analytics:'Analytics', statistics:'Statistics',
    settings:'Profile', settingsLead:'Settings', community:'Community',
    mentors:'Practitioners', session:'Sessions', meditation:'Meditations',
    talisman:'Talismans', reiki:'Reiki', course:'Courses', masters:'Masters',
    service:'Service', meditationOne:'Meditation', talismanOne:'Talisman',
    reikiOne:'Reiki support', courseOne:'Course', materialOne:'Material',
    home:'Home', practice:'Practice', forms:'Requests', assets:'Materials',
    signIn:'Continue with Google', signedIn:'Google connected', gate:'Explore the design without signing in. Google is required to manage your practice.',
    hint:'You return to this same page after sign-in. All editors and data remain in your existing cabinet.',
    authCancelled:'Google sign-in was not completed. Select any action to try again.',
    authError:'Google sign-in is unavailable. Please try again.',
    offline:'Could not check your session. Try again.',
    loginPrompt:'Choose an action to continue with Google.',
    promptTitle:'Sign in to your workspace?', promptText:'Sign in with Google or Telegram to continue your selected action. You will return to Work afterwards.', lookAround:'Keep exploring',
    countUnknown:'—', defaultName:'Your profile', emptyName:'Complete your profile',
    loading:'Checking sign-in…', moderation:'New materials remain drafts until approved for publication.',
    example:'Layout preview', editTitle:'My profile', next:'Open',
    readyTitle:'Welcome back to Practice',readyLead:'Your home screen and menu stay the same. Continue when you are ready.',
    resume:'Continue',dismissResume:'Stay on home',
  },
  es: {
    title:'Mi espacio',
    spaceEyebrow:'MI ESPACIO · DESARROLLO PROFESIONAL', workNavigation:'Secciones de tu espacio de trabajo', workTabs:{today:'Hoy',services:'Servicios',clients:'Clientes',requests:'Solicitudes',courses:'Cursos',materials:'Materiales'}, workQuickLabel:'Acciones rápidas profesionales', workQuick:{services:'Mis servicios',create:'Añadir servicio',course:'Crear curso',requests:'Solicitudes'}, telegramSignIn:'Entrar con Telegram', telegramNote:'Si ya utilizas Google aquí, entra con Google y vincula Telegram después en Ajustes.', subtitle:'Gestiona tus prácticas y servicios',
    preview:'Vista pública', yourProfile:'Tu perfil', practitioner:'Profesional de Holistic House',
    profile:'Editar perfil', active:'Activos', offers:'servicios', requests:'Solicitudes',
    new:'nuevas', add:'Añadir', heroBadge:'TUS PRÁCTICAS',
    heroTitle:'Añade una práctica nueva', heroLead:'Sesiones, meditaciones, Reiki y materiales propios',
    create:'Crear', creations:'¿Qué quieres añadir?', myOffers:'Mis propuestas',
    allOffers:'Ver todas', tools:'Herramientas', clients:'Clientes',
    contacts:'Contactos', inbox:'Mensajes', inboxLead:'Bandeja privada',
    services:'Servicios', servicesLead:'Mis servicios', materials:'Materiales',
    library:'Biblioteca', analytics:'Analítica', statistics:'Estadísticas',
    settings:'Perfil', settingsLead:'Ajustes', community:'Comunidad',
    mentors:'Profesionales', session:'Sesiones', meditation:'Meditaciones',
    talisman:'Talismanes', reiki:'Reiki', course:'Cursos', masters:'Maestros',
    service:'Servicio', meditationOne:'Meditación', talismanOne:'Talismán',
    reikiOne:'Apoyo Reiki', courseOne:'Curso', materialOne:'Material',
    home:'Inicio', practice:'Práctica', forms:'Solicitudes', assets:'Materiales',
    signIn:'Entrar con Google', signedIn:'Google conectado', gate:'Explora el diseño sin iniciar sesión. Google es necesario para gestionar tu práctica.',
    hint:'Tras iniciar sesión volverás a esta misma página. Tus editores y datos siguen en tu espacio actual.',
    authCancelled:'No se completó el acceso. Puedes intentarlo de nuevo.',
    authError:'No se puede iniciar sesión con Google. Inténtalo de nuevo.',
    offline:'No se ha podido comprobar tu sesión. Inténtalo de nuevo.',
    loginPrompt:'Selecciona una acción para continuar con Google.',
    promptTitle:'¿Acceder a tu espacio?', promptText:'Entra con Google o Telegram para continuar con la acción elegida. Después volverás a Work.', lookAround:'Seguir explorando',
    countUnknown:'—', defaultName:'Tu perfil', emptyName:'Completa tu perfil',
    loading:'Comprobando sesión…', moderation:'Los nuevos materiales quedan como borradores hasta su aprobación.',
    example:'Vista de ejemplo', editTitle:'Mi perfil', next:'Abrir',
    readyTitle:'Has entrado en Práctica',readyLead:'Tu pantalla principal y menú permanecen iguales. Continúa cuando quieras.',
    resume:'Continuar',dismissResume:'Seguir en inicio',
  },
}

const CREATE = [
  { key:'service', label:'service', Icon:Leaf, tint:'green' },
  { key:'meditation', label:'meditationOne', Icon:Play, tint:'mint' },
  { key:'talisman', label:'talismanOne', Icon:Sparkles, tint:'violet' },
  { key:'reiki', label:'reikiOne', Icon:Heart, tint:'rose' },
  { key:'course', label:'courseOne', Icon:BookOpen, tint:'mint' },
  { key:'material', label:'materialOne', Icon:FileText, tint:'mint' },
]

const QUICK_CREATE_LABELS = {
  en:{service:'Add Service',course:'Create Course',material:'Add Material',practice:'Add Practice',myPage:'My Page',myPageHint:'My profile and info',settings:'Settings',settingsHint:'Preferences and account'},
  ru:{service:'Добавить услугу',course:'Создать курс',material:'Добавить материал',practice:'Добавить практику',myPage:'Моя страница',myPageHint:'Профиль и информация',settings:'Настройки',settingsHint:'Аккаунт и предпочтения'},
  es:{service:'Añadir servicio',course:'Crear curso',material:'Añadir material',practice:'Añadir práctica',myPage:'Mi página',myPageHint:'Perfil e información',settings:'Ajustes',settingsHint:'Cuenta y preferencias'},
}
const FEATURED_CREATIONS = [
  {key:'service',Icon:Leaf},{key:'course',Icon:Plus},{key:'material',Icon:FileText}
]

const CATEGORIES = [
  { key:'session', label:'session', icon:Leaf, artwork:'sessions' },
  { key:'meditationList', label:'meditation', icon:Play, artwork:'meditations' },
  { key:'talismanList', label:'talisman', icon:Sparkles, artwork:'talismans' },
  { key:'reikiList', label:'reiki', icon:Heart, artwork:'reiki' },
  { key:'courseList', label:'course', icon:BookOpen, artwork:'courses' },
  { key:'masters', label:'masters', icon:Users, artwork:'masters' },
]

const TOOLS = [
  { key:'clients', label:'clients', note:'contacts', Icon:Users },
  { key:'requests', label:'requests', note:'new', Icon:ClipboardList },
  { key:'messages', label:'inbox', note:'inboxLead', Icon:MessageCircle },
  { key:'services', label:'services', note:'servicesLead', Icon:Leaf },
  { key:'materials', label:'materials', note:'library', Icon:FileText },
  { key:'analytics', label:'analytics', note:'statistics', Icon:BarChart3 },
  { key:'profile', label:'settings', note:'settingsLead', Icon:UserRound },
  { key:'community', label:'community', note:'mentors', Icon:Users },
]

const TABS = [
  { key:'home', label:'home', Icon:Home },
  { key:'practice', label:'practice', Icon:Leaf },
  { key:'requests', label:'forms', Icon:ClipboardList },
  { key:'materials', label:'assets', Icon:BookOpen },
  { key:'profile', label:'settings', Icon:UserRound },
]

function destination(locale, key) {
  // Only the existing, server-protected editors. No second CRM or new payments.
  const appLocale = locale === 'es' ? 'en' : locale
  const root = '/' + appLocale + '/app/practice'
  const routes = {
    // The Home tab is the public homepage, never the old personal login gate.
    home:'/' + locale,
    // The highlighted tab retains the same signed-in preview; editors live in their own tools.
    practice:'/' + locale + '/practice',
    create:root + '?panel=services&create=1&starter=session',
    service:root + '?panel=services&create=1&starter=session',
    intro:root + '?panel=services&create=1&starter=intro',
    workshop:root + '?panel=services&create=1&starter=workshop',
    diagnostic:root + '?panel=services&create=1&starter=diagnostic',
    energy:root + '?panel=services&create=1&starter=energy',
    personal:root + '?panel=services&create=1&starter=personal',
    meditation:root + '?panel=meditations&meditation=audio',
    talisman:root + '?panel=services&create=1&starter=talisman',
    reiki:root + '?panel=services&create=1&starter=reiki',
    course:root + '?panel=materials&materialTab=courses&create=1',
    material:root + '?panel=materials&materialTab=articles',
    session:root + '?panel=services',
    meditationList:root + '?panel=meditations',
    talismanList:root + '?panel=services',
    reikiList:root + '?panel=services',
    courseList:root + '?panel=materials&materialTab=courses',
    masters:'/' + appLocale + '/masters',
    clients:root + '?panel=clients',
    requests:'/' + locale + '/app/messages?section=clients&tab=requests',
    messages:'/' + appLocale + '/app/messages?section=clients&tab=chats',
    services:root + '?panel=services',
    materials:root + '?panel=materials',
    reports:root + '?panel=express-reports',
    analytics:root + '?panel=analytics',
    profile:root + '?panel=profile',
    community:'/' + appLocale + '/masters',
  }
  return routes[key] || root
}

const RESUMABLE_ACTIONS = new Set([
  'create','service','intro','workshop','diagnostic','energy','personal','session','meditation',
  'talisman','reiki','course','material','meditationList','talismanList',
  'reikiList','courseList','clients','requests','messages','services',
  'materials','analytics','profile','reports',
])
const PRO_STARTS = new Set(['diagnostic','energy','personal','meditation','profile'])
const ACTION_NAMES = {
  en:{intro:'Introduction',workshop:'Workshop',diagnostic:'Personal diagnostics',energy:'Energy support',personal:'Personal session',meditation:'Meditation',reiki:'Reiki support'},
  ru:{intro:'Вводная встреча',workshop:'Семинар',diagnostic:'Диагностика',energy:'Энергетическая поддержка',personal:'Личная сессия',meditation:'Медитация',reiki:'Рейки'},
  es:{intro:'Introducción',workshop:'Taller',diagnostic:'Diagnóstico personal',energy:'Apoyo energético',personal:'Sesión personal',meditation:'Meditación',reiki:'Reiki'},
}

function countRequests(list) {
  return list.filter(item => item?.status === 'requested').length
}

export default function PracticeShowcase({ locale = 'en', presentationStorageOrigin = '' }) {
  const router = useRouter()
  const t = COPY[locale] || COPY.en
  const shortcut = QUICK_CREATE_LABELS[locale] || QUICK_CREATE_LABELS.en
  const [session, setSession] = useState('checking')
  const [practice, setPractice] = useState(null)
  const [displayName, setDisplayName] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [pendingAction, setPendingAction] = useState('')
  const [moreCreateOpen, setMoreCreateOpen] = useState(false)
  const [nextAction, setNextAction] = useState('')
  const [telegramAvailable, setTelegramAvailable] = useState(false)
  const signedIn = session === 'signed'

  const checkSession = useCallback(async (signal) => {
    try {
      await appFetch('bootstrap', undefined, undefined, { signal })
      if (signal?.aborted) return
      setSession('signed')
      // Both endpoints are private. No practitioner data is returned during SSR.
      const [contact, practitioner] = await Promise.allSettled([
        appFetch('auth/contact-profile', undefined, undefined, { signal }),
        fetch('/api/app/practice', { credentials:'same-origin', cache:'no-store', signal })
          .then(async response => response.ok ? response.json() : null),
      ])
      if (signal?.aborted) return
      if (contact.status === 'fulfilled') setDisplayName(contact.value?.displayName || '')
      if (practitioner.status === 'fulfilled' && practitioner.value && !practitioner.value.error)
        setPractice(practitioner.value)
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') return
      setSession(error?.status === 401 ? 'guest' : 'unavailable')
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void checkSession(controller.signal)
    const params = new URLSearchParams(window.location.search)
    const start = params.get('start')
    if (PRO_STARTS.has(start)) setPendingAction(start)
    // Remove legacy OAuth ?ready=<action> links before rendering the
    // authenticated dashboard. They must never shift the approved hero.
    // Explicit Pro ?start=... intent remains available independently.
    if (params.has('ready')) {
      const cleanUrl = new URL(window.location.href)
      cleanUrl.searchParams.delete('ready')
      window.history.replaceState(window.history.state, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash)
    }
    if (params.get('auth') === 'cancelled' || params.get('auth') === 'failed')
      setNotice(t.authCancelled)
    return () => controller.abort()
  }, [checkSession, t.authCancelled])

  // Only offer Telegram when the existing auth provider says it is configured.
  useEffect(() => {
    if (!pendingAction || signedIn) return undefined
    const controller = new AbortController()
    appFetch('auth/providers', undefined, undefined, {signal:controller.signal})
      .then(providers => { if (!controller.signal.aborted) setTelegramAvailable(providers?.telegram === true) })
      .catch(() => { if (!controller.signal.aborted) setTelegramAvailable(false) })
    return () => controller.abort()
  }, [pendingAction, signedIn])

  // The Google callback and Pro deep links must leave this same dashboard
  // on screen. An explicit Continue click (never an effect) opens an editor.
  useEffect(() => {
    if (!signedIn) return
    const start = new URLSearchParams(window.location.search).get('start')
    if (!PRO_STARTS.has(start)) return
    setPendingAction('')
    setNextAction(start)
  }, [signedIn])

  function continueAction() {
    if (!signedIn || !RESUMABLE_ACTIONS.has(nextAction)) return
    // A protected Next document needs a fresh CSP nonce/session-bound bootstrap.
    // Safari can drop a lazy JS chunk during SPA transition from the public
    // practitioner showcase to /app. This is an explicit user action, not OAuth
    // auto-navigation. Destination remains a local allowlisted route.
    window.location.assign(destination(locale, nextAction))
  }
  function dismissContinue() {
    setNextAction('')
    const url = new URL(window.location.href)
    url.searchParams.delete('ready')
    url.searchParams.delete('start')
    window.history.replaceState(window.history.state, '', url.pathname+url.search+url.hash)
  }

  // Links within Work require a verified session, except the public Life/Work switch.
  function interceptGuestWorkLink(event) {
    if (signedIn) return
    const target=event.target?.closest?.('a[href]')
    if (!target || target.closest('[data-profile-mode-switch]') ||
      target.closest('[data-profile-language-switch]') ||
      target.closest('[data-profile-chrome-navigation]') ||
      target.closest('[data-work-home-link]')) return
    // Public YouTube presentation links are readable without a login.
    // Keep every practitioner action and all other guest links auth-gated.
    if (target.closest('[data-profile-video-hero]') &&
      /^https:\/\/www\.youtube\.com\/(?:@aatapro(?:\/|$)|watch\?v=)/.test(target.getAttribute('href') || '')) return
    event.preventDefault()
    event.stopPropagation()
    setNotice('')
    setPendingAction('profile')
  }

  function openAction(key) {
    if (busy) return
    // This selected tab is already the new practitioner page. It must never
    // request Google sign-in or send a visitor to the legacy Account landing.
    if (key === 'practice') {
      // Re-selecting Today is still an action in the public Profile Work mode.
      if (!signedIn) {
        setNotice('')
        setPendingAction('profile')
        return
      }
      setPendingAction('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    // Public exploration and the approved showcase never demand a Google session.
    if (['home','masters','community'].includes(key)) {
      if (!signedIn) {
        setNotice('')
        setPendingAction(key)
        return
      }
      router.push(destination(locale, key))
      return
    }
    if (signedIn) {
      // Use a new document for the protected cabinet: preserve complete
      // hydration and server-owned CSP/session context on iOS WebKit.
      window.location.assign(destination(locale, key))
      return
    }
    // Actual edit/actions prompt Google, then open the existing protected tool.
    setNotice('')
    setPendingAction(key)
  }

  async function confirmSignIn() {
    if (busy) return
    const key = pendingAction || 'profile'
    setBusy(key)
    setNotice('')
    try {
      if (session === 'checking') {
        try {
          await appFetch('bootstrap')
          setSession('signed')
          setPendingAction('')
          void checkSession()
          // The user has already tapped a protected action. If the session
          // was merely still checking, honour that explicit click directly.
          window.location.assign(destination(locale, key))
          return
        } catch (error) {
          if (error?.status !== 401) throw error
        }
      }
      // Google always returns to the unchanged dashboard. Do not pass the
      // pending action in profi: that generated ?ready=create and a large
      // unexpected Continue card above the six creation tiles on iPhone.
      // Once signed in, the person chooses the action on the same screen.
      const result = await appFetch('auth/start', { locale, continueTo:'practice-preview' })
      if (!result?.redirectUrl || !result.redirectUrl.startsWith('https://'))
        throw new Error('INVALID_OAUTH_REDIRECT')
      window.location.assign(result.redirectUrl)
    } catch (error) {
      setNotice(error?.status === 503 ? t.offline : t.authError)
    } finally {
      setBusy('')
    }
  }

  async function confirmTelegramSignIn() {
    if (busy || !telegramAvailable) return
    setBusy('telegram')
    setNotice('')
    try {
      const result = await appFetch('auth/start', { locale, provider:'telegram', continueTo:'practice-preview' })
      if (!result?.redirectUrl || !result.redirectUrl.startsWith('https://'))
        throw new Error('INVALID_OAUTH_REDIRECT')
      window.location.assign(result.redirectUrl)
    } catch (error) {
      setNotice(error?.status === 503 ? t.offline : t.authError)
    } finally { setBusy('') }
  }

  useEffect(() => {
    if (!pendingAction) return undefined
    const closeOnEscape = event => { if (event.key === 'Escape' && !busy) setPendingAction('') }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [pendingAction, busy])

  const practitioner = practice?.practitioner
  const name = (practitioner?.profile?.displayName || practitioner?.draftProfile?.displayName || displayName || '').trim()
  const services = Array.isArray(practice?.services) ? practice.services : []
  const requests = Array.isArray(practice?.requests) ? practice.requests : []
  const active = services.filter(item => item.status === 'published').length
  const newRequests = countRequests(requests)
  const initials = name ? name.slice(0, 1).toUpperCase() : ''
  const photoPath = practitioner?.profile?.photoPath || practitioner?.draftProfile?.photoPath
  const profilePhoto = typeof photoPath === 'string' &&
    (photoPath.startsWith('https://') || (photoPath.startsWith('/') && !photoPath.startsWith('//')))
    ? photoPath : ''
  const metric = signedIn && practice ? String(active) : t.countUnknown
  const requestMetric = signedIn && practice ? String(newRequests) : t.countUnknown

  return <div className={styles.screen} data-practice-showcase onClickCapture={interceptGuestWorkLink} data-practice-design="unified-20261028" data-auth-state={session}>
    <div className={styles.shell}>
      <PracticeWorkProfileIntro locale={locale} onAction={openAction} activeCount={metric} requestCount={requestMetric}>
        <PracticeSocialProfile locale={locale} practitioner={practitioner} services={services} signedIn={signedIn} storageOrigin={presentationStorageOrigin} onAction={openAction} />
      </PracticeWorkProfileIntro>


      {signedIn && RESUMABLE_ACTIONS.has(nextAction) && <section
        className={styles.resumePanel} data-practice-after-google role="status">
        <div className={styles.resumeCopy}>
          <strong>{t.readyTitle}</strong>
          <small>{t.readyLead}</small>
        </div>
        <button type="button" className={styles.resumeButton} onClick={continueAction}>
          {t.resume}: {ACTION_NAMES[locale]?.[nextAction] || t[nextAction] || t.create}
          <ArrowRight size={16} aria-hidden="true"/>
        </button>
        <button type="button" className={styles.resumeDismiss} onClick={dismissContinue}>
          {t.dismissResume}
        </button>
      </section>}


      <nav className={styles.accountNav} data-work-account-actions aria-label={t.yourProfile}>
        <Link href={'/' + locale + '/my-page'} prefetch={false}
          className={styles.accountTile} data-work-my-page>
          <span className={styles.accountIcon}><UserRound size={29} aria-hidden="true"/></span>
          <span><strong>{shortcut.myPage}</strong><small>{shortcut.myPageHint}</small></span>
        </Link>
        <Link href={'/' + (locale === 'es' ? 'en' : locale) + '/app/settings'} prefetch={false}
          className={styles.accountTile} data-work-settings>
          <span className={styles.accountIcon}><Settings2 size={29} aria-hidden="true"/></span>
          <span><strong>{shortcut.settings}</strong><small>{shortcut.settingsHint}</small></span>
        </Link>
      </nav>

      <nav className={styles.createActions} data-work-create-buttons aria-label={t.creations}>
        {FEATURED_CREATIONS.map(({key,Icon}) =>
          <button key={key} type="button" data-work-create-button={key}
            className={styles.createAction + (key === 'service' ? ' ' + styles.createActionPrimary : '')}
            aria-busy={busy === key} onClick={() => void openAction(key)}>
            <Icon size={29} strokeWidth={1.9} aria-hidden="true"/>
            <strong>{shortcut[key]}</strong>
          </button>)}
        <button type="button" data-work-create-button="practice" className={styles.createAction}
          aria-expanded={moreCreateOpen && signedIn} aria-controls="work-create-more-options"
          onClick={() => signedIn ? setMoreCreateOpen(value => !value) : openAction('create')}>
          <Sparkles size={29} strokeWidth={1.9} aria-hidden="true"/>
          <strong>{shortcut.practice}</strong>
        </button>
      </nav>

      <div id="work-create-more-options" className={styles.extraCreateChoices}
        data-work-create-tools hidden={!moreCreateOpen || !signedIn} aria-label={t.creations}>
        {CREATE.filter(({key}) => !['service','course','material'].includes(key))
          .map(({key,label,Icon,tint}) => <button key={key} type="button"
            className={styles.quickTile + ' ' + styles[tint]} onClick={() => void openAction(key)}
            aria-busy={busy === key}>
            <span className={styles.tileIcon}><Icon size={25} aria-hidden="true"/></span>
            <span className={styles.tileCopy}><strong>{t[label]}</strong><small>{t.add}</small></span>
            <ChevronRight className={styles.tileArrow} size={15} aria-hidden="true"/>
          </button>)}
      </div>

      <details className={styles.moreDisclosure} data-work-more-tools>
        <summary><span className={styles.disclosureIcon}><BriefcaseBusiness size={22} aria-hidden="true"/></span>
          <span>{t.tools}</span><ChevronRight size={22} aria-hidden="true"/></summary>
      <section className={styles.offers}>
        <div className={styles.sectionTitle}>
          <h2>{t.myOffers}</h2>
          <button type="button" onClick={() => void openAction('services')}>{t.allOffers} <ArrowRight size={17} aria-hidden="true"/></button>
        </div>
        <div className={styles.offerRail}>
          {CATEGORIES.map(({ key, label, icon:Icon, artwork }, i) =>
            <button type="button" key={key} className={styles.offerCard + ' ' + styles[artwork] + (i === 0 ? ' ' + styles.selectedOffer : '')}
              onClick={() => void openAction(key)}>
              <span className={styles.offerIcon}><Icon size={18} aria-hidden="true"/></span>
              <strong>{t[label]}</strong>
            </button>
          )}
        </div>
      </section>

      <section className={styles.toolbox}>
        <div className={styles.sectionTitle}><h2>{t.tools}</h2></div>
        <div className={styles.toolGrid}>
          {TOOLS.map(({ key, label, note, Icon }) =>
            <button key={key} type="button" className={styles.tool} onClick={() => void openAction(key)}>
              <span className={styles.toolIcon}><Icon size={23} aria-hidden="true"/></span>
              <span className={styles.toolCopy}><strong>{t[label]}</strong><small>
                {key === 'requests' && signedIn && practice ? t.new + ': ' + String(newRequests) : t[note]}
              </small></span>
              {key === 'requests' && signedIn && newRequests > 0 && <span className={styles.requestBadge} aria-label={String(newRequests) + ' ' + t.new}>{newRequests}</span>}
              <ChevronRight size={16} aria-hidden="true"/>
            </button>
          )}
        </div>
      </section>
      <section className={styles.identity} aria-label={t.yourProfile}>
        <span className={styles.avatar} aria-hidden="true">{signedIn
          ? (profilePhoto
            ? <Image src={profilePhoto} alt="" width={68} height={68} unoptimized />
            : (initials || <UserRound size={42}/>))
          : <Image src="/images/holistic-house/support-reference-avatar.webp" alt="" width={68} height={68} />}</span>
        <div className={styles.identityCopy}>
          <strong>{signedIn ? (name || t.emptyName) : t.defaultName}</strong>
          <small>{t.practitioner}</small>
          <div className={styles.identityActions} data-work-profile-actions>
            <button type="button" onClick={() => void openAction('profile')}>{t.profile} <ArrowRight size={15}/></button>
          </div>
        </div>

      </section>
        <PracticeWorkProfilePresentation locale={locale} />
      </details>

      {notice && !pendingAction && <p className={styles.notice} role="status">{notice}</p>}
    </div>

    {pendingAction && !signedIn && <div className={styles.modalBackdrop}>
      <section className={styles.signInModal} role="dialog" aria-modal="true" aria-labelledby="practice-login-title">
        <span className={styles.modalIcon}><LockKeyhole size={27} aria-hidden="true"/></span>
        <h2 id="practice-login-title">{t.promptTitle}</h2>
        <p>{t.promptText}</p>
        {notice && <p role="alert" className={styles.modalError}>{notice}</p>}
        <button type="button" autoFocus className={styles.modalPrimary} disabled={Boolean(busy)}
          onClick={() => void confirmSignIn()}>{t.signIn} <ArrowRight size={19} aria-hidden="true"/></button>
        <button type="button" className={styles.modalTelegram}
          disabled={Boolean(busy) || !telegramAvailable}
          onClick={() => void confirmTelegramSignIn()}>{t.telegramSignIn} <ArrowRight size={19} aria-hidden="true"/></button>
        <p className={styles.telegramNote}>{telegramAvailable ? t.telegramNote : (
          locale === 'ru' ? 'Вход через Telegram пока не подключён. Используйте Google.' :
          locale === 'es' ? 'Telegram aún no está conectado. Usa Google.' :
          'Telegram sign-in is not enabled yet. Use Google.'
        )}</p>
        <button type="button" className={styles.modalSecondary} disabled={Boolean(busy)}
          onClick={() => setPendingAction('')}>{t.lookAround}</button>
      </section>
    </div>}

    <nav className={styles.bottomNav} data-legacy-practice-bottom-nav aria-label={t.practice}>
      {TABS.map(({key, label, Icon}) =>
        <button key={key} type="button" className={styles.navItem + (key === 'practice' ? ' ' + styles.navActive : '')}
          onClick={() => void openAction(key)} aria-current={key === 'practice' ? 'page' : undefined}>
          <Icon size={21} aria-hidden="true"/><span>{t[label]}</span>
        </button>
      )}
    </nav>
  </div>
}
