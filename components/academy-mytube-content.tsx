import Link from "next/link";
import { academyVideoHref, type AcademyVideoSelection } from "@/lib/academy-navigation.mjs";
import { academyPracticeFeed } from "@/lib/academy-video-topics.mjs";
import { AcademyVideoCourseFeed } from "./academy-video-course-feed";
import type { PublicLocale } from "@/lib/public-locales";
import { VideoDiscovery } from "@/components/video-discovery";
import { LibraryFeed } from "@/components/library-feed";
import { buildPublicVideoDiscoveryItems } from "@/components/library-hub";
import { loadPublicMyTubeVideos } from "@/lib/public-library-feed";
import { loadApprovedVideoDiscoveries } from "@/lib/video-discovery/approved-meditations";
import styles from "./academy-section-page.module.css";

const copy={
  en:{subtitle:"Practices, courses and videos for growth",library:"Library",selected:"Selected video",practices:"Practices",courses:"Courses",feed:"View format",note:"Public Holistic House video library. Videos stay with their creators."},
  ru:{subtitle:"Практики, курсы и видео для развития",library:"Библиотека",selected:"Выбранное видео",practices:"Практики",courses:"Курсы",feed:"Формат просмотра",note:"Публичная видеотека Holistic House. Видео остаются у авторов."},
  es:{subtitle:"Prácticas, cursos y vídeos para crecer",library:"Biblioteca",selected:"Vídeo seleccionado",practices:"Prácticas",courses:"Cursos",feed:"Formato de vista",note:"Videoteca pública de Holistic House. Los vídeos permanecen con sus autores."},
};

export async function AcademyMyTubeContent({locale,video,selection}:{locale:PublicLocale;video?:string;selection:AcademyVideoSelection}) {
  const t=copy[locale],{topic,feed}=selection;
  const controls=<nav className={styles.videoFeedSwitch} aria-label={t.feed}>
    {(["practices","courses"] as const).map(mode=><Link key={mode} href={academyVideoHref(locale,{topic,feed:mode})} prefetch={false}
      aria-current={feed===mode?"page":undefined} data-academy-video-mode={mode}>{t[mode]}</Link>)}
  </nav>;
  // Courses use existing landing routes and never load the practice inventory.
  if(feed==="courses")return <section className={styles.video} data-academy-video data-academy-video-feed={feed} aria-label="MyVideo">{controls}<AcademyVideoCourseFeed locale={locale} topic={topic}/></section>;
  const [videos,approvedMeditations]=await Promise.all([loadPublicMyTubeVideos(),loadApprovedVideoDiscoveries()]);
  const {items:publicVideos,selected}=academyPracticeFeed(buildPublicVideoDiscoveryItems(locale,videos,approvedMeditations,"academy"),selection,video);
  return <section className={styles.video} data-academy-video data-academy-video-feed={feed} aria-label="MyVideo">
    {controls}
    <VideoDiscovery key={locale+":"+topic+":"+(selected?.youtubeId??"")} locale={locale} videos={publicVideos} variant="mytube" embedded academyPracticeOnly subtitle={t.subtitle}
      navigation={{back:"",library:t.library}} featuredAudioLanguage={selected?.audioLanguage}
      featured={selected&&<section className={styles.selected}><h2>{t.selected}</h2>
        <LibraryFeed locale={locale} items={[selected]} videosOnly preserveOrder videoLayout="mytube"/>
      </section>}/>
    <p className={styles.videoNote}>{t.note}</p>
  </section>;
}
