import Link from "next/link";
import type { PublicLocale } from "@/lib/public-locales";
import { containsUrgentSymptoms, matchRemedyDescriptions } from "@/lib/remedies/assist-matcher.mjs";
import styles from "./shamanic-service.module.css";

const copy = {
  en: {
    matches: "These published portraits contain similar descriptions. Open a title to read the passage in context.",
    empty: "No close archive match. Try two descriptive terms from a portrait, or search for its Latin name in the library above.",
    clinical: "A search of historical texts cannot determine a diagnosis, treatment or dose. Discuss personal health questions with a qualified clinician.",
    urgent: "The words in your question can describe a medical emergency. If someone is experiencing these symptoms now, seek urgent medical care.",
  },
  ru: {
    matches: "В этих авторских портретах встречаются сходные описания. Откройте название, чтобы прочитать фрагмент в контексте.",
    empty: "Близких совпадений в архиве не нашлось. Попробуйте два характерных слова или найдите латинское название в библиотеке по ссылке выше.",
    clinical: "По историческим описаниям нельзя поставить диагноз, выбрать лечение или дозировку. Личные вопросы о здоровье обсудите с врачом.",
    urgent: "Эти слова могут описывать неотложное состояние. Если кто-то испытывает такие симптомы сейчас, обратитесь за срочной медицинской помощью.",
  },
  es: {
    matches: "Estos retratos del autor contienen descripciones parecidas. Abre un título para leer el pasaje en su contexto.",
    empty: "No hay coincidencias claras en el archivo. Prueba con dos términos descriptivos o busca el nombre latino en la biblioteca de arriba.",
    clinical: "La búsqueda en textos históricos no permite diagnosticar ni elegir un tratamiento o una dosis. Consulta las dudas sobre tu salud con un profesional sanitario.",
    urgent: "Las palabras de tu pregunta pueden describir una emergencia médica. Si alguien presenta estos síntomas ahora, busca atención médica urgente.",
  },
};

// A request for a dose or personal treatment must not produce a list of remedies.
const treatmentRequest = /доз|дозир|лечени|лечить|чем леч|чем вылеч|что (?:мне )?(?:принять|пить)|что посовет|какой препарат|какое средство|диагно|dos(?:e|age|is|ific)|diagn[oó]s|prescri|treat(?:ment| my| me)|cure|should (?:i|we) take|what (?:remedy|medicine) (?:for|should)|medication|qu[eé] (?:debo )?tomar|qu[eé] remedio (?:para|debo)|tratamiento|curar/iu;

export default function ShamanicHomeopathyAnswer({ locale, question }: { locale: PublicLocale; question: string }) {
  const t = copy[locale];
  if (containsUrgentSymptoms(question)) return <p>{t.urgent}</p>;
  if (treatmentRequest.test(question)) return <p>{t.clinical}</p>;

  const { matches } = matchRemedyDescriptions(question, locale);
  if (!matches.length) return <p>{t.empty}</p>;
  return <>
    <p>{t.matches}</p>
    <ul>{matches.map(({ slug, matchedSymptoms }) => <li key={slug}>
      <Link className={styles.all} href={`/${locale}/homeopathy/remedies/${slug}`} prefetch={false}>
        {slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ")}
      </Link>
      <span>{matchedSymptoms.join(" · ")}</span>
    </li>)}</ul>
  </>;
}
