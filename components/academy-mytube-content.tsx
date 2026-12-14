import type { PublicLocale } from "@/lib/public-locales";
import { VideoDiscovery } from "@/components/video-discovery";
import { LibraryFeed } from "@/components/library-feed";
import { buildPublicVideoDiscoveryItems } from "@/components/library-hub";
import { loadPublicMyTubeVideos } from "@/lib/public-library-feed";
import { loadApprovedVideoDiscoveries } from "@/lib/video-discovery/approved-meditations";
import styles from "./academy-section-page.module.css";

const copy={
  en:{subtitle:"Practices, courses and videos for growth",library:"Library",selected:"Selected video",note:"Public Holistic House video library. Videos stay with their creators."},
  ru:{subtitle:"Практики, курсы и видео для развития",library:"Библиотека",selected:"Выбранное видео",note:"Публичная видеотека Holistic House. Видео остаются у авторов."},
  es:{subtitle:"Prácticas, cursos y vídeos para crecer",library:"Biblioteca",selected:"Vídeo seleccionado",note:"Videoteca pública de Holistic House. Los vídeos permanecen con sus autores."},
};

export async function AcademyMyTubeContent({locale,video}:{locale:PublicLocale;video?:string}) {
  const [videos,approvedMeditations]=await Promise.all([loadPublicMyTubeVideos(),loadApprovedVideoDiscoveries()]);
  const publicVideos=buildPublicVideoDiscoveryItems(locale,videos,approvedMeditations);
  const selected=video&&/^[A-Za-z0-9_-]{11}$/.test(video)?publicVideos.find(item=>item.youtubeId===video):undefined;
  const t=copy[locale];
  return <section className={styles.video} data-academy-video aria-label="MyVideo">
    <VideoDiscovery key={locale} locale={locale} videos={publicVideos} variant="mytube" embedded subtitle={t.subtitle}
      navigation={{back:"",library:t.library}} featuredAudioLanguage={selected?.audioLanguage}
      featured={selected&&<section className={styles.selected}><h2>{t.selected}</h2>
        <LibraryFeed locale={locale} items={[selected]} videosOnly preserveOrder videoLayout="mytube"/>
      </section>}/>
    <p className={styles.videoNote}>{t.note}</p>
  </section>;
}
