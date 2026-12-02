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
  {id:"advanced", title:"Advanced", Icon:BarChart3, tab:"advanced", query:"?tab=advanced", image:"course-focus-mountain-boy.webp",
    en:["Consulting + deeper support","Business coaching, inner resources activation and optional psycho-homeopathy."],ru:["Консалтинг + углублённая поддержка","Бизнес-коучинг, активация внутренних ресурсов и опциональная психогомеопатия."],es:["Consultoría + apoyo adicional","Coaching empresarial, activación de recursos internos y psicohomeopatía opcional."]},
  {id:"pro", title:"Pro", Icon:Star, tab:"extra-support", query:"?tab=extra-support", image:"reiki-week-world-tree-approved.webp",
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
        formatTitle={ft.title} formatIntro={ft.intro} formatRequest={ft.request}
        businessOverview={<BusinessFormatOverview locale={locale} format={format}/>}
        businessSupplement={format==="advanced"?<section data-business-advanced-support aria-label={formats[1][locale][0]}><ExtraHelpPanel locale={locale} variant="business" onlyDirection="homeopathy"/></section>:extra?<section data-business-extra-support aria-label={t.extra}>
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
