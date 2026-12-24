import {coachCourseTitle} from '../lib/coaching/course-catalog.mjs'
import { REIKI_FREE_COURSE_PATH } from "@/lib/academy/reiki-free-course";
import { PUBLIC_EVENTS } from "@/data/public-events";
import Image from "next/image";
import { cardArtworkUrl, hasCardArtwork } from "@/lib/public-card-artwork";
import { AcademyVideoCourses } from "@/components/academy-video-courses";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { AcademyCourseItem } from "@/components/academy-course-card-list";
import { AcademyDiscovery, type AcademyArchiveButton } from "@/components/academy-discovery";
import psimasterMedia from "@/data/academy/psimaster-media.generated.json";
import { AcademyCourseCapture } from "@/components/academy-course-capture";
import { PublicSiteHeader } from "@/components/public-site-header";
import {
  academyCopy,
  academyDirections,
  academyDisplayTitle,
  recordsForDirection,
  mediaForRecord,
  preferredAcademyRecords,
  videoRecords,
  youtubeIdFromUrl,
  type AcademyDirectionId,
  type AcademySourceRecord,
  type AcademyView,
} from "@/data/academy/catalog";
import type { PublicLocale } from "@/lib/public-locales";

type AcademyItem = { key: string; title: string; href: string; image: string; meta?: string; };

// Use each published video's own frame. For text-only archive records, rotate
// distinct locally held source images within their appropriate study direction.
const imageDeck: Record<string, readonly string[]> = {
  reiki: [
    "/academy/reiki-yggdrasil/source/basic-program.jpg",
    "/academy/reiki-yggdrasil/source/advanced-shamanic-therapy.png",
    "/academy/reiki-yggdrasil/source/eastern-tradition.png",
    "/academy/reiki-yggdrasil/source/western-tradition.png",
    "/academy/reiki-yggdrasil/source/advanced-runes.png",
    "/academy/reiki-yggdrasil/source/slavic-tradition.png",
    "/academy/reiki-yggdrasil/source/toltec-tradition.jpg",
  ],
  mysteries: [
    "/library/maya-mysteries/media/post-244-1.jpg",
    "/library/maya-mysteries/media/post-249-1.jpg",
    "/library/maya-mysteries/media/post-217-1.jpg",
    "/library/maya-mysteries/media/post-229-1.jpg",
    "/library/maya-mysteries/media/post-226-1.jpg",
    "/academy/reiki-yggdrasil/source/temple-studies.png",
  ],
  symbolic: [
    "/academy/reiki-yggdrasil/source/advanced-runes.png",
    "/academy/reiki-yggdrasil/source/western-tradition.png",
    "/academy/reiki-yggdrasil/source/slavic-tradition.png",
    "/academy/reiki-yggdrasil/source/eastern-tradition.png",
    "/academy/reiki-yggdrasil/source/temple-studies.png",
    "/library/maya-egregor-gods/media/post-203-1.jpg",
  ],
  applied: [
    "/images/holistic-house/video-posters/constellations-en-v1.webp",
    "/images/holistic-house/video-posters/hypnotherapy-en-v1.webp",
    "/academy/reiki-yggdrasil/source/advanced-shamanic-therapy.png",
    "/academy/reiki-yggdrasil/source/temple-studies.png",
    "/library/maya-mysteries/media/post-217-1.jpg",
    "/library/maya-mysteries/media/post-249-1.jpg",
  ],
  school: [
    "/academy/reiki-yggdrasil/source/school-introduction.jpg",
    "/academy/reiki-yggdrasil/source/program-overview.jpg",
    "/academy/reiki-yggdrasil/source/basic-program.jpg",
    "/academy/reiki-yggdrasil/source/temple-studies.png",
  ],
  archive: [
    "/academy/reiki-yggdrasil/source/program-overview.jpg",
    "/academy/reiki-yggdrasil/source/school-introduction.jpg",
    "/library/maya-mysteries/media/post-229-1.jpg",
    "/academy/reiki-yggdrasil/source/toltec-tradition.jpg",
    "/library/maya-mysteries/media/post-217-1.jpg",
  ],
  videos: [
    "/images/holistic-house/video-posters/home-en-v2.webp",
    "/images/holistic-house/video-posters/services-en-v2.webp",
    "/images/holistic-house/video-posters/hypnotherapy-en-v1.webp",
    "/images/holistic-house/video-posters/constellations-en-v1.webp",
    "/images/holistic-house/video-posters/homeopathy-en-v2.webp",
  ],
};

function recordImage(record: AcademySourceRecord, index = 0) {
  const videoId = mediaForRecord(record)
    .map((item) => youtubeIdFromUrl(item.mediaUrl))
    .find((id): id is string => Boolean(id));
  if (videoId) return "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg";
  const deck = imageDeck[record.direction];
  return deck?.[index % deck.length] ??
    academyDirections.find((item) => item.id === record.direction)?.image ??
    "/academy/reiki-yggdrasil/source/program-overview.jpg";
}

const academyActionCopy: Record<PublicLocale, { direction: string; video: string; program: string; videoDescription: string; featured: string }> = {
  en: {
    direction: "Explore this direction",
    video: "Open this video course",
    program: "Open program",
    videoDescription: "Open the preserved Academy video material, context and source notes.",
    featured: "Featured study program",
  },
  ru: {
    direction: "Открыть это направление",
    video: "Открыть видео-курс",
    program: "Открыть программу",
    videoDescription: "Откройте сохранённый видео-материал Академии, его контекст и информацию об источнике.",
    featured: "Основная программа обучения",
  },
  es: {
    direction: "Explorar esta área",
    video: "Abrir este videocurso",
    program: "Abrir programa",
    videoDescription: "Abre el material de video preservado de la Academia, su contexto y las notas de la fuente.",
    featured: "Programa formativo destacado",
  },
};

const academyCourseHints = {
  "en": {
    "opora": "Fourteen gentle daily practices help you notice tension and find moments of calm. Begin with three free check-ins to understand how you feel, then move through the lessons at your own pace.",
    "practitioner": "Follow five lessons: Flight to the Sun, Tantra Reiki, Kundalini Reiki, Reiki Yggdrasil and preparation for personal initiation. Try the guided meditations and request one introductory Level 1 as a gift; initiation is arranged separately with Andrey.",
    "tantraIntro": "Begin Tantra Reiki Level 1, Spring of Life, with an original guided meditation, a simple practice and seven study questions. The introduction is free; personal initiation is arranged separately with Andrey.",
    "yggdrasilIntro": "Discover Reiki Yggdrasil, its World Tree inspiration and introductory preparation practice. Study the materials for free, then discuss any personal Level 1 initiation directly with Andrey.",
    "yggdrasilFull": "Explore the full Reiki Yggdrasil pathway, including the five-level Basic Course and further study modules. See how the levels fit together, read the materials and choose where to continue.",
    "tantraFull": "A connected nine-level journey through Tantra Reiki, beginning with Spring of Life and moving toward deeper awareness and personal practice. Review the topics and materials for each level.",
    "kundaliniFull": "A three-level Kundalini Reiki path with introductory practices and original Paul Crick study materials. Start with Level 1, learn how the stages connect and arrange any teacher-led initiation separately.",
    "temple": "Seven connected stages explore ancient mystery traditions, myths, runes, Tarot and archetypal imagery. Learn their cultural background and use symbolic reflection to explore your own questions."
  },
  "ru": {
    "opora": "14 дней коротких практик помогут замечать напряжение и мягко возвращаться к спокойствию. Начните с трёх бесплатных проверок состояния, а затем проходите уроки в удобном для себя темпе.",
    "practitioner": "Пять последовательных уроков: «Полёт к Солнцу», Тантра Рейки, Кундалини Рейки, Рейки Иггдрасиль и подготовка к личной инициации. Попробуйте медитации и выберите одну вводную ступень в подарок; инициация согласуется с Андреем отдельно.",
    "tantraIntro": "Начните с первой ступени Тантра Рейки «Родник жизни»: авторская медитация, простая практика и семь вопросов по материалу. Введение бесплатно; личная инициация согласуется с Андреем отдельно.",
    "yggdrasilIntro": "Познакомьтесь с Рейки Иггдрасиль, образом Мирового дерева и подготовкой к первой практике. Вводные материалы бесплатны; личную инициацию первой ступени нужно согласовать с Андреем.",
    "yggdrasilFull": "Полная программа Рейки Иггдрасиль с базовым курсом из пяти ступеней и отдельными модулями дальнейшего обучения. Посмотрите последовательность, материалы и выберите следующий шаг.",
    "tantraFull": "Девять ступеней Тантра Рейки в едином учебном маршруте: от «Родника жизни» к дальнейшим практикам внимания и внутреннего опыта. Изучите описание и материалы каждой ступени.",
    "kundaliniFull": "Три ступени Кундалини Рейки, вводные практики и оригинальные материалы Пола Крика. Начните с первой ступени и при желании отдельно согласуйте личную инициацию.",
    "temple": "Семь взаимосвязанных этапов: древние мистерии, мифы, руны, Таро и архетипические образы. Изучайте традиции и используйте символическое исследование для осмысления личных вопросов."
  },
  "es": {
    "opora": "Catorce prácticas breves te ayudan a reconocer la tensión y volver poco a poco a la calma. Empieza con tres chequeos gratuitos de tu estado y avanza por las lecciones a tu ritmo.",
    "practitioner": "Recorre cinco lecciones: Vuelo hacia el Sol, Tantra Reiki, Kundalini Reiki, Reiki Yggdrasil y preparación para la iniciación personal. Prueba las meditaciones y solicita un Nivel 1 introductorio de regalo; la iniciación se acuerda con Andrey por separado.",
    "tantraIntro": "Comienza el Nivel 1 de Tantra Reiki, Manantial de Vida, con una meditación original, una práctica sencilla y siete preguntas. La introducción es gratuita; la iniciación personal se acuerda por separado.",
    "yggdrasilIntro": "Descubre Reiki Yggdrasil, su inspiración en el Árbol del Mundo y una preparación inicial para practicar. Estudia gratis los materiales y acuerda cualquier iniciación personal de Nivel 1 con Andrey.",
    "yggdrasilFull": "Explora Reiki Yggdrasil completo: un Curso Básico de cinco niveles y otros módulos de formación. Conoce las etapas, los materiales y el siguiente paso en tu camino.",
    "tantraFull": "Un recorrido de nueve niveles de Tantra Reiki: desde Manantial de Vida hacia prácticas de atención y exploración interior. Consulta los temas y materiales de cada nivel.",
    "kundaliniFull": "Un recorrido de tres niveles de Kundalini Reiki con prácticas iniciales y materiales originales de Paul Crick. Empieza por el Nivel 1 y acuerda cualquier iniciación personal por separado.",
    "temple": "Siete etapas conectan antiguas tradiciones, mitos, runas, Tarot e imágenes arquetípicas. Conoce su contexto cultural y explora tus preguntas mediante la reflexión simbólica."
  }
} as const satisfies Record<PublicLocale, Record<string, string>>;

function AcademyRecordIndex({ items, label }: { items: AcademyItem[]; label: string }) {
  return (
    <section className="library-index-grid" aria-label={label}>
      {items.map((item) => (
        <Link className="library-index-card academy-index-card" href={item.href} key={item.key}>
          <span className="library-index-photo"><Image alt="" fill sizes="(max-width: 700px) 76px, 128px" src={cardArtworkUrl(item.image)} unoptimized={hasCardArtwork(item.image)} /></span>
          <span className="academy-index-copy">
            <span className="library-index-title">{item.title}</span>
            {item.meta ? <small>{item.meta}</small> : null}
          </span>
          <ChevronRight aria-hidden="true" />
        </Link>
      ))}
    </section>
  );
}

function statusLabel(record: AcademySourceRecord, locale: PublicLocale) {
  return academyCopy[locale][record.status] ?? academyCopy[locale].historical;
}

export function AcademyBackLink({ locale }: { locale: PublicLocale }) {
  return <Link className="library-back-link" href={"/" + locale + "/academy"}>← {academyCopy[locale].back}</Link>;
}

// Existing PsiMaster courses stay single-source records. These three links make the
// historical Russian curricula discoverable without treating video excerpts as
// complete new courses or duplicating the original source/media manifests.
const restoredMysteryLinks = [
  {
    programId: "mysteries/maya-aztec/feathered-serpent",
    videoIds: ["videos/maya-archetypes"],
    description: "Мистерии Майя и Ацтеков: Пернатый Змей, Ицамна, Кинич Ахау и другие архетипы. Программа сохранена; доступны 6 оригинальных видео по архетипам Майя.",
    videoCta: "Смотреть видео Майя",
  },
  {
    programId: "mysteries/egypt/high-wisdom",
    videoIds: ["videos/egypt-osiris"],
    description: "Египетские мистерии: семь модулей о богах Египта — Осирис, Маат, Гор, Исида и другие. Видеоархив подтверждён для Осириса (7 уроков), остальные модули представлены программой.",
    videoCta: "Смотреть видео Осириса",
  },
  {
    programId: "mysteries/greece-rome/beauty-and-power",
    videoIds: ["videos/greek-mysteries-demeter", "videos/greek-mysteries-dionysus"],
    description: "Греческие мистерии: шестимодульная программа «Красота и Сила Античности» о греческих архетипах. Оригинальные циклы Деметры (5 видео) и Диониса (7 видео) доступны отдельно.",
    videoCta: "Смотреть цикл Деметры",
  },
] as const;

export function AcademyHub({ locale, view = "programs", embedded = false }: { locale: PublicLocale; view?: AcademyView; embedded?: boolean }) {
  const text = academyCopy[locale];
  const action = academyActionCopy[locale];
  const hints = academyCourseHints[locale];
  const psimasterRuPrograms = locale === "ru"
    ? preferredAcademyRecords(locale, (record) =>
      record.sourceProvider === "psimaster" && record.sourceLocale === "ru")
    : [];
  const availableMysteryVideos = new Map(
    locale === "ru" ? videoRecords(locale).map((record) => [record.logicalId, record] as const) : [],
  );
  const restoredMysteryCards: AcademyCourseItem[] = locale === "ru"
    ? restoredMysteryLinks.flatMap((entry, index) => {
      const record = psimasterRuPrograms.find((item) => item.logicalId === entry.programId);
      if (!record) return [];
      const originalVideo = entry.videoIds
        .map((id) => availableMysteryVideos.get(id))
        .find((video) => video && mediaForRecord(video).some((media) => Boolean(youtubeIdFromUrl(media.mediaUrl))));
      return [{
        id: "academy-restored-" + entry.programId.replaceAll("/", "-"),
        title: academyDisplayTitle(record, locale),
        subtitle: "МИСТЕРИИ · ОРИГИНАЛ НА РУССКОМ",
        description: entry.description,
        href: "/" + locale + "/academy/" + record.routeKey,
        courseHref: originalVideo ? "/" + locale + "/academy/" + originalVideo.routeKey : undefined,
        takeLabel: originalVideo ? entry.videoCta : undefined,
        actionLabel: originalVideo ? entry.videoCta : action.program,
        image: originalVideo ? recordImage(originalVideo) : recordImage(record, index),
        archiveKind: "course" as const,
      }];
    })
    : [];
  // Personal Coaching is a standalone service, excluded from the course count.
  const coachingItem: AcademyCourseItem = {
      id: "academy-free-personal-coaching",
      detailsHint: locale === "ru" ? "Самостоятельная короткая сессия. Ответы доступны только в вашем кабинете, живой специалист не участвует." : locale === "es" ? "Sesión privada autoguiada, no un coach humano ni una cita. Disponible en inglés." : "Compare self-guided models and personal coaching in the public lounge before deciding.",
      title: locale === "ru" ? "Личная коуч-сессия" : locale === "es" ? "Sesión personal de coaching" : "Personal Coaching Session",
      subtitle: locale === "ru" ? "ВОПРОС → 3 МОДЕЛИ · 10–30 МИН" : locale === "es" ? "PREGUNTA → 3 MODELOS" : "QUESTION → 3 MODELS · 10–30 MIN",
      description: locale === "ru"
        ? "Напишите ваш вопрос, сравните три модели коучинга и выберите одну. На каждом следующем экране — один простой вопрос."
        : locale === "es"
          ? "Escribe tu pregunta, elige entre tres modelos y avanza paso a paso. La sesión privada está disponible en inglés."
          : "Enter your question, compare three suitable coaching models, then answer one simple question per screen.",
      href: "/" + locale + "/coaching",
      courseHref: "/" + locale + "/coaching",
      image: "/images/holistic-house/report-lighthouse-coast.avif",
      duration: locale === "ru" ? "Сценарий на выбор · в своём темпе" : locale === "es" ? "Elige entre modelos gratis" : "3 suggested models · at your pace",
      free: true,
      actionLabel: locale === "ru" ? "Начать сессию" : locale === "es" ? "Elegir sesión" : "Start session",
    };
  const items: AcademyCourseItem[] = [
    {
      id: "academy-free-opora",
      detailsHint: hints.opora,
      title: coachCourseTitle('anti-stress-skills', locale),
      subtitle: locale === "ru" ? "14 КОРОТКИХ ЗАНЯТИЙ" : locale === "es" ? "14 LECCIONES" : "14 GENTLE LESSONS",
      description: locale === "ru" ? "14 коротких занятий: мягко замечать напряжение и находить свои способы восстановления." : locale === "es" ? "14 lecciones cortas para afrontar el estrés cotidiano con pasos sencillos." : "14 gentle lessons to notice everyday stress and practise small steps towards calm.",
      href: "/" + locale + "/courses/antistress",
      courseHref: "/" + (locale === "es" ? "en" : locale) + "/app/course?program=stress",
      image: "/images/holistic-house/course-focus-mountain-boy.webp",
      duration: locale === "ru" ? "14 дней · в своём темпе" : locale === "es" ? "14 días · a tu ritmo" : "14 days · at your pace",
      free: true,
      actionLabel: locale === "ru" ? "Пройти курс" : locale === "es" ? "Empezar curso" : "Take course",
    },
        {
          id: "academy-featured-principles-energywork",
          detailsHint: hints.practitioner,
          title: locale === "ru" ? "Бесплатный курс «Практик Рейки»: обучение и инициация" : locale === "es" ? "Curso gratis Reiki Practitioner: estudio e iniciación" : "Free Course Reiki Practitioner: Study & Initiation",
          subtitle: locale === "ru" ? "5 УРОКОВ · 3 СИСТЕМЫ РЕЙКИ" : locale === "es" ? "5 LECCIONES · 3 SISTEMAS DE REIKI" : "5 LESSONS · 3 REIKI SYSTEMS",
          description: locale === "ru"
            ? "Пять бесплатных уроков о Тантра Рейки, Кундалини Рейки и Рейки Иггдрасиль. После обучения можно запросить одну вводную инициацию 1-й ступени в подарок — по согласованию."
            : locale === "es"
              ? "Cinco lecciones gratuitas de Tantra, Kundalini y Yggdrasil Reiki. Después podrás solicitar una iniciación introductoria de Nivel 1, previa confirmación."
              : "Five free lessons explore Tantra, Kundalini and Yggdrasil Reiki. Afterwards, request one complimentary Level 1 introduction, with personal initiation arranged separately.",
          href: "/" + locale + "/academy/principles-of-energywork",
          courseHref: REIKI_FREE_COURSE_PATH,
          free: true,
          duration: locale === "ru" ? "5 уроков · в своём темпе" : locale === "es" ? "5 lecciones · a tu ritmo" : "5 lessons · at your pace",
          image: "/academy/reiki-yggdrasil/source/program-overview.jpg",
          actionLabel: locale === "ru" ? "Начать бесплатный курс" : locale === "es" ? "Empezar gratis" : "Start the free course",
        },
        {
          id: "academy-featured-egypt-priesthood",
          title: locale === "ru" ? "Египетское жречество · Осирис" : locale === "es" ? "Sacerdocio egipcio · Osiris" : "Egyptian Priesthood · Osiris",
          subtitle: locale === "ru" ? "7 ОРИГИНАЛЬНЫХ ВИДЕОУРОКОВ" : locale === "es" ? "7 VIDEOLECCIONES ORIGINALES" : "7 ORIGINAL VIDEO LESSONS",
          description: locale === "ru"
            ? "Видеокурс из архива PsiMaster: семь дней Осириса, короткие практики и рефлексия в формате «Практик Рейки»."
            : locale === "es"
              ? "Siete vídeos originales del ciclo Osiris, prácticas breves y reflexión, una idea por pantalla."
              : "Seven original Osiris videos from PsiMaster, one-screen practices and short reflections in the Reiki Practitioner style.",
          detailsHint: locale === "ru"
            ? "Оригинальный порядок всех семи видео сохранён. Вопросы и упражнения — новый учебный маршрут; это не расшифровка видео и не диплом жреца."
            : locale === "es" ? "Se conserva el orden original; las preguntas son una guía moderna, no transcripciones ni un título."
              : "All seven original videos stay in sequence; the new reflections are an educational adaptation, not transcripts or a qualification.",
          href: "/" + locale + "/academy/egyptian-priesthood",
          courseHref: "/" + locale + "/academy/egyptian-priesthood/learn",
          image: "/academy/reiki-yggdrasil/source/temple-studies.png",
          duration: locale === "ru" ? "7 дней · 51 экран" : locale === "es" ? "7 días · 51 pantallas" : "7 days · 51 screens",
          free: true,
          actionLabel: locale === "ru" ? "Начать курс" : locale === "es" ? "Empezar curso" : "Start course",
        },
        {
          id: "academy-free-tantra-introduction",
          detailsHint: hints.tantraIntro,
          title: locale === "ru" ? "Тантра Рейки · 1 ступень" : locale === "es" ? "Tantra Reiki · Nivel 1" : "Tantra Reiki · Level 1",
          subtitle: locale === "ru" ? "ВВЕДЕНИЕ · 1 СТУПЕНЬ" : locale === "es" ? "INTRODUCCIÓN · NIVEL 1" : "INTRODUCTION · LEVEL 1",
          description: locale === "ru" ? "Знакомство с практиками первой ступени. Личная инициация — по согласованию." : locale === "es" ? "Conoce las prácticas del primer nivel. La iniciación personal se confirma aparte." : "Explore the Level 1 practices. Personal initiation is arranged separately.",
          href: "/" + locale + "/academy/reiki/tantra-reiki/free-initiation",
          courseHref: REIKI_FREE_COURSE_PATH,
          free: true,
          image: "/images/holistic-house/tantra-reiki-yin-yang-cover.svg",
          actionLabel: locale === "ru" ? "Пройти курс" : locale === "es" ? "Empezar curso" : "Take course",
        },
        {
          id: "academy-free-yggdrasil-introduction",
          detailsHint: hints.yggdrasilIntro,
          title: locale === "ru" ? "Рейки Иггдрасиль · 1 ступень" : locale === "es" ? "Reiki Yggdrasil · Nivel 1" : "Reiki Yggdrasil · Level 1",
          subtitle: locale === "ru" ? "ВВЕДЕНИЕ · 1 СТУПЕНЬ" : locale === "es" ? "INTRODUCCIÓN · NIVEL 1" : "INTRODUCTION · LEVEL 1",
          description: locale === "ru" ? "Материалы первой ступени и подготовка к практике. Инициация — отдельно." : locale === "es" ? "Primeras lecciones y preparación. Iniciación personal por separado." : "Discover the first lessons and preparation. Initiation is arranged separately.",
          href: "/" + locale + "/academy/reiki/yggdrasil/free-initiation",
          courseHref: REIKI_FREE_COURSE_PATH,
          free: true,
          image: "/academy/reiki-yggdrasil/source/basic-program.jpg",
          actionLabel: locale === "ru" ? "Пройти курс" : locale === "es" ? "Empezar curso" : "Take course",
        },
        ...restoredMysteryCards,
        {
          id: "academy-featured-yggdrasil",
          detailsHint: hints.yggdrasilFull,
          title: locale === "ru" ? "Дао Рейки Иггдрасиль" : "DAO Reiki Yggdrasil",
          subtitle: action.featured,
          description: locale === "ru"
            ? "Полная система обучения: карта всех модулей, отдельный Базовый курс из 5 ступеней и подробная актуальная программа."
            : locale === "es"
              ? "Sistema completo: mapa de módulos, Curso Básico de 5 niveles y currículo actual detallado."
              : "The complete learning system: all modules, a dedicated 5-level Basic Course and the detailed current curriculum.",
          href: "/" + locale + "/academy/reiki/yggdrasil",
          image: "/academy/reiki-yggdrasil/source/basic-program.jpg",
          actionLabel: action.program,
        },
        {
          id: "academy-featured-tantra-reiki",
          detailsHint: hints.tantraFull,
          title: locale === "ru" ? "Тантра Рейки" : "Tantra Reiki",
          subtitle: action.featured,
          description: locale === "ru"
            ? "Отдельная девятиступенчатая программа Тантра Рейки из архива школы, собранная в одном последовательном учебном маршруте."
            : locale === "es"
              ? "Programa independiente de Tantra Reiki en nueve niveles, organizado como una ruta formativa coherente."
              : "A separate nine-level Tantra Reiki program, organized as one coherent study path.",
          href: "/" + locale + "/academy/reiki/tantra-reiki",
          image: "/images/holistic-house/tantra-reiki-yin-yang-cover.svg",
          actionLabel: action.program,
        },
        {
          id: "academy-featured-kundalini-reiki",
          detailsHint: hints.kundaliniFull,
          title: locale === "ru" ? "Кундалини Рейки" : "Kundalini Reiki",
          subtitle: action.featured,
          description: locale === "ru"
            ? "Кундалини Рейки — Базовый курс (1–3 ступень)."
            : locale === "es"
              ? "Kundalini Reiki — curso básico de tres niveles."
              : "Explore the three-level Kundalini Reiki learning path, its introductory practices and next steps.",
          href: "/" + locale + "/academy/reiki/kundalini-reiki",
          image: "/academy/kundalini-reiki/kundalini-manual-level-2.jpg",
          actionLabel: action.program,
        },
        {
          id: "academy-featured-temple-studies",
          detailsHint: hints.temple,
          title: locale === "ru" ? "Temple Studies — Храмовые традиции" : locale === "es" ? "Temple Studies — Tradiciones del Templo" : "Temple Studies",
          subtitle: action.featured,
          description: locale === "ru"
            ? "Единый путь из 7 этапов: от основ мистерий и культурных традиций через руны и Таро — к архетипической практике и применению к личным запросам."
            : locale === "es"
              ? "Un programa de siete etapas conectadas: misterios antiguos, runas y Tarot, experiencia arquetípica y aplicación personal."
              : "One progressive seven-stage course: from ancient mysteries and symbols to inner archetypal work and practical integration.",
          href: "/" + locale + "/academy/temple-studies",
          image: "/academy/reiki-yggdrasil/source/temple-studies.png",
          actionLabel: action.program,
        },
      ].filter((item) => locale === "ru" || item.id !== "academy-featured-egypt-priesthood");

  // Historical PsiMaster content is already in the Academy catalogue. Link to
  // the existing native pages; never copy course records or create an enrollment.
  const featuredLegacyIds = [
    "mysteries/egypt/high-wisdom",
    "mysteries/greece-rome/beauty-and-power",
    "symbolic/scandinavian-mysteries",
    "applied/imagery-therapy-symboldrama",
    "applied/archetypal-therapy/program",
    "applied/business/demiurges-of-creation",
    "applied/tantric-healing",
    "reiki/kundalini-reiki",
  ];
  const legacyRank = (id: string) => {
    const index = featuredLegacyIds.indexOf(id);
    return index < 0 ? featuredLegacyIds.length : index;
  };
  // Preserve historical source routes, but never advertise a Russian-language
  // lesson as if the English / Spanish catalogue offered an English recording.
  const legacyCourses: AcademyArchiveButton[] = locale === "ru"
    ? psimasterRuPrograms
      .filter((record) => !restoredMysteryLinks.some((entry) => entry.programId === record.logicalId))
      .map((record, index) => ({
      id: record.logicalId,
      title: academyDisplayTitle(record, locale),
      subtitle: record.status === "archive_only" ? "ТОЛЬКО АРХИВ" : "ИСТОРИЧЕСКАЯ ПРОГРАММА · НА РУССКОМ",
      description: "Описание прежней программы на русском языке. Актуальный набор и наличие видеоуроков не подтверждены.",
      href: "/" + locale + "/academy/" + record.routeKey,
      image: recordImage(record, index),
      actionLabel: action.program,
      archiveKind: "course" as const,
      archived: record.status === "archive_only",
    })).sort((a, b) => legacyRank(a.id) - legacyRank(b.id) || a.title.localeCompare(b.title, locale))
    : [];
  const psimasterVideoIds = new Set(psimasterMedia.map((item) => item.logicalId));
  const legacyVideos: AcademyArchiveButton[] = locale === "ru"
    ? videoRecords(locale)
      .filter((record) => psimasterVideoIds.has(record.logicalId) && record.sourceLocale === "ru")
      .map((record) => ({
        id: record.logicalId,
        title: academyDisplayTitle(record, locale),
        subtitle: "ВИДЕОУРОКИ · НА РУССКОМ",
        description: "Оригинальные русскоязычные видеоуроки в сохранённом порядке. Воспроизведение начинается только после вашего нажатия.",
        href: "/" + locale + "/academy/" + record.routeKey,
        image: recordImage(record),
        actionLabel: action.video,
        archiveKind: "video" as const,
      }))
    : [];

  const content = (<>
      <section data-academy-learning-path-entry style={{
        maxWidth:1100,margin:'14px auto',padding:'13px 18px',border:'1px solid #e9dfd1',
        borderRadius:20,background:'#fff9f3',display:'flex',alignItems:'center',
        flexWrap:'wrap',gap:12,justifyContent:'space-between',
      }}>
        <div style={{flex:'1 1 240px'}}>
          <strong style={{fontSize:17,color:'#143d3a'}}>
            {locale === 'ru' ? 'Мой маршрут — персональный план обучения'
              : locale === 'es' ? 'Mi ruta — plan de aprendizaje personal'
              : 'My Learning Path — a personal study plan'}
          </strong>
          <p style={{fontSize:14,margin:'5px 0 0',color:'#5d6a71'}}>
            {locale === 'ru' ? 'Пять настоящих уроков Reiki · 4–6 недель · бесплатно'
              : locale === 'es' ? 'Cinco lecciones reales de Reiki · 4–6 semanas · gratis'
              : 'Five real Reiki lessons · 4–6 weeks · free'}
          </p>
        </div>
        <Link href={'/' + locale + '/academy/my-path'}
          style={{display:'inline-flex',alignItems:'center',justifyContent:'center',
            minHeight:48,padding:'12px 18px',background:'#067a67',color:'white',
            textDecoration:'none',fontWeight:700,borderRadius:14}}>
          {locale === 'ru' ? 'Создать маршрут' : locale === 'es' ? 'Crear mi ruta' : 'Build my route'}
        </Link>
      </section>
      <AcademyDiscovery locale={locale} view={view} items={items} coachingItem={coachingItem} legacyCourses={legacyCourses} legacyVideos={legacyVideos} events={PUBLIC_EVENTS} label={text.allPrograms} />
      {view === "videos" ? (
        <section id="academy-video-courses">
          <AcademyVideoCourses locale={locale} />
        </section>
      ) : null}
      {view === "programs" ? (
        <p className="academy-archive-nav">
          <Link href={"/" + locale + "/academy/archive"}>
            {locale === "ru" ? "Архив прежних программ и мероприятий →" : locale === "es" ? "Archivo de programas y eventos anteriores →" : "Archive of past programs and events →"}
          </Link>
        </p>
      ) : null}
      <AcademyCourseCapture locale={locale} />
    </>);
  if (embedded) return <div className="library-shell academy-shell" data-academy-embedded-catalog lang={locale}>{content}</div>;
  return <main className="library-shell academy-shell" lang={locale}><PublicSiteHeader locale={locale} showAssessmentStrip={false} />{content}</main>;
}

export function AcademyDirection({ locale, direction }: { locale: PublicLocale; direction: AcademyDirectionId }) {
  const info = academyDirections.find((item) => item.id === direction);
  if (!info) return null;
  const records = recordsForDirection(direction, locale)
    .filter((record) => direction !== "reiki" || record.logicalId !== "reiki/master-shamanic-healing")
    .sort((a, b) => {
      if (direction !== "reiki") return 0;
      const rank = (id: string) => id === "reiki/yggdrasil" ? 0 : id === "reiki/tantra-reiki" ? 1 : id === "reiki/kundalini-reiki" ? 2 : 3;
      return rank(a.logicalId) - rank(b.logicalId);
    });
  const items: AcademyItem[] = records.map((record, index) => ({
    key: record.logicalId,
    title: academyDisplayTitle(record, locale),
    href: "/" + locale + "/academy/" + record.routeKey,
    image: recordImage(record, index),
    meta: statusLabel(record, locale),
  }));
  if (direction === "reiki") {
    items.unshift({
      key: "principles-of-energywork",
      title: locale === "ru" ? "Бесплатный курс «Практик Рейки»: обучение и инициация" : locale === "es" ? "Curso gratis Reiki Practitioner: estudio e iniciación" : "Free Course Reiki Practitioner: Study & Initiation",
      href: "/" + locale + "/academy/principles-of-energywork",
      image: "/academy/reiki-yggdrasil/source/program-overview.jpg",
      meta: locale === "ru" ? "Бесплатный вводный курс" : locale === "es" ? "Curso introductorio gratis" : "Free introductory course",
    });
  }
  return (
    <main className="library-shell academy-shell" lang={locale}>
      <PublicSiteHeader locale={locale} /><AcademyBackLink locale={locale} />
      <header className="library-heading academy-direction-heading">
        <p className="homeopathy-kicker">{academyCopy[locale].title}</p>
        <h1>{info.title[locale]}</h1>
        <p>{info.description[locale]}</p>
      </header>
      <AcademyRecordIndex items={items} label={info.title[locale]} />
      <AcademyCourseCapture locale={locale} />
    </main>
  );
}

export function AcademyPrefixDirectory({ locale, prefix, title, description }: { locale: PublicLocale; prefix: string; title: string; description: string }) {
  const records = [...new Map(
    recordsForDirection("symbolic", locale)
      .concat(recordsForDirection("mysteries", locale))
      .concat(recordsForDirection("applied", locale))
      .filter((record) => record.routeKey.startsWith(prefix + "/"))
      .map((record) => [record.logicalId, record]),
  ).values()];
  const items = records.map((record, index) => ({
    key: record.logicalId,
    title: academyDisplayTitle(record, locale),
    href: "/" + locale + "/academy/" + record.routeKey,
    image: recordImage(record, index),
    meta: statusLabel(record, locale),
  }));
  return (
    <main className="library-shell academy-shell" lang={locale}>
      <PublicSiteHeader locale={locale} /><AcademyBackLink locale={locale} />
      <header className="library-heading academy-direction-heading">
        <p className="homeopathy-kicker">{academyCopy[locale].title}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      <AcademyRecordIndex items={items} label={title} />
      <AcademyCourseCapture locale={locale} />
    </main>
  );
}
