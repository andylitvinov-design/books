import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BarChart3, BriefcaseBusiness, Star } from "lucide-react";
import { businessReportPdf } from "@/lib/app/business-daybook.mjs";
import { StandaloneBusinessProgram } from "@/components/app/profile-space-dashboard";
import { ShamanicaBusinessContent } from "@/components/shamanica-business-content";
import { ExtraHelpPanel } from "@/components/app/extra-help-panel";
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
  {id:"pro", title:"Extra", Icon:Star, tab:"extra-support", query:"?tab=extra-support", image:"reiki-week-world-tree-approved.webp",
    en:["Archetypal support","Business consulting with constellations and archetypal reflection."],ru:["Архетипическая поддержка","Бизнес-консалтинг, расстановки и архетипическая работа."],es:["Apoyo arquetípico","Consultoría empresarial, constelaciones y reflexión arquetípica."]},
] as const;
type BusinessFormat = typeof formats[number]["id"];
const formatCopy = {
  en:{title:"Business Growth Program",intro:"Choose the level of support for your business goals.",choose:"Choose your format",request:"Request Details",custom:"Need a custom path?",lead:"Get personal guidance for your business.",plan:"Get My Plan Now",pdf:"Details: PDF"},
  ru:{title:"Программа развития бизнеса",intro:"Выберите уровень поддержки для ваших бизнес-целей.",choose:"Выберите формат",request:"Запросить детали",custom:"Нужен индивидуальный путь?",lead:"Получите персональные рекомендации для бизнеса.",plan:"Получить мой план",pdf:"Детали: PDF"},
  es:{title:"Programa de crecimiento empresarial",intro:"Elige el nivel de apoyo para tus objetivos empresariales.",choose:"Elige tu formato",request:"Solicitar detalles",custom:"¿Necesitas un plan personalizado?",lead:"Recibe orientación personal para tu negocio.",plan:"Obtener mi plan",pdf:"Detalles: PDF (EN)"},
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
    <div className={styles.customPath} data-business-custom-path>
      <span className={styles.customPhoto} aria-hidden="true"/>
      <div><h3>{t.custom}</h3><p>{t.lead}</p><Link href={"/"+locale+"/services/business-consulting#business-offers"} prefetch={false} className={styles.customAction}>{t.plan}<ArrowRight size={17} aria-hidden="true"/></Link></div>
    </div>
    <a className={styles.pdfLink} href={businessReportPdf(locale)} hrefLang={locale==="ru"?"ru":"en"} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" data-business-report-pdf>{t.pdf}</a>
  </section>;
}


const businessProCopy = {
  en: {
    title: "Inner freedom to move toward your goal",
    intro: "Psycho-homeopathy for entrepreneurs and leaders: a personal consultation about internal barriers and professional goals.",
    heading: "Your personal Pro program",
    slides: [
      ["support-therapy-cabinet-hd.webp", "Identify internal barriers", "A personal assessment session to explore fear of failure, self-doubt, hesitation and patterns that hold you back in business."],
      ["distance-homeopathy.webp", "Individual psycho-homeopathy consultation", "Discuss the author's complementary approach, your symptoms, stress and tension, and traditional homeopathic remedy selection with a practitioner."],
      ["course-focus-mountain-boy.webp", "Confidence and decisive action", "Work on fear of taking the next step, doubts about decisions, and a realistic plan to act more confidently."],
      ["my-page-mountain-sunrise.webp", "Activity and leadership", "Define practical goals for initiative, motivation, communication and leadership. Choose a concrete action and review your progress."]
    ],
    note: "Homeopathy is a complementary approach. Reliable evidence does not establish that homeopathic remedies relieve anxiety or stress, improve leadership, or accelerate business results. It does not replace medical or psychological care.",
    cta: "Explore psycho-homeopathy"
  },
  ru: {
    title: "Внутренняя свобода на пути к цели",
    intro: "Психогомеопатия для предпринимателей и руководителей: личная консультация о внутренних стопорах и бизнес-целях.",
    heading: "Ваша персональная программа Pro",
    slides: [
      ["support-therapy-cabinet-hd.webp", "Диагностика внутренних стопоров", "Личная сессия: исследуем страх неудачи, неуверенность, сомнения и внутренние реакции, которые мешают двигаться к бизнес-цели."],
      ["distance-homeopathy.webp", "Индивидуальная психогомеопатия", "Обсуждаем авторский дополнительный подход, симптомы стресса и напряжения, а также традиционный индивидуальный подбор гомеопатических средств со специалистом."],
      ["course-focus-mountain-boy.webp", "Уверенность и решительность", "Работаем с боязнью следующего шага и сомнениями в решениях. Намечаем конкретные действия для более уверенного движения к цели."],
      ["my-page-mountain-sunrise.webp", "Активность и лидерство", "Определяем практические цели для инициативности, мотивации, коммуникации и лидерских качеств. Выбираем следующий шаг и отслеживаем прогресс."]
    ],
    note: "Гомеопатия — дополнительный подход. Нет надёжных доказательств, что гомеопатические средства снимают тревогу или стресс, усиливают лидерские способности или ускоряют бизнес-результаты. Они не заменяют медицинскую и психологическую помощь.",
    cta: "Подробнее о психогомеопатии"
  },
  es: {
    title: "Libertad interior para avanzar hacia tu objetivo",
    intro: "Psicohomeopatía para emprendedores y líderes: una consulta personal sobre bloqueos internos y objetivos profesionales.",
    heading: "Tu programa personal Pro",
    slides: [
      ["support-therapy-cabinet-hd.webp", "Identificar bloqueos internos", "Una sesión de evaluación personal para explorar el miedo al fracaso, las dudas, la inseguridad y los patrones que dificultan avanzar en tu negocio."],
      ["distance-homeopathy.webp", "Psicohomeopatía individual", "Comenta con un profesional el enfoque complementario del autor, los síntomas de estrés y tensión y la selección tradicional de remedios homeopáticos."],
      ["course-focus-mountain-boy.webp", "Confianza y decisión", "Trabaja el temor a dar el siguiente paso y las dudas al decidir. Define acciones concretas para avanzar con mayor confianza."],
      ["my-page-mountain-sunrise.webp", "Actividad y liderazgo", "Define objetivos prácticos de iniciativa, motivación, comunicación y liderazgo. Elige una acción concreta y revisa tu progreso."]
    ],
    note: "La homeopatía es un enfoque complementario. No hay pruebas fiables de que los remedios homeopáticos alivien la ansiedad o el estrés, mejoren el liderazgo o aceleren los resultados empresariales. No sustituyen la atención médica ni psicológica.",
    cta: "Conocer la psicohomeopatía"
  }
} as const;

function BusinessProLanding({locale}: {locale:PublicLocale}) {
  const t = businessProCopy[locale];
  return <section className={styles.proLanding} data-business-advanced-support data-business-pro-landing aria-label={t.heading}>
    <h2>{t.heading}</h2>
    {t.slides.map(([photo,title,description],index)=><article className={styles.proSlide} key={photo} data-business-pro-slide={index+1}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={"/images/holistic-house/"+photo} alt="" loading="lazy" width={640} height={360}/>
      <div><h3>{title}</h3><p>{description}</p></div>
    </article>)}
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
  const format: BusinessFormat = query?.tab === "advanced" ? "advanced" : query?.tab === "extra-support" || query?.tab === "pro" ? "pro" : "basic";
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
        formatTitle={format==="advanced"?businessProCopy[locale].title:ft.title} formatIntro={format==="advanced"?businessProCopy[locale].intro:ft.intro} formatRequest={ft.request}
        businessOverview={format==="advanced"?null:<BusinessFormatOverview locale={locale} format={format}/> }
        businessSupplement={format==="advanced"?<BusinessProLanding locale={locale}/>:extra?<section data-business-extra-support aria-label={t.extra}>
          <ExtraHelpPanel locale={locale} variant="business" />
          <details className={styles.extraCatalogue} data-business-extra-catalogue>
            <summary>{locale==="ru"?"Все бизнес-услуги и подбор поддержки":locale==="es"?"Todos los servicios y opciones de apoyo":"All business tools & services"}</summary>
            <ShamanicaBusinessContent locale={locale} />
          </details>
        </section>:null}/>
      {format==="basic" && <BusinessVideoTestimonials locale={locale}/>}
      </div>
    </div>
  </main>;
}
