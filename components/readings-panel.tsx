"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Compass, Layers, Sparkles, CircleDot } from "lucide-react";
import { MessengerDictationButton } from "@/components/app/messenger-dictation-button";
import type { PublicLocale } from "@/lib/public-locales";
import { getShamanicServiceHint } from "@/lib/shamanica-service-hints";
import styles from "./readings-panel.module.css";

const art = "/images/holistic-house/";
const cards = [
  { id: "iching", Icon: Compass, image: art + "my-page-course-stones.webp", path: "/holistic-support#dao-guidance",
    en: ["I Ching Reading", "Life Direction", "Clarity for your next step.", "Free · I Ching reflection"],
    ru: ["Чтение И-Цзин", "Жизненный путь", "Ясность для следующего шага.", "Бесплатно · И-Цзин"],
    es: ["Lectura I Ching", "Rumbo vital", "Claridad para tu próximo paso.", "Gratis · I Ching"] },
  { id: "tao", Icon: CircleDot, image: art + "tao-fu-balance.webp", path: "/services/spiritual-reading#spiritual-tao",
    en: ["Taoist Reading", "Balance & Energy", "Explore harmony and inner flow.", "With a master"],
    ru: ["Даосское чтение", "Баланс и энергия", "Исследуйте гармонию и внутренний поток.", "С мастером"],
    es: ["Lectura taoísta", "Equilibrio y energía", "Explora la armonía y tu flujo interior.", "Con un maestro"] },
  { id: "tarot", Icon: Layers, image: art + "shamanic-approved-mysteries.webp", path: "/services/spiritual-reading#spiritual-tarot",
    en: ["Tarot Reading", "Mind · Heart · Future", "Insights for your current situation.", "Symbolic spread · With a practitioner"],
    ru: ["Чтение Таро", "Ум · Сердце · Будущее", "Новый взгляд на вашу ситуацию.", "Символический расклад · С мастером"],
    es: ["Lectura de Tarot", "Mente · Corazón · Futuro", "Perspectivas para tu situación actual.", "Tirada simbólica · Con un profesional"] },
  { id: "business", Icon: Briefcase, image: art + "shamanic-cards-business-hd.avif", path: "/shamanica/business",
    en: ["Business Reading", "Business Analyses & Hints", "Explore opportunities, risks and next steps.", "Business guidance"],
    ru: ["Бизнес-чтение", "Бизнес-анализ и подсказки", "Исследуйте возможности, риски и следующие шаги.", "Бизнес-анализ"],
    es: ["Lectura empresarial", "Análisis y consejos de negocio", "Explora oportunidades, riesgos y próximos pasos.", "Orientación empresarial"] },
] as const;

const copy = {
  en: { title: "Readings", lead: "Deep insights for your life, relationships, work and purpose.", question: "Choose a reading or ask your question…", send: "Get a reflection", featured: "Featured Readings", personalized: "Get a Personalized Reading", hint: "A reflection prompt for you", notice: "This suggestion is generated on your device. It is not a personal reading from a master. Readings are symbolic reflection, not reliable predictions or professional financial advice.", select: "Explore a reading below." },
  ru: { title: "Чтения", lead: "Новые перспективы для вашей жизни, отношений, работы и целей.", question: "Выберите чтение или задайте вопрос…", send: "Получить подсказку", featured: "Популярные чтения", personalized: "Получить персональное чтение", hint: "Подсказка для размышления", notice: "Подсказка формируется на вашем устройстве. Это не личное чтение мастера. Чтения — символическая рефлексия, не надёжные прогнозы или профессиональные финансовые рекомендации.", select: "Выберите чтение ниже." },
  es: { title: "Lecturas", lead: "Nuevas perspectivas para tu vida, relaciones, trabajo y propósito.", question: "Elige una lectura o haz tu pregunta…", send: "Recibir una reflexión", featured: "Lecturas destacadas", personalized: "Solicitar una lectura personal", hint: "Una pregunta para reflexionar", notice: "La sugerencia se genera en tu dispositivo. No es una lectura personal de un maestro. Las lecturas son reflexiones simbólicas, no predicciones fiables ni asesoramiento financiero profesional.", select: "Explora una lectura a continuación." },
} as const;

export function ReadingsPanel({ locale, mode = "all" }: { locale: PublicLocale; mode?: "all" | "free" | "deep" }) {
  const t = copy[locale];
  const visibleCards = cards.filter(card => mode === "all" || (mode === "free" ? card.id === "iching" : card.id !== "iching"));
  const title = mode === "free" ? ({en:"Free Reading",ru:"Бесплатное чтение",es:"Lectura gratuita"}[locale]) : mode === "deep" ? ({en:"Deep Analyses",ru:"Глубокий анализ",es:"Análisis profundos"}[locale]) : t.title;
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = question.trim();
    if (value) setAnswer(getShamanicServiceHint("guidance", locale, value));
  }
  function edit(value: string) { setQuestion(value.slice(0, 500)); setAnswer(""); }
  return <section className={styles.panel} data-reiki-service-panel="readings" data-readings-panel aria-labelledby="reiki-service-title">
    <header className={styles.hero}>
      <Image src={art + "ideas-pine-reference.webp"} alt="" fill sizes="(max-width: 820px) 100vw, 820px" unoptimized />
      <div className={styles.heroCopy}>
        <h1 id="reiki-service-title"><Layers aria-hidden="true" />{title}</h1>
        <p>{t.lead}</p>
      </div>
    </header>
    <form className={styles.question} onSubmit={submit}>
      <Sparkles className={styles.questionMark} aria-hidden="true" />
      <input aria-label={t.question} placeholder={t.question} value={question} maxLength={500} onChange={event => edit(event.target.value)} data-readings-question />
      {question.trim() && <button className={styles.send} type="submit" aria-label={t.send}><ArrowRight size={20} aria-hidden="true" /></button>}
      <MessengerDictationButton locale={locale} className={styles.mic} statusClassName={styles.speechStatus} onBegin={() => setAnswer("")} onTranscript={(delta: string) => {setQuestion(current => (current + (current ? " " : "") + delta).slice(0, 500));setAnswer("");}} />
    </form>
    {answer && <div className={styles.answer} role="status" data-readings-reflection><strong>{t.hint}</strong><p>{answer}</p><small>{t.select}</small></div>}
    <h2 className={styles.heading}>{t.featured}</h2>
    <div className={styles.cards}>
      {visibleCards.map(({id, Icon, image, path, ...labels}) => {
        const [eyebrow, title, lead, detail] = labels[locale];
        return <Link key={id} className={styles.card} href={"/" + locale + path} prefetch={false} data-reiki-service-option data-reading-option={id}>
          <span className={styles.photo}><Image src={image} alt="" fill sizes="(max-width: 600px) 33vw, 220px" unoptimized loading="lazy" /></span>
          <span className={styles.cardCopy}><span className={styles.eyebrow}><Icon size={17} aria-hidden="true" />{eyebrow}</span><strong>{title}</strong><span className={styles.lead}>{lead}</span><small>{detail}</small></span>
          <span className={styles.arrow}><ArrowRight size={19} aria-hidden="true" /></span>
        </Link>;
      })}
    </div>
    {mode !== "free" && <Link className={styles.cta} href={"/" + locale + "/services/spiritual-reading"} prefetch={false} data-readings-personalized><Sparkles size={21} aria-hidden="true" />{t.personalized}<ArrowRight size={21} aria-hidden="true" /></Link>}
    <p className={styles.notice}>{t.notice}</p>
  </section>;
}
