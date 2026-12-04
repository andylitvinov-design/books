import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BarChart3, BriefcaseBusiness, Star } from "lucide-react";
import { StandaloneBusinessProgram } from "@/components/app/profile-space-dashboard";
import { BusinessArtifactSlides } from "@/components/business-artifact-slides";
import { archivedTestimonialPosterFor, testimonialVideos } from "@/components/personal-testimonials";
import { SiteVideoPlayer } from "@/components/site-video-player";
import { PublicSiteHeader } from "@/components/public-site-header";
import { SupportBrandBar } from "@/components/services-assist-quiz";
import supportStyles from "@/components/services-assist-quiz.module.css";
import { publicLocales, type PublicLocale } from "@/lib/public-locales";
import { metadataBaseFor } from "@/data/site-metadata";
import styles from "./page.module.css";

const copy = {
  en: { title: "Business Support", consulting: "Consulting", extra: "Extra Support", extraLead: "Additional tools and practical support for your business." },
  ru: { title: "Поддержка бизнеса", consulting: "Консалтинг", extra: "Доп. поддержка", extraLead: "Дополнительные инструменты и форматы поддержки вашего бизнеса." },
  es: { title: "Apoyo empresarial", consulting: "Consultoría", extra: "Apoyo adicional", extraLead: "Herramientas adicionales y apoyo práctico para tu negocio." },
} as const;
const formats = [
  {id:"basic", title:"Basic", Icon:BriefcaseBusiness, tab:"consulting", query:"", image:"support-business-choice-photos-hd.webp",
    en:["8-session business program","Structure your direction, priorities and action plan."],ru:["8 сессий бизнес-программы","Направление, приоритеты и план действий."],es:["Programa empresarial de 8 sesiones","Define tu rumbo, prioridades y plan de acción."]},
  {id:"advanced", title:"Pro", Icon:BarChart3, tab:"advanced", query:"?tab=advanced", image:"distance-homeopathy.webp",
    en:["Psycho-homeopathy for business","Explore internal barriers, confidence and leadership goals in a personal consultation."],ru:["Психогомеопатия для бизнеса","Исследование внутренних стопоров, уверенности и лидерских качеств на личной консультации."],es:["Psicohomeopatía para empresas","Explora los bloqueos internos, la confianza y el liderazgo en una consulta personal."]},
  {id:"pro", title:"Extra", Icon:Star, tab:"extra-support", query:"?tab=extra-support", image:"tao-fu-balance.webp",
    en:["Artifacts for business","Four traditions for growth, goals, obstacles and business connections."],ru:["Артефакты для бизнеса","Четыре традиции: развитие, цели, препятствия и деловые связи."],es:["Artefactos para negocios","Cuatro tradiciones: crecimiento, objetivos, obstáculos y contactos comerciales."]},
] as const;
type BusinessFormat = typeof formats[number]["id"];
const formatCopy = {
  en:{title:"Business Growth Program",intro:"Choose the level of support for your business goals.",choose:"Choose your format",request:"Request Details"},
  ru:{title:"Программа развития бизнеса",intro:"Выберите уровень поддержки для ваших бизнес-целей.",choose:"Выберите формат",request:"Запросить детали"},
  es:{title:"Programa de crecimiento empresarial",intro:"Elige el nivel de apoyo para tus objetivos empresariales.",choose:"Elige tu formato",request:"Solicitar detalles"},
} as const;

function BusinessFormatOverview({locale,format}: {locale:PublicLocale;format:BusinessFormat}) {
  const t=formatCopy[locale], href="/"+locale+"/business";
  return <section className={styles.formatOverview} data-business-format-overview aria-label={t.choose}>
    <h2>{t.choose}</h2>
    <div className={styles.formatCards}>
      {formats.map(item=><Link key={item.id} href={href+item.query} prefetch={false} data-business-format-card={item.id} aria-current={format===item.id?"page":undefined} className={styles.formatCard}>
        <span className={styles.formatPhoto} data-business-format-art={item.id} style={{backgroundImage:"url(/images/holistic-house/"+item.image+")"}} aria-hidden="true"/>
        <span className={styles.formatCopy}><strong>{item.title}</strong><b>{item[locale][0]}</b><small>{item[locale][1]}</small></span>
        <ArrowRight size={21} aria-hidden="true"/>
      </Link>)}
    </div>
  </section>;
}

const proPhotos = ["/academy/reiki-yggdrasil/source/eastern-tradition.png","distance-homeopathy.webp","support-therapy-cabinet-hd.webp","course-focus-mountain-boy.webp","course-focus-mountain-boy.webp","my-page-mountain-sunrise.webp","my-page-mountain-sunrise.webp","course-focus-mountain-boy.webp","my-page-mountain-sunrise.webp","support-therapy-cabinet-hd.webp","support-business-choice-photos-hd.webp","support-business-choice-photos-hd.webp","course-focus-mountain-boy.webp","my-page-mountain-sunrise.webp","distance-homeopathy.webp","my-page-mountain-sunrise.webp"] as const;
const proTracks = ["wu-xing","wu-xing","personality","personality","goal","goal","goal","goal","leadership","leadership","leadership","leadership","realization","realization","realization","realization"] as const;
const businessProCopy = {
  "ru": {
    "title": "От внутренних ресурсов — к лидерству и цели",
    "intro": "16 индивидуальных сессий · 2 части по 8 встреч. Дао / У-Син, психогомеопатия личности и цели, развитие лидерских качеств.",
    "heading": "Персональная программа Business Pro",
    "parts": [
      "PRO I · Внутренние ресурсы, лидерский потенциал и достижение цели",
      "PRO II · Реализация лидерского потенциала в бизнесе"
    ],
    "tracks": {
      "wu-xing": "Гомеопатия У-Син",
      "personality": "Психогомеопатия личности",
      "goal": "Психогомеопатия цели · Лидерский потенциал",
      "leadership": "Лидерство на практике",
      "realization": "Реализация и масштабирование"
    },
    "session": "Сессия",
    "outcome": "Результат сессии",
    "note": "У-Син применяется как символическая модель, а не медицинская диагностика. Гомеопатия — дополнительный подход: надёжных доказательств эффективности для лечения заболеваний, тревоги, фобий или ускорения достижения целей нет. Она не заменяет медицинскую или психологическую помощь. Результаты сессий — планируемые практические шаги, не обещание улучшения здоровья или бизнес-показателей.",
    "wuXingCta": "Получить бесплатный профиль У-Син",
    "cta": "Подробнее о психогомеопатии",
    "slides": [
      [
        "У-Син — карта ресурсов тела",
        "Исследуем сон, утомляемость, телесное напряжение и нагрузку через авторские уровни Дао и пять стихий: Дерево, Огонь, Земля, Металл, Вода. Это символический профиль, не медицинская диагностика.",
        "Исходная карта самочувствия и приоритетов восстановления."
      ],
      [
        "У-Син — восстановление и гармонизация",
        "Обсуждаем режим восстановления, баланс нагрузок и отдыха, индивидуальный подбор средств в авторском подходе, объединяющем модель У-Син и гомеопатическую традицию. При необходимости рекомендуем медицинскую оценку симптомов.",
        "Персональный план заботы о ресурсах тела."
      ],
      [
        "Психогомеопатия личности — симптомы и напряжение",
        "Исследуем эмоциональные реакции, стресс, внутренние конфликты и телесные ощущения. Обсуждаем индивидуальную психогомеопатическую консультацию как дополнительный подход.",
        "Карта симптомов, триггеров и способов саморегуляции."
      ],
      [
        "Страхи, фобии и внутренние запреты",
        "Выявляем ситуации, в которых страх и сомнения ограничивают действия. Связываем их с конкретной целью и определяем подходящие шаги психологической поддержки; при фобиях рекомендуем доказательную помощь.",
        "Один приоритетный барьер и безопасный первый шаг."
      ],
      [
        "Психогомеопатия цели — внутренние стопоры",
        "Выбираем конкретную цель и исследуем внутреннее сопротивление: избегание, противоречивые мотивы, страх неудачи и успеха. Обсуждаем индивидуальный подбор гомеопатических средств как дополнительный подход к работе над поведением.",
        "Карта препятствий и приоритетная задача личностной работы."
      ],
      [
        "Воля, уверенность и решительность",
        "Исследуем, что мешает самостоятельно принимать решения и переходить от намерений к действиям. Определяем качества, которые хотим развивать, и обсуждаем их в рамках психогомеопатической консультации.",
        "Конкретное решение, критерии выбора и первый шаг."
      ],
      [
        "Активизация лидерского потенциала",
        "Исследуем инициативность, личную силу, ответственность, самовыражение и способность вести за собой. Обсуждаем индивидуальную психогомеопатическую поддержку как дополнительный подход и выбираем практику развития лидерских качеств.",
        "Профиль лидерских качеств и одно действие из лидерской позиции."
      ],
      [
        "Достижение цели — мобилизация потенциала",
        "Связываем выбранную цель, ресурсы тела, эмоциональные реакции и лидерские качества в единую картину. Определяем оставшиеся препятствия, обсуждаем наблюдения по индивидуальному подбору средств и формируем измеримый план продвижения.",
        "Персональный план достижения цели на 30 дней и показатели прогресса."
      ],
      [
        "Лидерство в реальной бизнес-ситуации",
        "Применяем сформированную лидерскую позицию к одной реальной ситуации с командой или партнёрами. Разбираем ответственность, ожидания и способы действия.",
        "Конкретный сценарий лидерского действия в бизнесе."
      ],
      [
        "Проявленность, голос и влияние",
        "Работаем над ясным самовыражением, презентацией идей и обратной связью. Репетируем важный разговор.",
        "Подготовленная презентация или сценарий разговора."
      ],
      [
        "Переговоры и личные границы",
        "Исследуем реакции на давление, отказ и конфликт. Отрабатываем уважительное отстаивание интересов и границ.",
        "Стратегия одной предстоящей трудной встречи."
      ],
      [
        "Доверие, команда и делегирование",
        "Разбираем привычку контролировать всё самостоятельно. Выбираем задачи для передачи и способы согласовать ожидания.",
        "Один эксперимент с делегированием."
      ],
      [
        "Стратегический фокус и приоритеты",
        "Отделяем ключевую цель от конкурирующих задач. Формируем критерии приоритизации и календарь защищённого внимания.",
        "Три приоритета и список задач, от которых стоит отказаться."
      ],
      [
        "Смелость перемен и неопределённость",
        "Исследуем отношение к риску и переменам. Разрабатываем проверяемую гипотезу и небольшой эксперимент с ограниченным риском.",
        "Эксперимент с критериями успеха и пределом риска."
      ],
      [
        "Устойчивая результативность",
        "Анализируем нагрузку руководителя и признаки перегрузки. Выстраиваем рабочие привычки, обратную связь и паузы для восстановления.",
        "Рабочий ритм и правила раннего реагирования на перегрузку."
      ],
      [
        "Реализация потенциала — личная стратегия",
        "Сравниваем исходные цели с достигнутыми действиями, уточняем следующую ступень развития и закрепляем практические обязательства.",
        "Персональная дорожная карта на 90 дней."
      ]
    ]
  },
  "en": {
    "title": "From inner resources to leadership and goals",
    "intro": "16 individual sessions · two parts of eight meetings. Dao / Wu Xing, personality- and goal-focused psycho-homeopathy, and leadership development.",
    "heading": "Your personal Business Pro program",
    "parts": [
      "PRO I · Inner resources, leadership potential and goal attainment",
      "PRO II · Applying leadership potential in business"
    ],
    "tracks": {
      "wu-xing": "Wu Xing homeopathy",
      "personality": "Personality psycho-homeopathy",
      "goal": "Goal-focused psycho-homeopathy · Leadership potential",
      "leadership": "Leadership in practice",
      "realization": "Realization and scaling"
    },
    "session": "Session",
    "outcome": "Session deliverable",
    "note": "Wu Xing is used as a symbolic framework, not medical diagnosis. Homeopathy is complementary: reliable evidence does not establish that it treats disease, anxiety or phobias, or accelerates goal attainment. It does not replace medical or psychological care. Session deliverables are intended practical steps, not guarantees of improved health or business performance.",
    "wuXingCta": "Explore the free Wu Xing profile",
    "cta": "Explore psycho-homeopathy",
    "slides": [
      [
        "Wu Xing — body resource profile",
        "Explore sleep, fatigue, physical tension and workload through the author's Dao levels and five phases: Wood, Fire, Earth, Metal and Water. This is a symbolic profile, not medical diagnosis.",
        "Baseline wellbeing map and recovery priorities."
      ],
      [
        "Wu Xing — recovery and balance",
        "Discuss restorative routines, rest and workload, and individual remedy selection in the author's approach combining the Wu Xing framework with homeopathic tradition. Seek medical assessment for symptoms when appropriate.",
        "Personal plan for caring for bodily resources."
      ],
      [
        "Personality psycho-homeopathy — symptoms and tension",
        "Explore emotional reactions, stress, inner conflict and physical sensations. Discuss an individual psycho-homeopathy consultation as a complementary approach.",
        "Map of symptoms, triggers and self-regulation strategies."
      ],
      [
        "Fears, phobias and inner prohibitions",
        "Identify situations where fear and doubt restrict action. Connect them with a specific goal and appropriate psychological support; recommend evidence-based care for phobias.",
        "One priority barrier and a safe first step."
      ],
      [
        "Goal-focused psycho-homeopathy — inner barriers",
        "Choose a specific goal and explore internal resistance: avoidance, conflicting motives, fear of failure and success. Discuss individual homeopathic remedy selection as a complementary approach to behavioral work.",
        "Obstacle map and a priority personal development task."
      ],
      [
        "Will, confidence and decisiveness",
        "Explore what prevents independent decisions and turning intentions into actions. Identify qualities to develop and discuss them in the psycho-homeopathy consultation.",
        "A concrete decision, selection criteria and a first step."
      ],
      [
        "Activating leadership potential",
        "Explore initiative, personal strength, responsibility, self-expression and the ability to lead. Discuss individual psycho-homeopathic support as a complementary approach and choose a practical leadership exercise.",
        "Leadership qualities profile and one action from a leadership position."
      ],
      [
        "Goal attainment — mobilizing personal potential",
        "Connect your chosen goal, bodily resources, emotional reactions and leadership qualities. Identify remaining barriers, discuss observations from individual remedy selection and define a measurable action plan.",
        "A personal 30-day goal attainment plan and progress measures."
      ],
      [
        "Leadership in a real business situation",
        "Apply the leadership position developed in Part I to a real situation with your team or partners. Clarify responsibilities, expectations and practical actions.",
        "A concrete leadership action scenario in business."
      ],
      [
        "Presence, voice and influence",
        "Develop clear self-expression, idea presentation and feedback skills. Rehearse an important conversation.",
        "A prepared presentation or conversation plan."
      ],
      [
        "Negotiation and personal boundaries",
        "Explore reactions to pressure, rejection and conflict. Practice respectful advocacy and boundary setting.",
        "A strategy for one upcoming difficult meeting."
      ],
      [
        "Trust, teamwork and delegation",
        "Examine the habit of controlling everything yourself. Choose tasks to delegate and agree on expectations.",
        "One delegation experiment."
      ],
      [
        "Strategic focus and priorities",
        "Separate the main goal from competing demands. Set prioritization criteria and protected focus time.",
        "Three priorities and a list of tasks to stop."
      ],
      [
        "Courage through change and uncertainty",
        "Explore your relationship to risk and change. Design a testable hypothesis and a small, bounded-risk experiment.",
        "An experiment with success criteria and a risk limit."
      ],
      [
        "Sustainable performance",
        "Review leadership workload and signs of overload. Establish working habits, feedback and recovery breaks.",
        "A work rhythm and early response rules for overload."
      ],
      [
        "Realizing potential — personal strategy",
        "Review original goals against completed actions, define the next development milestone and establish practical commitments.",
        "A personal 90-day roadmap."
      ]
    ]
  },
  "es": {
    "title": "De los recursos internos al liderazgo y las metas",
    "intro": "16 sesiones individuales · dos partes de ocho encuentros. Dao / Wu Xing, psicohomeopatía de la personalidad y los objetivos, y desarrollo del liderazgo.",
    "heading": "Tu programa personal Business Pro",
    "parts": [
      "PRO I · Recursos internos, potencial de liderazgo y logro de metas",
      "PRO II · Aplicación del potencial de liderazgo en los negocios"
    ],
    "tracks": {
      "wu-xing": "Homeopatía Wu Xing",
      "personality": "Psicohomeopatía de la personalidad",
      "goal": "Psicohomeopatía orientada a objetivos · Potencial de liderazgo",
      "leadership": "Liderazgo en la práctica",
      "realization": "Realización y crecimiento"
    },
    "session": "Sesión",
    "outcome": "Resultado práctico de la sesión",
    "note": "Wu Xing se utiliza como modelo simbólico, no como diagnóstico médico. La homeopatía es complementaria: no hay pruebas fiables de que trate enfermedades, ansiedad o fobias, ni de que acelere el logro de objetivos. No sustituye la atención médica ni psicológica. Los resultados de sesión son pasos prácticos previstos, no garantías de mejoras de salud o empresariales.",
    "wuXingCta": "Explorar el perfil Wu Xing gratuito",
    "cta": "Conocer la psicohomeopatía",
    "slides": [
      [
        "Wu Xing — perfil de recursos corporales",
        "Explora el sueño, el cansancio, la tensión física y la carga mediante los niveles del Dao del autor y las cinco fases: Madera, Fuego, Tierra, Metal y Agua. Es un perfil simbólico, no un diagnóstico médico.",
        "Mapa inicial de bienestar y prioridades de recuperación."
      ],
      [
        "Wu Xing — recuperación y equilibrio",
        "Comenta rutinas de recuperación, descanso y carga, y la selección individual de remedios en el enfoque del autor que combina el modelo Wu Xing con la tradición homeopática. Busca evaluación médica de los síntomas cuando corresponda.",
        "Plan personal de cuidado de los recursos corporales."
      ],
      [
        "Psicohomeopatía de la personalidad — síntomas y tensión",
        "Explora reacciones emocionales, estrés, conflictos internos y sensaciones físicas. Comenta una consulta individual de psicohomeopatía como enfoque complementario.",
        "Mapa de síntomas, desencadenantes y estrategias de autorregulación."
      ],
      [
        "Miedos, fobias y prohibiciones internas",
        "Identifica situaciones en las que el miedo y las dudas limitan tus acciones. Relaciónalas con un objetivo y el apoyo psicológico adecuado; para las fobias, recomendamos atención basada en evidencia.",
        "Una barrera prioritaria y un primer paso seguro."
      ],
      [
        "Psicohomeopatía orientada a objetivos — obstáculos internos",
        "Elige un objetivo concreto y explora la resistencia interna: evitación, motivos contradictorios y miedo al fracaso o al éxito. Comenta la selección individual de remedios homeopáticos como complemento del trabajo conductual.",
        "Mapa de obstáculos y una tarea prioritaria de desarrollo personal."
      ],
      [
        "Voluntad, confianza y decisión",
        "Explora qué te impide tomar decisiones autónomas y transformar las intenciones en acciones. Identifica las cualidades a desarrollar y coméntalas en la consulta de psicohomeopatía.",
        "Una decisión concreta, criterios de elección y un primer paso."
      ],
      [
        "Activación del potencial de liderazgo",
        "Explora la iniciativa, la fortaleza personal, la responsabilidad, la expresión y la capacidad de liderar. Comenta el apoyo psicohomeopático individual como enfoque complementario y elige un ejercicio práctico de liderazgo.",
        "Perfil de cualidades de liderazgo y una acción desde una posición de liderazgo."
      ],
      [
        "Logro de metas — movilización del potencial personal",
        "Conecta tu objetivo, los recursos corporales, las reacciones emocionales y las cualidades de liderazgo. Identifica los obstáculos restantes, comenta las observaciones de la selección individual de remedios y define un plan medible.",
        "Plan personal de 30 días para avanzar hacia la meta e indicadores de progreso."
      ],
      [
        "Liderazgo en una situación empresarial real",
        "Aplica la posición de liderazgo desarrollada en la primera parte a una situación real con tu equipo o socios. Aclara responsabilidades, expectativas y acciones prácticas.",
        "Un escenario concreto de actuación de liderazgo en el negocio."
      ],
      [
        "Presencia, voz e influencia",
        "Desarrolla la expresión clara, la presentación de ideas y la capacidad de recibir comentarios. Ensaya una conversación importante.",
        "Una presentación preparada o un guion de conversación."
      ],
      [
        "Negociación y límites personales",
        "Explora tus reacciones ante la presión, el rechazo y el conflicto. Practica la defensa respetuosa de tus intereses y límites.",
        "Estrategia para una próxima reunión difícil."
      ],
      [
        "Confianza, equipo y delegación",
        "Examina el hábito de controlarlo todo. Elige tareas para delegar y acuerda expectativas.",
        "Un experimento de delegación."
      ],
      [
        "Enfoque estratégico y prioridades",
        "Distingue el objetivo principal de las demandas competidoras. Define criterios de prioridad y tiempo protegido de concentración.",
        "Tres prioridades y una lista de tareas que dejarás de hacer."
      ],
      [
        "Valentía ante el cambio y la incertidumbre",
        "Explora tu relación con el riesgo y el cambio. Diseña una hipótesis comprobable y un pequeño experimento de riesgo limitado.",
        "Un experimento con criterios de éxito y límite de riesgo."
      ],
      [
        "Rendimiento sostenible",
        "Revisa la carga de trabajo del líder y las señales de sobrecarga. Establece hábitos, retroalimentación y pausas de recuperación.",
        "Un ritmo laboral y reglas de respuesta temprana a la sobrecarga."
      ],
      [
        "Realización del potencial — estrategia personal",
        "Compara los objetivos iniciales con las acciones realizadas, define el próximo hito de desarrollo y establece compromisos prácticos.",
        "Hoja de ruta personal de 90 días."
      ]
    ]
  }
} as const;

function BusinessProLanding({locale}: {locale:PublicLocale}) {
  const t = businessProCopy[locale];
  return <section className={styles.proLanding} data-business-advanced-support data-business-pro-landing aria-label={t.heading}>
    <h2>{t.heading}</h2>
    <nav className={styles.proPartsNav} aria-label={t.heading}>
      {t.parts.map((part,index)=><a key={part} href={"#business-pro-part-"+(index+1)}>{part}<ArrowRight size={18} aria-hidden="true"/></a>)}
    </nav>
    {t.parts.map((part,partIndex)=><section className={styles.proPart} id={"business-pro-part-"+(partIndex+1)} data-business-pro-part={partIndex+1} key={part}>
      <h3 className={styles.proPartTitle}>{part}</h3>
      {t.slides.slice(partIndex*8,(partIndex+1)*8).map(([title,description,outcome],offset)=>{
        const index=partIndex*8+offset, photo=proPhotos[index], track=proTracks[index];
        return <article className={styles.proSlide} key={index} id={"business-pro-session-"+(index+1)} data-business-pro-slide={index+1} data-business-pro-track={track} data-business-pro-wu-xing={index===0?true:undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.startsWith("/")?photo:"/images/holistic-house/"+photo} alt="" loading="lazy" width={640} height={360}/>
          <div>
            <p className={styles.proSessionLabel}>{t.session} {index+1} / 16 · {t.tracks[track]}</p>
            <h4>{title}</h4><p>{description}</p>
            <p className={styles.proOutcome} data-business-pro-outcome><strong>{t.outcome}: </strong>{outcome}</p>
            {index===0 && <Link className={styles.proAction} data-business-pro-wu-xing-cta href={"/"+locale+"/services/dao-health-profile"} prefetch={false}>{t.wuXingCta}<ArrowRight size={19} aria-hidden="true"/></Link>}
          </div>
        </article>;
      })}
    </section>)}
    <p className={styles.proNote} data-business-pro-evidence>{t.note}</p>
    <Link className={styles.proAction} href={"/"+locale+"/services/psychohomeopathy"} prefetch={false}>{t.cta}<ArrowRight size={19} aria-hidden="true"/></Link>
  </section>;
}

const reviewCopy = {
  en: { title: "Video testimonials", audio: "Original English audio", note: "Individual experiences of working together; results vary." },
  ru: { title: "Видеоотзывы", audio: "Оригинальный звук на русском", note: "Личный опыт клиентов. Индивидуальные результаты могут отличаться." },
  es: { title: "Testimonios en vídeo", audio: "Audio original en inglés · títulos en español", note: "Experiencias individuales de trabajo. Los resultados pueden variar." },
} as const;

function BusinessVideoTestimonials({ locale }: { locale: PublicLocale }) {
  const t = reviewCopy[locale];
  return <section className={styles.reviews} data-business-testimonials aria-labelledby="business-testimonials-title">
    <h2 id="business-testimonials-title">{t.title}</h2>
    <p className={styles.reviewAudio}>{t.audio}</p>
    <div className={styles.reviewGrid}>
      {testimonialVideos[locale].map(video => <div key={video.id} className={styles.reviewCard} data-business-testimonial={video.id} data-audio-language={video.language}>
        <SiteVideoPlayer video={{ youtubeId: video.id, language: video.language, title: video.title }} locale={locale} compact fallbackPoster={archivedTestimonialPosterFor(video.id)} />
      </div>)}
    </div>
    <p className={styles.reviewNote}>{t.note}</p>
  </section>;
}

type Props = { params: Promise<{ locale: string }>; searchParams?: Promise<{ tab?: string | string[] }> };
function isLocale(value: string): value is PublicLocale { return value === "en" || value === "ru" || value === "es"; }
export function generateStaticParams() { return publicLocales.map(locale => ({ locale })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return { title: "Not found", robots: { index: false } };
  return { metadataBase: metadataBaseFor(), title: copy[locale].title + " · Holistic House",
    description: copy[locale].extraLead,
    alternates: { canonical: "/" + locale + "/business", languages: { en: "/en/business", ru: "/ru/business", es: "/es/business", "x-default": "/en/business" } } };
}
export default async function BusinessPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const format: BusinessFormat = query?.tab === "advanced" ? "advanced" : query?.tab === "extra-support" || query?.tab === "extra" || query?.tab === "pro" ? "pro" : "basic";
  const extra = format === "pro";
  const ft = formatCopy[locale];
  const t = copy[locale], href = "/" + locale + "/business";
  return <main className={styles.page} lang={locale} data-business-landing data-business-active-tab={format==="advanced"?"advanced":extra?"extra-support":"consulting"} data-business-format={format}>
    <PublicSiteHeader locale={locale} showAssessmentStrip={false} />
    <div className={supportStyles.root + " " + supportStyles.programRoot + " " + styles.shell}>
      <SupportBrandBar locale={locale} destination="business" extraSupport={extra} businessAdvanced={format==="advanced"} />
      <div className={supportStyles.programScreen + " " + styles.paper} data-business-program-screen>
      <nav className={styles.tabs} aria-label={ft.choose} data-business-top-tabs>
        {formats.map(({id,title,Icon,tab,query})=><Link key={id} href={href+query} data-business-tab={tab} data-business-format-tab={id} aria-current={format===id?"page":undefined} prefetch={false}><Icon size={24} aria-hidden="true"/>{title}</Link>)}
      </nav>
      <StandaloneBusinessProgram locale={locale} businessFormat={format}
        formatTitle={format==="advanced"?businessProCopy[locale].title:extra?formats[2][locale][0]:ft.title} formatIntro={format==="advanced"?businessProCopy[locale].intro:extra?formats[2][locale][1]:ft.intro} formatRequest={ft.request}
        businessOverview={format==="basic"?<BusinessFormatOverview locale={locale} format={format}/>:null}
        businessSupplement={format==="advanced"?<BusinessProLanding locale={locale}/>:extra?<section data-business-extra-support aria-label={t.extra}>
          <BusinessArtifactSlides locale={locale} />
        </section>:null}/>
      {format==="basic" && <BusinessVideoTestimonials locale={locale}/>}
      </div>
    </div>
  </main>;
}
