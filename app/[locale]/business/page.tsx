import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BarChart3, BriefcaseBusiness, Star } from "lucide-react";
import { StandaloneBusinessProgram } from "@/components/app/profile-space-dashboard";
import { BusinessArtifactSlides } from "@/components/business-artifact-slides";
import { archivedTestimonialPosterFor, testimonialVideos } from "@/components/personal-testimonials";
import { SiteVideoPlayer } from "@/components/site-video-player";
import { PublicSiteHeader } from "@/components/public-site-header";
import { SupportBrandBar } from "@/components/services-assist-quiz";
import supportStyles from "@/components/services-assist-quiz.module.css";
import { publicLocales, type PublicLocale } from "@/lib/public-locales";
import { metadataBaseFor } from "@/data/site-metadata";
import styles from "./page.module.css";

const copy = {
  en: { title: "Business Support", consulting: "Consulting", extra: "Extra Support", extraLead: "Additional tools and practical support for your business." },
  ru: { title: "Поддержка бизнеса", consulting: "Консалтинг", extra: "Доп. поддержка", extraLead: "Дополнительные инструменты и форматы поддержки вашего бизнеса." },
  es: { title: "Apoyo empresarial", consulting: "Consultoría", extra: "Apoyo adicional", extraLead: "Herramientas adicionales y apoyo práctico para tu negocio." },
} as const;
const formats = [
  {id:"basic", title:"Basic", Icon:BriefcaseBusiness, tab:"consulting", query:"", image:"support-business-choice-photos-hd.webp",
    en:["8-session business program","Structure your direction, priorities and action plan."],ru:["8 сессий бизнес-программы","Направление, приоритеты и план действий."],es:["Programa empresarial de 8 sesiones","Define tu rumbo, prioridades y plan de acción."]},
  {id:"advanced", title:"Pro", Icon:BarChart3, tab:"advanced", query:"?tab=advanced", image:"distance-homeopathy.webp",
    en:["Psycho-homeopathy for business","Explore internal barriers, confidence and leadership goals in a personal consultation."],ru:["Психогомеопатия для бизнеса","Исследование внутренних стопоров, уверенности и лидерских качеств на личной консультации."],es:["Psicohomeopatía para empresas","Explora los bloqueos internos, la confianza y el liderazgo en una consulta personal."]},
  {id:"pro", title:"Extra", Icon:Star, tab:"extra-support", query:"?tab=extra-support", image:"tao-fu-balance.webp",
    en:["Artifacts for business","Four traditions for growth, goals, obstacles and business connections."],ru:["Артефакты для бизнеса","Четыре традиции: развитие, цели, препятствия и деловые связи."],es:["Artefactos para negocios","Cuatro tradiciones: crecimiento, objetivos, obstáculos y contactos comerciales."]},
] as const;
type BusinessFormat = typeof formats[number]["id"];
const formatCopy = {
  en:{title:"Business Growth Program",intro:"Choose the level of support for your business goals.",choose:"Choose your format",request:"Request Details"},
  ru:{title:"Программа развития бизнеса",intro:"Выберите уровень поддержки для ваших бизнес-целей.",choose:"Выберите формат",request:"Запросить детали"},
  es:{title:"Programa de crecimiento empresarial",intro:"Elige el nivel de apoyo para tus objetivos empresariales.",choose:"Elige tu formato",request:"Solicitar detalles"},
} as const;

function BusinessFormatOverview({locale,format}: {locale:PublicLocale;format:BusinessFormat}) {
  const t=formatCopy[locale], href="/"+locale+"/business";
  return <section className={styles.formatOverview} data-business-format-overview aria-label={t.choose}>
    <h2>{t.choose}</h2>
    <div className={styles.formatCards}>
      {formats.map(item=><Link key={item.id} href={href+item.query} prefetch={false} data-business-format-card={item.id} aria-current={format===item.id?"page":undefined} className={styles.formatCard}>
        <span className={styles.formatPhoto} data-business-format-art={item.id} style={{backgroundImage:"url(/images/holistic-house/"+item.image+")"}} aria-hidden="true"/>
        <span className={styles.formatCopy}><strong>{item.title}</strong><b>{item[locale][0]}</b><small>{item[locale][1]}</small></span>
        <ArrowRight size={21} aria-hidden="true"/>
      </Link>)}
    </div>
  </section>;
}

const wuXingProPhoto = "/academy/reiki-yggdrasil/source/eastern-tradition.png";

const businessProCopy = {
  en: {
    title: "Inner freedom to move toward your goal",
    intro: "Psycho-homeopathy for entrepreneurs and leaders: a personal consultation about internal barriers and professional goals.",
    heading: "Your personal Pro program",
    slides: [
      ["support-therapy-cabinet-hd.webp", "Identify internal barriers", "A personal assessment session to explore fear of failure, self-doubt, hesitation and patterns that hold you back in business."],
      ["distance-homeopathy.webp", "Individual psycho-homeopathy consultation", "Discuss the author's complementary approach, your symptoms, stress and tension, and traditional homeopathic remedy selection with a practitioner."],
      [wuXingProPhoto, "Wu Xing psycho-homeopathy — activate inner resources", "Explore the author’s Dao levels and the five phases of traditional Chinese medicine: Wood, Fire, Earth, Metal and Water. Together we map perceived imbalances and discuss individual homeopathic remedy selection within this symbolic framework. The consultation focuses on personal strength, wholeness, harmony and initiative. This is not a medical diagnosis; remedy effects on the five phases are unproven."],
      ["course-focus-mountain-boy.webp", "Confidence and decisive action", "Work on fear of taking the next step, doubts about decisions, and a realistic plan to act more confidently."],
      ["my-page-mountain-sunrise.webp", "Activity and leadership", "Define practical goals for initiative, motivation, communication and leadership. Choose a concrete action and review your progress."]
    ],
    note: "Homeopathy is a complementary approach. Reliable evidence does not establish that homeopathic remedies relieve anxiety or stress, improve leadership, or accelerate business results. It does not replace medical or psychological care.",
    wuXingCta: "Explore the free Wu Xing profile",
    cta: "Explore psycho-homeopathy"
  },
  ru: {
    title: "Внутренняя свобода на пути к цели",
    intro: "Психогомеопатия для предпринимателей и руководителей: личная консультация о внутренних стопорах и бизнес-целях.",
    heading: "Ваша персональная программа Pro",
    slides: [
      ["support-therapy-cabinet-hd.webp", "Диагностика внутренних стопоров", "Личная сессия: исследуем страх неудачи, неуверенность, сомнения и внутренние реакции, которые мешают двигаться к бизнес-цели."],
      ["distance-homeopathy.webp", "Индивидуальная психогомеопатия", "Обсуждаем авторский дополнительный подход, симптомы стресса и напряжения, а также традиционный индивидуальный подбор гомеопатических средств со специалистом."],
      [wuXingProPhoto, "Психогомеопатия У-Син — активизация внутренних ресурсов", "Исследуем личностные ресурсы по авторским уровням Дао и пяти стихиям традиционной китайской медицины: Дерево, Огонь, Земля, Металл и Вода. Определяем предполагаемые дисбалансы в рамках этой символической модели и обсуждаем индивидуальный подбор гомеопатических средств. Цели консультации — внутренняя сила, целостность, гармония и активность личности. Это не медицинская диагностика; влияние средств на баланс стихий не доказано."],
      ["course-focus-mountain-boy.webp", "Уверенность и решительность", "Работаем с боязнью следующего шага и сомнениями в решениях. Намечаем конкретные действия для более уверенного движения к цели."],
      ["my-page-mountain-sunrise.webp", "Активность и лидерство", "Определяем практические цели для инициативности, мотивации, коммуникации и лидерских качеств. Выбираем следующий шаг и отслеживаем прогресс."]
    ],
    note: "Гомеопатия — дополнительный подход. Нет надёжных доказательств, что гомеопатические средства снимают тревогу или стресс, усиливают лидерские способности или ускоряют бизнес-результаты. Они не заменяют медицинскую и психологическую помощь.",
    wuXingCta: "Получить бесплатный профиль У-Син",
    cta: "Подробнее о психогомеопатии"
  },
  es: {
    title: "Libertad interior para avanzar hacia tu objetivo",
    intro: "Psicohomeopatía para emprendedores y líderes: una consulta personal sobre bloqueos internos y objetivos profesionales.",
    heading: "Tu programa personal Pro",
    slides: [
      ["support-therapy-cabinet-hd.webp", "Identificar bloqueos internos", "Una sesión de evaluación personal para explorar el miedo al fracaso, las dudas, la inseguridad y los patrones que dificultan avanzar en tu negocio."],
      ["distance-homeopathy.webp", "Psicohomeopatía individual", "Comenta con un profesional el enfoque complementario del autor, los síntomas de estrés y tensión y la selección tradicional de remedios homeopáticos."],
      [wuXingProPhoto, "Psicohomeopatía Wu Xing — activar los recursos internos", "Exploramos los recursos personales mediante los niveles del Dao del autor y las cinco fases de la medicina tradicional china: Madera, Fuego, Tierra, Metal y Agua. Identificamos desequilibrios percibidos dentro de este modelo simbólico y comentamos la selección individual de remedios homeopáticos. La consulta se centra en la fortaleza, la integridad, la armonía y la iniciativa personal. No es un diagnóstico médico; no está demostrado que los remedios equilibren las cinco fases."],
      ["course-focus-mountain-boy.webp", "Confianza y decisión", "Trabaja el temor a dar el siguiente paso y las dudas al decidir. Define acciones concretas para avanzar con mayor confianza."],
      ["my-page-mountain-sunrise.webp", "Actividad y liderazgo", "Define objetivos prácticos de iniciativa, motivación, comunicación y liderazgo. Elige una acción concreta y revisa tu progreso."]
    ],
    note: "La homeopatía es un enfoque complementario. No hay pruebas fiables de que los remedios homeopáticos alivien la ansiedad o el estrés, mejoren el liderazgo o aceleren los resultados empresariales. No sustituyen la atención médica ni psicológica.",
    wuXingCta: "Explorar el perfil Wu Xing gratuito",
    cta: "Conocer la psicohomeopatía"
  }
} as const;

function BusinessProLanding({locale}: {locale:PublicLocale}) {
  const t = businessProCopy[locale];
  return <section className={styles.proLanding} data-business-advanced-support data-business-pro-landing aria-label={t.heading}>
    <h2>{t.heading}</h2>
    {t.slides.map(([photo,title,description],index)=><article className={styles.proSlide} key={photo} data-business-pro-slide={index+1} data-business-pro-wu-xing={photo===wuXingProPhoto?true:undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo===wuXingProPhoto?photo:"/images/holistic-house/"+photo} alt="" loading="lazy" width={640} height={360}/>
      <div><h3>{title}</h3><p>{description}</p>{photo===wuXingProPhoto && <Link className={styles.proAction} data-business-pro-wu-xing-cta href={"/"+locale+"/services/dao-health-profile"} prefetch={false}>{t.wuXingCta}<ArrowRight size={19} aria-hidden="true"/></Link>}</div>
    </article>)}
    <p className={styles.proNote} data-business-pro-evidence>{t.note}</p>
    <Link className={styles.proAction} href={"/"+locale+"/services/psychohomeopathy"} prefetch={false}>{t.cta}<ArrowRight size={19} aria-hidden="true"/></Link>
  </section>;
}

const reviewCopy = {
  en: { title: "Video testimonials", audio: "Original English audio", note: "Individual experiences of working together; results vary." },
  ru: { title: "Видеоотзывы", audio: "Оригинальный звук на русском", note: "Личный опыт клиентов. Индивидуальные результаты могут отличаться." },
  es: { title: "Testimonios en vídeo", audio: "Audio original en inglés · títulos en español", note: "Experiencias individuales de trabajo. Los resultados pueden variar." },
} as const;

function BusinessVideoTestimonials({ locale }: { locale: PublicLocale }) {
  const t = reviewCopy[locale];
  return <section className={styles.reviews} data-business-testimonials aria-labelledby="business-testimonials-title">
    <h2 id="business-testimonials-title">{t.title}</h2>
    <p className={styles.reviewAudio}>{t.audio}</p>
    <div className={styles.reviewGrid}>
      {testimonialVideos[locale].map(video => <div key={video.id} className={styles.reviewCard} data-business-testimonial={video.id} data-audio-language={video.language}>
        <SiteVideoPlayer video={{ youtubeId: video.id, language: video.language, title: video.title }} locale={locale} compact fallbackPoster={archivedTestimonialPosterFor(video.id)} />
      </div>)}
    </div>
    <p className={styles.reviewNote}>{t.note}</p>
  </section>;
}

type Props = { params: Promise<{ locale: string }>; searchParams?: Promise<{ tab?: string | string[] }> };
function isLocale(value: string): value is PublicLocale { return value === "en" || value === "ru" || value === "es"; }
export function generateStaticParams() { return publicLocales.map(locale => ({ locale })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return { title: "Not found", robots: { index: false } };
  return { metadataBase: metadataBaseFor(), title: copy[locale].title + " · Holistic House",
    description: copy[locale].extraLead,
    alternates: { canonical: "/" + locale + "/business", languages: { en: "/en/business", ru: "/ru/business", es: "/es/business", "x-default": "/en/business" } } };
}
export default async function BusinessPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const format: BusinessFormat = query?.tab === "advanced" ? "advanced" : query?.tab === "extra-support" || query?.tab === "extra" || query?.tab === "pro" ? "pro" : "basic";
  const extra = format === "pro";
  const ft = formatCopy[locale];
  const t = copy[locale], href = "/" + locale + "/business";
  return <main className={styles.page} lang={locale} data-business-landing data-business-active-tab={format==="advanced"?"advanced":extra?"extra-support":"consulting"} data-business-format={format}>
    <PublicSiteHeader locale={locale} showAssessmentStrip={false} />
    <div className={supportStyles.root + " " + supportStyles.programRoot + " " + styles.shell}>
      <SupportBrandBar locale={locale} destination="business" extraSupport={extra} businessAdvanced={format==="advanced"} />
      <div className={supportStyles.programScreen + " " + styles.paper} data-business-program-screen>
      <nav className={styles.tabs} aria-label={ft.choose} data-business-top-tabs>
        {formats.map(({id,title,Icon,tab,query})=><Link key={id} href={href+query} data-business-tab={tab} data-business-format-tab={id} aria-current={format===id?"page":undefined} prefetch={false}><Icon size={24} aria-hidden="true"/>{title}</Link>)}
      </nav>
      <StandaloneBusinessProgram locale={locale} businessFormat={format}
        formatTitle={format==="advanced"?businessProCopy[locale].title:extra?formats[2][locale][0]:ft.title} formatIntro={format==="advanced"?businessProCopy[locale].intro:extra?formats[2][locale][1]:ft.intro} formatRequest={ft.request}
        businessOverview={format==="basic"?<BusinessFormatOverview locale={locale} format={format}/>:null}
        businessSupplement={format==="advanced"?<BusinessProLanding locale={locale}/>:extra?<section data-business-extra-support aria-label={t.extra}>
          <BusinessArtifactSlides locale={locale} />
        </section>:null}/>
      {format==="basic" && <BusinessVideoTestimonials locale={locale}/>}
      </div>
    </div>
  </main>;
}
