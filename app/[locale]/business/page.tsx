import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BriefcaseBusiness, Star } from "lucide-react";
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
  const extra = query?.tab === "extra-support";
  const t = copy[locale], href = "/" + locale + "/business";
  return <main className={styles.page} lang={locale} data-business-landing data-business-active-tab={extra ? "extra-support" : "consulting"}>
    <PublicSiteHeader locale={locale} showAssessmentStrip={false} />
    <div className={supportStyles.root + " " + supportStyles.programRoot + " " + styles.shell}>
      <SupportBrandBar locale={locale} destination="business" extraSupport={extra} />
      <div className={supportStyles.programScreen + " " + styles.paper} data-business-program-screen>
      <nav className={styles.tabs} aria-label={t.title} data-business-top-tabs>
        <Link href={href} data-business-tab="consulting" aria-current={!extra ? "page" : undefined} prefetch={false}><BriefcaseBusiness size={24} aria-hidden="true" />{t.consulting}</Link>
        <Link href={href + "?tab=extra-support"} data-business-tab="extra-support" aria-current={extra ? "page" : undefined} prefetch={false}><Star size={24} aria-hidden="true" />{t.extra}</Link>
      </nav>
      {extra ? <section data-business-extra-support aria-label={t.extra}>
        <ExtraHelpPanel locale={locale} variant="business" />
        <details className={styles.extraCatalogue} data-business-extra-catalogue>
          <summary>{locale==="ru"?"Все бизнес-услуги и подбор поддержки":locale==="es"?"Todos los servicios y opciones de apoyo":"All business tools & services"}</summary>
          <ShamanicaBusinessContent locale={locale} />
        </details>
      </section> : <><StandaloneBusinessProgram locale={locale} /><BusinessVideoTestimonials locale={locale} /></>}
      </div>
    </div>
  </main>;
}
