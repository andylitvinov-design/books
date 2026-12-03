import { Landmark, Sun } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import { MandatoryMessengerActions } from "@/components/mandatory-messenger-actions";
import { whatsappEnquiryUrl } from "@/lib/whatsapp-enquiry";
import styles from "./business-artifact-slides.module.css";

const offers = [
 {id:"daoist", image:"/images/holistic-house/tao-fu-balance.webp",
  en:["Daoist tradition","Money & business growth talisman","A personal Fu-style talisman for prosperity and harmonious development. Use it as a gentle symbolic focus for noticing opportunities, choosing a constructive direction and moving toward sustainable growth."],
  ru:["Даосская традиция","Талисман на деньги и развитие","Персональный талисман Фу для процветания и гармоничного развития. Мягкая символическая поддержка намерения: замечать возможности, выбирать благоприятное направление и двигаться к устойчивому росту."],
  es:["Tradición taoísta","Talismán para el dinero y el crecimiento","Un talismán personal de estilo Fu para la prosperidad y el desarrollo armonioso. Un apoyo simbólico suave para reconocer oportunidades, elegir un rumbo constructivo y avanzar hacia un crecimiento sostenible."]},
 {id:"egyptian", image:null,
  en:["Egyptian tradition","Artifact for moving toward your goal","An artifact inspired by Egyptian symbols of purpose and movement. A reminder of your chosen goal, a clear direction and consistent action, especially when launching or developing a project."],
  ru:["Египетская традиция","Артефакт движения к цели","Артефакт, вдохновлённый египетскими символами намерения и движения. Поддерживает фокус на выбранной цели, ясность направления и последовательность действий при запуске или развитии проекта."],
  es:["Tradición egipcia","Artefacto para avanzar hacia tu objetivo","Un artefacto inspirado en los símbolos egipcios de intención y movimiento. Un recordatorio de tu objetivo, una dirección clara y acciones constantes al iniciar o desarrollar un proyecto."]},
 {id:"norse", image:"/academy/reiki-yggdrasil/source/advanced-runes.png",
  en:["Norse tradition","Runic artifact for overcoming obstacles","A symbolic runic artifact for working with obstacles on the way to your goal. Focus on recognizing barriers, mobilizing determination and finding practical ways forward."],
  ru:["Скандинавская традиция","Рунический артефакт для преодоления препятствий","Рунический артефакт для символической работы с препятствиями на пути к цели. Помогает сосредоточиться на поиске решений, укреплении решимости и конкретных шагах вперёд."],
  es:["Tradición nórdica","Artefacto rúnico para superar obstáculos","Un artefacto rúnico para trabajar simbólicamente con los obstáculos hacia tu objetivo. Centra la atención en reconocer barreras, fortalecer la determinación y encontrar pasos prácticos."]},
 {id:"greek", image:null,
  en:["Greek tradition","Artifact for inspiration & business connections","An artifact inspired by Greek archetypes of creativity, motivation and communication. A symbolic focus for renewed inspiration, meaningful contacts, partnership conversations and confident sales activity."],
  ru:["Греческая традиция","Артефакт вдохновения и деловых связей","Артефакт, вдохновлённый греческими архетипами творчества, мотивации и общения. Символическая поддержка вдохновения, новых знакомств, партнёрских контактов и уверенных действий в продажах."],
  es:["Tradición griega","Artefacto para la inspiración y los contactos comerciales","Un artefacto inspirado en los arquetipos griegos de creatividad, motivación y comunicación. Un apoyo simbólico para renovar la inspiración, crear contactos, conversar con socios y actuar con confianza en las ventas."]},
] as const;

const copy={
 en:{heading:"Artifacts for business",request:"Request details",message:"I would like details about this business artifact.",note:"Symbolic support complements practical business action. Artifacts do not cause external events or guarantee financial results.",art:"Symbolic illustration"},
 ru:{heading:"Артефакты для бизнеса",request:"Запросить детали",message:"Хочу узнать подробности об этом бизнес-артефакте.",note:"Символическая поддержка дополняет практические действия. Артефакты не вызывают внешние события и не гарантируют финансовых результатов.",art:"Символическая иллюстрация"},
 es:{heading:"Artefactos para negocios",request:"Solicitar detalles",message:"Quiero conocer los detalles de este artefacto empresarial.",note:"El apoyo simbólico complementa las acciones prácticas. Los artefactos no provocan acontecimientos externos ni garantizan resultados financieros.",art:"Ilustración simbólica"}
} as const;

export function BusinessArtifactSlides({locale}:{locale:PublicLocale}){
 const t=copy[locale];
 return <section id="business-artifact-offers" className={styles.section} data-business-artifact-offers aria-labelledby="business-artifact-heading">
  <h2 id="business-artifact-heading">{t.heading}</h2>
  {offers.map((offer,index)=>{
   const [tradition,title,description]=offer[locale];
   const whatsappUrl=whatsappEnquiryUrl({locale,service:t.heading,request:t.message,option:title});
   return <article key={offer.id} id={"business-artifact-"+offer.id} data-business-artifact-slide={offer.id} className={styles.slide} aria-labelledby={"business-artifact-title-"+offer.id}>
    <div className={styles.photo} data-business-artifact-art>
     {offer.image?<img src={offer.image} alt="" loading="lazy" width="720" height="360"/>:<div className={styles.symbol} role="img" aria-label={t.art}>{offer.id==="egyptian"?<Sun size={90} strokeWidth={1}/>:<Landmark size={90} strokeWidth={1}/>}</div>}
     <span aria-hidden="true">{String(index+1).padStart(2,"0")} / 04</span>
    </div>
    <div className={styles.body}>
     <p className={styles.tradition}>{tradition}</p>
     <h3 id={"business-artifact-title-"+offer.id}>{title}</h3>
     <p>{description}</p>
     <div data-business-artifact-request><MandatoryMessengerActions locale={locale} whatsappUrl={whatsappUrl} label={t.request} compact collapsed className={styles.request}/></div>
    </div>
   </article>;
  })}
  <p className={styles.note}>{t.note}</p>
 </section>;
}
