import Link from "next/link";
import {Grid2X2,PlayCircle} from "lucide-react";
import type {PublicLocale} from "@/lib/public-locales";
import {resourcesArtifactsHref} from "@/lib/academy-navigation.mjs";
import {selectArtifactVideos} from "@/lib/app/artifact-video-feed.mjs";
import {ArtifactsPanel} from "./artifacts-panel";
import {LibraryFeed} from "./library-feed";
import styles from "./resources-artifacts-content.module.css";

const labels={
  en:{title:"Artifacts", grid:"Grid",video:"Video",all:"All",egyptian:"Egyptian",taoist:"Taoist",empty:"No published artifact videos in this selection yet. The full catalogue is available in Grid."},
  ru:{title:"Артефакты",grid:"Плитка",video:"Видео",all:"Все",egyptian:"Египетские",taoist:"Даосские",empty:"Для этой подборки пока нет опубликованных видео об артефактах. Весь каталог доступен в режиме «Плитка»."},
  es:{title:"Artefactos",grid:"Cuadrícula",video:"Vídeo",all:"Todos",egyptian:"Egipcios",taoist:"Taoístas",empty:"Todavía no hay vídeos publicados de artefactos en esta selección. El catálogo está disponible en Cuadrícula."},
} as const;
type Tradition="all"|"egyptian"|"taoist";
export async function ResourcesArtifactsContent({locale,tradition,view}:{locale:PublicLocale;tradition:Tradition;view:"grid"|"video"}){
  const t=labels[locale];
  let content;
  if(view==="video"){
    const [{loadPublicMyTubeVideos},{buildPublicVideoDiscoveryItems}]=await Promise.all([
      import("@/lib/public-library-feed"),import("@/components/library-hub"),
    ]);
    const items=selectArtifactVideos(buildPublicVideoDiscoveryItems(locale,await loadPublicMyTubeVideos()),tradition);
    content=items.length?<div className={styles.videoFeed} data-artifact-video-feed><LibraryFeed locale={locale} items={items} videosOnly preserveOrder videoLayout="mytube" /></div>:<p className={styles.empty} role="status">{t.empty}</p>;
  }else content=<div className={styles.gridFeed}><ArtifactsPanel locale={locale} tradition={tradition}/></div>;
  return <section data-resources-artifacts-view={view} aria-label={t.title}>
    <nav className={styles.switcher} aria-label={t.title}>
      <Link prefetch={false} href={resourcesArtifactsHref(locale,tradition,"grid")} aria-current={view==="grid"?"page":undefined}><Grid2X2 aria-hidden="true"/>{t.grid}</Link>
      <Link prefetch={false} href={resourcesArtifactsHref(locale,tradition,"video")} aria-current={view==="video"?"page":undefined}><PlayCircle aria-hidden="true"/>{t.video}</Link>
    </nav>
    <nav className={styles.switcher} aria-label={t.title}>
      {(["all","egyptian","taoist"] as const).map(key=><Link key={key} prefetch={false} href={resourcesArtifactsHref(locale,key,view)} aria-current={tradition===key?"page":undefined}>{t[key]}</Link>)}
    </nav>
    {view==="video"&&<h1>{t.title}</h1>}{content}
  </section>;
}
