// Owner-approved independent route, not a live AI session or clinical instrument.
// Canonical assessment keys remain the authority for eligibility, versions and scoring.
export const SELF_DISCOVERY_LESSONS=Object.freeze([
  {
    "id": "wellbeing",
    "coachId": "mira",
    "testKey": "hh-current-state",
    "title": {
      "en": "Body & emotions",
      "ru": "Тело и эмоции",
      "es": "Cuerpo y emociones"
    },
    "test": {
      "en": "Current State Check",
      "ru": "Состояние сейчас",
      "es": "Chequeo del estado actual"
    },
    "intro": {
      "en": "Notice the language of your body and feelings.",
      "ru": "Научитесь замечать язык тела и чувств.",
      "es": "Aprende a escuchar el lenguaje del cuerpo y las emociones."
    },
    "script": {
      "en": "I'm Mira. Before trying to change anything, notice what is already here. Feel the support of the chair or look at a neutral object. You do not need to explain a sensation, fix it or make yourself relax. Feelings and sensations are information, not verdicts. The short check-in invites you to notice tension, fatigue and available resources. Answer for your experience today, not the person you think you should be. Afterwards choose one kind, ordinary action that feels possible. You may pause or skip anything uncomfortable.",
      "ru": "Я Мира. Прежде чем что-либо менять, попробуйте заметить то, что уже есть. Почувствуйте опору стула или посмотрите на нейтральный предмет. Не нужно объяснять ощущения, исправлять их или заставлять себя расслабиться. Чувства и ощущения — информация, а не приговор. Короткий тест поможет заметить напряжение, усталость и доступные ресурсы. Отвечайте о своём сегодняшнем опыте, а не о том, какими, по вашему мнению, должны быть. Затем выберите одно бережное и посильное действие. Если что-то некомфортно, сделайте паузу или пропустите.",
      "es": "Soy Mira. Antes de cambiar algo, observa lo que ya está aquí. Nota el apoyo de la silla o mira un objeto neutro. No tienes que explicar una sensación, corregirla ni obligarte a relajarte. Las emociones y las sensaciones son información, no sentencias. El cuestionario invita a observar tensión, cansancio y recursos. Responde desde tu experiencia de hoy, no desde quien crees que deberías ser. Después elige una acción amable y posible. Puedes detenerte o saltar lo que resulte incómodo."
    },
    "prompt": {
      "en": "What do I feel, and what might I need right now?",
      "ru": "Что я сейчас чувствую и в чём нуждаюсь?",
      "es": "¿Qué siento y qué podría necesitar ahora?"
    },
    "choices": [
      {
        "en": "Notice the support of a chair",
        "ru": "Заметить опору стула",
        "es": "Notar el apoyo de una silla"
      },
      {
        "en": "Name a feeling privately",
        "ru": "Назвать чувство для себя",
        "es": "Nombrar una emoción en privado"
      },
      {
        "en": "Choose a comfortable pause",
        "ru": "Выбрать комфортную паузу",
        "es": "Elegir una pausa cómoda"
      }
    ]
  },
  {
    "id": "energy",
    "coachId": "harry",
    "testKey": "hh-recharge-decoder",
    "title": {
      "en": "Energy & resources",
      "ru": "Энергия и внутренние ресурсы",
      "es": "Energía y recursos"
    },
    "test": {
      "en": "Recharge Decoder",
      "ru": "Декодер восстановления",
      "es": "Descifrador de recuperación"
    },
    "intro": {
      "en": "Discover what replenishes you and what consumes your energy.",
      "ru": "Узнайте, что наполняет вас и что забирает силы.",
      "es": "Descubre qué te recarga y qué consume tu energía."
    },
    "script": {
      "en": "I'm Harry. Courage is not the same as pushing through every demand. Think of a recent day when you had a little more energy. What was different? Perhaps you slept well, received help, moved gently or stopped doing something unnecessary. Your answers are not a competition. Use the test to reflect on recovery and choose one resource you can protect today. If you are struggling, asking for help can be an act of strength. Start with a step small enough to repeat.",
      "ru": "Я Гарри. Смелость — не то же самое, что необходимость выдерживать любую нагрузку. Вспомните недавний день, когда у вас было немного больше сил. Что было иначе? Возможно, вы выспались, приняли помощь, немного подвигались или отказались от лишней задачи. Ваши ответы — не соревнование. Используйте тест, чтобы исследовать восстановление, и выберите ресурс, который сегодня сможете сохранить. Просить помощи тоже бывает проявлением силы. Начните с небольшого шага, который сможете повторить.",
      "es": "Soy Harry. El valor no consiste en soportar todas las exigencias. Recuerda un día reciente en el que tenías un poco más de energía. ¿Qué era diferente? Quizá descansaste, recibiste ayuda, te moviste suavemente o dejaste una tarea innecesaria. Tus respuestas no son una competición. Usa la prueba para observar tu recuperación y elige un recurso que puedas cuidar hoy. Pedir ayuda también puede ser un acto de fuerza. Empieza con un paso que puedas repetir."
    },
    "prompt": {
      "en": "What restores my strength?",
      "ru": "Что возвращает мне силы?",
      "es": "¿Qué me devuelve la energía?"
    },
    "choices": [
      {
        "en": "Protect a short rest",
        "ru": "Выделить время для отдыха",
        "es": "Reservar un descanso breve"
      },
      {
        "en": "Ask for practical support",
        "ru": "Попросить помощи",
        "es": "Pedir ayuda práctica"
      },
      {
        "en": "Reduce one demand",
        "ru": "Снизить одну нагрузку",
        "es": "Reducir una exigencia"
      }
    ]
  },
  {
    "id": "personality",
    "coachId": "genie",
    "testKey": "hh-role-freedom",
    "title": {
      "en": "Personality & identity",
      "ru": "Личность и индивидуальность",
      "es": "Personalidad e identidad"
    },
    "test": {
      "en": "More Than My Roles",
      "ru": "Больше, чем мои роли",
      "es": "Más que mis roles"
    },
    "intro": {
      "en": "Explore who you are beyond expectations and familiar roles.",
      "ru": "Исследуйте себя за пределами ожиданий и привычных ролей.",
      "es": "Explora quién eres más allá de las expectativas y roles habituales."
    },
    "script": {
      "en": "I'm Genie. Imagine your familiar roles as coats you can put on and take off. They can help you, but none of them contains all of you. Notice an interest or quality that matters even without applause. Perhaps you enjoy making things, understanding people or trying new ideas. The reflection explores how freely you recognize and express yourself. A score is not your identity. Let it invite curiosity about choices you still have. Choose one small way to express a quality that feels genuinely yours.",
      "ru": "Я Джинн. Представьте привычные роли как одежду, которую можно надевать и снимать. Она помогает, но ни одна роль не вмещает вас целиком. Заметьте интерес или качество, которое важно вам даже без чужой похвалы. Может быть, вам нравится создавать, понимать людей или пробовать новые идеи. Тест помогает исследовать, насколько свободно вы замечаете и проявляете себя. Балл — не ваша личность. Пусть он станет поводом увидеть возможности. Выберите один небольшой способ проявить качество, которое ощущаете своим.",
      "es": "Soy Genie. Imagina tus roles habituales como abrigos que puedes ponerte y quitarte. Pueden ayudarte, pero ninguno contiene todo lo que eres. Observa un interés o cualidad que te importe incluso sin aplausos. Quizá disfrutas crear, comprender a otras personas o probar ideas nuevas. La reflexión explora la libertad con la que te reconoces y expresas. Una puntuación no define tu identidad. Deja que despierte curiosidad por las opciones que tienes. Elige una pequeña forma de expresar una cualidad propia."
    },
    "prompt": {
      "en": "Who am I when I don't need to prove anything?",
      "ru": "Кто я, когда мне не нужно ничего доказывать?",
      "es": "¿Quién soy cuando no necesito demostrar nada?"
    },
    "choices": [
      {
        "en": "Name a personal strength",
        "ru": "Назвать своё сильное качество",
        "es": "Nombrar una fortaleza"
      },
      {
        "en": "Make time for an interest",
        "ru": "Уделить время интересу",
        "es": "Dedicar tiempo a un interés"
      },
      {
        "en": "Try a different way to express myself",
        "ru": "Попробовать новый способ самовыражения",
        "es": "Probar otra forma de expresarme"
      }
    ]
  },
  {
    "id": "relationships",
    "coachId": "sofia",
    "testKey": "hh-boundary-radar",
    "title": {
      "en": "Relationships & boundaries",
      "ru": "Отношения и личные границы",
      "es": "Relaciones y límites"
    },
    "test": {
      "en": "Boundary Radar",
      "ru": "Радар границ",
      "es": "Radar de límites"
    },
    "intro": {
      "en": "Find a balance between connection, autonomy and respect.",
      "ru": "Найдите баланс между контактом, свободой и уважением.",
      "es": "Encuentra equilibrio entre vínculo, autonomía y respeto."
    },
    "script": {
      "en": "I'm Sofia. A relationship does not ask you to disappear. We can care for another person and remain attentive to ourselves. Consider a simple interaction: what happened, what did you feel, and what did you need? These are different things. A boundary is a way to clarify what you are willing to do, not a tool to control somebody else. The questionnaire explores noticing and expressing boundaries. Afterwards try writing a respectful yes, no or request for time. You do not need to share it with anyone unless it feels safe.",
      "ru": "Я София. Отношения не требуют, чтобы вы исчезали в другом человеке. Мы можем заботиться о близком и при этом слышать себя. Вспомните обычное взаимодействие: что произошло, что вы почувствовали, чего вам хотелось? Это разные вещи. Граница помогает обозначить, на что вы готовы, а не управлять другим человеком. Опросник исследует способность замечать и выражать границы. Затем попробуйте сформулировать уважительное «да», «нет» или просьбу дать время. Не нужно делиться этой фразой, если это небезопасно или некомфортно.",
      "es": "Soy Sofía. Una relación no exige que desaparezcas en la otra persona. Podemos cuidar a alguien y escucharnos a la vez. Recuerda una interacción sencilla: ¿qué ocurrió, qué sentiste y qué necesitabas? Son cosas distintas. Un límite aclara lo que estás dispuesto a hacer, no sirve para controlar a otra persona. El cuestionario explora cómo notas y expresas tus límites. Después escribe un sí, un no o una petición de tiempo respetuosos. No necesitas compartirlos si no te resulta seguro."
    },
    "prompt": {
      "en": "Where do I need more room for my own choices?",
      "ru": "Где мне нужно больше пространства для собственного выбора?",
      "es": "¿Dónde necesito más espacio para elegir?"
    },
    "choices": [
      {
        "en": "Write a respectful yes",
        "ru": "Сформулировать уважительное «да»",
        "es": "Escribir un sí respetuoso"
      },
      {
        "en": "Write a respectful no",
        "ru": "Сформулировать уважительное «нет»",
        "es": "Escribir un no respetuoso"
      },
      {
        "en": "Ask for time",
        "ru": "Попросить время на решение",
        "es": "Pedir tiempo para decidir"
      }
    ]
  },
  {
    "id": "love",
    "coachId": "sofia",
    "testKey": "hh-love-affection",
    "title": {
      "en": "Love & intimacy",
      "ru": "Любовь и близость",
      "es": "Amor e intimidad"
    },
    "test": {
      "en": "Love & Affection",
      "ru": "Любовь и нежность",
      "es": "Amor y afecto"
    },
    "intro": {
      "en": "Reflect on giving and receiving warmth at your own pace.",
      "ru": "Исследуйте, как вы проявляете и принимаете тепло в своём темпе.",
      "es": "Reflexiona sobre dar y recibir cariño a tu ritmo."
    },
    "script": {
      "en": "I'm Sofia. Love can appear in ordinary moments: a kind word, a respectful gesture or simply being listened to. You do not need a partner to explore this theme. Notice the forms of warmth that feel welcome to you, and those that do not. Receiving care does not create a debt. Giving care does not require sacrificing your boundaries. The short reflection looks at expressing and receiving affection. Afterwards choose one gentle gesture of appreciation, including appreciation for yourself. There is no obligation to act or disclose anything.",
      "ru": "Я София. Любовь бывает заметна в обычных моментах: добром слове, уважительном жесте или возможности быть услышанным. Для исследования этой темы необязательно иметь партнёра. Заметьте, какие проявления тепла вам приятны, а какие нет. Принимать заботу не значит становиться должным. Заботиться не значит отказываться от своих границ. Короткая саморефлексия посвящена выражению и принятию нежности. Затем выберите один бережный жест признательности, в том числе по отношению к себе. Никаких обязательств действовать или открываться нет.",
      "es": "Soy Sofía. El amor aparece en momentos cotidianos: una palabra amable, un gesto respetuoso o sentir que alguien te escucha. No necesitas tener pareja para explorar este tema. Observa qué formas de cariño te resultan bienvenidas y cuáles no. Recibir cuidado no crea una deuda. Ofrecerlo no exige renunciar a tus límites. La reflexión explora expresar y recibir afecto. Después elige un gesto amable de aprecio, también hacia ti. No tienes obligación de actuar ni revelar nada."
    },
    "prompt": {
      "en": "What kind of closeness feels welcome to me?",
      "ru": "Какой близости мне хочется?",
      "es": "¿Qué tipo de cercanía deseo?"
    },
    "choices": [
      {
        "en": "Notice a caring gesture",
        "ru": "Заметить жест заботы",
        "es": "Notar un gesto de cuidado"
      },
      {
        "en": "Offer appreciation",
        "ru": "Проявить признательность",
        "es": "Expresar aprecio"
      },
      {
        "en": "Respect my own pace",
        "ru": "Уважать свой темп",
        "es": "Respetar mi ritmo"
      }
    ]
  },
  {
    "id": "money",
    "coachId": "alex",
    "testKey": "hh-money-pressure",
    "title": {
      "en": "Money & self-realization",
      "ru": "Деньги и самореализация",
      "es": "Dinero y autorrealización"
    },
    "test": {
      "en": "Money Pressure",
      "ru": "Давление денег",
      "es": "Presión económica"
    },
    "intro": {
      "en": "Separate financial pressure from personal worth and realistic options.",
      "ru": "Отделите финансовое давление от собственной ценности и реальных возможностей.",
      "es": "Distingue la presión económica de tu valor personal y tus opciones reales."
    },
    "script": {
      "en": "I'm Alex. Money and work can bring uncertainty, but income is not a measure of your worth. Start by distinguishing facts, assumptions and choices. What is actually happening? Which concern is within your influence, and which needs information or outside support? The reflection focuses on perceived money-related pressure, not your financial position or investment suitability. After the test select a small step that requires no financial commitment: clarify a priority, review a plan or identify information you need. A useful experiment is specific and realistic.",
      "ru": "Я Алекс. Деньги и работа могут приносить неопределённость, но доход — не мера вашей ценности. Начните с разделения фактов, предположений и вариантов. Что происходит на самом деле? На что вы можете повлиять, а где требуется информация или поддержка? Опросник исследует ощущаемое финансовое давление, а не ваше материальное положение или пригодность инвестиций. После теста выберите шаг без финансовых обязательств: уточнить приоритет, пересмотреть план или определить, какой информации не хватает. Хороший эксперимент конкретен и реалистичен.",
      "es": "Soy Alex. El dinero y el trabajo pueden traer incertidumbre, pero tus ingresos no determinan tu valor. Distingue hechos, suposiciones y opciones. ¿Qué ocurre realmente? ¿Qué puedes influir y dónde necesitas información o ayuda? La reflexión trata de la presión económica percibida, no de tu situación financiera ni de inversiones. Después elige un paso sin compromiso económico: aclarar una prioridad, revisar un plan o identificar información necesaria. Un experimento útil es concreto y realista."
    },
    "prompt": {
      "en": "What practical step supports my potential?",
      "ru": "Какой реальный шаг поможет раскрыть мой потенциал?",
      "es": "¿Qué paso práctico apoya mi potencial?"
    },
    "choices": [
      {
        "en": "Clarify one priority",
        "ru": "Уточнить один приоритет",
        "es": "Aclarar una prioridad"
      },
      {
        "en": "Review a realistic plan",
        "ru": "Посмотреть на реальный план",
        "es": "Revisar un plan realista"
      },
      {
        "en": "Identify one missing piece of information",
        "ru": "Определить, какой информации не хватает",
        "es": "Identificar información que falta"
      }
    ]
  },
  {
    "id": "meaning",
    "coachId": "merlin",
    "testKey": "hh-meaning-compass",
    "title": {
      "en": "Meaning & purpose",
      "ru": "Смысл и предназначение",
      "es": "Sentido y propósito"
    },
    "test": {
      "en": "Meaning Compass",
      "ru": "Компас смысла",
      "es": "Brújula del sentido"
    },
    "intro": {
      "en": "Discover what you want to give your time and attention to.",
      "ru": "Поймите, чему хотите отдавать своё время и внимание.",
      "es": "Descubre a qué quieres dedicar tu tiempo y atención."
    },
    "script": {
      "en": "I'm Merlin. A meaningful life need not have a single grand destination. Imagine a compass rather than a map that predicts the future. Recall a quiet moment when something felt worth doing, even if nobody noticed. Which value was present: curiosity, care, freedom, creativity or something else? The questionnaire invites you to reflect on your sense of direction. Its result cannot tell you your destiny. It can help you choose what to explore. Select a value you want to honour with an ordinary action today.",
      "ru": "Я Мерлин. Наполненная смыслом жизнь не обязана иметь одну великую цель. Представьте компас, а не карту, предсказывающую будущее. Вспомните спокойный момент, когда какое-то дело ощущалось стоящим, даже если никто его не заметил. Какая ценность была в нём: любопытство, забота, свобода, творчество или что-то ещё? Опросник предлагает исследовать ощущение направления. Его результат не определяет судьбу. Он может помочь выбрать, что исследовать дальше. Выберите ценность, которой сегодня дадите место в обычном поступке.",
      "es": "Soy Merlín. Una vida con sentido no necesita un único gran destino. Imagina una brújula, no un mapa que prediga el futuro. Recuerda un momento tranquilo en que algo merecía la pena, aunque nadie lo notara. ¿Qué valor estaba presente: curiosidad, cuidado, libertad, creatividad u otro? El cuestionario invita a reflexionar sobre tu orientación. El resultado no determina tu destino. Puede ayudarte a elegir qué explorar. Elige un valor que quieras honrar con una acción cotidiana."
    },
    "prompt": {
      "en": "What value do I want to make space for?",
      "ru": "Какой ценности я хочу дать больше места?",
      "es": "¿A qué valor quiero dar más espacio?"
    },
    "choices": [
      {
        "en": "Make time for something meaningful",
        "ru": "Выделить время для важного",
        "es": "Dedicar tiempo a algo significativo"
      },
      {
        "en": "Create something",
        "ru": "Создать что-то",
        "es": "Crear algo"
      },
      {
        "en": "Offer a kind action",
        "ru": "Сделать добрый поступок",
        "es": "Hacer un gesto amable"
      }
    ]
  },
  {
    "id": "integration",
    "coachId": "max",
    "testKey": "hh-monthly-profile",
    "title": {
      "en": "My life & my potential",
      "ru": "Моя целостная картина жизни",
      "es": "Mi vida y mi potencial"
    },
    "test": {
      "en": "Monthly Life Profile",
      "ru": "Профиль месяца",
      "es": "Perfil mensual de vida"
    },
    "intro": {
      "en": "Bring your insights together and choose a next step.",
      "ru": "Соедините открытия о себе и выберите следующий шаг.",
      "es": "Integra tus descubrimientos y elige un siguiente paso."
    },
    "script": {
      "en": "I'm Max. You have explored several different aspects of your life. There is no need to make them into a single grade. Look at what you actually recorded and choose what matters most to you. The monthly reflection gives a broader view of everyday life. Your two development wheels are separate self-ratings: where you are now and where you would like to be. Missing ratings can stay blank. Pick one area, one achievable action and a time to review it. You can revisit your discoveries whenever you wish. The goal is your own direction, not a perfect score.",
      "ru": "Я Макс. Вы исследовали разные стороны своей жизни. Не нужно превращать их в одну общую оценку. Посмотрите на то, что действительно записали, и выберите важное лично для вас. Профиль месяца даёт более широкий взгляд на повседневную жизнь. Два колеса развития — отдельные самооценки: где вы сейчас и где хотели бы быть. Неизмеренные области могут остаться пустыми. Выберите одну область, одно посильное действие и время для пересмотра. К своим открытиям можно возвращаться. Цель — ваше собственное направление, а не идеальный балл.",
      "es": "Soy Max. Has explorado distintos aspectos de tu vida. No necesitas convertirlos en una sola nota. Mira lo que registraste y elige lo que más te importa. El perfil mensual ofrece una visión más amplia de la vida cotidiana. Las dos ruedas de desarrollo son autoevaluaciones separadas: dónde estás y dónde quisieras estar. Puedes dejar sin medir algunas áreas. Elige un área, una acción posible y un momento para revisarla. Puedes volver a tus descubrimientos cuando quieras. La meta es tu propia dirección, no una puntuación perfecta."
    },
    "prompt": {
      "en": "What do I want to strengthen next?",
      "ru": "Что я хочу укрепить в себе дальше?",
      "es": "¿Qué quiero fortalecer a continuación?"
    },
    "choices": [
      {
        "en": "Choose one priority",
        "ru": "Выбрать один приоритет",
        "es": "Elegir una prioridad"
      },
      {
        "en": "Set a small next action",
        "ru": "Определить небольшой следующий шаг",
        "es": "Definir un pequeño paso"
      },
      {
        "en": "Schedule a personal review",
        "ru": "Назначить себе время для пересмотра",
        "es": "Reservar tiempo para una revisión personal"
      }
    ]
  }
].map((row,index)=>Object.freeze({...row,number:index+1})))
const languages=['en','ru','es']
export const discoveryLocale=locale=>languages.includes(locale)?locale:'en'
export const discoveryLesson=id=>typeof id==='string'?SELF_DISCOVERY_LESSONS.find(row=>row.id===id)||null:null
export function discoveryLessonHref(locale,id){
 const row=discoveryLesson(id)
 return row?'/'+discoveryLocale(locale)+'/app/daybook/self-discovery?theme='+row.id:null
}
export function discoveryPersonalSessionHref(locale,id){
 const row=discoveryLesson(id)
 return row?'/'+discoveryLocale(locale)+'/coaching/sessions?selfDiscoveryLesson='+row.id+'#coaching-intake':null
}
// Only reviewed, first-party course-specific video sources belong here. Never substitute a silent reaction loop.
// A missing entry shows the localized script and explicit unavailability, never a fake play button.
export const SELF_DISCOVERY_PRESENTATIONS=Object.freeze({})
export function discoveryPresentation(id,locale){
 const row=discoveryLesson(id),lang=discoveryLocale(locale)
 if(!row)return null
 const media=SELF_DISCOVERY_PRESENTATIONS[row.id]?.[lang]
 return typeof media==='string'&&media.startsWith('/videos/self-discovery/')&&/^[a-z0-9-]+\.mp4$/.test(media.slice('/videos/self-discovery/'.length))?media:null
}
export function discoveryTestProgress(freeEntries,verified){
 const eligible=new Set((Array.isArray(freeEntries)?freeEntries:[]).filter(e=>e.selectable===true&&e.free===true).map(e=>e.key))
 const saved=new Set((Array.isArray(verified)?verified:[]).map(r=>r.definitionKey))
 const done=SELF_DISCOVERY_LESSONS.filter(row=>eligible.has(row.testKey)&&saved.has(row.testKey)).map(row=>row.id)
 return {done,total:SELF_DISCOVERY_LESSONS.length}
}
