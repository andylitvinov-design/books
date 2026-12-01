"use client";
import Image from "next/image";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {useEffect, useRef, useState, useSyncExternalStore} from "react";
import {inlineHelpReady, subscribeInlineHelp} from "@/lib/ihelp/inline-help-readiness.mjs";
import {ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, ChevronDown, CircleHelp, Coins, GraduationCap, Heart, Leaf, Menu, MessageCircle, Mic, Play, Send, Search, Shield, Sparkles, Sprout, TrendingUp, UserRound, WandSparkles, Zap} from "lucide-react";
import type {PublicLocale} from "@/lib/public-locales";
import {shamanicaCategoryHref} from "@/lib/shamanica-recommendations.mjs";
import styles from "./shamanica-mobile.module.css";
import { isShamanicServiceId, personalSubcategories, shelfCatalog, shamanicServiceHref, type ShelfId, type ShamanicServiceId } from "@/lib/shamanica-personal-catalog";
import {whatsappEnquiryUrl,telegramEnquiryUrlFromWhatsApp} from "@/lib/whatsapp-enquiry";
import { shamanicLandingSlides } from "@/lib/shamanic-landing-slides";
import { ShamanicServiceSlide } from "./shamanic-service-slide";
import { ShamanicaBusinessContent } from "./shamanica-business-content";
import { ShamanicMainNavigation } from "./shamanic-main-navigation";

type Goal="energy"|"relationships"|"money"|"growth";
type Method="remedies"|"artifacts"|"energy"|"rituals"|"learning";
const goals=["energy","relationships","money","growth"] as const;
const methods=["remedies","artifacts","energy","rituals","learning"] as const;
// Existing free Reiki course is an additional real entry, not a new paid offering.
const starts=["free","personal","object","course"] as const;
const icons={energy:Zap,relationships:Heart,money:Coins,growth:TrendingUp,remedies:Sprout,artifacts:Shield,rituals:WandSparkles,learning:GraduationCap,free:Sparkles,personal:Heart,object:Shield,course:BookOpen};
const shelfIcons={guidance:Sparkles,rituals:WandSparkles,remedies:Sprout,mysteries:BookOpen,energy:Heart,academy:GraduationCap} as const;
const personalUi={"ru":{"back":"Все 6 направлений","choose":"Выберите подходящее направление","all":"Все услуги категории"},"en":{"back":"All 6 categories","choose":"Choose a specific service","all":"All services in this category"},"es":{"back":"Las 6 categorías","choose":"Elige un servicio","all":"Todos los servicios de la categoría"}} as const;
const artifactsUi={
 en:{title:"Rituals & Artifacts",lead:"Sacred tools, rituals and symbolic objects for reflection, focus and transformation.",explore:"Explore Artifacts",request:"Request Session",sendNote:"Send your request in the messenger.",heading:"What will you find here?",popular:"Popular Artifacts",all:"See All",other:"More practices"},
 ru:{title:"Ритуалы и артефакты",lead:"Сакральные инструменты, ритуалы и символы для размышления, ясности и перемен.",explore:"Смотреть артефакты",request:"Запросить сессию",sendNote:"Отправьте заявку в мессенджере.",heading:"Что вы найдёте здесь?",popular:"Популярные артефакты",all:"Все",other:"Другие практики"},
 es:{title:"Rituales y artefactos",lead:"Herramientas sagradas, rituales y objetos simbólicos para la reflexión, el enfoque y el cambio.",explore:"Explorar artefactos",request:"Solicitar sesión",sendNote:"Envía tu solicitud en el chat.",heading:"¿Qué encontrarás aquí?",popular:"Artefactos destacados",all:"Ver todos",other:"Más prácticas"}
} as const;
const businessArtifactsUi={
 en:{...artifactsUi.en,title:"Business Artifacts",lead:"Symbolic tools and rituals for reflection, clarity, leadership and growth."},
 ru:{...artifactsUi.ru,title:"Бизнес-артефакты",lead:"Символические инструменты и ритуалы для ясности, лидерства и развития."},
 es:{...artifactsUi.es,title:"Artefactos empresariales",lead:"Herramientas simbólicas y rituales para la claridad, el liderazgo y el crecimiento."}
} as const;
const featuredArtifacts=[
 {id:"personal",title:{en:"Personal talisman",ru:"Личный талисман",es:"Talismán personal"},image:"/academy/reiki-yggdrasil/source/advanced-runes.png",path:"holistic-support#talismans"},
 {id:"fu",title:{en:"Daoist Fu",ru:"Талисман Фу",es:"Talismán Fu"},image:"/images/holistic-house/tao-fu-balance.webp",path:"holistic-support#talismans"},
 {id:"mandala",title:{en:"Personal mandala",ru:"Личная мандала",es:"Mandala personal"},image:"/images/holistic-house/mandala-gold-reference.webp",path:"holistic-support/mandala"}
] as const;

const cabinetCopy={
 en:{subtitle:"Tools for mind, heart, power & life.",open:"Find the right practice · 3 questions",shelves:"Explore the alchemist's shelves"},
 ru:{subtitle:"Инструменты для ума, сердца, силы и жизни.",open:"Подобрать практику · 3 вопроса",shelves:"Полки кабинета алхимика"},
 es:{subtitle:"Herramientas para mente, corazón, fuerza y vida.",open:"Encuentra una práctica · 3 preguntas",shelves:"Estantes del alquimista"}
} as const;
const copy={
ru:{
 subtitle:"Рейки, магия, энергия и развитие.",heroLead:"3 коротких вопроса · Практики Рейки, магии и развития",
 start:"Начать путь",pick:"Подобрать для меня",self:"Для себя",work:"Для бизнеса",help:"iHelp",
 quiz:["Что вам сейчас необходимо?","Какой способ вам ближе?","С чего хотите начать?"],
 goals:["Энергия и защита","Гармония в отношениях","Деньги","Личностное развитие"],
 methods:["Подбор препаратов","Артефакты и места силы","Энергетическая подкачка","Ритуалы и мандалы","Обучение"],
 starts:["Попробовать бесплатно","Личная поддержка","Выбрать инструмент","Пройти курс"],
 servicesTitle:"Ключевые услуги",services:{
 remedies:["Подбор препаратов","Гомеопатия и подбор"],
 artifacts:["Артефакты и места силы","Талисманы и места силы"],
 energy:["Энергоподдержка","Личные Рейки-сеансы"],
 rituals:["Ритуалы и талисманы","Для качеств и целей"],
 learning:["Обучение","Шаманизм, Рейки и магия"],
 free:["Практики Рейки","Бесплатное обучение"]},
 step:"Шаг",of:"из",back:"Назад",search:"Поиск",menu:"Меню"},
en:{
 subtitle:"Reiki, magic, energy & growth.",heroLead:"3 short questions · Reiki, magic & growth",
 start:"Start my path",pick:"Find my path",self:"For myself",work:"For business",help:"iHelp",
 quiz:["What do you need right now?","Which approach suits you?","How would you like to start?"],
 goals:["Energy & protection","Harmony in relationships","Money & prosperity","Personal growth"],
 methods:["Remedy guidance","Artefacts & power places","Energy support","Rituals & mandalas","Learning"],
 starts:["Try something free","One-to-one support","Choose a symbolic tool","Take a course"],
 servicesTitle:"Key services",services:{
 remedies:["Remedy guidance","Homeopathy advice"],
 artifacts:["Artefacts & places","Talismans & power places"],
 energy:["Energy support","Reiki sessions"],
 rituals:["Rituals & talismans","Mandalas & intentions"],
 learning:["Learning","Shamanism, Reiki & magic"],
 free:["Free Reiki practice","Introductory course"]},
 step:"Step",of:"of",back:"Back",search:"Search",menu:"Menu"},
es:{
 subtitle:"Reiki, magia, energía y desarrollo.",heroLead:"3 preguntas · Reiki, magia y desarrollo",
 start:"Iniciar camino",pick:"Encontrar mi camino",self:"Para mí",work:"Negocios",help:"iHelp",
 quiz:["¿Qué necesitas ahora?","¿Qué método prefieres?","¿Cómo quieres empezar?"],
 goals:["Energía y protección","Armonía en relaciones","Dinero y prosperidad","Desarrollo personal"],
 methods:["Orientación sobre remedios","Objetos y lugares de poder","Apoyo energético","Rituales y mandalas","Aprendizaje"],
 starts:["Probar gratis","Apoyo personal","Elegir herramienta","Hacer un curso"],
 servicesTitle:"Servicios principales",services:{
 remedies:["Orientación sobre remedios","Homeopatía personal"],
 artifacts:["Objetos y lugares","Talismanes y lugares de poder"],
 energy:["Apoyo energético","Sesiones personales de Reiki"],
 rituals:["Rituales y talismanes","Mandalas para tus objetivos"],
 learning:["Aprendizaje","Chamanismo, Reiki y magia"],
 free:["Reiki gratis","Curso introductorio"]},
 step:"Paso",of:"de",back:"Volver",search:"Buscar",menu:"Menú"}
} as const;

const mirrorCopy={
 ru:{
  tagline:"Ритуалы · Исцеление · Сакральные путешествия",
  intro:"Подберите шаманскую практику, ритуал или путешествие под свою цель, состояние или жизненную ситуацию.",
  play:"Посмотреть короткое видео о природе",or:"ИЛИ",next:"Далее",
  placeholder:"Опишите вашу цель или ситуацию…",dictate:"Открыть клавиатуру для диктовки",
  hint:"Необязательно. Текст остаётся на странице, рекомендации строятся по выбранному направлению."
 },
 en:{
  tagline:"Rituals · Healing · Sacred Journeys",
  intro:"Find the right shamanic practice, ritual or journey for your current goal, state or life situation.",
  play:"Play a short nature video",or:"OR",next:"Next",
  placeholder:"Describe your goal or situation…",dictate:"Open keyboard for dictation",
  hint:"Optional. Your text stays on this page; recommendations follow your selected path."
 },
 es:{
  tagline:"Rituales · Sanación · Viajes sagrados",
  intro:"Encuentra una práctica chamánica, ritual o viaje acorde con tu objetivo o situación actual.",
  play:"Reproducir un vídeo breve de naturaleza",or:"O",next:"Siguiente",
  placeholder:"Describe tu objetivo o situación…",dictate:"Abrir teclado para dictar",
  hint:"Opcional. El texto permanece en esta página; las recomendaciones siguen la opción elegida."
 }
} as const;
const quizPhotos={
 energy:"/images/holistic-house/reiki-practitioner-sunrise.webp",
 relationships:"/videos/holistic-house/film-collection-v3/heart-flow.jpg",
 money:"/videos/holistic-house/money-films-v1/abundance-tree.jpg",
 growth:"/videos/holistic-house/film-collection-v3/forest-renewal.jpg",
 remedies:"/images/holistic-house/distance-homeopathy.webp",
 artifacts:"/images/holistic-house/tao-fu-balance.webp",
 rituals:"/images/holistic-house/mandala-gold-reference.webp",
 learning:"/images/holistic-house/books-library.webp",
 free:"/images/holistic-house/reiki-practitioner-sunrise.webp",
 personal:"/images/holistic-house/reiki-approved-sunrise-v3.webp",
 object:"/images/holistic-house/tao-fu-balance.webp",
 course:"/images/holistic-house/books-library.webp"
} as const;

function ShelfFace({ id, title, summary }: { id: ShelfId; title: string; summary: string }) {
 const Icon = shelfIcons[id];
 return <>
  <span className={styles.servicePhoto} aria-hidden="true" />
  <span className={styles.serviceBody}>
   <Icon size={27} strokeWidth={1.8} aria-hidden="true" />
   <strong>{title}</strong><span>{summary}</span>
   <ArrowRight className={styles.artifactCardArrow} size={16} aria-hidden="true" />
  </span>
 </>;
}

export function ShamanicaHeader({locale, business = false, service}: {
 locale: PublicLocale; business?: boolean; service?: ShamanicServiceId;
}) {
 const router = useRouter();
 const pathname = (usePathname() || "").replace(/\/$/, "");
 const helpReady = useSyncExternalStore(subscribeInlineHelp, () => inlineHelpReady(pathname), () => false);
 const t = copy[locale];
 return <>
   <header className={styles.header}>
    <Link className={styles.brand} href={locale==="en"?"/":"/"+locale} prefetch={false}><Leaf size={33} strokeWidth={1.8} aria-hidden="true"/><span>Holistic House{<small className={styles.brandSub}>{locale==="ru"?"АКАДЕМИЯ":locale==="es"?"ACADEMIA":"ACADEMY"}</small>}</span></Link>
    <div className={styles.tools}>
     <label className={styles.lang}>
      <span className={styles.srOnly}>Language</span>
      <select aria-label="Language" value={locale} onChange={event => {
       const hash = window.location.hash;
       const section = !business && !service && shamanicLandingSlides.some(slide => "#" + slide.id === hash) ? hash : "";
       router.push("/" + event.target.value + "/shamanica" + (business ? "/business" : service ? "/" + service : section));
      }}>
       <option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option>
      </select><ChevronDown size={15} aria-hidden="true"/>
     </label>
     <Link className={styles.iconButton} href={"/"+locale+"/explore"} aria-label={t.search} prefetch={false}><Search size={22}/></Link>
     <button type="button" className={styles.helpButton} data-shamanica-ihelp-trigger disabled={!helpReady} aria-haspopup="dialog" aria-controls="hh-ihelp-panel" aria-label={t.help} onClick={()=>window.dispatchEvent(new Event("hh:open-ihelp"))}><CircleHelp size={22} aria-hidden="true"/></button>
     <Link className={styles.profileButton} href={"/"+(locale==="es"?"en":locale)+"/app/portrait"} aria-label={locale==="ru"?"Профиль":locale==="es"?"Perfil":"Profile"} prefetch={false}><UserRound size={23}/></Link>
     <details className={styles.menu}><summary className={styles.iconButton} aria-label={t.menu}><Menu size={22}/></summary>
      <nav className={styles.menuPop}><Link href={locale==="en"?"/":"/"+locale}>{t.self}</Link><Link href={"/"+locale+"/shamanica/business"}>{t.work}</Link><Link href={"/"+locale+"/academy"}>{t.services.learning[0]}</Link><Link href={"/"+locale+"/explore"}>{t.search}</Link></nav>
     </details>
    </div>
   </header>
   {!business && (!service || service === "guidance") ? <ShamanicMainNavigation locale={locale} advice={service === "guidance"} /> : <nav className={styles.audiences} aria-label="Audience">
    <Link className={!business?styles.audienceActive:undefined} aria-current={!business?"page":undefined} href={"/"+locale+"/shamanica"}><Heart size={18}/>{t.self}</Link>
    <Link className={business?styles.audienceActive:undefined} aria-current={business?"page":undefined} href={"/"+locale+"/shamanica/business"}><BriefcaseBusiness size={18}/>{t.work}</Link>
    <button type="button" aria-label={t.help} onClick={()=>window.dispatchEvent(new Event("hh:open-ihelp"))}><Sparkles size={18}/>{t.help}</button>
   </nav>}
 </>;
}

// A native hash click before App Router hydration can be overwritten by its
// initial canonical history replace. Keep the real anchors and their layout,
// but do not expose same-document navigation until this client tree commits.
// useSyncExternalStore keeps SSR and the hydration render identical; its
// client snapshot is published after hydration, without a timer or URL rewrite.
const subscribeFragmentHydration = () => () => {};
const fragmentClientSnapshot = () => true;
const fragmentServerSnapshot = () => false;

export function ShamanicaMobile({locale,audience="self"}:{locale:PublicLocale;audience?:"self"|"business"}){
 const business=audience==="business";
 const router=useRouter(),t=copy[locale],a=(business?businessArtifactsUi:artifactsUi)[locale];
 const fragmentNavigationReady = useSyncExternalStore(subscribeFragmentHydration, fragmentClientSnapshot, fragmentServerSnapshot);
 const [step,setStep]=useState(0);
 const [goal,setGoal]=useState<Goal>("energy");
 const [method,setMethod]=useState<Method>("energy");
 const [startChoice,setStartChoice]=useState<(typeof starts)[number]>("personal");
 const [intention,setIntention]=useState("");
 const [videoPlaying,setVideoPlaying]=useState(false);
 const [selectedShelf,setSelectedShelf]=useState<ShelfId|null>(null);
 const [requestOpen,setRequestOpen]=useState(false);
 const whatsapp=whatsappEnquiryUrl({locale,service:a.title+" · "+a.request,request:a.request});
 const telegram=telegramEnquiryUrlFromWhatsApp(whatsapp);
 const shelfBackRef=useRef<HTMLButtonElement|null>(null);
 useEffect(()=>{if(selectedShelf)shelfBackRef.current?.focus();},[selectedShelf]);
 const inputRef=useRef<HTMLInputElement|null>(null);
 const videoRef=useRef<HTMLVideoElement|null>(null);
 const mirror=mirrorCopy[locale];
 const choose=(choice:string)=>{
  if(step===0)setGoal(choice as Goal);
  else if(step===1)setMethod(choice as Method);
  else setStartChoice(choice as (typeof starts)[number]);
 };
 // Optional words help select an existing focus locally; private free text
 // is never sent in a URL, analytics event or external provider request.
 const describe=(value:string)=>{
  setIntention(value);
  const words=value.toLowerCase();
  if(/love|relation|family|partner|любов|отнош|семь|партн|amor|relaci|famil/.test(words))setGoal("relationships");
  else if(/money|financ|business|career|денег|деньг|финанс|бизнес|работ|dinero|negocio|econom/.test(words))setGoal("money");
  else if(/learn|grow|develop|meaning|разв|обуч|путь|crecim|aprend|desarroll/.test(words))setGoal("growth");
  else if(/energy|protect|healing|health|энерг|защит|сил|здоров|energ|protec|salud/.test(words))setGoal("energy");
 };
 const advance=()=>{
  if(step<2){setStep(value=>value+1);return;}
  const qs=new URLSearchParams({goal,method,start:startChoice});
  router.push("/"+locale+"/shamanica/results?"+qs.toString());
 };
 const playIntro=()=>{
  setVideoPlaying(true);
  // Playback starts only in a user gesture. Safari's native controls remain
  // available if playback requires a second tap.
  void videoRef.current?.play().catch(()=>{});
 };
 const choices=step===0?goals.map((id,i)=>({id,label:t.goals[i]}))
  :step===1?methods.map((id,i)=>({id,label:t.methods[i]}))
  :starts.map((id,i)=>({id,label:t.starts[i]}));
 const chosen=step===0?goal:step===1?method:startChoice;
 return <main className={styles.page} lang={locale} data-shamanica-mobile data-shamanica-audience={business?"business":"self"} data-shamanica-business-page={business?"true":undefined} data-shamanica-expanded={selectedShelf?"true":undefined}>
  <div className={styles.container}>
   <ShamanicaHeader locale={locale} business={business}/>
   <section className={styles.hero} aria-labelledby="shamanica-hero-title">
    {<div className={styles.artifactHero} data-shamanic-artifact-hero>
     <div className={styles.artifactHeroArt} aria-hidden="true"/>
     <div className={styles.artifactHeroText}>
      <span className={styles.artifactEyebrow}><Sparkles size={17} aria-hidden="true"/>{artifactsUi[locale].title}</span>
      <h1 id="shamanica-hero-title">{a.title}</h1>
      <p>{a.lead}</p>
     </div>
     <div className={styles.artifactActions}>
      {business?<a href="#business-artifact-list" data-shamanic-explore-artifacts>{a.explore}<ArrowRight size={18} aria-hidden="true"/></a>:<a href="#shamanic-artifact-list" inert={!fragmentNavigationReady} data-shamanic-explore-artifacts>{a.explore}<ArrowRight size={18} aria-hidden="true"/></a>}
      <button type="button" aria-expanded={requestOpen} aria-controls="shamanic-session-contact" data-shamanic-request-session onClick={()=>setRequestOpen(open=>!open)}>{a.request}<ChevronDown size={17} aria-hidden="true"/></button>
     </div>
     <div id="shamanic-session-contact" className={styles.sessionContact} hidden={!requestOpen} data-shamanic-session-contact>
      <div className={styles.sessionChannels}>
       <a href={whatsapp} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" data-messenger-only-channel="whatsapp"><MessageCircle size={16} aria-hidden="true"/>WhatsApp</a>
       <a href={telegram} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" data-messenger-only-channel="telegram"><Send size={16} aria-hidden="true"/>Telegram</a>
      </div><small>{a.sendNote}</small>
     </div>
    </div>}
   </section>
   {business?<ShamanicaBusinessContent locale={locale}/>:<>
   <section className={styles.services} data-shamanica-cabinet-shelves aria-labelledby="shamanica-services-title">
    <h2 id="shamanica-services-title" className={styles.sectionTitle}>{a.heading}</h2>
    {selectedShelf?<div id="shamanica-subcategory-panel" className={styles.subcategoryPanel} data-shamanica-subcategories={selectedShelf} aria-live="polite">
      <button ref={shelfBackRef} type="button" className={styles.subcategoryBack} onClick={()=>setSelectedShelf(null)}><ArrowLeft size={18} aria-hidden="true"/>{personalUi[locale].back}</button>
      <h3>{shelfCatalog.find(item=>item.id===selectedShelf)?.title[locale]}</h3>
      <p>{personalUi[locale].choose}</p>
      <div className={styles.subcategoryGrid}>
       {personalSubcategories[selectedShelf].map((option,index)=><Link href={"/"+locale+"/"+option.path} prefetch={false} key={option.path+"-"+index}
        className={styles.subcategoryLink} data-shamanica-subcategory={selectedShelf+"-"+index}>
        <span className={styles.subcategoryCount}>{index+1}</span><strong>{option.title[locale]}</strong><ArrowRight size={17} aria-hidden="true"/>
       </Link>)}
      </div>
      <Link className={styles.subcategoryAll} prefetch={false}
       href={selectedShelf==="mysteries"?"/"+locale+"/academy/mysteries":shamanicaCategoryHref(locale,shelfCatalog.find(item=>item.id===selectedShelf)?.category||"guidance")}>
       {personalUi[locale].all}<ArrowRight size={17} aria-hidden="true"/>
      </Link>
     </div>:<div className={styles.serviceGrid}>{shamanicLandingSlides.map(slide =>
       <a key={slide.id} href={"#" + slide.id} inert={!fragmentNavigationReady} className={styles.serviceCard} data-shamanica-service={slide.shelf}>
        <ShelfFace id={slide.shelf} title={slide.copy[locale].title} summary={slide.copy[locale].summary} />
       </a>
     )}</div>}
     <section id="shamanic-artifact-list" className={styles.featuredArtifacts} data-shamanic-featured-artifacts aria-labelledby="shamanic-featured-title">
      <div className={styles.featuredHeader}><h2 id="shamanic-featured-title"><Sparkles size={20} aria-hidden="true"/>{a.popular}</h2>
       <a href={shamanicaCategoryHref(locale,"artifacts")}>{a.all}<ArrowRight size={15} aria-hidden="true"/></a></div>
      <div className={styles.featuredGrid}>{featuredArtifacts.map(item=><a key={item.id} href={"/"+locale+"/"+item.path} data-shamanic-featured={item.id}>
       <span className={styles.featuredPhoto}><Image src={item.image} alt="" fill sizes="(max-width:640px) 30vw, 190px"/></span><strong>{item.title[locale]}</strong>
      </a>)}</div>
     </section>
     {!selectedShelf && <div className={styles.serviceGrid} data-shamanic-more-practices>
      {shelfCatalog.filter(({ id }) => !isShamanicServiceId(id)).map(({ id, title, subtitle }) =>
       <button key={id} type="button" className={styles.serviceCard} data-shamanica-service={id}
        aria-controls="shamanica-subcategory-panel" aria-expanded={false} onClick={()=>setSelectedShelf(id)}>
        <ShelfFace id={id} title={title[locale]} summary={subtitle[locale]} />
       </button>
      )}
     </div>}
     {shamanicLandingSlides.map(slide => <ShamanicServiceSlide key={slide.id} slide={slide} locale={locale} />)}
     <nav className={styles.practiceLibrary} data-shamanic-practice-library aria-label={a.other}>
      <h2>{a.other}</h2>
      {shelfCatalog.map(({ id, title }) => isShamanicServiceId(id) &&
       <Link key={id} href={shamanicServiceHref(locale, id)} prefetch={false}>
        {title[locale]}<ArrowRight size={16} aria-hidden="true" />
       </Link>)}
      <Link href={"/"+locale+"/shamanica/business"} prefetch={false} data-shamanic-business-link>
       <BriefcaseBusiness size={16} aria-hidden="true"/>{t.work}<ArrowRight size={16} aria-hidden="true"/>
      </Link>
     </nav>
   </section>
   <details className={styles.toolsDrawer} data-shamanica-extras>
    <summary><Sparkles size={18} aria-hidden="true"/>{cabinetCopy[locale].open}<ChevronDown size={18} aria-hidden="true"/></summary>
   <section id="shamanica-quiz" className={styles.quiz} data-shamanica-quiz data-quiz-step={step+1} aria-labelledby="shamanica-quiz-question">
    <div className={styles.quizTop}>
     <span className={styles.stepLabel}>{t.step} {step+1} {t.of} 3</span>
     <span className={styles.progress} aria-label={t.step+" "+(step+1)+" / 3"}>
      {[0,1,2].map(i=><span key={i} className={i<=step?styles.progressOn:""}/>)}
     </span>
    </div>
    <div className={styles.quizTitleRow}>
     {step>0&&<button className={styles.quizBack} type="button" onClick={()=>setStep(value=>Math.max(0,value-1))} aria-label={t.back}>‹</button>}
     <h2 id="shamanica-quiz-question" aria-live="polite">{t.quiz[step]}</h2>
    </div>
    <div className={styles.answers} role="group" aria-label={t.quiz[step]}>
     {choices.map(({id,label})=>{
      const Icon=icons[id as keyof typeof icons];
      return <button type="button" key={id} onClick={()=>choose(id)} data-shamanica-answer={id} aria-pressed={chosen===id}
       className={styles.answer+" "+(chosen===id?styles.answerSelected:"")}>
       <span className={styles.answerPhoto}><Image src={quizPhotos[id as keyof typeof quizPhotos]} alt="" fill sizes="(max-width:640px) 45vw, 240px"/></span>
       <span className={styles.answerText}><Icon size={24} strokeWidth={1.8} aria-hidden="true"/><span>{label}</span></span>
      </button>;
     })}
    </div>
    {step===0&&<>
     <div className={styles.orSeparator}><span>{mirror.or}</span></div>
     <div className={styles.requestField}>
      <Sparkles size={21} aria-hidden="true"/>
      <input ref={inputRef} type="text" value={intention} onChange={event=>describe(event.target.value)}
       maxLength={280} placeholder={mirror.placeholder} aria-label={mirror.placeholder}/>
      <button type="button" onClick={()=>inputRef.current?.focus()} aria-label={mirror.dictate}><Mic size={23}/></button>
     </div>
     <p className={styles.inputHint}>{mirror.hint}</p>
    </>}
    <button type="button" className={styles.nextButton} data-shamanica-next onClick={advance}>
     {mirror.next}<ArrowRight size={24} aria-hidden="true"/>
    </button>
   </section>
    <section className={styles.videoRoom} aria-label={mirror.play}>
     <div className={styles.mirrorScreen}>
      <video ref={videoRef} className={styles.mirrorVideo} poster="/videos/holistic-house/film-collection-v3/sun-autumn-hills.jpg" src="/videos/holistic-house/film-collection-v3/sun-autumn-hills.mp4"
       preload="none" playsInline controls={videoPlaying} onEnded={()=>setVideoPlaying(false)} aria-label={mirror.play}/>
      {!videoPlaying&&<button type="button" className={styles.mirrorPlay} onClick={playIntro} aria-label={mirror.play}>
       <Play size={25} fill="currentColor" strokeWidth={1.2} aria-hidden="true"/>
      </button>}
     </div>
    </section>
   </details>
   </>}
  </div>
 </main>;
}
