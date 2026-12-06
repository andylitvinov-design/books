import Link from "next/link";
import { Sun, BookOpen, GraduationCap, Sparkles, Bot, Layers, Flame, Gem } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import { reikiProgramHref, reikiSectionHref } from "@/lib/reiki-navigation";
import reikiStyles from "./reiki-service-sections.module.css";
import styles from "./shamanica-mobile.module.css";

const programs = [
  { id: "free", label: "Free", Icon: BookOpen },
  { id: "master", label: "Master", Icon: GraduationCap },
  { id: "pro", label: "Pro", Icon: Sparkles },
] as const;

const services = [
  { id: "ai-advice", label: "AI Advice", Icon: Bot },
  { id: "readings", label: "Readings", Icon: Layers },
  { id: "rituals", label: "Rituals", Icon: Flame },
  { id: "artifacts", label: "Artifacts", Icon: Gem },
] as const;

const labels = {
  en: { main: "Academy main and Reiki programs", services: "Reiki services" },
  ru: { main: "Главная Академии и программы Рейки", services: "Сервисы Рейки" },
  es: { main: "Inicio de Academia y programas Reiki", services: "Servicios Reiki" },
};

export function ShamanicMainNavigation({ locale, advice = false }: { locale: PublicLocale; advice?: boolean }) {
  return <div className={styles.mainNavigation} data-shamanic-main-navigation>
    <nav className={reikiStyles.tabs + " " + styles.mainProgramRow} aria-label={labels[locale].main}>
      <Link href={"/" + locale + "/shamanica"} prefetch={false} aria-current={advice ? undefined : "page"} data-shamanic-main-tab="main">
        <Sun aria-hidden="true" /><strong>Main</strong>
      </Link>
      {programs.map(({ id, label, Icon }) => <Link key={id} href={reikiProgramHref(locale, id)} prefetch={false} data-shamanic-main-tab={id}>
        <Icon aria-hidden="true" /><strong>{label}</strong>
      </Link>)}
    </nav>
    <nav className={reikiStyles.tabs} aria-label={labels[locale].services}>
      {services.map(({ id, label, Icon }) => <Link key={id} href={reikiSectionHref(locale, "free", id)} prefetch={false} aria-current={advice && id === "ai-advice" ? "page" : undefined} data-shamanic-main-tab={id}>
        <Icon aria-hidden="true" /><strong>{id === "ai-advice" && advice ? "AI Taoist Advice" : label}</strong>
      </Link>)}
    </nav>
  </div>;
}
