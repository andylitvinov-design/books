"use client";
import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mountain, Gem, Network, ScrollText, Sparkles } from "lucide-react";
import { MessengerDictationButton } from "@/components/app/messenger-dictation-button";
import type { PublicLocale } from "@/lib/public-locales";
import { getShamanicServiceHint } from "@/lib/shamanica-service-hints";
import styles from "./readings-panel.module.css";
import extra from "./artifacts-panel.module.css";

const art = "/images/holistic-house/";
const directions = [
  { id: "power-places", Icon: Mountain, image: art+"ideas-pine-reference.webp", path: "/services/remote-energy-support", material: "/shamanica/results?category=artifacts",
    ru: ["Места Силы", "Поддержка в энергиях Места Силы", "Образы сакральных мест, связь с природой и внутренними ресурсами.", "В традициях работы с Местами Силы природные и храмовые пространства служат символическими ориентирами. Выберите место и сформулируйте намерение для личной практики.", "Заземление и опора", "Сосредоточение на намерении", "Ресурсный образ места", "Запросить поддержку", "Каталог артефактов"],
    en: ["Places of Power", "Support in the energies of Places of Power", "Sacred landscapes, connection with nature and inner resources.", "In traditions of working with Places of Power, natural and temple spaces serve as symbolic points of reference. Choose a place and set an intention for your personal practice.", "Grounding and support", "Focus on intention", "A resourceful image of a place", "Request support", "Artifact catalogue"],
    es: ["Lugares de Poder", "Apoyo en las energías de los Lugares de Poder", "Paisajes sagrados, conexión con la naturaleza y recursos internos.", "En estas tradiciones, los espacios naturales y los templos sirven como referencias simbólicas. Elige un lugar y formula una intención para tu práctica personal.", "Conexión y apoyo", "Enfoque en la intención", "Una imagen de apoyo", "Solicitar apoyo", "Catálogo de artefactos"] },
  { id: "god-channels", Icon: Gem, image: art+"shamanic-approved-mysteries.webp", path: "/holistic-support#talismans", material: "/academy/mysteries/egypt/high-wisdom",
    ru: ["Каналы Богов", "Артефакты Каналов Богов", "Символы богов и богинь, архетипические качества и личное намерение.", "Артефакт может напоминать о качестве, связанном с избранным архетипом. Изучите традицию и обсудите с мастером, какой символ и формат практики подходят вашей ситуации.", "Сила и уверенность", "Мудрость и ясность", "Гармония и созидание", "Изучить артефакты", "Египетские мистерии"],
    en: ["God Channels", "Artifacts of the Channels of Gods", "Symbols of gods and goddesses, archetypal qualities and personal intention.", "An artifact can remind you of a quality associated with a chosen archetype. Explore the tradition and discuss with a master which symbol and practice format fit your situation.", "Strength and confidence", "Wisdom and clarity", "Harmony and creativity", "Explore artifacts", "Egyptian mysteries"],
    es: ["Canales divinos", "Artefactos de los Canales de los Dioses", "Símbolos de dioses y diosas, cualidades arquetípicas e intención personal.", "Un artefacto puede recordar una cualidad asociada a un arquetipo. Explora la tradición y conversa con un maestro sobre el símbolo y el formato de práctica adecuados para tu situación.", "Fuerza y confianza", "Sabiduría y claridad", "Armonía y creatividad", "Explorar artefactos", "Misterios egipcios"] },
  { id: "sefirotic-mandalas", Icon: Network, image: art+"mandala-gold-reference.webp", path: "/holistic-support/mandala", material: "/shamanica/rituals",
    ru: ["Мандалы", "Сефиротические мандалы", "Символическая работа с Древом Жизни и выбранной сферой развития.", "Сефиротическая мандала — образ для созерцания качеств Древа Жизни. Определите важную для вас тему и исследуйте её через форму, цвет и символы в личной практике.", "Баланс и гармония", "Личное развитие", "Сосредоточение на цели", "Открыть мандалы", "Ритуальные практики"],
    en: ["Mandalas", "Sefirotic Mandalas", "Symbolic work with the Tree of Life and a chosen area of development.", "A Sefirotic mandala is an image for contemplating qualities of the Tree of Life. Choose a meaningful theme and explore it through form, colour and symbols in your personal practice.", "Balance and harmony", "Personal development", "Focus on a goal", "Explore mandalas", "Ritual practices"],
    es: ["Mandalas", "Mandalas sefiróticos", "Trabajo simbólico con el Árbol de la Vida y un área de desarrollo.", "Un mandala sefirótico es una imagen para contemplar cualidades del Árbol de la Vida. Elige un tema importante y explóralo mediante formas, colores y símbolos.", "Equilibrio y armonía", "Desarrollo personal", "Enfoque en un objetivo", "Explorar mandalas", "Prácticas rituales"] },
  { id: "daoist-scrolls", Icon: ScrollText, image: art+"tao-fu-balance.webp", path: "/holistic-support#talismans", material: "/holistic-support#dao-guidance",
    ru: ["Даосские свитки", "Даосские талисманы — свитки", "Традиционные символы Фу как напоминание о намерении.", "Даосские талисманы Фу относятся к традициям сакральной письменности. Познакомьтесь с символикой и обсудите с мастером смысл подходящего свитка и правила обращения с ним.", "Гармония пространства", "Личные границы", "Память о намерении", "Изучить талисманы", "Даосские материалы"],
    en: ["Daoist Scrolls", "Daoist Talismans — Scrolls", "Traditional Fu symbols as reminders of intention.", "Daoist Fu talismans belong to traditions of sacred writing. Explore the symbolism and discuss the meaning of a suitable scroll and its respectful use with a master.", "Harmony of space", "Personal boundaries", "Remembering intention", "Explore talismans", "Daoist materials"],
    es: ["Rollos taoístas", "Talismanes taoístas — rollos", "Símbolos tradicionales Fu como recordatorios de una intención.", "Los talismanes taoístas Fu pertenecen a tradiciones de escritura sagrada. Explora su simbolismo y conversa con un maestro sobre el significado y el uso respetuoso de un rollo.", "Armonía del espacio", "Límites personales", "Recordar la intención", "Explorar talismanes", "Materiales taoístas"] }
] as const;

const copy = {
 ru: { title:"Артефакты", lead:"Сакральные артефакты, талисманы и мандалы для символической поддержки и работы с намерением.", heading:"Выберите направление", question:"Найти артефакт или получить подсказку…", submit:"Получить подсказку", hint:"Подсказка для размышления", cta:"Получить персональную рекомендацию", details:"Подробнее о направлениях", focus:"Темы для практики", materials:"Материалы на сайте", top:"К выбору направления", notice:"Это духовные и символические практики, а не гарантия результата. Формат и наличие конкретного артефакта уточняются с мастером. Подсказка формируется на устройстве." },
 en: { title:"Artifacts", lead:"Sacred artifacts, talismans and mandalas for symbolic support and working with intention.", heading:"Choose your direction", question:"Find an artifact or ask for a suggestion…", submit:"Get a suggestion", hint:"A reflection prompt", cta:"Request a Personal Recommendation", details:"Explore each direction", focus:"Themes for practice", materials:"More on our site", top:"Back to directions", notice:"These are spiritual and symbolic practices, not guaranteed outcomes. Confirm the format and availability of a particular artifact with a master. The suggestion is generated on your device." },
 es: { title:"Artefactos", lead:"Artefactos sagrados, talismanes y mandalas para apoyo simbólico y trabajo con la intención.", heading:"Elige tu dirección", question:"Busca un artefacto o pide una sugerencia…", submit:"Recibir sugerencia", hint:"Una pregunta para reflexionar", cta:"Solicitar recomendación personal", details:"Explora cada dirección", focus:"Temas de práctica", materials:"Más en nuestro sitio", top:"Volver a las direcciones", notice:"Son prácticas espirituales y simbólicas, sin resultados garantizados. Confirma el formato y la disponibilidad del artefacto con un maestro. La sugerencia se genera en tu dispositivo." }
} as const;

export function ArtifactsPanel({locale,tradition="all"}:{locale:PublicLocale;tradition?:"all"|"egyptian"|"taoist"}) {
 const t=copy[locale];
 const shownDirections=directions.filter(direction=>tradition==="all"||(tradition==="egyptian"?direction.id==="god-channels":direction.id==="daoist-scrolls"));
 const title=tradition==="egyptian"?({en:"Egyptian Artifacts",ru:"Египетские артефакты",es:"Artefactos egipcios"}[locale]):tradition==="taoist"?({en:"Taoist Artifacts",ru:"Даосские артефакты",es:"Artefactos taoístas"}[locale]):t.title;
 const [question,setQuestion]=useState("");
 const [answer,setAnswer]=useState("");
 function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(question.trim())setAnswer(getShamanicServiceHint("rituals",locale,question.trim()));}
 function edit(value:string){setQuestion(value.slice(0,500));setAnswer("");}
 return <section className={styles.panel} data-reiki-service-panel="artifacts" data-artifacts-panel aria-labelledby="reiki-service-title">
  <header className={styles.hero}>
   <Image src={art+"hero-olive-incense.webp"} alt="" fill sizes="(max-width:820px) 100vw,820px" />
   <div className={styles.heroCopy}><h1 id="reiki-service-title"><Gem aria-hidden="true"/>{title}</h1><p>{t.lead}</p></div>
  </header>
  <nav className={extra.shortcuts} aria-label={t.heading}>{shownDirections.map(({id,Icon,...d})=><a key={id} href={"#artifact-"+id}><Icon aria-hidden="true"/><strong>{d[locale][0]}</strong></a>)}</nav>
  <form className={styles.question+" "+extra.question} onSubmit={submit}>
   <Sparkles className={styles.questionMark} aria-hidden="true"/>
   <input aria-label={t.question} placeholder={t.question} value={question} maxLength={500} onChange={e=>edit(e.target.value)}/>
   {question.trim()&&<button className={styles.send} type="submit" aria-label={t.submit}><ArrowRight size={20}/></button>}
   <MessengerDictationButton locale={locale} className={styles.mic} statusClassName={styles.speechStatus} onBegin={()=>setAnswer("")} onTranscript={(delta:string)=>{setQuestion(current=>(current+(current?" ":"")+delta).slice(0,500));setAnswer("");}}/>
  </form>
  {answer&&<div role="status" className={styles.answer}><strong>{t.hint}</strong><p>{answer}</p></div>}
  <h2 id="artifact-directions" className={styles.heading}>{t.heading}</h2>
  <div className={styles.cards} data-artifacts-grid>{shownDirections.map(({id,Icon,image,...d})=><a key={id} className={styles.card} href={"#artifact-"+id} data-reiki-service-option data-artifact-option={id}>
   <span className={styles.photo}><Image src={image} alt="" fill sizes="(max-width:600px) 33vw,220px" loading="lazy"/></span>
   <span className={styles.cardCopy}><span className={styles.eyebrow}><Icon size={17} aria-hidden="true"/>{d[locale][0]}</span><strong>{d[locale][1]}</strong><span className={styles.lead}>{d[locale][2]}</span></span>
   <span className={styles.arrow}><ArrowRight size={19} aria-hidden="true"/></span>
  </a>)}</div>
  <Link className={styles.cta} href={"/"+locale+"/services/remote-energy-support"} prefetch={false}><Sparkles size={21}/>{t.cta}<ArrowRight size={21}/></Link>
  <h2 className={styles.heading}>{t.details}</h2>
  <div className={extra.details}>{shownDirections.map(({id,Icon,image,path,material,...d},index)=>{
   const a=d[locale];
   return <section id={"artifact-"+id} key={id} className={extra.detail} data-artifact-detail={id} aria-labelledby={"artifact-title-"+id}>
    <div className={extra.detailPhoto}><Image src={image} alt="" fill sizes="(max-width:820px) 100vw,820px" loading="lazy"/><span>{String(index+1).padStart(2,"0")} / {String(shownDirections.length).padStart(2,"0")}</span></div>
    <div className={extra.detailCopy}><p className={styles.eyebrow}><Icon size={20} aria-hidden="true"/>{a[0]}</p><h3 id={"artifact-title-"+id}>{a[1]}</h3><p>{a[3]}</p>
    <h4>{t.focus}</h4><ul>{a.slice(4,7).map(theme=><li key={theme}><Sparkles size={17} aria-hidden="true"/>{theme}</li>)}</ul>
    <Link className={styles.cta} href={"/"+locale+path} prefetch={false}>{a[7]}<ArrowRight size={19}/></Link>
    <h4>{t.materials}</h4><Link className={extra.material} href={"/"+locale+material} prefetch={false}>{a[8]}<ArrowRight size={18}/></Link>
    <a className={extra.back} href="#artifact-directions">↑ {t.top}</a></div>
   </section>;
  })}</div>
  <p className={styles.notice}>{t.notice}</p>
 </section>;
}
