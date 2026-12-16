// Authored dialogue and private field contracts. No provider/token/DB activation.
import {innerPowerSessionScenario} from './inner-power-session-scenarios.mjs'
export const INNER_POWER_DIALOGUE_VERSION='hh-inner-power-dialogue-v3'
const sessions=[
  {
    "id": "meadow",
    "opening": {
      "en": "Welcome. Our first meeting is about finding a little room for yourself, without having to achieve anything.",
      "ru": "Рад нашей первой встрече. Сегодня мы попробуем найти немного пространства для себя, где не нужно ничего достигать.",
      "es": "Bienvenido. Hoy buscaremos un poco de espacio para ti, sin tener que lograr nada."
    },
    "bridge": {
      "en": "We can explore a meadow or simply notice a comfortable detail around you.",
      "ru": "Можно исследовать образ луга или просто заметить комфортную деталь вокруг.",
      "es": "Podemos explorar un prado o notar un detalle cómodo del entorno."
    },
    "reflection": {
      "en": "Reflect the person's actual description of comfort or discomfort; acknowledge their right not to change anything.",
      "ru": "Отрази именно то, как клиент описал комфорт или дискомфорт; подчеркни право ничего не менять.",
      "es": "Refleja su descripción real de comodidad o malestar; reconoce su derecho a no cambiar nada."
    },
    "noImage": {
      "en": "No image is needed. Is there one neutral thing in the room that you can notice?",
      "ru": "Образ не обязателен. Есть ли в комнате нейтральная деталь, которую можно заметить?",
      "es": "No hace falta una imagen. ¿Hay un detalle neutro de la habitación que puedas notar?"
    },
    "fields": [
      {
        "id": "meadow_setting",
        "stageId": "dialogue",
        "label": {
          "en": "Meadow as experienced",
          "ru": "Обстановка луга",
          "es": "Entorno del prado"
        },
        "question": {
          "en": "What is the first detail you notice in your meadow?",
          "ru": "Какую первую деталь ты замечаешь на своём лугу?",
          "es": "¿Qué primer detalle notas en tu prado?"
        },
        "clarify": {
          "en": "Is that something you see, sense, or simply know?",
          "ru": "Ты это видишь, ощущаешь или просто знаешь?",
          "es": "¿Lo ves, lo sientes o simplemente lo sabes?"
        }
      },
      {
        "id": "meadow_comfort_choice",
        "stageId": "dialogue",
        "label": {
          "en": "Chosen place or distance",
          "ru": "Выбранное место или дистанция",
          "es": "Lugar o distancia elegida"
        },
        "question": {
          "en": "Where, if anywhere, would you choose to be in this scene?",
          "ru": "Где, если хочется, ты выбрал бы находиться в этом пространстве?",
          "es": "¿Dónde, si quieres, elegirías estar en este espacio?"
        },
        "clarify": {
          "en": "Would you rather stay where you are or keep some distance?",
          "ru": "Тебе больше хочется остаться здесь или сохранить дистанцию?",
          "es": "¿Prefieres quedarte ahí o mantener cierta distancia?"
        }
      },
      {
        "id": "meadow_rest_permission",
        "stageId": "resource",
        "label": {
          "en": "Permission to rest",
          "ru": "Разрешение на отдых",
          "es": "Permiso para descansar"
        },
        "question": {
          "en": "What, if anything, allows you to do a little less right now?",
          "ru": "Что, если что-то, позволяет тебе сейчас немного меньше от себя требовать?",
          "es": "¿Qué, si algo, te permite exigirte un poco menos ahora?"
        },
        "clarify": {
          "en": "What words would express that permission in your own way?",
          "ru": "Какими своими словами ты выразил бы это разрешение?",
          "es": "¿Con qué palabras propias expresarías ese permiso?"
        }
      },
      {
        "id": "meadow_daily_cue",
        "stageId": "integration",
        "label": {
          "en": "Everyday cue for rest",
          "ru": "Повседневный сигнал для отдыха",
          "es": "Señal cotidiana para descansar"
        },
        "question": {
          "en": "When in an ordinary day would you like to remember that permission?",
          "ru": "В какой обычный момент дня ты хотел бы вспомнить об этом разрешении?",
          "es": "¿En qué momento cotidiano te gustaría recordar ese permiso?"
        },
        "clarify": {
          "en": "What would be a small, realistic version of that rest?",
          "ru": "Как выглядел бы маленький, реально доступный вариант отдыха?",
          "es": "¿Cuál sería una versión pequeña y realista de ese descanso?"
        }
      }
    ]
  },
  {
    "id": "spring",
    "opening": {
      "en": "Today we will explore what replenishes you, without demanding that you feel more energetic.",
      "ru": "Сегодня мы исследуем то, что помогает тебе восстанавливаться, не требуя, чтобы энергии стало больше прямо сейчас.",
      "es": "Hoy exploraremos lo que te repone, sin exigirte más energía."
    },
    "bridge": {
      "en": "If the meadow was useful, you may keep its feeling of comfort as you notice a stream.",
      "ru": "Если луг оказался полезным, можно сохранить ощущение комфорта и обратить внимание на ручей.",
      "es": "Si el prado te sirvió, puedes conservar esa comodidad al notar un arroyo."
    },
    "reflection": {
      "en": "Notice whether the person describes depletion, restoration or no change. Do not equate imagery with physical healing.",
      "ru": "Отрази, говорит ли клиент об истощении, восстановлении или отсутствии изменений. Не приравнивай образ к физическому исцелению.",
      "es": "Refleja si habla de agotamiento, recuperación o ausencia de cambios. No equipares imágenes con curación física."
    },
    "noImage": {
      "en": "We can leave the stream aside. What is one ordinary activity that sometimes helps you recover?",
      "ru": "Оставим ручей в стороне. Какое обычное занятие иногда помогает тебе восстановиться?",
      "es": "Podemos dejar el arroyo. ¿Qué actividad cotidiana te ayuda a recuperarte a veces?"
    },
    "fields": [
      {
        "id": "spring_water_quality",
        "stageId": "dialogue",
        "label": {
          "en": "Observed water",
          "ru": "Наблюдаемые качества воды",
          "es": "Agua observada"
        },
        "question": {
          "en": "What do you notice about the water or its movement?",
          "ru": "Что ты замечаешь в воде или её движении?",
          "es": "¿Qué notas del agua o de su movimiento?"
        },
        "clarify": {
          "en": "Which detail matters most to you, if any?",
          "ru": "Какая деталь для тебя важнее всего, если есть такая?",
          "es": "¿Qué detalle te importa más, si alguno?"
        }
      },
      {
        "id": "spring_contact_choice",
        "stageId": "dialogue",
        "label": {
          "en": "Comfortable contact with source",
          "ru": "Комфортная форма контакта с источником",
          "es": "Contacto cómodo con el manantial"
        },
        "question": {
          "en": "How would you prefer to relate to the water, if at all?",
          "ru": "Как тебе хочется взаимодействовать с водой, если вообще хочется?",
          "es": "¿Cómo prefieres relacionarte con el agua, si quieres hacerlo?"
        },
        "clarify": {
          "en": "Would observing from a distance be more comfortable?",
          "ru": "Было бы комфортнее просто наблюдать с расстояния?",
          "es": "¿Sería más cómodo observar desde lejos?"
        }
      },
      {
        "id": "spring_restorative_quality",
        "stageId": "resource",
        "label": {
          "en": "Restorative quality",
          "ru": "Качество восстановления",
          "es": "Cualidad reparadora"
        },
        "question": {
          "en": "Is there any quality of replenishment you recognize here?",
          "ru": "Узнаёшь ли ты здесь какое-то качество восстановления?",
          "es": "¿Reconoces alguna cualidad reparadora aquí?"
        },
        "clarify": {
          "en": "What lets you know it is helpful, or that it is not?",
          "ru": "По чему ты замечаешь, что это помогает или не помогает?",
          "es": "¿Cómo notas si te ayuda o no?"
        }
      },
      {
        "id": "spring_recovery_plan",
        "stageId": "integration",
        "label": {
          "en": "Available recovery activity",
          "ru": "Доступный способ восстановления",
          "es": "Actividad reparadora disponible"
        },
        "question": {
          "en": "What real activity might offer a similar kind of support today?",
          "ru": "Какое реальное занятие сегодня может дать похожую поддержку?",
          "es": "¿Qué actividad real podría ofrecer un apoyo parecido hoy?"
        },
        "clarify": {
          "en": "If that is unavailable, what smaller alternative could you choose?",
          "ru": "Если это недоступно, какую более простую альтернативу можно выбрать?",
          "es": "Si no está disponible, ¿qué alternativa más pequeña elegirías?"
        }
      }
    ]
  },
  {
    "id": "tree",
    "opening": {
      "en": "Today our focus is support and stability, not being strong all the time.",
      "ru": "Сегодня наша тема — опора и устойчивость, а не необходимость всегда быть сильным.",
      "es": "Hoy nos centramos en el apoyo y la estabilidad, no en ser fuerte siempre."
    },
    "bridge": {
      "en": "Recall only a helpful quality from the previous session if you choose; then let a tree appear as it is.",
      "ru": "Если хочется, вспомни полезное качество прошлой встречи; затем позволь дереву появиться таким, какое оно есть.",
      "es": "Recuerda solo una cualidad útil de la sesión anterior si quieres; deja aparecer un árbol tal como es."
    },
    "reflection": {
      "en": "Reflect the person's description of what supports them; avoid judging the tree's appearance or roots.",
      "ru": "Отрази описанную клиентом опору; не оценивай внешний вид дерева или его корней.",
      "es": "Refleja el apoyo descrito; no juzgues el aspecto ni las raíces del árbol."
    },
    "noImage": {
      "en": "You can keep your eyes open. What surface is supporting you right now?",
      "ru": "Можно оставить глаза открытыми. Какая поверхность поддерживает тебя прямо сейчас?",
      "es": "Puedes mantener los ojos abiertos. ¿Qué superficie te sostiene ahora?"
    },
    "fields": [
      {
        "id": "tree_form",
        "stageId": "dialogue",
        "label": {
          "en": "Tree as experienced",
          "ru": "Образ дерева",
          "es": "Árbol experimentado"
        },
        "question": {
          "en": "What kind of tree appears, if one appears?",
          "ru": "Какое дерево возникает, если возникает?",
          "es": "¿Qué tipo de árbol aparece, si aparece?"
        },
        "clarify": {
          "en": "What detail would you like to describe first?",
          "ru": "Какую деталь тебе хотелось бы описать первой?",
          "es": "¿Qué detalle te gustaría describir primero?"
        }
      },
      {
        "id": "tree_support_context",
        "stageId": "dialogue",
        "label": {
          "en": "Actual supports",
          "ru": "Замеченные опоры",
          "es": "Apoyos observados"
        },
        "question": {
          "en": "What seems to support the tree, if anything?",
          "ru": "Что, если что-то, поддерживает это дерево?",
          "es": "¿Qué parece sostener el árbol, si algo?"
        },
        "clarify": {
          "en": "Is this support part of the tree, its surroundings, or something else?",
          "ru": "Это опора самого дерева, окружающего пространства или что-то другое?",
          "es": "¿Ese apoyo pertenece al árbol, al entorno o a otra cosa?"
        }
      },
      {
        "id": "tree_body_anchor",
        "stageId": "resource",
        "label": {
          "en": "Comfortable bodily or external anchor",
          "ru": "Комфортная телесная или внешняя опора",
          "es": "Apoyo corporal o externo cómodo"
        },
        "question": {
          "en": "What contact with the seat, floor or another surface feels available to you?",
          "ru": "Какой контакт с сиденьем, полом или другой поверхностью тебе сейчас доступен?",
          "es": "¿Qué contacto con el asiento, el suelo u otra superficie tienes disponible?"
        },
        "clarify": {
          "en": "Would an external visual detail be more comfortable than noticing the body?",
          "ru": "Было бы комфортнее заметить внешнюю деталь вместо ощущения тела?",
          "es": "¿Sería más cómodo notar un detalle externo que el cuerpo?"
        }
      },
      {
        "id": "tree_stability_use",
        "stageId": "integration",
        "label": {
          "en": "Situation for using support",
          "ru": "Ситуация применения опоры",
          "es": "Situación para usar el apoyo"
        },
        "question": {
          "en": "In which everyday moment could you use this support before a small choice?",
          "ru": "В какой бытовой ситуации можно заметить эту опору перед небольшим выбором?",
          "es": "¿En qué momento cotidiano podrías usar este apoyo antes de una pequeña elección?"
        },
        "clarify": {
          "en": "What would be a realistic cue to remember it?",
          "ru": "Какой реальный сигнал поможет вспомнить об опоре?",
          "es": "¿Qué señal realista te ayudaría a recordarla?"
        }
      }
    ]
  },
  {
    "id": "home",
    "opening": {
      "en": "Today we can explore the space and choices that belong to you.",
      "ru": "Сегодня мы можем исследовать пространство и выбор, которые принадлежат тебе.",
      "es": "Hoy podemos explorar el espacio y las decisiones que te pertenecen."
    },
    "bridge": {
      "en": "You can keep a comfortable sense of support while noticing a house from any distance.",
      "ru": "Можно сохранить комфортную опору и заметить дом с любого расстояния.",
      "es": "Puedes mantener un apoyo cómodo mientras observas una casa desde cualquier distancia."
    },
    "reflection": {
      "en": "Acknowledge the person's stated preference or boundary. Do not infer childhood or family meanings from the house.",
      "ru": "Признай названное клиентом предпочтение или границу. Не выводи из дома смыслы детства или семьи.",
      "es": "Reconoce la preferencia o el límite expresado. No deduzcas significados infantiles o familiares de la casa."
    },
    "noImage": {
      "en": "Without an image, is there a small choice about your present space that you would like to make?",
      "ru": "Без образа: есть ли небольшой выбор, касающийся твоего пространства прямо сейчас?",
      "es": "Sin imagen: ¿hay una pequeña decisión sobre tu espacio presente que quieras tomar?"
    },
    "fields": [
      {
        "id": "home_space_observation",
        "stageId": "dialogue",
        "label": {
          "en": "Personal space observed",
          "ru": "Наблюдаемое личное пространство",
          "es": "Espacio personal observado"
        },
        "question": {
          "en": "What do you notice about this house or space?",
          "ru": "Что ты замечаешь в этом доме или пространстве?",
          "es": "¿Qué notas de esta casa o espacio?"
        },
        "clarify": {
          "en": "Would you prefer to describe only its outside?",
          "ru": "Тебе хотелось бы описать только внешнюю часть?",
          "es": "¿Prefieres describir solo el exterior?"
        }
      },
      {
        "id": "home_access_choice",
        "stageId": "dialogue",
        "label": {
          "en": "Chosen access and distance",
          "ru": "Выбор доступа и дистанции",
          "es": "Acceso y distancia elegidos"
        },
        "question": {
          "en": "What distance or degree of access feels right for you here?",
          "ru": "Какая дистанция или степень доступа здесь подходит тебе?",
          "es": "¿Qué distancia o grado de acceso te parece adecuado aquí?"
        },
        "clarify": {
          "en": "Would you like to leave everything as it is?",
          "ru": "Хочется ли оставить всё как есть?",
          "es": "¿Quieres dejar todo como está?"
        }
      },
      {
        "id": "home_boundary_words",
        "stageId": "resource",
        "label": {
          "en": "Boundary in client's words",
          "ru": "Граница словами клиента",
          "es": "Límite en palabras propias"
        },
        "question": {
          "en": "What would you like to be able to decide for yourself?",
          "ru": "Что тебе хочется иметь возможность решать самостоятельно?",
          "es": "¿Qué te gustaría poder decidir por ti?"
        },
        "clarify": {
          "en": "What wording would express this without requiring you to confront anyone?",
          "ru": "Как можно выразить это словами, не требуя конфронтации?",
          "es": "¿Cómo lo expresarías sin tener que confrontar a nadie?"
        }
      },
      {
        "id": "home_safe_action",
        "stageId": "integration",
        "label": {
          "en": "Safe boundary action",
          "ru": "Безопасное действие для границы",
          "es": "Acción segura para el límite"
        },
        "question": {
          "en": "What small safe choice could honor this boundary in daily life?",
          "ru": "Какой маленький безопасный выбор позволит уважить эту границу в жизни?",
          "es": "¿Qué pequeña elección segura respetaría este límite en tu vida?"
        },
        "clarify": {
          "en": "If acting on it is unsafe, what private or nonconfrontational alternative is available?",
          "ru": "Если действовать небезопасно, какая личная или неконфронтационная альтернатива доступна?",
          "es": "Si actuar no es seguro, ¿qué alternativa privada o no confrontativa tienes?"
        }
      }
    ]
  },
  {
    "id": "flower",
    "opening": {
      "en": "Today we can notice what deserves a little room to grow, without expecting enthusiasm or change.",
      "ru": "Сегодня можно заметить, чему хочется дать пространство для роста, не ожидая обязательного энтузиазма или изменений.",
      "es": "Hoy podemos notar qué merece espacio para crecer, sin esperar entusiasmo ni cambios."
    },
    "bridge": {
      "en": "If your sense of personal space is available, let it be there while you notice a flower.",
      "ru": "Если доступно ощущение собственного пространства, сохрани его, замечая цветок.",
      "es": "Si tienes sensación de espacio propio, consérvala al notar una flor."
    },
    "reflection": {
      "en": "Respect a wish, ambivalence or absence of desire equally; never pressure the person to become positive.",
      "ru": "Одинаково уважай желание, противоречивые чувства или отсутствие желания; не принуждай к позитиву.",
      "es": "Respeta por igual deseos, ambivalencia o ausencia de deseo; no fuerces positividad."
    },
    "noImage": {
      "en": "A flower is optional. Is there a small neutral or pleasant detail you would like to notice today?",
      "ru": "Цветок необязателен. Есть ли маленькая нейтральная или приятная деталь, которую хочется сегодня заметить?",
      "es": "La flor es opcional. ¿Hay un pequeño detalle neutro o agradable que quieras notar hoy?"
    },
    "fields": [
      {
        "id": "flower_current_form",
        "stageId": "dialogue",
        "label": {
          "en": "Flower in its current state",
          "ru": "Цветок в текущем состоянии",
          "es": "Flor en su estado actual"
        },
        "question": {
          "en": "What is the flower like, without needing to change it?",
          "ru": "Какой цветок сейчас, если его не нужно менять?",
          "es": "¿Cómo es la flor ahora, sin tener que cambiarla?"
        },
        "clarify": {
          "en": "Which feature would you like to notice?",
          "ru": "Какую особенность хочется заметить?",
          "es": "¿Qué característica te gustaría notar?"
        }
      },
      {
        "id": "flower_growth_condition",
        "stageId": "dialogue",
        "label": {
          "en": "Conditions for growth",
          "ru": "Условия для роста",
          "es": "Condiciones para crecer"
        },
        "question": {
          "en": "What conditions around it seem relevant to you?",
          "ru": "Какие окружающие его условия кажутся тебе важными?",
          "es": "¿Qué condiciones de su entorno te parecen relevantes?"
        },
        "clarify": {
          "en": "Is there anything you would choose to leave unchanged?",
          "ru": "Есть ли что-то, что хочется оставить без изменений?",
          "es": "¿Hay algo que quieras dejar sin cambios?"
        }
      },
      {
        "id": "flower_personal_wish",
        "stageId": "resource",
        "label": {
          "en": "Wish or interest",
          "ru": "Желание или интерес",
          "es": "Deseo o interés"
        },
        "question": {
          "en": "Is there an interest or wish you would like to give room to?",
          "ru": "Есть ли интерес или желание, которому хотелось бы дать место?",
          "es": "¿Hay algún interés o deseo al que quieras dar espacio?"
        },
        "clarify": {
          "en": "Would it be more accurate to say that no wish is clear yet?",
          "ru": "Будет ли точнее сказать, что пока никакое желание не ясно?",
          "es": "¿Sería más exacto decir que aún no hay un deseo claro?"
        }
      },
      {
        "id": "flower_small_opportunity",
        "stageId": "integration",
        "label": {
          "en": "Optional opportunity",
          "ru": "Необязательная возможность",
          "es": "Oportunidad opcional"
        },
        "question": {
          "en": "What small opportunity could you create without making it an obligation?",
          "ru": "Какую маленькую возможность можно создать, не превращая её в обязанность?",
          "es": "¿Qué pequeña oportunidad podrías crear sin convertirla en obligación?"
        },
        "clarify": {
          "en": "What would make this gentle enough to try?",
          "ru": "Что сделало бы это достаточно бережным, чтобы попробовать?",
          "es": "¿Qué haría que fuera lo bastante suave para probarlo?"
        }
      }
    ]
  },
  {
    "id": "ally",
    "opening": {
      "en": "Today strength can mean choice, restraint, asking for help or courage. You decide what it means to you.",
      "ru": "Сегодня сила может означать выбор, сдержанность, просьбу о помощи или смелость. Ты решаешь, что она значит для тебя.",
      "es": "Hoy la fuerza puede significar elección, moderación, pedir ayuda o valentía. Tú decides qué significa."
    },
    "bridge": {
      "en": "You can choose an animal, an object, an external anchor, or no symbol at all.",
      "ru": "Можно выбрать животное, предмет, внешний ориентир или обойтись без символа.",
      "es": "Puedes elegir un animal, un objeto, un apoyo externo o ningún símbolo."
    },
    "reflection": {
      "en": "Reflect the quality the person names; locate its possible use in their own choices, not in supernatural power.",
      "ru": "Отрази качество, названное клиентом; связывай его с собственным выбором, а не сверхъестественной силой.",
      "es": "Refleja la cualidad nombrada; relaciónala con sus propias decisiones, no con poderes sobrenaturales."
    },
    "noImage": {
      "en": "We do not need a symbol. What quality have you noticed in yourself or in real support that you value?",
      "ru": "Символ не нужен. Какое качество в себе или реальной поддержке ты ценишь?",
      "es": "No necesitamos un símbolo. ¿Qué cualidad en ti o en un apoyo real valoras?"
    },
    "fields": [
      {
        "id": "ally_symbol_choice",
        "stageId": "dialogue",
        "label": {
          "en": "Chosen symbol or alternative",
          "ru": "Выбранный символ или альтернатива",
          "es": "Símbolo o alternativa elegida"
        },
        "question": {
          "en": "What symbol, if any, would you choose to notice?",
          "ru": "Какой символ, если хочется, ты выбрал бы замечать?",
          "es": "¿Qué símbolo, si quieres, elegirías notar?"
        },
        "clarify": {
          "en": "Would a real-world source of support suit you better?",
          "ru": "Может быть, реальная опора подходит больше?",
          "es": "¿Te convendría más una fuente real de apoyo?"
        }
      },
      {
        "id": "ally_comfort_distance",
        "stageId": "dialogue",
        "label": {
          "en": "Comfortable relation to symbol",
          "ru": "Комфортное отношение к символу",
          "es": "Relación cómoda con el símbolo"
        },
        "question": {
          "en": "What distance or way of being with it feels comfortable?",
          "ru": "Какая дистанция или форма контакта с ним комфортна?",
          "es": "¿Qué distancia o forma de estar con él te resulta cómoda?"
        },
        "clarify": {
          "en": "Would you prefer to observe from far away or stop?",
          "ru": "Предпочитаешь наблюдать издалека или остановиться?",
          "es": "¿Prefieres observar desde lejos o parar?"
        }
      },
      {
        "id": "ally_owned_quality",
        "stageId": "resource",
        "label": {
          "en": "Personally owned strength",
          "ru": "Собственное качество силы",
          "es": "Fortaleza propia"
        },
        "question": {
          "en": "Which quality, in your own words, might also belong to your choices?",
          "ru": "Какое качество, твоими словами, может проявляться в твоих собственных выборах?",
          "es": "¿Qué cualidad, en tus palabras, podría estar también en tus decisiones?"
        },
        "clarify": {
          "en": "Is that a quality you recognize now, or one you would like to develop?",
          "ru": "Ты уже узнаёшь это качество в себе или хотел бы его развивать?",
          "es": "¿Es una cualidad que ya reconoces o que te gustaría desarrollar?"
        }
      },
      {
        "id": "ally_reversible_action",
        "stageId": "integration",
        "label": {
          "en": "Safe reversible expression",
          "ru": "Безопасное обратимое проявление",
          "es": "Expresión segura y reversible"
        },
        "question": {
          "en": "Where could you express a small part of this quality safely?",
          "ru": "Где можно безопасно проявить небольшую часть этого качества?",
          "es": "¿Dónde podrías expresar una pequeña parte de esta cualidad con seguridad?"
        },
        "clarify": {
          "en": "What choice would let you change your mind or ask for support?",
          "ru": "Какой выбор позволит передумать или попросить поддержки?",
          "es": "¿Qué elección te permitiría cambiar de opinión o pedir apoyo?"
        }
      }
    ]
  },
  {
    "id": "mountain",
    "opening": {
      "en": "Today we will explore direction and pace rather than a requirement to reach the top.",
      "ru": "Сегодня исследуем направление и темп, а не необходимость достичь вершины.",
      "es": "Hoy exploraremos dirección y ritmo, no la obligación de llegar a la cima."
    },
    "bridge": {
      "en": "You may draw on a previous resource you choose, and notice a hill or mountain without climbing.",
      "ru": "Можно опереться на выбранный прежний ресурс и заметить холм или гору, не поднимаясь.",
      "es": "Puedes usar un recurso anterior que elijas y notar una colina o montaña sin subir."
    },
    "reflection": {
      "en": "Respect the person's actual readiness, hesitation and pace; do not frame rest as failure.",
      "ru": "Уважай реальную готовность, сомнение и темп клиента; не называй отдых неудачей.",
      "es": "Respeta su disposición, dudas y ritmo reales; no presentes el descanso como fracaso."
    },
    "noImage": {
      "en": "We can leave the mountain aside. Is there any ordinary direction you would like to consider?",
      "ru": "Оставим гору. Есть ли обычное жизненное направление, которое хочется рассмотреть?",
      "es": "Podemos dejar la montaña. ¿Hay alguna dirección cotidiana que quieras considerar?"
    },
    "fields": [
      {
        "id": "mountain_view",
        "stageId": "dialogue",
        "label": {
          "en": "Observed landscape",
          "ru": "Наблюдаемый ландшафт",
          "es": "Paisaje observado"
        },
        "question": {
          "en": "What do you notice about the mountain and the place where you are?",
          "ru": "Что ты замечаешь в горе и в месте, где находишься?",
          "es": "¿Qué notas de la montaña y del lugar donde estás?"
        },
        "clarify": {
          "en": "Would you rather stay on level ground?",
          "ru": "Предпочитаешь оставаться на ровной поверхности?",
          "es": "¿Prefieres quedarte en terreno llano?"
        }
      },
      {
        "id": "mountain_pace",
        "stageId": "dialogue",
        "label": {
          "en": "Chosen pace and stopping point",
          "ru": "Выбранный темп и точка остановки",
          "es": "Ritmo y punto de parada elegidos"
        },
        "question": {
          "en": "What pace or stopping point feels right, if you wish to move?",
          "ru": "Какой темп или точка остановки подходят, если хочется двигаться?",
          "es": "¿Qué ritmo o punto de parada te conviene, si quieres moverte?"
        },
        "clarify": {
          "en": "Would staying still or postponing be a better choice?",
          "ru": "Будет ли лучше остаться на месте или отложить движение?",
          "es": "¿Sería mejor quedarse o posponer el movimiento?"
        }
      },
      {
        "id": "mountain_available_support",
        "stageId": "resource",
        "label": {
          "en": "Available support for direction",
          "ru": "Доступная опора для направления",
          "es": "Apoyo disponible para la dirección"
        },
        "question": {
          "en": "What previous quality or real support would you choose for this direction?",
          "ru": "Какое прежнее качество или реальную поддержку ты выбрал бы для этого направления?",
          "es": "¿Qué cualidad anterior o apoyo real elegirías para esa dirección?"
        },
        "clarify": {
          "en": "Is this something already available or something you would need to ask for?",
          "ru": "Это уже доступно или об этом нужно попросить?",
          "es": "¿Ya está disponible o tendrías que pedirlo?"
        }
      },
      {
        "id": "mountain_next_step",
        "stageId": "integration",
        "label": {
          "en": "Specific step and fallback",
          "ru": "Конкретный шаг и альтернатива",
          "es": "Paso concreto y alternativa"
        },
        "question": {
          "en": "What small step would fit your life now, if any?",
          "ru": "Какой маленький шаг сейчас вписывается в твою жизнь, если есть такой?",
          "es": "¿Qué pequeño paso encaja ahora en tu vida, si alguno?"
        },
        "clarify": {
          "en": "When would it be realistic, and what smaller alternative would you choose?",
          "ru": "Когда он реалистичен и какая более простая альтернатива тебе подходит?",
          "es": "¿Cuándo sería realista y qué alternativa más pequeña elegirías?"
        }
      }
    ]
  },
  {
    "id": "integration",
    "opening": {
      "en": "Today we will look back at the resources you chose to keep, including anything that did not help.",
      "ru": "Сегодня мы вернёмся к тем ресурсам, которые ты выбрал сохранить, включая то, что не помогло.",
      "es": "Hoy revisaremos los recursos que elegiste conservar, incluido lo que no ayudó."
    },
    "bridge": {
      "en": "With your permission, choose one useful earlier anchor. You do not need to revisit all the images.",
      "ru": "С твоего разрешения выберем одну полезную прежнюю опору. Возвращаться ко всем образам не нужно.",
      "es": "Con tu permiso, elige un apoyo anterior útil. No necesitas retomar todas las imágenes."
    },
    "reflection": {
      "en": "Reflect actual changes, unchanged experiences and uncertainty without announcing success or dependence on the coach.",
      "ru": "Отрази реальные изменения, отсутствие изменений и неопределённость, не объявляя успех и не формируя зависимость от коуча.",
      "es": "Refleja cambios reales, experiencias sin cambios e incertidumbre, sin proclamar éxito ni dependencia."
    },
    "noImage": {
      "en": "We can use real-life actions, external supports and rest instead of imagery. Which is most useful to you?",
      "ru": "Вместо образов можно выбрать реальные действия, внешнюю поддержку и отдых. Что тебе полезнее всего?",
      "es": "Podemos usar acciones reales, apoyos externos y descanso en vez de imágenes. ¿Qué te resulta más útil?"
    },
    "fields": [
      {
        "id": "integration_chosen_resources",
        "stageId": "dialogue",
        "label": {
          "en": "Resources chosen to keep",
          "ru": "Ресурсы, выбранные для сохранения",
          "es": "Recursos elegidos para conservar"
        },
        "question": {
          "en": "Which one or two resources from our meetings would you like to keep?",
          "ru": "Какой один или два ресурса из наших встреч хочется сохранить?",
          "es": "¿Qué uno o dos recursos de nuestras sesiones quieres conservar?"
        },
        "clarify": {
          "en": "Would you rather name a real-world support instead?",
          "ru": "Предпочитаешь назвать реальную опору вместо образа?",
          "es": "¿Prefieres nombrar un apoyo real en su lugar?"
        }
      },
      {
        "id": "integration_observed_change",
        "stageId": "dialogue",
        "label": {
          "en": "Actual change or no change",
          "ru": "Фактическое изменение или его отсутствие",
          "es": "Cambio real o ausencia de cambio"
        },
        "question": {
          "en": "What has changed or stayed the same, in your own words?",
          "ru": "Что изменилось или осталось прежним, твоими словами?",
          "es": "¿Qué cambió o siguió igual, en tus propias palabras?"
        },
        "clarify": {
          "en": "Is anything still unclear or less comfortable than before?",
          "ru": "Остаётся ли что-то непонятным или менее комфортным, чем раньше?",
          "es": "¿Hay algo que siga poco claro o menos cómodo que antes?"
        }
      },
      {
        "id": "integration_self_support",
        "stageId": "resource",
        "label": {
          "en": "Independent resource routine",
          "ru": "Самостоятельная ресурсная практика",
          "es": "Rutina de apoyo autónoma"
        },
        "question": {
          "en": "Which support could you use independently, without a coach?",
          "ru": "Какую опору ты можешь использовать самостоятельно, без коуча?",
          "es": "¿Qué apoyo podrías usar de forma independiente, sin coach?"
        },
        "clarify": {
          "en": "What would you do if that support was not helpful on a particular day?",
          "ru": "Что ты сделаешь, если в какой-то день эта опора не поможет?",
          "es": "¿Qué harías si ese apoyo no te sirve un día?"
        }
      },
      {
        "id": "integration_support_plan",
        "stageId": "integration",
        "label": {
          "en": "Personal support plan",
          "ru": "Личный план самоподдержки",
          "es": "Plan personal de autoapoyo"
        },
        "question": {
          "en": "What simple routine, if any, would you like to try after the course?",
          "ru": "Какую простую практику, если хочется, ты выбрал бы после курса?",
          "es": "¿Qué rutina sencilla, si quieres, elegirías después del curso?"
        },
        "clarify": {
          "en": "When would it be appropriate to ask a trusted person or qualified professional for help?",
          "ru": "В каком случае будет уместно обратиться за помощью к близкому человеку или квалифицированному специалисту?",
          "es": "¿Cuándo sería apropiado pedir ayuda a una persona de confianza o profesional cualificado?"
        }
      }
    ]
  }
]
export const INNER_POWER_SHARED_DIALOGUE={
  "en": {
    "greeting": "Ask whether the person is ready. State once that this is AI-guided self-reflection, not psychotherapy or medical care.",
    "state": "How are you right now, if you wish to say?",
    "reflection": "Reflect one actual statement in the chosen coach's style. If unsure, ask whether you understood correctly. Do not claim personal life experience.",
    "permission": "Would you like to try an optional image, an external anchor, or no exercise?",
    "prepare": "Choose a comfortable position, eyes open if preferred, and ordinary breathing. No breath holding. Take your time.",
    "clarify": "I may have misunderstood. Could you say that in another way?",
    "readback": "I have written your observation in your own words. Is it accurate, should we correct it, or would you rather leave it out?",
    "silence": "Wait without filling silence. If needed, ask whether more time, a simpler question, or stopping would suit them.",
    "stop": "We can stop here. Notice the room, the surface supporting you and your ordinary breathing. You do not need to return to the image.",
    "distress": "Stop imagery. Offer present-moment orientation, no probing. If severe or persistent distress, encourage appropriate human professional support; immediate danger calls for local emergency help.",
    "close": "Return fully to the surroundings. Ask whether the client feels ready to end, without requiring improvement.",
    "rating": "If you wish, rate the same resource from 0 to 10. A missing rating is not zero.",
    "resume": "We can continue the saved stage or begin a new attempt. First check comfort and obtain renewed consent. A stopped imagery attempt never resumes automatically.",
    "privacy": "Never send personal imagery, client answers, or prior notes to an unapproved free provider. No live activation until privacy and safety are verified."
  },
  "ru": {
    "greeting": "Спроси, готов ли клиент. Один раз объясни, что это самоисследование с AI, а не психотерапия или медицинская помощь.",
    "state": "Как ты сейчас себя чувствуешь, если хочется рассказать?",
    "reflection": "Отрази одно реальное высказывание клиента через стиль выбранного коуча. При неуверенности проверь, верно ли понял. Не приписывай себе личный человеческий опыт.",
    "permission": "Хочешь попробовать необязательный образ, внешний ориентир или обойтись без упражнения?",
    "prepare": "Выбери удобное положение. Можно оставить глаза открытыми. Дыши естественно, не задерживая дыхание. Не торопись.",
    "clarify": "Возможно, я не совсем точно тебя понял. Можешь сказать это немного другими словами?",
    "readback": "Я записал твоё наблюдение твоими словами. Всё верно, нужно уточнить или лучше не сохранять?",
    "silence": "Выдержи паузу, не заполняй её речью. При необходимости предложи больше времени, более простой вопрос или остановку.",
    "stop": "Мы можем остановиться. Заметь окружающую комнату, поверхность, которая тебя поддерживает, и естественное дыхание. Возвращаться к образу не нужно.",
    "distress": "Останови образ. Предложи ориентацию в настоящем без расспросов о причинах. При сильном или сохраняющемся дистрессе предложи помощь квалифицированного человека; при непосредственной опасности — местную экстренную помощь.",
    "close": "Полностью верни внимание к окружающему пространству. Спроси, готов ли клиент закончить, не требуя улучшения.",
    "rating": "Если хочется, оцени тот же ресурс от 0 до 10. Отсутствующая оценка не равна нулю.",
    "resume": "Можно продолжить сохранённый этап или начать новую попытку. Сначала проверь комфорт и получи новое согласие. Остановленный образ автоматически не возобновляется.",
    "privacy": "Не передавай личные образы, ответы и прежние записи в неодобренную бесплатную модель. Не активируй живой диалог до проверки конфиденциальности и безопасности."
  },
  "es": {
    "greeting": "Pregunta si está listo. Explica una vez que es autorreflexión con IA, no psicoterapia ni atención médica.",
    "state": "¿Cómo te sientes ahora, si quieres contarlo?",
    "reflection": "Refleja una afirmación real con el estilo del coach elegido. Si hay duda, comprueba si entendiste bien. No inventes experiencia humana propia.",
    "permission": "¿Quieres probar una imagen opcional, un apoyo externo o ningún ejercicio?",
    "prepare": "Elige una postura cómoda, ojos abiertos si prefieres y respiración natural, sin retener el aire. Tómate tu tiempo.",
    "clarify": "Quizá no te entendí bien. ¿Puedes decirlo de otra manera?",
    "readback": "He anotado tu observación con tus palabras. ¿Es correcta, hay que corregirla o prefieres omitirla?",
    "silence": "Espera sin llenar el silencio. Si hace falta, ofrece más tiempo, una pregunta más sencilla o parar.",
    "stop": "Podemos parar aquí. Nota la habitación, la superficie que te sostiene y la respiración natural. No necesitas volver a la imagen.",
    "distress": "Detén la imaginación. Ofrece orientación al presente sin indagar causas. Ante malestar grave o persistente, recomienda apoyo profesional humano; ante peligro inmediato, ayuda local de emergencia.",
    "close": "Vuelve plenamente al entorno. Pregunta si está listo para terminar sin exigir mejoría.",
    "rating": "Si quieres, valora el mismo recurso de 0 a 10. Una valoración ausente no es cero.",
    "resume": "Puedes continuar el paso guardado o empezar otro intento. Comprueba comodidad y renueva el consentimiento. Una imagen detenida nunca se retoma automáticamente.",
    "privacy": "No envíes imágenes personales, respuestas ni notas anteriores a un proveedor gratuito no aprobado. No actives voz hasta verificar privacidad y seguridad."
  }
}
export function innerPowerMotifFields(id){
 const row=sessions.find(s=>s.id===id)
 return row?row.fields.map(f=>({id:f.id,questionId:f.id,stageId:f.stageId,kind:'text',label:f.label,question:f.question,requiresConsent:'practice_consent',additionalQuestions:[{id:f.id+'_clarify',text:f.clarify}]})):[]
}
export function innerPowerDetailedDialogue(id,locale='en'){
 const lang=['en','ru','es'].includes(locale)?locale:'en',row=sessions.find(s=>s.id===id),s=innerPowerSessionScenario(id,lang)
 if(!row||!s)return null
 const c=INNER_POWER_SHARED_DIALOGUE[lang],fields=row.fields.map(f=>({id:f.id,stageId:f.stageId,label:f.label[lang],question:f.question[lang],clarify:f.clarify[lang]}))
 const stages=[
 {id:'contact',say:[row.opening[lang],c.state],coachAction:[c.greeting,c.reflection,row.reflection[lang]],evidence:['session_consent','initial_state','target_label']},
 {id:'continuity',say:[s.continuity],coachAction:[c.reflection,''],evidence:['continuity_note']},
 {id:'consent',say:[c.permission,c.prepare,c.rating],coachAction:[c.silence],evidence:['resource_before','practice_variant','practice_consent']},
 {id:'motif',say:[row.bridge[lang],s.prompt,s.offer],coachAction:[c.silence],evidence:['image_observation']},
 {id:'dialogue',say:fields.filter(f=>f.stageId==='dialogue').map(f=>f.question),coachAction:[row.reflection[lang],c.reflection,c.silence],evidence:[...fields.filter(f=>f.stageId==='dialogue').map(f=>f.id),'emotion','body_observation']},
 {id:'resource',say:[...fields.filter(f=>f.stageId==='resource').map(f=>f.question),s.resource],coachAction:[c.reflection,c.silence],evidence:[...fields.filter(f=>f.stageId==='resource').map(f=>f.id),'resource_quality']},
 {id:'integration',say:[...fields.filter(f=>f.stageId==='integration').map(f=>f.question),s.transfer],coachAction:[c.reflection],evidence:[...fields.filter(f=>f.stageId==='integration').map(f=>f.id),'personal_link','home_practice']},
 {id:'return',say:[c.close,c.rating,c.readback],coachAction:[c.reflection],evidence:['practice_status','resource_after','summary_review']}
 ].map((p,i)=>({...p,minutes:s.phases[i].minutes,coachAction:p.coachAction.filter(Boolean)}))
 return {version:INNER_POWER_DIALOGUE_VERSION,sessionId:'inner_power_'+id,locale:lang,objective:s.objective,result:s.result,stages,fields,branches:{noImage:row.noImage[lang],unclear:c.clarify,silence:c.silence,uncomfortable:s.fallback,stop:c.stop,distress:c.distress,resume:c.resume,readback:c.readback},rules:s.rules,privacy:c.privacy}
}
