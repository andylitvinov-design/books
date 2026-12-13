// Server projection: ship only localized, non-explicit authored example copy to the client.
import {LOVE_STORIES_COACH_EDITION} from './love-stories-coach-scenarios.mjs'
const COPY={
  "intro": {
    "ru": "Мне 18+, хочу прочитать пример",
    "en": "I am 18+ and want to read the sample",
    "es": "Tengo 18 años o más y quiero leer la muestra"
  },
  "title": {
    "ru": "00 · Искусство предвкушения",
    "en": "00 · The Art of Anticipation",
    "es": "00 · El arte de la anticipación"
  },
  "facts": {
    "ru": "Планируемая бесплатная встреча с коучем · 10 минут",
    "en": "Planned free coach session · 10 minutes",
    "es": "Sesión gratuita prevista con coach · 10 minutos"
  },
  "status": {
    "ru": "Голосовая сессия пока не открыта. Ниже — отдельный короткий текстовый пример, не AI-диалог и не анкета.",
    "en": "The voice session is not open yet. Below is a separate short written story sample, not an AI conversation or a questionnaire.",
    "es": "La sesión de voz aún no está abierta. Abajo hay una breve muestra narrativa escrita, no un diálogo con IA ni un cuestionario."
  },
  "sample": {
    "ru": "Прочитать маленькую историю",
    "en": "Read a little story",
    "es": "Leer una pequeña historia"
  },
  "privacy": {
    "ru": "О вымышленных взрослых героях. Выборы остаются только в памяти этой страницы; личные подробности не нужны. Можно остановиться в любой момент.",
    "en": "About fictional adult characters. Choices remain only in this page's memory; no personal details are needed. You may stop anytime.",
    "es": "Sobre personajes adultos ficticios. Las elecciones quedan solo en la memoria de esta página; no hacen falta detalles personales. Puedes parar en cualquier momento."
  },
  "setting": {
    "ru": "Где начинается история?",
    "en": "Where does the story begin?",
    "es": "¿Dónde comienza la historia?"
  },
  "method": {
    "ru": "Хотите представить это место или просто прочитать рассказ? Оба варианта подходят. Можно отказаться.",
    "en": "Would you like to imagine this place or simply read the story? Either is fine. You can decline.",
    "es": "¿Quieres imaginar este lugar o simplemente leer el relato? Ambas opciones sirven. Puedes rechazarlo."
  },
  "allow": {
    "ru": "Да, продолжим историю",
    "en": "Yes, continue the story",
    "es": "Sí, sigamos la historia"
  },
  "decline": {
    "ru": "Нет, завершить",
    "en": "No, finish here",
    "es": "No, terminar aquí"
  },
  "detail": {
    "ru": "Какая деталь станет важной в этой встрече?",
    "en": "Which detail becomes important in this meeting?",
    "es": "¿Qué detalle se vuelve importante en este encuentro?"
  },
  "next": {
    "ru": "Что произошло дальше?",
    "en": "What happened next?",
    "es": "¿Qué pasó después?"
  },
  "turning": {
    "ru": "Как закончится история?",
    "en": "How does the story end?",
    "es": "¿Cómo termina la historia?"
  },
  "leaveOpen": {
    "ru": "Оставить финал открытым",
    "en": "Leave the ending open",
    "es": "Dejar el final abierto"
  },
  "openEnding": {
    "ru": "История остаётся открытой: каждый герой сам выбирает, что будет дальше.",
    "en": "The story remains open: each character chooses what comes next.",
    "es": "La historia queda abierta: cada personaje elige qué sucede después."
  },
  "reflection": {
    "ru": "Что вам больше всего понравилось в этой истории? Можно не отвечать.",
    "en": "What did you enjoy most about this story? You may leave this unanswered.",
    "es": "¿Qué te gustó más de la historia? Puedes dejarlo sin responder."
  },
  "skip": {
    "ru": "Пропустить",
    "en": "Skip",
    "es": "Omitir"
  },
  "finish": {
    "ru": "Завершить историю",
    "en": "Finish the story",
    "es": "Terminar la historia"
  },
  "done": {
    "ru": "Спасибо за маленькое литературное путешествие. В полной версии запланированы восемь глав. Можно вернуться к выбору коуча; голосовой доступ и запись пока не открыты.",
    "en": "Thank you for this little literary journey. Eight chapters are planned for the full course. You can return to choosing a coach; voice access and enrollment are not yet open.",
    "es": "Gracias por este pequeño viaje literario. El curso completo prevé ocho capítulos. Puedes volver a elegir un coach; la voz y la inscripción aún no están abiertas."
  },
  "stopped": {
    "ru": "История завершена по вашему выбору. Ничего не сохранено.",
    "en": "The story has ended at your choice. Nothing was saved.",
    "es": "La historia ha terminado por tu elección. No se ha guardado nada."
  },
  "stop": {
    "ru": "Остановить",
    "en": "Stop",
    "es": "Parar"
  },
  "again": {
    "ru": "Начать заново",
    "en": "Start again",
    "es": "Empezar de nuevo"
  }
}
const DETAILS=[
  {
    "id": "curiosity",
    "label": {
      "ru": "Любопытство",
      "en": "Curiosity",
      "es": "Curiosidad"
    },
    "bridge": {
      "ru": "Их разговор становится маленьким открытием: каждый внимательно слушает, что удивило другого.",
      "en": "Their conversation becomes a little discovery: each listens to what surprised the other.",
      "es": "La conversación se vuelve un pequeño descubrimiento: cada uno escucha lo que sorprendió al otro."
    }
  },
  {
    "id": "humor",
    "label": {
      "ru": "Юмор",
      "en": "Humor",
      "es": "Humor"
    },
    "bridge": {
      "ru": "Они смеются над забавным совпадением, и разговор становится легче.",
      "en": "They laugh at an amusing coincidence, and the conversation feels easier.",
      "es": "Se ríen de una coincidencia divertida y la conversación se vuelve más ligera."
    }
  },
  {
    "id": "attention",
    "label": {
      "ru": "Внимание",
      "en": "Attention",
      "es": "Atención"
    },
    "bridge": {
      "ru": "Один замечает, что другой не торопит ответ и действительно слушает.",
      "en": "One notices that the other is not rushing the answer and is genuinely listening.",
      "es": "Uno nota que el otro no apresura la respuesta y escucha de verdad."
    }
  },
  {
    "id": "freedom",
    "label": {
      "ru": "Свобода выбора",
      "en": "Freedom of choice",
      "es": "Libertad de elegir"
    },
    "bridge": {
      "ru": "Обоим приятно, что продолжение встречи остаётся свободным выбором.",
      "en": "Both appreciate that continuing the meeting remains a free choice.",
      "es": "A ambos les agrada que continuar el encuentro siga siendo una elección libre."
    }
  }
]
const QUALITIES=[
  {
    "id": "curiosity",
    "label": {
      "ru": "Любопытство",
      "en": "Curiosity",
      "es": "Curiosidad"
    }
  },
  {
    "id": "humor",
    "label": {
      "ru": "Юмор",
      "en": "Humor",
      "es": "Humor"
    }
  },
  {
    "id": "attention",
    "label": {
      "ru": "Внимание",
      "en": "Attention",
      "es": "Atención"
    }
  },
  {
    "id": "freedom",
    "label": {
      "ru": "Свобода выбора",
      "en": "Freedom of choice",
      "es": "Libertad de elegir"
    }
  },
  {
    "id": "trust",
    "label": {
      "ru": "Доверие",
      "en": "Trust",
      "es": "Confianza"
    }
  },
  {
    "id": "mystery",
    "label": {
      "ru": "Загадочность",
      "en": "Mystery",
      "es": "Misterio"
    }
  },
  {
    "id": "other",
    "label": {
      "ru": "Что-то другое",
      "en": "Something else",
      "es": "Otra cosa"
    }
  }
]
export function loveStoriesTrialPreview(locale){
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 const text=Object.fromEntries(Object.entries(COPY).map(([k,v])=>[k,v[lang]]))
 const settings=LOVE_STORIES_COACH_EDITION.trial.settings.map(s=>({id:s.id,title:s.title[lang],opening:s.opening[lang],development:s.development[lang],turningPoint:s.turningPoint[lang],endings:s.endings.map(e=>e[lang])}))
 return {text,settings,details:DETAILS.map(d=>({id:d.id,label:d.label[lang],bridge:d.bridge[lang]})),qualities:QUALITIES.map(q=>({id:q.id,label:q.label[lang]}))}
}
