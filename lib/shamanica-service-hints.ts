import { matchIdeasTopic, type IdeasTopic } from "./ideas-question-topic.mjs";
import type { PublicLocale } from "./public-locales";
import type { ShamanicServiceId } from "./shamanica-personal-catalog";

type Introduction = { description: string; examples: readonly string[] };
type Translations = Record<PublicLocale, string>;
type ServiceHints = {
  intro: Record<PublicLocale, Introduction>;
  topics: Record<IdeasTopic | "general", Translations>;
  formats: ReadonlyArray<{ terms: RegExp; answer: Translations }>;
};

const services: Record<ShamanicServiceId, ServiceHints> = {
  guidance: {
    intro: {
      ru: { description: "В И-Цзин и Таро образ помогает взглянуть на ситуацию с другой стороны. Начните с вопроса о том, что сейчас зависит от вас.", examples: ["Как сделать выбор между двумя путями?", "О чём спросить И-Цзин?"] },
      en: { description: "An image from the I Ching or Tarot can help you see a situation differently. Start with a question about something you can influence.", examples: ["How can I make a choice between two paths?", "What could I ask the I Ching?"] },
      es: { description: "Una imagen del I Ching o del Tarot puede ayudarte a mirar una situación desde otro ángulo. Empieza con una pregunta sobre algo que esté en tus manos.", examples: ["¿Cómo tomar una decisión entre dos caminos?", "¿Qué podría preguntarle al I Ching?"] },
    },
    formats: [
      { terms: /и[-\s]?цзин|i[-\s]?(?:ching|jing)|易經/iu, answer: {
        ru: "Для чтения И-Цзин опишите момент перемен одной фразой. Затем спросите «К чему мне стоит присмотреться, прежде чем действовать?» С этим вопросом можно открыть бесплатную подсказку И-Цзин ниже.",
        en: "For an I Ching reflection, describe what is changing in one sentence. Then ask, “What deserves a closer look before I act?” You can take that question to the free I Ching reflection below.",
        es: "Para una lectura del I Ching, resume en una frase qué está cambiando. Después pregúntate «¿Qué me conviene observar antes de actuar?». Puedes llevar esa pregunta a la reflexión gratuita del I Ching que aparece abajo.",
      } },
      { terms: /таро|tarot/iu, answer: {
        ru: "Попробуйте вопрос для Таро «Какую сторону этой ситуации я упускаю?» Когда увидите карту, выберите одну деталь и запишите, о каком реальном эпизоде она вам напомнила.",
        en: "Try asking Tarot, “What part of this situation am I overlooking?” When you see a card, pick one detail in the picture and write down a real moment it brings to mind.",
        es: "Prueba esta pregunta para el Tarot: «¿Qué aspecto de esta situación se me escapa?». Cuando veas una carta, elige un detalle de la imagen y anota un momento real que te recuerde.",
      } },
    ],
    topics: {
      relationships: { ru: "Вспомните один разговор. Что человек действительно сказал и что вы сами додумали? Из второй части составьте один вопрос, который можно задать прямо.", en: "Think of one conversation. What did the other person actually say, and what meaning did you add? Turn one of your assumptions into a question you could ask them.", es: "Piensa en una conversación. ¿Qué dijo la otra persona y qué interpretaste tú? Convierte una de tus suposiciones en una pregunta que puedas hacerle." },
      stress: { ru: "Разделите лист на «Знаю» и «Пока предполагаю». Перенесите туда одну тревожащую мысль, затем выберите самый простой способ проверить одно предположение.", en: "Divide a page into “I know” and “I’m guessing.” Place one worry on the page, then choose the simplest way to check one assumption.", es: "Divide una hoja en «Lo sé» y «Lo supongo». Sitúa ahí una preocupación y elige la forma más sencilla de comprobar una suposición." },
      resources: { ru: "Вспомните вчерашний момент, когда у вас прибавилось сил. Где вы были и что делали? Выберите одну деталь, которую можно повторить сегодня.", en: "Recall one moment yesterday when you felt a little more like yourself. Where were you and what were you doing? Pick one detail you can repeat today.", es: "Recuerda un momento de ayer en que recuperaste un poco de energía. ¿Dónde estabas y qué hacías? Elige un detalle que puedas repetir hoy." },
      work: { ru: "Представьте два обычных рабочих дня после вашего решения. Запишите по одному отличию и спросите человека, который уже так работает, как это выглядит на практике.", en: "Picture an ordinary workday after each of two possible decisions. Write down one difference and ask someone who already does that work what it is like in practice.", es: "Imagina un día de trabajo después de cada una de dos decisiones posibles. Anota una diferencia y pregunta a alguien que ya haga ese trabajo cómo es en la práctica." },
      direction: { ru: "Дайте каждому пути короткое название. Какую ценность вы хотите сохранить при любом выборе? Найдите маленький обратимый шаг, который поможет проверить один путь на опыте.", en: "Give each path a short name. What matters to you whichever one you choose? Find a small, reversible way to try one path and learn from the experience.", es: "Pon un nombre breve a cada camino. ¿Qué quieres conservar elijas el que elijas? Busca un paso pequeño y reversible para probar uno de los dos." },
      general: { ru: "Назовите один эпизод, который привёл вас к этому вопросу. Допишите фразу «После ответа я хочу понять, могу ли я…». Она подскажет, какой выбор вам действительно предстоит.", en: "Name one moment that brought up this question. Finish the sentence “With an answer, I’d like to know whether I can…” It can reveal the choice you are trying to make.", es: "Recuerda un momento que dio origen a tu pregunta. Completa «Con una respuesta, quisiera saber si puedo…». Así podrás precisar qué elección tienes delante." },
    },
  },
  rituals: {
    intro: {
      ru: { description: "Мандала, талисман или знакомый предмет могут напоминать о том, что для вас важно. Подберите символ и одно действие, которое придаст ему личный смысл.", examples: ["Как выбрать предмет для своего талисмана?", "Как завершать рабочий день небольшим ритуалом?"] },
      en: { description: "A mandala, talisman or familiar object can remind you of what matters. Choose a symbol and one small action that gives it personal meaning.", examples: ["How do I choose an object for a talisman?", "What ritual could help me end my workday?"] },
      es: { description: "Un mandala, un talismán o un objeto familiar puede recordarte algo importante. Elige un símbolo y una acción sencilla que le dé un significado personal.", examples: ["¿Cómo elijo un objeto para usar como talismán?", "¿Con qué ritual podría cerrar mi jornada de trabajo?"] },
    },
    formats: [
      { terms: /мандал|mandal/iu, answer: {
        ru: "Нарисуйте круг. В центре обозначьте одним цветом то, что хотите поддержать, а у края добавьте знак ближайшего шага. Дайте рисунку название, понятное именно вам.",
        en: "Draw a circle. Use one colour at its centre for what you want to nurture, then add a mark at the edge for your next step. Give the drawing a name that means something to you.",
        es: "Dibuja un círculo. Elige un color para representar en el centro lo que quieres cuidar. En el borde añade un signo para tu próximo paso y dale al dibujo un nombre personal.",
      } },
      { terms: /талисман|talisma|talismá|амулет|amulet/iu, answer: {
        ru: "Возьмите простой предмет, с которым уже связана приятная история. Закончите фразу «Когда я его увижу, я…» одним конкретным действием. Так у талисмана появится ваш собственный смысл.",
        en: "Choose an everyday object with a good memory attached. Finish “When I see it, I will…” with one concrete action. That connection gives the talisman a meaning of your own.",
        es: "Elige un objeto cotidiano que te traiga un buen recuerdo. Completa «Cuando lo vea, voy a…» con una acción concreta. Esa asociación le dará al talismán un sentido propio.",
      } },
    ],
    topics: {
      relationships: { ru: "Выберите предмет, напоминающий о важном для вас человеке. Когда возьмёте его в руки, назовите одну вещь, за которую вы благодарны. Решите, хотите ли сказать об этом человеку.", en: "Choose an object that reminds you of someone important. When you hold it, name one thing you appreciate about them. Decide whether you want to tell them.", es: "Escoge un objeto que te recuerde a alguien importante. Al tomarlo, nombra algo que aprecias de esa persona. Decide si quieres decírselo." },
      stress: { ru: "Возьмите знакомый предмет. Отметьте его цвет, вес и фактуру, затем положите туда, где хотите сделать передышку. Пусть это место напоминает вам о минуте тишины.", en: "Hold a familiar object and notice its colour, weight and texture. Put it where you would like to take a break, as a reminder that you can give yourself a quiet minute.", es: "Toma un objeto familiar y observa su color, su peso y su textura. Déjalo donde te gustaría hacer una pausa para recordar que puedes regalarte un minuto de calma." },
      resources: { ru: "Положите чашку, книгу или другой знак отдыха рядом с местом, где обычно продолжаете работать. В выбранное время отложите работу и уделите пять минут тому, что для вас означает этот предмет.", en: "Leave a cup, a book or another sign of rest where you usually carry on working. At a time you choose, put work aside and spend five minutes doing what the object stands for.", es: "Deja una taza, un libro u otra señal de descanso donde sueles seguir trabajando. A la hora que elijas, aparta el trabajo y dedica cinco minutos a lo que ese objeto representa." },
      work: { ru: "В конце дня запишите одно завершённое дело и первый шаг на завтра. Закройте блокнот или уберите рабочий предмет на место. Повторяйте этот короткий жест как знак окончания работы.", en: "At the end of the day, write down one thing you finished and the first step for tomorrow. Close the notebook or put one work item away. Let that gesture mark the end of work.", es: "Al acabar la jornada, anota algo que terminaste y el primer paso de mañana. Cierra el cuaderno o guarda un objeto de trabajo. Deja que ese gesto marque el final del día." },
      direction: { ru: "Положите перед собой два предмета, по одному для каждого пути. Рядом с каждым запишите первое действие, которое понадобится в реальной жизни. Какой шаг хочется попробовать?", en: "Set out two objects, one for each path. Beside each, write the first action it would involve in real life. Which of those actions would you like to try?", es: "Coloca dos objetos frente a ti, uno por cada camino. Anota junto a cada uno la primera acción que implicaría en la vida real. ¿Cuál te gustaría probar?" },
      general: { ru: "Закончите фразу «Я хочу чаще помнить о…». Выберите небольшой предмет, связанный с вашим ответом, и положите его там, где сможете сделать один шаг в этом направлении.", en: "Finish “I want to remember…” Choose a small object connected with your answer and place it somewhere you can take one step towards it.", es: "Completa «Quiero tener presente…». Escoge un objeto pequeño relacionado con tu respuesta y déjalo en un lugar donde puedas dar un paso en esa dirección." },
    },
  },
  remedies: {
    intro: {
      ru: { description: "Если трудно подобрать слова для своего состояния, начните с одного недавнего эпизода. Здесь можно найти вопрос для размышления или подготовиться к личной консультации.", examples: ["Как объяснить близкому, что меня тревожит?", "Что взять с собой на консультацию?"] },
      en: { description: "When a feeling is hard to put into words, start with one recent moment. Find a prompt to explore it or prepare for a personal consultation.", examples: ["How can I tell my partner what is worrying me?", "What should I bring to a consultation?"] },
      es: { description: "Cuando cuesta ponerle palabras a una emoción, empieza con un momento reciente. Encuentra una pregunta para explorar lo que sientes o preparar una consulta personal.", examples: ["¿Cómo le explico a mi pareja lo que me preocupa?", "¿Qué puedo llevar a la consulta?"] },
    },
    formats: [
      { terms: /лекарств|дозиров|доз[ауые]|препарат|гомеопат|medicat|dosage|dosis|medicin|homeop|homoeop/iu, answer: {
        ru: "Подбор средства и вопросы о дозировке обсудите с врачом или фармацевтом. Чтобы подготовиться, запишите, что вас беспокоит, когда это началось и на какой вопрос вы хотите получить ответ.",
        en: "For questions about a remedy or dose, speak with a clinician or pharmacist. To prepare, write down what concerns you, when it began and the question you most want answered.",
        es: "Para elegir un remedio o aclarar una dosis, consulta con un profesional sanitario o farmacéutico. Anota qué te preocupa, cuándo empezó y qué te gustaría aclarar.",
      } },
      { terms: /консультац|разбор|consult|written review|revisión escrita/iu, answer: {
        ru: "Подготовьте три короткие строки: один конкретный эпизод, что вы тогда почувствовали и какая поддержка была бы полезна. С ними можно начать письменный разбор или личную встречу.",
        en: "Bring three short notes: one specific event, how you felt at the time and what support would have helped. They can be the starting point for a written review or a personal session.",
        es: "Lleva tres apuntes breves: un episodio concreto, cómo te sentiste y qué apoyo te habría servido. Con ellos puedes iniciar una revisión escrita o una consulta personal.",
      } },
    ],
    topics: {
      relationships: { ru: "Попробуйте фразу «Когда произошло …, я почувствовал(а) …, и мне было важно …». Назовите одно конкретное событие. Какую небольшую просьбу вы хотели бы добавить?", en: "Try “When … happened, I felt …, and what mattered to me was …” Choose one specific event. What small request would you like to add?", es: "Prueba «Cuando pasó …, me sentí …, y para mí era importante …». Elige un episodio concreto. ¿Qué pequeña petición te gustaría añadir?" },
      stress: { ru: "Дайте переживанию точное имя. Это беспокойство, досада или растерянность? Вспомните минуту перед его появлением и допишите «В тот момент мне особенно хотелось…».", en: "Find a precise word for the feeling. Was it worry, frustration or uncertainty? Recall the minute before it appeared and finish “What I most wanted then was…”", es: "Busca una palabra precisa para la emoción. ¿Era inquietud, frustración o desconcierto? Recuerda el instante anterior y completa «En ese momento lo que más quería era…»." },
      resources: { ru: "Сравните два недавних момента: когда сил стало меньше и когда немного больше. Что различалось? Выберите одно условие, которое сможете устроить себе сегодня.", en: "Compare two recent moments: one when you felt drained and one when you had a little more energy. What was different? Choose one condition you can recreate today.", es: "Compara dos momentos recientes: uno en que te faltaron fuerzas y otro en que recuperaste un poco de energía. ¿Qué cambió? Elige una condición que puedas repetir hoy." },
      work: { ru: "Выберите рабочий эпизод, который всё ещё занимает ваши мысли. Запишите отдельно, что от вас попросили и что вы потребовали от себя. Какую договорённость вам хотелось бы уточнить?", en: "Choose a moment at work that is still on your mind. Write separately what was asked of you and what you expected of yourself. Which expectation would you like to clarify?", es: "Elige una situación laboral que sigas recordando. Anota por separado lo que te pidieron y lo que te exigiste. ¿Qué expectativa te gustaría aclarar?" },
      direction: { ru: "Примерьте каждый вариант, закончив фразу «Если я выберу это, я почувствую…». Какую важную потребность вы узнаёте за каждым из ответов?", en: "For each option, finish “If I choose this, I imagine I will feel…” What important need can you recognise behind each answer?", es: "Para cada opción completa «Si elijo esto, imagino que sentiré…». ¿Qué necesidad importante reconoces detrás de cada respuesta?" },
      general: { ru: "Вспомните момент, когда этот вопрос особенно вас задел. Назовите чувство одним словом и допишите «Мне бы тогда помогло…». С этого можно начать разговор о поддержке.", en: "Recall a moment when this question felt especially important. Name the feeling in one word and finish “What would have helped me then was…” That can open a conversation about support.", es: "Recuerda un momento en que esta pregunta te tocó de cerca. Nombra la emoción en una palabra y completa «En aquel momento me habría ayudado…». Así puedes iniciar una conversación sobre el apoyo que necesitas." },
    },
  },
  mysteries: {
    intro: {
      ru: { description: "Греческие и египетские образы помогают исследовать личные переходы через истории. Выберите качество, которое сейчас хочется развить, и попробуйте выразить его в поступке.", examples: ["Как отметить переход к новому этапу?", "С какого архетипа начать?"] },
      en: { description: "Greek and Egyptian stories offer a way to explore personal transitions. Choose a quality you would like to develop and try expressing it in one everyday action.", examples: ["How can I mark a change in my life?", "Which archetype could I start with?"] },
      es: { description: "Los relatos griegos y egipcios ofrecen una forma de explorar las transiciones personales. Elige una cualidad que quieras cultivar y prueba a expresarla en un gesto cotidiano.", examples: ["¿Cómo puedo marcar un cambio de etapa?", "¿Con qué arquetipo puedo empezar?"] },
    },
    formats: [
      { terms: /архетип|archet|arquet|египет|египт|egypt|egipt|гречес|грец|greek|grieg/iu, answer: {
        ru: "Вспомните героя мифа, чей поступок вам близок. Назовите его качество одним словом, например «смелость» или «мудрость». Как это качество могло бы проявиться в одном обычном деле сегодня?",
        en: "Think of a figure in a myth whose actions speak to you. Name one quality you see in them, such as courage or wisdom. How could you express that quality in an ordinary task today?",
        es: "Piensa en un personaje de un mito cuya forma de actuar te atraiga. Nombra una cualidad que reconozcas en él, como el valor o la sabiduría. ¿Cómo podrías expresarla en algo cotidiano hoy?",
      } },
      { terms: /инициац|посвящен|переход|initiat|iniciaci|transici|new stage|new chapter/iu, answer: {
        ru: "На двух листках напишите «Я оставляю…» и «Я беру с собой…». Допишите по одной фразе. Каким простым действием вы готовы отметить начало нового этапа?",
        en: "On two slips of paper write “I am leaving behind…” and “I am taking with me…” Complete each sentence. What simple action could mark the beginning of this chapter?",
        es: "Escribe en dos papeles «Dejo atrás…» y «Me llevo…». Completa cada frase. ¿Con qué acción sencilla podrías marcar el comienzo de esta etapa?",
      } },
    ],
    topics: {
      relationships: { ru: "Представьте ваш разговор как короткую сцену мифа. Какую роль вы обычно берёте на себя? Назовите другую роль, которую хочется попробовать, и одну фразу, которая помогла бы в неё войти.", en: "Picture a familiar conversation as a scene in a myth. Which role do you usually take? Name a role you would like to try and a sentence that would help you step into it.", es: "Imagina una conversación conocida como una escena de un mito. ¿Qué papel sueles asumir? Nombra otro que quieras probar y una frase que te ayude a interpretarlo." },
      stress: { ru: "Представьте, что герою у порога трудного дела встретился мудрый спутник. Какие слова от него было бы легче всего принять? Запишите их так, как хотели бы услышать сами.", en: "Imagine a story in which a wise companion meets the hero before a difficult task. What words from that companion would feel welcome? Write them as you would like to hear them yourself.", es: "Imagina que un compañero sabio se encuentra con el protagonista antes de una tarea difícil. ¿Qué palabras suyas serían bienvenidas? Escríbelas como te gustaría oírlas." },
      resources: { ru: "Вспомните сцену, где герой останавливается у источника или у очага. Что было бы таким местом для вас сегодня? Выделите время на одно действие, которое вы с ним связываете.", en: "Picture a traveller resting at a spring or a hearth. What would be the equivalent in your day? Make time for one action you associate with that place.", es: "Imagina a un viajero que descansa junto a una fuente o un hogar. ¿Cuál sería tu lugar equivalente hoy? Reserva tiempo para una acción que asocies con ese lugar." },
      work: { ru: "Какой образ нужен вашему делу сегодня: мастер, ученик или проводник? Выберите один и назовите действие в этой роли — например, доработать деталь, задать вопрос или помочь коллеге.", en: "Which role does your work need today: craftsperson, apprentice or guide? Choose one and name an action that fits, such as refining a detail, asking a question or helping a colleague.", es: "¿Qué papel hace falta en tu trabajo hoy: artesano, aprendiz o guía? Elige uno y nombra un gesto acorde, como pulir un detalle, hacer una pregunta o ayudar a un colega." },
      direction: { ru: "Представьте нынешний этап и следующий как две главы книги. Дайте каждой название. Какой маленький поступок мог бы стать первой строкой новой главы?", en: "Picture this stage and the next as two chapters in a book. Give each a title. What small action could become the first line of the new chapter?", es: "Imagina esta etapa y la siguiente como dos capítulos de un libro. Pon un título a cada uno. ¿Qué pequeño gesto podría ser la primera línea del nuevo capítulo?" },
      general: { ru: "Представьте ваш вопрос как начало истории. Чего хочет её герой и какое качество ему пригодится? Выберите одно действие, которым можно попробовать это качество в своей жизни.", en: "Imagine your question as the opening of a story. What does the main character want, and which quality might help? Pick an everyday action that lets you try that quality yourself.", es: "Imagina que tu pregunta abre una historia. ¿Qué quiere su protagonista y qué cualidad le serviría? Elige una acción cotidiana con la que puedas practicar esa cualidad." },
    },
  },
};

export function getShamanicServiceCopy(service: ShamanicServiceId, locale: PublicLocale): Introduction {
  return services[service].intro[locale];
}

export function getShamanicServiceHint(service: ShamanicServiceId, locale: PublicLocale, question: string): string {
  const input = question.trim().slice(0, 500);
  if (!input) return "";

  const { formats, topics } = services[service];
  const format = formats.find(({ terms }) => terms.test(input));
  if (format) return format.answer[locale];

  const { topic, matched } = matchIdeasTopic(input);
  return topics[matched ? topic : "general"][locale];
}
