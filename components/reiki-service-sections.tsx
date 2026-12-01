import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bot, Layers, Flame, Gem } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import { reikiSectionHref, type ReikiSectionId } from "@/lib/reiki-navigation";
import { personalSubcategories, shelfCatalog } from "@/lib/shamanica-personal-catalog";
import type { ReikiProgram } from "./reiki-programs";
import styles from "./reiki-service-sections.module.css";
import { ReadingsPanel } from "./readings-panel";
import { ArtifactsPanel } from "./artifacts-panel";

export type ReikiSection = ReikiSectionId;

const tabs = [
  { id: "ai-advice", label: "AI Advice", Icon: Bot },
  { id: "readings", label: "Readings", Icon: Layers },
  { id: "rituals", label: "Rituals", Icon: Flame },
  { id: "artifacts", label: "Artifacts", Icon: Gem },
] as const;

export function resolveReikiSection(raw?: string | string[]): ReikiSection | undefined {
  return raw === "ai-advice" || raw === "readings" || raw === "rituals" || raw === "artifacts" ? raw : undefined;
}

export function reikiServiceHref(locale: PublicLocale, program: ReikiProgram, section: ReikiSection) {
  return reikiSectionHref(locale, program, section);
}

type Localized = Record<PublicLocale, string>;
type Option = { title: Localized; path: string; image: string };
type Panel = { title: Localized; lead: Localized; image: string; options: readonly Option[]; notice: Localized };
const guidance = personalSubcategories.guidance;
const artifacts = personalSubcategories.rituals;
const artwork = (id: "guidance" | "rituals" | "mysteries") => shelfCatalog.find(item => item.id === id)!.image;

const panels: Record<ReikiSection, Panel> = {
  "ai-advice": {
    title: { en: "AI Advice", ru: "ИИ-советник", es: "Orientación con IA" },
    lead: { en: "Explore a question, reflect on your intentions and find a next step in your practice.", ru: "Исследуйте свой вопрос, проясните намерение и найдите следующий шаг в практике.", es: "Explora una pregunta, reflexiona sobre tus intenciones y encuentra el siguiente paso en tu práctica." },
    image: artwork("guidance"),
    options: [
      { title: { en: "Talk to AI", ru: "Диалог с ИИ", es: "Hablar con IA" }, path: "app/messages?section=ai", image: artwork("guidance") },
      { ...guidance[0], image: "/images/dao-stages/dao-river-original.jpg" },
      { title: { en: "Choose an AI coach", ru: "Выбрать ИИ-коуча", es: "Elegir un coach de IA" }, path: "my-coach", image: "/images/holistic-house/ideas-pine-reference.webp" },
    ],
    notice: { en: "AI is a reflective aid, not a medical or spiritual authority. I Ching opens the existing collection of interpretations.", ru: "ИИ помогает размышлять, но не заменяет специалиста. И-Цзин открывает существующий сборник толкований.", es: "La IA ayuda a reflexionar, no sustituye a un especialista. I Ching abre la colección existente de interpretaciones." },
  },
  readings: {
    title: { en: "Readings", ru: "Чтения", es: "Lecturas" },
    lead: { en: "Choose a personal Taoist or Tarot reading to explore a question with a practitioner.", ru: "Выберите личное даосское чтение или Таро, чтобы исследовать свой вопрос с мастером.", es: "Elige una lectura taoísta o de Tarot para explorar una pregunta con un especialista." },
    image: "/images/holistic-house/andy-about.png",
    options: [
      { ...guidance[1], image: "/images/dao-stages/dao-river-original.jpg" },
      { ...guidance[2], image: artwork("mysteries") },
    ],
    notice: { en: "Symbolic readings are for reflection. The practitioner confirms the appointment and format separately.", ru: "Символические чтения предназначены для размышления. Мастер отдельно подтверждает время и формат.", es: "Las lecturas simbólicas sirven para reflexionar. El especialista confirma la cita y el formato por separado." },
  },
  rituals: {
    title: { en: "Rituals", ru: "Ритуалы", es: "Rituales" },
    lead: { en: "Discover symbolic practices for focus, personal reflection and your chosen intention.", ru: "Познакомьтесь с символическими практиками для внимания, размышления и работы с намерением.", es: "Descubre prácticas simbólicas para la atención, la reflexión y tu intención." },
    image: artwork("rituals"),
    options: [
      { ...artifacts[0], image: "/images/holistic-house/mandala-gold-reference.webp" },
      { title: { en: "Explore ritual practices", ru: "Исследовать ритуальные практики", es: "Explorar prácticas rituales" }, path: "shamanica/rituals", image: "/images/holistic-house/hero-olive-incense.webp" },
      { title: { en: "Mysteries & initiations", ru: "Мистерии и инициации", es: "Misterios e iniciaciones" }, path: "academy/mysteries/initiations", image: artwork("mysteries") },
    ],
    notice: { en: "Participation is voluntary. These are educational and symbolic practices, not guaranteed outcomes or automatic initiations.", ru: "Участие добровольное. Это образовательные и символические практики, без гарантий результата или автоматической инициации.", es: "La participación es voluntaria. Son prácticas educativas y simbólicas, sin resultados garantizados ni iniciación automática." },
  },
  artifacts: {
    title: { en: "Artifacts", ru: "Артефакты", es: "Artefactos" },
    lead: { en: "Explore talismans, Daoist Fu and mandalas as symbolic reminders of your intention.", ru: "Выберите талисманы, даосские Фу и мандалы как символические напоминания о вашем намерении.", es: "Explora talismanes, Fu taoístas y mandalas como recordatorios simbólicos de tu intención." },
    image: "/images/holistic-house/hero-olive-incense.webp",
    options: [
      { ...artifacts[1], image: "/academy/reiki-yggdrasil/source/advanced-runes.png" },
      { ...artifacts[2], image: "/images/holistic-house/tao-fu-balance.webp" },
      { ...artifacts[0], title: { en: "Personal mandala", ru: "Личная мандала", es: "Mandala personal" }, image: "/images/holistic-house/mandala-gold-reference.webp" },
      { title: { en: "All artifacts · catalogue", ru: "Все артефакты · каталог", es: "Todos los artefactos · catálogo" }, path: "shamanica/results?category=artifacts", image: artwork("rituals") },
    ],
    notice: { en: "Explore existing offers and request details if you wish. No purchase or result is implied by opening a card.", ru: "Изучите существующие предложения и при желании запросите детали. Открытие карточки не означает покупку или гарантированный результат.", es: "Explora las ofertas existentes y solicita detalles si lo deseas. Abrir una tarjeta no implica una compra ni un resultado." },
  },
};

const ui = {
  en: { nav: "My Reiki services", eyebrow: "HOLISTIC HOUSE · MY REIKI", options: "Choose your path", open: "Explore" },
  ru: { nav: "Сервисы My Reiki", eyebrow: "HOLISTIC HOUSE · MY REIKI", options: "Выберите направление", open: "Открыть" },
  es: { nav: "Servicios My Reiki", eyebrow: "HOLISTIC HOUSE · MY REIKI", options: "Elige tu camino", open: "Explorar" },
};

export function ReikiServiceNavigation({ locale, program, active }: { locale: PublicLocale; program: ReikiProgram; active?: ReikiSection }) {
  return <nav className={styles.tabs} aria-label={ui[locale].nav} data-my-reiki-service-tabs>
    {tabs.map(({ id, label, Icon }) => <Link key={id} href={reikiServiceHref(locale, program, id)} prefetch={false} aria-current={active === id ? "page" : undefined} data-reiki-service-tab={id}>
      <Icon aria-hidden="true" /><strong>{(active === "readings" || active === "artifacts") && id === "ai-advice" ? "AI Taoist Advice" : label}</strong>
    </Link>)}
  </nav>;
}

export function ReikiServicePanel({ locale, section }: { locale: PublicLocale; section: ReikiSection }) {
  if (section === "readings") return <ReadingsPanel locale={locale} />;
  if (section === "artifacts") return <ArtifactsPanel locale={locale} />;
  const panel = panels[section];
  const t = ui[locale];
  return <section className={styles.panel} data-reiki-service-panel={section} aria-labelledby="reiki-service-title">
    <header className={styles.hero}>
      <Image src={panel.image} alt="" fill sizes="(max-width: 820px) 100vw, 820px" unoptimized />
      <div className={styles.heroCopy}>
        <p>{t.eyebrow}</p>
        <h1 id="reiki-service-title">{panel.title[locale]}</h1>
        <div>{panel.lead[locale]}</div>
      </div>
    </header>
    <h2 className={styles.heading}>{t.options}</h2>
    <div className={styles.cards}>
      {panel.options.map(option => <Link key={option.title.en} className={styles.card} href={"/" + locale + "/" + option.path} prefetch={false} data-reiki-service-option>
        <span className={styles.photo}><Image src={option.image} alt="" fill sizes="120px" unoptimized loading="lazy" /></span>
        <span className={styles.cardCopy}><strong>{option.title[locale]}</strong><small>{t.open}</small></span>
        <ArrowRight size={19} aria-hidden="true" />
      </Link>)}
    </div>
    <p className={styles.notice}>{panel.notice[locale]}</p>
  </section>;
}
