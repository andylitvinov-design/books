"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, BriefcaseBusiness, Flower2, Gem, FlaskConical, Network, Sparkles } from "lucide-react";
import styles from "./extra-help-panel.module.css";

const art="/images/holistic-house/";
const directions=[
 {id:"energy",Icon:Flower2,image:"magic-mirror-lotus.webp",path:"/services/remote-energy-support",material:"/academy/reiki",
 en:["Energy Support","Energy Support","Reiki and ritual practices for your intentions.","Explore Reiki and traditional ritual practices as opportunities for relaxation, reflection and focusing on your current situation.","Reiki support","Grounding and personal balance","Rituals for your intention","Explore energy support","Reiki Academy"],
 ru:["Энергия","Энергетическая поддержка","Рейки и ритуальные практики для вашего намерения.","Познакомьтесь с Рейки и традиционными ритуальными практиками для расслабления, размышления и внимания к вашей ситуации.","Поддержка Рейки","Заземление и личный баланс","Ритуалы для намерения","Выбрать энергетическую поддержку","Академия Рейки"],
 es:["Energía","Apoyo energético","Reiki y rituales para tu intención.","Explora Reiki y prácticas rituales tradicionales para relajarte, reflexionar y enfocarte en tu situación.","Apoyo Reiki","Conexión y equilibrio personal","Rituales para tu intención","Explorar apoyo energético","Academia Reiki"]},
 {id:"artifacts",Icon:Gem,image:"mandala-gold-reference.webp",path:"/holistic-support#talismans",material:"/shamanica/results?category=artifacts",
 en:["Talismans & Artifacts","Talismans & Artifacts","Sacred objects and mandalas for your intention.","Choose a talisman, mandala or symbolic object to remind you of a quality you wish to develop or an important life intention. These objects do not cause external events.","Personal qualities","Focus on an intention","Meaningful life transitions","Explore artifacts","Artifact catalogue"],
 ru:["Артефакты","Талисманы и артефакты","Сакральные предметы и мандалы для намерения.","Выберите талисман, мандалу или символический предмет как напоминание о качестве, которое хотите развить, или важном жизненном намерении. Предметы не вызывают внешних событий.","Личные качества","Фокус на намерении","Важные жизненные переходы","Изучить артефакты","Каталог артефактов"],
 es:["Artefactos","Talismanes y artefactos","Objetos sagrados y mandalas para tu intención.","Elige un talismán, mandala u objeto simbólico como recordatorio de una cualidad que deseas desarrollar o una intención importante. Estos objetos no causan acontecimientos externos.","Cualidades personales","Enfoque en una intención","Transiciones vitales","Explorar artefactos","Catálogo de artefactos"]},
 {id:"homeopathy",Icon:FlaskConical,image:"distance-homeopathy.webp",path:"/services/psychohomeopathy",material:"/services/catalog",
 en:["Homeopathy","Homeopathic Support","Explore the complementary approach and consultation.","Discuss your preferences and the author's symbolic psycho-homeopathy approach with a practitioner. Homeopathy lacks reliable evidence for treating health conditions and is not a substitute for medical care.","Personal consultation","Explore the approach","Discuss safe next steps","Explore the approach","Service catalogue"],
 ru:["Гомеопатия","Гомеопатическая поддержка","Дополнительный подход и консультация.","Обсудите со специалистом свои предпочтения и авторский символический подход психогомеопатии. Надёжных доказательств лечения заболеваний гомеопатией нет; она не заменяет медицинскую помощь.","Персональная консультация","Знакомство с подходом","Обсуждение безопасных шагов","Изучить подход","Каталог услуг"],
 es:["Homeopatía","Apoyo homeopático","Conoce el enfoque complementario y la consulta.","Comenta tus preferencias y el enfoque simbólico de psico-homeopatía con un especialista. No hay evidencia fiable de eficacia para tratar enfermedades; no sustituye la atención médica.","Consulta personal","Conocer el enfoque","Comentar pasos seguros","Conocer el enfoque","Catálogo de servicios"]},
 {id:"constellations",Icon:Network,image:"homepage-constellations.svg",path:"/services/systemic-constellations",material:"/services/catalog",
 en:["Constellations & Archetypes","Constellations & Archetypes","Explore systemic patterns and archetypal themes.","Explore family, relationship and work dynamics through systemic constellations and archetypal reflection. A session can help you consider new perspectives without establishing hidden causes as facts.","Family and relationships","Roles and recurring patterns","Archetypal qualities","Explore constellations","Related services"],
 ru:["Расстановки","Расстановки и архетипы","Исследование системных связей и архетипов.","Исследуйте семейные, партнёрские и рабочие отношения через системные расстановки и архетипические образы. Сессия помогает рассмотреть новые перспективы, не устанавливая скрытые причины как факты.","Семья и отношения","Роли и повторяющиеся сценарии","Архетипические качества","Изучить расстановки","Другие услуги"],
 es:["Constelaciones","Constelaciones y arquetipos","Explora patrones sistémicos y temas arquetípicos.","Explora dinámicas familiares, relacionales y laborales mediante constelaciones sistémicas y reflexión arquetípica. Considera nuevas perspectivas sin presentar causas ocultas como hechos.","Familia y relaciones","Roles y patrones recurrentes","Cualidades arquetípicas","Explorar constelaciones","Servicios relacionados"]}
];
const copy={
 en:{title:"Extra Help",eyebrow:"SUPPORT · EXTRA HELP",lead:"Additional tools and practices for your situation, intentions and personal reflection.",choose:"Choose your type of support",themes:"Themes to explore",more:"More on our site",top:"Back to all options",notice:"Symbolic practices do not guarantee outcomes or replace professional medical or psychological care."},
 ru:{title:"Дополнительная помощь",eyebrow:"ПОДДЕРЖКА · ДОПОЛНИТЕЛЬНО",lead:"Дополнительные инструменты и практики для вашей ситуации, намерений и личного развития.",choose:"Выберите вид поддержки",themes:"Темы для практики",more:"Материалы на сайте",top:"Ко всем направлениям",notice:"Символические практики не гарантируют результат и не заменяют медицинскую или психологическую помощь."},
 es:{title:"Apoyo adicional",eyebrow:"APOYO · AYUDA ADICIONAL",lead:"Herramientas y prácticas adicionales para tu situación, intenciones y reflexión personal.",choose:"Elige tu tipo de apoyo",themes:"Temas para explorar",more:"Más en nuestro sitio",top:"Volver a las opciones",notice:"Las prácticas simbólicas no garantizan resultados ni sustituyen la atención médica o psicológica."}
};
const businessContent={
 energy:{
  image:"reiki-approved-sunrise-v3.webp",material:"/holistic-support/mandala",
  en:["Energy Support","Business Energy Support","Reiki and reflective practices for leaders and teams.","Explore Reiki and traditional ritual practices for relaxation, personal reflection and intentional preparation for important business decisions. These practices do not guarantee changes in business performance.","Personal grounding for leaders","Team wellbeing and voluntary reflection","Preparing for important decisions","Explore energy support","Mandala practices"],
  ru:["Энергия","Энергоподдержка бизнеса","Рейки и практики для руководителя и команды.","Познакомьтесь с Рейки и традиционными ритуальными практиками для расслабления, осмысления ситуации и подготовки к важным бизнес-решениям. Эти практики не гарантируют изменения бизнес-показателей.","Личная опора руководителя","Благополучие команды и добровольные практики","Подготовка к важным решениям","Выбрать энергетическую поддержку","Практики с мандалами"],
  es:["Energía","Apoyo energético empresarial","Reiki y prácticas de reflexión para líderes y equipos.","Explora Reiki y prácticas rituales tradicionales para relajarte, reflexionar y prepararte para decisiones empresariales importantes. Estas prácticas no garantizan cambios en el rendimiento del negocio.","Conexión personal del líder","Bienestar y reflexión voluntaria del equipo","Preparación para decisiones importantes","Explorar apoyo energético","Prácticas con mandalas"]
 },
 artifacts:{
  image:"tao-fu-balance.webp",
  en:["Talismans & Artifacts","Business Talismans & Artifacts","Symbolic objects for leadership, workspace and goals.","Explore talismans, mandalas and traditional symbols as reminders of your leadership qualities, intentions for a project or values in your workspace. They do not cause business events or financial outcomes.","Leadership qualities","Project intention and milestones","Meaningful workspace symbols","Explore business artifacts","Artifact catalogue"],
  ru:["Артефакты","Талисманы и артефакты для бизнеса","Символическая поддержка лидерства, пространства и целей.","Познакомьтесь с талисманами, мандалами и традиционными символами как напоминаниями о лидерских качествах, намерениях проекта и ценностях рабочего пространства. Они не вызывают бизнес-событий и финансовых результатов.","Лидерские качества","Намерение и этапы проекта","Символы рабочего пространства","Изучить бизнес-артефакты","Каталог артефактов"],
  es:["Artefactos","Talismanes y artefactos empresariales","Objetos simbólicos para el liderazgo, el espacio y los objetivos.","Explora talismanes, mandalas y símbolos tradicionales como recordatorios de tus cualidades de liderazgo, intenciones de un proyecto o valores del espacio de trabajo. No provocan acontecimientos empresariales ni resultados financieros.","Cualidades de liderazgo","Intención y etapas del proyecto","Símbolos del espacio de trabajo","Explorar artefactos empresariales","Catálogo de artefactos"]
 },
 homeopathy:{
  en:["Homeopathy","Homeopathic Support for Leaders","Discuss wellbeing preferences with a practitioner.","Discuss your wellbeing preferences and the author's symbolic psycho-homeopathy approach in the context of professional demands. Homeopathy lacks reliable evidence for treating health conditions and does not replace medical care.","Personal consultation","Wellbeing in professional life","Discuss safe next steps","Explore the approach","Service catalogue"],
  ru:["Гомеопатия","Гомеопатическая поддержка руководителя","Обсудите со специалистом предпочтения в поддержке состояния.","Обсудите свои предпочтения и авторский символический подход психогомеопатии в контексте профессиональной нагрузки. Надёжных доказательств лечения заболеваний гомеопатией нет; она не заменяет медицинскую помощь.","Персональная консультация","Благополучие в профессиональной жизни","Обсуждение безопасных шагов","Изучить подход","Каталог услуг"],
  es:["Homeopatía","Apoyo homeopático para líderes","Comenta tus preferencias de bienestar con un especialista.","Comenta tus preferencias de bienestar y el enfoque simbólico de psico-homeopatía en el contexto de las exigencias profesionales. No hay evidencia fiable de eficacia para tratar enfermedades; no sustituye la atención médica.","Consulta personal","Bienestar en la vida profesional","Comentar pasos seguros","Conocer el enfoque","Catálogo de servicios"]
 },
 constellations:{
  material:"/services/business-consulting#business-offers",
  en:["Constellations & Archetypes","Business Constellations & Archetypes","Explore roles, partnerships and organizational patterns.","Use systemic constellations and archetypal reflection to explore leadership, team roles, partnerships and recurring organizational patterns. Treat insights as hypotheses to check against real business information, not hidden facts.","Team roles and organizational structure","Money, value and partnerships","Leadership and business transitions","Explore business constellations","Business consulting"],
  ru:["Расстановки","Бизнес-расстановки и архетипы","Исследуйте роли, партнёрство и организационные сценарии.","Исследуйте лидерство, роли команды, партнёрские отношения и повторяющиеся организационные сценарии через системные расстановки и архетипические образы. Рассматривайте инсайты как гипотезы для проверки реальными данными бизнеса, а не как скрытые факты.","Роли команды и структура организации","Деньги, ценность и партнёрство","Лидерство и бизнес-переходы","Изучить бизнес-расстановки","Бизнес-консалтинг"],
  es:["Constelaciones","Constelaciones y arquetipos empresariales","Explora roles, alianzas y patrones organizativos.","Explora el liderazgo, los roles del equipo, las alianzas y los patrones organizativos mediante constelaciones sistémicas y reflexión arquetípica. Considera las ideas como hipótesis que se contrastan con datos reales, no como hechos ocultos.","Roles y estructura organizativa","Dinero, valor y alianzas","Liderazgo y transiciones empresariales","Explorar constelaciones empresariales","Consultoría empresarial"]
 }
};
const businessCopy={
 en:{title:"Extra Support",eyebrow:"BUSINESS · EXTRA SUPPORT",lead:"Additional support and reflective tools for leaders, teams and business goals.",choose:"Choose your type of support"},
 ru:{title:"Дополнительная поддержка",eyebrow:"БИЗНЕС · ДОПОЛНИТЕЛЬНО",lead:"Дополнительная поддержка и практики для руководителей, команды и бизнес-целей.",choose:"Выберите вид поддержки"},
 es:{title:"Apoyo adicional",eyebrow:"NEGOCIOS · APOYO ADICIONAL",lead:"Apoyo adicional y prácticas de reflexión para líderes, equipos y objetivos empresariales.",choose:"Elige tu tipo de apoyo"}
};
/** @param {{locale?: string, variant?: 'personal'|'business', onlyDirection?: 'energy'|'artifacts'|'homeopathy'|'constellations'|null, proMode?: boolean}} props */
export function ExtraHelpPanel({locale="en",variant="personal",onlyDirection=null,proMode=false}){
 const lang=copy[locale]?locale:"en",isBusiness=variant==="business";
 const t=isBusiness?{...copy[lang],...businessCopy[lang]}:copy[lang];
 const allItems=isBusiness?directions.map(d=>({...d,...businessContent[d.id]})):directions;
 const items=onlyDirection?allItems.filter(d=>d.id===onlyDirection):proMode&&!isBusiness?allItems.filter(d=>d.id!=="homeopathy"):allItems;
 const [active,setActive]=useState(null);
 return <section className={styles.panel} data-extra-help data-extra-help-variant={isBusiness?"business":"personal"} aria-labelledby="extra-help-title">
  {!proMode && <nav className={styles.menu} data-extra-help-submenu aria-label={t.choose}>
   {items.map(({id,Icon,...d})=><a key={id} href={"#extra-help-"+id} data-extra-help-tab={id} aria-current={active===id?"location":undefined} onClick={()=>setActive(id)}><Icon size={23} aria-hidden="true"/><span>{d[lang][0]}</span></a>)}
  </nav>}
  {!proMode && <header className={styles.hero} id="extra-help-overview">
   <p className={styles.eyebrow}><BriefcaseBusiness size={17} aria-hidden="true"/>{t.eyebrow}</p>
   <h1 id="extra-help-title">{t.title}</h1><p>{t.lead}</p>
  </header>}
  {proMode?<h2 className={styles.heading} id="extra-help-overview"><span id="extra-help-title">{{en:"Pro · Personal support",ru:"Pro · Личная поддержка",es:"Pro · Apoyo personal"}[lang]}</span></h2>:<h2 className={styles.heading}>{t.choose}</h2>}
  <div className={styles.cards} data-extra-help-cards>
   {items.map(({id,Icon,image,...d})=><a key={id} href={"#extra-help-"+id} className={styles.card} data-extra-help-card={id} onClick={()=>setActive(id)}>
    <div className={styles.cardPhoto} style={{backgroundImage:"url("+art+image+")"}}><span><Icon size={21} aria-hidden="true"/></span></div>
    <div className={styles.cardText}><h3>{d[lang][1]}</h3><p>{d[lang][2]}</p><ArrowRight size={17} aria-hidden="true"/></div>
   </a>)}
  </div>
  <div className={styles.details} data-extra-help-details>
   {items.map(({id,Icon,image,path,material,...d},index)=>{
    const a=d[lang];return <article key={id} id={"extra-help-"+id} className={styles.detail} data-extra-help-detail={id} aria-labelledby={"extra-help-title-"+id}>
     <div className={styles.detailPhoto} style={{backgroundImage:"url("+art+image+")"}}><span>{String(index+1).padStart(2,"0")} / {String(items.length).padStart(2,"0")}</span></div>
     <div className={styles.detailBody}><p className={styles.kicker}><Icon size={19} aria-hidden="true"/>{a[0]}</p><h2 id={"extra-help-title-"+id}>{a[1]}</h2><p className={styles.description}>{a[3]}</p>
      <h3>{t.themes}</h3><ul>{a.slice(4,7).map(theme=><li key={theme}><Sparkles size={17} aria-hidden="true"/>{theme}</li>)}</ul>
      <Link href={"/"+lang+path} prefetch={false} className={styles.cta} data-extra-help-cta={id}>{a[7]}<ArrowRight size={19} aria-hidden="true"/></Link>
      <h3>{t.more}</h3><Link href={"/"+lang+material} prefetch={false} className={styles.material}><BookOpen size={18} aria-hidden="true"/>{a[8]}<ArrowRight size={17} aria-hidden="true"/></Link>
      <a href="#extra-help-overview" className={styles.back} onClick={()=>setActive(null)}>↑ {t.top}</a>
     </div>
    </article>;
   })}
  </div><p className={styles.notice}>{t.notice}</p>
 </section>;
}
