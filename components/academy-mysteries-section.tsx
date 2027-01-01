import Link from "next/link";
import type {PublicLocale} from "@/lib/public-locales";
import {academySelection,resourcesArtifactsHref,type MysteryView} from "@/lib/academy-navigation.mjs";
import {ProfileSpaceDashboard} from "./app/profile-space-dashboard";
import {MyReikiHeader} from "./my-reiki-header";
import {AcademyNavigation} from "./shamanic-main-navigation";
import styles from "./principles-of-energywork.module.css";
import local from "./academy-section-page.module.css";

const labels={
  en:{business:"Business Mysteries", businessIntro:"Explore symbolic and systemic work on leadership, teams and business goals.", businessLink:"Explore business programmes", love:"Explore the Love Mysteries course"},
  ru:{business:"Мистерии бизнеса", businessIntro:"Символическая и системная работа с лидерством, командой и целями бизнеса.", businessLink:"Открыть программы для бизнеса", love:"Открыть курс «Мистерии любви»"},
  es:{business:"Misterios de negocios", businessIntro:"Explora el trabajo simbólico y sistémico sobre liderazgo, equipos y objetivos empresariales.", businessLink:"Explorar programas de negocios", love:"Explorar el curso de Misterios de amor"},
} as const;

export function AcademyMysteriesSection({locale,view}:{locale:PublicLocale;view:MysteryView}){
  const track=view==="mysteries"?"overview":view.slice("mysteries-".length);
  const t=labels[locale];
  const energy={
    en:{title:"Energy Correction",sessions:"Explore Reiki sessions",artifacts:"Explore symbolic artifacts"},
    ru:{title:"Энергокоррекция",sessions:"Сеансы Рейки",artifacts:"Открыть символические артефакты"},
    es:{title:"Corrección energética",sessions:"Explorar sesiones de Reiki",artifacts:"Explorar artefactos simbólicos"},
  }[locale];
  return <main className={styles.page} lang={locale} data-reiki-practitioner-landing data-academy-section={view}>
    <div className={styles.reikiShell}>
      <MyReikiHeader locale={locale} program="free" academyView={view}/>
      <AcademyNavigation locale={locale} selection={academySelection("free",view)}/>
    </div>
    <div className={styles.wrap+" "+styles.courseDeck}>
      {track==="energy"?<section aria-labelledby="energy-mysteries-title">
        <h1 id="energy-mysteries-title">{energy.title}</h1><div className={local.legacy}>
          <Link href={"/"+locale+"/services/remote-energy-support"} prefetch={false}>{energy.sessions}</Link>
          <Link href={resourcesArtifactsHref(locale)} prefetch={false}>{energy.artifacts}</Link>
        </div>
      </section>:track==="business"?<section aria-labelledby="business-mysteries-title">
        <h1 id="business-mysteries-title">{t.business}</h1><p>{t.businessIntro}</p>
        <div className={local.legacy}><Link href={"/"+locale+"/shamanica/business"} prefetch={false}>{t.businessLink}</Link></div>
      </section>:<>
        <ProfileSpaceDashboard key={view} locale={locale} root={"/"+(locale==="es"?"en":locale)+"/app"} homeDiscovery supportLanding mysteryTrack={track} />
        {track==="love"&&<div className={local.legacy}><Link href={"/"+locale+"/academy/mysteries/archetypes-of-love"} prefetch={false}>{t.love}</Link></div>}
      </>}
    </div>
  </main>;
}
