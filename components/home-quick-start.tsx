import type { PublicLocale } from "@/lib/public-locales";
import { getSiteNavigation, navigationCopy } from "@/lib/site-navigation-model";
import styles from "./home-quick-start.module.css";

const copy = {
  ru: { heading: "Что вам сейчас актуально?", welcome: "Выберите раздел. Можно начать сразу.", mysteries: "Мистерии", artifacts: "Артефакты", mytube: "Видео" },
  en: { heading: "What matters to you today?", welcome: "Choose a section to get started.", mysteries: "Mysteries", artifacts: "Artifacts", mytube: "Videos" },
  es: { heading: "¿Qué necesitas hoy?", welcome: "Elige una sección para empezar.", mysteries: "Misterios", artifacts: "Artefactos", mytube: "Vídeos" },
} as const;

// Server-rendered navigation on the root entry. Plain links remain usable
// when JavaScript or a deployment-specific chunk is unavailable.
export function HomeQuickStart({ locale }: { locale: PublicLocale }) {
  const t = copy[locale];
  const nav = navigationCopy[locale];
  const prefix = "/" + locale;
  const links = [
    { id:"my-coach", label:nav["my-coach"], href:prefix + "/my-coach" },
    { id:"tests", label:nav.tests, href:prefix + "/tests" },
    { id:"practice", label:nav.practice, href:prefix + "/practice" },
    { id:"services", label:nav.services, href:prefix + "/services" },
    ...getSiteNavigation(locale).filter(item => item.id !== "home" && item.id !== "cabinet"),
    { id:"mysteries", label:t.mysteries, href:prefix + "/academy/principles-of-energywork?section=mysteries" },
    { id:"artifacts", label:t.artifacts, href:prefix + "/services?resource=artifacts" },
    { id:"mytube", label:t.mytube, href:prefix + "/mytube" },
  ];
  return (
    <section className={styles.welcome} lang={locale} aria-labelledby="home-quick-start-title" data-home-quick-start>
      <p className={styles.brand}>Holistic House</p>
      <h1 id="home-quick-start-title">{t.heading}</h1>
      <p className={styles.prompt}>{t.welcome}</p>
      <nav aria-label={t.heading}>
        <ul className={styles.links}>
          {links.map(({ id, href, label }) => <li key={id}><a href={href}>{label}</a></li>)}
        </ul>
      </nav>
      <form aria-label={nav.language} className={styles.languages} action="/" method="get">
        <button name="welcome" value="en" lang="en" aria-current={locale==="en"?"page":undefined}>English</button>
        <button name="welcome" value="ru" lang="ru" aria-current={locale==="ru"?"page":undefined}>Русский</button>
        <button name="welcome" value="es" lang="es" aria-current={locale==="es"?"page":undefined}>Español</button>
      </form>
    </section>
  );
}
