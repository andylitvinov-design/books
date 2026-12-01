import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, Star } from "lucide-react";
import { ProfileSpaceDashboard } from "@/components/app/profile-space-dashboard";
import { ShamanicaBusinessContent } from "@/components/shamanica-business-content";
import { PublicSiteHeader } from "@/components/public-site-header";
import { publicLocales, type PublicLocale } from "@/lib/public-locales";
import { metadataBaseFor } from "@/data/site-metadata";
import styles from "./page.module.css";

const copy = {
  en: { title: "Business Support", lead: "Consulting · Extra Support", consulting: "Consulting", extra: "Extra Support", extraLead: "Additional tools and practical support for your business.", back: "Back to My Coach" },
  ru: { title: "Поддержка бизнеса", lead: "Консалтинг · Дополнительная поддержка", consulting: "Консалтинг", extra: "Доп. поддержка", extraLead: "Дополнительные инструменты и форматы поддержки вашего бизнеса.", back: "Назад к коучам" },
  es: { title: "Apoyo empresarial", lead: "Consultoría · Apoyo adicional", consulting: "Consultoría", extra: "Apoyo adicional", extraLead: "Herramientas adicionales y apoyo práctico para tu negocio.", back: "Volver a los coaches" },
} as const;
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
    <PublicSiteHeader locale={locale} />
    <div className={styles.shell}>
      <header className={styles.heading}>
        <Link href={"/" + locale + "/my-coach"} className={styles.back} aria-label={t.back} prefetch={false}><ArrowLeft size={23} aria-hidden="true" /></Link>
        <div><p className={styles.title}><BriefcaseBusiness size={29} aria-hidden="true" />{t.title}</p><p className={styles.lead}>{t.lead}</p></div>
      </header>
      <nav className={styles.tabs} aria-label={t.title} data-business-top-tabs>
        <Link href={href} data-business-tab="consulting" aria-current={!extra ? "page" : undefined} prefetch={false}><BriefcaseBusiness size={24} aria-hidden="true" />{t.consulting}</Link>
        <Link href={href + "?tab=extra-support"} data-business-tab="extra-support" aria-current={extra ? "page" : undefined} prefetch={false}><Star size={24} aria-hidden="true" />{t.extra}</Link>
      </nav>
      {extra ? <section data-business-extra-support aria-label={t.extra}>
        <header className={styles.extraHero}><h1>{t.extra}</h1><p>{t.extraLead}</p></header>
        <ShamanicaBusinessContent locale={locale} />
      </section> : <ProfileSpaceDashboard locale={locale} root={"/" + (locale === "es" ? "en" : locale) + "/app"} embeddedSection="business" homeDiscovery={true} businessStandalone={true} />}
    </div>
  </main>;
}
