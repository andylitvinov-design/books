// Owner-approved My Goal v2.0, 2026-12-01.
// Source: https://docs.google.com/document/d/1-sr3n8YD4EABY11VEjKtpHVgGVYiymukYzneeOF_-jk
// Immutable v2 IDs: never reinterpret legacy sessions, journal entries or progress.
import {GOAL_V2_TOPIC_IDS} from './goal-entry-link.mjs'
export const MY_GOAL_V2_VERSION='my-goal-v2-20261201';
const rows=[
  [
    "Vision & Clarity|Видение и ясность|Visión y claridad",
    "Explore your goal, motivation and new perspectives|Исследуйте цель, мотивацию и перспективы|Explora tu meta, motivación y perspectivas",
    "A meaningful goal and a starting point|Осмысленная цель и точка отсчёта|Una meta significativa y un punto de partida",
    "Awakening|Пробуждение|Despertar",
    "🎯",
    [
      [
        "goal",
        "Desired outcome|Желаемый результат|Resultado deseado",
        "What would you like to change, and what would a meaningful outcome look like?|Что вы хотите изменить и как выглядит значимый для вас результат?|¿Qué quieres cambiar y cómo sería un resultado significativo?"
      ],
      [
        "meaning",
        "Motivation and perspectives|Мотивация и перспективы|Motivación y perspectivas",
        "Why does this matter to you, and what possibilities are opening?|Почему это важно для вас и какие возможности открываются?|¿Por qué te importa y qué posibilidades se abren?"
      ],
      [
        "external",
        "External starting point|Внешняя точка отсчёта|Punto de partida externo",
        "What observable results or facts describe your starting point?|Какие наблюдаемые факты или результаты описывают вашу исходную точку?|¿Qué hechos o resultados observables describen tu punto de partida?"
      ],
      [
        "inner",
        "Inner starting point|Внутренняя точка отсчёта|Punto de partida interno",
        "How do you currently experience your ability to make changes?|Как вы сейчас ощущаете свою способность создавать изменения?|¿Cómo percibes ahora tu capacidad de generar cambios?"
      ],
      [
        "next",
        "First action|Первое действие|Primera acción",
        "What small action would help you explore this direction?|Какое небольшое действие поможет исследовать это направление?|¿Qué pequeña acción te ayudaría a explorar esta dirección?"
      ]
    ],
    [
      [
        "Explore directions|Карта перспектив|Mapa de perspectivas",
        "Where would you most like a change?|Где вам важнее всего перемены?|¿Dónde deseas más un cambio?",
        "Health and well-being|Здоровье и благополучие|Salud y bienestar",
        "Relationships|Отношения|Relaciones",
        "Work or finances|Работа или финансы|Trabajo o finanzas",
        "Creative or personal growth|Творчество или развитие|Creatividad o crecimiento",
        "Another direction|Другое направление|Otra dirección"
      ],
      [
        "Meaningful goal|Осмысленная цель|Meta significativa",
        "What matters most about your goal?|Что особенно важно в вашей цели?|¿Qué importa más en tu meta?",
        "Freedom and choice|Свобода и выбор|Libertad y elección",
        "Stability|Устойчивость|Estabilidad",
        "Connection|Связь с людьми|Conexión",
        "Creation and growth|Созидание и рост|Creación y crecimiento",
        "Still exploring|Пока исследую|Aún lo estoy explorando"
      ],
      [
        "Two starting points|Две точки отсчёта|Dos puntos de partida",
        "@baseline"
      ]
    ]
  ],
  [
    "Resources & First Steps|Ресурсы и первые шаги|Recursos y primeros pasos",
    "Use what you already have to begin changing your life|Используйте доступные ресурсы и начните действовать|Utiliza tus recursos actuales para empezar a actuar",
    "A resource map and a real first step|Карта опор и реальный первый шаг|Un mapa de recursos y un primer paso real",
    "Awakening|Пробуждение|Despertar",
    "🌿",
    [
      [
        "experience",
        "Recent experience|Недавний опыт|Experiencia reciente",
        "What have you actually tried so far, and what did you notice?|Что вы уже попробовали и что заметили?|¿Qué has probado ya y qué has observado?"
      ],
      [
        "resources",
        "Available resources|Доступные ресурсы|Recursos disponibles",
        "Which abilities, time, tools or support do you already have?|Какие способности, время, инструменты или поддержка уже доступны вам?|¿Qué habilidades, tiempo, herramientas o apoyo tienes ya?"
      ],
      [
        "choice",
        "Useful resource|Полезная опора|Recurso útil",
        "Which available resource could help most with your next step?|Какая доступная опора поможет вам сделать следующий шаг?|¿Qué recurso disponible podría ayudarte más en tu siguiente paso?"
      ],
      [
        "action",
        "Practical action|Практическое действие|Acción práctica",
        "What specific change can you try in the next day or two?|Какое конкретное изменение вы можете попробовать в ближайшие день-два?|¿Qué cambio concreto puedes probar en los próximos días?"
      ],
      [
        "review",
        "Review criteria|Критерий проверки|Criterio de revisión",
        "What will tell you whether the action helped, and when will you review it?|Как вы поймёте, помогло ли действие, и когда проверите результат?|¿Cómo sabrás si ayudó y cuándo revisarás el resultado?"
      ]
    ],
    [
      [
        "Resource inventory|Инвентаризация ресурсов|Inventario de recursos",
        "What is available today?|Что доступно уже сегодня?|¿Qué tienes disponible hoy?",
        "Skills and experience|Навыки и опыт|Habilidades y experiencia",
        "Time or tools|Время или инструменты|Tiempo o herramientas",
        "Existing support|Имеющаяся поддержка|Apoyo existente",
        "A small reserve of energy|Небольшой запас сил|Una pequeña reserva de energía",
        "Still looking|Пока ищу|Aún estoy buscando"
      ],
      [
        "Choose an early action|Выбрать раннее действие|Elegir una acción temprana",
        "Which type of action feels realistic?|Какой тип действия реалистичен?|¿Qué tipo de acción parece realista?",
        "Try one small task|Попробовать небольшую задачу|Probar una tarea pequeña",
        "Ask for existing support|Попросить доступную поддержку|Pedir apoyo disponible",
        "Make time for practice|Выделить время на практику|Reservar tiempo para practicar",
        "Gather information|Собрать информацию|Recopilar información",
        "Pause and prepare|Сделать паузу и подготовиться|Pausar y preparar"
      ],
      [
        "Check what happens|Проверить результат|Comprobar el resultado",
        "What will you observe?|Что вы будете наблюдать?|¿Qué observarás?",
        "An action completed|Выполненное действие|Acción realizada",
        "A change in a measurable result|Изменение показателя|Cambio en un resultado medible",
        "How the effort feels|Ощущение от усилий|Cómo se siente el esfuerzo",
        "Whether more support is needed|Нужна ли дополнительная опора|Si hace falta más apoyo"
      ]
    ]
  ],
  [
    "Beyond Inner Blocks|За пределами внутренних блоков|Más allá de los bloqueos internos",
    "Notice recurring patterns and explore safer alternatives|Заметьте повторяющиеся сценарии и найдите бережные альтернативы|Reconoce patrones y explora alternativas cuidadosas",
    "A realistic alternative to an old pattern|Реалистичная альтернатива прежнему сценарию|Una alternativa realista a un patrón anterior",
    "Transformation|Трансформация|Transformación",
    "🛡️",
    [
      [
        "event",
        "Observed obstacle|Наблюдаемое препятствие|Obstáculo observado",
        "In a recent attempt, what actually got in the way?|Что действительно помешало вам в недавней попытке?|¿Qué se interpuso realmente en un intento reciente?"
      ],
      [
        "pattern",
        "Pattern or belief|Сценарий или установка|Patrón o creencia",
        "If you are comfortable exploring it, what thought or repeated response did you notice?|Если вам комфортно это исследовать, какую мысль или повторяющуюся реакцию вы заметили?|Si te resulta cómodo explorarlo, ¿qué pensamiento o reacción repetida notaste?"
      ],
      [
        "limits",
        "Facts and limits|Факты и ограничения|Hechos y límites",
        "Which parts are external constraints, and which responses might be within your influence?|Что относится к внешним ограничениям, а на какие реакции вы можете повлиять?|¿Qué son límites externos y qué respuestas podrían estar bajo tu influencia?"
      ],
      [
        "alternative",
        "Alternative response|Альтернативная реакция|Respuesta alternativa",
        "What kinder, realistic response might you choose instead, if you wish?|Какую более бережную и реалистичную реакцию вы могли бы выбрать, если хотите?|¿Qué respuesta más amable y realista podrías elegir, si quieres?"
      ],
      [
        "safety",
        "Safe experiment|Безопасная проба|Prueba segura",
        "What small experiment or stopping rule would respect your limits?|Какая небольшая проба или условие остановки будет уважать ваши границы?|¿Qué pequeña prueba o condición de parada respetaría tus límites?"
      ]
    ],
    [
      [
        "Notice the pattern|Заметить сценарий|Reconocer el patrón",
        "Which response have you noticed, if any?|Какую реакцию вы замечали, если замечали?|¿Qué respuesta has notado, si alguna?",
        "Avoiding a task|Избегание задачи|Evitar una tarea",
        "Perfectionism|Перфекционизм|Perfeccionismo",
        "A rigid expectation|Жёсткое ожидание|Expectativa rígida",
        "An external obstacle|Внешнее препятствие|Obstáculo externo",
        "Prefer not to explore|Предпочитаю не исследовать|Prefiero no explorar"
      ],
      [
        "Reframe with choice|Новый взгляд и выбор|Replantear con elección",
        "Which alternative might be kinder and realistic?|Какая альтернатива может быть бережной и реалистичной?|¿Qué alternativa podría ser amable y realista?",
        "A smaller step|Меньший шаг|Un paso más pequeño",
        "A flexible expectation|Гибкое ожидание|Una expectativa flexible",
        "Ask for help|Попросить помощи|Pedir ayuda",
        "Respect my limit|Уважать свои границы|Respetar mi límite"
      ],
      [
        "Safe next response|Безопасная реакция|Respuesta segura",
        "What will you do if the obstacle returns?|Что вы сделаете, если препятствие повторится?|¿Qué harás si vuelve el obstáculo?",
        "Pause and notice|Остановиться и заметить|Pausar y observar",
        "Try a smaller action|Попробовать меньший шаг|Probar una acción menor",
        "Seek trusted support|Обратиться за надёжной поддержкой|Buscar apoyo de confianza",
        "Stop the exercise|Остановить упражнение|Detener el ejercicio"
      ]
    ]
  ],
  [
    "Strategy & Transformation|Стратегия и трансформация|Estrategia y transformación",
    "Build a concrete plan for changes that lead to results|Составьте конкретный план изменений для результата|Construye un plan concreto de cambios que lleven a resultados",
    "A practical strategy with review criteria|Практическая стратегия с критериями проверки|Una estrategia práctica con criterios de revisión",
    "Transformation|Трансформация|Transformación",
    "📋",
    [
      [
        "evidence",
        "Evidence from action|Опыт действий|Evidencia de la acción",
        "What has the experience of your first actions taught you?|Чему вас научил опыт первых действий?|¿Qué te enseñó la experiencia de tus primeras acciones?"
      ],
      [
        "change",
        "Priority change|Приоритетное изменение|Cambio prioritario",
        "Which specific change in your actions or routine would make the most difference?|Какое конкретное изменение действий или распорядка будет наиболее полезным?|¿Qué cambio concreto de acciones o rutina marcaría la mayor diferencia?"
      ],
      [
        "plan",
        "Action plan|План действий|Plan de acción",
        "What sequence of manageable actions and dates makes sense to you?|Какая последовательность посильных действий и сроков вам подходит?|¿Qué secuencia de acciones y fechas manejables te conviene?"
      ],
      [
        "fallback",
        "Fallback strategy|Запасная стратегия|Estrategia alternativa",
        "What will you adjust if your circumstances or capacity change?|Что вы скорректируете, если изменятся обстоятельства или возможности?|¿Qué ajustarás si cambian tus circunstancias o capacidad?"
      ],
      [
        "measure",
        "Result and review|Результат и проверка|Resultado y revisión",
        "What result will you check, and what is your next action?|Какой результат вы проверите и каков ваш следующий шаг?|¿Qué resultado comprobarás y cuál es tu siguiente acción?"
      ]
    ],
    [
      [
        "Choose a priority|Выбрать приоритет|Elegir una prioridad",
        "Which change is most useful now?|Какое изменение сейчас полезнее всего?|¿Qué cambio es más útil ahora?",
        "Simplify a routine|Упростить распорядок|Simplificar una rutina",
        "Practice a new skill|Освоить навык|Practicar una habilidad",
        "Change an existing action|Изменить привычное действие|Cambiar una acción existente",
        "Create a concrete deliverable|Создать конкретный результат|Crear un resultado concreto"
      ],
      [
        "Map a plan|Наметить план|Trazar un plan",
        "What horizon makes sense for your next milestone?|Какой срок подходит для ближайшей вехи?|¿Qué plazo conviene para tu próximo hito?",
        "Today or tomorrow|Сегодня или завтра|Hoy o mañana",
        "One week|Неделя|Una semana",
        "One month|Месяц|Un mes",
        "A different realistic horizon|Другой реалистичный срок|Otro plazo realista"
      ],
      [
        "Build a fallback|Создать запасной вариант|Crear una alternativa",
        "What will you do if your plan becomes unrealistic?|Что сделаете, если план станет нереалистичным?|¿Qué harás si el plan deja de ser realista?",
        "Reduce the scope|Уменьшить объём|Reducir el alcance",
        "Change the sequence|Изменить порядок|Cambiar la secuencia",
        "Seek support|Найти поддержку|Buscar apoyo",
        "Pause and review|Остановиться и пересмотреть|Pausar y revisar"
      ]
    ]
  ],
  [
    "Personal Power & Purpose|Личная сила и предназначение|Poder personal y propósito",
    "Discover deeper talents, values and inner potential|Раскройте глубинные таланты, ценности и внутренний потенциал|Descubre talentos, valores y potencial interior",
    "A personal strength expressed in action|Личная сила, воплощённая в действии|Una fortaleza personal expresada en acción",
    "Empowerment|Раскрытие силы|Empoderamiento",
    "🔥",
    [
      [
        "strength",
        "Latent strengths|Глубинные способности|Fortalezas latentes",
        "When have you felt most alive or capable, and what strength was present?|Когда вы чувствовали себя особенно живым или способным и какая сила проявлялась?|¿Cuándo te has sentido más vital o capaz y qué fortaleza apareció?"
      ],
      [
        "talent",
        "Talent and potential|Талант и потенциал|Talento y potencial",
        "Which talent or quality have you not fully expressed yet?|Какой талант или качество вы пока не раскрыли полностью?|¿Qué talento o cualidad aún no has expresado del todo?"
      ],
      [
        "values",
        "Values and meaning|Ценности и смысл|Valores y sentido",
        "Which values or meaningful direction would you like to express through this goal?|Какие ценности или значимое направление вы хотите выразить через эту цель?|¿Qué valores o dirección significativa quieres expresar mediante esta meta?"
      ],
      [
        "application",
        "Expression of potential|Выражение потенциала|Expresión del potencial",
        "What small real-world action could express that strength?|Какое небольшое реальное действие позволит проявить эту силу?|¿Qué pequeña acción real podría expresar esa fortaleza?"
      ],
      [
        "review",
        "Personal reflection|Личный итог|Reflexión personal",
        "What would you like to notice and review after trying it?|Что вы хотите заметить и оценить после пробы?|¿Qué quieres observar y revisar después de probarlo?"
      ]
    ],
    [
      [
        "Find your strengths|Найти свою силу|Descubrir fortalezas",
        "Which quality would you like to develop or express?|Какое качество хотите развить или проявить?|¿Qué cualidad quieres desarrollar o expresar?",
        "Creativity|Творчество|Creatividad",
        "Courage|Смелость|Valentía",
        "Care and empathy|Забота и эмпатия|Cuidado y empatía",
        "Discernment|Различение и ясность|Discernimiento",
        "Another personal strength|Другая личная сила|Otra fortaleza personal"
      ],
      [
        "Values compass|Компас ценностей|Brújula de valores",
        "Which value matters in this direction?|Какая ценность важна в этом направлении?|¿Qué valor importa en esta dirección?",
        "Authenticity|Подлинность|Autenticidad",
        "Contribution|Вклад|Contribución",
        "Connection|Связь|Conexión",
        "Freedom|Свобода|Libertad",
        "Still exploring|Пока исследую|Aún lo exploro"
      ],
      [
        "Express your potential|Проявить потенциал|Expresar tu potencial",
        "Where could you try expressing this quality?|Где можно попробовать проявить это качество?|¿Dónde podrías probar expresar esta cualidad?",
        "In a conversation|В разговоре|En una conversación",
        "In a creative task|В творческой задаче|En una tarea creativa",
        "In daily care or work|В ежедневной заботе или работе|En el cuidado diario o trabajo",
        "In a new small project|В небольшом новом проекте|En un pequeño proyecto nuevo"
      ]
    ]
  ],
  [
    "Expansion & Scaling|Расширение и масштабирование|Expansión y escalamiento",
    "Bring in additional people, tools and opportunities|Привлеките дополнительные ресурсы, людей и возможности|Incorpora personas, herramientas y oportunidades adicionales",
    "A sustainable expansion experiment|Посильный эксперимент расширения|Un experimento de expansión sostenible",
    "Empowerment|Раскрытие силы|Empoderamiento",
    "🧭",
    [
      [
        "foundation",
        "Working foundation|Рабочая основа|Base que funciona",
        "What is already working, and what should remain stable before expansion?|Что уже работает и что следует укрепить перед расширением?|¿Qué funciona ya y qué debe mantenerse estable antes de expandir?"
      ],
      [
        "additional",
        "Additional external resources|Дополнительные внешние ресурсы|Recursos externos adicionales",
        "Which additional people, tools or opportunities could support you?|Какие дополнительные люди, инструменты или возможности могли бы поддержать вас?|¿Qué personas, herramientas u oportunidades adicionales podrían apoyarte?"
      ],
      [
        "tradeoff",
        "Capacity and limits|Возможности и границы|Capacidad y límites",
        "What cost, effort, boundary or risk would you consider before expanding?|Какие затраты, усилия, границы или риски учтёте перед расширением?|¿Qué coste, esfuerzo, límite o riesgo considerarías antes de expandirte?"
      ],
      [
        "experiment",
        "Expansion experiment|Эксперимент расширения|Experimento de expansión",
        "What small reversible way of involving new resources could you try?|Какой небольшой обратимый способ привлечения новых ресурсов можно попробовать?|¿Qué manera pequeña y reversible de incorporar recursos podrías probar?"
      ],
      [
        "review",
        "Decision and review|Решение и проверка|Decisión y revisión",
        "How will you decide whether to expand, consolidate or stop?|Как вы решите, стоит ли расширяться, укреплять основу или остановиться?|¿Cómo decidirás si ampliar, consolidar o detenerte?"
      ]
    ],
    [
      [
        "Check readiness|Проверить готовность|Comprobar preparación",
        "How ready is your current foundation?|Насколько готова текущая основа?|¿Qué tan preparada está tu base actual?",
        "Working steadily|Работает устойчиво|Funciona de forma estable",
        "Needs consolidation|Нужно укрепление|Necesita consolidación",
        "Needs more evidence|Нужны дополнительные факты|Necesita más evidencia",
        "Not ready to expand|Пока не готов к расширению|Aún no está lista para expandir"
      ],
      [
        "Map new resources|Карта новых ресурсов|Mapa de nuevos recursos",
        "What additional support might help?|Какая дополнительная поддержка может помочь?|¿Qué apoyo adicional podría ayudar?",
        "A collaborator or mentor|Партнёр или наставник|Colaborador o mentor",
        "A new tool or skill|Инструмент или навык|Herramienta o habilidad",
        "A new environment|Новая среда|Un entorno nuevo",
        "Professional support|Профессиональная поддержка|Apoyo profesional",
        "No expansion now|Пока не расширяться|No ampliar ahora"
      ],
      [
        "Test expansion|Проверить расширение|Probar la expansión",
        "Which small test feels sustainable?|Какая небольшая проба посильна?|¿Qué pequeña prueba parece sostenible?",
        "Ask one question|Задать один вопрос|Hacer una pregunta",
        "Try a tool|Опробовать инструмент|Probar una herramienta",
        "Explore one opportunity|Исследовать одну возможность|Explorar una oportunidad",
        "Consolidate first|Сначала укрепить основу|Consolidar primero"
      ]
    ]
  ],
  [
    "Uniqueness & Self-Realization|Уникальность и самореализация|Singularidad y autorrealización",
    "Express your credo and style in a tangible result|Воплотите своё кредо и стиль в конкретном результате|Expresa tu credo y estilo en un resultado concreto",
    "A personal expression or completed deliverable|Личное выражение или завершённый результат|Una expresión personal o un resultado terminado",
    "Self-Realization|Самореализация|Autorrealización",
    "💎",
    [
      [
        "credo",
        "Personal credo|Личное кредо|Credo personal",
        "What principle or credo would you like to express in your own words?|Какой принцип или кредо вы хотите выразить своими словами?|¿Qué principio o credo quieres expresar con tus propias palabras?"
      ],
      [
        "style",
        "Unique style|Уникальный стиль|Estilo singular",
        "How would your personal style or contribution appear in this goal?|Как ваш личный стиль или вклад может проявиться в этой цели?|¿Cómo podría aparecer tu estilo o contribución personal en esta meta?"
      ],
      [
        "deliverable",
        "Concrete expression|Конкретное воплощение|Expresión concreta",
        "What tangible outcome, practice, service or creation would fit your goal?|Какой конкретный результат, практика, услуга или творение соответствует вашей цели?|¿Qué resultado tangible, práctica, servicio o creación encaja con tu meta?"
      ],
      [
        "finish",
        "Definition of done|Критерий завершения|Criterio de finalización",
        "What would count as finishing this outcome, and what remains to be done?|Что будет означать завершение результата и что ещё предстоит сделать?|¿Qué contará como finalizar este resultado y qué queda por hacer?"
      ],
      [
        "next",
        "Completion action|Действие к завершению|Acción de finalización",
        "Which concrete next step will help bring it to completion?|Какой конкретный следующий шаг поможет довести его до завершения?|¿Qué siguiente paso concreto ayudará a terminarlo?"
      ]
    ],
    [
      [
        "My credo|Моё кредо|Mi credo",
        "Which principle would you like to express?|Какой принцип вы хотите выразить?|¿Qué principio quieres expresar?",
        "I create with care|Я создаю с заботой|Creo con cuidado",
        "I act with integrity|Я действую честно|Actúo con integridad",
        "I choose my own path|Я выбираю свой путь|Elijo mi propio camino",
        "My own words|Мои собственные слова|Mis propias palabras"
      ],
      [
        "Give it form|Придать форму|Darle forma",
        "What form fits your goal?|Какая форма подходит вашей цели?|¿Qué forma encaja con tu meta?",
        "A personal practice|Личная практика|Una práctica personal",
        "A conversation or agreement|Разговор или договорённость|Conversación o acuerdo",
        "A creative artifact|Творческий результат|Una creación",
        "A service or product|Услуга или продукт|Servicio o producto",
        "Another tangible result|Другой конкретный результат|Otro resultado tangible"
      ],
      [
        "Finish one thing|Завершить одно дело|Terminar una cosa",
        "What would help you finish?|Что поможет завершить дело?|¿Qué te ayudaría a terminar?",
        "Define done|Определить критерий готовности|Definir lo terminado",
        "Make a small version|Создать небольшую версию|Crear una versión pequeña",
        "Seek feedback|Получить обратную связь|Buscar comentarios",
        "Set a realistic deadline|Выбрать реалистичный срок|Fijar un plazo realista"
      ]
    ]
  ],
  [
    "New Horizons & Acceleration|Новые горизонты и ускорение|Nuevos horizontes y aceleración",
    "Review both kinds of progress and choose a new horizon|Оцените оба вида прогресса и выберите новый горизонт|Revisa ambos tipos de progreso y elige un nuevo horizonte",
    "A reviewed outcome and next growth cycle|Оценённый результат и новый цикл роста|Un resultado revisado y un nuevo ciclo de crecimiento",
    "Self-Realization|Самореализация|Autorrealización",
    "🚀",
    [
      [
        "external",
        "External outcome|Внешний результат|Resultado externo",
        "Compared with your starting point, what observable result has changed, and what is unfinished?|По сравнению с исходной точкой, какой наблюдаемый результат изменился и что не завершено?|Comparado con tu punto de partida, ¿qué resultado observable cambió y qué falta?"
      ],
      [
        "inner",
        "Inner transformation|Внутренняя трансформация|Transformación interior",
        "Compared with your starting point, how has your ability to make changes developed, if at all?|По сравнению с исходной точкой, как изменилась ваша способность создавать изменения, если изменилась?|Comparado con tu punto de partida, ¿cómo ha cambiado tu capacidad de generar cambios, si ha cambiado?"
      ],
      [
        "learning",
        "Learning and creativity|Опыт и креативность|Aprendizaje y creatividad",
        "What did you learn, and what new creative possibilities do you notice?|Чему вы научились и какие новые творческие возможности замечаете?|¿Qué aprendiste y qué nuevas posibilidades creativas ves?"
      ],
      [
        "horizon",
        "Next horizon|Новый горизонт|Próximo horizonte",
        "Would you like to continue, refine, complete or choose a new goal, and why?|Хотите ли вы продолжить, уточнить, завершить или выбрать новую цель и почему?|¿Quieres continuar, ajustar, concluir o elegir una nueva meta, y por qué?"
      ],
      [
        "pace",
        "Sustainable next action|Устойчивый следующий шаг|Siguiente acción sostenible",
        "What next action and pace would help you move forward without overload?|Какой следующий шаг и темп помогут двигаться без перегрузки?|¿Qué acción y ritmo te ayudarían a avanzar sin sobrecarga?"
      ]
    ],
    [
      [
        "Review both dimensions|Оценить две линии|Revisar ambas dimensiones",
        "@baseline"
      ],
      [
        "Harvest and create|Собрать опыт и создавать|Recoger y crear",
        "What would you like to carry forward?|Что вы хотите перенести в новый этап?|¿Qué quieres llevar a la siguiente etapa?",
        "A useful action|Полезное действие|Una acción útil",
        "A new quality or strength|Новое качество или сила|Una nueva cualidad o fortaleza",
        "A creative possibility|Творческая возможность|Una posibilidad creativa",
        "An important lesson|Важный урок|Un aprendizaje importante",
        "Time to reflect|Время на осмысление|Tiempo para reflexionar"
      ],
      [
        "Choose the next horizon|Выбрать новый горизонт|Elegir el siguiente horizonte",
        "What is your next choice?|Каков ваш следующий выбор?|¿Cuál es tu siguiente elección?",
        "Continue at a sustainable pace|Продолжить в устойчивом темпе|Continuar a ritmo sostenible",
        "Refine or expand the goal|Уточнить или расширить цель|Ajustar o ampliar la meta",
        "Choose a new goal|Выбрать новую цель|Elegir una nueva meta",
        "Conclude or pause|Завершить или сделать паузу|Concluir o pausar"
      ]
    ]
  ]
];
const langs=['en','ru','es'];
const tr=s=>Object.freeze(Object.fromEntries(langs.map((lang,i)=>[lang,s.split('|')[i]])));
const langOf=l=>langs.includes(l)?l:'en';
const stageIds=['situation','method','insight','support','integration'];
const starts=[2,5,9,13,17],ends=[5,9,13,17,20];
export const GOAL_V2_GROUP=Object.freeze({id:'goal_v2',title:tr('My Goal — From Vision to Self-Realization|Моя цель — от видения к самореализации|Mi meta — de la visión a la autorrealización'),sessions:Object.freeze(rows.map((r,i)=>Object.freeze({id:GOAL_V2_TOPIC_IDS[i],programId:'goal_v2',number:i+1,title:tr(r[0]),description:tr(r[1]),outcome:tr(r[2]),phase:tr(r[3]),icon:r[4]})))});
export const goalV2TopicById=id=>GOAL_V2_GROUP.sessions.find(s=>s.id===id)||null;
export function goalV2Blueprint(id,locale='en'){
 const topic=goalV2TopicById(id);if(!topic)return null;
 const l=langOf(locale),r=rows[topic.number-1];
 const checkpoints=r[5].map(([key,label,question],i)=>({id:'g2_'+topic.number+'_'+key,label:tr(label)[l],question:tr(question)[l],kind:'text',progressStage:stageIds[i]}));
 return {id,durationSeconds:1200,mode:'coaching',checkpoints,stages:[{id:'contact',label:tr('Contact and consent|Контакт и согласие|Contacto y consentimiento')[l],fields:[],start:0,end:2},...checkpoints.map((f,i)=>({id:stageIds[i],label:f.label,fields:[f.id],start:starts[i],end:ends[i]}))]};
}
export function goalV2Guidance(id){
 const topic=goalV2TopicById(id);if(!topic)return '';
 const focus=[
 'Explore meaning, directions and observable external and inner starting points separately.',
 'Use currently available resources, not hypothetical future support; review any actual earlier actions.',
 'Distinguish observations from assumptions and external constraints. Ask permission; no trauma excavation, diagnosis or invented unconscious causes. Respect refusal and stopping.',
 'Turn insights into a concrete achievable sequence, fallback and observable result.',
 'Explore strengths, talents and chosen values. Purpose is a personal exploration, never an externally imposed destiny.',
 'Check the working foundation first. Explore additional external resources and a reversible experiment; consolidation or pause is valid.',
 'Adapt credo, style and tangible expression to the chosen goal; no compulsory personal brand, business or product. Define done; never claim completion without evidence.',
 'Compare external results and inner experience independently with the same baseline where available. Do not invent a prior baseline. Invite a next horizon or completion, with a sustainable pace.'
 ][topic.number-1];
 return 'MY GOAL V2: '+focus+' Reuse only client-approved context for this goal. Ask one relevant question at a time. Respect autonomy, consent and safety. Personal insight is not evidence of an external result, and practice or time is not evidence of course completion. Invite a concrete voluntary next action and review it at the next meeting where verified evidence is available.';
}
const baselinePrompts=[
 tr('How close are you to your chosen external result?|Насколько вы близки к выбранному внешнему результату?|¿Qué tan cerca estás del resultado externo elegido?'),
 tr('How able do you feel to make your own changes?|Насколько вы ощущаете способность создавать собственные изменения?|¿Qué tan capaz te sientes de generar tus propios cambios?')
];
const ratings=[...Array.from({length:11},(_,i)=>String(i)), 'Not measured|Не измерено|Sin medir'].map(s=>s.includes('|')?tr(s):{en:s,ru:s,es:s});
const personalLabel=tr('Your own example, concrete action or reflection (optional)|Ваш пример, конкретное действие или наблюдение (необязательно)|Tu ejemplo, acción concreta o reflexión (opcional)');
const practiceDescription=tr('Choose what fits you, then add your own words if useful. This is a reflection, not a verified real-world result.|Выберите подходящее, при желании добавьте свои слова. Это рефлексия, а не подтверждение реального результата.|Elige lo que encaja y añade tus palabras si te sirve. Es una reflexión, no un resultado real verificado.');
const practiceAnswer=tr('My selected reflection|Моя выбранная рефлексия|Mi reflexión elegida');
const nextActionLabel=tr('Your concrete next action or choice to pause|Ваш конкретный следующий шаг или решение сделать паузу|Tu siguiente acción concreta o decisión de pausar');
export const GOAL_V2_WEEKS=Object.freeze(GOAL_V2_GROUP.sessions.map((s,i)=>Object.freeze({id:'g2_'+s.number,number:s.number,title:s.title,subtitle:s.description,steps:Object.freeze(rows[i][6].map((p,j)=>Object.freeze({id:'p'+(j+1),title:tr(p[0]),description:practiceDescription,fields:[{id:'answer',label:practiceAnswer,type:'text',required:true},{id:'personal',label:j===2?nextActionLabel:personalLabel,type:'text',required:false}],resources:[]})))})));
export const goalV2Week=id=>GOAL_V2_WEEKS.find(w=>w.id===id)||null;
export function goalV2Task(weekId,level,stepId){
 const week=goalV2Week(weekId);if(!week)return null;
 if(level===1)return week.steps.find(s=>s.id===stepId)||null;
 if(![2,3,4].includes(level)||stepId!=='preparation')return null;
 return {id:'preparation',title:week.title,description:week.subtitle,fields:[{id:'request',label:tr('What would you like to explore?|Что вы хотите исследовать?|¿Qué quieres explorar?'),type:'text',required:true},{id:'result',label:tr('What result would be useful?|Какой результат был бы полезен?|¿Qué resultado sería útil?'),type:'text',required:true}],resources:[]};
}
export function goalV2TapPractice(weekId,stepId,locale='en'){
 const week=goalV2Week(weekId),step=week?.steps.find(s=>s.id===stepId);if(!step)return null;
 const l=langOf(locale),r=rows[week.number-1],p=r[6][Number(stepId.slice(1))-1];
 const screens=p[1]==='@baseline'?baselinePrompts.map(prompt=>({prompt:prompt[l],options:ratings.map(x=>x[l])})):[{prompt:tr(p[1])[l],options:p.slice(2).map(x=>tr(x)[l])}];
 return {fieldId:'answer',icon:r[4],title:step.title[l],steps:screens};
}
