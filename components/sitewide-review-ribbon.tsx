"use client";

import { isShamanicPracticePage } from "@/lib/shamanica-route-scope";
import Link from "next/link";
import { useDocumentPathname } from "./document-pathname";
import { ArrowRight, Sparkles } from "lucide-react";
import styles from "./sitewide-antistress-banner.module.css";

type Locale = "ru" | "en" | "es";

// The global ribbon remains server-rendered as before. Contextual test
// offers and their image/catalog dependencies are not part of this entry.
const copy = {
  ru: { eyebrow: "ЛИЧНАЯ ДИАГНОСТИКА · БЕСПЛАТНО", detail: "Анкета + рисунок · личный письменный разбор", cta: "Получить разбор" },
  en: { eyebrow: "FREE PERSONAL SITUATION REVIEW", detail: "Short form + drawing · personal written feedback", cta: "Get free review" },
  es: { eyebrow: "ANÁLISIS PERSONAL GRATUITO", detail: "Formulario + dibujo · informe personal por escrito", cta: "Solicitar gratis" },
} as const;

// The ribbon is sitewide, but never interrupts full-screen lessons,
// questionnaire execution, private results, sensitive reports or admin workflows.
/** Restore the original top navy/burgundy bar independently of the compact course offers. */
const isDistractionSensitivePage = (pathname: string) =>
  /^\/(?:ru|en|es)\/install\/?$/.test(pathname) ||
  // My Space replaces the public homepage header and review ribbon on all locales.
  pathname === "/" || /^\/(?:ru|en|es)\/?$/.test(pathname) ||
  // Shamanic and its business page have their own compact hero and guided quiz.
  isShamanicPracticePage(pathname) ||
  // My Reiki is a course-first app destination, with the same chrome as Profile.
  /^\/(?:ru|en|es)\/academy\/principles-of-energywork(?:\/|$)/.test(pathname) ||
  /^\/(?:ru|en|es)\/academy\/reiki\/yggdrasil\/higher-magic\/?$/.test(pathname) ||
  // MyTube is a video-first dark destination; no generic review promotion over the feed.
  /^\/(?:ru|en|es)\/mytube\/?$/.test(pathname) ||
  // Both program-first destinations have their own compact branded header.
  /^\/(?:ru|en|es)\/(?:services|business)\/?$/.test(pathname) ||
  // The alternative Support screen is an immersive mobile application.
  // Suppress the sitewide promo ribbon only there; standard Support keeps it.
  /^\/(?:ru|en|es)\/holistic-support\/mobile(?:\/|$)/.test(pathname) ||
  // Video Studio has an approved compact header and six-tab top player.
  // Do not displace its first viewport with the global free-review ribbon.
  /^\/(?:ru|en|es)\/holistic-support\/mandala\/?$/.test(pathname) ||
  // The standalone practitioner mockup has its own hero and must open at the header.
  /^\/(?:ru|en|es)\/practice\/?$/.test(pathname) ||
  // The private practitioner editor shares the new minimal header and dock.
  /^\/(?:ru|en|es)\/app\/practice\/?$/.test(pathname) ||
  // My Space is video-first: leave its first viewport for the player and real actions.
  /^\/(?:ru|en|es)\/app\/portrait\/?$/.test(pathname) ||
  // The signed-in Orders / Clients Messenger is an app, not a marketing page.
  /^\/(?:ru|en|es)\/app\/messages\/?$/.test(pathname) ||
  /^\/(?:admin|api|document-preview|privacy|terms)(?:\/|$)/.test(pathname) ||
  /^\/(?:ru|en|es)\/academy\/reiki\/yggdrasil\/free-initiation\/?$/.test(pathname) ||
  // Keep the fire landing hero and its CTA inside the first phone viewport.
  /^\/(?:ru|en|es)\/academy\/reiki\/kundalini-reiki\/?$/.test(pathname) ||
  // A referral ribbon pointing to this same free-review page wastes the first mobile viewport.
  /^\/(?:ru|en|es)\/services\/free-situation-review\/?$/.test(pathname) ||
  // Coaching can enter a safety hold; keep promotional offers out of the private session.
  /^\/(?:ru|en|es)\/app\/coaching(?:\/|$)/.test(pathname) ||
  /^\/(?:ru|en|es)\/coaching\/?$/.test(pathname) ||
  /^\/(?:ru|en|es)\/my-coach\/?$/.test(pathname) ||
  // A coach profile is a dedicated media-first destination, not a marketing page.
  /^\/(?:ru|en|es)\/my-coach\/profile\/[a-z0-9-]+\/?$/.test(pathname) ||
  /^\/(?:ru|en|es)\/my-coach\/programs(?:\/|$)/.test(pathname) ||
  /^\/(?:ru|en|es)\/coaching\/sessions\/?$/.test(pathname) ||
  // Human coaching dialogue is first-screen video + chat, not a marketing landing.
  /^\/(?:ru|en|es)\/my-coach\/real\/[a-z0-9-]+\/?$/.test(pathname) ||
  (/^\/(?:ru|en|es)\/client(?:\/|$)/.test(pathname) && !/^\/(?:en|ru)\/client(?:\/tests)?\/?$/.test(pathname)) ||
  /^\/(?:ru|en|es)\/(?:report|prescriptions)(?:\/|$)/.test(pathname) ||
  /^\/(?:ru|en|es)\/app\/(?:course|runs|results|documents|settings|privacy)(?:\/|$)/.test(pathname);

export function SitewideAntistressBanner({ initialLocale = "en" }: { initialLocale?: Locale }) {
  const pathname = useDocumentPathname() || "";
  if (isDistractionSensitivePage(pathname)) return null;
  const match = pathname.match(/^\/(ru|en|es)(?:\/|$)/);
  const locale = (match?.[1] as Locale | undefined) ?? initialLocale;
  const t = copy[locale] || copy.en;
  return (
    <aside className={styles.ribbon} data-sitewide-antistress-banner data-sitewide-personal-review-banner aria-label={t.eyebrow}>
      <div className={styles.inner}>
        <Link className={styles.name} href={"/" + locale + "/services/free-situation-review"} prefetch={false} aria-label={t.eyebrow}><Sparkles size={15} aria-hidden="true" />{t.eyebrow}<ArrowRight size={14} aria-hidden="true" /></Link>
        <span className={styles.detail}>{t.detail}</span>
        <Link className={styles.cta} href={`/${locale}/services/free-situation-review`} prefetch={false}>
          {t.cta}<ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
