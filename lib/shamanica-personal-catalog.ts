import type { PublicLocale } from "./public-locales";

export const shelfCatalog=[
 {id:"guidance",category:"guidance",image:"/images/holistic-house/shamanic-approved-hints.webp",title:{en:"Get Hints & Ideas",ru:"Подсказки и идеи",es:"Ideas y orientación"},subtitle:{en:"Inspiration, guidance and new perspectives",ru:"Новые идеи и ориентиры",es:"Nuevas perspectivas y guía"}},
 {id:"rituals",category:"artifacts",image:"/images/holistic-house/shamanic-approved-rituals.webp",title:{en:"Rituals & Artifacts",ru:"Ритуалы и артефакты",es:"Rituales y artefactos"},subtitle:{en:"Tools, practices and sacred objects",ru:"Ритуалы и символические инструменты",es:"Rituales y herramientas simbólicas"}},
 {id:"remedies",category:"remedies",image:"/images/holistic-house/shamanic-approved-remedies.webp",title:{en:"Remedies for Heart & Mind",ru:"Средства для сердца и ума",es:"Remedios para corazón y mente"},subtitle:{en:"Support for reflection and inner balance",ru:"Ясность, спокойствие и баланс",es:"Claridad, calma y equilibrio"}},
 {id:"mysteries",category:"mysteries",image:"/images/holistic-house/shamanic-approved-mysteries.webp",title:{en:"Mysteries & Initiations",ru:"Мистерии и инициации",es:"Misterios e iniciaciones"},subtitle:{en:"Ancient wisdom and deep practices",ru:"Уверенность и внутренняя сила",es:"Confianza y fuerza interior"}},
 {id:"energy",category:"energy",image:"/images/holistic-house/shamanic-approved-reiki.webp",title:{en:"Reiki & Energy Support",ru:"Рейки и энергоподдержка",es:"Reiki y apoyo energético"},subtitle:{en:"Energy, protection & inner harmony",ru:"Энергия, защита и гармония",es:"Energía y armonía interior"}},
 {id:"academy",category:"learning",image:"/images/holistic-house/shamanic-approved-academy.webp",title:{en:"Shamanic & Reiki Academy",ru:"Академия шаманизма и Рейки",es:"Academia de chamanismo y Reiki"},subtitle:{en:"Courses, practices, initiations & programs",ru:"Курсы, практики, посвящения",es:"Cursos, prácticas e iniciaciones"}}
] as const;
export type ShelfId=(typeof shelfCatalog)[number]["id"];
type PersonalChoice={title:Record<PublicLocale,string>;path:string};
export const personalSubcategories:Record<ShelfId,readonly PersonalChoice[]>={
 "guidance": [
  {
   "title": {
    "en": "Free I Ching reflection",
    "ru": "Бесплатная подсказка И-Цзин",
    "es": "Reflexión I Ching gratuita"
   },
   "path": "holistic-support#dao-guidance"
  },
  {
   "title": {
    "en": "Taoist reading with a master",
    "ru": "Даосское чтение с мастером",
    "es": "Lectura taoísta con maestro"
   },
   "path": "services/spiritual-reading#spiritual-tao"
  },
  {
   "title": {
    "en": "Personal Tarot reading",
    "ru": "Персональное чтение Таро",
    "es": "Lectura personal de Tarot"
   },
   "path": "services/spiritual-reading#spiritual-tarot"
  }
 ],
 "rituals": [
  {
   "title": {
    "en": "Personal ritual and mandala",
    "ru": "Персональный ритуал и мандала",
    "es": "Ritual y mandala personal"
   },
   "path": "holistic-support/mandala"
  },
  {
   "title": {
    "en": "Talismans and symbolic artifacts",
    "ru": "Талисманы и артефакты",
    "es": "Talismanes y artefactos"
   },
   "path": "holistic-support#talismans"
  },
  {
   "title": {
    "en": "Daoist Fu symbols",
    "ru": "Даосские символы Фу",
    "es": "Símbolos taoístas Fu"
   },
   "path": "holistic-support#talismans"
  }
 ],
 "remedies": [
  {
   "title": {
    "en": "Free written situation review",
    "ru": "Бесплатный письменный разбор",
    "es": "Revisión escrita gratuita"
   },
   "path": "services/free-situation-review"
  },
  {
   "title": {
    "en": "Express personal consultation",
    "ru": "Экспресс-консультация",
    "es": "Consulta personal exprés"
   },
   "path": "services/free-consultation"
  },
  {
   "title": {
    "en": "Psycho-homeopathy consultation",
    "ru": "Консультация по психогомеопатии",
    "es": "Consulta de psicohomeopatía"
   },
   "path": "services/psychohomeopathy"
  }
 ],
 "mysteries": [
  {
   "title": {
    "en": "Greek mysteries and archetypes",
    "ru": "Греческие мистерии и архетипы",
    "es": "Misterios griegos y arquetipos"
   },
   "path": "academy/mysteries/greece-rome/beauty-and-power"
  },
  {
   "title": {
    "en": "Egyptian mysteries",
    "ru": "Египетские мистерии",
    "es": "Misterios egipcios"
   },
   "path": "academy/mysteries/egypt/high-wisdom"
  },
  {
   "title": {
    "en": "Mysteries & Initiations",
    "ru": "Мистерии и инициации",
    "es": "Misterios e iniciaciones"
   },
   "path": "academy/mysteries/initiations"
  }
 ],
 "energy": [
  {
   "title": {
    "en": "Personal Reiki energy session",
    "ru": "Личная сессия Рейки",
    "es": "Sesión personal de Reiki"
   },
   "path": "services/remote-energy-support"
  },
  {
   "title": {
    "en": "Free Tantra Reiki introduction",
    "ru": "Бесплатное введение в Тантра Рейки",
    "es": "Introducción gratuita al Tantra Reiki"
   },
   "path": "academy/reiki/tantra-reiki/free-initiation"
  },
  {
   "title": {
    "en": "Reiki Yggdrasil practice",
    "ru": "Практики Рейки Иггдрасиль",
    "es": "Práctica Reiki Yggdrasil"
   },
   "path": "academy/reiki/yggdrasil"
  }
 ],
 "academy": [
  {
   "title": {
    "en": "Free Reiki Practitioner Course",
    "ru": "Бесплатный курс практик Рейки",
    "es": "Curso gratuito de Reiki"
   },
   "path": "academy/principles-of-energywork"
  },
  {
   "title": {
    "en": "Tantra Reiki",
    "ru": "Тантра Рейки",
    "es": "Tantra Reiki"
   },
   "path": "academy/reiki/tantra-reiki"
  },
  {
   "title": {
    "en": "Kundalini Reiki",
    "ru": "Кундалини Рейки",
    "es": "Kundalini Reiki"
   },
   "path": "academy/reiki/kundalini-reiki"
  },
  {
   "title": {
    "en": "Reiki Yggdrasil",
    "ru": "Рейки Иггдрасиль",
    "es": "Reiki Yggdrasil"
   },
   "path": "academy/reiki/yggdrasil"
  }
 ]
};

export const shamanicServiceIds = ["guidance", "rituals", "remedies", "mysteries"] as const satisfies readonly ShelfId[];
export type ShamanicServiceId = (typeof shamanicServiceIds)[number];

export function isShamanicServiceId(value: string): value is ShamanicServiceId {
  return shamanicServiceIds.some(id => id === value);
}

export function shamanicServiceHref(locale: PublicLocale, service: ShamanicServiceId) {
  return `/${locale}/shamanica/${service}`;
}

export function isShamanicPracticePage(pathname: string) {
  const match = /^\/(?:ru|en|es)\/shamanica(?:\/([^/]+))?\/?$/.exec(pathname);
  return !!match && (!match[1] || match[1] === "business" || isShamanicServiceId(match[1]));
}
