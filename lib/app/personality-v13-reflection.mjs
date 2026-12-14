// Original educational self-reflection. Not canonical psychometric assessments or substitute scores.
// Fixed v1 wording/key; no clinical bands, norms or Personality Star use.
export const V13_REFLECTION_VERSION='hh-sd-reflection-v1'
const locales=['ru','en','es']
const rows=[
  {
    "id": "v13.1-l01",
    "title": {
      "ru": "Моё самочувствие",
      "en": "My well-being",
      "es": "Mi bienestar"
    },
    "items": {
      "ru": [
        "Я замечал(а), когда мне требовался отдых.",
        "Я выделял(а) время на базовые потребности.",
        "Я выбирал(а) посильный темп дня.",
        "Я замечал(а) хотя бы один приятный момент."
      ],
      "en": [
        "I noticed when I needed rest.",
        "I made time for basic needs.",
        "I chose a manageable pace for my day.",
        "I noticed at least one pleasant moment."
      ],
      "es": [
        "Noté cuándo necesitaba descansar.",
        "Reservé tiempo para mis necesidades básicas.",
        "Elegí un ritmo diario manejable.",
        "Noté al menos un momento agradable."
      ]
    },
    "step": {
      "ru": "Выберите один небольшой способ позаботиться о себе сегодня.",
      "en": "Choose one small way to care for yourself today.",
      "es": "Elige una pequeña forma de cuidarte hoy."
    }
  },
  {
    "id": "v13.1-l02",
    "title": {
      "ru": "Стресс и восстановление",
      "en": "Stress and recovery",
      "es": "Estrés y recuperación"
    },
    "items": {
      "ru": [
        "Я замечал(а), когда нагрузка становилась чрезмерной.",
        "Я делал(а) паузы до полного утомления.",
        "Я мог(ла) отложить необязательную задачу.",
        "Я выделял(а) время на восстановление."
      ],
      "en": [
        "I noticed when demands became excessive.",
        "I took breaks before becoming exhausted.",
        "I could postpone a nonessential task.",
        "I made time to recover after effort."
      ],
      "es": [
        "Noté cuándo la carga era excesiva.",
        "Hice pausas antes de agotarme.",
        "Pude aplazar una tarea no imprescindible.",
        "Reservé tiempo para recuperarme."
      ]
    },
    "step": {
      "ru": "Найдите одну нагрузку, которую можно уменьшить, и одну доступную паузу.",
      "en": "Find one demand you can reduce and one feasible break.",
      "es": "Identifica una exigencia que puedas reducir y una pausa posible."
    }
  },
  {
    "id": "v13.1-l03",
    "title": {
      "ru": "Мои эмоции",
      "en": "My emotions",
      "es": "Mis emociones"
    },
    "items": {
      "ru": [
        "Я замечал(а), какую эмоцию переживаю.",
        "Я находил(а) подходящее слово для своего чувства.",
        "Я различал(а) эмоцию и желание сразу действовать.",
        "Я выбирал(а), как выразить чувство с уважением к себе и другим."
      ],
      "en": [
        "I noticed which emotion I was experiencing.",
        "I found a suitable word for my feeling.",
        "I distinguished emotion from an immediate urge to act.",
        "I chose how to express feelings with respect for myself and others."
      ],
      "es": [
        "Noté qué emoción estaba sintiendo.",
        "Encontré una palabra adecuada para mi emoción.",
        "Distinguí la emoción del impulso de actuar de inmediato.",
        "Elegí cómo expresar lo que sentía respetándome y respetando a otros."
      ]
    },
    "step": {
      "ru": "Попробуйте назвать чувство и потребность перед выбором действия.",
      "en": "Try naming the feeling and need before choosing an action.",
      "es": "Intenta nombrar la emoción y la necesidad antes de elegir una acción."
    }
  },
  {
    "id": "v13.1-l04",
    "title": {
      "ru": "Контакт с телом",
      "en": "Connection with my body",
      "es": "Conexión con mi cuerpo"
    },
    "items": {
      "ru": [
        "Я замечал(а) удобные и неудобные положения тела.",
        "Я распознавал(а) сигналы усталости или потребности в паузе.",
        "Я менял(а) позу или движение ради комфорта.",
        "Я уважал(а) свои физические границы."
      ],
      "en": [
        "I noticed comfortable and uncomfortable body positions.",
        "I recognized signs of tiredness or a need for a break.",
        "I adjusted posture or movement for comfort.",
        "I respected my physical boundaries."
      ],
      "es": [
        "Noté las posturas cómodas e incómodas de mi cuerpo.",
        "Reconocí señales de cansancio o necesidad de una pausa.",
        "Cambié de postura o movimiento para estar más cómodo.",
        "Respeté mis límites físicos."
      ]
    },
    "step": {
      "ru": "Выберите удобное положение и отметьте ощущения без необходимости их менять.",
      "en": "Choose a comfortable position and notice sensations without needing to change them.",
      "es": "Elige una postura cómoda y observa las sensaciones sin necesidad de cambiarlas."
    }
  },
  {
    "id": "v13.1-l05",
    "title": {
      "ru": "Связь с людьми",
      "en": "Connection with others",
      "es": "Conexión con los demás"
    },
    "items": {
      "ru": [
        "Я знал(а), к кому могу обратиться за поддержкой.",
        "Я проявлял(а) инициативу в общении.",
        "Я позволял(а) себе попросить о небольшой помощи.",
        "Я замечал(а) контакты, после которых мне становилось легче."
      ],
      "en": [
        "I knew whom I could approach for support.",
        "I took initiative in connecting with someone.",
        "I allowed myself to ask for a little help.",
        "I noticed interactions after which I felt more at ease."
      ],
      "es": [
        "Sabía a quién acudir en busca de apoyo.",
        "Tomé la iniciativa para conectar con alguien.",
        "Me permití pedir un poco de ayuda.",
        "Noté los contactos tras los que me sentía más a gusto."
      ]
    },
    "step": {
      "ru": "Определите один безопасный контакт и посильный способ поддержать связь.",
      "en": "Identify one safe connection and a manageable way to maintain it.",
      "es": "Identifica un contacto seguro y una forma manejable de mantenerlo."
    }
  },
  {
    "id": "v13.1-l06",
    "title": {
      "ru": "Близость и доверие",
      "en": "Closeness and trust",
      "es": "Cercanía y confianza"
    },
    "items": {
      "ru": [
        "Я выбирал(а), чем готов(а) делиться с близким человеком.",
        "Я замечал(а), когда мне нужно больше времени или пространства.",
        "Я мог(ла) говорить о своих желаниях и границах.",
        "Я обращал(а) внимание на взаимность и уважение."
      ],
      "en": [
        "I chose what I was ready to share with someone close.",
        "I noticed when I needed more time or space.",
        "I could talk about my wishes and boundaries.",
        "I paid attention to reciprocity and respect."
      ],
      "es": [
        "Elegí qué estaba dispuesto a compartir con una persona cercana.",
        "Noté cuándo necesitaba más tiempo o espacio.",
        "Pude hablar de mis deseos y límites.",
        "Presté atención a la reciprocidad y al respeto."
      ]
    },
    "step": {
      "ru": "Сформулируйте границу или потребность, которую можно спокойно выразить в безопасном контакте.",
      "en": "Put one boundary or need into words you could express calmly in a safe interaction.",
      "es": "Formula un límite o necesidad que puedas expresar con calma en un contacto seguro."
    }
  },
  {
    "id": "v13.1-l07",
    "title": {
      "ru": "Эмоциональный контакт",
      "en": "Emotional connection",
      "es": "Conexión emocional"
    },
    "items": {
      "ru": [
        "Я слушал(а), не торопясь с советом.",
        "Я уточнял(а), правильно ли понял(а) собеседника.",
        "Я различал(а) свои чувства и чувства другого человека.",
        "Я проявлял(а) заботу, не забывая о собственных границах."
      ],
      "en": [
        "I listened without rushing to give advice.",
        "I checked whether I understood the other person correctly.",
        "I distinguished my feelings from another person's feelings.",
        "I showed care without forgetting my own boundaries."
      ],
      "es": [
        "Escuché sin apresurarme a aconsejar.",
        "Comprobé si había entendido bien a la otra persona.",
        "Distinguí mis sentimientos de los de otra persona.",
        "Mostré cuidado sin olvidar mis propios límites."
      ]
    },
    "step": {
      "ru": "В подходящем разговоре попробуйте отразить услышанное и спросить, нужна ли поддержка.",
      "en": "In a suitable conversation, reflect what you heard and ask whether support is wanted.",
      "es": "En una conversación adecuada, refleja lo escuchado y pregunta si la persona desea apoyo."
    }
  },
  {
    "id": "v13.1-l08",
    "title": {
      "ru": "Мой стиль общения",
      "en": "My interpersonal style",
      "es": "Mi estilo interpersonal"
    },
    "items": {
      "ru": [
        "Я ясно сообщал(а) о своём предпочтении.",
        "Я задавал(а) уточняющий вопрос вместо догадки.",
        "Я уважал(а) право другого человека не согласиться.",
        "Я мог(ла) спокойно отказаться от неподходящего предложения."
      ],
      "en": [
        "I stated a preference clearly.",
        "I asked a clarifying question instead of guessing.",
        "I respected another person's right to disagree.",
        "I could calmly decline an unsuitable proposal."
      ],
      "es": [
        "Expresé claramente una preferencia.",
        "Hice una pregunta aclaratoria en vez de suponer.",
        "Respeté el derecho de otra persona a discrepar.",
        "Pude rechazar con calma una propuesta inadecuada."
      ]
    },
    "step": {
      "ru": "Выберите разговор, где полезно ясно сказать о предпочтении или задать уточняющий вопрос.",
      "en": "Choose a conversation where stating a preference or asking for clarification could help.",
      "es": "Elige una conversación donde sea útil expresar una preferencia o pedir aclaraciones."
    }
  },
  {
    "id": "v13.1-l09",
    "title": {
      "ru": "Отношение к себе",
      "en": "My relationship with myself",
      "es": "Mi relación conmigo"
    },
    "items": {
      "ru": [
        "Я замечал(а) собственные усилия, даже если результат был небольшим.",
        "Я относился(ась) к себе бережно после ошибки.",
        "Я признавал(а) свои потребности.",
        "Я отделял(а) конкретную неудачу от оценки себя целиком."
      ],
      "en": [
        "I noticed my effort even when the result was small.",
        "I treated myself kindly after a mistake.",
        "I acknowledged my needs.",
        "I separated a particular setback from my overall view of myself."
      ],
      "es": [
        "Reconocí mi esfuerzo aunque el resultado fuera pequeño.",
        "Me traté con amabilidad después de un error.",
        "Reconocí mis necesidades.",
        "Separé un contratiempo concreto de mi valoración global de mí mismo."
      ]
    },
    "step": {
      "ru": "Запишите один конкретный поступок, за который можете себя признать, без сравнения с другими.",
      "en": "Write down one concrete action you can acknowledge yourself for without comparing yourself with others.",
      "es": "Anota una acción concreta que puedas reconocerte sin compararte con otras personas."
    }
  },
  {
    "id": "v13.1-l10",
    "title": {
      "ru": "Мой характер",
      "en": "My personality",
      "es": "Mi personalidad"
    },
    "items": {
      "ru": [
        "Я замечал(а), какие способы действий мне свойственны.",
        "Я менял(а) привычный подход, если он не помогал.",
        "Я отмечал(а), где проявляются мои сильные стороны.",
        "Я учитывал(а) влияние обстоятельств на поведение."
      ],
      "en": [
        "I noticed my usual ways of acting.",
        "I changed a familiar approach when it was not helpful.",
        "I noticed situations where my strengths showed up.",
        "I considered how circumstances influenced my behavior."
      ],
      "es": [
        "Noté mis formas habituales de actuar.",
        "Cambié un enfoque habitual cuando no ayudaba.",
        "Identifiqué situaciones en que aparecían mis fortalezas.",
        "Tuve en cuenta la influencia de las circunstancias en mi conducta."
      ]
    },
    "step": {
      "ru": "Вспомните эпизод, где привычный стиль помог, и эпизод, где пригодился бы другой подход.",
      "en": "Recall one episode where your usual style helped and one where a different approach could help.",
      "es": "Recuerda un episodio en que tu estilo habitual ayudó y otro en que serviría un enfoque diferente."
    }
  },
  {
    "id": "v13.1-l11",
    "title": {
      "ru": "Внутренняя опора",
      "en": "Inner support",
      "es": "Apoyo interior"
    },
    "items": {
      "ru": [
        "Я различал(а), на что могу влиять, а на что нет.",
        "Я принимал(а) хотя бы одно решение самостоятельно.",
        "Я мог(ла) воспользоваться поддержкой, сохраняя свой выбор.",
        "Я находил(а) небольшую опору при неопределённости."
      ],
      "en": [
        "I distinguished what I could influence from what I could not.",
        "I made at least one decision independently.",
        "I could use support while keeping my own choice.",
        "I found a small source of support during uncertainty."
      ],
      "es": [
        "Distinguí aquello en lo que podía influir de aquello en lo que no.",
        "Tomé al menos una decisión de forma autónoma.",
        "Pude aceptar apoyo manteniendo mi propia elección.",
        "Encontré un pequeño apoyo ante la incertidumbre."
      ]
    },
    "step": {
      "ru": "Разделите одну ситуацию на «могу повлиять» и «не могу повлиять»; выберите посильное действие.",
      "en": "Separate a situation into what you can and cannot influence; choose a manageable action.",
      "es": "Divide una situación entre lo que puedes y no puedes influir; elige una acción manejable."
    }
  },
  {
    "id": "v13.1-l12",
    "title": {
      "ru": "Ценности и смысл",
      "en": "Values and meaning",
      "es": "Valores y sentido"
    },
    "items": {
      "ru": [
        "Я мог(ла) назвать то, что для меня важно.",
        "Я замечал(а), когда выбор совпадал с моими ценностями.",
        "Я находил(а) время для значимого занятия.",
        "Я различал(а) своё желание и внешнее ожидание."
      ],
      "en": [
        "I could name what mattered to me.",
        "I noticed when a choice aligned with my values.",
        "I made time for something meaningful.",
        "I distinguished my own wish from an outside expectation."
      ],
      "es": [
        "Pude nombrar lo que me importaba.",
        "Noté cuándo una elección concordaba con mis valores.",
        "Reservé tiempo para algo significativo.",
        "Distinguí mi propio deseo de una expectativa externa."
      ]
    },
    "step": {
      "ru": "Выберите одну важную ценность и небольшое действие, которое её выражает.",
      "en": "Choose one important value and a small action that expresses it.",
      "es": "Elige un valor importante y una pequeña acción que lo exprese."
    }
  },
  {
    "id": "v13.1-l13",
    "title": {
      "ru": "Способность действовать",
      "en": "Ability to act",
      "es": "Capacidad de actuar"
    },
    "items": {
      "ru": [
        "Я формулировал(а) ближайший шаг к важной цели.",
        "Я начинал(а) действие, не ожидая идеального момента.",
        "Я делил(а) сложную задачу на части.",
        "Я замечал(а) сделанные шаги и при необходимости менял(а) план."
      ],
      "en": [
        "I stated the next step toward an important goal.",
        "I started an action without waiting for the perfect moment.",
        "I divided a difficult task into smaller parts.",
        "I noticed completed steps and adjusted my plan when needed."
      ],
      "es": [
        "Formulé el siguiente paso hacia un objetivo importante.",
        "Empecé una acción sin esperar el momento perfecto.",
        "Dividí una tarea difícil en partes más pequeñas.",
        "Reconocí los pasos realizados y ajusté el plan cuando fue necesario."
      ]
    },
    "step": {
      "ru": "Выберите шаг, который можно выполнить за десять минут, и определите удобное время.",
      "en": "Choose a step you can complete in ten minutes and identify a convenient time.",
      "es": "Elige un paso que puedas completar en diez minutos y determina un momento conveniente."
    }
  },
  {
    "id": "v13.1-l14",
    "title": {
      "ru": "Оптимизм и ресурсы",
      "en": "Optimism and resources",
      "es": "Optimismo y recursos"
    },
    "items": {
      "ru": [
        "Я замечал(а) доступные ресурсы и возможности.",
        "Я представлял(а) несколько реалистичных вариантов развития событий.",
        "Я вспоминал(а), что помогало мне справляться раньше.",
        "Я находил(а) хотя бы один следующий шаг при неопределённости."
      ],
      "en": [
        "I noticed available resources and opportunities.",
        "I imagined several realistic ways a situation might develop.",
        "I remembered what had helped me navigate difficulties before.",
        "I found at least one next step amid uncertainty."
      ],
      "es": [
        "Noté los recursos y las oportunidades disponibles.",
        "Imaginé varias formas realistas en que podía evolucionar una situación.",
        "Recordé lo que me había ayudado antes.",
        "Encontré al menos un siguiente paso ante la incertidumbre."
      ]
    },
    "step": {
      "ru": "Перечислите два доступных ресурса и один реалистичный вариант действия.",
      "en": "List two available resources and one realistic action option.",
      "es": "Enumera dos recursos disponibles y una opción de acción realista."
    }
  },
  {
    "id": "v13.1-l15",
    "title": {
      "ru": "Работа и деньги",
      "en": "Work and money",
      "es": "Trabajo y dinero"
    },
    "items": {
      "ru": [
        "Я понимал(а) ближайшие рабочие или бытовые обязательства.",
        "Я выделял(а) приоритет среди текущих задач.",
        "Я имел(а) представление о ближайших обязательных расходах.",
        "Я выделял(а) время обдумать важное решение о работе или деньгах."
      ],
      "en": [
        "I understood my upcoming work or household obligations.",
        "I identified a priority among current tasks.",
        "I had an idea of upcoming essential expenses.",
        "I made time to think through an important work or money decision."
      ],
      "es": [
        "Comprendía mis próximas obligaciones laborales o domésticas.",
        "Identifiqué una prioridad entre mis tareas actuales.",
        "Tenía una idea de los próximos gastos esenciales.",
        "Reservé tiempo para pensar una decisión importante sobre trabajo o dinero."
      ]
    },
    "step": {
      "ru": "Запишите один ближайший приоритет и вопрос, по которому нужно получить информацию.",
      "en": "Write down one immediate priority and a question on which you need more information.",
      "es": "Anota una prioridad inmediata y una pregunta sobre la que necesitas información."
    }
  },
  {
    "id": "v13.1-l16",
    "title": {
      "ru": "Качество жизни",
      "en": "Quality of life",
      "es": "Calidad de vida"
    },
    "items": {
      "ru": [
        "Я замечал(а), какие части повседневной жизни меня устраивают.",
        "Я выделял(а) время на значимые для меня вещи.",
        "Я называл(а) область жизни, которой хочу уделить больше внимания.",
        "Я выбирал(а) небольшие изменения, подходящие моим обстоятельствам."
      ],
      "en": [
        "I noticed which parts of daily life were satisfying to me.",
        "I made time for what mattered to me.",
        "I named an area of life I wanted to give more attention.",
        "I chose small changes suited to my circumstances."
      ],
      "es": [
        "Noté qué partes de la vida cotidiana me resultaban satisfactorias.",
        "Reservé tiempo para lo que me importaba.",
        "Nombré un área de mi vida a la que quería prestar más atención.",
        "Elegí pequeños cambios adecuados a mis circunstancias."
      ]
    },
    "step": {
      "ru": "Выберите сферу жизни для внимания на ближайшую неделю и один доступный шаг.",
      "en": "Choose one area of life to focus on over the next week and one feasible step.",
      "es": "Elige un área de tu vida para la próxima semana y un paso posible."
    }
  }
]
export const V13_REFLECTION_COPY={
  "ru": {
    "heading": "Ключевые вопросы занятия",
    "track": "Авторские практики самонаблюдения",
    "intro": "За последние 7 дней насколько верно для вас каждое утверждение? Если вопрос не подходит, можно пропустить эту практику.",
    "note": "Авторская самооценка Holistic House, не валидированная методика, не диагноз. Баллы описывают только ваши ответы и не заменяют тесты программы.",
    "anchors": [
      "Совсем не верно",
      "Скорее не верно",
      "Отчасти верно",
      "Скорее верно",
      "Полностью верно"
    ],
    "start": "Ответить на вопросы",
    "result": "Ваш личный результат",
    "sum": "Сумма ответов",
    "lowest": "Пункты с наименьшей самооценкой",
    "equal": "Все четыре пункта оценены одинаково.",
    "step": "Возможный следующий шаг",
    "save": "Сохранить результат приватно",
    "saved": "Сохранено в личном дневнике",
    "again": "Пройти заново",
    "back": "Предыдущий вопрос",
    "edit": "Изменить ответы",
    "error": "Сохранение не подтверждено. Повторите тот же запрос.",
    "retry": "Повторить сохранение",
    "loading": "Сохраняем…",
    "progress": "Ключевые вопросы сохранены",
    "open": "Открыть занятие",
    "disclosure": "Сохранение добровольное; результат сохраняется в личном Daybook. Для расчёта этой практики не используется ИИ.",
    "language": "Язык прохождения"
  },
  "en": {
    "heading": "Key lesson questions",
    "track": "Original self-reflection practices",
    "intro": "Over the past 7 days, how true was each statement for you? You may skip this practice if a question does not apply.",
    "note": "Original Holistic House self-reflection, not a validated instrument or diagnosis. Scores describe your answers only and do not replace the programme's questionnaires.",
    "anchors": [
      "Not true at all",
      "Mostly not true",
      "Partly true",
      "Mostly true",
      "Completely true"
    ],
    "start": "Answer the questions",
    "result": "Your personal reflection",
    "sum": "Response sum",
    "lowest": "Lowest self-ratings",
    "equal": "All four items have the same rating.",
    "step": "Possible next step",
    "save": "Save result privately",
    "saved": "Saved in your private journal",
    "again": "Start again",
    "back": "Previous question",
    "edit": "Change answers",
    "error": "Saving was not confirmed. Retry the same request.",
    "retry": "Retry saving",
    "loading": "Saving…",
    "progress": "Key questions saved",
    "open": "Open lesson",
    "disclosure": "Saving is optional; the result is saved in your private Daybook. This practice does not use AI for scoring.",
    "language": "Response language"
  },
  "es": {
    "heading": "Preguntas clave de la lección",
    "track": "Prácticas originales de autorreflexión",
    "intro": "En los últimos 7 días, ¿hasta qué punto fue cierta cada afirmación para ti? Puedes omitir esta práctica si una pregunta no corresponde a tu situación.",
    "note": "Autorreflexión original de Holistic House, no instrumento validado ni diagnóstico. Las puntuaciones solo describen tus respuestas y no sustituyen los cuestionarios del programa.",
    "anchors": [
      "Nada cierto",
      "Más bien falso",
      "Parcialmente cierto",
      "Más bien cierto",
      "Totalmente cierto"
    ],
    "start": "Responder las preguntas",
    "result": "Tu reflexión personal",
    "sum": "Suma de respuestas",
    "lowest": "Autoevaluaciones más bajas",
    "equal": "Los cuatro ítems tienen la misma valoración.",
    "step": "Posible siguiente paso",
    "save": "Guardar resultado en privado",
    "saved": "Guardado en tu diario privado",
    "again": "Empezar de nuevo",
    "back": "Pregunta anterior",
    "edit": "Cambiar respuestas",
    "error": "No se confirmó el guardado. Reintenta la misma solicitud.",
    "retry": "Reintentar guardado",
    "loading": "Guardando…",
    "progress": "Preguntas clave guardadas",
    "open": "Abrir lección",
    "disclosure": "Guardar es opcional; el resultado se guarda en tu Daybook privado. Esta práctica no usa IA para calcular la puntuación.",
    "language": "Idioma de las respuestas"
  }
}
export const V13_REFLECTION_IDS=Object.freeze(rows.map(r=>r.id))
const tag='sd-v13-reflection-v1',marker='HH_SD_REFLECTION_V1:',itemTag=id=>'sd-reflection-'+id
export function v13Reflection(id,locale){
 if(!locales.includes(locale))return null
 const row=rows.find(r=>r.id===id)
 return row?{id,title:row.title[locale],items:[...row.items[locale]],step:row.step[locale]}:null
}
export function scoreV13Reflection(id,locale,answers){
 const form=v13Reflection(id,locale)
 if(!form||!Array.isArray(answers)||answers.length!==4||![0,1,2,3].every(i=>Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<=4))return null
 const values=[...answers],min=Math.min(...values),max=Math.max(...values)
 return {version:V13_REFLECTION_VERSION,id,locale,answers:values,sum:values.reduce((s,n)=>s+n,0),max:16,lowest:min===max?[]:values.flatMap((n,i)=>n===min?[i]:[]),equal:min===max}
}
export function v13ReflectionText(result){
 const score=scoreV13Reflection(result?.id,result?.locale,result?.answers)
 if(!score)return null
 const form=v13Reflection(score.id,score.locale),t=V13_REFLECTION_COPY[score.locale]
 return [form.title+' — '+t.heading,...form.items.map((item,i)=>item+' — '+t.anchors[score.answers[i]]+' ('+score.answers[i]+'/4)'),t.sum+': '+score.sum+'/16',t.step+': '+form.step,t.note,marker+JSON.stringify({version:score.version,id:score.id,locale:score.locale,answers:score.answers})].join('\n')
}
export function v13ReflectionDraft({id,locale,answers,entryId,timezone,localDay}){
 const score=scoreV13Reflection(id,locale,answers)
 if(!score)throw Error('INVALID_V13_REFLECTION')
 return {id:entryId,revision:0,text:v13ReflectionText(score),tags:[tag,itemTag(id)],kind:'note',locale,timezone,localDay,goalId:null}
}
export function readV13Reflection(entry){
 if(entry?.kind!=='note'||entry.goalId!==null||entry.material!==undefined||!Number.isInteger(entry.revision)||entry.revision<1||!Array.isArray(entry.tags)||entry.tags.length!==2||!entry.tags.includes(tag)||typeof entry.text!=='string')return null
 try{
  const raw=entry.text.split('\n').at(-1)
  if(!raw.startsWith(marker))return null
  const value=JSON.parse(raw.slice(marker.length)),score=scoreV13Reflection(value.id,value.locale,value.answers)
  if(!score||value.version!==V13_REFLECTION_VERSION||entry.locale!==score.locale||!entry.tags.includes(itemTag(score.id))||entry.text!==v13ReflectionText(score)||!Number.isFinite(Date.parse(entry.createdAt)))return null
  return {entryId:entry.id,createdAt:entry.createdAt,...score}
 }catch{return null}
}
// Only use the existing authenticated owner-scoped journal export, never browser storage.
export function latestV13Reflections(entries){
 const map=new Map()
 for(const entry of Array.isArray(entries)?entries:[]){
  const row=readV13Reflection(entry)
  if(!row)continue
  const old=map.get(row.id)
  if(!old||Date.parse(row.createdAt)>Date.parse(old.createdAt)||(row.createdAt===old.createdAt&&String(row.entryId)>String(old.entryId)))map.set(row.id,row)
 }
 return map
}
