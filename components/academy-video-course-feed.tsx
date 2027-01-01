import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import type { AcademyVideoTopic } from "@/lib/academy-navigation.mjs";
import { academyDisplayTitle, findAcademyRecord } from "@/data/academy/catalog";
import { greekVideoSeries } from "@/data/academy/greek-video-series";
import { traditionBySlug } from "@/lib/personal-coaching/traditions";
import { coachCourseTitle, coachCourseDetailsHref } from "@/lib/coaching/course-catalog.mjs";
import { discoveryCourseCatalog, discoveryCourseHref, discoveryCourseReleased } from "@/lib/app/discovery-course-registry.mjs";
import styles from "./academy-section-page.module.css";

type CourseCard={id:string;title:string;image:string;href:string;detail?:string};
const copy={
 en:{open:"Open course",none:"No courses are currently available in this section.",reiki:"Reiki Practitioner",osiris:"Egyptian Priesthood · Osiris",ruAudio:"Original Russian audio",preview:"Course preview",selfGuided:"Self-guided course"},
 ru:{open:"Открыть курс",none:"В этом разделе пока нет доступных курсов.",reiki:"Практик Рейки",osiris:"Египетское жречество · Осирис",ruAudio:"Оригинальное аудио на русском",preview:"Предпросмотр курса",selfGuided:"Самостоятельный курс"},
 es:{open:"Abrir curso",none:"No hay cursos disponibles en esta sección.",reiki:"Reiki Practitioner",osiris:"Sacerdocio egipcio · Osiris",ruAudio:"Audio original en ruso",preview:"Vista previa del curso",selfGuided:"Curso autoguiado"},
};

// This is a discovery index of existing course entrances, not a second course
// catalog. The linked route still owns access, prices, lessons and progress.
export function academyVideoCourseCards(locale:PublicLocale,topic:AcademyVideoTopic):CourseCard[]{
 const t=copy[locale],root="/"+locale+"/academy";
 if(topic==="energy"){
  const systems=[
   {id:"reiki/yggdrasil",image:"/academy/reiki-yggdrasil/source/basic-program.jpg"},
   {id:"reiki/tantra-reiki",image:"/images/holistic-house/tantra-reiki-yin-yang-cover.svg"},
   {id:"reiki/kundalini-reiki",image:"/academy/kundalini-reiki/kundalini-manual-level-2.jpg"},
  ];
  return [{id:"reiki-practitioner",title:t.reiki,image:"/academy/reiki-yggdrasil/source/program-overview.jpg",href:root+"/principles-of-energywork"},
   ...systems.flatMap(({id,image})=>{const record=findAcademyRecord(id,locale);return record?[{id,title:academyDisplayTitle(record,locale),image,href:root+"/"+record.routeKey}]:[];})];
 }
 if(topic==="money"){
  const href=coachCourseDetailsHref(locale,"goal");
  const catalog=discoveryCourseCatalog("business-efficiency"),businessHref=discoveryCourseHref(locale,"business-efficiency");
  return [...(href?[{id:"goal",title:coachCourseTitle("goal",locale),image:"/images/holistic-house/shamanic-cards-business-hd.avif",href}]:[]),
   ...(catalog&&businessHref?[{id:"business-efficiency",title:catalog.title[locale],image:"/images/holistic-house/report-lighthouse-coast.avif",href:businessHref,detail:discoveryCourseReleased(catalog,process.env)?undefined:t.preview}]:[])];
 }
 const slug=topic==="egypt"?"egyptian":"greek";
 const tradition=traditionBySlug(slug);
 const course=tradition?[{id:tradition.template,title:tradition.name[locale],image:topic==="egypt"?"/academy/reiki-yggdrasil/source/temple-studies.png":"/images/holistic-house/shamanic-approved-mysteries.webp",href:root+"/coaching/"+slug,detail:t.selfGuided}]:[];
 if(topic==="egypt"){
  // The actual 7-day Osiris learner uses the existing course landing.
  const record=findAcademyRecord("videos/egypt-osiris","ru");
  return [...(record?[{id:"egyptian-priesthood",title:t.osiris,image:"/academy/reiki-yggdrasil/source/temple-studies.png",href:root+"/egyptian-priesthood",detail:t.ruAudio}]:[]),...course];
 }
 return [...greekVideoSeries("ru").flatMap(series=>{
  const first=series.lessons[0],record=findAcademyRecord(series.logicalId,locale);
  if(!first||!record)return [];
  return [{id:series.id,title:academyDisplayTitle(record,locale),image:"https://i.ytimg.com/vi/"+first.id+"/mqdefault.jpg",href:root+"/"+record.routeKey,detail:t.ruAudio}];
 }),...course];
}

export function AcademyVideoCourseFeed({locale,topic}:{locale:PublicLocale;topic:AcademyVideoTopic}){
 const t=copy[locale],cards=academyVideoCourseCards(locale,topic);
 return <section className={styles.videoCourseFeed} data-academy-video-courses>
   {cards.length===0&&<p role="status" className={styles.videoNote}>{t.none}</p>}
   {cards.map(card=><article key={card.id} className={styles.videoCourseCard} data-academy-video-course={card.id}>
     <Link href={card.href} prefetch={false} className={styles.videoCourseCover} aria-label={card.title}>
       <Image src={card.image} alt="" fill sizes="(max-width:700px) 100vw, 420px" unoptimized loading="lazy"/>
     </Link>
     <div className={styles.videoCourseCopy}>
       <h2>{card.title}</h2>{card.detail&&<p>{card.detail}</p>}
       <Link href={card.href} prefetch={false} className={styles.videoCourseOpen}>{t.open}<ArrowRight size={18} aria-hidden="true"/></Link>
     </div>
   </article>)}
 </section>;
}
