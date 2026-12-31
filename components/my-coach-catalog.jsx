'use client'
import { HolisticHouseBrand } from './holistic-house-brand'
import {goalCoachHref, introductoryCoachHref} from '@/lib/coaching/goal-entry-link.mjs'
import {clarityCoachHref} from '@/lib/coaching/clarity-entry-link.mjs'

import { memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import useCoachCatalogPreferences from './use-coach-catalog-preferences'
import {catalogCourseHref} from '@/lib/my-coach-catalog-view.mjs'
import Link from 'next/link'
import CoachSessionDocumentLink from './app/coach-session-document-link'
import {coachProfileHref,coachPresentationHref,coachPresentationFormatForSource} from '@/lib/coaching/coach-profile-navigation.mjs'
import dynamic from 'next/dynamic'
import { StaticPortrait } from '@/components/static-portrait'
import { BookOpen, RotateCcw, Search, ShieldCheck, SlidersHorizontal, Users, MoreHorizontal, Zap, Leaf, Flower2, Target, ClipboardCheck, Mic, BarChart3 } from 'lucide-react'
import {ArrowRight,Heart,Sparkles,MyCoachCatalogIconDefs} from './my-coach-catalog-icons'
import {
  PUBLIC_COACH_PERSONA_IDS, PUBLIC_COACH_RAIL_IDS, PUBLIC_COACH_PERSONAS, PUBLIC_COACH_TOPICS, coachSessionHref, coachStagePrompt, getCoachPersona, COACH_METHOD_CODES, resolveCoachMethodId,
  localCoachText, normalizeCoachSettings,
} from '@/lib/coaching/persona-registry-public.mjs'
import {getPublicCoachStylePassport} from '@/lib/coaching/coach-style-passports-public.mjs'
import {coachModuleMotionMedia,coachModuleStaticMedia} from '@/lib/coaching/coach-module-media.mjs'
import styles from './my-coach-catalog.module.css'
import heroStyles from './my-coach-mira-landing.module.css'
import {MY_COACH_STATIC_ARTWORK} from '@/lib/coaching/my-coach-static-artwork.mjs'
import MyCoachExpressStart from './my-coach-express-start'
import MyCoachFeaturedCourses from './my-coach-featured-courses'
import MyCoachHero,{MyCoachMotionMedia} from './my-coach-hero'
import MyCoachEditorialCard, { MyCoachEditorialShortcut } from './my-coach-editorial-card'
import { HeaderCreditProfile } from './header-credit-profile'
import { whatsappEnquiryUrl, telegramEnquiryUrlFromWhatsApp } from '@/lib/whatsapp-enquiry'

// Expanded coach profile only; do not load its controls before first paint.
const MyCoachNewsFeed = dynamic(() => import('./my-coach-news-feed'), { ssr: false })
const MyCoachCommunicationStyle = dynamic(() => import('./my-coach-communication-style'), { ssr: false })
const IdeasDiscovery = dynamic(() => import('./ideas-discovery').then(module => module.IdeasDiscovery), { ssr: false })
const MyCoachMessengerActions = dynamic(
  () => import('./mandatory-messenger-actions').then(module => module.MandatoryMessengerActions),
  { ssr: false },
)

const words = {
  en: {
    eyebrow: 'HOLISTIC HOUSE · MY COACH',
    title: 'Find your AI coach',
    intro: 'Seven distinct coaching personas. Choose the approach that fits your situation, then adjust how your coach asks questions.',
    aiNotice: 'These are fictional AI personas, not real practitioners. Coaching supports reflection; it does not replace medical or mental health care.',
    search: 'Search coaches and topics', searchPlaceholder: 'E.g. relationships, decisions, habits',
    all: 'All coaches', favorites: 'Favorites', noResults: 'No coaches match. Clear the filters to see everyone.',
    topics: 'Choose a direction', profile: 'Coach profile', about: 'About this coach',
    archetype:'Archetype',style:'Style',workStyle:'How this coach works',
    suited: 'Good for', method: 'Approaches', example: 'How this coach starts',
    adjust: 'Your conversation settings', adjustNote: 'Settings change the tone and optional follow-up questions, not the safety rules.',
    warmth: 'Warmth', directness: 'Directness', pace: 'Pace', depth: 'Depth',
    less: 'Less', more: 'More', slow: 'Gentle', balanced: 'Balanced', fast: 'Fast',
    light: 'Practical', deep: 'Reflective', reset: 'Reset style',
    preview: 'Preview of a follow-up question', start: 'Start guided coaching',
    viewProfile: 'Explore coach', favorite: 'Add to favorites', unfavorite: 'Remove from favorites',
    chosen: 'Selected', available: '7 characters', change: 'Change your coach anytime',
    sessionNote: 'After sign-in and your explicit consent, a generative text dialogue is offered when a verified free privacy-preserving model is configured. Reviewed guided questions remain available as a fallback; two-way AI voice is not enabled.',
    back: 'Coaching Lounge', human: 'Human specialists', privacy: 'Search stays in this browser. Signed-in favorites and course choices sync with your account; guest choices stay on this device.',
    safety: 'One question at a time · No diagnoses · Your decisions remain yours',
  },
  ru: {
    eyebrow: 'HOLISTIC HOUSE · MY COACH',
    title: 'Выберите своего AI-коуча',
    intro: 'Семь разных AI-персонажей. Выберите подходящий стиль и настройте, как коуч будет задавать вопросы.',
    aiNotice: 'Это вымышленные AI-персонажи, а не реальные специалисты. Коучинг помогает размышлять, но не заменяет медицинскую или психотерапевтическую помощь.',
    search: 'Поиск по коучам и темам', searchPlaceholder: 'Например: отношения, решение, привычки',
    all: 'Все коучи', favorites: 'Избранные', noResults: 'По запросу никого нет. Сбросьте фильтры, чтобы увидеть всех.',
    topics: 'Выберите направление', profile: 'Профиль коуча', about: 'О коуче',
    archetype:'Архетип',style:'Стиль',workStyle:'Манера работы',
    suited: 'Подходит для', method: 'Методики', example: 'Как коуч начинает разговор',
    adjust: 'Настройки разговора', adjustNote: 'Настройки меняют тон и дополнительные вопросы, но не правила безопасности.',
    warmth: 'Теплота', directness: 'Прямота', pace: 'Темп', depth: 'Глубина',
    less: 'Меньше', more: 'Больше', slow: 'Мягкий', balanced: 'Средний', fast: 'Быстрый',
    light: 'Практично', deep: 'Глубоко', reset: 'Вернуть стиль',
    preview: 'Пример дополнительного вопроса', start: 'Начать коучинг-сессию',
    viewProfile: 'Открыть профиль', favorite: 'В избранное', unfavorite: 'Убрать из избранного',
    chosen: 'Выбран', available: '7 персонажей', change: 'Коуча можно сменить в любой момент',
    sessionNote: 'После входа и вашего согласия доступен генеративный текстовый диалог, если настроена проверенная бесплатная модель с защитой данных. Программа с проверенными вопросами остаётся запасным вариантом. Двусторонний AI-голос не подключён.',
    back: 'Гостиная коучинга', human: 'Реальные специалисты', privacy: 'Поиск остаётся в браузере. Избранное и выбранный курс синхронизируются с аккаунтом после входа; гостевой выбор остаётся на устройстве.',
    safety: 'Один вопрос за раз · Без диагнозов · Решение остаётся за вами',
  },
  es: {
    eyebrow: 'HOLISTIC HOUSE · MY COACH',
    title: 'Elige tu coach de IA',
    intro: 'Siete personajes diferentes. Elige el estilo apropiado y adapta cómo hace las preguntas.',
    aiNotice: 'Son personajes ficticios de IA, no profesionales reales. El coaching ayuda a reflexionar, pero no sustituye la atención clínica.',
    search: 'Buscar coaches y temas', searchPlaceholder: 'Ej.: relaciones, decisiones, hábitos',
    all: 'Todos los coaches', favorites: 'Favoritos', noResults: 'No hay resultados. Borra los filtros para verlos todos.',
    topics: 'Elige una dirección', profile: 'Perfil del coach', about: 'Sobre el coach',
    archetype:'Arquetipo',style:'Estilo',workStyle:'Cómo trabaja',
    suited: 'Adecuado para', method: 'Métodos', example: 'Así comienza la conversación',
    adjust: 'Ajustes de conversación', adjustNote: 'Cambian el tono y preguntas adicionales, no las reglas de seguridad.',
    warmth: 'Calidez', directness: 'Claridad directa', pace: 'Ritmo', depth: 'Profundidad',
    less: 'Menos', more: 'Más', slow: 'Suave', balanced: 'Equilibrado', fast: 'Rápido',
    light: 'Práctico', deep: 'Reflexivo', reset: 'Restablecer estilo',
    preview: 'Ejemplo de pregunta de seguimiento', start: 'Empezar coaching guiado',
    viewProfile: 'Ver perfil', favorite: 'Añadir favorito', unfavorite: 'Quitar favorito',
    chosen: 'Seleccionado', available: '7 personajes', change: 'Cambia de coach cuando quieras',
    sessionNote: 'Tras iniciar sesión y dar consentimiento, se ofrece diálogo de texto generativo si hay un modelo gratuito con privacidad verificada. Las preguntas guiadas siguen disponibles. La voz bidireccional no está activada.',
    back: 'Sala de coaching', human: 'Profesionales reales', privacy: 'La búsqueda queda en este navegador. Los favoritos y el curso elegido se sincronizan con tu cuenta al iniciar sesión; la selección de invitado queda en el dispositivo.',
    safety: 'Una pregunta por turno · Sin diagnósticos · Tú decides',
  },
}
const topicText = {
  en: { clarity: 'Clarity', resilience: 'Calm & support', relationships: 'Relationships', career: 'Career & business',
    meaning: 'Meaning', habits: 'Habits', creativity: 'Creativity', decisions: 'Decisions' },
  ru: { clarity: 'Ясность', resilience: 'Опора и спокойствие', relationships: 'Отношения', career: 'Карьера и бизнес',
    meaning: 'Смысл', habits: 'Привычки', creativity: 'Творчество', decisions: 'Решения' },
  es: { clarity: 'Claridad', resilience: 'Calma y apoyo', relationships: 'Relaciones', career: 'Carrera y negocio',
    meaning: 'Sentido', habits: 'Hábitos', creativity: 'Creatividad', decisions: 'Decisiones' },
}

const designCopy = {
  en: {
    lead: 'Choose your coach for a personal guided session',
    filters: 'Filters', allTopics: 'All topics', recommended: 'Recommended', favorites: 'Favorites', topicsLabel: 'Topics:', allSort: 'Original order', introAction: 'Meet the coaches',
    antistress: 'Calm', goals: 'Goals', growth: 'Growth', habits: 'Habits',
    energy: 'Energy', love: 'Relationships & love', balance: 'Clarity & balance', meaning: 'Growth & meaning',
    pace: 'Coaching pace', anyPace: 'Any pace', startNow: 'Start session',
    aiPersona: 'Fictional AI coach', methods: 'Methods', language: 'EN · RU · ES',
    showProfile: 'About coach', clear: 'Clear filters',
  },
  ru: {
    lead: 'Выбери своего коуча для личной сессии',
    filters: 'Фильтры', allTopics: 'Все темы', recommended: 'Рекомендуемые', favorites: 'Избранные', topicsLabel: 'Темы:', allSort: 'Исходный порядок', introAction: 'Знакомство',
    antistress: 'Спокойствие', goals: 'Цели', growth: 'Саморазвитие', habits: 'Привычки',
    energy: 'Энергия', love: 'Отношения и любовь', balance: 'Ясность и баланс', meaning: 'Развитие и смысл',
    pace: 'Темп беседы', anyPace: 'Любой темп', startNow: 'Начать сессию',
    aiPersona: 'Вымышленный AI-коуч', methods: 'Методики', language: 'RU · EN · ES',
    showProfile: 'О коуче', clear: 'Сбросить фильтры',
  },
  es: {
    lead: 'Elige a tu coach para una sesión personal guiada',
    filters: 'Filtros', allTopics: 'Todos los temas', recommended: 'Recomendados', favorites: 'Favoritos', topicsLabel: 'Temas:', allSort: 'Orden original', introAction: 'Conoce los coaches',
    antistress: 'Calma', goals: 'Metas', growth: 'Crecimiento', habits: 'Hábitos',
    energy: 'Energía', love: 'Relaciones y amor', balance: 'Claridad y equilibrio', meaning: 'Sentido y crecimiento',
    pace: 'Ritmo', anyPace: 'Cualquier ritmo', startNow: 'Iniciar sesión',
    aiPersona: 'Coach IA ficticio', methods: 'Métodos', language: 'ES · EN · RU',
    showProfile: 'Ver perfil', clear: 'Borrar filtros',
  },
}
const programLandingCopy = {
  en: { details: 'All programs available', mira: 'Gentle clarity and support for your next step.' },
  ru: { details: 'Все доступные программы', mira: 'Мягкая поддержка и ясность для вашего следующего шага.' },
  es: { details: 'Todos los programas disponibles', mira: 'Claridad y apoyo para tu próximo paso.' },
}

const miraCopy = {
  en: {
    tagline: 'Your AI consultant for clarity, balance and growth',
    hello: "Hi! I'm", subtitle: "Let's talk about what matters to you.",
    badge: 'AI Coach · Guided', bubble: 'You can talk, ask questions, or find practical guidance right now.',
    preview: 'Read introduction', talk: 'Talk now with', choose: 'Choose another coach', all: 'All coaches',
    topic: 'Or start with a topic:', review: 'Free situation review',
    hint: 'Get a hint & new perspective', plan: 'Create your plan',
    intro: 'A gentle introduction to your coach', nav: 'Language and help',
    back: 'Back to Mira', browse: 'Choose your coach for a personal AI session',
  },
  ru: {
    tagline: 'Ваш AI-консультант для ясности, баланса и развития',
    hello: 'Привет! Я', subtitle: 'Помогу разобраться в том, что важно для вас.',
    badge: 'AI-коуч · Практика', bubble: 'Вы можете задать вопрос, обсудить ситуацию или найти следующий практический шаг.',
    preview: 'Прочитать приветствие', talk: 'Поговорить с', choose: 'Выберите другого коуча', all: 'Все коучи',
    topic: 'Или начните с темы:', review: 'Бесплатный разбор ситуации',
    hint: 'Подсказка и новый взгляд', plan: 'Создать свой план',
    intro: 'Приветствие выбранного коуча', nav: 'Язык и помощь',
    back: 'Вернуться к Мире', browse: 'Выберите коуча для персональной AI-сессии',
  },
  es: {
    tagline: 'Tu consultor de IA para claridad, equilibrio y crecimiento',
    hello: '¡Hola! Soy', subtitle: 'Hablemos de lo que es importante para ti.',
    badge: 'Coach IA · Guiado', bubble: 'Puedes hacer preguntas, reflexionar y encontrar un próximo paso práctico.',
    preview: 'Leer presentación', talk: 'Hablar con', choose: 'Elige otro coach', all: 'Todos los coaches',
    topic: 'O empieza con un tema:', review: 'Revisión gratuita de tu situación',
    hint: 'Una pista y otra perspectiva', plan: 'Crea tu plan',
    intro: 'Presentación del coach', nav: 'Idioma y ayuda',
    back: 'Volver a Mira', browse: 'Elige tu coach para una sesión personal de IA',
  },
}

// Directions group the existing public offers; they do not change enrollment or entitlement.
const landingCoachKinds = {
  en:{relax:'Relax',business:'Business',love:'Love',magic:'Magic'},
  ru:{relax:'Релакс',business:'Бизнес',love:'Любовь',magic:'Магия'},
  es:{relax:'Relax',business:'Negocio',love:'Amor',magic:'Magia'},
}
const landingCourseGroups = {
  relax:['express-relax','advanced-anti-stress'],
  business:['basic-coaching','dreams-coaching'],
  love:['express-relax','erotic-fantasies'],
  magic:[], // The server supplies exact registered Magic entries and held previews.
}
const landingCourseNames = {
  en:{'erotic-fantasies':'Love Coaching'},
  ru:{'erotic-fantasies':'Коучинг любви'},
  es:{'erotic-fantasies':'Coaching de amor'},
}
const landingCourseArt = {
  'express-relax':'lotus','express-coaching':'stones','basic-coaching':'stones','advanced-anti-stress':'stones',
  'dreams-coaching':'mountain','bright-mind-coaching':'mountain','personality-assessment':'lotus','erotic-fantasies':'lotus',
}
const landingKindIcons={relax:Flower2,business:BarChart3,love:Heart,magic:Sparkles}
const landingTopics={relax:['resilience','relationships','habits'],business:['career','decisions']}
function coachInDirection(persona,direction){
  const topics=landingTopics[direction]
  return !!persona && (!topics || topics.some(topic=>persona.topic===topic||persona.related?.includes(topic)))
}

const humanCopy = {
  en: {
    chooser: 'Choose a section', all: 'All', ai: 'AI Coach', real: 'Human Coach', express: 'Express Diagnostics', tao: 'Tao Advice',
    combinedIntro: `Explore ${PUBLIC_COACH_PERSONA_IDS.length} AI coaches, then meet real practitioners.`,
    contactLabel: 'Contact Andrey through WhatsApp or Telegram',
    contactRequest: 'I would like to request a personal psychotherapy and guided imagery session. Please let me know your availability and next steps.',
    intro: 'Meet a real practitioner for a personal therapy session.',
    name: 'Andrey Litvinov', role: 'Psychotherapy & guided imagery',
    tags: ['Therapy', 'Relationships', 'Inner clarity'],
    type: 'Real practitioner · Online · EN / RU',
    about: 'About therapist', action: 'Message',
    bio: 'Individual sessions combine a Jung-oriented approach, Guided Affective Imagery, body-oriented psychotherapy and systemic constellations. We explore your situation together, at your pace.',
    note: 'Personal sessions are arranged by request. Date and availability are confirmed separately.',
    more: 'Explore other real practitioners', session: 'Watch videos & ask a question',
  },
  ru: {
    chooser: 'Выберите раздел', all: 'Все', ai: 'AI-коуч', real: 'Живой коуч', express: 'Экспресс-диагностика', tao: 'Советы Дао',
    combinedIntro: `Сначала ${PUBLIC_COACH_PERSONA_IDS.length} AI-коучей, затем реальные специалисты.`,
    contactLabel: 'Связаться с Андреем через WhatsApp или Telegram',
    contactRequest: 'Хочу узнать о персональной сессии психотерапии и работы с образами. Подскажите, пожалуйста, доступное время и дальнейшие шаги.',
    intro: 'Выберите живого специалиста для индивидуальной терапевтической сессии.',
    name: 'Андрей Литвинов', role: 'Психотерапия и работа с образами',
    tags: ['Терапия', 'Отношения', 'Ясность'],
    type: 'Реальный специалист · Онлайн · RU / EN',
    about: 'О терапевте', action: 'Написать',
    bio: 'В индивидуальной работе объединяются юнгианский подход, направленное образное переживание, телесная психотерапия и системные расстановки. Мы вместе исследуем вашу ситуацию в комфортном темпе.',
    note: 'Личные сессии проводятся по запросу. Время и доступность подтверждаются отдельно.',
    more: 'Другие реальные специалисты', session: 'Смотреть видео и задать вопрос',
  },
  es: {
    chooser: 'Elige una sección', all: 'Todos', ai: 'Coach IA', real: 'Coach humano', express: 'Diagnóstico exprés', tao: 'Consejo Tao',
    combinedIntro: `Primero ${PUBLIC_COACH_PERSONA_IDS.length} coaches IA; después, profesionales reales.`,
    contactLabel: 'Contactar con Andrey por WhatsApp o Telegram',
    contactRequest: 'Quisiera solicitar una sesión personal de psicoterapia e imaginación guiada. ¿Qué disponibilidad hay y cuál es el siguiente paso?',
    intro: 'Conoce a un profesional real para una sesión de terapia individual.',
    name: 'Andrey Litvinov', role: 'Psicoterapia e imaginación guiada',
    tags: ['Terapia', 'Relaciones', 'Claridad'],
    type: 'Profesional real · En línea · EN / RU',
    about: 'Sobre el terapeuta', action: 'Escribir',
    bio: 'Las sesiones individuales combinan un enfoque junguiano, imaginación afectiva guiada, psicoterapia corporal y constelaciones sistémicas. Exploramos tu situación a tu propio ritmo.',
    note: 'Las sesiones se solicitan por separado; el horario y la disponibilidad se confirman después.',
    more: 'Explorar otros profesionales', session: 'Ver vídeos y hacer una pregunta',
  },
}


const discoveryExtras = {
  en: {
    diagnosticLead: 'Choose one of three existing free starting points.',
    taoLead: 'Ask a question and explore a symbolic Taoist perspective.',
    taoTitle: 'Ask the Taoist sage', free: 'FREE',
    note: 'Written reviews are requested separately. Self-tests and Wu Xing reflections are not medical diagnoses.',
    diagnostics: {
      situation: { title: 'Situation review', description: 'Request a free personal written review of your question.' },
      wu: { title: 'Wu Xing profile', description: 'Explore resources and balance through the Five Elements.' },
      tests: { title: 'Free self-tests', description: 'Explore stress, wellbeing and personality questionnaires.' },
    },
  },
  ru: {
    diagnosticLead: 'Три бесплатных способа начать работу.',
    taoLead: 'Задайте вопрос и получите символическую даосскую подсказку.',
    taoTitle: 'Вопрос даосскому мудрецу', free: 'БЕСПЛАТНО',
    note: 'Письменные разборы выполняются по запросу. Тесты и У-Син не являются медицинской диагностикой.',
    diagnostics: {
      situation: { title: 'Разбор ситуации', description: 'Запросить бесплатный личный письменный разбор.' },
      wu: { title: 'Профиль У-Син', description: 'Исследовать ресурсы и равновесие по Пяти стихиям.' },
      tests: { title: 'Бесплатные тесты', description: 'Тесты стресса, самочувствия и особенностей личности.' },
    },
  },
  es: {
    diagnosticLead: 'Tres opciones gratuitas para empezar.',
    taoLead: 'Haz una pregunta y explora una perspectiva taoísta simbólica.',
    taoTitle: 'Pregunta al sabio taoísta', free: 'GRATIS',
    note: 'Las revisiones escritas se solicitan por separado. Los tests y Wu Xing no son diagnósticos médicos.',
    diagnostics: {
      situation: { title: 'Revisión de tu situación', description: 'Solicita una revisión personal escrita gratuita.' },
      wu: { title: 'Perfil Wu Xing', description: 'Explora recursos y equilibrio con los Cinco Elementos.' },
      tests: { title: 'Tests gratuitos', description: 'Cuestionarios de estrés, bienestar y personalidad.' },
    },
  },
}
function TaoSageIcon() {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 32 32" fill="none"
    stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 11Q16 1.5 27 11M3.5 11.5h25M11.5 13.5c0-1.5 2-2.7 4.5-2.7s4.5 1.2 4.5 2.7"/>
    <path d="M11 17c.4 4.6 2.5 7.1 5 7.1s4.6-2.5 5-7.1M14 17.4h.1m3.8 0h.1M14.5 20c.9.6 2.1.6 3 0"/>
    <path d="M13 23.2c-.8 2.5-3.2 3.1-5.7 4.8m11.7-4.8c.8 2.5 3.2 3.1 5.7 4.8M16 24v4.5"/>
    <circle cx="26.8" cy="23.6" r="3.1" strokeWidth="1.25"/>
    <path d="M26.8 20.5c-2.5 1.8 2.5 4.4 0 6.2" strokeWidth="1.25"/>
  </svg>
}

const topicGlyphs = { all: '▦', resilience: 'ϟ', relationships: '♡', career: '◇', meaning: '✿', habits: '✧' }
const visualTopics = [
  { id: 'all', image: 'lotus' },
  { id: 'resilience', image: 'calm' },
  { id: 'relationships', image: 'love' },
  { id: 'career', image: 'goals' },
  { id: 'habits', image: 'habits' },
]

const courseSelectorCopy = {
  en: {all:'All courses',current:'My course',join:'Join',chosen:'Selected',begin:'Start course',soon:'Coming soon',unknown:'Price pending',planned:'Planned price',details:'Details'},
  ru: {all:'Все курсы',current:'Мой курс',join:'Начать',chosen:'Выбран',begin:'Начать курс',soon:'Скоро',unknown:'Цена уточняется',planned:'Плановая цена',details:'Подробнее'},
  es: {all:'Todos los cursos',current:'Mi curso',join:'Unirse',chosen:'Elegido',begin:'Empezar curso',soon:'Próximamente',unknown:'Precio pendiente',planned:'Precio previsto',details:'Detalles'},
}

const normalizeSearch = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ё/g, 'е').trim()

// A rail tap changes the selected card and hero. Do not rebuild the other
// profile links and session controls. Locale, course binding and selection must
// still propagate synchronously to every affected control.
const DirectoryCardContent = memo(function DirectoryCardContent({
  persona, lang, presentationFormat, choose, isSelected, isExpanded, withCourse,
}) {
  const t = words[lang]
  const d = designCopy[lang]
  const categories = topicText[lang]
  return <>
    <h2><Link href={coachProfileHref(lang,persona.id,presentationFormat)} prefetch={false} style={{color:'inherit'}} aria-label={t.profile+': '+localCoachText(persona.name,lang)}>{localCoachText(persona.name, lang)}</Link></h2>
    <p className={styles.role}>{localCoachText(persona.role, lang)}</p>
    <div className={styles.cardTags}>
      <span>{categories[persona.topic]}</span>
      {persona.related.slice(0, 2).map(tag => <span key={tag}>{categories[tag]}</span>)}
    </div>
    <p className={styles.cardMeta}><Sparkles size={13} aria-hidden="true" /> {d.aiPersona} <span aria-hidden="true">·</span> {d.language}</p>
    <Link href={coachProfileHref(lang,persona.id,presentationFormat)} prefetch={false} style={{display:'inline-flex',alignItems:'center',minHeight:44,fontWeight:700,textDecoration:'underline',color:'inherit'}}>{t.profile} <ArrowRight size={14}/></Link>
    <div className={styles.cardFooter}>
      <button type="button" className={styles.viewProfile} onClick={() => choose(persona.id, isSelected)}
        aria-expanded={isExpanded} aria-controls={'my-coach-profile-' + persona.id}>{d.showProfile}</button>
      <MyCoachExpressStart locale={lang} className={styles.cardButton}
        href={coachPresentationHref(introductoryCoachHref(withCourse(coachSessionHref(lang, persona.id, normalizeCoachSettings(persona.id)))),presentationFormat)}>
        {d.startNow}<ArrowRight size={16} aria-hidden="true" /></MyCoachExpressStart>
    </div>
  </>
})

// Closed cards receive the same boolean child on each selection. Keep their
// portraits, favorite buttons and links out of the tap's render path.
const DirectoryCard = memo(function DirectoryCard({
  persona, lang, presentationFormat, choose, isSelected, isExpanded, withCourse,
  preferencesBusy, isFavorite, toggleFavorite, children,
}) {
  const t = words[lang]
  return <article className={isSelected ? styles.cardSelected : styles.card}
    data-my-coach-card={persona.id}>
    <div className={styles.cardPortrait} data-persona={persona.id} aria-hidden="true">
      <MyCoachMotionMedia personaId={persona.id} phase="idle" context="card" deferDirectoryPoster />
      <span className={styles.avatarSymbol} data-palette={persona.palette}>{persona.symbol}</span>
    </div>
    <div className={styles.cardBody}>
      <DirectoryCardContent persona={persona} lang={lang} presentationFormat={presentationFormat}
        choose={choose} isSelected={isSelected} isExpanded={isExpanded} withCourse={withCourse} />
    </div>
    <button type="button" className={styles.heart}
      disabled={preferencesBusy} onClick={() => toggleFavorite(persona.id)}
      aria-label={(isFavorite ? t.unfavorite : t.favorite) + ': ' + localCoachText(persona.name, lang)}
      aria-pressed={isFavorite}>
      <Heart size={21} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
    {children}
  </article>
})

export default function MyCoachCatalog({ locale = 'en', clarityDay = null, courseRunId = null, goalCourseId = null, catalogData, studioCardsEnabled = false, clientCoachEnabled = false }) {
  const lang = words[locale] ? locale : 'en'
  const t = words[lang]
  const categories = topicText[lang]
  const d = designCopy[lang]
  const hw = miraCopy[lang]
  const programs = programLandingCopy[lang]
  const courseCopy = courseSelectorCopy[lang]
  const {courseOptions,featuredOptions,magicOptions,legacyOptions,editorialPreviews=[]} = catalogData
  const preferences=useCoachCatalogPreferences()
  const [courseDirection, setCourseDirection] = useState('relax')
  const [directionExplicit,setDirectionExplicit]=useState(false)
  // All coaches is a separate directory action, not a fifth course tab.
  const [directoryAll,setDirectoryAll]=useState(true)
  const rosterDirection=directoryAll?'all':courseDirection
  // Only a choice made on this page supplies presentation context. A stored
  // browser preference is not evidence of the current entry's intent.
  const [sourceFormat,setSourceFormat]=useState(null)
  const savedCourse=courseOptions.some(p=>p.id===preferences.courseId)?preferences.courseId:null
  const boundChoice=goalCourseId?'goal':clarityDay?'clarity':null
  const courseChoice=boundChoice||savedCourse||'express-relax'
  const courseJoined=Boolean(savedCourse&&!boundChoice)
  const selectedCourse = courseOptions.find(p => p.id === courseChoice) ?? legacyOptions.find(p => p.id === courseChoice) ?? null
  const preferencesBusy=!['ready','guest'].includes(preferences.status)
  const chooseCourse = id => {
    if (!courseOptions.some(p => p.id === id&&p.selectable!==false)) return
    setSourceFormat(id)
    void preferences.write({action:'select-course',courseId:id})
  }
  const h = humanCopy[lang]
  const extra = discoveryExtras[lang]
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('all')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [sortBy, setSortBy] = useState('suggested')
  const [paceFilter, setPaceFilter] = useState('any')
  const favorites=preferences.favorites
  const [selectedId, setSelectedId] = useState('mira')
  const activation=useRef(null)
  const [selectedMethod,setSelectedMethod]=useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [editorialOpenId,setEditorialOpenId]=useState(null)
  const [pendingEditorialId,setPendingEditorialId]=useState(null)
  const [directoryMode, setDirectoryMode] = useState('all')
  const [directoryView,setDirectoryView]=useState('list')
  const feedCopy=({ru:{title:'Коучи',feed:'News feed',list:'Коучи',description:'Знакомьтесь с коучами, смотрите видео и выбирайте того, кто вам близок.'},en:{title:'Coaches',feed:'News feed',list:'Coaches',description:'Meet your coaches, watch their videos and find the right connection.'},es:{title:'Coaches',feed:'News feed',list:'Coaches',description:'Conoce a los coaches, mira sus vídeos y encuentra tu conexión.'}})[lang]
  // Restore the public feed on Back or a deep link; list switch remains explicit.
  useEffect(()=>{
    const sync=()=>{if(window.location.hash==='#all-coaches')setDirectoryView('feed')}
    sync();window.addEventListener('hashchange',sync)
    return()=>window.removeEventListener('hashchange',sync)
  },[])
  const openFeed=()=>{setDirectoryView('feed');setDirectoryMode('all');setDirectoryAll(true)}
  const switchDirectoryView=view=>{setDirectoryView(view);if(view==='feed'&&!['all','ai'].includes(directoryMode))setDirectoryMode('all')}
  const [humanExpanded, setHumanExpanded] = useState(false)
  const [humanContactOpen, setHumanContactOpen] = useState(false)
  const [settings, setSettings] = useState(() => normalizeCoachSettings('mira'))
  const rail=useRef(null)
  useLayoutEffect(()=>{
    const id=rail.current?.takePortraitSelection?.()
    if(!PUBLIC_COACH_RAIL_IDS.includes(id))return
    activation.current?.activate(id)
    if(id!=='mira'){
      setSelectedId(id)
      setSettings(normalizeCoachSettings(id))
    }
  },[])
  const list = useMemo(() => PUBLIC_COACH_PERSONAS.filter(persona => {
    if (!coachInDirection(persona,rosterDirection)) return false
    if (topic !== 'all' && persona.topic !== topic && !persona.related.includes(topic)) return false
    if (onlyFavorites && !favorites.includes(persona.id)) return false
    if (paceFilter !== 'any' && persona.defaults.pace !== paceFilter) return false
    if (!search.trim()) return true
    const haystack = [
      persona.id, persona.name[lang], persona.role[lang], persona.description[lang],
      persona.suitable[lang], categories[persona.topic],
      ...['archetype','style','workStyle'].map(key=>localCoachText(getPublicCoachStylePassport(persona.id)?.[key],lang)),
      ...persona.related.map(id => categories[id]), ...persona.methods,
    ].join(' ')
    return normalizeSearch(haystack).includes(normalizeSearch(search))
  }), [lang, topic, onlyFavorites, favorites, search, categories, paceFilter, rosterDirection])
  const visibleList = useMemo(() => sortBy === 'suggested' ? [...list].sort((a, b) => {
    const score = persona => (persona.topic === topic ? 3 : persona.related.includes(topic) ? 2 : 0)
    return score(b) - score(a)
  }) : list, [list, sortBy, topic])
  // All and AI-only views use the same registered public personas.
  const displayedCoaches = visibleList
  const [studioProjection, setStudioProjection] = useState(null)
  useEffect(() => {
    if (!studioCardsEnabled) return
    const controller = new AbortController()
    fetch('/api/public/my-coach/studio?locale=' + lang, {cache: 'no-store', signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted && Array.isArray(data?.cards)) setStudioProjection({locale: lang, cards: data.cards})
      })
      .catch(() => {})
    return () => controller.abort()
  }, [studioCardsEnabled, lang])
  const studioCards = studioCardsEnabled && studioProjection?.locale === lang ? studioProjection.cards : []
  const editorialOptions = [...editorialPreviews, ...studioCards].filter(preview => !PUBLIC_COACH_PERSONA_IDS.includes(preview.id))
  const visibleEditorialPreviews = editorialOptions.filter(preview => {
    if (PUBLIC_COACH_PERSONA_IDS.includes(preview.id) || onlyFavorites || paceFilter !== 'any' || !coachInDirection(preview,rosterDirection)) return false
    if (topic !== 'all' && preview.topic !== topic && !preview.related.includes(topic)) return false
    return !search.trim() || normalizeSearch([preview.id,preview.name,preview.role,preview.description,preview.archetype,preview.style,preview.workStyle,categories[preview.topic],...preview.related.map(key=>categories[key])].join(' ')).includes(normalizeSearch(search))
  })
  const editorialCount=editorialOptions.length
  const editorialCountNote=editorialCount ? ({ru:` · ${editorialCount} презентации новых коучей`,en:` · ${editorialCount} new coach introductions`,es:` · ${editorialCount} presentaciones de nuevos coaches`})[lang] : ''
  const openEditorial = id => {
    setDirectoryView('list');setDirectoryAll(true);setDirectionExplicit(false);setSourceFormat(null);setDirectoryMode('ai');setSearch('');setTopic('all');setOnlyFavorites(false);setPaceFilter('any')
    setEditorialOpenId(id);setPendingEditorialId(id)
  }
  useEffect(()=>{
    if(!pendingEditorialId)return
    const el=document.getElementById('my-coach-editorial-'+pendingEditorialId)
    if(el){
      el.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
      document.getElementById(el.id+'-toggle')?.focus({preventScroll:true})
    }
    setPendingEditorialId(null)
  },[pendingEditorialId])
  const coachModes = directoryMode === 'all' || directoryMode === 'ai' || directoryMode === 'human'
  const selected = getCoachPersona(selectedId) || PUBLIC_COACH_PERSONAS[0]
  const selectedPassport = getPublicCoachStylePassport(selected.id)
  const safeSettings = normalizeCoachSettings(selected.id, settings)
  const updateSettings = (field, value) => setSettings(previous =>
    normalizeCoachSettings(selected.id, { ...previous, [field]: value }))
  const safeMethod=selectedMethod&&resolveCoachMethodId(selected.id,selectedMethod)||''
  const withCourse = useCallback(href => goalCoachHref(clarityCoachHref(href,clarityDay,courseRunId),goalCourseId), [clarityDay,courseRunId,goalCourseId])
  const selectedHref = withCourse(coachSessionHref(lang, selected.id, safeSettings, safeMethod))
  const presentationFormat=goalCourseId||clarityDay?null:coachPresentationFormatForSource(sourceFormat,directionExplicit?courseDirection:null)
  const startHref = coachPresentationHref(introductoryCoachHref(selectedHref),presentationFormat)
  const selectedName = localCoachText(selected.name, lang)
  const followupPreview = expandedId === selected.id ? coachStagePrompt(selected.id, 'goal', lang, safeSettings) : null
  // Reuse the website's service-specific, privacy-filtered messenger handoff.
  // Opening a channel is not a booking or a saved CRM enquiry.
  const humanMessageUrl = whatsappEnquiryUrl({
    locale: lang, service: h.role, request: h.contactRequest,
    pagePath: '/' + lang + '/services/imagery-therapy',
  })
  const choose = useCallback((id, isSelected) => {
    activation.current?.activate(id)
    setExpandedId(open => open === id ? null : id)
    if (!isSelected) {
      setSelectedId(id)
      setSelectedMethod('')
      setSettings(normalizeCoachSettings(id))
    }
  }, [])
  const selectDirection = mode => {
    if(mode==='all'){setDirectoryAll(true);setDirectoryMode('all');setTopic('all');return}
    if(!Object.hasOwn(landingCourseGroups,mode))return
    if(mode!==courseDirection)setSourceFormat(null)
    setDirectionExplicit(true);setDirectoryAll(false)
    setCourseDirection(mode); setDirectoryMode('all'); setTopic('all')
    if(!coachInDirection(selected,mode)){
      const next=PUBLIC_COACH_RAIL_IDS.map(getCoachPersona).find(persona=>coachInDirection(persona,mode))
      if(next){
        setExpandedId(null)
        setSelectedId(next.id)
        setSelectedMethod('')
        setSettings(normalizeCoachSettings(next.id))
      }
    }
  }
  const directionCourses=courseDirection==='magic'?magicOptions:featuredOptions.filter(course=>landingCourseGroups[courseDirection].includes(course.id)||(courseDirection==='relax'&&course.id==='new-year-dream-session')||(courseDirection==='business'&&course.id==='express-coaching'))
  const compactCourses=courseDirection==='magic'?magicOptions:landingCourseGroups[courseDirection].map(id=>featuredOptions.find(course=>course.id===id)).filter(Boolean)
  const writePreference = preferences.write
  const toggleFavorite = useCallback(id => {
    void writePreference({action:'set-favorite',personaId:id,selected:!favorites.includes(id)})
  }, [favorites, writePreference])
  const preferenceCopy=({en:{loading:'Checking saved choices…',saving:'Saving choices…',error:'Could not confirm your saved choices.',retry:'Retry',conflict:'Choices changed in another tab or device.'},ru:{loading:'Проверяем сохранённый выбор…',saving:'Сохраняем выбор…',error:'Не удалось подтвердить сохранение выбора.',retry:'Повторить',conflict:'Выбор изменился в другой вкладке или на другом устройстве.'},es:{loading:'Comprobando tus preferencias…',saving:'Guardando tus preferencias…',error:'No se pudo confirmar tu selección.',retry:'Reintentar',conflict:'La selección cambió en otra pestaña o dispositivo.'}})[lang]
  // Portrait taps must update the hero and every coach-specific link in
  // one commit. Reuse the independent controls and SVG definitions.
  const icons = useMemo(() => <MyCoachCatalogIconDefs />, [])
  const header = useMemo(() => (
      <header className={[styles.brandHeader, heroStyles.stickyHeader].join(' ')}>
        <HolisticHouseBrand locale={lang} dark />
        <nav className={[styles.brandActions, heroStyles.brandControls].join(' ')} aria-label={hw.nav}>
          <label className={heroStyles.localePill}>
            <span aria-hidden="true">◎</span>
            <span className={heroStyles.srOnly}>{hw.nav}</span>
            <select value={lang} onChange={event => { window.location.assign('/' + event.target.value + '/my-coach') }}>
              <option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option>
            </select>
          </label>
          <button type="button" className={heroStyles.helpPill} aria-label="iHelp"
            onClick={() => {
              const nativeHelp = document.querySelector('[data-hh-ihelp-trigger]')
              if (nativeHelp instanceof HTMLElement) nativeHelp.click()
              else window.location.assign('/' + lang + '/contact')
            }}><span aria-hidden="true">?</span><span className={heroStyles.helpText}>iHelp</span></button>
          <HeaderCreditProfile locale={lang} compactOnMobile />
        </nav>
      </header>
  ), [lang,hw])
  const filterPanel = useMemo(() => (<>
        <div className={[styles.visualTopics, styles.compactTopics].join(' ')}
          role="group" aria-label={d.topicsLabel}>
          <span className={styles.topicPrefix}>{d.topicsLabel}</span>
          {[
            {id:'resilience',label:d.antistress,icon:Flower2},
            {id:'relationships',label:categories.relationships,icon:Heart},
            {id:'career',label:d.goals,icon:Target},
            {id:'habits',label:d.energy,icon:Zap},
          ].map(item => {
            const Icon = item.icon
            return <button key={item.id} type="button" aria-pressed={topic === item.id}
              className={topic === item.id ? styles.compactTopicActive : styles.compactTopic}
              onClick={() => setTopic(current => current === item.id ? 'all' : item.id)}>
              <Icon size={17} strokeWidth={1.8} aria-hidden="true"/><span>{item.label}</span>
            </button>
          })}
        </div>

        <div className={styles.typePills} role="group" aria-label={t.topics}>
          <label className={styles.sortControl}>
            <Sparkles size={18} aria-hidden="true"/>
            <span className={styles.srOnly}>{d.recommended}</span>
            <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
              <option value="suggested">{d.recommended}</option>
              <option value="all">{d.allSort}</option>
            </select>
          </label>
          <div className={styles.quickActions}>
            <button type="button" className={onlyFavorites ? styles.pillActive : styles.pill}
              aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(value => !value)}>
              <Heart size={18} fill={onlyFavorites ? 'currentColor' : 'none'} aria-hidden="true"/>
              <span>{t.favorites}</span>
            </button>
            <button type="button" className={styles.introSmall}
              aria-label={d.introAction}
              onClick={() => document.getElementById('my-coach-top')?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                block: 'start',
              })}>
              <BookOpen size={16} aria-hidden="true"/><span>{d.introAction}</span>
            </button>
          </div>
        </div>
        <div id="my-coach-filter-panel" hidden={!showFilters} className={showFilters ? styles.filterPanel : styles.filterPanelHidden}>
          <div className={styles.topicRail} role="group" aria-label={t.topics}>
            <button type="button" aria-pressed={topic === 'all'} className={topic === 'all' ? styles.topicActive : styles.topicChip}
              onClick={() => setTopic('all')}>{d.allTopics}</button>
            {PUBLIC_COACH_TOPICS.map(key => ['resilience', 'relationships', 'career', 'habits'].includes(key) ? null : <button type="button" key={key} aria-pressed={topic === key}
              className={topic === key ? styles.topicActive : styles.topicChip} onClick={() => setTopic(key)}>{categories[key]}</button>)}
          </div>
          <label className={styles.paceFilter}><span>{d.pace}</span>
            <select value={paceFilter} onChange={e => setPaceFilter(e.target.value)}>
              <option value="any">{d.anyPace}</option>
              <option value="slow">{t.slow}</option>
              <option value="balanced">{t.balanced}</option>
              <option value="fast">{t.fast}</option>
            </select>
          </label>
          <button type="button" className={styles.clearFilters}
            onClick={() => { setTopic('all'); setSearch(''); setPaceFilter('any'); setOnlyFavorites(false); setSortBy('all') }}>
            <RotateCcw size={15} aria-hidden="true" />{d.clear}</button>
        </div>
  </>), [categories,d,onlyFavorites,paceFilter,showFilters,sortBy,t,topic])
  return <main className={[styles.root,heroStyles.catalogRoot].join(' ')} data-my-coach-catalog lang={lang}>
    {icons}
    <div className={styles.frame}>
      {header}

      <section className={[styles.hero, heroStyles.landing].join(' ')} id="my-coach-top" aria-labelledby="my-coach-heading">
        <div className={[styles.heroCopy, heroStyles.heroHeading].join(' ')}>
          <div className={heroStyles.titleRow}>
            <Leaf className={heroStyles.titleLeaf} aria-hidden="true"/>
            <h1 id="my-coach-heading">My Coach</h1>
          </div>
          <p className={heroStyles.tagline}>{directoryMode === 'human' ? h.intro : ({en:'Personal AI coaches for your goals',ru:'AI-коучи для ваших целей',es:'Coaches de IA para tus metas'})[lang]}</p>
          <div className={heroStyles.landingKindSwitch} role="group" aria-label={h.chooser} data-my-coach-landing-kind-switch>
            {Object.entries(landingCoachKinds[lang]).map(([mode, label]) => {
              const Icon=landingKindIcons[mode]
              return <button type="button" key={mode} className={heroStyles.landingKindButton}
                data-my-coach-landing-mode={mode} aria-pressed={courseDirection === mode}
                onClick={() => selectDirection(mode)}>
                <span><Icon size={16} aria-hidden="true"/>{label}</span>
              </button>
            })}
          </div>
        </div>
        {directoryMode !== 'human' && <>
        {/* Dynamic responses (including returning visitors) bypass the snapshot Link header. */}
        {selected.id==='mira' && <link rel="preload" as="image" href="/images/holistic-house/my-coach-motion/mira-still.webp" media="(max-width: 540px)" fetchPriority="high" />}
        <div className={heroStyles.heroStage} data-my-coach-hero={selected.id}>
          <div className={heroStyles.heroPortrait} data-persona={selected.id} aria-hidden="true">
            <MyCoachHero activation={activation}>{activatedCoach=>
              <MyCoachMotionMedia personaId={selected.id} phase="greeting" context="hero" pilotActivated={activatedCoach===selected.id} deferHiddenHeroMedia />
            }</MyCoachHero>
          </div>
          <div className={heroStyles.stageGreeting}>
            <h2><Link href={coachProfileHref(lang,selected.id,presentationFormat)} prefetch={false} style={{color:'inherit'}} aria-label={t.profile+': '+selectedName}>{selectedName}</Link></h2>
            <p>{selected.id === 'mira' ? programs.mira : localCoachText(selected.role, lang)}</p>
          </div>
          {/* Session anchors load a new document for its microphone and Gemini CSP. */}
          <div className={heroStyles.stageActions}>
            {courseDirection!=='love' && courseDirection!=='magic' && selectedCourse?.publicFormat && (courseJoined||selectedCourse.id!=='express-relax') && !goalCourseId && !clarityDay
              ? <Link href={catalogCourseHref(selectedCourse,selected.id)} prefetch={false} className={heroStyles.talkButton} data-my-coach-hero-start={selected.id}>{selectedCourse.available?courseCopy.begin:courseCopy.details} · {selectedCourse.title}<ArrowRight size={17} aria-hidden="true"/></Link>
              : selected.id === 'mira' && !safeMethod
              ? <MyCoachExpressStart locale={lang} href={startHref} embedded data-my-coach-hero-start={selected.id} />
              : <MyCoachExpressStart locale={lang} className={heroStyles.talkButton} href={startHref}
                  data-my-coach-hero-start={selected.id}><Mic size={19} aria-hidden="true" /> {hw.talk} {selectedName} <ArrowRight size={17} aria-hidden="true" /></MyCoachExpressStart>}
          </div>
        </div>

        <div className={heroStyles.programPanel} data-my-coach-program-panel>
          <div className={heroStyles.compactCourseRow} data-my-coach-course-direction={courseDirection}>
            {compactCourses.map(p => {
              const id=p.id
              const label=landingCourseNames[lang][id]||p.title
              const href=catalogCourseHref(p,selected.id)
              const content=<><span className={heroStyles.compactCourseArt} data-art={p.fixedCoachId==='cleopatra'?'stones':landingCourseArt[id]||'lotus'} aria-hidden="true"/>
                <span><strong>{label}</strong><small>{href?p.sessionSummary:p.coachStatuses?.[selected.id]||p.status||courseCopy.soon}</small></span></>
              if(!href)return <span key={id} className={heroStyles.compactCourseCard} data-my-coach-course-unavailable={id} aria-disabled="true">{content}</span>
              return <CoachSessionDocumentLink key={id} className={heroStyles.compactCourseCard}
                data-my-coach-course-link={id} href={href}
                aria-label={label+' · '+p.sessionSummary}>
                {content}<ArrowRight size={15} aria-hidden="true"/>
              </CoachSessionDocumentLink>
            })}
          </div>
        </div>

        <div className={heroStyles.coachRailHeading}>
          <h2>{hw.choose}</h2>
          <a href="#all-coaches" onClick={openFeed} data-my-coach-open-feed>{hw.all} <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
        {/* Reset the scroll-snap anchor when a filter changes the visible roster. */}
        {clientCoachEnabled&&['ru','en'].includes(lang)&&<p><Link href={'/'+lang+'/app/client-coaches'} prefetch={false} data-my-coach-create-private>{lang==='ru'?'Создать личного коуча':'Create a personal coach'}</Link></p>}
        <div ref={rail} className={heroStyles.coachRail} data-my-coach-rail role="group" aria-label={hw.choose} key={rosterDirection}>
          {PUBLIC_COACH_RAIL_IDS.map(id => {
            const persona = getCoachPersona(id)
            if (!coachInDirection(persona,rosterDirection)) return null
            const moduleMotion=coachModuleMotionMedia(id)
            const moduleStatic=coachModuleStaticMedia(id)
            const stillImage = moduleMotion?.poster || (moduleStatic?moduleStatic.directoryPortrait:id === 'harry'
              ? '/images/holistic-house/my-coach-motion/harry-soft-still.webp'
              : id === 'genie' ? MY_COACH_STATIC_ARTWORK.genie256
              : id === 'caesar' ? '/images/holistic-house/my-coach-motion/caesar-emblem.svg'
              : `/images/holistic-house/my-coach-motion/${id}-still.webp`)
            const railSrcSet=id==='genie'&&!moduleMotion?.poster?stillImage+' 256w, '+MY_COACH_STATIC_ARTWORK.genie512+' 512w':undefined
            const railSizes=railSrcSet?'(max-width: 540px) 80px, 140px':undefined
            // WebKit can re-request the preloaded backdrop for a lazy rail img.
            // Only the exact shared asset should join the original request.
            const sharedBackdrop=selected.id==='mira'&&stillImage==='/images/holistic-house/my-coach-motion/mira-still.webp'
            return <button type="button" key={id} className={heroStyles.railCard}
              aria-pressed={selected.id === id}
              onClick={() => {
                activation.current?.activate(id)
                const defaults=normalizeCoachSettings(id)
                if(id!==selectedId){
                  setExpandedId(null)
                  setSelectedMethod('')
                  setSelectedId(id)
                }
                if(id!==selectedId||Object.keys(defaults).some(key=>settings[key]!==defaults[key]))setSettings(defaults)
              }}>
              <span className={heroStyles.railPortrait} data-persona={id} data-genie-roster-photo={id==='genie'?'webp':undefined} aria-hidden="true">
                {stillImage?<picture>
                  <source media="(prefers-reduced-motion: reduce)" type={moduleMotion?.posterType||(stillImage.endsWith('.jpg')?'image/jpeg':id==='caesar'?'image/svg+xml':'image/webp')}
                    srcSet={railSrcSet||stillImage} sizes={railSizes} />
                  <img
                    className={heroStyles.railPhoto}
                    src={stillImage}
                    srcSet={railSrcSet}
                    sizes={railSizes}
                    alt=""
                    width={288}
                    height={320}
                    loading={sharedBackdrop?'eager':'lazy'}
                    decoding="async"
                    fetchPriority="low"
                  />
                </picture>:<span style={{fontSize:32}}>{persona.symbol}</span>}
              </span>
              <strong title={localCoachText(persona.shortName ?? persona.name, lang)}>{localCoachText(persona.shortName ?? persona.name, lang)}</strong>
            </button>
          })}
          {editorialOptions.filter(preview=>coachInDirection(preview,rosterDirection)).map(preview=><MyCoachEditorialShortcut key={preview.id} preview={preview} locale={lang} onOpen={()=>openEditorial(preview.id)}/>)}
        </div>
        </>}
      </section>
      {preferencesBusy&&<p className={styles.privacy} role="status" data-my-coach-catalog-preferences={preferences.status}>
        {preferenceCopy[preferences.status]||preferenceCopy.error}
        {['error','conflict'].includes(preferences.status)&&<button type="button" onClick={()=>void preferences.reload()}>{preferenceCopy.retry}</button>}
      </p>}
      {directoryMode !== 'human' && <MyCoachFeaturedCourses
        locale={lang} courses={directionCourses} choice={courseChoice}
        coachId={selected.id==='mira'?null:selected.id} onJoin={chooseCourse} preferencesBusy={preferencesBusy}/>}
      {directoryMode !== 'human' && (
        <div className={heroStyles.benefitTiles}>
          <Link href={'/' + lang + '/holistic-support/mobile'} prefetch={false}><BookOpen size={27} aria-hidden="true" /><strong>{hw.review}</strong></Link>
          <a href="#all-coaches" onClick={openFeed}><Sparkles size={27} aria-hidden="true" /><strong>{hw.hint}</strong></a>
          <MyCoachExpressStart locale={lang} className="" href={coachPresentationHref(selectedHref,presentationFormat)}><Leaf size={27} aria-hidden="true" /><strong>{hw.plan}</strong></MyCoachExpressStart>
        </div>
      )}
      <section className={[heroStyles.directoryHeading, styles.compactHeading].join(" ")} id="all-coaches" aria-label={hw.browse}>
        <a href="#my-coach-top" className={heroStyles.directoryBack} aria-label={hw.back}>‹</a>
        <div className={styles.directoryViewHeading}><div className={styles.directoryViewRow}><h2>{directoryView==='feed'?'My Coach':feedCopy.title}</h2><div className={styles.directoryViewToggle} role="group" aria-label="My Coach" data-my-coach-directory-view>
          <button type="button" aria-pressed={directoryView==='list'} onClick={()=>switchDirectoryView('list')} data-my-coach-view="list">{feedCopy.list}</button>
          <button type="button" aria-pressed={directoryView==='feed'} onClick={()=>switchDirectoryView('feed')} data-my-coach-view="feed">{feedCopy.feed}</button>
        </div></div><p>{directoryView==='feed'?feedCopy.description:directoryMode === 'human' ? h.intro : directoryMode === 'ai' ? hw.browse+editorialCountNote : directoryMode === 'express' ? extra.diagnosticLead : directoryMode === 'tao' ? extra.taoLead : h.combinedIntro+editorialCountNote}</p></div>
      </section>


      {directoryView==='feed'&&<MyCoachNewsFeed locale={lang} coaches={displayedCoaches} previews={visibleEditorialPreviews} categories={categories}
        topic={topic} onTopic={setTopic} search={search} onSearch={setSearch} pace={paceFilter} onPace={setPaceFilter}
        favorites={favorites} onlyFavorites={onlyFavorites} onOnlyFavorites={setOnlyFavorites} onFavorite={toggleFavorite} preferencesBusy={preferencesBusy}
        direction={rosterDirection} presentationFormat={presentationFormat} onDirection={selectDirection} onEditorial={openEditorial} onList={()=>switchDirectoryView('list')}/>}
      {/* A tap above the fold should not synchronously hydrate the entire directory. */}
      <Suspense fallback={null}>
      {directoryView==='list'&&<>
      {(directoryMode === 'all' || directoryMode === 'ai') && (
        <div className={styles.controlTop}>
          <label className={styles.search}>
            <Search size={20} aria-hidden="true" />
            <span className={styles.srOnly}>{t.search}</span>
            <input type="search" value={search} onChange={event => setSearch(event.target.value)}
              placeholder={t.searchPlaceholder} autoComplete="off" maxLength={90} />
          </label>
          <button type="button" className={showFilters ? styles.filtersActive : styles.filtersButton}
            aria-label={d.filters} aria-pressed={showFilters} aria-expanded={showFilters} aria-controls="my-coach-filter-panel"
            onClick={() => setShowFilters(value => !value)}>
            <SlidersHorizontal size={20} aria-hidden="true" /> <span>{d.filters}</span>
            {topic !== 'all' || paceFilter !== 'any' ? <i aria-hidden="true" className={styles.filterDot} /> : null}
          </button>
        </div>
      )}
      <div className={styles.coachKindSwitch} role="group" aria-label={h.chooser} data-my-coach-kind-switch>
        <button type="button" className={directoryMode === 'all' ? styles.coachKindActive : styles.coachKind}
          data-my-coach-mode="all" aria-pressed={directoryMode === 'all'}
          onClick={() => { setDirectoryMode('all'); setHumanContactOpen(false) }}>
          <BookOpen size={19} aria-hidden="true"/><span>{h.all}</span>
        </button>
        <button type="button" className={directoryMode === 'ai' ? styles.coachKindActive : styles.coachKind}
          data-my-coach-mode="ai" aria-pressed={directoryMode === 'ai'}
          onClick={() => { setDirectoryMode('ai'); setHumanContactOpen(false) }}>
          <Sparkles size={19} aria-hidden="true"/><span>{h.ai}</span>
        </button>
        <button type="button" className={directoryMode === 'human' ? styles.coachKindActive : styles.coachKind}
          data-my-coach-mode="human" aria-pressed={directoryMode === 'human'}
          onClick={() => { setDirectoryMode('human'); setHumanContactOpen(false) }}>
          <Users size={19} aria-hidden="true"/><span>{h.real}</span>
        </button>
        <button type="button" className={directoryMode === 'express' ? styles.coachKindActive : styles.coachKind}
          data-my-coach-mode="express" aria-pressed={directoryMode === 'express'}
          onClick={() => { setDirectoryMode('express'); setHumanContactOpen(false) }}>
          <ClipboardCheck size={19} aria-hidden="true"/><span>{h.express}</span>
        </button>
        <button type="button" className={directoryMode === 'tao' ? styles.coachKindActive : styles.coachKind}
          data-my-coach-mode="tao" aria-pressed={directoryMode === 'tao'}
          onClick={() => { setDirectoryMode('tao'); setHumanContactOpen(false) }}>
          <TaoSageIcon/><span>{h.tao}</span>
        </button>
      </div>
      {coachModes && <section className={styles.discover} aria-label={t.topics} hidden={directoryMode === 'human'} data-my-coach-deferred>

        {filterPanel}
        {(displayedCoaches.length || visibleEditorialPreviews.length) ? <div className={styles.cardGrid}>
          {visibleEditorialPreviews.map(preview=><MyCoachEditorialCard key={preview.id} preview={preview} locale={lang} categories={categories} open={editorialOpenId===preview.id} onToggle={()=>setEditorialOpenId(current=>current===preview.id?null:preview.id)}/>)}
          {displayedCoaches.map(persona => {
            const isSelected = selected.id === persona.id
            const isExpanded = isSelected && expandedId === persona.id
            const isFavorite = favorites.includes(persona.id)
            return <DirectoryCard key={persona.id} persona={persona} lang={lang} presentationFormat={presentationFormat}
              choose={choose} isSelected={isSelected} isExpanded={isExpanded} withCourse={withCourse}
              preferencesBusy={preferencesBusy} isFavorite={isFavorite} toggleFavorite={toggleFavorite}>
              {isExpanded && (
                <section id={'my-coach-profile-' + persona.id} className={styles.profile} aria-label={t.profile}
        data-my-coach-selected={selected.id}>
        <div className={styles.profileHead}>
          <div className={styles.avatarLarge} data-persona={selected.id} data-palette={selected.palette} aria-hidden="true">
            <MyCoachMotionMedia personaId={selected.id} phase="greeting" context="avatar" presentationLoop />
            {selected.symbol}
          </div>
          <div>
            <span className={styles.profileEyebrow}>{t.profile}</span>
            <h2>{selectedName}</h2>
            <p>{localCoachText(selected.role, lang)}</p>
          </div>
        </div>
        <p className={styles.profileAbout}>{localCoachText(selected.description, lang)}</p>
        <div className={styles.profileFacts} data-coach-style-passport={selected.id}>
          <div><h3>{t.archetype}</h3><p>{localCoachText(selectedPassport?.archetype,lang)}</p></div>
           <div><h3>{t.style}</h3><p>{localCoachText(selectedPassport?.style,lang)}</p></div>
           <div><h3>{t.workStyle}</h3><p>{localCoachText(selectedPassport?.workStyle,lang)}</p></div>
           <div><h3>{t.suited}</h3><p>{localCoachText(selected.suitable, lang)}</p></div>
          <div><h3>{t.about}</h3><p>{localCoachText(selected.approach, lang)}</p></div>
          <div><h3>{t.method}</h3><p>{selected.methods.join(' · ')}</p>
            <label data-coach-catalog-method style={{display:'grid',gap:6}}>
              <span>{({ru:'Предпочтительный метод (необязательно)',en:'Preferred method (optional)',es:'Método preferido (opcional)'})[lang]}</span>
              <select value={safeMethod} onChange={event=>setSelectedMethod(event.target.value)} style={{minHeight:44,maxWidth:'100%',fontSize:16}}>
                <option value="">{({ru:'Обычный диалог',en:'Standard conversation',es:'Conversación habitual'})[lang]}</option>
                {selected.methods.map(method=><option key={method} value={COACH_METHOD_CODES[method]}>{method}</option>)}
              </select>
              <small>{({ru:'Подтверждается при начале сессии после входа.',en:'Confirmed when you start a session after signing in.',es:'Se confirma al iniciar una sesión tras acceder a tu cuenta.'})[lang]}</small>
            </label></div>
        </div>
        <div className={styles.opening}>
          <span>{t.example}</span>
          <p>“{localCoachText(selected.opening, lang)}”</p>
        </div>
        <div className={styles.settings}>
          <div className={styles.settingsHeading}><SlidersHorizontal size={19} aria-hidden="true" />
            <div><h3>{t.adjust}</h3><p>{t.adjustNote}</p></div></div>
          <div className={styles.settingsGrid}>
            {['warmth', 'directness'].map(field => <label className={styles.range} key={field}>
              <span><strong>{t[field]}</strong><output>{safeSettings[field]} / 5</output></span>
              <input type="range" min="1" max="5" step="1" value={safeSettings[field]}
                onChange={event => updateSettings(field, Number(event.target.value))} />
              <small><span>{t.less}</span><span>{t.more}</span></small>
            </label>)}
            <label className={styles.selectField}><strong>{t.pace}</strong>
              <select value={safeSettings.pace} onChange={event => updateSettings('pace', event.target.value)}>
                <option value="slow">{t.slow}</option><option value="balanced">{t.balanced}</option><option value="fast">{t.fast}</option>
              </select></label>
            <label className={styles.selectField}><strong>{t.depth}</strong>
              <select value={safeSettings.depth} onChange={event => updateSettings('depth', event.target.value)}>
                <option value="light">{t.light}</option><option value="balanced">{t.balanced}</option><option value="deep">{t.deep}</option>
              </select></label>
          </div>
          <button type="button" className={styles.reset} onClick={() => setSettings(normalizeCoachSettings(selected.id))}>
            <RotateCcw size={16} aria-hidden="true" /> {t.reset}</button>
          <MyCoachCommunicationStyle key={selected.id} locale={lang} settings={safeSettings}
            onApply={value=>setSettings(normalizeCoachSettings(selected.id,value))}/>
        </div>
        <div className={styles.preview}>
          <span>{t.preview}</span><p>{followupPreview}</p>
        </div>
        <MyCoachExpressStart locale={lang} className={styles.primary} href={startHref}
          data-my-coach-start={selected.id}>{t.start}<ArrowRight size={19} aria-hidden="true" /></MyCoachExpressStart>
        <p className={styles.sessionNote}>{t.sessionNote}</p>
        <p className={styles.privacy}>{t.privacy}</p>
      </section>
              )}
            </DirectoryCard>
          })}
        </div> : <div className={styles.empty}>
          <p>{t.noResults}</p>
          <button type="button" onClick={() => { setSearch(''); setTopic('all'); setOnlyFavorites(false); setPaceFilter('any') }}>{t.all}</button>
        </div>}
        <p className={styles.disclosure} role="note"><ShieldCheck size={15} aria-hidden="true" />{t.aiNotice}</p>
      </section>}

      {directoryMode === 'express' && <section className={styles.alternatePanel}
        data-my-coach-express-diagnostics aria-label={h.express}>
        <div className={styles.alternateHeading}>
          <h3>{h.express}</h3><p>{extra.diagnosticLead}</p>
        </div>
        <div className={styles.diagnosticOptions}>
          {[
            {id:'situation',href:'/' + lang + '/services/free-situation-review',icon:BookOpen},
            {id:'wu',href:'/' + lang + '/services/dao-health-profile',icon:Leaf},
            {id:'tests',href:'/' + lang + '/tests',icon:ClipboardCheck},
          ].map(option => {
            const Icon = option.icon
            const item = extra.diagnostics[option.id]
            return <Link key={option.id} href={option.href} className={styles.diagnosticCard}
              prefetch={false} data-my-coach-free-option={option.id}>
              <Icon size={24} strokeWidth={1.75} aria-hidden="true"/>
              <strong>{item.title}</strong>
              <span className={styles.freeCorner}>{extra.free}</span>
              <small>{item.description}</small>
              <ArrowRight size={17} className={styles.diagnosticArrow} aria-hidden="true"/>
            </Link>
          })}
        </div>
        <p className={styles.diagnosticNote}>{extra.note}</p>
      </section>}
      {directoryMode === 'tao' && <section className={styles.alternatePanel}
        data-my-coach-tao-advice aria-label={h.tao}>
        <div className={styles.taoHeading}>
          <TaoSageIcon/>
          <div><h3>{extra.taoTitle}</h3><p>{extra.taoLead}</p></div>
        </div>
        <IdeasDiscovery locale={lang} variant="holistic-dao"/>
      </section>}

      {coachModes && <section className={styles.humanDirectory} hidden={directoryMode === 'ai'} aria-label={h.real}
        data-my-coach-real-people data-my-coach-deferred data-my-coach-combined={directoryMode === 'all' ? 'true' : undefined}>
        {directoryMode === 'all' && <h2 className={styles.humanSectionHeading}>{h.real}</h2>}
        <div className={styles.cardGrid}>
          <article className={styles.cardSelected} data-my-coach-human-card="andrey-litvinov">
            <div className={styles.humanPortrait}>
              <StaticPortrait src="/images/holistic-house/andy-about.png" width={320} height={380}
                alt={h.name} sizes="(max-width: 540px) 100px, 136px" loading="lazy" maxVariantWidth={640} />
            </div>
            <div className={styles.cardBody}>
              <h2>{h.name}</h2>
              <p className={styles.role}>{h.role}</p>
              <div className={styles.cardTags}>{h.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
              <p className={styles.cardMeta}><Users size={14} aria-hidden="true" />{h.type}</p>
              <div className={styles.cardFooter}>
                <button type="button" className={styles.viewProfile} onClick={() => setHumanExpanded(value => !value)}
                  aria-expanded={humanExpanded} aria-controls="my-coach-human-andrey-about">{h.about}</button>
                <button type="button" className={styles.cardButton}
                  data-my-coach-human-message-toggle aria-expanded={humanContactOpen}
                  aria-controls="my-coach-human-andrey-channels"
                  onClick={() => setHumanContactOpen(open => !open)}>{h.action}<ArrowRight size={16} aria-hidden="true" /></button>
              </div>
              <Link href={'/' + lang + '/my-coach/real/andy-litvinov'} className={styles.humanSessionLink}
                prefetch={false} data-my-coach-human-dialogue-link>
                {h.session}<ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            {humanExpanded && <div className={styles.humanProfile} id="my-coach-human-andrey-about">
              <p>{h.bio}</p>
              <p>{h.note}</p>
            </div>}
          </article>
          <div className={styles.humanContact} hidden={!humanContactOpen}
            id="my-coach-human-andrey-channels" role="region" aria-label={h.contactLabel}
            data-my-coach-human-message-menu>
            {humanContactOpen && <MyCoachMessengerActions locale={lang} whatsappUrl={humanMessageUrl}
              telegramUrl={telegramEnquiryUrlFromWhatsApp(humanMessageUrl)}
              label={h.contactLabel} compact />}
          </div>
        </div>
        <p className={styles.humanNote}>{h.note}</p>
        <Link className={styles.humanMore} href={'/' + lang + '/masters'} prefetch={false}>{h.more}<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>}

      </>}
      </Suspense>
      <nav className={styles.secondaryNav} aria-label={t.change}>
        <Link href={'/' + lang + '/coaching'} prefetch={false}><BookOpen size={17} aria-hidden="true" /> {t.back}</Link>
        <Link href={'/' + lang + '/masters'} prefetch={false}><Users size={17} aria-hidden="true" /> {t.human}</Link>
      </nav>
    </div>
  </main>
}
