"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, BookOpen, Flame, Flower2, HandHeart, Landmark, Sparkles } from "lucide-react";
import { MessengerDictationButton } from "@/components/app/messenger-dictation-button";
import type { PublicLocale } from "@/lib/public-locales";
import { getShamanicServiceHint } from "@/lib/shamanica-service-hints";
import shared from "./readings-panel.module.css";
import styles from "./rituals-panel.module.css";

const art = "/images/holistic-house/";
const icons = { HandHeart, Flame, Flower2, Landmark };
const directions = [
  {
    "id": "reiki-support",
    "image": "shamanic-approved-reiki.webp",
    "icon": "HandHeart",
    "labels": {
      "en": [
        "Reiki Energy",
        "Reiki Support",
        "Cleansing · Situation activation",
        "Explore Reiki channels for relaxation, personal reflection and setting your intention. A practitioner can help you choose a suitable session."
      ],
      "ru": [
        "Энергия Рейки",
        "Рейки поддержка",
        "Чистка · Активация ситуации",
        "Познакомьтесь с каналами Рейки для расслабления, личной практики и работы с намерением. Мастер поможет выбрать подходящую сессию."
      ],
      "es": [
        "Energía Reiki",
        "Apoyo Reiki",
        "Limpieza · Activación de la situación",
        "Explora los canales Reiki para relajarte, reflexionar y definir tu intención. Un profesional puede ayudarte a elegir una sesión."
      ]
    },
    "links": [
      {
        "path": "/academy/reiki/tantra-reiki",
        "en": "Tantra Reiki",
        "ru": "Тантра Рейки",
        "es": "Tantra Reiki"
      },
      {
        "path": "/academy/reiki/kundalini-reiki",
        "en": "Kundalini Reiki",
        "ru": "Кундалини Рейки",
        "es": "Kundalini Reiki"
      },
      {
        "path": "/academy/reiki/yggdrasil",
        "en": "Reiki Yggdrasil",
        "ru": "Рейки Иггдрасиль",
        "es": "Reiki Yggdrasil"
      },
      {
        "path": "/shamanica/results?category=energy",
        "en": "Energy support catalogue",
        "ru": "Каталог энергоподдержки",
        "es": "Catálogo de apoyo energético"
      }
    ],
    "primary": {
      "path": "/services/remote-energy-support",
      "en": "Request Reiki support",
      "ru": "Запросить поддержку Рейки",
      "es": "Solicitar apoyo Reiki"
    }
  },
  {
    "id": "situation-support",
    "image": "shamanic-approved-rituals.webp",
    "icon": "Flame",
    "labels": {
      "en": [
        "Situation Support",
        "Support for Your Situation",
        "Rituals of Spirits & Gods",
        "Explore author-created ritual practices and deity channels for reflecting on a particular life situation and clarifying your next step."
      ],
      "ru": [
        "Поддержка ситуации",
        "Поддержка в ситуации",
        "Ритуалы Духов и Богов",
        "Исследуйте авторские ритуалы и настройки на каналы богов для осмысления конкретной жизненной ситуации и выбора следующего шага."
      ],
      "es": [
        "Apoyo en tu situación",
        "Apoyo para tu situación",
        "Rituales de Espíritus y Dioses",
        "Explora rituales del autor y canales de deidades para reflexionar sobre una situación y aclarar tu próximo paso."
      ]
    },
    "links": [
      {
        "path": "/temple-channels",
        "en": "Temple channels & attunements",
        "ru": "Храмовые каналы и настройки",
        "es": "Canales del templo y sintonizaciones"
      },
      {
        "path": "/academy/temple-studies",
        "en": "Temple Studies",
        "ru": "Храмовые традиции",
        "es": "Estudios del templo"
      },
      {
        "path": "/shamanica/rituals",
        "en": "Personal ritual · explore options",
        "ru": "Личный ритуал · варианты",
        "es": "Ritual personal · explorar opciones"
      }
    ],
    "primary": {
      "path": "/temple-channels",
      "en": "Choose a deity channel",
      "ru": "Выбрать канал божества",
      "es": "Elegir un canal de deidad"
    }
  },
  {
    "id": "personal-power",
    "image": "mandala-gold-reference.webp",
    "icon": "Flower2",
    "labels": {
      "en": [
        "Mandala & Power",
        "Strengthen Your Power",
        "Mandalas · Initiations",
        "Explore personal mandalas, symbolic practices and Reiki attunements as a way to focus on your resources, values and intention."
      ],
      "ru": [
        "Мандалы и сила",
        "Укрепление силы",
        "Мандалы · Инициации",
        "Персональные мандалы, символические практики и настройки Рейки помогают сосредоточиться на своих ресурсах, ценностях и намерении."
      ],
      "es": [
        "Mandala y fuerza",
        "Fortalece tu poder",
        "Mandalas · Iniciaciones",
        "Explora mandalas personales, prácticas simbólicas y sintonizaciones Reiki para centrarte en tus recursos, valores e intención."
      ]
    },
    "links": [
      {
        "path": "/holistic-support/mandala",
        "en": "Personal mandala",
        "ru": "Персональная мандала",
        "es": "Mandala personal"
      },
      {
        "path": "/academy/reiki/tantra-reiki/free-initiation",
        "en": "Free Tantra Reiki introduction",
        "ru": "Бесплатное введение в Тантра Рейки",
        "es": "Introducción gratuita a Tantra Reiki"
      },
      {
        "path": "/academy/reiki/kundalini-reiki/free-initiation",
        "en": "Kundalini Reiki initiation",
        "ru": "Инициация Кундалини Рейки",
        "es": "Iniciación Kundalini Reiki"
      },
      {
        "path": "/academy/reiki/yggdrasil/free-initiation",
        "en": "Reiki Yggdrasil initiation",
        "ru": "Инициация Рейки Иггдрасиль",
        "es": "Iniciación Reiki Yggdrasil"
      }
    ],
    "primary": {
      "path": "/holistic-support/mandala",
      "en": "Explore your mandala",
      "ru": "Открыть персональную мандалу",
      "es": "Explorar tu mandala"
    }
  },
  {
    "id": "mysteries-initiations",
    "image": "shamanic-approved-mysteries.webp",
    "icon": "Landmark",
    "labels": {
      "en": [
        "Mysteries & Initiations",
        "Mysteries & Initiations",
        "Temple traditions · Archetypal practice",
        "Discover the Academy’s Greek and Egyptian mysteries, historical teaching materials and the path of initiation. Participation and personal arrangements remain voluntary."
      ],
      "ru": [
        "Мистерии и посвящения",
        "Мистерии и посвящения",
        "Храмовые традиции · Архетипы",
        "Откройте материалы Академии о греческих и египетских мистериях, храмовых традициях и пути посвящения. Участие и личные договорённости добровольны."
      ],
      "es": [
        "Misterios e iniciaciones",
        "Misterios e iniciaciones",
        "Tradiciones del templo · Arquetipos",
        "Descubre los misterios griegos y egipcios de la Academia, sus materiales y el camino de iniciación. La participación y los acuerdos personales son voluntarios."
      ]
    },
    "links": [
      {
        "path": "/academy/mysteries/greece-rome/beauty-and-power",
        "en": "Greek mysteries",
        "ru": "Греческие мистерии",
        "es": "Misterios griegos"
      },
      {
        "path": "/academy/mysteries/egypt/high-wisdom",
        "en": "Egyptian mysteries",
        "ru": "Египетские мистерии",
        "es": "Misterios egipcios"
      },
      {
        "path": "/academy/egyptian-priesthood",
        "en": "Egyptian Priesthood · course",
        "ru": "Египетское жречество · курс",
        "es": "Sacerdocio egipcio · curso"
      },
      {
        "path": "/academy/mysteries/initiations",
        "en": "Mysteries & initiations library",
        "ru": "Материалы мистерий и посвящений",
        "es": "Biblioteca de misterios e iniciaciones"
      }
    ],
    "primary": {
      "path": "/academy/mysteries",
      "en": "Explore the mysteries",
      "ru": "Открыть мистерии",
      "es": "Explorar los misterios"
    }
  }
] as const;
const copy = {
  "en": {
    "title": "Rituals",
    "lead": "Energetic support through Reiki channels, rituals, mysteries and initiations.",
    "question": "Choose a ritual or ask for support…",
    "send": "Get a reflection",
    "heading": "Choose Your Ritual",
    "personal": "Get Personalized Energetic Support",
    "materials": "Explore more",
    "top": "Back to all rituals",
    "hint": "A reflection prompt",
    "notice": "These are voluntary spiritual and symbolic practices, not medical care or guaranteed outcomes. A suggestion is not a booked session or an initiation."
  },
  "ru": {
    "title": "Ритуалы",
    "lead": "Энергетическая поддержка через каналы Рейки, ритуалы, мистерии и посвящения.",
    "question": "Выберите ритуал или задайте вопрос…",
    "send": "Получить подсказку",
    "heading": "Выберите свой ритуал",
    "personal": "Получить персональную поддержку",
    "materials": "Дополнительные материалы",
    "top": "К списку ритуалов",
    "hint": "Подсказка для размышления",
    "notice": "Это добровольные духовные и символические практики, а не медицинская помощь или гарантия результата. Подсказка не означает запись на сессию или посвящение."
  },
  "es": {
    "title": "Rituales",
    "lead": "Apoyo energético mediante canales Reiki, rituales, misterios e iniciaciones.",
    "question": "Elige un ritual o pide orientación…",
    "send": "Recibir una reflexión",
    "heading": "Elige tu ritual",
    "personal": "Solicitar apoyo energético personal",
    "materials": "Explorar más",
    "top": "Volver a los rituales",
    "hint": "Una pregunta para reflexionar",
    "notice": "Son prácticas espirituales y simbólicas voluntarias, no atención médica ni resultados garantizados. Una sugerencia no implica una reserva ni una iniciación."
  }
} as const;

export function RitualsPanel({ locale }: { locale: PublicLocale }) {
  const t = copy[locale];
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  function edit(value: string) { setQuestion(value.slice(0,500)); setAnswer(""); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = question.trim();
    if (value) setAnswer(getShamanicServiceHint("rituals", locale, value));
  }
  return <section className={shared.panel + " " + styles.panel} data-reiki-service-panel="rituals" data-rituals-panel aria-labelledby="reiki-service-title">
    <header className={shared.hero + " " + styles.hero} id="rituals-top">
      <Image src={art + "shamanic-approved-mysteries.webp"} alt="" fill sizes="(max-width: 820px) 100vw, 820px" unoptimized />
      <div className={shared.heroCopy}><h1 id="reiki-service-title"><Flame aria-hidden="true" />{t.title}</h1><p>{t.lead}</p></div>
    </header>
    <nav className={styles.quick} aria-label={t.heading}>
      {directions.map(direction => { const Icon = icons[direction.icon]; return <a key={direction.id} href={"#"+direction.id} data-ritual-shortcut={direction.id}><Icon aria-hidden="true" /><span>{direction.labels[locale][0]}</span></a>; })}
    </nav>
    <form className={shared.question + " " + styles.question} onSubmit={submit}>
      <Sparkles className={shared.questionMark} aria-hidden="true" />
      <input aria-label={t.question} placeholder={t.question} value={question} maxLength={500} onChange={event=>edit(event.target.value)} data-rituals-question />
      {question.trim() && <button className={shared.send} type="submit" aria-label={t.send}><ArrowRight size={20} aria-hidden="true" /></button>}
      <MessengerDictationButton locale={locale} className={shared.mic} statusClassName={shared.speechStatus} onBegin={()=>setAnswer("")} onTranscript={(delta: string)=>{setQuestion(current=>(current+(current?" ":"")+delta).slice(0,500));setAnswer("");}} />
    </form>
    {answer && <div className={shared.answer} role="status" data-rituals-reflection><strong>{t.hint}</strong><p>{answer}</p></div>}
    <h2 className={shared.heading}>{t.heading}</h2>
    <div className={shared.cards}>
      {directions.map(direction=>{const Icon=icons[direction.icon]; const [eyebrow,title,subtitle]=direction.labels[locale]; return <a key={direction.id} href={"#"+direction.id} className={shared.card+" "+styles.card} data-reiki-service-option data-ritual-option={direction.id}>
        <span className={shared.photo}><Image src={art+direction.image} alt="" fill sizes="(max-width:600px) 35vw, 220px" unoptimized loading="lazy" /></span>
        <span className={shared.cardCopy}><span className={shared.eyebrow}><Icon size={17} aria-hidden="true" />{eyebrow}</span><strong>{title}</strong><span className={shared.lead}>{subtitle}</span></span>
        <span className={shared.arrow}><ArrowRight size={19} aria-hidden="true" /></span>
      </a>;})}
    </div>
    <Link className={shared.cta} href={"/"+locale+"/services/remote-energy-support"} prefetch={false} data-rituals-personalized><Sparkles size={21} aria-hidden="true" />{t.personal}<ArrowRight size={21} aria-hidden="true" /></Link>
    <p className={shared.notice}>{t.notice}</p>
    <div className={styles.details}>
      {directions.map((direction,index)=>{const Icon=icons[direction.icon]; const [eyebrow,title,subtitle,description]=direction.labels[locale]; return <section key={direction.id} id={direction.id} className={styles.detail} data-ritual-detail={direction.id} aria-labelledby={direction.id+"-title"}>
        <header className={styles.detailHero}>
          <Image src={art+direction.image} alt="" fill sizes="(max-width:820px) 100vw, 820px" unoptimized loading="lazy" />
          <div><span><Icon size={18} aria-hidden="true" />{String(index+1).padStart(2,"0")} · {eyebrow}</span><h2 id={direction.id+"-title"}>{title}</h2><p>{subtitle}</p></div>
        </header>
        <p className={styles.description}>{description}</p>
        <h3 className={shared.heading}>{t.materials}</h3>
        <div className={styles.links}>
          {direction.links.map(item=><Link key={item.path} href={"/"+locale+item.path} prefetch={false} data-ritual-material><BookOpen size={19} aria-hidden="true"/><span>{item[locale]}</span><ArrowRight size={18} aria-hidden="true"/></Link>)}
        </div>
        <Link className={shared.cta} href={"/"+locale+direction.primary.path} prefetch={false} data-ritual-primary>{direction.primary[locale]}<ArrowRight size={21} aria-hidden="true"/></Link>
        <a className={styles.back} href="#rituals-top"><ArrowUp size={16} aria-hidden="true"/>{t.top}</a>
      </section>;})}
    </div>
  </section>;
}
