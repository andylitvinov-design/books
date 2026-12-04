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
    ],
    "measure": {
      "en": "Five current-state observations: difficulty, resources, tension, fatigue and daily impact. A snapshot, not a diagnosis.",
      "ru": "Пять наблюдений: трудность, ресурс, напряжение, усталость и влияние на повседневность. Снимок состояния, не диагноз.",
      "es": "Cinco observaciones: dificultad, recursos, tensión, cansancio e impacto cotidiano. No es diagnóstico."
    },
    "practiceGuide": {
      "en": "Notice one sensation or neutral object. Name a feeling if you wish. Identify a need and choose one gentle action.",
      "ru": "Заметьте ощущение или нейтральный предмет. По желанию назовите чувство. Определите потребность и одно бережное действие.",
      "es": "Nota una sensación u objeto neutro. Nombra una emoción si quieres. Identifica una necesidad y una acción amable."
    }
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
    ],
    "measure": {
      "en": "Recent recovery habits and resources; not a medical assessment of fatigue.",
      "ru": "Недавние привычки восстановления и ресурсы; не медицинская оценка усталости.",
      "es": "Hábitos y recursos recientes de recuperación; no evaluación médica de fatiga."
    },
    "practiceGuide": {
      "en": "Write three things that restore energy and three that drain it. Choose one resource to protect tomorrow and a realistic time.",
      "ru": "Запишите три источника энергии и три фактора истощения. Выберите один ресурс, который сохраните завтра, и подходящее время.",
      "es": "Anota tres fuentes de energía y tres cosas que la agotan. Elige un recurso para cuidar mañana y un momento realista."
    }
  },
  {
    "id": "personality",
    "coachId": "genie",
    "testKey": "ipip-big-five-50",
    "title": {
      "en": "Personality & identity",
      "ru": "Личность и индивидуальность",
      "es": "Personalidad e identidad"
    },
    "test": {
      "en": "Big Five Personality — IPIP 50 · EN",
      "ru": "Большая пятёрка — IPIP 50 · EN",
      "es": "Cinco grandes rasgos — IPIP 50 · EN"
    },
    "intro": {
      "en": "Explore who you are beyond expectations and familiar roles.",
      "ru": "Исследуйте себя за пределами ожиданий и привычных ролей.",
      "es": "Explora quién eres más allá de las expectativas y roles habituales."
    },
    "script": {
      "en": "I'm Genie. Think of your personality as a palette, not a single label. Big Five explores five broad trait dimensions: extraversion, agreeableness, conscientiousness, emotional stability and intellect/openness. Different qualities help in different contexts; none defines your worth. If you comfortably read English, use the 50-item IPIP questionnaire. Otherwise choose our separate reflection about social roles. They measure different things. Look for two strengths and one situation where a different response may help. You are more than your roles, and more than any test.",
      "ru": "Я Джинн. Представьте свою личность как палитру, а не ярлык. «Большая пятёрка» исследует экстраверсию, доброжелательность, добросовестность, эмоциональную устойчивость и интеллект/открытость. Разные качества полезны в разных обстоятельствах; ни одно не определяет вашу ценность. Если удобно читать по-английски, выберите IPIP из 50 вопросов. Иначе пройдите отдельную авторскую рефлексию о социальных ролях. Инструменты измеряют разные вещи. Найдите два сильных качества и ситуацию, в которой полезна другая реакция. Вы больше своих ролей и любого теста.",
      "es": "Soy Genie. Imagina tu personalidad como una paleta, no una etiqueta. Los cinco grandes rasgos exploran extraversión, amabilidad, responsabilidad, estabilidad emocional e intelecto/apertura. Las cualidades ayudan en distintos contextos; ninguna define tu valor. Si lees inglés con comodidad, elige el IPIP de 50 preguntas. Si no, elige la reflexión independiente sobre roles sociales. Miden cosas distintas. Identifica dos fortalezas y una situación donde otra respuesta pueda ayudarte. Eres más que tus roles y que cualquier test."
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
    ],
    "alternative": {
      "testKey": "hh-role-freedom",
      "test": {
        "en": "More Than My Roles",
        "ru": "Больше, чем мои роли",
        "es": "Más que mis roles"
      }
    },
    "measure": {
      "en": "IPIP: five separate descriptive trait scales, not types or clinical scores. The alternative explores social roles separately.",
      "ru": "IPIP: пять независимых описательных шкал личности, не типы и не клинические оценки. Альтернатива отдельно исследует социальные роли.",
      "es": "IPIP: cinco escalas descriptivas independientes, no tipos ni puntuaciones clínicas. La alternativa explora roles por separado."
    },
    "practiceGuide": {
      "en": "Name two qualities you recognise in yourself. For each, note where it helps and where another response could help. Choose one experiment.",
      "ru": "Назовите два качества. Для каждого отметьте, где оно помогает, а где полезна другая реакция. Выберите один эксперимент.",
      "es": "Nombra dos cualidades. Para cada una, identifica dónde ayuda y dónde sería útil otra respuesta. Elige un experimento."
    }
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
    ],
    "measure": {
      "en": "Noticing, expressing and respecting personal boundaries; original reflection, not an attachment diagnosis.",
      "ru": "Умение замечать, выражать и уважать границы; авторская рефлексия, не диагностика привязанности.",
      "es": "Notar, expresar y respetar límites; reflexión original, no diagnóstico de apego."
    },
    "practiceGuide": {
      "en": "Recall a safe everyday interaction. Separate what happened, what you felt and what you needed. Write a respectful yes, no or request for time.",
      "ru": "Вспомните безопасную ситуацию. Разделите событие, чувство и потребность. Запишите уважительное «да», «нет» или просьбу дать время.",
      "es": "Recuerda una interacción segura. Separa hechos, emociones y necesidades. Escribe un sí, un no o una petición de tiempo."
    }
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
    ],
    "measure": {
      "en": "Two facets: expressing warmth and receiving care. No partner rating or compatibility prediction.",
      "ru": "Две стороны: выражение тепла и принятие заботы. Без оценки партнёра и прогноза совместимости.",
      "es": "Dos facetas: expresar cariño y recibir cuidado. No evalúa a la pareja ni predice compatibilidad."
    },
    "practiceGuide": {
      "en": "Recall a caring gesture you gave and one you received. Notice what made each comfortable. Choose one way to express appreciation without expecting a response.",
      "ru": "Вспомните один жест заботы, который проявили, и один, который приняли. Что делало их комфортными? Выберите способ выразить признательность без ожидания ответа.",
      "es": "Recuerda un gesto de cuidado que diste y otro que recibiste. Nota qué los hizo cómodos. Elige cómo expresar aprecio sin esperar respuesta."
    }
  },
  {
    "id": "money",
    "coachId": "alex",
    "testKey": "cfpb-financial-wellbeing-5",
    "title": {
      "en": "Money & self-realization",
      "ru": "Деньги и самореализация",
      "es": "Dinero y autorrealización"
    },
    "test": {
      "en": "CFPB Financial Well-Being — 5 items · EN",
      "ru": "Финансовое благополучие CFPB — 5 вопросов · EN",
      "es": "Bienestar financiero CFPB — 5 ítems · EN"
    },
    "intro": {
      "en": "Separate financial pressure from personal worth and realistic options.",
      "ru": "Отделите финансовое давление от собственной ценности и реальных возможностей.",
      "es": "Distingue la presión económica de tu valor personal y tus opciones reales."
    },
    "script": {
      "en": "I'm Alex. Income does not determine your worth. Financial wellbeing reflects perceived security and freedom of everyday financial choices. CFPB uses five statements and two scoring details in the original English. If English is uncomfortable, choose the separate Money Pressure reflection. The two measures are not numerically equivalent; neither predicts wealth or investment results. Distinguish a real constraint, an assumption and an available action. Choose a step that requires no spending.",
      "ru": "Я Алекс. Доход не определяет вашу ценность. Финансовое благополучие отражает ощущение безопасности и свободы повседневных финансовых решений. CFPB содержит пять утверждений и два уточнения для расчёта на английском. Если английский неудобен, выберите отдельную рефлексию «Давление денег». Эти показатели неравнозначны и не предсказывают богатство или результаты инвестиций. Разделите реальное ограничение, предположение и доступное действие. Выберите шаг, не требующий расходов.",
      "es": "Soy Alex. Tus ingresos no determinan tu valor. El bienestar financiero refleja seguridad percibida y libertad de elección económica cotidiana. CFPB usa cinco afirmaciones y dos datos de cálculo en inglés original. Si el inglés te resulta incómodo, elige la reflexión independiente de presión económica. Las puntuaciones no son equivalentes y no predicen riqueza ni inversiones. Distingue una limitación real, una suposición y una acción posible. Elige un paso sin gastar dinero."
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
    ],
    "alternative": {
      "testKey": "hh-money-pressure",
      "test": {
        "en": "Money Pressure",
        "ru": "Давление денег",
        "es": "Presión económica"
      }
    },
    "measure": {
      "en": "CFPB measures perceived financial wellbeing, not wealth or investment suitability. Alternative: money pressure, a different measure.",
      "ru": "CFPB измеряет воспринимаемое финансовое благополучие, а не богатство или пригодность инвестиций. Альтернатива — денежное давление, отдельный показатель.",
      "es": "CFPB mide bienestar financiero percibido, no riqueza ni idoneidad de inversiones. Alternativa: presión económica, otra medida."
    },
    "practiceGuide": {
      "en": "Write a fact, an assumption and one available action about work or finances. Choose a step without financial commitment.",
      "ru": "Запишите факт, предположение и доступное действие в работе или финансах. Выберите шаг без финансовых обязательств.",
      "es": "Anota un hecho, una suposición y una acción posible sobre trabajo o dinero. Elige un paso sin compromiso económico."
    }
  },
  {
    "id": "meaning",
    "coachId": "merlin",
    "testKey": "hh-values-direction",
    "title": {
      "en": "Meaning & purpose",
      "ru": "Смысл и предназначение",
      "es": "Sentido y propósito"
    },
    "test": {
      "en": "Living My Values",
      "ru": "Жить в согласии с ценностями",
      "es": "Vivir según mis valores"
    },
    "intro": {
      "en": "Discover what you want to give your time and attention to.",
      "ru": "Поймите, чему хотите отдавать своё время и внимание.",
      "es": "Descubre a qué quieres dedicar tu tiempo y atención."
    },
    "script": {
      "en": "I'm Merlin. Meaning need not be a destiny someone else prescribes. A value is a quality you bring to life; a goal is a particular outcome. Imagine a compass: you can maintain a direction even when plans change. Our original reflection asks whether recent choices express what matters to you, whether obligations conflict with your values, and whether goals can be revised. It is not a validated measure of purpose. Name three values, recall one action that expressed a value, and choose a small action for tomorrow.",
      "ru": "Я Мерлин. Смысл не обязан быть судьбой, предписанной кем-то другим. Ценность — качество, которое вы привносите в жизнь; цель — конкретный результат. Представьте компас: направление можно сохранять, даже когда планы меняются. Наш авторский опросник исследует соответствие недавних решений важному для вас, противоречия между обязательствами и ценностями, способность пересматривать цели. Это не валидированная шкала предназначения. Назовите три ценности, вспомните один соответствующий им поступок и выберите небольшой шаг на завтра.",
      "es": "Soy Merlín. El sentido no es un destino impuesto. Un valor es una cualidad que aportas a la vida; una meta es un resultado concreto. Imagina una brújula: puedes mantener una dirección cuando cambien tus planes. Nuestra reflexión original explora si tus decisiones recientes expresan lo que importa, si las obligaciones chocan con tus valores y si puedes revisar tus metas. No es una escala validada de propósito. Nombra tres valores, recuerda una acción coherente con uno y elige un pequeño paso para mañana."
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
    ],
    "alternative": {
      "testKey": "hh-meaning-compass",
      "test": {
        "en": "Meaning Compass",
        "ru": "Компас смысла",
        "es": "Brújula del sentido"
      }
    },
    "measure": {
      "en": "Alignment of recent choices with personal values. Original reflection, not a validated values inventory.",
      "ru": "Соответствие недавних решений своим ценностям. Авторская рефлексия, не валидированный профиль ценностей.",
      "es": "Coherencia de decisiones recientes con los valores. Reflexión original, no inventario validado."
    },
    "practiceGuide": {
      "en": "Name three values in your own words. Recall a corresponding action. Notice one conflicting demand and choose a small next action.",
      "ru": "Назовите три ценности своими словами. Вспомните соответствующий им поступок. Заметьте противоречащую им нагрузку и выберите небольшой шаг.",
      "es": "Nombra tres valores con tus palabras. Recuerda una acción coherente. Identifica una exigencia en conflicto y elige un pequeño paso."
    }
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
    ],
    "measure": {
      "en": "Monthly Life Profile: everyday life and resources. The two wheels are separate self-ratings, not calculated from unrelated scores.",
      "ru": "Профиль месяца: повседневная жизнь и ресурсы. Два колеса — отдельные самооценки, не расчёт из несопоставимых тестов.",
      "es": "Perfil mensual: vida cotidiana y recursos. Las dos ruedas son autoevaluaciones separadas, no cálculos con resultados distintos."
    },
    "practiceGuide": {
      "en": "Review saved results by instrument. Fill in current and desired ratings where you wish. Choose one priority, one action and a review date.",
      "ru": "Просмотрите результаты отдельно по инструментам. По желанию заполните текущие и желаемые оценки. Выберите приоритет, действие и дату пересмотра.",
      "es": "Revisa los resultados por instrumento. Completa valoraciones actuales y deseadas si quieres. Elige prioridad, acción y fecha de revisión."
    }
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
// One eligible verified instrument per topic; alternatives do not share a scoring scale.
export function discoveryLessonTestKeys(lesson){
 return lesson?[lesson.testKey,lesson.alternative?.testKey].filter(Boolean):[]
}
export function discoveryTestProgress(freeEntries,verified){
 const eligible=new Set((Array.isArray(freeEntries)?freeEntries:[]).filter(e=>e.selectable===true&&e.free===true).map(e=>e.key))
 const saved=new Set((Array.isArray(verified)?verified:[]).map(r=>r.definitionKey))
 const done=SELF_DISCOVERY_LESSONS.filter(row=>discoveryLessonTestKeys(row).some(key=>eligible.has(key)&&saved.has(key))).map(row=>row.id)
 return {done,total:SELF_DISCOVERY_LESSONS.length}
}
