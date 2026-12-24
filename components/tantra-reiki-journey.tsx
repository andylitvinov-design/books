import { REIKI_FREE_COURSE_PATH } from "@/lib/academy/reiki-free-course";
import Link from "next/link";
import { Fragment } from "react";
import { TANTRA_REIKI_STAGES } from "@/lib/academy/tantra-reiki-stages";
import type { PublicLocale } from "@/lib/public-locales";
import { reikiPhotoUrl } from "@/lib/academy/reiki-photo";
import tantraReikiArchive from "@/data/academy/tantra-reiki-full.generated.json";
import originalRussianEnglishTranslation from "@/data/academy/tantra-reiki-ru-en.generated.json";

// Stage descriptions and attunements are editorially aligned with the captured
// EN/RU PsiTrends source (data/academy/tantra-reiki-full.generated.json).
// Historical EN/RU attunement assignments differ at stages 2–3;
// present Andrey's full original RU author sequence in both EN and RU,
// while preserving the original alternative EN assignments in the full archive.
const stages = TANTRA_REIKI_STAGES;


/**
 * A distinct real photograph for each level, selected from the original
 * PsiTrends Tantra Reiki source archive. No synthetic diagrams or AI pictures.
 * These are illustrative archive photographs, not a claim that the pictured
 * attendees are taking the precise initiation described alongside the image.
 */
const levelPhotos = [
  { src: tantraReikiArchive.images.ru[17], description: "People sharing a Tantra Reiki gathering", archive: true, position: "center 48%" },
  { src: tantraReikiArchive.images.ru[19], description: "A group exploring embodied practice", archive: true, position: "center 50%" },
  { src: tantraReikiArchive.images.ru[18], description: "A real moment of connection at a Tantra event", archive: true, position: "center 48%" },
  { src: tantraReikiArchive.images.ru[21], description: "Mindful connection in a group practice", archive: true, position: "center 47%" },
  { src: tantraReikiArchive.images.ru[20], description: "Tantra workshop participants together", archive: true, position: "center 50%" },
  { src: tantraReikiArchive.images.ru[22], description: "Personal experience shared at a gathering", archive: true, position: "center 52%" },
  { src: tantraReikiArchive.images.ru[4], description: "Participants of an original Tantra event", archive: true, position: "center 50%" },
  { src: tantraReikiArchive.images.ru[6], description: "An original Tantra gathering and its participants", archive: true, position: "center 48%" },
  { src: tantraReikiArchive.images.ru[8], description: "Tantra practice in a real group setting", archive: true, position: "center 50%" }
] as const;

/**
 * The actual paragraphs written by Andrey, not shortened stage summaries.
 * Stable block indices refer to the verbatim PsiTrends RU snapshot (2026-10-07).
 * The English translation preserves its 1:1 block order and is rendered here.
 * The entire RU original and full translated transcript remain in the archive.
 */
/**
 * Spanish translations of the original Russian stage notes (not short stage summaries).
 * Paragraph groups correspond 1:1 to authorStageBlockIndices below.
 * The Russian archive remains the source of truth.
 */
const spanishAuthorDescriptions: string[][] = [
  [
    "En estas energías, el mundo que te rodea se vuelve lleno de sabor, fluido, y una agradable ola de placer comienza a recorrer tu cuerpo.",
    "Es como si abrieras un manantial de energía de Vida que, según la imagen de esta tradición, te limpia suavemente y despierta tu fuerza interior.",
    "Un placer suave y extático se extiende por todo el cuerpo y empieza a despertar sentimientos y emociones."
  ],
  [
    "Aquí despertamos el Fuego de la Vida. La pasión. Tu energía comienza a arder como una llama, llenando el espacio que te rodea y quemando simbólicamente los miedos, la parálisis y las limitaciones.",
    "La energía de la vida no solo entra en ti: tú mismo eres la Vida y floreces en toda su plenitud."
  ],
  [
    "En la tercera etapa, el espacio empieza a derretirse. Comienzas a sentirte unido a todo el mundo que te rodea.",
    "Ya no eres un pez en el océano: tú eres el Océano.",
    "Es un estado sorprendente: en el flujo de Tantra Reiki no solo redistribuyes la energía dentro de ti, sino que juegas con las energías de todo el espacio que te rodea."
  ],
  [
    "En la cuarta etapa comienzas a sentir la Vertical. No solo el mundo presente, sino también los mundos que están por encima de él, los Mundos de los Dioses.",
    "El flujo de energía comienza a descender de los Planos Divinos, absorbiendo las cualidades de los Dioses del Amor.",
    "En este flujo te unes a las Grandes Fuerzas del mundo, y tu danza tántrica, tu vida, recibe un apoyo adicional.",
    "Tu danza de la vida se vuelve refinada, consciente y delicada."
  ],
  [
    "En la quinta etapa descubres la Fuente de la Fuerza en tu interior.",
    "No es una corriente en la que tú te bañas: es una Corriente en la que bañas al Universo, irradiando desde dentro.",
    "Esta Luz interior no conoce obstáculos ni límites.",
    "Puede encenderse e iluminar todas las facetas de la realidad. Aprendemos a abrir esta luz interior infinita."
  ],
  [
    "En la sexta etapa entramos en un estado de Eternidad.",
    "El mundo queda inmóvil y te elevas sin fin hacia una zona de unión universal.",
    "La corriente te lleva hacia los mundos de la Bienaventuranza Eterna."
  ],
  [
    "En la séptima etapa la conciencia se llena de luz.",
    "Se activa una corriente adicional de alta frecuencia hacia la conciencia. Aumenta el nivel de consciencia.",
    "Basta con dirigir tu atención para iniciar, en el lenguaje simbólico de esta tradición, un proceso de armonía y limpieza."
  ],
  [
    "Se activa el Impulso Creativo en el nivel de los centros superiores.",
    "Ya no solo armonizas los mundos: también los creas con tu atención."
  ],
  [
    "En la novena etapa se manifiesta una plenitud especial. Unes dentro de ti distintas capas de la realidad.",
    "En esa unión comienza a aparecer un equilibrio y una armonía generales.",
    "Las últimas tres etapas recuerdan los estados de los Dioses: Brahma, Shiva y Vishnu.",
    "Las etapas 7–9 se asemejan a las etapas 4–6, pero en un nivel más alto."
  ]
];

const authorStageBlockIndices = [
  [75, 76, 77],
  [86, 87],
  [89, 90, 91],
  [99, 100, 101, 102],
  [104, 105, 106, 107],
  [121, 122, 123],
  [136, 137, 138],
  [140, 141],
  [143, 144, 145, 146],
] as const;

function originalAuthorDescription(locale: PublicLocale, levelIndex: number): string[] {
  if (locale === "es") return spanishAuthorDescriptions[levelIndex];
  return authorStageBlockIndices[levelIndex].map((sourceIndex) =>
    locale === "ru"
      ? tantraReikiArchive.blocks.ru[sourceIndex].text
      : originalRussianEnglishTranslation.blocks[sourceIndex].text
  );
}

// Andrey's original English Master Teacher programme, written as one practical
// step for each initiation. Levels 1–3 contain split HTML fragments in the
// archive; joining them with a space preserves all author wording.
const originalProgrammeStepIndices = [
  [51, 52], [53, 54], [55, 56], [59], [60], [61], [63], [64], [65],
] as const;

const translatedProgrammeSteps: Record<"ru" | "es", string[]> = {
  ru: [
    "1 ступень: Вы чувствуете поток и начинаете практиковать его с партнёром.",
    "2 ступень: Ваша тантрическая сила растёт. Вы начинаете создавать простые мандалы.",
    "3 ступень: Вы готовите короткие эссе и тантрические мандалы.",
    "4 ступень: Вы начинаете работать с клиентскими запросами, создавая тантрические мандалы.",
    "5 ступень: Вы начинаете заряжать тантрические артефакты и получаете личную супервизию.",
    "6 ступень: Вы создаёте собственные практики и услуги тантрического целительства (формулировка исторической программы).",
    "7 ступень: Вы начинаете практиковать и собирать отзывы о тантрическом целительстве (только с согласия участников).",
    "8 ступень: Вы создаёте собственный тантрический ритуал и пишете экспертные статьи.",
    "9 ступень: Вы получаете мастерскую настройку и сдаёте экзамен согласно исторической программе.",
  ],
  es: [
    "Etapa 1: Sientes el flujo y comienzas a practicarlo con otra persona.",
    "Etapa 2: Tu energía tántrica crece y empiezas a crear mandalas sencillos.",
    "Etapa 3: Preparas breves ensayos y mandalas tántricos.",
    "Etapa 4: Comienzas a trabajar con solicitudes de clientes mediante mandalas tántricos.",
    "Etapa 5: Empiezas a cargar artefactos tántricos con supervisión personal.",
    "Etapa 6: Diseñas tus propias prácticas de sanación tántrica (descripción histórica del programa).",
    "Etapa 7: Comienzas la práctica y recoges testimonios con consentimiento (texto del programa histórico).",
    "Etapa 8: Creas tu propio ritual tántrico y escribes artículos especializados.",
    "Etapa 9: Recibes la sintonización de maestría y realizas un examen, según el programa histórico.",
  ],
};

function originalProgrammeStudyStep(locale: PublicLocale, levelIndex: number): string {
  if (locale !== "en") return translatedProgrammeSteps[locale][levelIndex];
  return originalProgrammeStepIndices[levelIndex].map((index) =>
    tantraReikiArchive.blocks.en[index].text
  ).join(" ");
}

// Original Russian level-setting explanations from the same PsiTrends source.
// These five distinct descriptions were accidentally removed when the shorter
// nine-level attunement list replaced the original lesson text.
const originalSettingDescriptionIndices = [null, null, null, null, 35, 38, 41, 44, 47] as const;
const spanishSettingDescriptions: Array<string | null> = [
  null, null, null, null,
  "(Activación de la energía interior y del potencial creativo; apertura de los centros energéticos.)",
  "(Calma, limpieza profunda, apoyo, nutrición, estabilidad, equilibrio y unión espiritual.)",
  "(Ampliación del poder de la conciencia, claridad mental y nutrición energética.)",
  "(Creación de un acontecimiento, impulso creativo e impulso de creación; la notación «1ба» del original no está clara.)",
  "(Armonía interior, fuerza, plenitud y equilibrio.)",
];

function originalSettingDescription(locale: PublicLocale, index: number): string | null {
  const sourceIndex = originalSettingDescriptionIndices[index];
  if (sourceIndex === null || sourceIndex === undefined) return null;
  if (locale === "ru") return tantraReikiArchive.blocks.ru[sourceIndex].text;
  if (locale === "en") return originalRussianEnglishTranslation.blocks[sourceIndex].text;
  return spanishSettingDescriptions[index];
}

const levelApplications: Record<PublicLocale, string[]> = {
  en: [
    "Recognise how bodily awareness, intention and consent shape the three first-level attunements.",
    "Understand the symbolic themes of energy accumulation, personal limitations and material intentions.",
    "See how attunement, the talisman and the image of luck relate to connection and intention.",
    "Read the Gods of Love and Astral Child as symbolic images of archetypes and shared experience.",
    "Distinguish the idea of receiving a flow from discovering an inner source of creative energy.",
    "Explore stillness, balance and unity as symbolic experiences rather than promised outcomes.",
    "Develop a steadier method of attention and learn to interpret practice feedback responsibly.",
    "Understand the creative impulse and the difference between a symbolic ritual and a guaranteed outcome.",
    "Connect the themes of all nine levels and understand the traditional meaning of master-level work."
  ],
  ru: [
    "Поймёте связь телесного внимания, намерения и согласия с тремя настройками первой ступени.",
    "Разберёте символические темы накопления энергии, внутренних ограничений и материальных намерений.",
    "Узнаете, как сонастройка, талисман и образ удачи связаны с контактом и намерением.",
    "Исследуете образы Богов Любви и Астрального Ребёнка как символы архетипов и совместного опыта.",
    "Различите идеи принимаемого потока и внутреннего источника творческой энергии.",
    "Разберёте символические образы покоя, устойчивости и единства без обещаний результата.",
    "Научитесь удерживать ясное внимание и осмыслять обратную связь по практике.",
    "Поймёте образ творческого импульса и отличие символического ритуала от гарантии результата.",
    "Свяжете темы всех девяти ступеней и разберётесь в традиционном смысле мастерского уровня."
  ],
  es: [
    "Comprender cómo la atención corporal, la intención y el consentimiento orientan las primeras sintonizaciones.",
    "Conocer los temas simbólicos de la acumulación de energía, los límites y las intenciones materiales.",
    "Comprender la relación de la sintonización, el talismán y la imagen de la suerte con la intención.",
    "Explorar los Dioses del Amor y el Niño Astral como símbolos de arquetipos y vínculos compartidos.",
    "Distinguir la idea de recibir un flujo de la de descubrir una fuente creativa interior.",
    "Explorar la quietud, el equilibrio y la unidad como imágenes simbólicas, no resultados garantizados.",
    "Aprender a sostener la atención y a interpretar comentarios sobre la práctica.",
    "Comprender el impulso creativo y la diferencia entre un ritual simbólico y una promesa de resultados.",
    "Integrar los temas de las nueve etapas y comprender el sentido tradicional de la maestría."
  ]
};

const ui = {
  en: { eyebrow: "The nine levels", heading: "A journey, one level at a time", subtitle: "Explore nine progressive initiations through grounded exercises, partner connection, mandalas and personal practice.", level: "Level", settings: "Traditional attunements", application: "What you will learn", details: "Explore attunements & practical exercises", original: "Andrey’s perspective", practice: "Practical assignment", restored: "From the original Master Teacher programme", fullSource: "Full original nine-level research", previous: "Previous level", next: "Next level", overview: "Course overview", photoContext: "Real event photos illustrate each theme, not the initiation itself.", final: "Explore the original materials", phases: ["Foundation · levels 1–3", "Deepening · levels 4–6", "Master path · levels 7–9"], quickPhases: ["1–3 Foundation", "4–6 Deepening", "7–9 Mastery"], notice: "These are traditional names and symbolic practices, not promises of medical or financial outcomes." },
  ru: { eyebrow: "Девять ступеней", heading: "Одна ступень — одна глава пути", subtitle: "Девять ступеней — от телесной чувствительности и контакта до работы с архетипами, мандалами и собственной практикой.", level: "Ступень", settings: "Настройки ступени", application: "Что вы освоите", details: "Раскрыть настройки и задания", original: "Авторское описание Андрея · без сокращений", practice: "Практическое задание", restored: "Оригинальная программа обучения · авторский текст", fullSource: "Полное авторское исследование девяти ступеней", previous: "Предыдущая ступень", next: "Следующая ступень", overview: "Обзор программы", photoContext: "Фото реальных встреч передают тему ступени, но не сами посвящения.", final: "Перейти к материалам", phases: ["Основа · ступени 1–3", "Углубление · ступени 4–6", "Мастерский путь · ступени 7–9"], quickPhases: ["1–3 Основа", "4–6 Углубление", "7–9 Мастерство"], notice: "Названия настроек и образы относятся к традиции практики, а не являются медицинскими или финансовыми гарантиями." },
  es: { eyebrow: "Nueve etapas", heading: "Un camino, una etapa a la vez", subtitle: "Nueve etapas progresivas de práctica corporal, conexión y trabajo simbólico.", level: "Etapa", settings: "Sintonizaciones", application: "Qué aprenderás", details: "Ver sintonizaciones y ejercicios", original: "Texto original de Andrey · traducción del ruso", practice: "Práctica", restored: "Programa original de formación · traducción", fullSource: "Investigación original completa de las nueve etapas", previous: "Etapa anterior", next: "Siguiente etapa", overview: "Resumen del programa", photoContext: "Las fotos muestran encuentros reales, no la iniciación de cada etapa.", final: "Ver materiales originales", phases: ["Base · etapas 1–3", "Profundización · etapas 4–6", "Maestría · etapas 7–9"], quickPhases: ["1–3 Base", "4–6 Práctica", "7–9 Maestría"], notice: "Los nombres son prácticas simbólicas de una tradición, no garantías médicas o económicas." },
} as const;

// The mobile study guide and the nine-level index share one compact intro.
// Keep these links here so translations and chapter anchors stay in sync.
export function TantraReikiOverviewLinks({locale}:{locale:PublicLocale}) {
  const c = ui[locale];
  return (
    <div className="tantra-journey__overview-links">
      <nav className="tantra-journey__phase-links" aria-label={c.overview}>
        {[0, 1, 2].map((group) => (
          <a href={"#tantra-level-" + (group * 3 + 1)} key={group}>
            {c.quickPhases[group]} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </nav>
      <a className="tantra-journey__original-link" href="#tantra-original-author-research">{c.fullSource} ↓</a>
      <p className="tantra-mobile-guide__photo-context">{c.photoContext}</p>
    </div>
  );
}
const levelOneFocus: Record<PublicLocale, {
  eyebrow: string; title: string; description: string; request: string; tests: string; note: string;
  furtherEyebrow: string; furtherTitle: string; furtherDescription: string; expand: string; collapse: string; exploreNext: string;
}> = {
  en: {
    eyebrow: "BEGIN HERE · LEVEL 1",
    title: "Your first step: Spring of Life",
    description: "Notice gentle sensations, practise presence and explore respectful connection at your own pace.",
    request: "Get Tantra Reiki Level 1 as a gift",
    tests: "Take free Tantra self-reflection tests",
    note: "The free introductory initiation is confirmed personally by Andrey; tests support self-reflection, not diagnosis.",
    furtherEyebrow: "OPTIONAL · EXPLORE AT YOUR OWN PACE",
    furtherTitle: "Curious about Levels 2–9?",
    furtherDescription: "Choose a level to explore its original lesson and traditional practices.",
    expand: "Open details",
    collapse: "Close details",
    exploreNext: "Explore later levels",
  },
  ru: {
    eyebrow: "НАЧНИТЕ ЗДЕСЬ · ПЕРВАЯ СТУПЕНЬ",
    title: "Первый шаг: «Родник жизни»",
    description: "Замечайте ощущения в теле, развивайте чувствительность и бережный контакт в комфортном темпе.",
    request: "Получить 1-ю ступень Тантра Рейки в подарок",
    tests: "Пройти бесплатные тантрические тесты",
    note: "Бесплатная вводная инициация подтверждается лично Андреем; тесты предназначены для самопознания, не диагностики.",
    furtherEyebrow: "ПРОДОЛЖЕНИЕ · ПО ВАШЕМУ ЖЕЛАНИЮ",
    furtherTitle: "Хотите узнать о ступенях 2–9?",
    furtherDescription: "Выберите ступень, чтобы изучить авторские материалы и практики.",
    expand: "Раскрыть описание",
    collapse: "Свернуть",
    exploreNext: "Посмотреть следующие ступени",
  },
  es: {
    eyebrow: "EMPIEZA AQUÍ · NIVEL 1",
    title: "Tu primer paso: Manantial de vida",
    description: "Observa las sensaciones, practica la presencia y explora una conexión respetuosa a tu ritmo.",
    request: "Recibir Tantra Reiki Nivel 1 de regalo",
    tests: "Hacer los tests tántricos gratuitos",
    note: "La iniciación introductoria gratuita se acuerda con Andrey; los tests son para la reflexión personal, no el diagnóstico.",
    furtherEyebrow: "OPCIONAL · A TU RITMO",
    furtherTitle: "¿Quieres explorar los niveles 2–9?",
    furtherDescription: "Elige una etapa para conocer sus materiales y prácticas originales.",
    expand: "Ver detalles",
    collapse: "Cerrar detalles",
    exploreNext: "Ver niveles posteriores",
  },
};

export function TantraReikiJourney({locale}:{locale:PublicLocale}) {
  const c = ui[locale];
  const focus = levelOneFocus[locale];

  const renderLevel = (stage: (typeof stages)[number], i: number) => {
    const n = i + 1;
    const copy = stage[locale];
    const phase = Math.floor(i / 3);
    const photo = levelPhotos[i];

    const article = (
      <article
        className={"tantra-journey__level tantra-journey__level--phase-" + phase + (n === 1 ? " tantra-journey__level--first" : "") + " reiki-screen reiki-screen--chapter"}
        id={n === 1 ? "tantra-level-1" : undefined}
        aria-labelledby={"tantra-heading-" + n}
      >
        {n === 1 ? (
          <figure className="tantra-journey__photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={reikiPhotoUrl(photo.src, 1200)} alt={photo.description} style={{ objectPosition: photo.position }} loading={i === 0 ? "eager" : "lazy"} decoding="async" />
          </figure>
        ) : null}
        <div className="tantra-journey__level-heading">
          <div className="tantra-journey__chapter">
            <strong className="tantra-journey__level-number">{n === 1 ? focus.eyebrow : c.level + " " + String(n).padStart(2, "0")}{n === 1 ? null : <small> / 09</small>}</strong>
            <span>{c.phases[phase]}</span>
          </div>
          {n === 1 ? <h2 id={"tantra-heading-" + n}>{focus.title}</h2> : <h3 id={"tantra-heading-" + n}>{copy.title}</h3>}
          <p className="tantra-journey__subtitle">{copy.subtitle}</p>
        </div>
        <div className="tantra-journey__details">
          <p className="tantra-journey__first-description">{n === 1 ? focus.description : copy.intro}</p>
          {n > 1 ? (
            <div className="tantra-journey__collapsed-learning">
              <strong>{c.application}</strong>
              <p>{levelApplications[locale][i]}</p>
              <strong>{c.practice}</strong>
              <p>{copy.practice}</p>
            </div>
          ) : null}
          <details className="tantra-journey__source">
            <summary>
              <span>{locale === "ru" ? "Полное описание и упражнения" : locale === "es" ? "Descripción y ejercicios completos" : "Full lesson & exercises"}</span>
              <span className="tantra-journey__source-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div className="tantra-journey__source-body">
              {n === 1 ? <p className="tantra-journey__source-intro">{copy.intro}</p> : null}
              <div className="tantra-journey__author-text" lang={locale}>
                <h4>{c.original}</h4>
                {originalAuthorDescription(locale, i).map((paragraph, j) => <p key={j}>{paragraph}</p>)}
              </div>
              <div className="tantra-journey__practice tantra-journey__practice--restored">
                <strong>{c.restored}</strong>
                <p>{originalProgrammeStudyStep(locale, i)}</p>
              </div>
              <details className="tantra-journey__extras">
                <summary><span>{c.details}</span><span className="tantra-journey__extras-indicator" aria-hidden="true">+</span></summary>
                <div className="tantra-journey__extras-body">
                  <div className="tantra-journey__application"><strong>{c.application}</strong><p>{levelApplications[locale][i]}</p></div>
                  <div className="tantra-journey__settings">
                    <h4>{c.settings}</h4>
                    <ul>{copy.att.map((att) => <li key={att}>{att}</li>)}</ul>
                    {originalSettingDescription(locale, i) ? <p className="tantra-journey__setting-description">{originalSettingDescription(locale, i)}</p> : null}
                  </div>
                </div>
              </details>
            </div>
          </details>
          {n === 1 ? (
            <div className="tantra-journey__first-cta">
              <Link href={REIKI_FREE_COURSE_PATH} data-reiki-course-cta>{focus.request} <span aria-hidden="true">↗</span></Link>
              <Link className="tantra-journey__tests-cta" href={"/" + locale + "/client/tests?focus=tantra"}>{focus.tests} <span aria-hidden="true">↗</span></Link>
              <p>{focus.note}</p>
            </div>
          ) : null}
          <div className="tantra-journey__actions">
            {n > 1 ? <a href={"#tantra-level-" + (n - 1)} aria-label={c.previous + " " + (n - 1)}>← {c.previous}</a> : <a href="#tantra-course-hero-title">↑ {c.overview}</a>}
            <a className="tantra-journey__next" href={n === 1 ? "#tantra-next-levels" : n < 9 ? "#tantra-level-"+(n+1) : (locale === "en" ? "#english-guided-meditations-tantra-reiki" : "#tantra-testimonials")}>{n === 1 ? focus.exploreNext : n < 9 ? c.next : c.final} →</a>
          </div>
        </div>
      </article>
    );
    if (n === 1) return article;
    return (
      <details className="tantra-journey__collapsed" id={"tantra-level-"+n} key={n}>
        <summary className="tantra-journey__collapsed-summary">
          <span className="tantra-journey__collapsed-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={reikiPhotoUrl(photo.src, 640)} alt="" style={{ objectPosition: photo.position }} loading="lazy" decoding="async" />
            <span className="tantra-journey__collapsed-number">{String(n).padStart(2, "0")}</span>
          </span>
          <span className="tantra-journey__collapsed-title"><strong>{copy.title}</strong><small>{copy.subtitle}</small></span>
          <span className="tantra-journey__collapsed-action">
            <span className="tantra-journey__collapsed-open-label">{focus.expand}</span>
            <span className="tantra-journey__collapsed-close-label">{focus.collapse}</span>
            <span className="tantra-journey__collapsed-chevron" aria-hidden="true">⌄</span>
          </span>
        </summary>
        {article}
      </details>
    );
  };

  return (
    <div className="tantra-journey">
      {stages.map((stage, i) => (
        <Fragment key={i}>
          {i === 1 ? (
            <section className="tantra-journey__continuation" id="tantra-next-levels" aria-labelledby="tantra-next-levels-title">
              <p className="homeopathy-kicker">{focus.furtherEyebrow}</p>
              <h2 id="tantra-next-levels-title">{focus.furtherTitle}</h2>
              <p>{focus.furtherDescription}</p>
            </section>
          ) : null}
          {renderLevel(stage, i)}
        </Fragment>
      ))}
      <p className="tantra-journey__notice">{c.notice}</p>
    </div>
  );
}
