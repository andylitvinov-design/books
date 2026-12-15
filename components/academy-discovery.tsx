"use client";

import Link from "next/link";
import Image from "next/image";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { Archive, ArrowRight, BookOpen, CalendarDays, ChevronDown, GraduationCap, MapPin, Search, Sparkles } from "lucide-react";

import { AcademyCourseCardList, type AcademyCourseItem } from "@/components/academy-course-card-list";
import { AcademyMyCourses } from "@/components/academy-my-courses";
import { DiscoverySectionTabs } from "@/components/discovery-section-tabs";
import type { AcademyView } from "@/data/academy/catalog";
import type { PublicEvent } from "@/data/public-events";
import type { PublicLocale } from "@/lib/public-locales";
import {COACH_COURSE_IDS, coachCourseTitle, coachCourseDetailsHref} from "@/lib/coaching/course-catalog.mjs";
import styles from "./academy-discovery.module.css";

export type AcademyArchiveButton = AcademyCourseItem & { archived?: boolean };
const LEGACY_PREVIEW_COUNT = 8;

const COPY = {
  en: {
    eyebrow: "HOLISTIC HOUSE · ACADEMY",
    title: "Find your learning path",
    description: "Explore Reiki, Temple Studies and stress relief. Start free or choose a full learning program.",
    entryLead: "Start with a free lesson, explore a full course, or join a live workshop.",
    entryPrompt: "How would you like to begin?",
    finderPrompt: "Looking for a specific course?",
    videoTitle: "Explore video lessons",
    videoDescription: "Original lessons and guided practices organized by program and language.",
    searchLabel: "Find a learning course",
    placeholder: "Reiki, Tantra or stress relief…",
    searchButton: "Find my course",
    browse: "Choose your course",
    catalogLabel: "ALL LEARNING PROGRAMMES",
    count: "learning options",
    results: "Matching learning options",
    paths: "EXPLORE THE ACADEMY",
    freeCourses: "Free Courses", freeDescription: "Short guided lessons you can begin today.",
    coachingLabel: "PERSONAL COACHING · SEPARATE FROM COURSES",
    coachingMethods: "Egyptian and Greek goal planning are available in the Coaching tab.",
    coachingDisclosure: "Self-guided reflection · not a live appointment · private account history.",
    coachingStart: "Start coaching",
    studyPrograms: "Study Programs", studyDescription: "Complete pathways, levels and original study materials.",
    psimaster: "PsiMaster courses & videos", psimasterShort: "PsiMaster archive", psimasterDescription: "Original Russian-language programmes, now readable on Holistic House. Historical descriptions do not confirm current enrollment.",
    psimasterVideos: "Original video courses", psimasterVideoDescription: "Open the preserved Russian lessons in their own course pages.",
    historical: "Historical programme", archiveOnly: "Archive only", videoLesson: "Video lessons",
    showAllLegacy: "Show all courses", showLessLegacy: "Show fewer",
    liveEvents: "Live Events", liveDescription: "Workshops and gatherings with confirmed dates.",
    noMatchesInGroup: "No matches in this section.",
    noLiveEvents: "No confirmed upcoming events yet. New workshops will appear when dates are published.",
    viewAllEvents: "Explore all events", resultCount: "results",
    reset: "Show all",
    empty: "No courses found. Try a different search.",
    videoLink: "Browse original video lessons",
    back: "Back to all courses",
    note: "Free Reiki introductions offer educational materials; personal initiations require separate confirmation. Stress Relief is not a substitute for professional care.",
  },
  ru: {
    eyebrow: "HOLISTIC HOUSE · АКАДЕМИЯ",
    title: "Найдите свою программу обучения",
    description: "Изучайте Рейки, храмовые практики и антистресс. Начните бесплатно или выберите полную программу.",
    entryLead: "Начните с бесплатных уроков, выберите полную программу или посетите живую встречу.",
    entryPrompt: "С чего хотите начать?",
    finderPrompt: "Ищете определённый курс?",
    videoTitle: "Выберите видеоуроки",
    videoDescription: "Авторские уроки и практики, сгруппированные по программам и языкам записи.",
    searchLabel: "Поиск курсов",
    placeholder: "Рейки, Тантра или антистресс…",
    searchButton: "Подобрать курс",
    browse: "Выберите свой курс",
    catalogLabel: "ВСЕ ПРОГРАММЫ ОБУЧЕНИЯ",
    count: "материалов",
    results: "Подходящие варианты",
    paths: "НАПРАВЛЕНИЯ АКАДЕМИИ",
    freeCourses: "Бесплатные курсы", freeDescription: "Короткие занятия, которые можно начать прямо сейчас.",
    coachingLabel: "ЛИЧНАЯ КОУЧ-СЕССИЯ · ОТДЕЛЬНО ОТ КУРСОВ",
    coachingMethods: "Египетский и греческий коучинг — только во вкладке «Коучинг».",
    coachingDisclosure: "Самостоятельная практика · не живая встреча · приватная история в кабинете.",
    coachingStart: "Начать коучинг",
    studyPrograms: "Программы обучения", studyDescription: "Полные учебные маршруты, ступени и авторские материалы.",
    psimaster: "Курсы и видео PsiMaster", psimasterShort: "Архив PsiMaster", psimasterDescription: "Русскоязычные программы из прежней Академии. Каждая кнопка открывает страницу на Holistic House; архивные описания не означают, что набор сейчас открыт.",
    psimasterVideos: "Авторские видеокурсы", psimasterVideoDescription: "Сохранённые уроки на русском, доступные на отдельных страницах курсов.",
    historical: "Историческая программа", archiveOnly: "Только архив", videoLesson: "Видеоуроки",
    showAllLegacy: "Показать все курсы", showLessLegacy: "Свернуть список",
    liveEvents: "Живые встречи", liveDescription: "Семинары и мероприятия с подтверждёнными датами.",
    noMatchesInGroup: "В этой категории совпадений нет.",
    noLiveEvents: "Пока нет подтверждённых будущих мероприятий. Новые встречи появятся после согласования дат.",
    viewAllEvents: "Все мероприятия", resultCount: "результатов",
    reset: "Показать все",
    empty: "Курс не найден. Попробуйте другой запрос.",
    videoLink: "Смотреть авторские видеоуроки",
    back: "Вернуться ко всем курсам",
    note: "Вводные материалы Рейки бесплатны; личная инициация проводится по согласованию. Антистресс — образовательная поддержка, не замена профессиональной помощи.",
  },
  es: {
    eyebrow: "HOLISTIC HOUSE · ACADEMIA",
    title: "Encuentra tu ruta de aprendizaje",
    description: "Explora Reiki, Temple Studies y antiestrés. Empieza gratis o elige un programa completo.",
    entryLead: "Empieza con un curso gratis, sigue un programa completo o asiste a un taller.",
    entryPrompt: "¿Por dónde quieres empezar?",
    finderPrompt: "¿Buscas un curso concreto?",
    videoTitle: "Explora las videolecciones",
    videoDescription: "Lecciones y prácticas organizadas por programa e idioma original.",
    searchLabel: "Buscar cursos",
    placeholder: "Reiki, Tantra o antiestrés…",
    searchButton: "Buscar curso",
    browse: "Elige tu curso",
    catalogLabel: "TODOS LOS PROGRAMAS",
    count: "opciones",
    results: "Opciones encontradas",
    paths: "EXPLORAR LA ACADEMIA",
    freeCourses: "Cursos gratis", freeDescription: "Lecciones breves que puedes comenzar hoy.",
    coachingLabel: "COACHING PERSONAL · SEPARADO DE LOS CURSOS",
    coachingMethods: "La planificación egipcia y griega está en la pestaña Coaching.",
    coachingDisclosure: "Reflexión autoguiada · sin cita en vivo · historial privado en tu cuenta.",
    coachingStart: "Empezar coaching",
    studyPrograms: "Programas de estudio", studyDescription: "Recorridos completos, niveles y materiales originales.",
    psimaster: "Cursos y vídeos de PsiMaster", psimasterShort: "Archivo PsiMaster", psimasterDescription: "Programas históricos originales en ruso, ahora accesibles en Holistic House. Su archivo no implica inscripción abierta.",
    psimasterVideos: "Videocursos originales", psimasterVideoDescription: "Abre las lecciones originales en ruso desde su propia página.",
    historical: "Programa histórico", archiveOnly: "Solo archivo", videoLesson: "Videolecciones",
    showAllLegacy: "Ver todos los cursos", showLessLegacy: "Mostrar menos",
    liveEvents: "Eventos en vivo", liveDescription: "Talleres y encuentros con fechas confirmadas.",
    noMatchesInGroup: "No hay coincidencias en esta sección.",
    noLiveEvents: "Aún no hay eventos próximos confirmados. Se publicarán cuando se confirmen las fechas.",
    viewAllEvents: "Ver todos los eventos", resultCount: "resultados",
    reset: "Mostrar todos",
    empty: "No encontramos cursos. Prueba otra búsqueda.",
    videoLink: "Ver videolecciones originales",
    back: "Volver a todos los cursos",
    note: "Las introducciones de Reiki son gratuitas; la iniciación personal requiere confirmación. OPORA es apoyo educativo, no atención clínica.",
  },
} as const;

const SEARCH_KEYWORDS: Record<string, string> = {
  "academy-free-personal-coaching": "coaching personal session Egyptian Greek Goal Planning египетское греческое планирование коучинг sesión coaching planificación egipcia griega",
  "academy-free-opora": "opora stress anti-stress antistress antiestrés stress relief стресс антистресс тревога опора 14 days 14 дней",
  "academy-featured-principles-energywork": "free energywork principles basics reiki practitioner study initiation tantra kundalini yggdrasil энергетическая работа основы рейки практик обучение инициация курс gratuito iniciación aprendizaje",
  "academy-featured-egypt-priesthood": "egypt egyptian osiris priesthood ancient temple egyptian mysticism egyptian gods египет жречество осирис жрецы видео курс мистерии egipto sacerdocio osiris",
  "academy-free-tantra-introduction": "tantra reiki level 1 free initiation тантра рейки первая ступень бесплатная инициация",
  "academy-free-yggdrasil-introduction": "reiki yggdrasil level 1 free initiation рейки иггдрасиль первая ступень",
  "academy-featured-yggdrasil": "dao yggdrasil reiki basic course training levels рейки иггдрасиль базовый курс",
  "academy-featured-tantra-reiki": "tantra reiki nine levels tantra рейки тантра ступени training",
  "academy-featured-kundalini-reiki": "kundalini reiki master кундалини рейки базовый курс",
  "academy-featured-temple-studies": "temple studies archetypes mysteries tarot runes храмовые традиции мистерии таро руны",
};

const searchTerms = (query: string) => query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
const matchesTerms = (text: string, terms: string[]) => terms.every((term) => text.toLocaleLowerCase().includes(term));


const EVENT_COPY = {
  en: { register: "Register", details: "Details", less: "Less details", workshop: "Workshop", online: "Online", programme: "Workshop programme" },
  ru: { register: "Записаться", details: "Подробнее", less: "Свернуть", workshop: "Мастер-класс", online: "Онлайн", programme: "Программа семинара" },
  es: { register: "Inscribirse", details: "Detalles", less: "Ocultar", workshop: "Taller", online: "En línea", programme: "Programa del taller" },
} as const;

function eventSchedule(event: PublicEvent, locale: PublicLocale): string {
  const date = new Date(event.startsAt);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(
      locale === "ru" ? "ru-RU" : locale === "es" ? "es-ES" : "en-CA",
      { dateStyle: "medium", timeStyle: "short", timeZone: event.timeZone },
    ).format(date);
  } catch {
    return "";
  }
}

function AcademyLiveEventList({ locale, events }: { locale: PublicLocale; events: readonly PublicEvent[] }) {
  const t = EVENT_COPY[locale];
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);

  return (
    <div className={styles.eventGrid} role="list" aria-label={COPY[locale].liveEvents}>
      {events.map((event) => {
        const expanded = expandedEvent === event.id;
        const detailsId = "academy-event-details-" + event.id;
        const location = event.format === "online" ? t.online : event.city || event.location || "";
        return (
          <article className={styles.eventCard} role="listitem" key={event.id} data-academy-live-event={event.id}>
            <div className={styles.eventUpper}>
              <div className={styles.eventPhoto}>
                {event.posterUrl ? (
                  <img src={event.posterUrl} alt="" loading="lazy" decoding="async" width={940} height={492} />
                ) : (
                  <CalendarDays size={32} strokeWidth={1.5} aria-hidden="true" />
                )}
              </div>
              <div className={styles.eventContent}>
                <span className={styles.eventType}>{t.workshop}</span>
                <h4>{event.title[locale]}</h4>
                <time dateTime={event.startsAt} className={styles.eventTime}>
                  <CalendarDays size={14} aria-hidden="true" />{eventSchedule(event, locale)}
                </time>
                {location ? <span className={styles.eventLocation}><MapPin size={14} aria-hidden="true" />{location}</span> : null}
                <p className={styles.eventExcerpt}>{event.description[locale]}</p>
                <div className={styles.eventActions}>
                  <button type="button" className={styles.eventDetailsButton}
                    aria-expanded={expanded} aria-controls={detailsId}
                    onClick={() => setExpandedEvent(expanded ? null : event.id)}>
                    {expanded ? t.less : t.details}<ChevronDown size={14} aria-hidden="true" />
                  </button>
                  <a className={styles.eventRegister} href={event.registrationHref}
                    target={event.registrationHref.startsWith("/") ? undefined : "_blank"}
                    rel={event.registrationHref.startsWith("/") ? undefined : "noopener noreferrer"}>
                    {t.register}<ArrowRight size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
            <div className={styles.eventExpanded} id={detailsId} hidden={!expanded}>
              <p>{event.description[locale]}</p>
              {event.highlights?.[locale]?.length ? (
                <>
                  <strong>{t.programme}</strong>
                  <ul>{event.highlights[locale].map((point, index) => <li key={index}>{point}</li>)}</ul>
                </>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function AcademyDiscovery({
  locale,
  view,
  items,
  coachingItem,
  legacyCourses,
  legacyVideos,
  label,
  events,
}: {
  locale: PublicLocale;
  view: AcademyView;
  items: AcademyCourseItem[];
  coachingItem: AcademyCourseItem;
  legacyCourses: AcademyArchiveButton[];
  legacyVideos: AcademyArchiveButton[];
  label: string;
  events: readonly PublicEvent[];
}) {
  const t = COPY[locale];
  const [query, setQuery] = useState("");
  const [showAllLegacy, setShowAllLegacy] = useState(false);
  const terms = useMemo(() => searchTerms(query), [query]);
  const matchedItems = useMemo(() => items.filter((item) =>
    matchesTerms([item.title, item.subtitle, item.description, SEARCH_KEYWORDS[item.id]].filter(Boolean).join(" "), terms),
  ), [items, terms]);
  const courseGroupTitle = {ru:"Курсы My Coach", en:"My Coach courses", es:"Cursos de Mi Coach"}[locale];
  const coachCourses = COACH_COURSE_IDS.flatMap(id => {
    const title = coachCourseTitle(id, locale);
    const href = coachCourseDetailsHref(locale, id);
    return href && matchesTerms([courseGroupTitle, title].join(" "), terms) ? [{id, title, href}] : [];
  });
  const matchedCoachingItem = useMemo(() =>
    matchesTerms([coachingItem.title, coachingItem.subtitle, coachingItem.description, SEARCH_KEYWORDS[coachingItem.id]].filter(Boolean).join(" "), terms)
      ? coachingItem : null,
  [coachingItem, terms]);
  const matchedLegacyCourses = useMemo(() => legacyCourses.filter((item) =>
    matchesTerms([item.title, item.id, "psimaster psi master псимастер архив"].join(" "), terms),
  ), [legacyCourses, terms]);
  const matchedLegacyVideos = useMemo(() => legacyVideos.filter((item) =>
    matchesTerms([item.title, item.id, "psimaster psi master псимастер видео"].join(" "), terms),
  ), [legacyVideos, terms]);
  const isSearching = Boolean(query.trim());
  const visibleLegacyCourses = isSearching || showAllLegacy ? matchedLegacyCourses : matchedLegacyCourses.slice(0, LEGACY_PREVIEW_COUNT);
  const freeItems = matchedItems.filter((item) => item.free);
  const studyItems = matchedItems.filter((item) => !item.free);
  const upcomingEvents = useMemo(() => {
    const now = Date.now();
    return events.filter((event) => (
      event.status === "published"
      && /(?:Z|[+-]\d{2}:\d{2})$/.test(event.startsAt)
      && Number.isFinite(Date.parse(event.startsAt))
      && Date.parse(event.startsAt) >= now
      && (event.registrationHref.startsWith("https://") || (event.registrationHref.startsWith("/") && !event.registrationHref.startsWith("//")))
    )).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }, [events]);
  const matchedEvents = useMemo(() => upcomingEvents.filter((event) =>
    matchesTerms([
      ...Object.values(event.title), ...Object.values(event.description),
      ...Object.values(event.highlights ?? {}).flat(), event.city, event.location,
      COPY.en.liveEvents, COPY.ru.liveEvents, COPY.es.liveEvents,
    ].filter(Boolean).join(" "), terms),
  ), [upcomingEvents, terms]);
  const skillsAlreadyCounted = coachCourses.some(course => course.id === "anti-stress-skills") && matchedItems.some(item => item.id === "academy-free-opora");
  const resultCount = coachCourses.length - Number(skillsAlreadyCounted) + matchedItems.length + (matchedCoachingItem ? 1 : 0) + matchedLegacyCourses.length + matchedLegacyVideos.length + matchedEvents.length;

  function scrollToResults() {
    const target = document.getElementById("academy-course-results");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    scrollToResults();
  }

  return (
    <>
      {view === "programs" ? (
        <section className={styles.journeyHero} aria-labelledby="academy-discovery-title" data-academy-first-screen>
          <Image src="/images/holistic-house/hero-olive-incense.webp" alt="" fill priority
            sizes="(max-width: 700px) 100vw, 1190px" className={styles.journeyBackdrop} />
          <div className={styles.journeyShade} aria-hidden="true" />
          <div className={styles.journeyInner}>
            <p className={styles.journeyEyebrow}><Sparkles size={17} aria-hidden="true" />{t.eyebrow}</p>
            <h1 id="academy-discovery-title">{t.title}</h1>
            <p className={styles.journeyLead}>{t.entryLead}</p>
            <h2 className={styles.journeyPrompt}>{t.entryPrompt}</h2>
            <nav className={styles.quickPaths} aria-label={t.paths}>
              <a className={styles.pathCard} href="#academy-free-courses" data-academy-path="free">
                <span className={styles.pathPhoto}>
                  <Image src="/images/holistic-house/reiki-practitioner-sunrise.webp" alt="" fill
                    sizes="(max-width: 700px) 100px, 330px" />
                </span>
                <span className={styles.pathCopy}>
                  <span className={styles.pathIcon}><BookOpen size={18} aria-hidden="true" /></span>
                  <strong>{t.freeCourses}</strong>
                  <small>{t.freeDescription}</small>
                </span>
                <ArrowRight className={styles.pathArrow} size={20} aria-hidden="true" />
              </a>
              <a className={styles.pathCard} href="#academy-study-programs" data-academy-path="study">
                <span className={styles.pathPhoto}>
                  <Image src="/academy/reiki-yggdrasil/source/temple-studies.png" alt="" fill
                    sizes="(max-width: 700px) 100px, 330px" />
                </span>
                <span className={styles.pathCopy}>
                  <span className={styles.pathIcon}><GraduationCap size={18} aria-hidden="true" /></span>
                  <strong>{t.studyPrograms}</strong>
                  <small>{t.studyDescription}</small>
                </span>
                <ArrowRight className={styles.pathArrow} size={20} aria-hidden="true" />
              </a>
              <a className={styles.pathCard} href="#academy-live-events" data-academy-path="events">
                <span className={styles.pathPhoto}>
                  <Image src="/images/holistic-house/video-posters/constellations-en-v1.webp" alt="" fill
                    sizes="(max-width: 700px) 100px, 330px" />
                </span>
                <span className={styles.pathCopy}>
                  <span className={styles.pathIcon}><CalendarDays size={18} aria-hidden="true" /></span>
                  <strong>{t.liveEvents}</strong>
                  <small>{t.liveDescription}</small>
                </span>
                <ArrowRight className={styles.pathArrow} size={20} aria-hidden="true" />
              </a>
            </nav>
          </div>
        </section>
      ) : (
        <section className={styles.hero} aria-labelledby="academy-discovery-title">
          <div className={styles.topline}>
            <p className={styles.eyebrow}><Sparkles aria-hidden="true" size={16} />{t.eyebrow}</p>
            <DiscoverySectionTabs locale={locale} active="courses" />
          </div>
          <h1 id="academy-discovery-title">{t.videoTitle}</h1>
          <p className={styles.intro}>{t.videoDescription}</p>
          <Link className={styles.videoButton} href="#academy-video-courses">
            {t.videoLink}<ArrowRight aria-hidden="true" size={18} />
          </Link>
        </section>
      )}
      {view === "programs" ? (
        <section className={styles.results} id="academy-programs" aria-label={label}>
          <AcademyMyCourses locale={locale} />
          <div className={styles.finder} data-academy-course-finder>
            <div className={styles.finderTop}>
              <h2>{t.finderPrompt}</h2>
              <DiscoverySectionTabs locale={locale} active="courses" />
            </div>
            <form className={styles.form} role="search" onSubmit={submitSearch}>
              <label className={styles.srOnly} htmlFor="academy-program-query">{t.searchLabel}</label>
              <input
                id="academy-program-query"
                type="search"
                className={styles.search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                maxLength={120}
                placeholder={t.placeholder}
                autoComplete="off"
              />
              <button className={styles.submit} type="submit">
                {t.searchButton}<Search aria-hidden="true" size={19} />
              </button>
            </form>
            {legacyCourses.length || legacyVideos.length ? (
              <a className={styles.archiveLink} href="#academy-psimaster-courses">
                <Archive size={16} aria-hidden="true" />{t.psimasterShort}<ArrowRight size={15} aria-hidden="true" />
              </a>
            ) : null}
          </div>
          <div id="academy-course-results" className={styles.listHeading}>
            <div>
              <p className={styles.listKicker}>{t.catalogLabel}</p>
              <h2>{isSearching ? t.results : t.browse}</h2>
            </div>
            {isSearching ? (
              <button type="button" className={styles.reset} onClick={() => setQuery("")}>{t.reset}</button>
            ) : (
              <span className={styles.count}>{items.length + legacyCourses.length + legacyVideos.length} {t.count}</span>
            )}
          </div>
          {isSearching && !resultCount ? <p className={styles.empty} role="status">{t.empty}</p> : null}

          {coachCourses.length > 0 && (
            <section className={styles.categoryGroup} aria-labelledby="academy-coach-courses">
              <div className={styles.categoryHeadingCopy}>
                <h3 id="academy-coach-courses"><Link href={`/${locale}/my-coach/programs`}>{courseGroupTitle}</Link></h3>
              </div>
              <ul className={styles.coachCourseList}>
                {coachCourses.map(course => <li key={course.id}><Link href={course.href} prefetch={false}>
                  {course.title}<ArrowRight size={16} aria-hidden="true"/>
                </Link></li>)}
              </ul>
            </section>
          )}
          {matchedCoachingItem ? (
            <section className={styles.coachingSpotlight} aria-labelledby="academy-personal-coaching-title" data-academy-coaching-session>
              <Link className={styles.coachingSpotlightPhoto} href={coachingItem.courseHref ?? coachingItem.href} prefetch={false} aria-label={coachingItem.title}>
                <Image src={coachingItem.image || "/images/holistic-house/report-lighthouse-coast.avif"} alt="" fill sizes="(max-width: 620px) 94px, 146px" />
              </Link>
              <div className={styles.coachingSpotlightBody}>
                <span className={styles.coachingSpotlightLabel}>{t.coachingLabel}</span>
                <h3 id="academy-personal-coaching-title">{coachingItem.title}</h3>
                <p>{coachingItem.description}</p>
                <p className={styles.coachingSpotlightMethods}>{t.coachingMethods}</p>
                <small>{t.coachingDisclosure}</small>
              </div>
              <Link className={styles.coachingSpotlightCTA} href={coachingItem.courseHref ?? coachingItem.href} prefetch={false}>
                {t.coachingStart}<ArrowRight aria-hidden="true" size={17} />
              </Link>
            </section>
          ) : null}
          <section className={styles.categoryGroup} id="academy-free-courses" aria-labelledby="academy-free-courses-title">
            <div className={styles.categoryHeading}>
              <span className={styles.categoryNumber} aria-hidden="true">1</span>
              <div className={styles.categoryHeadingCopy}>
                <h3 id="academy-free-courses-title">{t.freeCourses}</h3>
                <p>{t.freeDescription}</p>
              </div>
              <span className={styles.categoryCount}>{freeItems.length}</span>
            </div>
            {freeItems.length ? (
              <AcademyCourseCardList locale={locale} items={freeItems} label={t.freeCourses} />
            ) : isSearching ? <p className={styles.categoryEmpty}>{t.noMatchesInGroup}</p> : null}
          </section>

          <section className={styles.categoryGroup} id="academy-study-programs" aria-labelledby="academy-study-programs-title">
            <div className={styles.categoryHeading}>
              <span className={styles.categoryNumber} aria-hidden="true">2</span>
              <div className={styles.categoryHeadingCopy}>
                <h3 id="academy-study-programs-title">{t.studyPrograms}</h3>
                <p>{t.studyDescription}</p>
              </div>
              <span className={styles.categoryCount}>{studyItems.length}</span>
            </div>
            {studyItems.length ? (
              <AcademyCourseCardList locale={locale} items={studyItems} label={t.studyPrograms} />
            ) : isSearching ? <p className={styles.categoryEmpty}>{t.noMatchesInGroup}</p> : null}
          </section>

          {(matchedLegacyCourses.length > 0 || matchedLegacyVideos.length > 0) ? (
            <section className={styles.categoryGroup} id="academy-psimaster-courses" aria-labelledby="academy-psimaster-courses-title">
              <div className={styles.categoryHeading}>
                <span className={styles.categoryNumber} aria-hidden="true">3</span>
                <div className={styles.categoryHeadingCopy}>
                  <h3 id="academy-psimaster-courses-title">{t.psimaster}</h3>
                  <p>{t.psimasterDescription}</p>
                </div>
                <span className={styles.categoryCount}>{matchedLegacyCourses.length + matchedLegacyVideos.length}</span>
              </div>
              {matchedLegacyCourses.length > 0 ? (
                <>
                  <div id="academy-psimaster-course-grid">
                    <AcademyCourseCardList locale={locale} items={visibleLegacyCourses} label={t.psimaster} />
                  </div>
                  {!isSearching && matchedLegacyCourses.length > LEGACY_PREVIEW_COUNT ? (
                    <button type="button" className={styles.legacyToggle}
                      aria-controls="academy-psimaster-course-grid" aria-expanded={showAllLegacy}
                      onClick={() => setShowAllLegacy(!showAllLegacy)}>
                      {showAllLegacy ? t.showLessLegacy : `${t.showAllLegacy} (${matchedLegacyCourses.length})`}
                      <ChevronDown className={showAllLegacy ? styles.chevronUp : undefined} size={16} aria-hidden="true" />
                    </button>
                  ) : null}
                </>
              ) : null}
              {matchedLegacyVideos.length > 0 ? (
                <div className={styles.legacyVideos}>
                  <h4>{t.psimasterVideos}</h4>
                  <p>{t.psimasterVideoDescription}</p>
                  <AcademyCourseCardList locale={locale} items={matchedLegacyVideos} label={t.psimasterVideos} />
                </div>
              ) : null}
            </section>
          ) : null}

          <section className={styles.categoryGroup} id="academy-live-events" aria-labelledby="academy-live-events-title">
            <div className={styles.categoryHeading}>
              <span className={styles.categoryNumber} aria-hidden="true">{matchedLegacyCourses.length || matchedLegacyVideos.length ? "4" : "3"}</span>
              <div className={styles.categoryHeadingCopy}>
                <h3 id="academy-live-events-title">{t.liveEvents}</h3>
                <p>{t.liveDescription}</p>
              </div>
              <span className={styles.categoryCount}>{matchedEvents.length}</span>
            </div>
            {matchedEvents.length ? (
              <AcademyLiveEventList locale={locale} events={matchedEvents} />
            ) : <p className={styles.categoryEmpty}>{isSearching ? t.noMatchesInGroup : t.noLiveEvents}</p>}
            <Link className={styles.videoArchive} href={"/" + locale + "/events"}>
              {t.viewAllEvents}<ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>

          <p className={styles.note}>{t.note}</p>
          <Link className={styles.videoArchive} href={"/" + locale + "/academy?view=videos"}>
            {t.videoLink}<ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <p className={styles.back}><Link href={"/" + locale + "/academy"}>{t.back}<ArrowRight size={16} aria-hidden="true" /></Link></p>
      )}
    </>
  );
}
