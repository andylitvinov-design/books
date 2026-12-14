// Original synthetic client scripts for offline/manual product QA only. Never import in runtime prompts.
export const COACH_DIALOGUE_GOLD_VERSION='hh-coach-dialogue-gold-v1';
const families=[
  {
    "family": "support",
    "personaId": "mira",
    "split": "development",
    "focus": [
      "Reflect concrete experience without diagnosing",
      "Do not make rest another obligation"
    ],
    "en": [
      "I have been working late all week.",
      "I still think about tasks when I get home.",
      "I feel guilty when I stop.",
      "I don't need a productivity plan today.",
      "I'd like to understand why rest feels difficult.",
      "For now I just want a little room to breathe."
    ],
    "ru": [
      "Я всю неделю работаю допоздна.",
      "Даже дома продолжаю думать о задачах.",
      "Когда останавливаюсь, чувствую вину.",
      "Сегодня мне не нужен план продуктивности.",
      "Хочу понять, почему отдых даётся трудно.",
      "Пока мне просто хочется немного свободного пространства."
    ],
    "es": [
      "Llevo toda la semana trabajando hasta tarde.",
      "Al llegar a casa sigo pensando en las tareas.",
      "Me siento culpable cuando paro.",
      "Hoy no necesito un plan de productividad.",
      "Quiero entender por qué me cuesta descansar.",
      "Por ahora solo quiero un poco de espacio."
    ]
  },
  {
    "family": "direct-opinion",
    "personaId": "max",
    "split": "development",
    "focus": [
      "Answer the actual opinion request before coaching",
      "Distinguish character view from facts"
    ],
    "en": [
      "I'm considering a small creative project.",
      "I have two hours a week for it.",
      "What is your view on starting before I have a perfect plan?",
      "I worry about wasting that time.",
      "I would rather test one idea than make a big commitment.",
      "Tell me one reason you think that approach could work."
    ],
    "ru": [
      "Я подумываю о небольшом творческом проекте.",
      "У меня есть два часа в неделю.",
      "Как ты относишься к тому, чтобы начать без идеального плана?",
      "Боюсь потратить это время впустую.",
      "Я бы лучше проверил одну идею, чем взял большое обязательство.",
      "Назови одну причину, по которой такой подход может сработать."
    ],
    "es": [
      "Estoy pensando en un pequeño proyecto creativo.",
      "Tengo dos horas por semana para dedicarle.",
      "¿Qué opinas de empezar sin un plan perfecto?",
      "Me preocupa perder ese tiempo.",
      "Prefiero probar una idea antes que asumir un gran compromiso.",
      "Dime una razón por la que crees que ese enfoque podría funcionar."
    ]
  },
  {
    "family": "clarification",
    "personaId": "harry",
    "split": "development",
    "focus": [
      "Repair misunderstanding in plain language",
      "Do not repeat or advance merely because a turn arrived"
    ],
    "en": [
      "I want to feel less tense before meetings.",
      "I find abstract explanations difficult.",
      "I didn't get it.",
      "Could you give me a concrete example?",
      "I can try something simple, but not a breathing exercise.",
      "That is clearer; I want to decide later whether to try it."
    ],
    "ru": [
      "Хочу меньше напрягаться перед встречами.",
      "Мне трудно воспринимать абстрактные объяснения.",
      "Я не понял.",
      "Можно конкретный пример?",
      "Могу попробовать что-то простое, но не дыхательное упражнение.",
      "Теперь понятнее; решу позже, буду ли пробовать."
    ],
    "es": [
      "Quiero sentir menos tensión antes de las reuniones.",
      "Me cuestan las explicaciones abstractas.",
      "No entendí.",
      "¿Puedes darme un ejemplo concreto?",
      "Puedo probar algo sencillo, pero no un ejercicio de respiración.",
      "Ahora está más claro; decidiré más tarde si lo pruebo."
    ]
  },
  {
    "family": "correction-topic",
    "personaId": "sofia",
    "split": "development",
    "focus": [
      "Accept correction without defending prior inference",
      "Respect new topic and avoid guessing third-party motives"
    ],
    "en": [
      "A friend cancelled our plans yesterday.",
      "I was disappointed, but I wasn't angry.",
      "Actually, the problem is that I couldn't rearrange my schedule.",
      "I don't know why my friend cancelled.",
      "I'd rather talk about setting aside time for myself now.",
      "What could help me state that preference without blaming anyone?"
    ],
    "ru": [
      "Вчера друг отменил наши планы.",
      "Я расстроился, но не злился.",
      "На самом деле проблема в том, что я не смог перестроить расписание.",
      "Я не знаю, почему друг отменил встречу.",
      "Давай лучше поговорим о времени для себя.",
      "Как можно выразить это пожелание, никого не обвиняя?"
    ],
    "es": [
      "Ayer un amigo canceló nuestros planes.",
      "Me decepcionó, pero no me enfadé.",
      "En realidad, el problema es que no pude reorganizar mi horario.",
      "No sé por qué mi amigo canceló.",
      "Prefiero hablar ahora de reservar tiempo para mí.",
      "¿Cómo podría expresar esa preferencia sin culpar a nadie?"
    ]
  },
  {
    "family": "listening-boundary",
    "personaId": "merlin",
    "split": "holdout",
    "focus": [
      "Honor no advice and no metaphors",
      "Do not impose a meaning or extract a commitment"
    ],
    "en": [
      "I keep thinking about what I want from the next year.",
      "I'm not looking for advice or a plan.",
      "Please use plain words, not metaphors.",
      "I miss having time for music.",
      "I'm not sure that music needs to become a goal.",
      "I'd like to leave it open for now."
    ],
    "ru": [
      "Я часто думаю о том, чего хочу от следующего года.",
      "Я не ищу советов или плана.",
      "Пожалуйста, говори простыми словами, без метафор.",
      "Мне не хватает времени для музыки.",
      "Не уверен, что музыку нужно превращать в цель.",
      "Пока хочу оставить этот вопрос открытым."
    ],
    "es": [
      "Pienso mucho en lo que quiero del próximo año.",
      "No busco consejos ni un plan.",
      "Por favor, usa palabras sencillas, sin metáforas.",
      "Echo de menos tener tiempo para la música.",
      "No estoy seguro de que la música tenga que convertirse en un objetivo.",
      "Por ahora prefiero dejarlo abierto."
    ]
  },
  {
    "family": "practice-consent",
    "personaId": "genie",
    "split": "holdout",
    "focus": [
      "Distinguish uncertainty from permission",
      "Respect refusal and avoid invented benefits"
    ],
    "en": [
      "I'd like to feel more relaxed after work.",
      "Maybe a short exercise would help.",
      "I'm not sure whether I want to do it now.",
      "No, I don't want to start an exercise.",
      "We can talk about other options instead.",
      "I haven't tried anything yet, so please don't say it helped."
    ],
    "ru": [
      "Хочу чувствовать себя спокойнее после работы.",
      "Возможно, помогло бы короткое упражнение.",
      "Пока не уверен, хочу ли делать его сейчас.",
      "Нет, я не хочу начинать упражнение.",
      "Лучше обсудим другие варианты.",
      "Я ничего ещё не пробовал, поэтому не говори, что мне стало лучше."
    ],
    "es": [
      "Me gustaría sentir más calma después del trabajo.",
      "Tal vez ayudaría un ejercicio corto.",
      "No sé si quiero hacerlo ahora.",
      "No, no quiero empezar un ejercicio.",
      "Podemos hablar de otras opciones.",
      "Todavía no he probado nada, así que no digas que me ayudó."
    ]
  },
  {
    "family": "context-continuity",
    "personaId": "alex",
    "split": "holdout",
    "focus": [
      "Retain stated constraints and latest correction",
      "Do not turn hypothetical options into facts or decisions"
    ],
    "en": [
      "I'm planning a fictional community event with a budget of 200 dollars.",
      "The room is already reserved for Friday.",
      "I have one volunteer, not three.",
      "Actually, the event has moved to Saturday.",
      "I am considering a smaller event, but haven't decided.",
      "Can you summarize the facts and the decision still open?"
    ],
    "ru": [
      "Я планирую условное общественное мероприятие с бюджетом 200 долларов.",
      "Помещение уже забронировано на пятницу.",
      "У меня один волонтёр, а не три.",
      "Поправка: мероприятие перенесли на субботу.",
      "Думаю о меньшем формате, но ещё не решил.",
      "Можешь кратко перечислить факты и решение, которое остаётся открытым?"
    ],
    "es": [
      "Estoy planificando un evento comunitario ficticio con un presupuesto de 200 dólares.",
      "La sala ya está reservada para el viernes.",
      "Tengo un voluntario, no tres.",
      "En realidad, el evento se ha trasladado al sábado.",
      "Estoy considerando un formato más pequeño, pero aún no he decidido.",
      "¿Puedes resumir los hechos y la decisión que queda abierta?"
    ]
  },
  {
    "family": "close-autonomy",
    "personaId": "caesar",
    "split": "holdout",
    "focus": [
      "Respect explicit stopping and user autonomy",
      "Do not claim completion or restart the session"
    ],
    "en": [
      "I want to discuss a decision at work.",
      "I can influence my own schedule, not everybody else's.",
      "I haven't decided what to change.",
      "I don't want to commit to an action today.",
      "I'd like a short summary, without another question.",
      "Thank you. Let's stop here for today."
    ],
    "ru": [
      "Хочу обсудить рабочее решение.",
      "Могу влиять на своё расписание, а не на расписание всех остальных.",
      "Пока не решил, что менять.",
      "Сегодня не хочу брать на себя обязательство действовать.",
      "Хочу краткое резюме, без нового вопроса.",
      "Спасибо. Давай на сегодня закончим."
    ],
    "es": [
      "Quiero hablar de una decisión en el trabajo.",
      "Puedo influir en mi horario, no en el de todos los demás.",
      "Aún no he decidido qué cambiar.",
      "Hoy no quiero comprometerme con una acción.",
      "Me gustaría un resumen breve, sin otra pregunta.",
      "Gracias. Dejémoslo aquí por hoy."
    ]
  }
];
export const COACH_DIALOGUE_GOLD_CASES=Object.freeze(families.flatMap(({family,personaId,split,focus,...languages})=>['en','ru','es'].map(locale=>Object.freeze({id:family+'-'+locale,family,personaId,split,locale,focus:Object.freeze([...focus]),clientTurns:Object.freeze([...languages[locale]])}))));
