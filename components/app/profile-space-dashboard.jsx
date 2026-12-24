'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {COACH_COURSE_IDS,coachCourseTitle,coachCourseDetailsHref} from '@/lib/coaching/course-catalog.mjs'
import ProfileProgramRequest from './profile-program-request'
import AuthorApproachIntro from './author-approach-intro'
import {APPROACH_HEROES} from '@/lib/app/author-approaches.mjs'
import TempleMysteriesLanding from './temple-mysteries-landing'
import { TEMPLE_MYSTERIES, TEMPLE_TRADITIONS } from '@/lib/app/temple-mysteries.mjs'
import { resourcesArtifactsHref } from '@/lib/academy-navigation.mjs'
import { publicAlchemyTrackHref, resolvePublicAlchemyTrack } from '@/lib/app/public-alchemy-track.mjs'
import { RESOURCE_TABS, ALCHEMY_TABS, DEFAULT_RESOURCE_TAB, DEFAULT_ALCHEMY_TRACK, TALISMAN_COPY, ENERGY_CORRECTION_COPY } from '@/lib/app/resources-menu.mjs'
import { PotentialProgram, potentialProgramCopy } from '@/components/potential-program'
import { personalServiceCopy, personalServiceImages, servicePageShared } from '@/data/personal-service-pages'
import dynamic from 'next/dynamic'
import {settleTherapyCatalogue} from '@/lib/browser/settle-therapy-catalogue.mjs'
import { BUSINESS_SYLLABUS, businessReportPdf, businessSessionScreenshot } from '@/lib/app/business-daybook.mjs'
import { BUSINESS_CONSULTING_SESSIONS, BUSINESS_CONSULTING_LABELS, BUSINESS_SLIDE_PHOTOS, BUSINESS_SLIDE_LABELS, BUSINESS_SLIDE_COPY } from '@/lib/app/business-consulting-overview.mjs'
import {
  ArrowRight, BarChart3, BookOpen, Brain, CalendarDays,
  Heart, Leaf, Settings2, Sparkles, Target, UserRound, Compass, ChevronDown, BriefcaseBusiness, Film,
  ArrowLeft, CalendarCheck, CheckCircle2, FileText, FlaskConical, Gem, HeartPulse, Flower2, MoonStar,
} from 'lucide-react'
import styles from './profile-space-dashboard.module.css'
import { ProfileSpaceFocus } from './profile-space-focus'
import ProfileGoalConsole from './profile-goal-console'
import { ClarityStartLink } from './clarity-program'
import { ReikiProfileCourseCard, reikiLandingPath } from '@/components/reiki-practitioner-entry'

// The optional therapy catalogue is loaded by the trusted client runtime only
// after its disclosure is opened. Do not emit lazy SSR script tags for a
// collapsed panel in the per-request nonce document.
const loadAlchemyHomeopathySlides = () => import('@/components/alchemy-soul-landing').then(mod => mod.AlchemyHomeopathySlides)
const ResourcesTalismanCatalog = dynamic(() => import('@/components/taoist-talisman-catalog').then(mod => mod.TaoistTalismanCatalog), {ssr:false})
const resourceIcons = {pro:Gem,advanced:FlaskConical,dreams:MoonStar}
const alchemyIcons = {about:Compass,'wu-xing':HeartPulse,personality:Flower2,goal:Target}

const TEXT = {
  en: {
    label: 'MY SPACE', title: 'My Space',
    intro: 'Your wellbeing, progress and personal growth — all in one place.',
    life: 'My Life', work: 'My Work',
    path: 'Coaching Daybook', pathDetail: 'Intentions, notes & check-ins.',
    state: 'My Goals & Coaching Reports', stateDetail: 'Goals, actions & session reports',
    courses: 'My Courses', coursesDetail: 'My learning and progress',
    reports: 'My Psychic Health', reportsDetail: 'Tests & therapy plan',
    sessions: 'My Sessions', sessionsDetail: 'Saved consultations and history',
    page: 'My Page', pageDetail: 'My profile and info',
    settings: 'Settings', settingsDetail: 'Preferences and account',
    completed: 'saved test results',
    support: 'My Support', supportDetail: 'Practices, courses & sessions',
    testsTab: 'My Tests & Wishes', testsDetail: 'Balance, meaning & self-discovery',
    goalsTab: 'My Goals', goalsDetail: 'Direction & 8 coaching stages',
    discovery: 'Stage 0 · Self Discovery', discoveryHint: 'Explore your balance and wishes before choosing a goal.',
    lifeWheel: 'Life Balance Wheel', lifeWheelDetail: 'Life areas · now and desired',
    meanings: 'Meaning Wheel', meaningsDetail: 'Eight axes of meaning',
    situation: 'Situation Diagnostics', situationDetail: 'Discover wishes and resources',
    wuxing: 'Wu Xing Profile', wuxingDetail: 'Five-elements self-discovery',
    insights: 'My Profile & Insights',
  },
  ru: {
    label: 'МОЁ ПРОСТРАНСТВО', title: 'Моё пространство',
    intro: 'Самочувствие, развитие и личные результаты — всё в одном месте.',
    life: 'Моя жизнь', work: 'Моя работа',
    path: 'Дневник коучинга', pathDetail: 'Цели, заметки и ежедневные шаги.',
    state: 'Мои цели и отчёты коучинга', stateDetail: 'Цели, действия и итоги сессий',
    courses: 'Мои курсы', coursesDetail: 'Обучение и прогресс',
    reports: 'Моё психическое здоровье', reportsDetail: 'Тесты и план терапии',
    sessions: 'Мои сессии', sessionsDetail: 'Сохранённые консультации',
    page: 'Моя страница', pageDetail: 'Профиль и информация',
    settings: 'Настройки', settingsDetail: 'Личные параметры и аккаунт',
    completed: 'сохранённых тестов',
    support: 'Моя поддержка', supportDetail: 'Практики, курсы и сессии',
    testsTab: 'Мои тесты и желания', testsDetail: 'Баланс, смыслы, самопознание',
    goalsTab: 'Мои цели', goalsDetail: 'Направление и 8 этапов',
    discovery: 'Этап 0 · Познать себя', discoveryHint: 'Исследуйте свои желания и ресурсы до выбора цели.',
    lifeWheel: 'Колесо баланса', lifeWheelDetail: 'Сферы жизни · сейчас и желаемое',
    meanings: 'Колесо смыслов', meaningsDetail: 'Восемь смысловых осей',
    situation: 'Анализ ситуации', situationDetail: 'Желания, ресурсы, ограничения',
    wuxing: 'Диагностика У-Син', wuxingDetail: 'Пять элементов и качества',
    insights: 'Мой профиль и рекомендации',
  },
  es: {
    label: 'MI ESPACIO', title: 'Mi espacio',
    intro: 'Bienestar, progreso y crecimiento personal en un solo lugar.',
    life: 'Mi vida', work: 'Mi trabajo',
    path: 'Diario de coaching', pathDetail: 'Intenciones, notas y seguimiento.',
    state: 'Mis metas e informes de coaching', stateDetail: 'Metas, acciones y sesiones',
    courses: 'Mis cursos', coursesDetail: 'Aprendizaje y progreso',
    reports: 'Mi salud mental', reportsDetail: 'Tests y plan terapéutico',
    sessions: 'Mis sesiones', sessionsDetail: 'Consultas guardadas',
    page: 'Mi página', pageDetail: 'Perfil e información',
    settings: 'Ajustes', settingsDetail: 'Preferencias y cuenta',
    completed: 'tests guardados',
    support: 'Mi apoyo', supportDetail: 'Prácticas, cursos y sesiones',
    testsTab: 'Mis pruebas y deseos', testsDetail: 'Equilibrio, significado y deseos',
    goalsTab: 'Mis metas', goalsDetail: 'Dirección y 8 etapas',
    discovery: 'Etapa 0 · Autoconocimiento', discoveryHint: 'Explora tus deseos y recursos antes de elegir una meta.',
    lifeWheel: 'Rueda de equilibrio', lifeWheelDetail: 'Vida: situación actual y deseada',
    meanings: 'Rueda de significado', meaningsDetail: 'Ocho ejes personales',
    situation: 'Análisis de situación', situationDetail: 'Deseos y recursos',
    wuxing: 'Perfil Wu Xing', wuxingDetail: 'Cinco elementos y cualidades',
    insights: 'Mi perfil e ideas',
  },
}

const CLARITY = {
  en: {
    tab:'Express Support', start:'START HERE', intro:'Understand your situation, explore support and choose your next step.',
    clarity:'Start Free Program', question:'Where would you like to begin?', program:'3-Step Express Program', programHint:'A practical path to understanding, support and your next goal.', planButton:'Get My Plan Now',
    needs:[['I don’t know my goal','Clarify wishes and direction'],['Low energy & health','Check body, stress and vitality'],['Emotional support','Anxiety, overwhelm, relationships'],['Need clarity','Understand your situation and next step']],
    stages:[['Express Diagnostics','Understand your situation, needs and resources.'],['Homeopathy & Personal Support','Discuss wellbeing concerns and optional complementary support.'],['Business Constellations','Explore your goal, relationships and practical next steps.']],
    practices:'Free guided practices', freeReiki:'Free Reiki practices & learning', allTests:'Explore tests', goal:'Create a new goal', plan:'My coaching plan', consultation:'Explore personal support', personal:'Get Personal Guidance', personalHint:'Get personal guidance and recommendations', account:'My library & account', notice:'Self-reflection and wellbeing tools are not medical diagnosis or treatment. For health concerns, seek qualified medical care.'
  },
  ru: {
    tab:'Экспресс-поддержка', start:'НАЧНИТЕ ЗДЕСЬ', intro:'Проясните ситуацию, найдите подходящую поддержку и определите следующий шаг.',
    clarity:'Начать бесплатно', question:'С чего хотите начать?', program:'Экспресс-программа: 3 шага', programHint:'Путь к пониманию, поддержке и новой цели.', planButton:'Получить мой план',
    needs:[['Не знаю свою цель','Понять желания и направление'],['Энергия и здоровье','Тело, стресс и жизненные силы'],['Эмоциональная поддержка','Тревога, напряжение, отношения'],['Нужна ясность','Понять ситуацию и следующий шаг']],
    stages:[['Экспресс-диагностика','Понять ситуацию, потребности и ресурсы.'],['Гомеопатия и личная поддержка','Обсудить самочувствие и варианты дополнительной поддержки.'],['Бизнес-расстановки','Исследовать цель, связи и практические шаги.']],
    practices:'Бесплатные практики', freeReiki:'Бесплатное обучение и практики Рейки', allTests:'Все тесты', goal:'Создать новую цель', plan:'Мой план коучинга', consultation:'Подобрать личную поддержку', personal:'Персональная поддержка', personalHint:'Персональный анализ и рекомендации', account:'Мои материалы и аккаунт', notice:'Инструменты самопознания не заменяют медицинскую диагностику и лечение. При проблемах со здоровьем обратитесь к медицинскому специалисту.'
  },
  es: {
    tab:'Apoyo exprés', start:'EMPIEZA AQUÍ', intro:'Comprende tu situación, explora opciones de apoyo y elige tu siguiente paso.',
    clarity:'Empezar gratis', question:'¿Por dónde quieres empezar?', program:'Programa exprés en 3 pasos', programHint:'Un camino hacia la comprensión, el apoyo y tu próxima meta.', planButton:'Obtener mi plan',
    needs:[['No conozco mi meta','Aclara tus deseos y rumbo'],['Energía y salud','Cuerpo, estrés y vitalidad'],['Apoyo emocional','Ansiedad, agobio y relaciones'],['Necesito claridad','Comprende tu situación y próximo paso']],
    stages:[['Evaluación exprés','Comprende tu situación, necesidades y recursos.'],['Homeopatía y apoyo personal','Habla de tu bienestar y de opciones complementarias.'],['Constelaciones empresariales','Explora tu meta, tus relaciones y los próximos pasos.']],
    practices:'Prácticas guiadas gratuitas', freeReiki:'Prácticas y aprendizaje Reiki gratuitos', allTests:'Explorar tests', goal:'Crear una nueva meta', plan:'Mi plan de coaching', consultation:'Explorar apoyo personal', personal:'Solicitar orientación personal', personalHint:'Orientación y recomendaciones personales', account:'Mi biblioteca y cuenta', notice:'Estas herramientas de reflexión no sustituyen el diagnóstico ni el tratamiento médico. Para problemas de salud, consulta a un profesional sanitario.'
  }
}


/* These professional consultations are separate from the three-session coaching course. */
const EXPRESS_PARTS = {
  en: {
    step:'SESSION', includes:'What we explore', result:'Your takeaway', details:'Explore this session',
    terms:'The three-day self-guided Daybook is free. Individual consultations and complementary services are arranged separately.',
    items:[
      {key:'diagnostics',group:'consultation',title:'Express Diagnostics',subtitle:'Understand where you are now',intro:'A focused review of your situation, priorities and the changes you would like to make.',points:['Review your current life situation and main concerns','Explore your needs, strengths and available resources','Identify a priority and a practical direction for support'],outcome:'A clear situation map and next step.',action:'Explore situation review'},
      {key:'homeopathy',group:'homeopathy',title:'Homeopathy',subtitle:'A personal conversation about wellbeing',intro:'Discuss your individual concerns and preferences, and explore homeopathy as an optional complementary approach.',points:['Discuss physical and emotional experiences','Review what support and care you already receive','Clarify options and questions for your healthcare professional'],outcome:'An informed plan for discussing your support options.',notice:'Homeopathy has no reliable evidence of effectiveness beyond placebo and must not replace or delay medical care.',action:'Explore homeopathy'},
      {key:'constellations',group:'business',title:'Business Constellations',subtitle:'See your goal in a wider system',intro:'Explore a work, money or business goal through a reflective systemic exercise, considering the relationships and factors around it.',points:['Identify a goal or current business challenge','Map relevant roles, relationships and resources','Choose a realistic next action to test'],outcome:'A visual understanding of the situation and a practical next step.',action:'Explore business support'}
    ]
  },
  ru: {
    step:'СЕССИЯ', includes:'Что исследуем', result:'Ваш результат', details:'Подробнее об этапе',
    terms:'Трёхдневный дневник для самостоятельной работы бесплатный. Индивидуальные консультации и дополнительные услуги согласовываются отдельно.',
    items:[
      {key:'diagnostics',group:'consultation',title:'Экспресс-диагностика',subtitle:'Понять, где вы сейчас',intro:'Сфокусированный анализ вашей ситуации, приоритетов и изменений, к которым вы стремитесь.',points:['Обзор жизненной ситуации и основных вопросов','Исследование потребностей, сильных сторон и доступных ресурсов','Выбор приоритета и направления поддержки'],outcome:'Понятная карта ситуации и следующий шаг.',action:'Перейти к анализу ситуации'},
      {key:'homeopathy',group:'homeopathy',title:'Гомеопатия',subtitle:'Личный разговор о самочувствии',intro:'Обсуждение индивидуальных особенностей и предпочтений, знакомство с гомеопатией как необязательным дополнительным подходом.',points:['Обсуждение физических и эмоциональных ощущений','Обзор уже получаемой помощи и поддержки','Уточнение вариантов и вопросов для медицинского специалиста'],outcome:'Понимание вариантов поддержки и вопросов для обсуждения.',notice:'Эффективность гомеопатии сверх плацебо надёжно не доказана. Она не должна заменять или откладывать медицинскую помощь.',action:'Подробнее о гомеопатии'},
      {key:'constellations',group:'business',title:'Бизнес-расстановки',subtitle:'Увидеть цель в системе',intro:'Исследование рабочей, финансовой или бизнес-цели с помощью системной рефлексивной практики, учитывающей связи и контекст.',points:['Выбор цели или текущей задачи бизнеса','Исследование ролей, связей и ресурсов','Выбор реалистичного действия для проверки'],outcome:'Наглядная карта ситуации и практический следующий шаг.',action:'Перейти к бизнес-поддержке'}
    ]
  },
  es: {
    step:'SESIÓN', includes:'Qué exploramos', result:'Tu resultado', details:'Explorar esta sesión',
    terms:'El diario de tres días para el trabajo autónomo es gratuito. Las consultas individuales y los servicios complementarios se acuerdan por separado.',
    items:[
      {key:'diagnostics',group:'consultation',title:'Evaluación exprés',subtitle:'Comprende tu situación actual',intro:'Una revisión centrada en tu situación, tus prioridades y los cambios que deseas realizar.',points:['Revisar tu situación y tus principales inquietudes','Explorar tus necesidades, fortalezas y recursos','Elegir una prioridad y una dirección de apoyo'],outcome:'Un mapa claro de tu situación y un próximo paso.',action:'Explorar el análisis de situación'},
      {key:'homeopathy',group:'homeopathy',title:'Homeopatía',subtitle:'Una conversación personal sobre bienestar',intro:'Habla de tus inquietudes y preferencias y conoce la homeopatía como opción complementaria no obligatoria.',points:['Hablar de experiencias físicas y emocionales','Revisar la atención y el apoyo que ya recibes','Aclarar opciones y preguntas para tu profesional sanitario'],outcome:'Una visión informada de tus opciones de apoyo.',notice:'No hay evidencia fiable de que la homeopatía sea eficaz más allá del placebo. No debe sustituir ni retrasar la atención médica.',action:'Explorar la homeopatía'},
      {key:'constellations',group:'business',title:'Constelaciones empresariales',subtitle:'Observa tu meta dentro de un sistema',intro:'Explora una meta laboral, económica o empresarial mediante una práctica reflexiva sistémica que tiene en cuenta las relaciones y el contexto.',points:['Elegir una meta o un reto empresarial','Representar roles, relaciones y recursos','Elegir una acción realista para poner a prueba'],outcome:'Un mapa visual de la situación y un próximo paso práctico.',action:'Explorar el apoyo empresarial'}
    ]
  }
}

function ExpressProgramOverview({locale,copy,onlyPart=null}) {
  const t = EXPRESS_PARTS[locale]
  return <section className={styles.expressOverview} data-express-overview aria-label={onlyPart?t.items.find(part=>part.key===onlyPart)?.title:copy.program}>
    {t.items.map((part,index) => {
      if(onlyPart && part.key!==onlyPart)return null
      const Icon = [BarChart3,Leaf,BriefcaseBusiness][index]
      return <article key={part.key} className={styles.expressScreen} data-express-part={part.key}
        id={'express-'+part.key} aria-labelledby={'express-title-'+part.key}>
        <div className={styles.expressArtwork} data-express-art={part.key} aria-hidden="true"/>
        <div className={styles.expressBody}>
          {!onlyPart && <div className={styles.expressEyebrow}><span>{index+1}</span>{t.step} {index+1} / 3</div>}
          <h2 id={'express-title-'+part.key}><Icon size={28} aria-hidden="true"/>{part.title}</h2>
          <p className={styles.expressSubtitle}>{part.subtitle}</p>
          <p className={styles.expressIntro}>{part.intro}</p>
          <div className={styles.expressIncludes}>
            <h3>{t.includes}</h3>
            <ul>{part.points.map((point,i)=><li key={point}><span aria-hidden="true">{i+1}</span>{point}</li>)}</ul>
          </div>
          <div className={styles.expressResult}><strong>{t.result}</strong><p>{part.outcome}</p></div>
          {part.notice && <p className={styles.expressNotice}>{part.notice}</p>}
          <Link className={styles.expressLink} href={'/'+locale+'/services/'+({diagnostics:'free-situation-review',homeopathy:'alchemy-of-soul',constellations:'business-consulting'}[part.key])} prefetch={false}>{part.action}<ArrowRight size={18} aria-hidden="true"/></Link>
        </div>
      </article>
    })}
    {(!onlyPart || onlyPart==='diagnostics') && <p className={styles.expressTerms}>{t.terms}</p>}
  </section>
}

const BUSINESS = {
  en:{
    label:'BUSINESS PROGRAM',title:'My Business',intro:'Find direction, build structure and grow your business with clarity and support.',
    start:'Start Program',details:'Details: PDF',question:'What do you need for your business?',program:'8-Session Business Program',hint:'A practical path from vision to execution.',next:'Discuss this session',tools:'Business insights & energy support',
    topics:[['Strategy & Direction','Clarify your vision and growth path'],['Structure & Team','Build an effective organization'],['Growth & Resources','Activate resources and opportunities'],['Execution & Results','Turn your plan into real progress']],
    sessions:BUSINESS_SYLLABUS.en,
  },
  ru:{
    label:'БИЗНЕС-ПРОГРАММА',title:'Мой бизнес',intro:'Найдите направление, выстройте структуру и развивайте бизнес с поддержкой.',
    start:'Начать программу',details:'Подробнее: PDF',question:'Что нужно вашему бизнесу?',program:'8 сессий для бизнеса',hint:'Практический путь от стратегии к результатам.',next:'Обсудить эту сессию',tools:'Анализ и энергетическая поддержка бизнеса',
    topics:[['Стратегия и направление','Видение и путь роста'],['Структура и команда','Эффективная организация'],['Рост и ресурсы','Ресурсы и возможности'],['Реализация и результаты','От плана к результату']],
    sessions:BUSINESS_SYLLABUS.ru,
  },
  es:{
    label:'PROGRAMA EMPRESARIAL',title:'Mi negocio',intro:'Define tu rumbo, construye una estructura y haz crecer tu negocio con claridad y apoyo.',
    start:'Iniciar programa',details:'Detalles: PDF (EN)',question:'¿Qué necesita tu negocio?',program:'8 sesiones empresariales',hint:'Un camino práctico de la visión a la ejecución.',next:'Consultar sobre esta sesión',tools:'Análisis y apoyo energético empresarial',
    topics:[['Estrategia y rumbo','Aclara tu visión y crecimiento'],['Estructura y equipo','Crea una organización eficaz'],['Crecimiento y recursos','Activa recursos y oportunidades'],['Ejecución y resultados','Convierte tu plan en avances']],
    sessions:BUSINESS_SYLLABUS.es,
  },
}

const BUSINESS_PROGRAM_COPY={
  "en": {
    "phases": [
      "I · Strategic design",
      "II · Practical transformation"
    ],
    "book": "Arrange a session",
    "request": "I would like details and to arrange the 8-session business coaching programme.",
    "preview": "Session overview",
    "previewLanguage": "",
    "note": "Please send your message in the messenger to request a session."
  },
  "ru": {
    "phases": [
      "I · Стратегическое проектирование",
      "II · Практическая трансформация"
    ],
    "book": "Записаться на сессию",
    "request": "Хочу узнать подробности и записаться на программу бизнес-коучинга из 8 сессий.",
    "preview": "Описание сессии",
    "previewLanguage": "",
    "note": "Отправьте сообщение в мессенджере, чтобы запросить запись."
  },
  "es": {
    "phases": [
      "I · Diseño estratégico",
      "II · Transformación práctica"
    ],
    "book": "Reservar una sesión",
    "request": "Quiero conocer los detalles y solicitar una sesión del programa empresarial de 8 sesiones.",
    "preview": "Descripción de la sesión",
    "previewLanguage": "Vista del PDF en inglés",
    "note": "Envía el mensaje en la aplicación para solicitar una sesión."
  }
}
const businessTopicSessions=[0,1,3,7]

// Keep stable internal identifiers for existing navigation and tests; labels are service categories, not tiers.
const GOAL_FORMATS = [
  {id:'basic', title:{en:'My Goal',ru:'Моя цель',es:'Mi meta'}, Icon:Target, art:'my-page-mountain-sunrise.webp',
    en:['8 Sessions — Goal Program','Situation review, clarity, action and progress.'],
    ru:['8 сессий — программа к цели','Анализ ситуации, ясность, план и движение к цели.'],
    es:['8 sesiones — programa de metas','Revisión de la situación, claridad, acción y progreso.']},
  {id:'advanced', title:{en:'Soul Alchemy',ru:'Алхимия души',es:'Alquimia del alma'}, Icon:Heart, art:'magic-mirror-lotus.webp',
    en:[potentialProgramCopy.en.title,potentialProgramCopy.en.intro],
    ru:[potentialProgramCopy.ru.title,potentialProgramCopy.ru.intro],
    es:[potentialProgramCopy.es.title,potentialProgramCopy.es.intro]},
  {id:'pro', title:{en:'Rituals & Initiations',ru:'Ритуалы и инициации',es:'Rituales e iniciaciones'}, Icon:Sparkles, art:'homepage-constellations.svg',
    en:[TEMPLE_MYSTERIES.en.card,TEMPLE_MYSTERIES.en.intro],
    ru:[TEMPLE_MYSTERIES.ru.card,TEMPLE_MYSTERIES.ru.intro],
    es:[TEMPLE_MYSTERIES.es.card,TEMPLE_MYSTERIES.es.intro]},
]
const GOAL_FORMAT_LABEL = {en:'Choose your type of support',ru:'Выберите направление поддержки',es:'Elige tu tipo de apoyo'}

function ImageryTherapySlides({locale}) {
  const t=personalServiceCopy['imagery-therapy'][locale]
  const ui=servicePageShared[locale]
  const title={en:'Guided Imagery Psychotherapy',ru:'Образная психотерапия',es:'Psicoterapia con imágenes guiadas'}[locale]
  const art=personalServiceImages['imagery-therapy']
  return <section className={styles.expressOverview} data-support-psychotherapy aria-label={title}>
    <article className={styles.expressScreen} data-therapy-slide="overview">
      <div className={styles.expressArtwork} style={{backgroundImage:'url('+art+')'}} aria-hidden="true"/>
      <div className={styles.expressBody}>
        <h2><Heart size={27} aria-hidden="true"/>{title}</h2>
        <p className={styles.expressSubtitle}>{t.headline}</p>
        <p className={styles.expressIntro}>{t.lead}</p>
        <div className={styles.expressIncludes}><h3>{ui.forWhom}</h3><ul>{t.questions.map((q,i)=><li key={q}><span aria-hidden="true">{i+1}</span>{q}</li>)}</ul></div>
        <Link className={styles.expressLink} href={'/'+locale+'/services/imagery-therapy'} prefetch={false}>{ui.learn}<ArrowRight size={18} aria-hidden="true"/></Link>
      </div>
    </article>
    <article className={styles.expressScreen} data-therapy-slide="method">
      <div className={styles.expressArtwork} style={{backgroundImage:'url(/images/holistic-house/hero-olive-incense.webp)'}} aria-hidden="true"/>
      <div className={styles.expressBody}>
        <h2>{ui.how}</h2>
        <div className={styles.expressIncludes}><ul>{t.process.map((step,i)=><li key={step.title}><span aria-hidden="true">{i+1}</span><div><strong>{step.title}</strong><p>{step.text}</p></div></li>)}</ul></div>
        <div className={styles.expressIncludes}><h3>{ui.outcomes}</h3><ul>{t.takeaways.map((point,i)=><li key={point}><span aria-hidden="true">{i+1}</span>{point}</li>)}</ul></div>
        <p className={styles.expressNotice}>{t.disclaimer}</p>
        <Link className={styles.expressLink} href={'/'+locale+'/services/imagery-therapy#request-session'} prefetch={false}>{t.orderLabel}<ArrowRight size={18} aria-hidden="true"/></Link>
      </div>
    </article>
  </section>
}

function GoalFormatCards({locale,format,onChange,formats=GOAL_FORMATS}) {
  return <section className={styles.goalFormatCards} data-goal-format-cards aria-label={GOAL_FORMAT_LABEL[locale]}>
    {formats.map(({id,title,Icon,art,...copy})=><button key={id} type="button"
      className={styles.goalFormatCard} data-goal-format-card={id}
      aria-pressed={format===id} onClick={()=>onChange(id)}>
      <span className={styles.goalFormatPhoto} aria-hidden="true" style={{backgroundImage:'url(/images/holistic-house/'+art+')'}}/>
      <span className={styles.goalFormatCopy}><strong><Icon size={18} aria-hidden="true"/>{title[locale]}</strong>
        <b>{copy[locale][0]}</b></span>
      <span className={styles.goalFormatArrow} aria-hidden="true"><ArrowRight size={21}/></span>
    </button>)}
  </section>
}

export function ProfileSpaceDashboard({ locale = 'en', root = '/en/app', resultCount = null, accountId = null, embeddedSection = null, homeDiscovery = false, supportLanding = false, initialResource = /** @type {'artifacts' | 'talismans' | 'therapy' | null} */ (null), initialAlchemyTrack = /** @type {string|null} */ (null), artifactContent = /** @type {import("react").ReactNode} */ (null), artifactVideoMode = false, mysteryTrack = /** @type {string|null} */ (null), personalGoalStandalone = false, goalTradition = 'about', businessStandalone = false, businessFormat = null, formatTitle = null, formatIntro = null, formatRequest = null, businessOverview = null, businessSupplement = null, businessView = null }) {
  const selected = Object.hasOwn(TEXT, locale) ? locale : 'en'
  const t = TEXT[selected]
  const videoHint = {en:'Create videos for yourself, loved ones and work.',ru:'Создавайте видео для себя, близких и работы.',es:'Crea vídeos para ti, tus seres queridos y el trabajo.'}[selected]
  const [localSection, setSection] = useState('clarity')
  const resourcesMenu = supportLanding && !personalGoalStandalone && !embeddedSection && !mysteryTrack
  const [goalFormat,setGoalFormat] = useState(personalGoalStandalone?'basic':mysteryTrack?'pro':resourcesMenu?(['artifacts','talismans'].includes(initialResource||'')?'pro':initialResource==='therapy'?'dreams':DEFAULT_RESOURCE_TAB):supportLanding?'advanced':'basic')
  const [alchemyTrack,setAlchemyTrack] = useState(()=>initialAlchemyTrack===null?DEFAULT_ALCHEMY_TRACK:resolvePublicAlchemyTrack(initialAlchemyTrack))
  const [templeTradition,setTempleTradition] = useState(TEMPLE_TRADITIONS.some(item=>item.id===mysteryTrack)?mysteryTrack:'overview')
  const [serviceScrollRequest,setServiceScrollRequest] = useState(null)
  const therapyCatalogueDetails=useRef(null)
  const [therapyCatalogueRequested,setTherapyCatalogueRequested] = useState(false)
  const [therapyCatalogue,setTherapyCatalogue] = useState(null)
  const AlchemyHomeopathySlides=therapyCatalogue?.Component
  useEffect(()=>{
    if(!therapyCatalogueRequested)return
    return settleTherapyCatalogue(loadAlchemyHomeopathySlides,setTherapyCatalogue)
  },[therapyCatalogueRequested])
  function openGoalFormatDetails(id) {
    setGoalFormat(id)
    if (id==='pro') setTempleTradition('overview')
    setServiceScrollRequest({id})
  }
  useEffect(() => {
    if (!serviceScrollRequest) return
    const target = document.getElementById('support-service-details-'+serviceScrollRequest.id)
    if (!target) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({block:'start',behavior:reducedMotion?'instant':'smooth'})
  }, [serviceScrollRequest])
  const section = embeddedSection || (supportLanding?'goals':localSection)
  const [openedStage, setOpenedStage] = useState(null)
  const [selectedNeed, setSelectedNeed] = useState(null)
  const c = CLARITY[selected]
  const b = BUSINESS[selected]
  const [businessStage, setBusinessStage] = useState(null)
  const [businessContactOpen, setBusinessContactOpen] = useState(false)
  const businessSummary = businessStandalone && businessView === 'summary'
  const businessBookingHref = '/'+selected+'/business?view=book'
  const bp = BUSINESS_PROGRAM_COPY[selected]
  const consultingSessions = BUSINESS_CONSULTING_SESSIONS[selected]
  const consultingLabels = BUSINESS_CONSULTING_LABELS[selected]
  const slideLabels = BUSINESS_SLIDE_LABELS[selected]
  const businessIcons = [Compass, BriefcaseBusiness, UserRound, BarChart3, Settings2, Target, Sparkles, CalendarDays]
  function requestBusinessSession() {
    setBusinessContactOpen(true)
    requestAnimationFrame(() => document.getElementById('business-contact-options')?.scrollIntoView({block:'center',behavior:'smooth'}))
  }
  function openBusinessStage(index) {
    setBusinessStage(index)
    if (index !== null) requestAnimationFrame(() => document.getElementById('business-session-'+index)?.scrollIntoView({block:'start',behavior:'smooth'}))
  }
  const navigation = {
    en: { label: 'My Space', clarity: 'Express', goal: 'My Goal', business: 'My Business', businessIntro: 'Find direction and support for your business.', businessSupport: 'Business consulting & support', businessTools: 'Business insights & energy support', businessHint: 'Choose For Business on the Support page.' },
    ru: { label: 'Моё пространство', clarity: 'Экспресс', goal: 'Моя цель', business: 'Мой бизнес', businessIntro: 'Найдите направление и поддержку для своего бизнеса.', businessSupport: 'Бизнес-консалтинг и поддержка', businessTools: 'Анализ и энергетическая поддержка бизнеса', businessHint: 'Выберите «Для бизнеса» на странице поддержки.' },
    es: { label: 'Mi espacio', clarity: 'Exprés', goal: 'Mi meta', business: 'Mi negocio', businessIntro: 'Encuentra dirección y apoyo para tu negocio.', businessSupport: 'Consultoría y apoyo empresarial', businessTools: 'Análisis y apoyo energético empresarial', businessHint: 'Elige «Para mi negocio» en la página de apoyo.' },
  }[selected]
  const catalogLabel={en:'Courses',ru:'Курсы',es:'Cursos'}[selected]
  const tabs = [
    { id: 'clarity', title: supportLanding ? navigation.clarity : {en:'Personal support',ru:'Персональная поддержка',es:'Apoyo personal'}[selected], icon: Compass },
    { id: 'goals', title: navigation.goal, icon: Target },
    { id: 'business', title: (supportLanding ? {en:'Extra Help',ru:'Помощь',es:'Más ayuda'} : {en:'Business consulting',ru:'Бизнес-консалтинг',es:'Consultoría empresarial'})[selected], icon: BriefcaseBusiness },
  ]
  const diagnostics = [
    { id: 'life', title: t.lifeWheel, detail: t.lifeWheelDetail, icon: BarChart3, href: '/' + selected + '/development-vectors' },
    { id: 'meaning', title: t.meanings, detail: t.meaningsDetail, icon: Leaf, href: '/' + selected + '/development-vectors' },
    { id: 'situation', title: t.situation, detail: t.situationDetail, icon: Target, href: root + '/tests' },
    { id: 'wuxing', title: t.wuxing, detail: t.wuxingDetail, icon: Sparkles, href: root + '/tests' },
  ]
  const cards = [
    { id: 'state', icon: Target, href: root + '/my-coaching-plan', title: t.state, detail: t.stateDetail },
    { id: 'courses', icon: BookOpen, href: accountId ? '/'+selected+'/my-page#my-courses' : root + '/course?view=courses', title: t.courses, detail: t.coursesDetail },
    { id: 'reports', icon: Brain, href: root + '/portrait?space=reports', title: t.reports, detail: t.reportsDetail },
    { id: 'sessions', icon: CalendarDays, href: root + '/portrait?space=sessions', title: t.sessions, detail: t.sessionsDetail },
  ]

  const support = '/' + selected + '/holistic-support/mobile'
  const personal = support + '?view=consultation'
  const profile = '/' + selected + '/my-page'
  const stages = [
    [diagnostics[0], diagnostics[2], diagnostics[3], {title:t.insights,href:profile}, {title:c.allTests,href:root+'/tests'}],
    [{title:c.practices,href:support+'?view=meditation'+(selectedNeed===1?'&topic=energy':selectedNeed===2?'&topic=love':'')}, {title:c.freeReiki,href:reikiLandingPath(selected)}, cards[1], cards[3], {title:c.consultation,href:personal}],
    [diagnostics[1], {title:c.goal,action:true}, {title:c.plan,href:root+'/my-coaching-plan'}],
  ]
  const stageIcons = [BarChart3,Leaf,Target]
  const needs = [Target,Leaf,Heart,Sparkles]
  function openStage(index, need = null) {
    setSelectedNeed(need)
    setOpenedStage(index)
    if (index !== null) requestAnimationFrame(()=>document.getElementById('clarity-stage-'+index)?.scrollIntoView({block:'nearest',behavior:'smooth'}))
  }

  const goalFormatsActive = supportLanding && !embeddedSection
  const visibleGoalFormats = personalGoalStandalone
    ? GOAL_FORMATS.filter(item=>item.id==='basic')
    : resourcesMenu ? RESOURCE_TABS.map(item=>({...item,Icon:resourceIcons[item.id]})) : GOAL_FORMATS
  const chosenAlchemy = ALCHEMY_TABS.find(item=>item.id===alchemyTrack) || ALCHEMY_TABS[0]
  const alchemyActive = resourcesMenu && goalFormat==='advanced'
  useEffect(()=>{
    // Native details can open before hydration attaches onToggle. Honour
    // that interaction without starting the import for a closed disclosure.
    if(therapyCatalogueDetails.current?.open&&(!alchemyActive||alchemyTrack==='wu-xing'))
      setTherapyCatalogueRequested(true)
  },[alchemyActive,alchemyTrack,goalFormat])
  const dreamsActive = resourcesMenu && goalFormat==='dreams'
  const loveActive = mysteryTrack==='love'
  const talismanActive = resourcesMenu && goalFormat==='pro'
  const customHero = dreamsActive?APPROACH_HEROES.dreams[selected]:loveActive?APPROACH_HEROES.love[selected]:null
  const approach = dreamsActive?'dreams':loveActive?'love':alchemyActive?'alchemy':mysteryTrack?'temple':null
  const presentation = (alchemyActive&&alchemyTrack!=='about')||(approach==='temple'&&templeTradition!=='overview')?null:approach
  const currentFormat = GOAL_FORMATS.find(item=>item.id===goalFormat)
  const chosenTradition = TEMPLE_TRADITIONS.find(item=>item.id===templeTradition) || TEMPLE_TRADITIONS[0]
  const supportNavigation = !embeddedSection && !supportLanding && <nav className={styles.profileTabs} aria-label={navigation.label} data-goal-profile-tabs data-profile-mode-switch>
    {tabs.map(({ id, title, icon: Icon }) => <button key={id} type="button"
      className={section === id ? styles.profileTabActive : styles.profileTab}
      onClick={() => {if(id==='goals' && section!=='goals')setGoalFormat('basic');setSection(id)}} aria-pressed={section === id} data-goal-profile-tab={id}>
      <Icon size={23} aria-hidden="true"/><strong>{title}</strong>
    </button>)}
  </nav>

  // Signed-in course management lives only in My Page. Guest discovery remains available.
  if (accountId && !embeddedSection) return <Link href={profile+'#my-courses'} className={styles.profileInsight} prefetch={false} data-profile-my-page-courses-entry><BookOpen size={23} aria-hidden="true"/>{t.courses}<ArrowRight size={19} aria-hidden="true"/></Link>
  return <div className={styles.dashboard} data-profile-space-dashboard data-profile-space-section={section} data-support-format={goalFormatsActive?goalFormat:undefined} data-resources-menu={resourcesMenu||undefined} data-alchemy-track={alchemyActive?alchemyTrack:undefined} data-resources-artifacts={talismanActive||undefined} data-business-standalone={businessStandalone || undefined} data-my-page-embedded-program={embeddedSection || undefined}>
    {!embeddedSection && !supportLanding && <nav className={styles.courseCatalog} aria-label={catalogLabel} data-profile-course-catalog>
      <h2>{catalogLabel}</h2>
      {COACH_COURSE_IDS.map(id=><Link href={coachCourseDetailsHref(selected,id)} key={id} prefetch={false}>
        <span>{coachCourseTitle(id,selected)}</span><ArrowRight size={16} aria-hidden="true"/>
      </Link>)}
    </nav>}
    {!goalFormatsActive && supportNavigation}
    {goalFormatsActive && !personalGoalStandalone && !mysteryTrack && <div className={styles.supportTopNav} data-support-top-nav>
      <nav className={styles.profileTabs} aria-label={GOAL_FORMAT_LABEL[selected]} data-goal-format-tabs>
        {visibleGoalFormats.map(({id,title,Icon})=>{
          const cls=goalFormat===id?styles.profileTabActive:styles.profileTab
          const titleNode=<><Icon size={23} aria-hidden="true"/><strong>{title[selected]}</strong></>
          if(resourcesMenu&&(id==='pro'||talismanActive)) {
            const href=id==='pro'?resourcesArtifactsHref(selected):'/'+selected+'/services'+(id==='dreams'?'?resource=therapy':'')
            // Artifact mode is rendered from the document query, not client tab state.
            // Native navigation requests that exact document instead of replaying the current server tree.
            return <a key={id} className={cls} data-goal-format-tab={id} href={href} aria-current={goalFormat===id?'page':undefined}>{titleNode}</a>
          }
          return <button key={id} type="button" data-goal-format-tab={id} aria-pressed={goalFormat===id} className={cls}
            onClick={()=>{setGoalFormat(id);if(id==='pro')setTempleTradition('overview')}}>{titleNode}</button>
        })}
      </nav>
      {alchemyActive && <nav className={styles.alchemyTabs} data-alchemy-track-tabs aria-label={{en:'Alchemy directions',ru:'Направления алхимии',es:'Áreas de alquimia'}[selected]}>
        {ALCHEMY_TABS.map(({id,title})=>{
          const Icon=alchemyIcons[id];
          const content=<><Icon size={19} aria-hidden="true"/><strong>{title[selected]}</strong></>;
          return initialAlchemyTrack!==null?
            <Link key={id} href={publicAlchemyTrackHref(selected,id)} prefetch={false} data-alchemy-track-tab={id} aria-current={alchemyTrack===id?'page':undefined}>{content}</Link>:
            <button key={id} type="button" data-alchemy-track-tab={id} aria-pressed={alchemyTrack===id} onClick={()=>setAlchemyTrack(id)}>{content}</button>;
        })}
      </nav>}
      {goalFormat==='pro' && !resourcesMenu && <nav className={styles.templeTraditionTabs} data-temple-tradition-tabs aria-label={{en:'Temple traditions',ru:'Храмовые традиции',es:'Tradiciones del templo'}[selected]}>
        {TEMPLE_TRADITIONS.map(item=><button key={item.id} type="button" data-temple-tradition={item.id} aria-pressed={templeTradition===item.id}
          onClick={()=>setTempleTradition(item.id)}>{item.label[selected]}</button>)}
      </nav>}
    </div>}
    {section === 'business' && !supportLanding && <section className={styles.businessProgram} aria-label={b.title} data-profile-business>
      <header className={styles.businessHero} data-business-format-hero={businessFormat||undefined}>
        <p className={styles.businessEyebrow}><BriefcaseBusiness size={19} aria-hidden="true"/>{b.label}</p>
        <h1>{formatTitle || (businessStandalone ? {en:'Business Consulting',ru:'Бизнес-консалтинг',es:'Consultoría empresarial'}[selected] : b.title)}</h1>
        <p className={styles.businessIntro}>{formatIntro || b.intro}</p>
        <div className={styles.businessActions} data-business-hero-actions>
          {businessStandalone && businessFormat==='basic' && businessView && <Link href={businessBookingHref} prefetch={false} data-business-book-consultation>{formatRequest}<ArrowRight size={18} aria-hidden="true"/></Link>}
          {businessStandalone && businessFormat==='basic' && !businessView && <button type="button" onClick={requestBusinessSession} aria-expanded={businessContactOpen} aria-controls={businessContactOpen?'business-contact-options':undefined} data-business-book-consultation>{formatRequest}<ArrowRight size={18} aria-hidden="true"/></button>}
          {businessStandalone && businessFormat!=='basic' && <Link href={'/'+selected+'/services/business-consulting#business-offers'} prefetch={false} data-business-book-consultation aria-label={formatRequest || {en:'Book a Consultation',ru:'Записаться на консультацию',es:'Reservar una consulta'}[selected]}>{formatRequest || {en:'Book a Consultation',ru:'Записаться',es:'Reservar consulta'}[selected]}<ArrowRight size={18} aria-hidden="true"/></Link>}
          {businessStandalone && businessFormat==='basic' && !businessSummary && <a href={businessReportPdf(selected)} hrefLang={selected==='ru'?'ru':'en'} download data-business-details data-business-report-pdf>{{en:'Download PDF',ru:'Скачать PDF',es:'Descargar PDF (EN)'}[selected]}</a>}
          {!businessFormat && <a href={businessReportPdf(selected)} hrefLang={selected==='ru'?'ru':'en'} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" data-business-details data-business-report-pdf aria-label={b.details}>{businessStandalone && selected==='es'?'PDF (EN)':b.details}</a>}
        </div>
      </header>
      {businessOverview}
      {businessSupplement}
      {!businessSummary && (!businessFormat || businessFormat==='basic') && <>
      {!businessFormat && <><h2 className={styles.businessHeading}>{b.question}</h2>
      <div className={styles.businessTopics}>{b.topics.map(([title,detail],index)=>
        <button key={index} type="button" className={styles.businessTopic} data-business-topic={index} aria-pressed={businessStage===businessTopicSessions[index]} onClick={()=>openBusinessStage(businessTopicSessions[index])}>
          <span className={styles.businessPhoto} data-business-photo={index} aria-hidden="true"/>
          <span className={styles.businessTopicCopy}><strong>{title}</strong><small>{detail}</small></span>
          <ArrowRight size={16} aria-hidden="true"/>
        </button>
      )}</div></>}
      <h2 className={styles.businessHeading} id={businessStandalone?"business-session-list":undefined}>{b.program}</h2>
      <p className={styles.businessHint}>{b.hint}</p>
      <div className={styles.businessSessions}>{b.sessions.map(([title,detail,practices],index)=>{
        const Icon=businessIcons[index], expanded=businessStage===index
        const overview=businessStandalone?consultingSessions[index]:null
        return <div key={index} className={styles.businessSessionGroup}>
          {(index===0||index===4)&&<h3 className={styles.businessPhase}>{(businessStandalone?consultingLabels.phases:bp.phases)[index===0?0:1]}</h3>}
          <article className={styles.businessSession} data-business-session={index} id={'business-session-'+index}>
          <button type="button" className={styles.businessStep} aria-expanded={expanded} aria-controls={'business-content-'+index} onClick={()=>openBusinessStage(expanded?null:index)}>
            <span className={styles.businessNumber}>{index+1}</span><Icon size={23} aria-hidden="true"/>
            <span className={styles.businessStepCopy}><strong>{overview?.title||title}</strong><small>{overview?.short||detail}</small></span><ChevronDown size={19} aria-hidden="true"/>
          </button>
          <div className={styles.businessInstruction} id={'business-content-'+index} hidden={!expanded}>
            {expanded&&<div className={styles.businessSessionScreen} data-business-session-screen={index+1}>
              {overview?<>
                <p className={styles.businessEssence} data-business-session-essence={index+1}><strong>{consultingLabels.essence}.</strong> {overview.essence}</p>
                <a href={'#business-day-detail-'+(index+1)} data-business-session-more={index+1}>{consultingLabels.more}<ArrowRight size={18} aria-hidden="true"/></a>
                {index===3&&<Link href={'/'+selected+'/business/session-04'} prefetch={false} data-business-session-landing-link="04">{{ru:'Подробная программа и результаты',en:'Full session program & outcomes',es:'Programa completo y resultados'}[selected]}<ArrowRight size={18} aria-hidden="true"/></Link>}
              </>:<>
              {bp.previewLanguage&&<p>{bp.previewLanguage}</p>}
              <Image src={businessSessionScreenshot(selected,index+1)} alt={bp.preview+' '+(index+1)+': '+title} width={780} height={1387} unoptimized loading="lazy"/>
              <div className={styles.businessScreenText}>{practices.map(([name,description])=><p key={name}><strong>{name}.</strong> {description}</p>)}</div>
              <button type="button" className={styles.businessSessionBook} onClick={requestBusinessSession}>{b.next}<ArrowRight size={18} aria-hidden="true"/></button>
              </>}
            </div>}
          </div>
        </article></div>
      })}</div>
      {businessStandalone&&<section className={styles.businessDetailJourney} aria-label={consultingLabels.heading} data-business-detail-journey>
        <h2 className={styles.businessHeading}>{slideLabels.heading}</h2>
        {consultingSessions.map((session,index)=>{
          const Icon=businessIcons[index]
          const [focus,decisions,actions,outcome]=BUSINESS_SLIDE_COPY[selected][index]
          const number=index+1
          return <article key={index} id={'business-day-detail-'+number} className={styles.businessDetailScreen} data-business-day-detail={number} aria-labelledby={'business-day-title-'+number}>
            <header className={styles.businessDetailHero} data-business-detail-hero={number}>
              <Image src={'/images/holistic-house/'+BUSINESS_SLIDE_PHOTOS[index]} alt="" fill unoptimized loading="lazy" sizes="(max-width: 700px) 100vw, 650px" className={styles.businessDetailPhoto}/>
              <div className={styles.businessDetailHeroCopy}>
                <span className={styles.businessDetailKicker}>{consultingLabels.session} {String(number).padStart(2,'0')} / 08</span>
                <h3 id={'business-day-title-'+number}>{session.title}</h3>
                <span className={styles.businessDetailPhase}>{consultingLabels.phases[index<4?0:1]}</span>
              </div>
              <Icon size={27} aria-hidden="true" className={styles.businessDetailHeroIcon}/>
            </header>
            {(index===3||index===7)&&<p className={styles.businessCheckpoint}>{consultingLabels.checkpoint[index===3?0:1]}</p>}
            {index===3&&<Link href={'/'+selected+'/business/session-04'} prefetch={false} className={styles.businessSessionBook} data-business-session-landing-link="04">{{ru:'Подробная программа и результаты',en:'Full session program & outcomes',es:'Programa completo y resultados'}[selected]}<ArrowRight size={18} aria-hidden="true"/></Link>}
            <section className={styles.businessDetailBlock} data-business-day-block="focus">
              <span className={styles.businessDetailIcon}><Target aria-hidden="true"/></span>
              <div className={styles.businessDetailText}><h4>{consultingLabels.focus}</h4><p>{focus}</p></div>
            </section>
            <section className={styles.businessDetailBlock} data-business-day-block="decisions">
              <span className={styles.businessDetailIcon}><BarChart3 aria-hidden="true"/></span>
              <div className={styles.businessDetailText}><h4>{consultingLabels.decisions}</h4><p>{decisions}</p></div>
            </section>
            <section className={styles.businessDetailBlock} data-business-day-block="week">
              <span className={styles.businessDetailIcon}><CalendarCheck aria-hidden="true"/></span>
              <div className={styles.businessDetailText}><h4>{slideLabels.weekly}</h4><ul>{actions.map(action=><li key={action}><CheckCircle2 size={17} aria-hidden="true"/><span>{action}</span></li>)}</ul></div>
              <div className={styles.businessDetailOutcome} data-business-day-outcome><strong>{slideLabels.outcome}</strong><p>{outcome}</p></div>
            </section>
            <div className={styles.businessDetailDocument}>
              <span className={styles.businessDetailIcon}><FileText aria-hidden="true"/></span>
              <div><strong>{consultingLabels.document}</strong><span>{session.document}</span></div>
              <a href={businessReportPdf(selected)} hrefLang={selected==='ru'?'ru':'en'} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" data-business-session-pdf>{slideLabels.pdf}</a>
            </div>
            <nav className={styles.businessDetailNav} data-business-detail-nav aria-label={consultingLabels.session+' '+number+' / 8'}>
              <a href={index>0?'#business-day-detail-'+index:'#business-session-list'} data-business-session-prev><ArrowLeft size={16} aria-hidden="true"/>{index>0?slideLabels.previous:slideLabels.all}</a>
              <div className={styles.businessDetailProgress} aria-label={number+' / 8'}><strong>{number} / 8</strong><div aria-hidden="true">{consultingSessions.map((_,i)=><span key={i} data-current={i===index}/>)}</div></div>
              {index<7?<a href={'#business-day-detail-'+(number+1)} data-business-session-next>{slideLabels.next}<ArrowRight size={16} aria-hidden="true"/></a>:businessView?<Link href={businessBookingHref} prefetch={false} data-business-session-final>{slideLabels.request}<ArrowRight size={16} aria-hidden="true"/></Link>:<button type="button" data-business-session-final onClick={requestBusinessSession}>{slideLabels.request}<ArrowRight size={16} aria-hidden="true"/></button>}
            </nav>
          </article>
        })}
        <p className={styles.businessDetailNote}>{consultingLabels.note}</p>
      </section>}
      <ProfileProgramRequest locale={selected} program="business" open={businessContactOpen} onOpenChange={setBusinessContactOpen} request={businessFormat==='basic'?{en:'I would like more details about the 8-session business program.',ru:'Хочу узнать подробности о бизнес-программе из 8 сессий.',es:'Quiero conocer los detalles del programa empresarial de 8 sesiones.'}[selected]:bp.request} option={businessFormat?b.program+' · '+businessFormat:b.program} showTrigger={false} detailsOnly={businessFormat==='basic'}/>
      </>}
      {!businessSummary && (!businessFormat || businessFormat==='basic') && <Link href={'/' + selected + '/shamanica/business'} className={styles.profileInsight} prefetch={false}>
        <Compass size={23} aria-hidden="true"/>{b.tools}<ArrowRight size={19} aria-hidden="true"/>
      </Link>}
    </section>}
    {section === 'goals' && (talismanActive ? <section className={styles.resourcesTalisman} data-resources-talisman-panel>
      {artifactContent}
      {!artifactVideoMode&&<details open={initialResource==='talismans'} id="artifact-talismans"><summary>{ENERGY_CORRECTION_COPY[selected].title}</summary>
      <header><Sparkles size={28} aria-hidden="true"/><h1 id="resources-talisman-title">{ENERGY_CORRECTION_COPY[selected].title}</h1><p>{ENERGY_CORRECTION_COPY[selected].intro}</p><ProfileProgramRequest locale={selected} program="goal" option={ENERGY_CORRECTION_COPY[selected].title} detailsOnly/></header>
      <section className={styles.expressOverview} data-resources-reiki aria-labelledby="resources-reiki-title">
        <h2 id="resources-reiki-title">{ENERGY_CORRECTION_COPY[selected].reiki}</h2>
        <p>{ENERGY_CORRECTION_COPY[selected].reikiIntro}</p>
        <Link className={styles.profileInsight} href={'/'+selected+'/services/remote-energy-support'} prefetch={false} data-resources-reiki-book><Sparkles size={23} aria-hidden="true"/>{ENERGY_CORRECTION_COPY[selected].book}<ArrowRight size={19} aria-hidden="true"/></Link>
        <Link className={styles.profileInsight} href={reikiLandingPath(selected)} prefetch={false} data-resources-reiki-learn><BookOpen size={23} aria-hidden="true"/>{ENERGY_CORRECTION_COPY[selected].learn}<ArrowRight size={19} aria-hidden="true"/></Link>
      </section>
      <AuthorApproachIntro approach="talisman" locale={selected}/>
      <Link className={styles.profileInsight} href={'/'+selected+'/business?tab=personal-goal&tradition=talisman'} prefetch={false} data-goal-talisman-program><Gem size={23} aria-hidden="true"/>{{en:'Talismans for your personal goal',ru:'Талисманы для вашей личной цели',es:'Talismanes para tu meta personal'}[selected]}<ArrowRight size={19} aria-hidden="true"/></Link>
      <h2>{TALISMAN_COPY[selected].title}</h2><p>{TALISMAN_COPY[selected].intro}</p>
      <ResourcesTalismanCatalog locale={selected}/>
      </details>}
    </section> : <ProfileGoalConsole key={resourcesMenu?goalFormat+'-'+alchemyTrack+'-'+templeTradition:undefined} locale={selected} root={root} accountId={accountId}
      approachHero={approach} presentation={presentation}
      supportFormat={goalFormatsActive?(loveActive?'love':goalFormat):null}
      supportLabel={loveActive?customHero[0]:customHero?RESOURCE_TABS.find(item=>item.id===goalFormat).title[selected]:alchemyActive?RESOURCE_TABS.find(item=>item.id==='advanced').title[selected]+' · '+chosenAlchemy.title[selected]:goalFormatsActive?currentFormat.title[selected]:null}
      supportContext={personalGoalStandalone?"consulting":"support"}
      goalTradition={goalTradition}
      supportTitle={customHero?customHero[0]:alchemyActive?chosenAlchemy.heading[selected]:goalFormatsActive && goalFormat!=='basic'?(goalFormat==='pro'?(chosenTradition.title?.[selected]||TEMPLE_MYSTERIES[selected].title):currentFormat.title[selected]):null}
      supportRequest={customHero?{en:'I would like to learn more about '+customHero[0]+'.',ru:'Хочу узнать подробности: '+customHero[0]+'.',es:'Quisiera conocer más sobre '+customHero[0]+'.'}[selected]:goalFormatsActive && goalFormat==='pro'?TEMPLE_MYSTERIES[selected].request+(chosenTradition.title?' '+chosenTradition.title[selected]+'.':''):undefined}
      supportIntro={customHero?customHero[1]:alchemyActive?chosenAlchemy.intro[selected]:goalFormatsActive && goalFormat!=='basic'?(goalFormat==='pro'&&chosenTradition.description?chosenTradition.description[selected]:currentFormat[selected][1]):null}
      formatCards={!resourcesMenu && goalFormatsActive && !(goalFormat==='pro' && chosenTradition.id==='overview')?<GoalFormatCards locale={selected} format={goalFormat} onChange={openGoalFormatDetails} formats={visibleGoalFormats}/>:null}
      supportSlides={!goalFormatsActive?null:dreamsActive?<ImageryTherapySlides locale={selected}/>:loveActive?<Link className={styles.profileInsight} href={'/'+selected+'/services/systemic-constellations'} prefetch={false} data-love-constellations-method><Heart size={23} aria-hidden="true"/>{{en:'Explore systemic constellations',ru:'Подробнее о системных расстановках',es:'Explorar las constelaciones sistémicas'}[selected]}<ArrowRight size={19} aria-hidden="true"/></Link>:goalFormat==='basic'?<>
        <ExpressProgramOverview locale={selected} copy={c} onlyPart="diagnostics"/>
        <ClarityStartLink locale={selected} className={styles.clarityPersonal}>
          <span className={styles.clarityGuidancePhoto} aria-hidden="true"/><span><strong>{coachCourseTitle('clarity',selected)}</strong><small>{c.personalHint}</small></span><span className={styles.clarityPlanButton}>{c.planButton}<ArrowRight size={18} aria-hidden="true"/></span>
        </ClarityStartLink>
      </>:goalFormat==='advanced'?<>
        <PotentialProgram locale={selected} track={alchemyActive&&alchemyTrack!=='about'?alchemyTrack:undefined}/>
        {(!alchemyActive || ['wu-xing','personality'].includes(alchemyTrack)) && <details key={alchemyActive?alchemyTrack:'all'} ref={therapyCatalogueDetails} data-support-individual-therapy className={styles.expressOverview}
          data-therapy-catalogue-state={therapyCatalogue?(AlchemyHomeopathySlides?'ready':'unavailable'):therapyCatalogueRequested?'loading':'idle'}
          onToggle={event=>{if(event.currentTarget.open&&(!alchemyActive||alchemyTrack==='wu-xing'))setTherapyCatalogueRequested(true)}}>
          <summary className={styles.expressLink}>{alchemyActive?(alchemyTrack==='wu-xing'?{en:'Individual homeopathy services',ru:'Индивидуальные услуги гомеопатии',es:'Servicios individuales de homeopatía'}:{en:'Guided imagery psychotherapy',ru:'Образная психотерапия',es:'Psicoterapia con imágenes guiadas'})[selected]:potentialProgramCopy[selected].extra}</summary>
          {(!alchemyActive || alchemyTrack==='wu-xing') && (therapyCatalogue?<>
            {AlchemyHomeopathySlides && <AlchemyHomeopathySlides locale={selected}/>}
            <ExpressProgramOverview locale={selected} copy={c} onlyPart="homeopathy"/>
            <Link className={styles.profileInsight} href={'/'+selected+'/services/psychohomeopathy'} prefetch={false}><Leaf size={23} aria-hidden="true"/>{{en:'Explore psycho-homeopathy consultation',ru:'Консультация по психогомеопатии',es:'Consulta de psico-homeopatía'}[selected]}<ArrowRight size={19} aria-hidden="true"/></Link>
          </>:<>
            <p role="status">{{en:'Loading the service catalogue…',ru:'Загружаем каталог услуг…',es:'Cargando el catálogo de servicios…'}[selected]}</p>
            <noscript><a href={'/'+selected+'/services/alchemy-of-soul'}>{{en:'Explore Soul Alchemy',ru:'Подробнее об Алхимии души',es:'Explorar Alquimia del alma'}[selected]}</a></noscript>
          </>)}
          {(!alchemyActive || alchemyTrack==='personality') && <ImageryTherapySlides locale={selected}/>}
        </details>}
      </>:<>
        <TempleMysteriesLanding locale={selected} tradition={chosenTradition.id}/>
      </>}>
      <ProfileSpaceFocus locale={selected} root={root} accountId={accountId} />
    </ProfileGoalConsole>)}
    {section === 'clarity' && <section className={styles.clarity} aria-label={c.tab} data-profile-clarity-support>
      <header className={styles.clarityHero}>
        <p className={styles.eyebrow}><Sparkles size={17} aria-hidden="true"/>{c.start}</p>
        <h1>{c.tab}</h1><p>{c.intro}</p>
        <ProfileProgramRequest locale={selected} program="clarity"/>
      </header>
      <h2 className={styles.clarityHeading}>{c.question}</h2>
      <div className={styles.clarityNeeds}>{c.needs.map(([title,detail],index)=>{
        const Icon=needs[index]
        return <button key={title} type="button" className={styles.clarityNeed} data-clarity-need={index}
          aria-pressed={selectedNeed===index} onClick={()=>openStage([2,1,1,0][index],index)}>
          <span className={styles.clarityNeedPhoto} data-need-photo={index} aria-hidden="true"/><span className={styles.clarityNeedCopy}><strong><Icon size={19} aria-hidden="true"/>{title}</strong><small>{detail}</small></span><ArrowRight size={17} aria-hidden="true"/>
        </button>
      })}</div>
      <h2 className={styles.clarityHeading}>{c.program}</h2><p className={styles.clarityProgramHint}>{c.programHint}</p>
      <div className={styles.clarityStages}>{c.stages.map(([title,detail],index)=>{
        const Icon=stageIcons[index]
        const expanded=openedStage===index
        return <article key={index} className={styles.clarityStage} data-clarity-stage={index} id={'clarity-stage-'+index}>
          <button className={styles.clarityStep} type="button" aria-expanded={expanded} aria-controls={'clarity-tools-'+index} onClick={()=>openStage(expanded?null:index)}>
            <span className={styles.clarityStagePhoto} data-stage-photo={index} aria-hidden="true"><b>{index+1}</b></span><span className={styles.clarityStageCopy}><strong><Icon size={22} aria-hidden="true"/>{title}</strong><small>{detail}</small></span><ArrowRight size={19} aria-hidden="true"/>
          </button>
          <div className={styles.clarityTools} id={'clarity-tools-'+index} hidden={!expanded}>
            <a href={'#express-'+EXPRESS_PARTS[selected].items[index].key}>{EXPRESS_PARTS[selected].details}<ArrowRight size={17} aria-hidden="true"/></a>
            {stages[index].map((tool)=>tool.action ?
              <Link key={tool.title} href={root+'/daybook?start=vector'} prefetch={false}>{tool.title}<ArrowRight size={17} aria-hidden="true"/></Link> :
              <Link key={tool.title} href={tool.href} prefetch={false} data-goal-diagnostic={tool.id}>{tool.title}<ArrowRight size={17} aria-hidden="true"/></Link>)}
          </div>
        </article>
      })}</div>
      <ClarityStartLink locale={selected} className={styles.clarityPersonal}>
        <span className={styles.clarityGuidancePhoto} aria-hidden="true"/><span><strong>{coachCourseTitle('clarity',selected)}</strong><small>{c.personalHint}</small></span><span className={styles.clarityPlanButton}>{c.planButton}<ArrowRight size={18} aria-hidden="true"/></span>
      </ClarityStartLink>
      <ExpressProgramOverview locale={selected} copy={c}/>
      {!embeddedSection && <ReikiProfileCourseCard locale={selected} />}
      <p className={styles.clarityNotice}>{c.notice}</p>
      {!embeddedSection && !homeDiscovery && <details className={styles.clarityAccount}><summary>{c.account}<ChevronDown size={20} aria-hidden="true"/></summary>
      <Link href={profile} className={styles.profileInsight} prefetch={false}>
        <UserRound size={23} aria-hidden="true"/>{t.insights}<ArrowRight size={19} aria-hidden="true"/>
      </Link>
      <Link href={root+'/portrait?space=reports'} className={styles.profileInsight} prefetch={false}>
        <Brain size={23} aria-hidden="true"/>{t.reports}<ArrowRight size={19} aria-hidden="true"/>
      </Link>

    <div className={styles.cards} data-profile-space-cards>
      {cards.map(({ id, icon: Icon, href, title, detail }) =>
        <Link key={id} className={styles.card} href={href} prefetch={false}
          data-profile-space-card={id} aria-label={title + '. ' + detail}>
          <span className={styles.photo} data-profile-photo={id} aria-hidden="true" />
          <span className={styles.cardBody}>
            <span className={styles.cardIcon} aria-hidden="true"><Icon size={21}/></span>
            <strong>{title}</strong>
            {id === 'reports' && Number.isInteger(resultCount) && resultCount > 0
              && <span className={styles.count} aria-label={resultCount + ' ' + t.completed}>{resultCount}</span>}
            <small>{detail}</small>
          </span>
          <ArrowRight className={styles.cardArrow} size={18} aria-hidden="true"/>
        </Link>
      )}
    </div>
    <nav className={styles.account} aria-label={t.label}>
      <Link href={'/' + selected + '/my-page'} prefetch={false} data-profile-my-page>
        <UserRound size={23} aria-hidden="true"/>
        <span><strong>{t.page}</strong><small>{t.pageDetail}</small></span>
      </Link>
      <Link href={root + '/settings'} prefetch={false} data-profile-settings-link>
        <Settings2 size={23} aria-hidden="true"/>
        <span><strong>{t.settings}</strong><small>{t.settingsDetail}</small></span>
      </Link>
    </nav>
    <Link className={styles.profileInsight} href={'/' + selected + '/practice'} prefetch={false} data-profile-space-work><UserRound size={23} aria-hidden="true" />{t.work}<ArrowRight size={19} aria-hidden="true" /></Link>
      </details>}
    </section>}
    {section === 'business' && !supportLanding && <Link href={root+'/daybook/business'} className={styles.profileInsight} prefetch={false} data-business-daybook-link>
      <BriefcaseBusiness size={23} aria-hidden="true"/>{{en:'Open Business Daybook',ru:'Открыть бизнес-дайбук',es:'Abrir diario empresarial'}[selected]}<ArrowRight size={19} aria-hidden="true"/>
    </Link>}
    {!embeddedSection && !homeDiscovery && <Link href={'/' + selected + '/holistic-support/mandala'} prefetch={false} className={styles.myVideoCard} data-profile-my-video>
      <span className={styles.myVideoIcon}><Film size={25} strokeWidth={1.8} aria-hidden="true"/></span>
      <span className={styles.myVideoCopy}><strong>MyVideo</strong><small>{videoHint}</small></span>
      <ArrowRight size={20} aria-hidden="true"/>
    </Link>}
  </div>
}

// Public standalone Business entry: keep the embedded mode internal to this JS component.
/** @param {{locale?: string, businessFormat?: 'basic'|'advanced'|'pro'|null, formatTitle?: string|null, formatIntro?: string|null, formatRequest?: string|null, businessOverview?: import('react').ReactNode, businessSupplement?: import('react').ReactNode, businessView?: 'summary'|'details'|null}} props */
export function StandaloneBusinessProgram({locale = "en",businessFormat=null,formatTitle=null,formatIntro=null,formatRequest=null,businessOverview=null,businessSupplement=null,businessView=null}) {
  return <ProfileSpaceDashboard locale={locale} root={"/"+(locale==="es"?"en":locale)+"/app"} embeddedSection="business" homeDiscovery={true} businessStandalone={true} businessFormat={businessFormat} formatTitle={formatTitle} formatIntro={formatIntro} formatRequest={formatRequest} businessOverview={businessOverview} businessSupplement={businessSupplement} businessView={businessView} />
}

/** The original My Goal landing, without the unrelated Support tabs. */
export function StandalonePersonalGoalProgram({locale = "en", goalTradition = "about"}) {
  return <ProfileSpaceDashboard locale={locale} root={"/"+(locale==="es"?"en":locale)+"/app"} homeDiscovery={true} supportLanding={true} personalGoalStandalone={true} goalTradition={goalTradition}/>;
}
