import {defineCoachScenario, localizeCoachScenario} from './coach-scenario-contract.mjs'

// Stable editorial topic IDs belong to v5. The legacy question and storage IDs
// in coach-acquaintance.mjs remain independent until their evidence is mapped.
export const ACQUAINTANCE_V5_SCENARIO_VERSION = 'hh-coach-acquaintance-v5-topics-v1'

// Each localized entry contains a label, an extraction target, and three
// equivalent question alternatives from the approved acquaintance scenario.
const stages = [
  {
    id: 'S01',
    title: {en:"Making contact",ru:"Установление контакта",es:"Establecer contacto"},
    startSeconds: 0,
    endSeconds: 25,
    topics: [
      {
        id: 'T01',
        en: ["Name","Preferred name.","What’s your name?","What should I call you?","How do you like to be addressed?"],
        ru: ["Имя","Предпочитаемое имя.","Как тебя зовут?","Как мне лучше к тебе обращаться?","Какое обращение тебе нравится?"],
        es: ["Nombre","Nombre preferido.","¿Cómo te llamas?","¿Cómo prefieres que te llame?","¿Cómo te gusta que me dirija a ti?"],
      },
      {
        id: 'T02',
        en: ["Personality","Self-description and qualities the client identifies.","How would you describe yourself?","What should I know about you?","What kind of person do you see yourself as?"],
        ru: ["Личность","Самоописание, заявленные качества.","Как бы ты описал себя?","Что мне важно знать о тебе?","Каким человеком ты себя считаешь?"],
        es: ["Personalidad","Cómo se describe la persona y qué cualidades reconoce en sí misma.","¿Cómo te describirías?","¿Qué te gustaría que supiera de ti?","¿Qué tipo de persona crees que eres?"],
      },
      {
        id: 'T03',
        en: ["Communication","Form of address, language, and communication style when shared.","How do you like to communicate?","What style of conversation feels most natural to you?","Do you prefer a friendly or a more formal tone?"],
        ru: ["Общение","Форма обращения, язык и стиль, если сообщены.","Как тебе комфортнее общаться?","Какой стиль общения тебе ближе?","Предпочитаешь дружеское или более формальное общение?"],
        es: ["Comunicación","Forma de trato, idioma y estilo de comunicación cuando la persona los menciona.","¿Cómo te resulta más cómodo comunicarte?","¿Qué estilo de conversación prefieres?","¿Prefieres un trato cercano o más formal?"],
      },
    ],
  },
  {
    id: 'S02',
    title: {en:"Life context",ru:"Жизненный контекст",es:"Contexto vital"},
    startSeconds: 25,
    endSeconds: 55,
    topics: [
      {
        id: 'T04',
        en: ["Occupation","Work, study, or main activity.","What do you do?","What do you spend your time on?","Tell me about your main occupation."],
        ru: ["Деятельность","Работа, учёба, основное занятие.","Чем ты занимаешься?","Чему посвящаешь своё время?","Расскажи о своём основном занятии."],
        es: ["Ocupación","Trabajo, estudios o actividad principal.","¿A qué te dedicas?","¿En qué ocupas tu tiempo?","Cuéntame a qué te dedicas principalmente."],
      },
      {
        id: 'T05',
        en: ["Lifestyle","Routine and daily demands.","What does a typical day look like for you?","What fills your days?","What is your everyday life like?"],
        ru: ["Образ жизни","Распорядок, повседневная нагрузка.","Как проходит твой обычный день?","Чем наполнена твоя жизнь?","Как выглядит твоя повседневная жизнь?"],
        es: ["Estilo de vida","Rutina y carga cotidiana.","¿Cómo es un día normal para ti?","¿Qué ocupa la mayor parte de tus días?","¿Cómo es tu vida cotidiana?"],
      },
      {
        id: 'T06',
        en: ["People around you","Important people and relationships.","Who plays an important part in your life?","Who do you spend the most time with?","What are the people around you like?"],
        ru: ["Окружение","Значимые люди и отношения.","Кто занимает важное место в твоей жизни?","С кем ты проводишь больше всего времени?","Какие люди тебя окружают?"],
        es: ["Entorno","Personas y relaciones importantes.","¿Quién ocupa un lugar importante en tu vida?","¿Con quién pasas más tiempo?","¿Cómo son las personas que te rodean?"],
      },
      {
        id: 'T07',
        en: ["Life stage","Current period and changes.","What stage of life are you in right now?","What is changing in your life?","What would you call this chapter of your life?"],
        ru: ["Жизненный этап","Текущий период и перемены.","Какой период жизни ты сейчас проживаешь?","Какие перемены происходят в твоей жизни?","Как бы ты назвал нынешнюю главу своей жизни?"],
        es: ["Etapa de vida","Momento actual y cambios.","¿Qué etapa de tu vida estás viviendo?","¿Qué cambios están ocurriendo en tu vida?","¿Cómo llamarías a este capítulo de tu vida?"],
      },
    ],
  },
  {
    id: 'S03',
    title: {en:"Understanding emotions",ru:"Эмоциональное понимание",es:"Comprender las emociones"},
    startSeconds: 55,
    endSeconds: 85,
    topics: [
      {
        id: 'T08',
        en: ["Emotional state","Named feelings and mood, with the date.","How are you feeling right now?","What feelings have been coming up lately?","How would you describe your mood?"],
        ru: ["Эмоциональное состояние","Названные чувства и настроение с датой.","Как ты себя чувствуешь в последнее время?","Какое настроение у тебя преобладает?","Какие чувства ты чаще всего испытываешь?"],
        es: ["Estado emocional","Sentimientos y estado de ánimo expresados, con la fecha.","¿Cómo te sientes ahora mismo?","¿Qué emociones has sentido últimamente?","¿Cómo describirías tu estado de ánimo?"],
      },
      {
        id: 'T09',
        en: ["Concerns","Current worries and thoughts.","What is weighing on your mind?","What have you been worried about lately?","What thoughts do you keep coming back to?"],
        ru: ["Переживания","Актуальные волнения и мысли.","Что тебя сейчас особенно волнует?","О чём ты часто думаешь?","Что сейчас занимает твои мысли?"],
        es: ["Preocupaciones","Inquietudes y pensamientos actuales.","¿Qué tienes en mente estos días?","¿Qué te preocupa últimamente?","¿A qué ideas les das vueltas?"],
      },
      {
        id: 'T10',
        en: ["Difficulties","Obstacles and demands.","What feels difficult right now?","What is getting in your way?","What feels hardest to deal with at the moment?"],
        ru: ["Трудности","Препятствия и нагрузки.","Что требует больше всего твоих сил?","С чем тебе непросто справляться?","Что сейчас является для тебя вызовом?"],
        es: ["Dificultades","Obstáculos y cargas.","¿Qué te resulta difícil ahora mismo?","¿Qué obstáculos encuentras?","¿Qué es lo que más te cuesta afrontar en este momento?"],
      },
      {
        id: 'T11',
        en: ["Needs","Unmet needs and conditions.","What do you need most right now?","What feels missing from your life at the moment?","What would make life feel easier for you?"],
        ru: ["Потребности","Недостающие условия и потребности.","Чего тебе сейчас не хватает?","В чём ты особенно нуждаешься?","Что помогло бы тебе чувствовать себя лучше?"],
        es: ["Necesidades","Necesidades y condiciones que faltan.","¿Qué es lo que más necesitas ahora?","¿Qué sientes que te falta en este momento?","¿Qué haría más llevadero tu día a día?"],
      },
    ],
  },
  {
    id: 'S04',
    title: {en:"Understanding aspirations",ru:"Понимание стремлений",es:"Comprender las aspiraciones"},
    startSeconds: 85,
    endSeconds: 115,
    topics: [
      {
        id: 'T12',
        en: ["Wishes","Current wishes and priorities.","What would you like more of in your life?","What do you want most right now?","What would you like to change?"],
        ru: ["Желания","Актуальные желания и приоритеты.","Чего тебе хочется от жизни?","Чего хотелось бы больше?","Какое желание сейчас особенно важно для тебя?"],
        es: ["Deseos","Deseos y prioridades actuales.","¿Qué te gustaría tener más presente en tu vida?","¿Qué es lo que más deseas ahora?","¿Qué te gustaría cambiar?"],
      },
      {
        id: 'T13',
        en: ["Dreams","Picture of a desired future.","What do you dream about?","What would your ideal future look like?","What would you love to make possible someday?"],
        ru: ["Мечты","Образ желаемого будущего.","О чём ты мечтаешь?","Какой ты представляешь свою идеальную жизнь?","Какую мечту тебе хотелось бы осуществить?"],
        es: ["Sueños","Imagen del futuro deseado.","¿Con qué sueñas?","¿Cómo sería tu futuro ideal?","¿Qué te encantaría hacer posible algún día?"],
      },
      {
        id: 'T14',
        en: ["Goals","Specific desired outcomes.","What would you like to achieve?","What goal are you working toward?","What result would feel meaningful to you?"],
        ru: ["Цели","Желаемые конкретные результаты.","Чего ты хотел бы достичь?","К чему ты сейчас стремишься?","Какого результата тебе хотелось бы добиться?"],
        es: ["Metas","Resultados concretos deseados.","¿Qué te gustaría lograr?","¿En qué meta estás trabajando?","¿Qué resultado sería significativo para ti?"],
      },
      {
        id: 'T15',
        en: ["Values","Important values and principles.","What matters most to you?","What principles guide you?","What would you want to stay true to?"],
        ru: ["Ценности","Значимые ценности и принципы.","Что для тебя по-настоящему важно?","Чем ты особенно дорожишь?","Какие принципы для тебя важны в жизни?"],
        es: ["Valores","Valores y principios importantes.","¿Qué es lo más importante para ti?","¿Qué principios te guían?","¿A qué te gustaría mantenerte fiel?"],
      },
    ],
  },
  {
    id: 'S05',
    title: {en:"Exploring resources",ru:"Раскрытие ресурсов",es:"Explorar recursos"},
    startSeconds: 115,
    endSeconds: 145,
    topics: [
      {
        id: 'T16',
        en: ["Interests","Hobbies and favorite activities.","What are you interested in?","What do you enjoy doing in your free time?","What activities do you keep coming back to?"],
        ru: ["Интересы","Увлечения и любимые занятия.","Чем ты любишь заниматься?","Что тебя по-настоящему увлекает?","Как ты любишь проводить свободное время?"],
        es: ["Intereses","Aficiones y actividades favoritas.","¿Qué te interesa?","¿Qué disfrutas hacer en tu tiempo libre?","¿A qué actividades te gusta volver?"],
      },
      {
        id: 'T17',
        en: ["Sources of joy","Sources of joy and inspiration.","What brings you joy?","What inspires you?","What has made you happy recently?"],
        ru: ["Источники радости","Источники радости и вдохновения.","Что приносит тебе радость?","Что тебя вдохновляет?","Какие моменты делают тебя счастливее?"],
        es: ["Fuentes de alegría","Fuentes de alegría e inspiración.","¿Qué te da alegría?","¿Qué te inspira?","¿Qué te ha hecho feliz últimamente?"],
      },
      {
        id: 'T18',
        en: ["Inner resources","Strengths and coping skills.","What helps you get through difficult times?","What strengths can you draw on?","What helps you find your footing again?"],
        ru: ["Внутренние ресурсы","Сильные стороны и навыки совладания.","Какие свои качества ты ценишь?","Что внутри тебя помогает справляться с трудностями?","В чём ты ощущаешь свою силу?"],
        es: ["Recursos internos","Fortalezas y habilidades de afrontamiento.","¿Qué te ayuda a superar los momentos difíciles?","¿Con qué fortalezas puedes contar?","¿Qué te ayuda a recuperar el equilibrio?"],
      },
      {
        id: 'T19',
        en: ["External resources","People, places, and supportive conditions.","Who or what supports you?","Where do you find support?","Who can you turn to when you need help?"],
        ru: ["Внешние ресурсы","Люди, места, условия поддержки.","Где ты восстанавливаешь силы?","На кого или на что можешь опереться?","Что в твоём окружении даёт тебе поддержку?"],
        es: ["Recursos externos","Personas, lugares y condiciones de apoyo.","¿Quién o qué te apoya?","¿Dónde encuentras apoyo?","¿A quién puedes acudir cuando necesitas ayuda?"],
      },
    ],
  },
  {
    id: 'S06',
    title: {en:"Shaping future contact",ru:"Формирование дальнейшего контакта",es:"Acordar cómo seguir conversando"},
    startSeconds: 145,
    endSeconds: 180,
    topics: [
      {
        id: 'T20',
        en: ["Expectations","Desired benefit from the conversation.","What would you like to get from our conversations?","How could our conversations be helpful?","What would you like from talking with me?"],
        ru: ["Ожидания","Желаемая польза от общения.","Чего ты хотел бы от нашего общения?","Чем наши разговоры могли бы быть полезны?","Что тебе хотелось бы получать от общения со мной?"],
        es: ["Expectativas","Beneficio que espera obtener de la conversación.","¿Qué te gustaría obtener de nuestras conversaciones?","¿Cómo podrían ayudarte nuestras conversaciones?","¿Qué te gustaría recibir al hablar conmigo?"],
      },
      {
        id: 'T21',
        en: ["Type of support","Preferred way of receiving support.","What kind of support helps you?","What matters more to you: understanding, ideas, or suggestions?","How can I best help when things are difficult?"],
        ru: ["Формат поддержки","Предпочитаемый способ помощи.","Какая поддержка тебе помогает?","Тебе важнее понимание, идеи или рекомендации?","Как тебе лучше помогать в сложных ситуациях?"],
        es: ["Tipo de apoyo","Forma de ayuda preferida.","¿Qué tipo de apoyo te ayuda?","¿Qué valoras más: comprensión, ideas o recomendaciones?","¿Cuál es la mejor manera de apoyarte cuando las cosas se complican?"],
      },
      {
        id: 'T22',
        en: ["Personal boundaries","Topics to avoid and other limits.","What should I keep in mind when we talk?","Are there topics you would rather leave alone?","What would you prefer to avoid in our conversations?"],
        ru: ["Личные границы","Нежелательные темы и ограничения.","Что мне важно учитывать в общении с тобой?","Есть ли темы, которых лучше не касаться?","Чего ты предпочитаешь избегать в наших разговорах?"],
        es: ["Límites personales","Temas que prefiere evitar y otros límites.","¿Qué debo tener en cuenta al hablar contigo?","¿Hay algún tema que prefieras que no toquemos?","¿Qué prefieres evitar en nuestras conversaciones?"],
      },
    ],
  },
]

export const ACQUAINTANCE_V5_TOPIC_COUNT = stages.reduce((total, stage) => total + stage.topics.length, 0)

const scenario = defineCoachScenario({
  id: 'acquaintance',
  version: ACQUAINTANCE_V5_SCENARIO_VERSION,
  continuityStageId: 'S00',
  maxSeconds: 180,
  reviewFromSeconds: 145,
  stages: stages.map(stage => ({
    ...stage,
    topics: stage.topics.map(({id, ...localized}) => {
      const label = {}
      const extractionTarget = {}
      const questions = Array.from({length: 3}, (_, index) => ({
        id: 'Q' + id.slice(1) + '.' + (index + 1),
        text: {},
      }))
      for (const [locale, [name, target, ...alternatives]] of Object.entries(localized)) {
        label[locale] = name
        extractionTarget[locale] = target
        questions.forEach((question, index) => { question.text[locale] = alternatives[index] })
      }
      return {id, label, extractionTarget, questions}
    }),
  })),
})

export function acquaintanceV5Scenario(locale) {
  return localizeCoachScenario(scenario, locale)
}
