import Link from "next/link";
import { Compass, GraduationCap, Sparkles, PlayCircle } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import { academyGroups, academyHref, academyVideoTopics, academyVideoHref, academyVideoSelection, type AcademyGroup, type AcademySelection, type AcademyVideoSelection } from "@/lib/academy-navigation.mjs";
import styles from "./shamanica-mobile.module.css";

const icons = { diagnostics: Compass, study: GraduationCap, mysteries: Sparkles, myvideo: PlayCircle };
const labels = {
  en: { primary: "Academy sections", secondary: "Academy subsections" },
  ru: { primary: "Разделы Академии", secondary: "Подразделы Академии" },
  es: { primary: "Secciones de la Academia", secondary: "Subsecciones de la Academia" },
};

export function AcademyNavigation({ locale, selection, videoSelection=academyVideoSelection() }: { locale: PublicLocale; selection: AcademySelection; videoSelection?: AcademyVideoSelection }) {
  const active = academyGroups.find(group => group.id === selection.group);
  const current = (id: AcademyGroup) => selection.group === id ? id === "myvideo" ? "page" as const : "true" as const : undefined;
  return <div className={styles.mainNavigation} data-shamanic-main-navigation data-academy-navigation>
    <nav className={styles.academyPrimary} aria-label={labels[locale].primary}>
      {academyGroups.map(group => {
        const Icon = icons[group.id];
        const target = group.children[0]?.id ?? "myvideo";
        return <Link key={group.id} href={academyHref(locale, target)} prefetch={false} aria-current={current(group.id)} data-academy-primary={group.id}>
          <Icon aria-hidden="true" /><strong>{group.label}</strong>
        </Link>;
      })}
    </nav>
    {selection.group==="myvideo"&&<nav className={styles.academySecondary} style={{gridTemplateColumns:"repeat(4,minmax(0,1fr))"}} aria-label={labels[locale].secondary}>
      {academyVideoTopics.map(topic=><Link key={topic.id} href={academyVideoHref(locale,{topic:topic.id,feed:videoSelection.feed})} prefetch={false}
        aria-current={videoSelection.topic===topic.id?"page":undefined} data-academy-secondary={topic.id} data-academy-video-topic={topic.id}><strong>{topic.label}</strong></Link>)}
    </nav>}
    {!!active?.children.length && <nav className={styles.academySecondary} style={{gridTemplateColumns:"repeat("+Math.min(active.children.length,4)+",minmax(0,1fr))"}} aria-label={labels[locale].secondary}>
      {active.children.map(child => <Link key={child.id} href={academyHref(locale,child.id)} prefetch={false}
        aria-current={selection.child===child.id?"page":undefined} data-academy-secondary={child.id}
        data-reiki-program-tab={child.id==="free"||child.id==="master"||child.id==="pro"?child.id:undefined}>
        <strong>{child.label}</strong>
      </Link>)}
    </nav>}
  </div>;
}

export function ShamanicMainNavigation({ locale, advice = false }: { locale: PublicLocale; advice?: boolean }) {
  return <AcademyNavigation locale={locale} selection={{group:"diagnostics",child:advice?"tao-advice":undefined}} />;
}
