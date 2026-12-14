import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import styles from "./potential-program.module.css";

const proPhotos = ["/academy/reiki-yggdrasil/source/eastern-tradition.png","distance-homeopathy.webp","support-therapy-cabinet-hd.webp","course-focus-mountain-boy.webp","ideas-pine-reference.webp","reiki-practitioner-sunrise.webp","support-business-choice-photos-hd.webp","my-page-mountain-sunrise.webp"] as const;
const proTracks = ["wu-xing","wu-xing","personality","personality","goal","goal","goal","goal"] as const;
export const potentialProgramCopy = {
  "ru": {
    "title": "Активизация потенциала личности",
    "intro": "8 индивидуальных сессий: от восстановления ресурсов тела и эмоциональной устойчивости к лидерскому потенциалу и достижению цели.",
    "heading": "Программа из 8 сессий",
    "tracks": {
      "wu-xing": "Гомеопатия У-Син",
      "personality": "Психогомеопатия личности",
      "goal": "Психогомеопатия цели · Лидерский потенциал"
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
      ]
    ],
    "extra": "Отдельные услуги гомеопатии и психотерапии"
  },
  "en": {
    "title": "Personal potential activation",
    "intro": "8 individual sessions: from bodily resources and emotional stability to leadership potential and goal attainment.",
    "heading": "Your 8-session program",
    "tracks": {
      "wu-xing": "Wu Xing homeopathy",
      "personality": "Personality psycho-homeopathy",
      "goal": "Goal-focused psycho-homeopathy · Leadership potential"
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
      ]
    ],
    "extra": "Individual homeopathy and psychotherapy services"
  },
  "es": {
    "title": "Activación del potencial personal",
    "intro": "8 sesiones individuales: desde los recursos corporales y la estabilidad emocional hasta el potencial de liderazgo y el logro de metas.",
    "heading": "Tu programa de 8 sesiones",
    "tracks": {
      "wu-xing": "Homeopatía Wu Xing",
      "personality": "Psicohomeopatía de la personalidad",
      "goal": "Psicohomeopatía orientada a objetivos · Potencial de liderazgo"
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
      ]
    ],
    "extra": "Servicios individuales de homeopatía y psicoterapia"
  }
} as const;

export function PotentialProgram({locale,track}: {locale:PublicLocale;track?:typeof proTracks[number]}) {
  const t = potentialProgramCopy[locale];
  const visibleSlides = t.slides.map((slide,index)=>({slide,index})).filter(({index})=>!track||proTracks[index]===track);
  const heading = track ? t.tracks[track] : t.heading;
  return <section className={styles.proLanding} data-potential-program data-business-advanced-support data-business-pro-landing aria-label={heading}>
    <h2>{heading}</h2>
    <nav className={styles.sessionNav} aria-label={heading}>
      {visibleSlides.map(({slide,index})=><a key={index} href={"#potential-session-"+(index+1)} aria-label={t.session+" "+(index+1)+": "+slide[0]}>{index+1}</a>)}
    </nav>
    {visibleSlides.map(({slide:[title,description,outcome],index})=>{
      const photo=proPhotos[index], track=proTracks[index];
      return <article className={styles.proSlide} key={index} id={"potential-session-"+(index+1)} data-business-pro-slide={index+1} data-business-pro-track={track} data-business-pro-wu-xing={index===0?true:undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.startsWith("/")?photo:"/images/holistic-house/"+photo} alt="" loading="lazy" width={640} height={360}/>
        <div>
          <p className={styles.proSessionLabel}>{t.session} {index+1} / {t.slides.length} · {t.tracks[track]}</p>
          <h3>{title}</h3><p>{description}</p>
          <p className={styles.proOutcome} data-business-pro-outcome><strong>{t.outcome}: </strong>{outcome}</p>
          {index===0 && <Link className={styles.proAction} data-business-pro-wu-xing-cta href={"/"+locale+"/services/dao-health-profile"} prefetch={false}>{t.wuXingCta}<ArrowRight size={19} aria-hidden="true"/></Link>}
        </div>
      </article>;
    })}
    <p className={styles.proNote} data-business-pro-evidence>{t.note}</p>
    <Link className={styles.proAction} href={"/"+locale+"/services/psychohomeopathy"} prefetch={false}>{t.cta}<ArrowRight size={19} aria-hidden="true"/></Link>
  </section>;
}
