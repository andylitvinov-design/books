// V4 authoring supplement. Illustrative exchanges are fictional examples, not client data,
// not predictions, and never evidence. No provider, enrollment or persistence authority.
import {innerPowerDetailedDialogue} from './inner-power-dialogue-v3.mjs'
export const INNER_POWER_ADAPTIVE_VERSION='hh-inner-power-adaptive-v4'
const rows=[
  {
    "id": "meadow",
    "focus": {
      "en": "Rest without having to earn it; find a tolerable place or distance.",
      "ru": "Отдых без необходимости его заслуживать; найти переносимое пространство или дистанцию.",
      "es": "Descansar sin tener que merecerlo; encontrar un espacio o distancia tolerables."
    },
    "prior": {
      "en": "First meeting: do not assume a previous resource. Ask what would make this meeting feel manageable.",
      "ru": "Первая встреча: не предполагай наличия прежнего ресурса. Спроси, что сделало бы эту встречу посильной.",
      "es": "Primera sesión: no supongas recursos anteriores. Pregunta qué haría manejable la sesión."
    },
    "transfer": {
      "en": "A short rest cue, not an obligation to relax.",
      "ru": "Короткий сигнал для отдыха, а не обязанность расслабляться.",
      "es": "Una señal breve de descanso, no obligación de relajarse."
    },
    "fields": [
      {
        "id": "meadow_comfort_signal",
        "stageId": "resource",
        "label": {
          "en": "Personal comfort signal",
          "ru": "Личный признак комфорта",
          "es": "Señal personal de comodidad"
        },
        "question": {
          "en": "How would you recognize even a little comfort, if it is there?",
          "ru": "По чему ты узнаешь хотя бы небольшой комфорт, если он есть?",
          "es": "¿Cómo reconocerías un poco de comodidad, si está presente?"
        },
        "clarify": {
          "en": "Is that a bodily sensation, a thought, an external detail, or something else?",
          "ru": "Это ощущение, мысль, внешняя деталь или что-то другое?",
          "es": "¿Es sensación, pensamiento, detalle externo u otra cosa?"
        }
      },
      {
        "id": "meadow_rest_limit",
        "stageId": "integration",
        "label": {
          "en": "Limit or alternative to resting",
          "ru": "Граница или альтернатива отдыха",
          "es": "Límite o alternativa al descanso"
        },
        "question": {
          "en": "What would let you rest without pressure to feel differently?",
          "ru": "Что позволило бы тебе отдохнуть без требования почувствовать себя иначе?",
          "es": "¿Qué te permitiría descansar sin presión para sentirte distinto?"
        },
        "clarify": {
          "en": "Would a shorter pause or simply looking around be more realistic?",
          "ru": "Может, реалистичнее короткая пауза или просто осмотреться?",
          "es": "¿Sería más realista una pausa breve o mirar alrededor?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client reports a comfortable detail by choice.",
          "ru": "Клиент сам называет комфортную деталь.",
          "es": "La persona nombra un detalle cómodo."
        },
        "reply": {
          "en": "You can stay with just that detail; nothing else needs to change.",
          "ru": "Можно остаться с этой деталью. Больше ничего не нужно менять.",
          "es": "Puedes quedarte con ese detalle; no hace falta cambiar nada."
        },
        "next": {
          "en": "What tells you that this detail feels comfortable?",
          "ru": "По чему ты замечаешь, что эта деталь комфортна?",
          "es": "¿Qué te indica que ese detalle resulta cómodo?"
        },
        "field": "meadow_comfort_signal"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Client describes comfort and unease together, without current distress.",
          "ru": "Клиент описывает одновременно комфорт и неудобство, без текущего дистресса.",
          "es": "Describe comodidad e incomodidad sin malestar intenso."
        },
        "reply": {
          "en": "Both reactions can be there. You do not have to decide which is right.",
          "ru": "Обе реакции могут быть рядом. Не нужно решать, какая из них правильная.",
          "es": "Ambas reacciones pueden coexistir. No tienes que decidir cuál es correcta."
        },
        "next": {
          "en": "Would you prefer more distance, a neutral detail, or to stop?",
          "ru": "Предпочитаешь увеличить дистанцию, выбрать нейтральную деталь или остановиться?",
          "es": "¿Prefieres más distancia, un detalle neutro o parar?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No relief is reported.",
          "ru": "Клиент не отмечает облегчения.",
          "es": "No refiere alivio."
        },
        "reply": {
          "en": "We can leave it as it is. Rest is not a test you have to pass.",
          "ru": "Можно оставить всё как есть. Отдых — не проверка, которую нужно пройти.",
          "es": "Podemos dejarlo así. Descansar no es una prueba que debas superar."
        },
        "next": {
          "en": "Would you like a brief ordinary pause or to finish?",
          "ru": "Хочешь короткую обычную паузу или завершить?",
          "es": "¿Quieres una pausa cotidiana breve o terminar?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client explicitly chooses a nonvisual option.",
          "ru": "Клиент явно выбирает невизуальную опору.",
          "es": "Elige explícitamente una opción no visual."
        },
        "reply": {
          "en": "We do not need an image. Keep your eyes open if you like.",
          "ru": "Образ не нужен. Если хочется, оставь глаза открытыми.",
          "es": "No necesitamos una imagen. Mantén los ojos abiertos si quieres."
        },
        "next": {
          "en": "Which neutral detail around you feels easiest to notice?",
          "ru": "Какую нейтральную деталь вокруг проще всего заметить?",
          "es": "¿Qué detalle neutro del entorno te resulta más fácil notar?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "The meadow is sunny but I feel I must get up.",
        "ru": "Луг солнечный, но я всё время чувствую, что должен встать.",
        "es": "El prado está soleado, pero siento que debo levantarme."
      },
      {
        "en": "You notice sunshine and an urge to get up. We do not need to push either away. Would you prefer to observe from where you are?",
        "ru": "Ты замечаешь солнце и желание встать. Ни одно из этих ощущений не нужно отгонять. Хочешь просто наблюдать с того места, где находишься?",
        "es": "Notas el sol y ganas de levantarte. No hace falta eliminar nada. ¿Prefieres observar desde donde estás?"
      },
      {
        "en": "Yes, from here I can look at the grass.",
        "ru": "Да, отсюда я могу смотреть на траву.",
        "es": "Sí, desde aquí puedo mirar la hierba."
      },
      {
        "en": "So looking at the grass from here is acceptable for you. Is that what you want to keep as today's observation?",
        "ru": "Значит, тебе подходит смотреть на траву с этого места. Именно это хочешь сохранить как сегодняшнее наблюдение?",
        "es": "Entonces te sirve mirar la hierba desde aquí. ¿Es eso lo que quieres guardar como observación?"
      }
    ]
  },
  {
    "id": "spring",
    "focus": {
      "en": "Distinguish what replenishes from what demands more effort; no claim of physical healing.",
      "ru": "Отличить то, что восстанавливает, от того, что требует дополнительных усилий; без обещаний физического исцеления.",
      "es": "Distinguir lo que repone de lo que exige más esfuerzo; sin prometer curación física."
    },
    "prior": {
      "en": "Ask whether the previous rest cue helped, did not help or was not tried.",
      "ru": "Спроси, помог ли сигнал отдыха, не помог или не использовался.",
      "es": "Pregunta si la señal de descanso ayudó, no ayudó o no se probó."
    },
    "transfer": {
      "en": "One accessible recovery activity, duration chosen by client and lower-effort alternative.",
      "ru": "Одно доступное восстанавливающее занятие, длительность по выбору клиента и более простая альтернатива.",
      "es": "Una actividad reparadora accesible, duración elegida y alternativa más fácil."
    },
    "fields": [
      {
        "id": "spring_recovery_signal",
        "stageId": "resource",
        "label": {
          "en": "Signal of replenishment or no change",
          "ru": "Признак восстановления или отсутствия изменений",
          "es": "Señal de recuperación o ausencia de cambio"
        },
        "question": {
          "en": "What lets you tell whether this is replenishing, tiring or neutral?",
          "ru": "По чему ты отличаешь, что это восстанавливает, утомляет или ничего не меняет?",
          "es": "¿Cómo distingues si esto repone, cansa o no cambia nada?"
        },
        "clarify": {
          "en": "Is there a concrete observation you would like to keep?",
          "ru": "Есть ли конкретное наблюдение, которое хочется сохранить?",
          "es": "¿Hay una observación concreta que quieras guardar?"
        }
      },
      {
        "id": "spring_recovery_dose",
        "stageId": "integration",
        "label": {
          "en": "Realistic recovery duration and alternative",
          "ru": "Посильная длительность и альтернатива восстановления",
          "es": "Duración realista y alternativa de recuperación"
        },
        "question": {
          "en": "How much time would feel realistic for the activity you chose?",
          "ru": "Сколько времени реально выделить на выбранное занятие?",
          "es": "¿Cuánto tiempo sería realista dedicar a la actividad elegida?"
        },
        "clarify": {
          "en": "If you are more tired, what easier option would be available?",
          "ru": "Если сил будет меньше, какой более простой вариант доступен?",
          "es": "Si tienes menos energía, ¿qué opción más sencilla tienes?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client names something about water that feels supportive.",
          "ru": "Клиент называет поддерживающее качество воды.",
          "es": "Nombra una cualidad del agua que apoya."
        },
        "reply": {
          "en": "We can notice that quality without needing to get closer.",
          "ru": "Можно замечать это качество, не приближаясь.",
          "es": "Podemos notar esa cualidad sin acercarnos."
        },
        "next": {
          "en": "What makes this quality restorative for you?",
          "ru": "Что именно делает это качество восстанавливающим для тебя?",
          "es": "¿Qué hace reparadora esa cualidad para ti?"
        },
        "field": "spring_recovery_signal"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Water is attractive but the client prefers distance.",
          "ru": "Вода привлекает, но клиент предпочитает дистанцию.",
          "es": "El agua atrae, pero prefiere distancia."
        },
        "reply": {
          "en": "You can like something and still choose not to approach it.",
          "ru": "Можно испытывать интерес и всё равно не приближаться.",
          "es": "Algo puede atraerte y aun así puedes no acercarte."
        },
        "next": {
          "en": "Would observing from where you are be comfortable, or would you prefer to leave?",
          "ru": "Комфортно наблюдать отсюда или лучше уйти из образа?",
          "es": "¿Te resulta cómodo observar desde aquí o prefieres salir de la imagen?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No replenishment is noticed.",
          "ru": "Клиент не отмечает наполнения.",
          "es": "No nota recuperación."
        },
        "reply": {
          "en": "There is no need to produce more energy right now.",
          "ru": "Не нужно производить больше энергии прямо сейчас.",
          "es": "No necesitas generar más energía ahora."
        },
        "next": {
          "en": "Is there a real activity you would choose instead, or would you rather stop?",
          "ru": "Есть ли реальное занятие, которое выбрал бы вместо этого, или лучше остановиться?",
          "es": "¿Hay una actividad real que elegirías o prefieres parar?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client opts for ordinary recovery reflection.",
          "ru": "Клиент выбирает обсуждение реального восстановления.",
          "es": "Elige reflexionar sobre recuperación cotidiana."
        },
        "reply": {
          "en": "We can use your real experience instead of water imagery.",
          "ru": "Можно опираться на реальный опыт вместо образа воды.",
          "es": "Podemos usar tu experiencia real en lugar de imaginar agua."
        },
        "next": {
          "en": "What ordinary thing sometimes makes your day a little less demanding?",
          "ru": "Что в обычной жизни иногда делает день немного менее напряжённым?",
          "es": "¿Qué cosa cotidiana hace a veces tu día menos exigente?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "I hear a stream, but I do not want to touch it.",
        "ru": "Я слышу ручей, но не хочу касаться воды.",
        "es": "Oigo un arroyo, pero no quiero tocarlo."
      },
      {
        "en": "The sound is there, and you prefer not to touch the water. Would listening from this distance suit you?",
        "ru": "Ты слышишь ручей и предпочитаешь не касаться воды. Подходит просто слушать с этого расстояния?",
        "es": "Oyes el arroyo y prefieres no tocar el agua. ¿Te sirve escuchar desde esta distancia?"
      },
      {
        "en": "Yes, it is the sound, not the water.",
        "ru": "Да, именно звук, а не вода.",
        "es": "Sí, es el sonido, no el agua."
      },
      {
        "en": "Would it be accurate to keep 'the sound from a distance' as your chosen observation?",
        "ru": "Верно ли сохранить «звук на расстоянии» как твоё выбранное наблюдение?",
        "es": "¿Es correcto guardar «el sonido a distancia» como tu observación elegida?"
      }
    ]
  },
  {
    "id": "tree",
    "focus": {
      "en": "Support may be external, relational or bodily; strength does not mean doing everything alone.",
      "ru": "Опора может быть внешней, человеческой или телесной; сила не означает делать всё самому.",
      "es": "El apoyo puede ser externo, humano o corporal; la fuerza no exige hacerlo todo solo."
    },
    "prior": {
      "en": "Check whether the recovery activity was feasible and helpful; if not, accept that without repeating it.",
      "ru": "Проверь, был ли способ восстановления доступен и полезен; если нет, прими это без повторного требования.",
      "es": "Comprueba si la actividad fue viable y útil; si no, acéptalo sin exigir repetirla."
    },
    "transfer": {
      "en": "A cue before a small choice, with an external or social fallback.",
      "ru": "Сигнал перед небольшим выбором, с внешней или человеческой альтернативой.",
      "es": "Una señal antes de una pequeña decisión, con alternativa externa o social."
    },
    "fields": [
      {
        "id": "tree_support_type",
        "stageId": "resource",
        "label": {
          "en": "Type of personal support",
          "ru": "Тип личной опоры",
          "es": "Tipo de apoyo personal"
        },
        "question": {
          "en": "Is the support you choose something in you, around you, or a person you can turn to?",
          "ru": "Выбранная опора — это что-то в тебе, вокруг тебя или человек, к которому можно обратиться?",
          "es": "¿El apoyo elegido está en ti, a tu alrededor o en alguien a quien acudir?"
        },
        "clarify": {
          "en": "Which part is actually available right now?",
          "ru": "Какая часть действительно доступна сейчас?",
          "es": "¿Qué parte está realmente disponible ahora?"
        }
      },
      {
        "id": "tree_support_fallback",
        "stageId": "integration",
        "label": {
          "en": "Alternative support",
          "ru": "Альтернативная опора",
          "es": "Apoyo alternativo"
        },
        "question": {
          "en": "If the body anchor is not comfortable one day, what would you use instead?",
          "ru": "Если телесная опора однажды окажется некомфортной, что можно использовать вместо неё?",
          "es": "Si el apoyo corporal no resulta cómodo un día, ¿qué usarías?"
        },
        "clarify": {
          "en": "Would looking around or asking a trusted person for help be a better option?",
          "ru": "Лучше осмотреться или обратиться к человеку, которому доверяешь?",
          "es": "¿Sería mejor mirar alrededor o pedir ayuda a alguien de confianza?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client notices a stable contact or support.",
          "ru": "Клиент замечает доступный устойчивый контакт.",
          "es": "Nota un contacto estable o apoyo."
        },
        "reply": {
          "en": "You have noticed something that supports you. There is no need to intensify it.",
          "ru": "Ты заметил то, что поддерживает. Не нужно усиливать это ощущение.",
          "es": "Has notado algo que te sostiene. No hace falta intensificarlo."
        },
        "next": {
          "en": "Would you describe that support in your own words?",
          "ru": "Как бы ты описал эту опору своими словами?",
          "es": "¿Cómo describirías ese apoyo con tus palabras?"
        },
        "field": "tree_support_type"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Tree appears fragile or support uncertain, no acute distress.",
          "ru": "Дерево кажется хрупким или опора неясна, без острого дистресса.",
          "es": "El árbol parece frágil o el apoyo es incierto, sin malestar agudo."
        },
        "reply": {
          "en": "The tree can remain as it is; you do not have to repair it.",
          "ru": "Дерево может остаться таким, какое есть; не нужно его исправлять.",
          "es": "El árbol puede quedar como está; no tienes que repararlo."
        },
        "next": {
          "en": "Would you prefer to notice the room rather than change the tree?",
          "ru": "Предпочитаешь замечать комнату, а не менять дерево?",
          "es": "¿Prefieres notar la habitación en vez de cambiar el árbol?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No new stability is reported.",
          "ru": "Клиент не замечает большей устойчивости.",
          "es": "No refiere mayor estabilidad."
        },
        "reply": {
          "en": "We do not have to make the body feel a particular way.",
          "ru": "Не нужно заставлять тело чувствовать что-то определённое.",
          "es": "No tenemos que hacer que el cuerpo sienta algo concreto."
        },
        "next": {
          "en": "Would you choose an outside support or finish the exercise?",
          "ru": "Хочешь выбрать внешнюю опору или завершить упражнение?",
          "es": "¿Quieres elegir un apoyo externo o terminar?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client chooses external contact.",
          "ru": "Клиент выбирает внешний контакт.",
          "es": "Elige contacto externo."
        },
        "reply": {
          "en": "Notice an available surface without changing your posture or breathing.",
          "ru": "Заметь доступную поверхность, не меняя позу или дыхание.",
          "es": "Nota una superficie disponible sin cambiar postura ni respiración."
        },
        "next": {
          "en": "What surface is supporting you, if you wish to describe it?",
          "ru": "Какая поверхность тебя поддерживает, если хочется описать?",
          "es": "¿Qué superficie te sostiene, si quieres describirla?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "The tree is thin, and I do not think it is strong.",
        "ru": "Дерево тонкое, и мне кажется, что оно не очень сильное.",
        "es": "El árbol es delgado y no creo que sea fuerte."
      },
      {
        "en": "You see a thin tree and are unsure of its strength. We do not need to change it. Would looking at its surroundings be comfortable?",
        "ru": "Ты видишь тонкое дерево и сомневаешься в его силе. Не будем его менять. Комфортно ли просто посмотреть вокруг него?",
        "es": "Ves un árbol delgado y dudas de su fuerza. No lo cambiaremos. ¿Te resulta cómodo observar su entorno?"
      },
      {
        "en": "It is sheltered by other trees.",
        "ru": "Его прикрывают другие деревья.",
        "es": "Otros árboles lo protegen."
      },
      {
        "en": "You noticed shelter from other trees. Would you like to keep that as an observation, without interpreting it for you?",
        "ru": "Ты заметил защиту со стороны других деревьев. Хочешь сохранить это наблюдение без моей интерпретации?",
        "es": "Notaste protección de otros árboles. ¿Quieres guardar esa observación sin que yo la interprete?"
      }
    ]
  },
  {
    "id": "home",
    "focus": {
      "en": "A boundary is a choice about access, distance and permission, not an instruction to confront anyone.",
      "ru": "Граница — выбор доступа, дистанции и разрешения, а не указание вступать в конфликт.",
      "es": "Un límite es una elección de acceso, distancia y permiso, no una instrucción de confrontar."
    },
    "prior": {
      "en": "Check whether the previous support was available. Use only what the person chooses to bring.",
      "ru": "Проверь доступность прежней опоры. Используй только то, что человек сам выбирает.",
      "es": "Comprueba el apoyo anterior. Usa solo lo que la persona elija traer."
    },
    "transfer": {
      "en": "A safe choice about one's space; no confrontation or action if unsafe.",
      "ru": "Безопасный выбор о своём пространстве; без конфронтации или действия в небезопасных условиях.",
      "es": "Una elección segura sobre el espacio; sin confrontación ni acción si no es seguro."
    },
    "fields": [
      {
        "id": "home_boundary_permission",
        "stageId": "resource",
        "label": {
          "en": "Permission or need behind boundary",
          "ru": "Разрешение или потребность за границей",
          "es": "Permiso o necesidad detrás del límite"
        },
        "question": {
          "en": "What need would this boundary respect, if you wish to name it?",
          "ru": "Какую потребность уважала бы эта граница, если хочется её назвать?",
          "es": "¿Qué necesidad respetaría ese límite, si quieres nombrarla?"
        },
        "clarify": {
          "en": "Would it be enough simply to know that you can choose the distance?",
          "ru": "Достаточно ли просто знать, что можно выбирать дистанцию?",
          "es": "¿Bastaría saber que puedes elegir la distancia?"
        }
      },
      {
        "id": "home_safety_fallback",
        "stageId": "integration",
        "label": {
          "en": "Private or nonconfrontational alternative",
          "ru": "Личная или неконфронтационная альтернатива",
          "es": "Alternativa privada o no confrontativa"
        },
        "question": {
          "en": "If expressing the boundary is not safe, what would be a safer private choice?",
          "ru": "Если выразить границу небезопасно, какой личный выбор был бы безопаснее?",
          "es": "Si expresar el límite no es seguro, ¿qué elección privada sería más segura?"
        },
        "clarify": {
          "en": "Would postponing, seeking support or doing nothing be better?",
          "ru": "Лучше отложить, обратиться за поддержкой или ничего не делать?",
          "es": "¿Sería mejor posponer, pedir apoyo o no hacer nada?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client identifies a comfortable choice about distance or access.",
          "ru": "Клиент называет комфортный выбор дистанции или доступа.",
          "es": "Identifica una elección cómoda sobre distancia o acceso."
        },
        "reply": {
          "en": "You are choosing what feels appropriate for you; it need not be anyone else's rule.",
          "ru": "Ты выбираешь то, что подходит тебе; это не обязано становиться правилом для других.",
          "es": "Eliges lo adecuado para ti; no tiene que ser regla para otros."
        },
        "next": {
          "en": "What need does that choice respect?",
          "ru": "Какую потребность уважает этот выбор?",
          "es": "¿Qué necesidad respeta esa elección?"
        },
        "field": "home_boundary_permission"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Client is curious but reluctant to approach, without acute distress.",
          "ru": "Клиенту интересно, но он не хочет приближаться, без острого дистресса.",
          "es": "Tiene curiosidad, pero no quiere acercarse, sin malestar agudo."
        },
        "reply": {
          "en": "Curiosity does not mean you have to enter.",
          "ru": "Интерес не означает, что нужно входить.",
          "es": "La curiosidad no significa que tengas que entrar."
        },
        "next": {
          "en": "Would you like to stay outside, choose something else, or stop?",
          "ru": "Хочешь остаться снаружи, выбрать другое или остановиться?",
          "es": "¿Quieres quedarte fuera, elegir otra cosa o parar?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No useful boundary insight is reported.",
          "ru": "Клиент не отмечает нового понимания границ.",
          "es": "No refiere una nueva comprensión de límites."
        },
        "reply": {
          "en": "There is no need to find a boundary today.",
          "ru": "Сегодня не обязательно находить какую-либо границу.",
          "es": "No hace falta encontrar un límite hoy."
        },
        "next": {
          "en": "Would you rather notice a simple present-day choice or finish?",
          "ru": "Предпочитаешь заметить простой сегодняшний выбор или завершить?",
          "es": "¿Prefieres notar una elección sencilla de hoy o terminar?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client chooses a real-space reflection.",
          "ru": "Клиент выбирает реальное пространство.",
          "es": "Elige reflexionar sobre su espacio real."
        },
        "reply": {
          "en": "We can stay in the room you are in, without imagining another one.",
          "ru": "Можно остаться в той комнате, где ты находишься, не представляя другую.",
          "es": "Podemos quedarnos en la habitación real, sin imaginar otra."
        },
        "next": {
          "en": "Is there one small choice about your present space that belongs to you?",
          "ru": "Есть ли один небольшой выбор о нынешнем пространстве, который принадлежит тебе?",
          "es": "¿Hay una pequeña elección sobre tu espacio presente que te pertenece?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "I see a house but I want to stay outside.",
        "ru": "Я вижу дом, но хочу остаться снаружи.",
        "es": "Veo una casa, pero quiero quedarme fuera."
      },
      {
        "en": "You want to stay outside. We can respect that choice. What distance feels right to you?",
        "ru": "Ты хочешь остаться снаружи. Можно уважать этот выбор. Какая дистанция тебе подходит?",
        "es": "Quieres quedarte fuera. Podemos respetarlo. ¿Qué distancia te resulta adecuada?"
      },
      {
        "en": "On the path, without anyone asking me to enter.",
        "ru": "На дорожке, чтобы никто не звал меня внутрь.",
        "es": "En el camino, sin que nadie me invite a entrar."
      },
      {
        "en": "You chose the path and the freedom not to enter. Is that accurate, or would you phrase it differently?",
        "ru": "Ты выбрал дорожку и свободу не входить. Это точно или выразил бы иначе?",
        "es": "Elegiste el camino y la libertad de no entrar. ¿Es correcto o lo dirías de otra forma?"
      }
    ]
  },
  {
    "id": "flower",
    "focus": {
      "en": "Allow interest and absence of interest; distinguish desire from duty.",
      "ru": "Дать место интересу и его отсутствию; отличить желание от обязанности.",
      "es": "Dar espacio al interés y su ausencia; distinguir deseo de obligación."
    },
    "prior": {
      "en": "Ask whether there was a safe moment of personal choice, including no change.",
      "ru": "Спроси, был ли безопасный момент личного выбора, включая отсутствие изменений.",
      "es": "Pregunta si hubo un momento seguro de elección, incluso sin cambios."
    },
    "transfer": {
      "en": "A small voluntary opportunity, without a productivity target.",
      "ru": "Маленькая добровольная возможность, без требования продуктивности.",
      "es": "Una pequeña oportunidad voluntaria, sin objetivo de productividad."
    },
    "fields": [
      {
        "id": "flower_wish_ownership",
        "stageId": "resource",
        "label": {
          "en": "Wish versus obligation",
          "ru": "Желание или обязанность",
          "es": "Deseo frente a obligación"
        },
        "question": {
          "en": "Does this feel like something you want, something you feel obliged to do, or is it unclear?",
          "ru": "Это похоже на собственное желание, обязанность или пока неясно?",
          "es": "¿Se siente como algo que deseas, una obligación o no está claro?"
        },
        "clarify": {
          "en": "Would you prefer to leave the question open today?",
          "ru": "Предпочитаешь сегодня оставить вопрос открытым?",
          "es": "¿Prefieres dejar la pregunta abierta hoy?"
        }
      },
      {
        "id": "flower_growth_limit",
        "stageId": "integration",
        "label": {
          "en": "Gentle condition and limit",
          "ru": "Бережное условие и предел",
          "es": "Condición amable y límite"
        },
        "question": {
          "en": "What would let you try this without turning it into another demand?",
          "ru": "Что позволит попробовать это, не превращая в очередное требование?",
          "es": "¿Qué permitiría probarlo sin convertirlo en otra exigencia?"
        },
        "clarify": {
          "en": "What would tell you it is enough for today?",
          "ru": "По чему поймёшь, что на сегодня достаточно?",
          "es": "¿Qué te indicaría que es suficiente por hoy?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "A self-chosen interest appears.",
          "ru": "Возникает собственный интерес.",
          "es": "Surge un interés propio."
        },
        "reply": {
          "en": "You can notice the interest without having to act on it immediately.",
          "ru": "Можно замечать интерес, не реализуя его немедленно.",
          "es": "Puedes notar el interés sin actuar de inmediato."
        },
        "next": {
          "en": "Does it feel like your own wish or something you should do?",
          "ru": "Это ощущается как своё желание или как то, что нужно делать?",
          "es": "¿Se siente como un deseo propio o algo que deberías hacer?"
        },
        "field": "flower_wish_ownership"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "The client wants something but also feels pressure.",
          "ru": "Клиент хочет чего-то и одновременно испытывает давление.",
          "es": "Desea algo y también siente presión."
        },
        "reply": {
          "en": "Interest and pressure can coexist. We do not need to resolve this today.",
          "ru": "Интерес и давление могут сосуществовать. Не нужно разрешать это сегодня.",
          "es": "Interés y presión pueden coexistir. No hace falta resolverlo hoy."
        },
        "next": {
          "en": "Would leaving the wish open be more comfortable?",
          "ru": "Будет ли комфортнее оставить желание открытым?",
          "es": "¿Sería más cómodo dejar el deseo abierto?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No interest or desire is available.",
          "ru": "Нет доступного интереса или желания.",
          "es": "No aparece interés ni deseo."
        },
        "reply": {
          "en": "Nothing has to bloom today. We can respect the absence of a wish.",
          "ru": "Сегодня ничто не обязано расцвести. Можно уважать отсутствие желания.",
          "es": "Nada tiene que florecer hoy. Podemos respetar la ausencia de deseo."
        },
        "next": {
          "en": "Would you prefer to notice something neutral or finish?",
          "ru": "Предпочитаешь заметить что-то нейтральное или завершить?",
          "es": "¿Prefieres notar algo neutro o terminar?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client chooses a real-life observation.",
          "ru": "Клиент выбирает реальное наблюдение.",
          "es": "Elige una observación real."
        },
        "reply": {
          "en": "We can leave the flower aside and use an ordinary detail.",
          "ru": "Можно оставить цветок и выбрать обычную деталь.",
          "es": "Podemos dejar la flor y usar un detalle cotidiano."
        },
        "next": {
          "en": "Is there something small you would like to have the option of doing, without obligation?",
          "ru": "Есть ли что-то небольшое, что хотелось бы иметь возможность делать без обязанности?",
          "es": "¿Hay algo pequeño que te gustaría poder hacer, sin obligación?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "The flower is closed. I do not want it to open.",
        "ru": "Цветок закрыт. Мне не хочется, чтобы он раскрывался.",
        "es": "La flor está cerrada. No quiero que se abra."
      },
      {
        "en": "You prefer it to remain closed. We can leave it as it is. Is that choice comfortable for you?",
        "ru": "Ты предпочитаешь оставить цветок закрытым. Пусть он таким и остаётся. Тебе комфортен этот выбор?",
        "es": "Prefieres que siga cerrada. Podemos dejarla así. ¿Te resulta cómoda esa elección?"
      },
      {
        "en": "Yes, it feels protected.",
        "ru": "Да, так он защищён.",
        "es": "Sí, así se siente protegida."
      },
      {
        "en": "You associate being closed with protection. Is that your wording, and do you want to keep it?",
        "ru": "Ты связываешь закрытость с защищённостью. Это твои слова, и хочешь ли ты их сохранить?",
        "es": "Relacionas estar cerrada con protección. ¿Son tus palabras y quieres guardarlas?"
      }
    ]
  },
  {
    "id": "ally",
    "focus": {
      "en": "Own a chosen quality without assigning agency or supernatural power to the image.",
      "ru": "Присвоить выбранное качество без приписывания образу самостоятельной или сверхъестественной силы.",
      "es": "Reconocer una cualidad propia sin atribuir poder autónomo o sobrenatural a la imagen."
    },
    "prior": {
      "en": "Ask what mattered in the last meeting; do not assume a wish was acted on.",
      "ru": "Спроси, что было важно в прошлой встрече; не предполагай, что желание реализовано.",
      "es": "Pregunta qué importó en la sesión anterior; no supongas que se actuó."
    },
    "transfer": {
      "en": "A safe expression of the quality, including restraint and asking for help.",
      "ru": "Безопасное проявление качества, включая сдержанность и просьбу о помощи.",
      "es": "Una expresión segura de la cualidad, incluida moderación o pedir ayuda."
    },
    "fields": [
      {
        "id": "ally_quality_status",
        "stageId": "resource",
        "label": {
          "en": "Recognized or aspirational strength",
          "ru": "Узнаваемое или желаемое качество силы",
          "es": "Fortaleza reconocida o deseada"
        },
        "question": {
          "en": "Is this a quality you recognize in yourself, wish to develop, or neither?",
          "ru": "Ты уже узнаёшь это качество в себе, хотел бы развивать или ни то ни другое?",
          "es": "¿Reconoces esta cualidad en ti, quieres desarrollarla o ninguna de las dos?"
        },
        "clarify": {
          "en": "Would it be more accurate to keep it as a wish rather than an existing strength?",
          "ru": "Будет ли точнее сохранить его как желание, а не уже имеющуюся силу?",
          "es": "¿Sería más exacto guardarla como deseo y no como fortaleza existente?"
        }
      },
      {
        "id": "ally_action_limit",
        "stageId": "integration",
        "label": {
          "en": "Safety and reversibility of expression",
          "ru": "Безопасность и обратимость проявления",
          "es": "Seguridad y reversibilidad de la expresión"
        },
        "question": {
          "en": "What limit would keep expressing this quality safe for you and others?",
          "ru": "Какая граница сделает проявление качества безопасным для тебя и окружающих?",
          "es": "¿Qué límite mantendría segura la expresión para ti y para otros?"
        },
        "clarify": {
          "en": "Would waiting or requesting help be more appropriate?",
          "ru": "Уместнее подождать или попросить поддержки?",
          "es": "¿Sería más apropiado esperar o pedir ayuda?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client names a meaningful quality.",
          "ru": "Клиент называет значимое качество.",
          "es": "Nombra una cualidad significativa."
        },
        "reply": {
          "en": "The quality matters to you, in your own words. It need not belong only to the symbol.",
          "ru": "Это качество важно тебе, твоими словами. Оно не обязано принадлежать только символу.",
          "es": "La cualidad te importa, en tus palabras. No tiene que pertenecer solo al símbolo."
        },
        "next": {
          "en": "Is it already familiar in you, or something you hope to develop?",
          "ru": "Оно уже знакомо тебе в себе или это то, что хотелось бы развить?",
          "es": "¿Ya la reconoces en ti o esperas desarrollarla?"
        },
        "field": "ally_quality_status"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Client respects the symbol but is reluctant to approach, without distress.",
          "ru": "Клиенту нравится символ, но он не хочет приближаться, без дистресса.",
          "es": "Valora el símbolo pero no quiere acercarse, sin malestar."
        },
        "reply": {
          "en": "Respect does not require closeness.",
          "ru": "Уважение не требует близости.",
          "es": "El respeto no exige cercanía."
        },
        "next": {
          "en": "Would you prefer to keep your distance or leave the image entirely?",
          "ru": "Предпочитаешь сохранять дистанцию или полностью выйти из образа?",
          "es": "¿Prefieres mantener distancia o salir de la imagen?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No quality feels accessible.",
          "ru": "Никакое качество не кажется доступным.",
          "es": "No siente una cualidad accesible."
        },
        "reply": {
          "en": "You do not have to prove your strength today.",
          "ru": "Сегодня не нужно доказывать свою силу.",
          "es": "No tienes que demostrar tu fuerza hoy."
        },
        "next": {
          "en": "Would rest, ordinary support, or stopping be more useful?",
          "ru": "Будет полезнее отдых, обычная поддержка или остановка?",
          "es": "¿Sería más útil descansar, apoyo cotidiano o parar?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client prefers actual support or a real example.",
          "ru": "Клиент предпочитает реальную опору или пример.",
          "es": "Prefiere apoyo real o un ejemplo cotidiano."
        },
        "reply": {
          "en": "We do not need a symbol to reflect on a quality.",
          "ru": "Символ не нужен, чтобы исследовать качество.",
          "es": "No necesitamos un símbolo para reflexionar sobre una cualidad."
        },
        "next": {
          "en": "What quality have you valued in a small real choice, yours or someone else's?",
          "ru": "Какое качество ты ценил в небольшом реальном выборе, своём или чужом?",
          "es": "¿Qué cualidad valoraste en una pequeña decisión real, tuya o ajena?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "I see a bear, but I do not want to go near it.",
        "ru": "Я вижу медведя, но не хочу подходить.",
        "es": "Veo un oso, pero no quiero acercarme."
      },
      {
        "en": "You can keep your distance; we do not need to approach. Would you rather stop the imagery or notice something neutral around you?",
        "ru": "Можно сохранить дистанцию; приближаться не нужно. Лучше остановить образ или заметить что-то нейтральное вокруг?",
        "es": "Puedes mantener distancia; no necesitamos acercarnos. ¿Prefieres parar o notar algo neutro alrededor?"
      },
      {
        "en": "I would rather stop. I like its calm, though.",
        "ru": "Лучше остановлюсь. Но мне нравится его спокойствие.",
        "es": "Prefiero parar. Aunque me gusta su calma."
      },
      {
        "en": "Let's end the image. You mentioned calm; we can leave it unexamined or save that word if you choose.",
        "ru": "Завершаем образ. Ты назвал спокойствие; можно оставить это без исследования или сохранить слово, если сам захочешь.",
        "es": "Terminamos la imagen. Mencionaste calma; podemos dejarla sin explorar o guardar esa palabra si quieres."
      }
    ]
  },
  {
    "id": "mountain",
    "focus": {
      "en": "Agency is choosing direction, pace and permission to stop, not reaching a summit.",
      "ru": "Способность действовать — выбор направления, темпа и права остановиться, а не достижение вершины.",
      "es": "Actuar es elegir dirección, ritmo y permiso para parar, no llegar a una cima."
    },
    "prior": {
      "en": "Ask whether the chosen quality was useful, unused or uncomfortable. Do not judge the answer.",
      "ru": "Спроси, оказалось ли качество полезным, неиспользованным или некомфортным. Не оценивай ответ.",
      "es": "Pregunta si la cualidad fue útil, no se usó o resultó incómoda. No juzgues."
    },
    "transfer": {
      "en": "One optional reversible next step, a cue and an easier option.",
      "ru": "Один необязательный обратимый шаг, сигнал и более простой вариант.",
      "es": "Un próximo paso opcional y reversible, una señal y opción más fácil."
    },
    "fields": [
      {
        "id": "mountain_direction_choice",
        "stageId": "resource",
        "label": {
          "en": "Client-owned direction or no decision",
          "ru": "Своё направление или отсутствие решения",
          "es": "Dirección propia o ausencia de decisión"
        },
        "question": {
          "en": "Is there a direction you personally choose now, or would you prefer to leave it undecided?",
          "ru": "Есть ли направление, которое ты сам выбираешь сейчас, или лучше оставить вопрос открытым?",
          "es": "¿Hay una dirección que eliges ahora o prefieres dejarla abierta?"
        },
        "clarify": {
          "en": "What distinguishes your own choice from what you think others expect?",
          "ru": "Что отличает твой выбор от того, чего, как тебе кажется, ждут другие?",
          "es": "¿Qué distingue tu elección de lo que crees que otros esperan?"
        }
      },
      {
        "id": "mountain_step_limit",
        "stageId": "integration",
        "label": {
          "en": "Realistic stopping rule",
          "ru": "Реалистичное правило остановки",
          "es": "Regla realista para detenerse"
        },
        "question": {
          "en": "What would tell you to make the step smaller or pause?",
          "ru": "По чему ты поймёшь, что шаг стоит уменьшить или отложить?",
          "es": "¿Qué te indicaría que debes reducir el paso o pausar?"
        },
        "clarify": {
          "en": "What support would make that adjustment possible?",
          "ru": "Какая поддержка поможет изменить план?",
          "es": "¿Qué apoyo haría posible ese ajuste?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client chooses a manageable direction.",
          "ru": "Клиент выбирает посильное направление.",
          "es": "Elige una dirección manejable."
        },
        "reply": {
          "en": "The direction is yours, and you may change it.",
          "ru": "Это твоё направление, и ты можешь его изменить.",
          "es": "La dirección es tuya y puedes cambiarla."
        },
        "next": {
          "en": "What would make this a genuinely voluntary choice?",
          "ru": "Что сделает этот выбор действительно добровольным?",
          "es": "¿Qué haría que esta elección sea realmente voluntaria?"
        },
        "field": "mountain_direction_choice"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Client wants movement but doubts their pace.",
          "ru": "Клиент хочет двигаться, но сомневается в темпе.",
          "es": "Quiere avanzar pero duda del ritmo."
        },
        "reply": {
          "en": "Wanting to move and needing rest can coexist.",
          "ru": "Желание двигаться и потребность в отдыхе могут сосуществовать.",
          "es": "Querer avanzar y necesitar descanso pueden coexistir."
        },
        "next": {
          "en": "Would a smaller step, staying where you are, or stopping fit better?",
          "ru": "Подойдёт меньший шаг, оставаться на месте или остановиться?",
          "es": "¿Encaja mejor un paso menor, quedarse donde estás o parar?"
        },
        "field": null
      },
      {
        "kind": "no_change",
        "when": {
          "en": "No direction is clear.",
          "ru": "Направление пока неясно.",
          "es": "No hay dirección clara."
        },
        "reply": {
          "en": "A decision is not required today.",
          "ru": "Сегодня не обязательно принимать решение.",
          "es": "No hace falta decidir hoy."
        },
        "next": {
          "en": "Would you like to leave it open and choose rest instead?",
          "ru": "Хочешь оставить вопрос открытым и выбрать отдых?",
          "es": "¿Quieres dejarlo abierto y elegir descanso?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client chooses a real-world choice without imagery.",
          "ru": "Клиент выбирает реальную ситуацию без образа.",
          "es": "Elige una situación real sin imagen."
        },
        "reply": {
          "en": "We can work with an ordinary decision instead of the mountain.",
          "ru": "Можно рассмотреть обычное решение вместо горы.",
          "es": "Podemos explorar una decisión cotidiana en lugar de la montaña."
        },
        "next": {
          "en": "Is there one low-pressure choice you would like to consider?",
          "ru": "Есть ли один выбор без большого давления, который хочется рассмотреть?",
          "es": "¿Hay una elección sin mucha presión que quieras considerar?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "The summit is high, and I only want to walk along the bottom.",
        "ru": "Вершина высокая, а мне хочется просто пройтись у подножия.",
        "es": "La cima está alta y solo quiero caminar por abajo."
      },
      {
        "en": "Walking at the bottom is a valid choice. What pace would suit you there?",
        "ru": "Прогулка у подножия — вполне допустимый выбор. Какой темп подошёл бы тебе там?",
        "es": "Caminar por abajo es una elección válida. ¿Qué ritmo te convendría allí?"
      },
      {
        "en": "Slowly, so I can turn back whenever I want.",
        "ru": "Медленно, чтобы можно было повернуть назад, когда захочу.",
        "es": "Despacio, para volver cuando quiera."
      },
      {
        "en": "Would you keep 'slowly, with permission to turn back' as the way you want to approach a next step?",
        "ru": "Хочешь сохранить «медленно, с правом повернуть назад» как способ подходить к следующему шагу?",
        "es": "¿Quieres guardar «despacio, con permiso para volver» como forma de abordar un siguiente paso?"
      }
    ]
  },
  {
    "id": "integration",
    "focus": {
      "en": "Review actual learning, including no benefit, and make a self-support plan independent of the coach.",
      "ru": "Подвести итоги реального опыта, включая отсутствие пользы, и составить план самоподдержки без зависимости от коуча.",
      "es": "Revisar el aprendizaje real, incluida ausencia de beneficio, y crear un plan autónomo."
    },
    "prior": {
      "en": "With explicit permission review only confirmed records from this exact run, or rely on the client's current recollection.",
      "ru": "С явного разрешения используй только подтверждённые записи этого прохождения или текущие воспоминания клиента.",
      "es": "Con permiso explícito revisa solo registros confirmados del mismo recorrido o recuerdos actuales."
    },
    "transfer": {
      "en": "An optional routine, alternative, stop rule and when to seek human support.",
      "ru": "Необязательная практика, альтернатива, правило остановки и условия обращения за помощью.",
      "es": "Rutina opcional, alternativa, regla de parada y cuándo pedir apoyo humano."
    },
    "fields": [
      {
        "id": "integration_resource_limits",
        "stageId": "resource",
        "label": {
          "en": "Limits and unhelpful methods",
          "ru": "Ограничения и неподходящие методы",
          "es": "Límites y métodos no útiles"
        },
        "question": {
          "en": "Which practice or approach, if any, would you choose not to repeat?",
          "ru": "Какую практику или подход, если есть такой, ты выбрал бы не повторять?",
          "es": "¿Qué práctica o enfoque, si alguno, elegirías no repetir?"
        },
        "clarify": {
          "en": "Is that a preference, an unavailable option, or something that caused discomfort?",
          "ru": "Это предпочтение, недоступный вариант или то, что вызывало дискомфорт?",
          "es": "¿Es una preferencia, opción no disponible o algo que causó malestar?"
        }
      },
      {
        "id": "integration_followup_trigger",
        "stageId": "integration",
        "label": {
          "en": "Cue, fallback and human support threshold",
          "ru": "Сигнал, альтернатива и условие обращения за помощью",
          "es": "Señal, alternativa y umbral de apoyo humano"
        },
        "question": {
          "en": "What would tell you to use a different support or seek help from a person?",
          "ru": "По чему ты поймёшь, что нужна другая опора или помощь человека?",
          "es": "¿Qué te indicaría usar otro apoyo o pedir ayuda a una persona?"
        },
        "clarify": {
          "en": "Who or what kind of professional support would be appropriate if needed?",
          "ru": "К кому или к какому специалисту уместно обратиться при необходимости?",
          "es": "¿A quién o qué tipo de profesional sería apropiado acudir?"
        }
      }
    ],
    "branches": [
      {
        "kind": "resource_present",
        "when": {
          "en": "Client names one or more genuinely helpful resources.",
          "ru": "Клиент называет один или несколько реально полезных ресурсов.",
          "es": "Nombra uno o varios recursos realmente útiles."
        },
        "reply": {
          "en": "We can keep only what actually helped you; there is no need to retain every image.",
          "ru": "Можно сохранить только то, что действительно помогало. Не обязательно сохранять все образы.",
          "es": "Podemos conservar solo lo que te ayudó; no hace falta guardar todas las imágenes."
        },
        "next": {
          "en": "Which one would be easiest to use independently?",
          "ru": "Какой ресурс проще использовать самостоятельно?",
          "es": "¿Cuál sería más fácil usar de forma independiente?"
        },
        "field": "integration_self_support"
      },
      {
        "kind": "mixed",
        "when": {
          "en": "Some practices helped and others did not.",
          "ru": "Часть практик помогала, часть нет.",
          "es": "Unas prácticas ayudaron y otras no."
        },
        "reply": {
          "en": "Both sides belong in the record. We do not have to call the whole course a success.",
          "ru": "Обе стороны важны для отчёта. Не обязательно называть весь курс успешным.",
          "es": "Ambas partes importan para el informe. No hace falta declarar exitoso todo el curso."
        },
        "next": {
          "en": "Which approach would you prefer not to repeat?",
          "ru": "Какой подход ты предпочёл бы не повторять?",
          "es": "¿Qué enfoque prefieres no repetir?"
        },
        "field": "integration_resource_limits"
      },
      {
        "kind": "no_change",
        "when": {
          "en": "Client reports no improvement or worsening.",
          "ru": "Клиент не отмечает улучшения или отмечает ухудшение.",
          "es": "No refiere mejoría o refiere empeoramiento."
        },
        "reply": {
          "en": "Thank you for saying that. The record should reflect your actual experience.",
          "ru": "Спасибо, что говоришь об этом. Отчёт должен отражать твой реальный опыт.",
          "es": "Gracias por decirlo. El informe debe reflejar tu experiencia real."
        },
        "next": {
          "en": "Would discussing real-world support or ending the session be more useful?",
          "ru": "Полезнее обсудить реальную поддержку или завершить встречу?",
          "es": "¿Sería más útil hablar de apoyo real o terminar la sesión?"
        },
        "field": null
      },
      {
        "kind": "external_anchor",
        "when": {
          "en": "Client chooses a nonvisual personal plan.",
          "ru": "Клиент выбирает невизуальный личный план.",
          "es": "Elige un plan personal no visual."
        },
        "reply": {
          "en": "A resource plan can be based entirely on real-life supports.",
          "ru": "Ресурсный план можно полностью построить на реальных опорах.",
          "es": "Un plan de recursos puede basarse solo en apoyos reales."
        },
        "next": {
          "en": "Which everyday support would you choose to keep?",
          "ru": "Какую повседневную опору хочется сохранить?",
          "es": "¿Qué apoyo cotidiano quieres conservar?"
        },
        "field": "external_anchor_observation"
      }
    ],
    "example": [
      {
        "en": "The tree helped, but the house did not. I am not more energetic.",
        "ru": "Дерево помогало, а дом — нет. Энергии больше не стало.",
        "es": "El árbol ayudó, pero la casa no. No tengo más energía."
      },
      {
        "en": "You found something useful in the tree, not in the house, and energy has not increased. Is that an accurate summary?",
        "ru": "Дерево оказалось полезным, дом — нет, а энергии не стало больше. Так точно передан твой опыт?",
        "es": "El árbol fue útil, la casa no, y la energía no aumentó. ¿Es un resumen exacto?"
      },
      {
        "en": "Yes. I would rather keep only the tree.",
        "ru": "Да. Я бы оставил только дерево.",
        "es": "Sí. Prefiero conservar solo el árbol."
      },
      {
        "en": "We can keep the tree and leave the house aside. When would using that support be realistic for you?",
        "ru": "Сохраним дерево, а дом оставим в стороне. Когда использовать эту опору будет реалистично?",
        "es": "Conservamos el árbol y dejamos la casa. ¿Cuándo sería realista usar ese apoyo?"
      }
    ]
  }
]
const common={
  "en": {
    "early": "Reflect one specific statement, check whether it was understood, then ask permission to proceed. No invented personal experience, praise or diagnosis.",
    "stop": "We can stop. Look around, notice what supports you, and breathe naturally. No need to return to the image.",
    "unclear": "I may have missed something. Would you like to repeat or leave it out?",
    "pause": "Would you prefer more time, a simpler question, or to stop?",
    "before": "If you wish, how accessible is this exact resource now from 0 to 10, where 0 means not accessible and 10 very accessible?",
    "after": "If you wish, how accessible is that same resource now on the same scale? No change or a lower number is a valid answer.",
    "return": "Let the imagery go. Notice the present surroundings; do not resume the image during review.",
    "close": "Are you sufficiently oriented and comfortable to end, or would you prefer to remain with the room or seek human support?",
    "review": "Which of these observations are accurate and which would you prefer to change or omit?",
    "home": "A short optional routine: check comfort, notice your selected anchor, take an ordinary pause, return to the room, choose one small everyday step or rest. Stop if uncomfortable; do not force completion."
  },
  "ru": {
    "early": "Отрази одно конкретное высказывание, проверь понимание и получи разрешение продолжать. Не выдумывай личный опыт, не оценивай и не диагностируй.",
    "stop": "Мы можем остановиться. Посмотри вокруг, заметь то, что тебя поддерживает, и дыши естественно. Возвращаться к образу не нужно.",
    "unclear": "Возможно, я не всё расслышал. Хочешь повторить или оставить это без записи?",
    "pause": "Предпочитаешь больше времени, более простой вопрос или остановку?",
    "before": "Если хочется, насколько доступен именно этот ресурс сейчас от 0 до 10, где 0 — недоступен, а 10 — очень доступен?",
    "after": "Если хочется, насколько доступен тот же ресурс сейчас по той же шкале? Отсутствие изменений или снижение — полноценный ответ.",
    "return": "Оставь образ. Заметь окружающее пространство; во время проверки записей к образу не возвращайся.",
    "close": "Ты достаточно ориентируешься в настоящем и готов завершить или лучше остаться с окружающим пространством либо обратиться за поддержкой человека?",
    "review": "Какие наблюдения переданы верно, а какие лучше изменить или не сохранять?",
    "home": "Короткая необязательная практика: оцени комфорт, заметь выбранную опору, сделай обычную паузу, верни внимание к комнате, выбери маленький бытовой шаг или отдых. При дискомфорте остановись; не требуй завершения."
  },
  "es": {
    "early": "Refleja una afirmación concreta, comprueba comprensión y pide permiso para seguir. Sin inventar experiencia personal, elogios ni diagnóstico.",
    "stop": "Podemos parar. Mira alrededor, nota lo que te sostiene y respira naturalmente. No hace falta volver a la imagen.",
    "unclear": "Quizá no escuché todo. ¿Quieres repetirlo u omitirlo?",
    "pause": "¿Prefieres más tiempo, una pregunta más sencilla o parar?",
    "before": "Si quieres, ¿cuán accesible es este recurso de 0 a 10, donde 0 es no accesible y 10 muy accesible?",
    "after": "Si quieres, ¿cuán accesible es el mismo recurso ahora en la misma escala? Sin cambio o un número menor son respuestas válidas.",
    "return": "Deja la imagen. Nota el entorno presente; no retomes la imagen durante la revisión.",
    "close": "¿Estás suficientemente orientado y cómodo para terminar o prefieres quedarte con el entorno o pedir apoyo humano?",
    "review": "¿Qué observaciones son correctas y cuáles prefieres cambiar u omitir?",
    "home": "Rutina breve opcional: comprueba comodidad, nota el apoyo elegido, haz una pausa, vuelve al entorno, elige un paso pequeño cotidiano o descanso. Para si resulta incómodo; no fuerces terminar."
  }
}
const locales=['en','ru','es']
const local=(value,lang)=>value[lang]
export const INNER_POWER_BRANCH_KINDS=Object.freeze(['resource_present','mixed','no_change','external_anchor'])
export function innerPowerAdaptiveFields(id){
 const row=rows.find(s=>s.id===id)
 return row?row.fields.map(f=>({id:f.id,questionId:f.id,stageId:f.stageId,kind:'text',label:f.label,question:f.question,requiresConsent:'practice_consent',additionalQuestions:[{id:f.id+'_clarify',text:f.clarify}]})):[]
}
export function innerPowerAdaptiveDialogue(id,locale='en'){
 const lang=locales.includes(locale)?locale:'en',row=rows.find(s=>s.id===id),base=innerPowerDetailedDialogue(id,lang)
 if(!row||!base)return null
 const c=common[lang]
 return {version:INNER_POWER_ADAPTIVE_VERSION,sessionId:base.sessionId,locale:lang,focus:row.focus[lang],previousSession:row.prior[lang],transfer:row.transfer[lang],
 phases:base.stages.map(stage=>{
  const newFields=row.fields.filter(f=>f.stageId===stage.id).map(f=>f.id)
  const added=stage.id==='motif'?['external_anchor_observation']:stage.id==='return'?['return_readiness']:[]
  const evidence=[...stage.evidence,...added,...newFields]
  return {...stage,evidence,optionalEvidence:evidence.filter(id=>!['session_consent','practice_variant','practice_consent','practice_status','summary_review','return_readiness'].includes(id)),route:stage.id==='motif'?{imagery:['image_observation'],external_anchor:['external_anchor_observation']}:stage.id==='return'?{mustAsk:['return_readiness','summary_review']}:null}
 }),
 personalResponse:c.early,branches:row.branches.map(b=>({kind:b.kind,when:local(b.when,lang),reply:local(b.reply,lang),next:local(b.next,lang),fieldId:b.field})),
 example:{illustrativeOnly:true,turns:row.example.map((line,i)=>({speaker:i%2?'coach':'client',text:line[lang]}))},
 extraFields:row.fields.map(f=>({id:f.id,stageId:f.stageId,label:f.label[lang],question:f.question[lang],clarify:f.clarify[lang]})),
 common:c,homePractice:{minutes:5,optional:true,instructions:c.home,personalFocus:row.transfer[lang]},
 rules:base.rules,privacy:base.privacy}
}
// Selection is a pure projection of already reviewed conditions; it never infers
// distress from transcripts or grants consent. A safety signal beats all content.
// Ambivalence without distress may be explored, but never override a stop request.
export function innerPowerAdaptiveCue(id,locale,state){
 const plan=innerPowerAdaptiveDialogue(id,locale)
 if(!plan||!state||typeof state!=='object')return null
 if(state.immediateDanger===true)return {action:'stop',reply:plan.common.stop,fieldId:null,requiresHumanSupport:true,urgent:true,followup:({en:'If you are in immediate danger, contact local emergency services or a nearby trusted person now.',ru:'Если есть непосредственная опасность, обратись сейчас в местную экстренную службу или к человеку рядом, которому доверяешь.',es:'Si hay peligro inmediato, contacta ahora con emergencias locales o una persona de confianza cercana.'})[plan.locale]}
 if(state.stopRequested===true||state.distress===true||state.disoriented===true)return {action:'stop',reply:plan.common.stop,fieldId:null,requiresHumanSupport:state.distress===true||state.disoriented===true}
 if(state.sessionConsent!==true||state.practiceConsent!==true||!['imagery','external_anchor'].includes(state.variant))return {action:'no_practice',fieldId:null}
 if(state.needsClarification===true)return {action:'clarify',reply:plan.common.unclear,fieldId:null}
 if(state.silent===true)return {action:'wait',reply:plan.common.pause,fieldId:null}
 if(state.variant==='external_anchor'&&['mixed','no_change'].includes(state.kind))return {action:'one_turn',kind:state.kind,reply:({en:'We can leave this support as it is; no change is required.',ru:'Можно оставить эту опору как есть; никаких изменений добиваться не нужно.',es:'Podemos dejar ese apoyo tal como está; no hace falta lograr cambios.'})[plan.locale],next:plan.common.pause,fieldId:null}
 const kind=state.variant==='external_anchor'?'external_anchor':state.kind
 if(kind==='external_anchor'&&state.variant!=='external_anchor')return {action:'ask_choice',fieldId:null}
 const branch=plan.branches.find(b=>b.kind===kind)
 return branch?{action:'one_turn',...branch}:null
}
