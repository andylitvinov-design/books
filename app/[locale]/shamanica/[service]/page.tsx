import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { isPublicLocale } from "@/data/academy/catalog";
import { metadataBaseFor } from "@/data/site-metadata";
import { ShamanicaHeader } from "@/components/shamanica-mobile";
import { ShamanicQuestion } from "@/components/shamanic-question";
import shell from "@/components/shamanica-mobile.module.css";
import styles from "@/components/shamanic-service.module.css";
import { isShamanicServiceId, personalSubcategories, shelfCatalog, shamanicServiceHref } from "@/lib/shamanica-personal-catalog";
import { getShamanicServiceCopy } from "@/lib/shamanica-service-hints";
import { shamanicaCategoryHref } from "@/lib/shamanica-recommendations.mjs";

type Props = { params: Promise<{ locale: string; service: string }> };
const labels = {
  en: { back: "All Shamanic practices", options: "Explore this practice", all: "View all options" },
  ru: { back: "Все практики Shamanic", options: "Практики этого направления", all: "Смотреть все варианты" },
  es: { back: "Todas las prácticas de Shamanic", options: "Explora esta práctica", all: "Ver todas las opciones" },
};

async function resolvePage(params: Props["params"]) {
  const { locale, service } = await params;
  if (!isPublicLocale(locale) || !isShamanicServiceId(service)) notFound();
  const card = shelfCatalog.find(item => item.id === service);
  if (!card) notFound();
  return { locale, service, card, copy: getShamanicServiceCopy(service, locale) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, service, card, copy } = await resolvePage(params);
  return {
    metadataBase: metadataBaseFor(),
    title: card.title[locale],
    description: copy.description,
    alternates: {
      canonical: shamanicServiceHref(locale, service),
      languages: {
        en: shamanicServiceHref("en", service), ru: shamanicServiceHref("ru", service),
        es: shamanicServiceHref("es", service), "x-default": shamanicServiceHref("en", service),
      },
    },
  };
}

export default async function ShamanicServicePage({ params }: Props) {
  const { locale, service, card, copy } = await resolvePage(params);
  const t = labels[locale];
  const allOptions = service === "mysteries"
    ? "/" + locale + "/academy/mysteries"
    : shamanicaCategoryHref(locale, card.category);
  return (
    <main lang={locale} className={shell.page} data-shamanica-mobile data-shamanica-audience="self">
      <div className={shell.container}>
        <ShamanicaHeader locale={locale} service={service} />
        <article className={styles.panel} data-shamanic-detail={service}>
          <Link className={styles.back} href={"/" + locale + "/shamanica"} prefetch={false}>
            <ArrowLeft size={17} aria-hidden="true" />{t.back}
          </Link>
          <header className={styles.intro}>
            <span className={styles.photo} aria-hidden="true" />
            <h1>{card.title[locale]}</h1>
          </header>
          <p className={styles.description}>{copy.description}</p>
          <ShamanicQuestion key={locale + "/" + service} locale={locale} service={service} examples={copy.examples} />
          <section className={styles.options} aria-labelledby="practice-list">
            <h2 id="practice-list">{t.options}</h2>
            <ul>{personalSubcategories[service].map(option =>
              <li key={option.title.en}><Link href={"/" + locale + "/" + option.path} prefetch={false}>
                {option.title[locale]}<ArrowRight size={17} aria-hidden="true" />
              </Link></li>
            )}</ul>
            <Link className={styles.all} href={allOptions} prefetch={false}>{t.all}<ArrowRight size={16} aria-hidden="true" /></Link>
          </section>
        </article>
      </div>
    </main>
  );
}
