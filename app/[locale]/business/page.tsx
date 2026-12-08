import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BriefcaseBusiness, Target } from "lucide-react";
import { StandaloneBusinessProgram, StandalonePersonalGoalProgram } from "@/components/app/profile-space-dashboard";
import { archivedTestimonialPosterFor, testimonialVideos } from "@/components/personal-testimonials";
import { SiteVideoPlayer } from "@/components/site-video-player";
import { PublicSiteHeader } from "@/components/public-site-header";
import { SupportBrandBar } from "@/components/services-assist-quiz";
import supportStyles from "@/components/services-assist-quiz.module.css";
import { publicLocales, type PublicLocale } from "@/lib/public-locales";
import { metadataBaseFor } from "@/data/site-metadata";
import styles from "./page.module.css";

const copy = {
  en: { title: "Consulting", extraLead: "Business and personal goal consulting." },
  ru: { title: "Консалтинг", extraLead: "Консалтинг для бизнеса и личных целей." },
  es: { title: "Consultoría", extraLead: "Consultoría para objetivos empresariales y personales." },
} as const;
const formats = [
  {id:"basic", title:{en:"Business Goal",ru:"Бизнес-цель",es:"Meta empresarial"}, Icon:BriefcaseBusiness, tab:"consulting", query:"", image:"support-business-choice-photos-hd.webp",
    en:["8-session business program","Structure your direction, priorities and action plan."],ru:["8 сессий бизнес-программы","Направление, приоритеты и план действий."],es:["Programa empresarial de 8 sesiones","Define tu rumbo, prioridades y plan de acción."]},
  {id:"advanced", title:{en:"Personal Goal",ru:"Личная цель",es:"Meta personal"}, Icon:Target, tab:"personal-goal", query:"?tab=personal-goal", image:"my-page-mountain-sunrise.webp",
    en:["8 Sessions — Goal Program","Situation review, clarity, action and progress."],ru:["8 сессий — программа к цели","Анализ ситуации, ясность, план и движение к цели."],es:["8 sesiones — programa de metas","Revisión de la situación, claridad, acción y progreso."]},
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
        <span className={styles.formatCopy}><strong>{item.title[locale]}</strong><b>{item[locale][0]}</b><small>{item[locale][1]}</small></span>
        <ArrowRight size={21} aria-hidden="true"/>
      </Link>)}
    </div>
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

type Props = { params: Promise<{ locale: string }>; searchParams?: Promise<{ tab?: string | string[]; tradition?: string | string[] }> };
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
  const format: BusinessFormat = query?.tab === "personal-goal" || query?.tab === "advanced" ? "advanced" : "basic";
  const ft = formatCopy[locale];
  const href = "/" + locale + "/business";
  const tradition = query?.tradition === "greek" || query?.tradition === "egyptian" || query?.tradition === "talisman" ? query.tradition : "about";
  const traditions = [{id:"about",en:"About",ru:"О программе",es:"Acerca de"},{id:"greek",en:"Greek",ru:"Греческая",es:"Griega"},{id:"egyptian",en:"Egyptian",ru:"Египетская",es:"Egipcia"},{id:"talisman",en:"Talisman",ru:"Талисман",es:"Talismán"}] as const;
  const topTabs = <nav className={styles.tabs} aria-label={ft.choose} data-business-top-tabs>
    {formats.map(({id,title,Icon,tab,query})=><Link key={id} href={href+query} data-business-tab={tab} data-business-format-tab={id} aria-current={format===id?"page":undefined} prefetch={false}><Icon size={24} aria-hidden="true"/>{title[locale]}</Link>)}
  </nav>;
  return <main className={styles.page} lang={locale} data-business-landing data-business-active-tab={format==="advanced"?"personal-goal":"consulting"} data-business-format={format}>
    <PublicSiteHeader locale={locale} showAssessmentStrip={false} />
    <div className={supportStyles.root + " " + supportStyles.programRoot + " " + styles.shell}>
      <SupportBrandBar locale={locale} destination="business" businessAdvanced={format==="advanced"} />
      {format==="advanced" && <div className={styles.goalNav} data-personal-goal-top-nav>
        {topTabs}
        <nav className={styles.tabs+" "+styles.traditionTabs} aria-label={{en:"Personal goal program",ru:"Программа личной цели",es:"Programa de meta personal"}[locale]} data-personal-goal-tradition-tabs>
          {traditions.map(item=><Link key={item.id} href={href+"?tab=personal-goal"+(item.id==="about"?"":"&tradition="+item.id)} data-personal-goal-tradition={item.id} aria-current={tradition===item.id?"page":undefined} prefetch={false}>{item[locale]}</Link>)}
        </nav>
      </div>}
      <div className={supportStyles.programScreen + " " + styles.paper} data-business-program-screen>
      {format==="basic" && topTabs}
      {format==="basic" ? <>
        <StandaloneBusinessProgram locale={locale} businessFormat="basic"
          formatTitle={ft.title} formatIntro={ft.intro} formatRequest={ft.request}
          businessOverview={<BusinessFormatOverview locale={locale} format={format}/>}/>
        <BusinessVideoTestimonials locale={locale}/>
      </> : <StandalonePersonalGoalProgram locale={locale} goalTradition={tradition}/>}
      </div>
    </div>
  </main>;
}
