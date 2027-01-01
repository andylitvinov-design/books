import Image from "next/image";
import { StaticPortrait } from "./static-portrait";
import { ArrowRight } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import type { ShamanicLandingSlide } from "@/lib/shamanic-landing-slides";
import styles from "./shamanic-service-slide.module.css";

export function ShamanicServiceSlide({ slide, locale }: {
  slide: ShamanicLandingSlide;
  locale: PublicLocale;
}) {
  const t = slide.copy[locale];
  const href = `/${locale}/${slide.destination}`;
  return (
    <section className={styles.slide} id={slide.id} data-shamanic-slide={slide.id}
      aria-labelledby={slide.id + "-title"} tabIndex={-1}>
      <div className={styles.photo}>
        {slide.image === "/images/holistic-house/andy-about.png"
          ? <StaticPortrait src={slide.image} alt="" fill sizes="(min-width: 760px) 440px, 100vw" />
          : <Image src={slide.image} alt="" fill sizes="(min-width: 760px) 440px, 100vw" />}
      </div>
      <div className={styles.body}>
        <h2 id={slide.id + "-title"}>{t.title}</h2>
        <p>{t.description}</p>
        <a href={href} data-shamanic-slide-cta className={styles.action}>
          {t.action}<ArrowRight size={19} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
