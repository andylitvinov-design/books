import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3, BriefcaseBusiness, Compass, Layers, Target } from "lucide-react";
import { BusinessGoalBooking } from "./business-goal-booking";
import { StandaloneBusinessProgram, StandalonePersonalGoalProgram } from "@/components/app/profile-space-dashboard";
import { archivedTestimonialPosterFor, testimonialVideos } from "@/components/personal-testimonials";
import { SiteVideoPlayer } from "@/components/site-video-player";
import { PublicSiteHeader } from "@/components/public-site-header";
import { SupportBrandBar } from "@/components/services-assist-quiz";
import supportStyles from "@/components/services-assist-quiz.module.css";
import { publicLocales, type PublicLocale } from "@/lib/public-locales";
import { GOAL_COACHING_SCENARIOS, GOAL_COACHING_FRAMING } from "@/lib/goal-coaching-scenarios.mjs";
import { metadataBaseFor } from "@/data/site-metadata";
import styles from "./page.module.css";
import EgyptianHealthCoaching from "@/components/egyptian-health-coaching";
import { getHealthCoaching, healthCoachingHref } from "@/lib/egyptian-health-coaching.mjs";

const copy = {
  en: { title: "Consulting", extraLead: "Business and personal goal consulting." },
  ru: { title: "Консалтинг", extraLead: "Консалтинг для бизнеса и личных целей." },
  es: { title: "Consultoría", extraLead: "Consultoría para objetivos empresariales y personales." },
} as const;
const formats = [
  {id:"basic", title:{en:"Business Goal",ru:"Бизнес-цель",es:"Meta empresarial"}, Icon:BriefcaseBusiness, tab:"consulting", query:"", image:"support-business-choice-photos-hd.webp",
    en:["8-session business program","Structure your direction, priorities and action plan."],ru:["8 сессий бизнес-программы","Направление, приоритеты и план действий."],es:["Programa empresarial de 8 sesiones","Define tu rumbo, prioridades y plan de acción."]},
  {id:"advanced", title:{en:"Personal Goal",ru:"Личная цель",es:"Meta personal"}, Icon:Target, tab:"personal-goal", query:"?tab=personal-goal", image:"my-page-mountain-sunrise.webp",
    en:["8 Sessions — Goal Program","Situation review, clarity, action and progress."],ru:["8 сессий — программа к цели","Анализ ситуации, ясность, план и движение к цели."],es:["8 sesiones — programa de metas","Revisión de la situación, claridad, acción y progreso."]},
] as const;
type BusinessFormat = typeof formats[number]["id"];
const formatCopy = {
  en:{title:"Business Growth Program",intro:"Choose the level of support for your business goals.",choose:"Choose your format",request:"Request Details"},
  ru:{title:"Программа развития бизнеса",intro:"Выберите уровень поддержки для ваших бизнес-целей.",choose:"Выберите формат",request:"Запросить детали"},
  es:{title:"Programa de crecimiento empresarial",intro:"Elige el nivel de apoyo para tus objetivos empresariales.",choose:"Elige tu formato",request:"Solicitar detalles"},
} as const;

const businessViews = [
  {id:"summary",en:"Overview",ru:"Кратко",es:"Resumen"},
  {id:"details",en:"Details",ru:"Подробно",es:"Detalles"},
  {id:"book",en:"Book",ru:"Записаться",es:"Reservar"},
] as const;
const benefits = {
  en:{title:"What the program offers",items:[["Strategy","A clear plan for growth"],["Resources","Team, energy and opportunities"],["Decisions","Explore obstacles and constraints"],["Results","Practical steps and measurable progress"]]},
  ru:{title:"Что даст программа",items:[["Стратегия","Чёткий план роста и развития"],["Ресурсы","Команда, энергия и возможности"],["Решения","Работа с блоками и ограничениями"],["Результат","Практические шаги и измеримый прогресс"]]},
  es:{title:"Qué ofrece el programa",items:[["Estrategia","Un plan claro de crecimiento"],["Recursos","Equipo, energía y oportunidades"],["Decisiones","Explora obstáculos y límites"],["Resultados","Pasos prácticos y progreso medible"]]},
} as const;

function BusinessBenefits({locale}:{locale:PublicLocale}) {
  const t=benefits[locale];
  const icons=[BarChart3,Layers,Compass,Target];
  return <section className={styles.benefits} data-business-benefits aria-labelledby="business-benefits-title">
    <h2 id="business-benefits-title">{t.title}</h2>
    <div className={styles.benefitGrid}>{t.items.map(([title,description],index)=>{
      const Icon=icons[index];
      return <article className={styles.benefitCard} key={title}><Icon size={25} aria-hidden="true"/><h3>{title}</h3><p>{description}</p></article>;
    })}</div>
    <Link className={styles.detailsLink} href={"/"+locale+"/business?view=details"} prefetch={false} data-business-view-details>
      {{en:"Explore all 8 sessions",ru:"Подробнее: все 8 сессий",es:"Explorar las 8 sesiones"}[locale]}
    </Link>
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

type Props = { params: Promise<{ locale: string }>; searchParams?: Promise<{ tab?: string | string[]; tradition?: string | string[]; view?: string | string[] }> };
function isLocale(value: string): value is PublicLocale { return value === "en" || value === "ru" || value === "es"; }
export function generateStaticParams() { return publicLocales.map(locale => ({ locale })); }
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return { title: "Not found", robots: { index: false } };
  const query = await searchParams;
  if ((query?.tab === "personal-goal" || query?.tab === "advanced") && query?.tradition === "health") {
    const offer = getHealthCoaching(locale);
    return { metadataBase: metadataBaseFor(), title: offer.title + " · Holistic House", description: offer.intro,
      alternates: { canonical: healthCoachingHref(locale), languages: { en: healthCoachingHref("en"), ru: healthCoachingHref("ru"), es: healthCoachingHref("es"), "x-default": healthCoachingHref("en") } } };
  }
  return { metadataBase: metadataBaseFor(), title: copy[locale].title + " · Holistic House",
    description: copy[locale].extraLead,
    alternates: { canonical: "/" + locale + "/business", languages: { en: "/en/business", ru: "/ru/business", es: "/es/business", "x-default": "/en/business" } } };
}
export default async function BusinessPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const format: BusinessFormat = query?.tab === "personal-goal" || query?.tab === "advanced" ? "advanced" : "basic";
  const ft = formatCopy[locale];
  const businessView = query?.view === "details" || query?.view === "book" ? query.view : "summary";
  const href = "/" + locale + "/business";
  const tradition = query?.tradition === "greek" || query?.tradition === "egyptian" || query?.tradition === "talisman" ? query.tradition : "about";
  const scenarioIndex = typeof query?.tradition === "string" ? GOAL_COACHING_SCENARIOS.findIndex(item => item.id === query.tradition) : -1;
  const scenario = scenarioIndex >= 0 ? GOAL_COACHING_SCENARIOS[scenarioIndex] : null;
  const scenarioCopy = scenario?.[locale];
  const health = format === "advanced" && query?.tradition === "health";
  const languageLinks = health ? { ru: healthCoachingHref("ru"), en: healthCoachingHref("en"), es: healthCoachingHref("es") } : undefined;
  const activeTradition = health ? "health" : scenario?.id ?? tradition;
  const traditions = [
    {id:"about",label:{en:"About",ru:"О программе",es:"Acerca de"}[locale]},
    {id:"health",label:getHealthCoaching(locale).tab},
    ...GOAL_COACHING_SCENARIOS.map(item=>({id:item.id,label:item[locale][0]})),
    {id:"greek",label:{en:"Greek",ru:"Греческая",es:"Griega"}[locale]},
  ];
  const topTabs = <nav className={styles.tabs} aria-label={ft.choose} data-business-top-tabs>
    {formats.map(({id,title,Icon,tab,query})=><Link key={id} href={href+query} data-business-tab={tab} data-business-format-tab={id} aria-current={format===id?"page":undefined} prefetch={false}><Icon size={24} aria-hidden="true"/>{title[locale]}</Link>)}
  </nav>;
  return <main className={styles.page} lang={locale} data-business-landing data-business-active-tab={format==="advanced"?"personal-goal":"consulting"} data-business-format={format} data-business-view={format==="basic"?businessView:undefined}>
    <PublicSiteHeader locale={locale} showAssessmentStrip={false} languageLinks={languageLinks} />
    <div className={supportStyles.root + " " + supportStyles.programRoot + " " + styles.shell}>
      <SupportBrandBar locale={locale} destination="business" businessAdvanced={format==="advanced"} languageLinks={languageLinks} />
      <div className={styles.goalNav} data-personal-goal-top-nav={format==="advanced"?true:undefined} data-business-goal-top-nav={format==="basic"?true:undefined}>
        {topTabs}
        {format==="advanced"?<nav className={styles.tabs+" "+styles.traditionTabs} aria-label={{en:"Personal goal program",ru:"Программа личной цели",es:"Programa de meta personal"}[locale]} data-personal-goal-tradition-tabs>
          {traditions.map(item=><Link key={item.id} href={href+"?tab=personal-goal"+(item.id==="about"?"":"&tradition="+item.id)} data-personal-goal-tradition={item.id} aria-current={activeTradition===item.id?"page":undefined} prefetch={false}>{item.label}</Link>)}
        </nav>:<nav className={styles.tabs+" "+styles.businessViewTabs} data-business-view-tabs aria-label={{en:"Business program",ru:"Бизнес-программа",es:"Programa empresarial"}[locale]}>
          {businessViews.map(item=><Link key={item.id} href={href+(item.id==="summary"?"":"?view="+item.id)} data-business-view-tab={item.id} aria-current={businessView===item.id?"page":undefined} prefetch={false}>{item[locale]}</Link>)}
        </nav>}
      </div>
      <div className={supportStyles.programScreen + " " + styles.paper} data-business-program-screen>
      {format==="basic" ? businessView==="book"?<BusinessGoalBooking locale={locale}/>:<>
        <StandaloneBusinessProgram locale={locale} businessFormat="basic" businessView={businessView}
          formatTitle={ft.title} formatIntro={ft.intro} formatRequest={ft.request}
          businessOverview={businessView==="summary"?<BusinessBenefits locale={locale}/>:null}/>
        {businessView==="details"&&<BusinessVideoTestimonials locale={locale}/>}
      </> : health ? <EgyptianHealthCoaching locale={locale}/> : <>
        {scenario && scenarioCopy && <section className={styles.scenarioIntro} data-goal-coaching-scenario={scenario.id} aria-labelledby="goal-coaching-scenario-title">
          <p className={styles.scenarioNumber}>{{en:"Course",ru:"Курс",es:"Curso"}[locale]} {scenarioIndex+1}</p>
          {scenario.id==="egyptian"
            ? <h2 id="goal-coaching-scenario-title">{scenarioCopy[1]}</h2>
            : <h1 id="goal-coaching-scenario-title">{scenarioCopy[1]}</h1>}
          {scenarioCopy.slice(2).map(paragraph=><p key={paragraph}>{paragraph}</p>)}
          <p className={styles.scenarioNote}>{GOAL_COACHING_FRAMING[locale]}</p>
        </section>}
        {(!scenario || scenario.id==="egyptian") && <StandalonePersonalGoalProgram locale={locale} goalTradition={tradition}/>}
      </>}
      </div>
    </div>
  </main>;
}
