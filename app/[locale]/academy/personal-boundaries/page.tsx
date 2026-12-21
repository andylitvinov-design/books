import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { metadataBaseFor } from "@/data/site-metadata";
import BoundariesLanding, { boundariesRoute, copy } from "./landing";
import { PublicSiteHeader } from "@/components/public-site-header";
import { DiscoverySectionTabs } from "@/components/discovery-section-tabs";
import growth from "@/components/public-growth-courses.module.css";
import "./landing.css";

const locales = ["ru", "en", "es"] as const;
type Locale = typeof locales[number];
type Props = { params: Promise<{ locale: string }> };
function valid(locale: string): locale is Locale { return locales.some((item) => item === locale); }
export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!valid(locale)) return {};
  return {
    metadataBase: metadataBaseFor(),
    title: `${copy[locale].title} | Holistic House`,
    description: copy[locale].lead,
    alternates: {
      canonical: boundariesRoute(locale),
      languages: { ru: boundariesRoute("ru"), en: boundariesRoute("en"), es: boundariesRoute("es"), "x-default": boundariesRoute("en") },
    },
  };
}
export default async function Page({ params }: Props) {
  const { locale } = await params;
  if (!valid(locale)) notFound();
  return <BoundariesLanding locale={locale} growth={growth} header={<PublicSiteHeader locale={locale} showAssessmentStrip={false}/>} discovery={<DiscoverySectionTabs locale={locale} active="courses"/>}/>;
}
