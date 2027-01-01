import Link from "next/link";
import type { PublicLocale } from "@/lib/public-locales";
import { academySelection, academyVideoSelection, type AcademySectionView, type AcademyVideoSelection } from "@/lib/academy-navigation.mjs";
import { MyReikiHeader } from "./my-reiki-header";
import { AcademyNavigation } from "./shamanic-main-navigation";
import { FreeReadingLanding } from "./free-reading-landing";
import { ReadingsPanel } from "./readings-panel";
import { ArtifactsPanel } from "./artifacts-panel";
import { AcademyHub } from "./academy-hub";
import styles from "./principles-of-energywork.module.css";
import panelStyles from "./academy-section-page.module.css";

const copy = {
  en:{special:"Special courses",allReadings:"All readings",allArtifacts:"All artifact directions",rituals:"Rituals & initiations",overview:"Academy overview"},
  ru:{special:"Специальные курсы",allReadings:"Все виды чтения",allArtifacts:"Все направления артефактов",rituals:"Ритуалы и инициации",overview:"Обзор Академии"},
  es:{special:"Cursos especiales",allReadings:"Todas las lecturas",allArtifacts:"Todas las categorías de artefactos",rituals:"Rituales e iniciaciones",overview:"Inicio de la Academia"},
};
export async function AcademySectionPage({locale,view,video,videoSelection=academyVideoSelection()}:{locale:PublicLocale;view:AcademySectionView;video?:string;videoSelection?:AcademyVideoSelection}) {
  const t=copy[locale],root="/"+locale+"/academy/principles-of-energywork";
  // Load the video inventory only on MyVideo, not on diagnostic or study pages.
  const VideoContent=view==="myvideo"?(await import("./academy-mytube-content")).AcademyMyTubeContent:null;
  return <main className={styles.page} lang={locale} data-reiki-practitioner-landing data-academy-section={view}>
    <div className={styles.reikiShell}>
      <MyReikiHeader locale={locale} program="free" academyView={view} academyVideo={view==="myvideo"?video:undefined} videoSelection={view==="myvideo"?videoSelection:undefined}/>
      <AcademyNavigation locale={locale} selection={academySelection("free",view)} videoSelection={videoSelection}/>
    </div>
    <div className={[styles.wrap,styles.courseDeck,view==="myvideo"&&panelStyles.videoDeck].filter(Boolean).join(" ")}>
      {view==="free-reading"&&<FreeReadingLanding locale={locale}/>}
      {view==="deep-analyses"&&<ReadingsPanel key={view} locale={locale} mode="deep"/>}
      {(view==="egyptian"||view==="taoist")&&<ArtifactsPanel key={view} locale={locale} tradition={view}/>}
      {view==="special"&&<section className={panelStyles.catalog} aria-label={t.special}><AcademyHub locale={locale} embedded/></section>}
      {VideoContent&&<VideoContent locale={locale} video={video} selection={videoSelection}/>}
      <div className={panelStyles.legacy}>
        {(view==="free-reading"||view==="deep-analyses")&&<Link href={root+"?section=readings"} prefetch={false}>{t.allReadings}</Link>}
        {(view==="egyptian"||view==="taoist")&&<Link href={root+"?section=artifacts"} prefetch={false}>{t.allArtifacts}</Link>}
        {view==="special"&&<Link href={root+"?section=rituals"} prefetch={false}>{t.rituals}</Link>}
        <Link href={"/"+locale+"/shamanica"} prefetch={false}>{t.overview}</Link>
      </div>
    </div>
  </main>;
}
