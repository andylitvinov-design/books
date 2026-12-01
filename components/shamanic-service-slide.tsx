import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import type { ShamanicLandingSlide } from "@/lib/shamanic-landing-slides";
import styles from "./shamanic-service-slide.module.css";

export function ShamanicServiceSlide({ slide, locale }: {
  slide: ShamanicLandingSlide;
  locale: PublicLocale;
}) {
  const t = slide.copy[locale];
  const href = slide.destination.startsWith("#") ? slide.destination : `/${locale}/${slide.destination}`;
  const content = <>{t.action}<ArrowRight size={19} aria-hidden="true" /></>;
  return (
    <section className={styles.slide} id={slide.id} data-shamanic-slide={slide.id}
      aria-labelledby={slide.id + "-title"} tabIndex={-1}>
      <div className={styles.photo}>
        <Image src={slide.image} alt="" fill sizes="(min-width: 760px) 440px, 100vw" />
      </div>
      <div className={styles.body}>
        <h2 id={slide.id + "-title"}>{t.title}</h2>
        <p>{t.description}</p>
        {href.startsWith("#")
          ? <a href={href} data-shamanic-slide-cta className={styles.action}>{content}</a>
          : <Link href={href} data-shamanic-slide-cta className={styles.action} prefetch={false}>{content}</Link>}
      </div>
    </section>
  );
}
