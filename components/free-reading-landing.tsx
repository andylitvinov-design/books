import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Compass, Footprints, Layers, ScanSearch, Waypoints } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import { TelegramDiagnosticEntry } from "./telegram-diagnostic-entry";
import styles from "./readings-panel.module.css";

const copy = {
  en: {
    title: "Free Reading",
    lead: "Ask one question. Andrey will reply in writing, free of charge.",
    heading: "What’s included",
    points: [
      "A closer look at the decision or situation on your mind.",
      "Patterns you may have missed and strengths you can draw on.",
      "One practical step you can try next.",
    ],
    order: "Order",
    hint: "Choose Telegram or WhatsApp. No call or payment required.",
    explore: "Explore the I Ching on your own",
  },
  ru: {
    title: "Бесплатный разбор",
    lead: "Задайте один вопрос и получите личный письменный ответ Андрея.",
    heading: "Что входит в диагностику",
    points: [
      "Разберём, что для вас сейчас главное в этой ситуации.",
      "Выясним, что мешает и на что можно опереться.",
      "Наметим первый шаг, который вы можете сделать сами.",
    ],
    order: "Заказать",
    hint: "Выберите Telegram или WhatsApp. Без оплаты и созвона.",
    explore: "Самостоятельное чтение И‑Цзин",
  },
  es: {
    title: "Lectura gratuita",
    lead: "Haz una pregunta. Andrey te responderá personalmente por escrito.",
    heading: "Qué incluye",
    points: [
      "Una mirada a lo que más importa en tu situación.",
      "Patrones que quizá no hayas visto y fortalezas que puedes aprovechar.",
      "Un paso concreto que puedes dar.",
    ],
    order: "Solicitar",
    hint: "Elige Telegram o WhatsApp. Sin coste ni llamada.",
    explore: "Consulta el I Ching por tu cuenta",
  },
} as const;

const icons = [ScanSearch, Waypoints, Footprints];

export function FreeReadingLanding({ locale }: { locale: PublicLocale }) {
  const t = copy[locale];
  return (
    <section className={styles.panel} data-free-reading-landing aria-labelledby="reiki-service-title">
      <header className={styles.hero}>
        <Image src="/images/holistic-house/ideas-pine-reference.webp" alt="" fill unoptimized priority
          sizes="(max-width: 820px) 100vw, 820px" />
        <div className={styles.heroCopy}>
          <h1 id="reiki-service-title"><Layers aria-hidden="true" />{t.title}</h1>
          <p>{t.lead}</p>
        </div>
      </header>
      <details className={styles.order} data-free-reading-order>
        <summary className={styles.cta}>{t.order}<ChevronDown aria-hidden="true" size={20} /></summary>
        <TelegramDiagnosticEntry locale={locale} compact />
      </details>
      <p className={styles.orderHint}>{t.hint}</p>
      <h2 className={styles.heading}>{t.heading}</h2>
      <ul className={styles.benefits}>
        {t.points.map((point, index) => {
          const Icon = icons[index];
          return <li key={point}><Icon aria-hidden="true" />{point}</li>;
        })}
      </ul>
      <Link className={styles.selfReading} href={`/${locale}/holistic-support#dao-guidance`} prefetch={false}>
        <Compass size={18} aria-hidden="true" />{t.explore}
      </Link>
    </section>
  );
}
