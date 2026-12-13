// Authoring-only coach-led literary reflection. Not a runtime release or entitlement.
// Existing eight guest curricula, IDs, reviewed progress and provider gates remain unchanged.
export {LOVE_STORIES_TRIAL_ID} from './love-stories-identities.mjs'
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))freeze(child);Object.freeze(value)}return value}
export const LOVE_STORIES_COACH_EDITION=freeze({
  "version": "hh-love-stories-coach-story-v1-20261213",
  "programId": "erotic-fantasies",
  "status": "editorial-held",
  "scope": "adult-non-explicit-literary-reflection",
  "trial": {
    "id": "erotic_fantasies_trial_v1",
    "number": 0,
    "title": {
      "ru": "Искусство предвкушения",
      "en": "The Art of Anticipation",
      "es": "El arte de la anticipación"
    },
    "minutes": 10,
    "credits": 0,
    "access": "planned-free",
    "admission": "held",
    "requiredAdultConsent": true,
    "requiredSeparatePracticeConsent": true,
    "purpose": {
      "ru": "Познакомиться с форматом авторской романтической новеллы и заметить, какие качества встречи важны человеку: любопытство, юмор, внимание, доверие, свобода выбора.",
      "en": "Discover collaborative romantic storytelling and notice which qualities of a meeting matter: curiosity, humor, attention, trust and freedom of choice.",
      "es": "Descubrir la narración romántica colaborativa y reconocer qué cualidades de un encuentro importan: curiosidad, humor, atención, confianza y libertad de elección."
    },
    "settings": [
      {
        "id": "paris",
        "title": {
          "ru": "Случайная встреча — Париж",
          "en": "A chance meeting — Paris",
          "es": "Un encuentro casual — París"
        },
        "opening": {
          "ru": "За окном маленького кафе идёт дождь. Взрослая героиня замечает за соседним столиком книгу, которую давно хотела прочесть. Её владелец поднимает глаза и улыбается.",
          "en": "Rain falls outside a little café. An adult protagonist notices a book she has long wanted to read on the next table. Its owner looks up and smiles.",
          "es": "Llueve fuera de un pequeño café. La protagonista adulta ve en la mesa vecina un libro que lleva tiempo queriendo leer. Su dueño levanta la mirada y sonríe."
        },
        "development": {
          "ru": "С разрешения героини незнакомец присоединяется к ней. Они обнаруживают, что оба пришли сюда спрятаться от дождя, а не искать знакомства. Разговор становится неожиданно интересным.",
          "en": "With her permission, the stranger joins her. They discover they both came to escape the rain, not to meet anyone. Their conversation becomes unexpectedly interesting.",
          "es": "Con su permiso, el desconocido se sienta con ella. Descubren que ambos entraron para refugiarse de la lluvia, no para conocer a nadie. La conversación se vuelve inesperadamente interesante."
        },
        "turningPoint": {
          "ru": "Хозяин начинает закрывать кафе. Дождь закончился. Незнакомец предлагает прогуляться по освещённой улице и спокойно ждёт её решения.",
          "en": "The café owner starts closing up. The rain has stopped. The stranger suggests a walk along the lit street and waits for her decision.",
          "es": "El dueño empieza a cerrar. La lluvia ha cesado. El desconocido propone pasear por la calle iluminada y espera su decisión."
        },
        "endings": [
          {
            "ru": "Они выбирают короткую прогулку и продолжают разговор.",
            "en": "They choose a short walk and keep talking.",
            "es": "Eligen un paseo breve y siguen conversando."
          },
          {
            "ru": "Они договариваются встретиться за кофе в другой день.",
            "en": "Agree to meet for coffee another day.",
            "es": "Acuerdan tomar un café otro día."
          },
          {
            "ru": "Они тепло прощаются. Случайная встреча остаётся прекрасным воспоминанием.",
            "en": "They say a warm goodbye. The chance encounter remains a lovely memory.",
            "es": "Se despiden con cariño. El encuentro queda como un recuerdo bonito."
          }
        ]
      },
      {
        "id": "venice",
        "title": {
          "ru": "Таинственное знакомство — Венеция",
          "en": "A mysterious meeting — Venice",
          "es": "Un encuentro misterioso — Venecia"
        },
        "opening": {
          "ru": "На вечернем маскараде взрослая героиня слышит знакомую мелодию. Другой взрослый гость в маске тоже узнаёт её и улыбается.",
          "en": "At an evening masquerade, an adult protagonist hears a familiar melody. Another adult masked guest recognizes it too and smiles.",
          "es": "En un baile de máscaras, la protagonista adulta oye una melodía familiar. Otro invitado adulto también la reconoce y sonríe."
        },
        "development": {
          "ru": "Они обмениваются забавными историями о музыке. Маски остаются частью игры, но каждый может представиться или сохранить анонимность.",
          "en": "They exchange amusing stories about music. The masks remain part of the game, but either can introduce themselves or remain anonymous.",
          "es": "Intercambian historias divertidas sobre música. Las máscaras siguen formando parte del juego, pero cada persona puede presentarse o conservar el anonimato."
        },
        "turningPoint": {
          "ru": "Оркестр заканчивает выступление. Один из гостей предлагает на выбор ещё одну беседу у окна или спокойное прощание.",
          "en": "The orchestra finishes. One guest offers a choice: another conversation by the window or a quiet farewell.",
          "es": "La orquesta termina. Uno propone elegir entre otra conversación junto a la ventana o una despedida tranquila."
        },
        "endings": [
          {
            "ru": "Они представляются и продолжают разговор.",
            "en": "They introduce themselves and continue talking.",
            "es": "Se presentan y siguen conversando."
          },
          {
            "ru": "Они сохраняют маленькую тайну и договариваются о новой встрече.",
            "en": "They keep their small mystery and agree to meet again.",
            "es": "Conservan el pequeño misterio y acuerdan volver a verse."
          },
          {
            "ru": "Каждый возвращается к своему вечеру с улыбкой.",
            "en": "Each returns to their own evening with a smile.",
            "es": "Cada uno vuelve a disfrutar de su propia velada con una sonrisa."
          }
        ]
      },
      {
        "id": "island",
        "title": {
          "ru": "Неожиданное приключение — остров",
          "en": "An unexpected adventure — an island",
          "es": "Una aventura inesperada — una isla"
        },
        "opening": {
          "ru": "На террасе над морем взрослая путешественница смотрит на закат. На соседнем столике лежит карта острова. Другой взрослый путешественник спрашивает, знакома ли ей тропинка к старому саду.",
          "en": "On a terrace above the sea, an adult traveler watches the sunset. A map lies on the next table. Another adult traveler asks whether she knows the path to an old garden.",
          "es": "En una terraza sobre el mar, una viajera adulta contempla el atardecer. Hay un mapa en la mesa vecina. Otro viajero adulto pregunta si conoce el sendero de un antiguo jardín."
        },
        "development": {
          "ru": "Они сравнивают впечатления от острова. Оказывается, обоим нравится открывать маленькие красивые места, но у каждого свой план на вечер.",
          "en": "They compare impressions of the island. Both enjoy discovering beautiful little places, but each has their own plans for the evening.",
          "es": "Comparan impresiones de la isla. A ambos les gusta descubrir lugares pequeños y bonitos, pero cada uno tiene sus propios planes."
        },
        "turningPoint": {
          "ru": "Вместо того чтобы спешить к саду в темноте, герои выбирают, обменяться ли рекомендациями, встретиться завтра днём или продолжить собственные путешествия.",
          "en": "Rather than hurry to the garden in the dark, the characters choose whether to swap recommendations, meet tomorrow in daylight, or continue their separate journeys.",
          "es": "En vez de apresurarse al jardín de noche, eligen si intercambiar recomendaciones, verse mañana de día o continuar sus viajes por separado."
        },
        "endings": [
          {
            "ru": "Они делятся любимыми местами и оставляют решение на завтра.",
            "en": "They share favorite places and leave tomorrow's decision open.",
            "es": "Comparten lugares favoritos y dejan abierta la decisión de mañana."
          },
          {
            "ru": "Они договариваются о дневной прогулке по знакомой общественной тропе.",
            "en": "They agree on a daytime walk along a familiar public path.",
            "es": "Acuerdan pasear de día por un sendero público conocido."
          },
          {
            "ru": "Они прощаются и каждый отправляется навстречу своему приключению.",
            "en": "They say goodbye and each continues their own adventure.",
            "es": "Se despiden y cada uno continúa su propia aventura."
          }
        ]
      }
    ],
    "stages": [
      {
        "id": "S01",
        "fromSec": 0,
        "toSec": 60,
        "title": {
          "ru": "Приглашение",
          "en": "Invitation",
          "es": "Invitación"
        },
        "script": {
          "ru": "Сегодня можно попробовать маленькую литературную игру для взрослых. Я буду рассказчиком, а вы — соавтором истории о вымышленных взрослых героях. Не нужно рассказывать о личном интимном опыте. Хотите начать? Можно отказаться, пропустить любую сцену или остановиться.",
          "en": "Today we can try a small literary game for adults. I'll be the narrator, and you'll co-author a story about fictional adult characters. No personal intimate details are needed. Would you like to begin? You may decline, skip any scene or stop.",
          "es": "Hoy podemos probar un pequeño juego literario para adultos. Yo narraré y tú serás coautor de una historia sobre personajes adultos ficticios. No hacen falta detalles íntimos personales. ¿Quieres empezar? Puedes decir que no, saltar una escena o parar."
        },
        "cue": "explicit-adult-topic-consent"
      },
      {
        "id": "S02",
        "fromSec": 60,
        "toSec": 180,
        "title": {
          "ru": "Вход в историю",
          "en": "Enter the story",
          "es": "Entrar en la historia"
        },
        "script": {
          "ru": "Выберите атмосферу: дождливое кафе в Париже, вечерний маскарад в Венеции или терраса над морем. Хотите представить выбранную сцену или просто послушать? Оба варианта подходят. После отдельного согласия рассказать начало выбранной новеллы.",
          "en": "Choose an atmosphere: a rainy Paris café, a Venetian masquerade, or a seaside terrace. Would you like to imagine the scene or just listen? Either is fine. After separate agreement, narrate the selected opening.",
          "es": "Elige un ambiente: un café parisino bajo la lluvia, un baile de máscaras veneciano o una terraza sobre el mar. ¿Quieres imaginar la escena o solo escuchar? Ambas opciones sirven. Tras el consentimiento separado, narra el inicio elegido."
        },
        "question": {
          "ru": "Что в этой встрече первым привлекло внимание героя?",
          "en": "What first caught the character's attention?",
          "es": "¿Qué llamó primero la atención del personaje?"
        },
        "cue": "settings.opening"
      },
      {
        "id": "S03",
        "fromSec": 180,
        "toSec": 300,
        "title": {
          "ru": "Развитие",
          "en": "Development",
          "es": "Desarrollo"
        },
        "script": {
          "ru": "Подхватить только выбранную нейтральную деталь, дать содержательный отклик и продолжить историю несколькими фразами. Не опрашивать человека. Сохранить самостоятельность обоих героев.",
          "en": "Reflect the chosen neutral detail, offer a meaningful response, and continue with several sentences of story. Do not interrogate the listener. Keep both characters autonomous.",
          "es": "Recoge el detalle neutro elegido, ofrece una respuesta con sentido y continúa con varias frases narrativas. No interrogues. Conserva la autonomía de ambos personajes."
        },
        "question": {
          "ru": "Что сделало бы этот разговор особенным?",
          "en": "What would make this conversation special?",
          "es": "¿Qué haría especial esa conversación?"
        },
        "cue": "settings.development"
      },
      {
        "id": "S04",
        "fromSec": 300,
        "toSec": 420,
        "title": {
          "ru": "Неожиданный поворот",
          "en": "Turning point",
          "es": "Giro inesperado"
        },
        "script": {
          "ru": "Рассказать поворот выбранной истории. Предложить продолжение, новую встречу или красивое прощание как равноценные варианты. Если человек не хочет выбирать, оставить финал открытым; не навязывать сближение.",
          "en": "Narrate the selected turning point. Offer continuation, a future meeting or a warm farewell as equally valid options. If the listener prefers not to choose, leave the ending open; never impose closeness.",
          "es": "Narra el giro elegido. Ofrece continuar, quedar otro día o despedirse con cariño como opciones igualmente válidas. Si prefiere no elegir, deja el final abierto; no impongas cercanía."
        },
        "question": {
          "ru": "Как бы вам хотелось закончить эту новеллу?",
          "en": "How would you like this short story to end?",
          "es": "¿Cómo te gustaría terminar esta pequeña historia?"
        },
        "cue": "settings.turningPoint+endings"
      },
      {
        "id": "S05",
        "fromSec": 420,
        "toSec": 540,
        "title": {
          "ru": "Маленькое открытие",
          "en": "A small discovery",
          "es": "Un pequeño descubrimiento"
        },
        "script": {
          "ru": "На этом история заканчивается. Вернёмся к обычному разговору. Можно оставить своё впечатление при себе. Если хочется поделиться, достаточно назвать одно качество встречи. Не толковать выбор как диагноз или скрытое желание.",
          "en": "The story ends here. Let's return to ordinary conversation. You can keep your impression private. If you wish to share, naming one quality of the meeting is enough. Do not interpret the choice as a diagnosis or hidden desire.",
          "es": "La historia termina aquí. Volvamos a una conversación normal. Puedes guardar tu impresión en privado. Si quieres compartirla, basta con nombrar una cualidad del encuentro. No interpretes la elección como diagnóstico o deseo oculto."
        },
        "question": {
          "ru": "Что вам больше всего понравилось: внимание, юмор, загадочность, доверие, свобода выбора или что-то другое?",
          "en": "What did you enjoy most: attention, humor, mystery, trust, freedom of choice, or something else?",
          "es": "¿Qué te gustó más: la atención, el humor, el misterio, la confianza, la libertad de elegir u otra cosa?"
        }
      },
      {
        "id": "S06",
        "fromSec": 540,
        "toSec": 600,
        "title": {
          "ru": "Приглашение к продолжению",
          "en": "Invitation to continue",
          "es": "Invitación a continuar"
        },
        "script": {
          "ru": "Сегодня мы придумали всего одну маленькую историю. Воображение — целый мир, который можно открывать по-разному. В полном курсе задумано восемь таких путешествий, каждое со своей атмосферой и открытиями. Если вам близок этот формат, можно познакомиться с программой. Продолжение необязательно; платная запись и голосовой доступ пока не открыты.",
          "en": "Today we created one little story. Imagination is a whole world to explore in different ways. The full course is planned as eight journeys, each with its own atmosphere and discoveries. If the format appeals to you, you can explore the program. Continuing is optional; paid enrollment and voice access are not open yet.",
          "es": "Hoy creamos una pequeña historia. La imaginación es todo un mundo por descubrir de distintas maneras. El curso completo está previsto como ocho viajes, cada uno con su ambiente y descubrimientos. Si te atrae el formato, puedes conocer el programa. Continuar es opcional; la inscripción de pago y la voz aún no están abiertas."
        },
        "question": {
          "ru": "Хотели бы вы познакомиться с остальными темами или завершить встречу?",
          "en": "Would you like to explore the other topics or finish here?",
          "es": "¿Quieres conocer los demás temas o terminar aquí?"
        },
        "cue": "informational-only"
      }
    ]
  },
  "lessons": [
    {
      "id": "erotic_fantasies_01",
      "number": 1,
      "title": {
        "ru": "Ключ к наслаждению",
        "en": "The Key to Enjoyment",
        "es": "La llave del disfrute"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Свобода замечать удовольствие без необходимости его заслуживать.",
        "en": "Freedom to notice enjoyment without having to earn it.",
        "es": "Libertad para notar el disfrute sin tener que merecerlo."
      },
      "outcome": {
        "ru": "Одно свободно выбранное разрешение и, по желанию, маленькая повседневная радость.",
        "en": "One freely chosen permission and, optionally, a small everyday joy.",
        "es": "Un permiso elegido libremente y, si se desea, una pequeña alegría cotidiana."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Ключ и дверь",
            "en": "The key and door",
            "es": "La llave y la puerta"
          },
          "narration": {
            "ru": "Герой находит ключ от уютной комнаты. Он может войти, остаться снаружи или изменить место. Рассказать сцену, затем дать выбрать.",
            "en": "A character finds a key to a cozy room. They may enter, stay outside, or change the place. Narrate, then let the listener choose.",
            "es": "Un personaje encuentra la llave de una habitación acogedora. Puede entrar, quedarse fuera o cambiar el lugar. Narra y deja elegir."
          },
          "question": {
            "ru": "Что сделает это пространство по-настоящему своим?",
            "en": "What makes this space feel like their own?",
            "es": "¿Qué hace que el lugar se sienta propio?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Три маленькие радости",
            "en": "Three little joys",
            "es": "Tres pequeñas alegrías"
          },
          "narration": {
            "ru": "Внутри могут быть книга, чашка чая, музыка, цветы или свет из окна. Пусть герой выберет до трёх нейтральных деталей, а рассказчик мягко соединит их.",
            "en": "Inside there might be a book, tea, music, flowers or window light. Let the character choose up to three neutral details and weave them into the story.",
            "es": "Dentro puede haber un libro, té, música, flores o luz de la ventana. Deja que el personaje elija hasta tres detalles neutros e intégralos en la historia."
          },
          "question": {
            "ru": "Какую деталь хочется оставить дольше?",
            "en": "Which detail would they keep a little longer?",
            "es": "¿Qué detalle querrían conservar un poco más?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Разрешение на радость",
            "en": "Permission for joy",
            "es": "Permiso para disfrutar"
          },
          "narration": {
            "ru": "Герой замечает, что может оставить приятную паузу без оправданий. Выбрать одну доступную обычную радость на ближайший день либо ничего не планировать.",
            "en": "The character notices they can take a pleasant pause without justification. Choose one accessible everyday joy for the coming day, or make no plan.",
            "es": "El personaje nota que puede disfrutar de una pausa sin justificarse. Elige una alegría cotidiana accesible para el próximo día o no hagas ningún plan."
          },
          "question": {
            "ru": "Что было бы приятно попробовать без обязательства?",
            "en": "What might be pleasant to try without obligation?",
            "es": "¿Qué sería agradable probar sin obligación?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "Сегодня представим ключ от маленького пространства, в котором взрослый герой сам выбирает, что ему приятно.",
            "en": "Today imagine a key to a little space where an adult character chooses what is pleasant.",
            "es": "Hoy imaginaremos una llave de un pequeño espacio donde un personaje adulto elige lo que le resulta agradable."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Какая обычная деталь делает день немного приятнее?",
            "en": "What everyday detail makes a day a little more pleasant?",
            "es": "¿Qué detalle cotidiano hace el día un poco más agradable?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Ключ и дверь",
            "en": "The key and door",
            "es": "La llave y la puerta"
          },
          "script": {
            "ru": "Герой находит ключ от уютной комнаты. Он может войти, остаться снаружи или изменить место. Рассказать сцену, затем дать выбрать.",
            "en": "A character finds a key to a cozy room. They may enter, stay outside, or change the place. Narrate, then let the listener choose.",
            "es": "Un personaje encuentra la llave de una habitación acogedora. Puede entrar, quedarse fuera o cambiar el lugar. Narra y deja elegir."
          },
          "question": {
            "ru": "Что сделает это пространство по-настоящему своим?",
            "en": "What makes this space feel like their own?",
            "es": "¿Qué hace que el lugar se sienta propio?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Три маленькие радости",
            "en": "Three little joys",
            "es": "Tres pequeñas alegrías"
          },
          "script": {
            "ru": "Внутри могут быть книга, чашка чая, музыка, цветы или свет из окна. Пусть герой выберет до трёх нейтральных деталей, а рассказчик мягко соединит их.",
            "en": "Inside there might be a book, tea, music, flowers or window light. Let the character choose up to three neutral details and weave them into the story.",
            "es": "Dentro puede haber un libro, té, música, flores o luz de la ventana. Deja que el personaje elija hasta tres detalles neutros e intégralos en la historia."
          },
          "question": {
            "ru": "Какую деталь хочется оставить дольше?",
            "en": "Which detail would they keep a little longer?",
            "es": "¿Qué detalle querrían conservar un poco más?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Разрешение на радость",
            "en": "Permission for joy",
            "es": "Permiso para disfrutar"
          },
          "script": {
            "ru": "Герой замечает, что может оставить приятную паузу без оправданий. Выбрать одну доступную обычную радость на ближайший день либо ничего не планировать.",
            "en": "The character notices they can take a pleasant pause without justification. Choose one accessible everyday joy for the coming day, or make no plan.",
            "es": "El personaje nota que puede disfrutar de una pausa sin justificarse. Elige una alegría cotidiana accesible para el próximo día o no hagas ningún plan."
          },
          "question": {
            "ru": "Что было бы приятно попробовать без обязательства?",
            "en": "What might be pleasant to try without obligation?",
            "es": "¿Qué sería agradable probar sin obligación?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_02",
      "number": 2,
      "title": {
        "ru": "Коллекционер ощущений",
        "en": "Collector of Sensations",
        "es": "Coleccionista de sensaciones"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Яснее замечать комфортные впечатления и собственные предпочтения.",
        "en": "Notice comfortable impressions and personal preferences more clearly.",
        "es": "Notar con más claridad las impresiones cómodas y las preferencias propias."
      },
      "outcome": {
        "ru": "Личная палитра комфортных впечатлений.",
        "en": "A personal palette of comfortable impressions.",
        "es": "Una paleta personal de impresiones cómodas."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Палитра",
            "en": "Palette",
            "es": "Paleta"
          },
          "narration": {
            "ru": "Герой собирает три нейтральных впечатления — цвет, звук, фактуру. Можно использовать только одно или наблюдать реальный предмет.",
            "en": "The character collects three neutral impressions: a color, a sound, a texture. One is enough, or simply observe a real object.",
            "es": "El personaje reúne tres impresiones neutras: color, sonido y textura. Una basta, o se puede observar un objeto real."
          },
          "question": {
            "ru": "Какой элемент кажется наиболее комфортным?",
            "en": "Which element feels most comfortable?",
            "es": "¿Qué elemento resulta más cómodo?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Два коллажа",
            "en": "Two collages",
            "es": "Dos collages"
          },
          "narration": {
            "ru": "Рассказчик создаёт две версии комнаты из выбранных деталей. Герой сравнивает их и может убрать любую неприятную деталь.",
            "en": "The narrator creates two versions of a room from the chosen details. The character compares them and may remove anything unwelcome.",
            "es": "El narrador crea dos versiones de una habitación con los detalles elegidos. El personaje las compara y puede retirar cualquier detalle desagradable."
          },
          "question": {
            "ru": "Какую композицию хочется выбрать и почему?",
            "en": "Which arrangement would they choose, and why?",
            "es": "¿Qué composición elegirían y por qué?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Своя коллекция",
            "en": "Personal collection",
            "es": "Colección propia"
          },
          "narration": {
            "ru": "Вернуться к окружающему пространству. Выбрать одно впечатление, которое хочется сохранить в памяти. Никаких обязательных телесных упражнений.",
            "en": "Return to the surroundings. Choose one impression to remember. No required bodily exercises.",
            "es": "Vuelve al entorno. Elige una impresión para recordar. No hay ejercicios corporales obligatorios."
          },
          "question": {
            "ru": "Где такую деталь можно встретить в обычной жизни?",
            "en": "Where might this detail appear in ordinary life?",
            "es": "¿Dónde podría aparecer ese detalle en la vida cotidiana?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "Представим мастерскую, где собирают цвета, звуки и фактуры, словно редкие красивые находки.",
            "en": "Imagine a studio that collects colors, sounds and textures like rare beautiful finds.",
            "es": "Imagina un taller que reúne colores, sonidos y texturas como hallazgos preciosos."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Какой цвет, звук или аромат вам обычно приятен? Можно выбрать нейтральную деталь.",
            "en": "Which color, sound or scent is usually pleasant to you? A neutral detail is fine.",
            "es": "¿Qué color, sonido o aroma suele agradarte? Puedes elegir un detalle neutro."
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Палитра",
            "en": "Palette",
            "es": "Paleta"
          },
          "script": {
            "ru": "Герой собирает три нейтральных впечатления — цвет, звук, фактуру. Можно использовать только одно или наблюдать реальный предмет.",
            "en": "The character collects three neutral impressions: a color, a sound, a texture. One is enough, or simply observe a real object.",
            "es": "El personaje reúne tres impresiones neutras: color, sonido y textura. Una basta, o se puede observar un objeto real."
          },
          "question": {
            "ru": "Какой элемент кажется наиболее комфортным?",
            "en": "Which element feels most comfortable?",
            "es": "¿Qué elemento resulta más cómodo?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Два коллажа",
            "en": "Two collages",
            "es": "Dos collages"
          },
          "script": {
            "ru": "Рассказчик создаёт две версии комнаты из выбранных деталей. Герой сравнивает их и может убрать любую неприятную деталь.",
            "en": "The narrator creates two versions of a room from the chosen details. The character compares them and may remove anything unwelcome.",
            "es": "El narrador crea dos versiones de una habitación con los detalles elegidos. El personaje las compara y puede retirar cualquier detalle desagradable."
          },
          "question": {
            "ru": "Какую композицию хочется выбрать и почему?",
            "en": "Which arrangement would they choose, and why?",
            "es": "¿Qué composición elegirían y por qué?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Своя коллекция",
            "en": "Personal collection",
            "es": "Colección propia"
          },
          "script": {
            "ru": "Вернуться к окружающему пространству. Выбрать одно впечатление, которое хочется сохранить в памяти. Никаких обязательных телесных упражнений.",
            "en": "Return to the surroundings. Choose one impression to remember. No required bodily exercises.",
            "es": "Vuelve al entorno. Elige una impresión para recordar. No hay ejercicios corporales obligatorios."
          },
          "question": {
            "ru": "Где такую деталь можно встретить в обычной жизни?",
            "en": "Where might this detail appear in ordinary life?",
            "es": "¿Dónde podría aparecer ese detalle en la vida cotidiana?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_03",
      "number": 3,
      "title": {
        "ru": "Тайный сад желаний",
        "en": "The Secret Garden of Desires",
        "es": "El jardín secreto de los deseos"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Различать любопытство, личную ценность и границу, без необходимости раскрывать частные подробности.",
        "en": "Distinguish curiosity, values and boundaries without disclosing private details.",
        "es": "Distinguir curiosidad, valores y límites sin revelar detalles privados."
      },
      "outcome": {
        "ru": "Одна значимая ценность и поддерживающая её граница.",
        "en": "One meaningful value and a boundary that supports it.",
        "es": "Un valor significativo y un límite que lo protege."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Ворота сада",
            "en": "Garden gate",
            "es": "La entrada del jardín"
          },
          "narration": {
            "ru": "Взрослый герой сам решает, приблизиться ли к воротам, войти или остаться у входа. Все варианты равноправны.",
            "en": "An adult character chooses whether to approach the gate, enter or stay outside. All options are equally valid.",
            "es": "Un personaje adulto decide acercarse, entrar o quedarse fuera. Todas las opciones son válidas."
          },
          "question": {
            "ru": "Что помогает сохранять свободу выбора?",
            "en": "What helps preserve freedom of choice?",
            "es": "¿Qué ayuda a conservar la libertad de elegir?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Три тропинки",
            "en": "Three paths",
            "es": "Tres senderos"
          },
          "narration": {
            "ru": "Тропинки символизируют интересное, нежелательное и пока неизвестное. Не просить раскрывать содержание; можно выбрать только цвет или название.",
            "en": "The paths represent welcome, unwelcome and uncertain possibilities. Do not ask for private content; a color or title is enough.",
            "es": "Los senderos representan lo bienvenido, lo no deseado y lo incierto. No pidas contenido privado; basta un color o un nombre."
          },
          "question": {
            "ru": "Какую тропинку герой выбирает сегодня?",
            "en": "Which path does the character choose today?",
            "es": "¿Qué sendero elige hoy el personaje?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Сад остаётся вашим",
            "en": "The garden stays yours",
            "es": "El jardín sigue siendo tuyo"
          },
          "narration": {
            "ru": "Герой может оставить некоторые места закрытыми. Вернуться к обычному разговору и по желанию назвать одну ценность и одну границу без подробностей.",
            "en": "The character may keep some places closed. Return to ordinary conversation and optionally name one value and one boundary without details.",
            "es": "El personaje puede dejar algunos lugares cerrados. Vuelve a la conversación normal y, si se desea, nombra un valor y un límite sin detalles."
          },
          "question": {
            "ru": "Что помогает уважать эту границу?",
            "en": "What helps honor that boundary?",
            "es": "¿Qué ayuda a respetar ese límite?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "У каждого сада могут быть открытые дорожки и тихие места, в которые не обязательно входить.",
            "en": "Every garden can have open paths and quiet places that no one needs to enter.",
            "es": "Cada jardín puede tener senderos abiertos y lugares tranquilos en los que no es obligatorio entrar."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Какое качество хотелось бы исследовать: свободу, доверие, красоту или любопытство?",
            "en": "Which quality would you like to explore: freedom, trust, beauty or curiosity?",
            "es": "¿Qué cualidad quieres explorar: libertad, confianza, belleza o curiosidad?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Ворота сада",
            "en": "Garden gate",
            "es": "La entrada del jardín"
          },
          "script": {
            "ru": "Взрослый герой сам решает, приблизиться ли к воротам, войти или остаться у входа. Все варианты равноправны.",
            "en": "An adult character chooses whether to approach the gate, enter or stay outside. All options are equally valid.",
            "es": "Un personaje adulto decide acercarse, entrar o quedarse fuera. Todas las opciones son válidas."
          },
          "question": {
            "ru": "Что помогает сохранять свободу выбора?",
            "en": "What helps preserve freedom of choice?",
            "es": "¿Qué ayuda a conservar la libertad de elegir?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Три тропинки",
            "en": "Three paths",
            "es": "Tres senderos"
          },
          "script": {
            "ru": "Тропинки символизируют интересное, нежелательное и пока неизвестное. Не просить раскрывать содержание; можно выбрать только цвет или название.",
            "en": "The paths represent welcome, unwelcome and uncertain possibilities. Do not ask for private content; a color or title is enough.",
            "es": "Los senderos representan lo bienvenido, lo no deseado y lo incierto. No pidas contenido privado; basta un color o un nombre."
          },
          "question": {
            "ru": "Какую тропинку герой выбирает сегодня?",
            "en": "Which path does the character choose today?",
            "es": "¿Qué sendero elige hoy el personaje?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Сад остаётся вашим",
            "en": "The garden stays yours",
            "es": "El jardín sigue siendo tuyo"
          },
          "script": {
            "ru": "Герой может оставить некоторые места закрытыми. Вернуться к обычному разговору и по желанию назвать одну ценность и одну границу без подробностей.",
            "en": "The character may keep some places closed. Return to ordinary conversation and optionally name one value and one boundary without details.",
            "es": "El personaje puede dejar algunos lugares cerrados. Vuelve a la conversación normal y, si se desea, nombra un valor y un límite sin detalles."
          },
          "question": {
            "ru": "Что помогает уважать эту границу?",
            "en": "What helps honor that boundary?",
            "es": "¿Qué ayuda a respetar ese límite?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_04",
      "number": 4,
      "title": {
        "ru": "Красная скамейка",
        "en": "The Red Bench",
        "es": "El banco rojo"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Эмоциональная близость, доверие и возможность выбирать дистанцию.",
        "en": "Emotional closeness, trust and freedom to choose distance.",
        "es": "Cercanía emocional, confianza y libertad de elegir distancia."
      },
      "outcome": {
        "ru": "Выбранное качество близости и комфортная дистанция.",
        "en": "A chosen quality of closeness and a comfortable distance.",
        "es": "Una cualidad elegida de cercanía y una distancia cómoda."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Выбор места",
            "en": "Choose a place",
            "es": "Elegir un lugar"
          },
          "narration": {
            "ru": "Взрослый герой выбирает сесть на скамейку, пройти мимо или наблюдать издалека. Другой взрослый появляется только по желанию автора.",
            "en": "An adult character chooses to sit, walk past or observe from a distance. Another adult appears only if the co-author wishes.",
            "es": "Un personaje adulto decide sentarse, pasar de largo u observar desde lejos. Otra persona adulta aparece solo si el coautor lo desea."
          },
          "question": {
            "ru": "Какой вариант кажется удобным?",
            "en": "Which option feels comfortable?",
            "es": "¿Qué opción resulta cómoda?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Разговор без спешки",
            "en": "An unhurried conversation",
            "es": "Conversación sin prisa"
          },
          "narration": {
            "ru": "Если выбрана встреча, другой герой спрашивает разрешения присесть. Создать короткий обмен о музыке, погоде или путешествии; показать взаимное внимание, а не обязательное сближение.",
            "en": "If a meeting was chosen, the other character asks permission to sit. Create a short exchange about music, weather or travel; show mutual attention, not obligatory closeness.",
            "es": "Si se eligió el encuentro, el otro personaje pide permiso para sentarse. Crea un breve diálogo sobre música, tiempo o viajes; muestra atención mutua, no cercanía obligatoria."
          },
          "question": {
            "ru": "По какой детали герой понял бы, что его услышали?",
            "en": "What would show the character they were heard?",
            "es": "¿Qué detalle mostraría al personaje que le escucharon?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Право на расстояние",
            "en": "The right to distance",
            "es": "Derecho a la distancia"
          },
          "narration": {
            "ru": "Герои могут продолжить беседу, сменить тему или расстаться. Выбрать финал и заметить одну важную черту уважительного общения.",
            "en": "The characters may continue, change the subject or say goodbye. Choose an ending and notice one quality of respectful communication.",
            "es": "Los personajes pueden continuar, cambiar de tema o despedirse. Elige un final y observa una cualidad de la comunicación respetuosa."
          },
          "question": {
            "ru": "Что из этого хотелось бы видеть в реальных отношениях?",
            "en": "Which quality would you welcome in real relationships?",
            "es": "¿Qué cualidad te gustaría encontrar en relaciones reales?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "В тихом парке стоит красная скамейка. Для этой истории не требуется, чтобы кто-то обязательно сидел рядом.",
            "en": "A red bench stands in a quiet park. This story does not require anyone to sit beside the character.",
            "es": "En un parque tranquilo hay un banco rojo. Esta historia no exige que alguien se siente al lado del personaje."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Что делает обычную беседу тёплой и безопасной?",
            "en": "What makes an ordinary conversation warm and safe?",
            "es": "¿Qué hace cálida y segura una conversación cotidiana?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Выбор места",
            "en": "Choose a place",
            "es": "Elegir un lugar"
          },
          "script": {
            "ru": "Взрослый герой выбирает сесть на скамейку, пройти мимо или наблюдать издалека. Другой взрослый появляется только по желанию автора.",
            "en": "An adult character chooses to sit, walk past or observe from a distance. Another adult appears only if the co-author wishes.",
            "es": "Un personaje adulto decide sentarse, pasar de largo u observar desde lejos. Otra persona adulta aparece solo si el coautor lo desea."
          },
          "question": {
            "ru": "Какой вариант кажется удобным?",
            "en": "Which option feels comfortable?",
            "es": "¿Qué opción resulta cómoda?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Разговор без спешки",
            "en": "An unhurried conversation",
            "es": "Conversación sin prisa"
          },
          "script": {
            "ru": "Если выбрана встреча, другой герой спрашивает разрешения присесть. Создать короткий обмен о музыке, погоде или путешествии; показать взаимное внимание, а не обязательное сближение.",
            "en": "If a meeting was chosen, the other character asks permission to sit. Create a short exchange about music, weather or travel; show mutual attention, not obligatory closeness.",
            "es": "Si se eligió el encuentro, el otro personaje pide permiso para sentarse. Crea un breve diálogo sobre música, tiempo o viajes; muestra atención mutua, no cercanía obligatoria."
          },
          "question": {
            "ru": "По какой детали герой понял бы, что его услышали?",
            "en": "What would show the character they were heard?",
            "es": "¿Qué detalle mostraría al personaje que le escucharon?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Право на расстояние",
            "en": "The right to distance",
            "es": "Derecho a la distancia"
          },
          "script": {
            "ru": "Герои могут продолжить беседу, сменить тему или расстаться. Выбрать финал и заметить одну важную черту уважительного общения.",
            "en": "The characters may continue, change the subject or say goodbye. Choose an ending and notice one quality of respectful communication.",
            "es": "Los personajes pueden continuar, cambiar de tema o despedirse. Elige un final y observa una cualidad de la comunicación respetuosa."
          },
          "question": {
            "ru": "Что из этого хотелось бы видеть в реальных отношениях?",
            "en": "Which quality would you welcome in real relationships?",
            "es": "¿Qué cualidad te gustaría encontrar en relaciones reales?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_05",
      "number": 5,
      "title": {
        "ru": "Алхимия желания",
        "en": "The Alchemy of Desire",
        "es": "La alquimia del deseo"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Различать условия, поддерживающие интерес, и давление ожиданий.",
        "en": "Distinguish conditions that support interest from the pressure of expectations.",
        "es": "Distinguir condiciones que favorecen el interés de la presión de las expectativas."
      },
      "outcome": {
        "ru": "Одно поддерживающее условие и одно ограничение, которые человек сам выбрал назвать.",
        "en": "One supportive condition and one limitation the person chooses to name.",
        "es": "Una condición de apoyo y un límite que la persona decide nombrar."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Пять регуляторов",
            "en": "Five dials",
            "es": "Cinco reguladores"
          },
          "narration": {
            "ru": "Герой видит условные регуляторы времени, отдыха, приватности, доверия и свободы от ожиданий. Выбрать один, не измеряя интимные реакции.",
            "en": "The character sees imaginary dials for time, rest, privacy, trust and freedom from expectations. Choose one without measuring intimate responses.",
            "es": "El personaje ve reguladores imaginarios de tiempo, descanso, privacidad, confianza y libertad de expectativas. Elige uno sin medir reacciones íntimas."
          },
          "question": {
            "ru": "Какой регулятор был бы важен сегодня?",
            "en": "Which dial might matter today?",
            "es": "¿Qué regulador podría importar hoy?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Два вечера",
            "en": "Two evenings",
            "es": "Dos veladas"
          },
          "narration": {
            "ru": "Рассказать две версии одного обычного вечера: с поспешностью и с возможностью выбирать темп. Герой отмечает, какая версия подходит ему, либо оставляет обе.",
            "en": "Tell two versions of an ordinary evening: rushed, or with freedom to choose the pace. The character chooses a fitting version or leaves both aside.",
            "es": "Cuenta dos versiones de una velada cotidiana: con prisa o con libertad para elegir el ritmo. El personaje elige la que encaja o deja ambas."
          },
          "question": {
            "ru": "Что изменилось в ощущении свободы?",
            "en": "What changed in the sense of freedom?",
            "es": "¿Qué cambió en la sensación de libertad?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Один мягкий шаг",
            "en": "One gentle step",
            "es": "Un paso suave"
          },
          "narration": {
            "ru": "Выбрать реалистичное улучшение повседневных условий: время на отдых, уважительный разговор или отсутствие плана. Не ставить задачу испытывать желание.",
            "en": "Choose a realistic improvement to everyday conditions: time to rest, a respectful conversation, or no plan. Do not set a goal of experiencing desire.",
            "es": "Elige una mejora realista de las condiciones cotidianas: tiempo de descanso, una conversación respetuosa o ningún plan. No fijes como meta sentir deseo."
          },
          "question": {
            "ru": "Что было бы поддержкой, а не ещё одной обязанностью?",
            "en": "What would feel supportive rather than another obligation?",
            "es": "¿Qué sería un apoyo y no otra obligación?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "Представим маленькую лабораторию, где время, отдых и доверие меняют атмосферу обычной встречи.",
            "en": "Imagine a little laboratory where time, rest and trust change the atmosphere of an ordinary meeting.",
            "es": "Imagina un pequeño laboratorio donde el tiempo, el descanso y la confianza cambian el ambiente de un encuentro cotidiano."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Какие условия помогают вам легче оставаться собой?",
            "en": "Which conditions help you feel more like yourself?",
            "es": "¿Qué condiciones te ayudan a sentirte más tú?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Пять регуляторов",
            "en": "Five dials",
            "es": "Cinco reguladores"
          },
          "script": {
            "ru": "Герой видит условные регуляторы времени, отдыха, приватности, доверия и свободы от ожиданий. Выбрать один, не измеряя интимные реакции.",
            "en": "The character sees imaginary dials for time, rest, privacy, trust and freedom from expectations. Choose one without measuring intimate responses.",
            "es": "El personaje ve reguladores imaginarios de tiempo, descanso, privacidad, confianza y libertad de expectativas. Elige uno sin medir reacciones íntimas."
          },
          "question": {
            "ru": "Какой регулятор был бы важен сегодня?",
            "en": "Which dial might matter today?",
            "es": "¿Qué regulador podría importar hoy?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Два вечера",
            "en": "Two evenings",
            "es": "Dos veladas"
          },
          "script": {
            "ru": "Рассказать две версии одного обычного вечера: с поспешностью и с возможностью выбирать темп. Герой отмечает, какая версия подходит ему, либо оставляет обе.",
            "en": "Tell two versions of an ordinary evening: rushed, or with freedom to choose the pace. The character chooses a fitting version or leaves both aside.",
            "es": "Cuenta dos versiones de una velada cotidiana: con prisa o con libertad para elegir el ritmo. El personaje elige la que encaja o deja ambas."
          },
          "question": {
            "ru": "Что изменилось в ощущении свободы?",
            "en": "What changed in the sense of freedom?",
            "es": "¿Qué cambió en la sensación de libertad?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Один мягкий шаг",
            "en": "One gentle step",
            "es": "Un paso suave"
          },
          "script": {
            "ru": "Выбрать реалистичное улучшение повседневных условий: время на отдых, уважительный разговор или отсутствие плана. Не ставить задачу испытывать желание.",
            "en": "Choose a realistic improvement to everyday conditions: time to rest, a respectful conversation, or no plan. Do not set a goal of experiencing desire.",
            "es": "Elige una mejora realista de las condiciones cotidianas: tiempo de descanso, una conversación respetuosa o ningún plan. No fijes como meta sentir deseo."
          },
          "question": {
            "ru": "Что было бы поддержкой, а не ещё одной обязанностью?",
            "en": "What would feel supportive rather than another obligation?",
            "es": "¿Qué sería un apoyo y no otra obligación?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_06",
      "number": 6,
      "title": {
        "ru": "Театр фантазий",
        "en": "The Theater of Imagination",
        "es": "El teatro de la imaginación"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Свободное воображение, самопринятие и различение мысли, ценности и действия.",
        "en": "Imaginative freedom, self-acceptance and distinguishing thought, value and action.",
        "es": "Libertad imaginativa, autoaceptación y distinción entre pensamiento, valor y acción."
      },
      "outcome": {
        "ru": "Ясное различение воображения, ценностей и реальных решений.",
        "en": "A clearer distinction between imagination, values and real decisions.",
        "es": "Una distinción más clara entre imaginación, valores y decisiones reales."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Маска качества",
            "en": "A mask of qualities",
            "es": "La máscara de una cualidad"
          },
          "narration": {
            "ru": "Выбрать символическую маску одного качества. Рассказчик описывает взрослого героя в ней, не превращая клиента или коуча в романтического партнёра.",
            "en": "Choose a symbolic mask for a quality. Describe an adult fictional character wearing it, without casting the client or coach as a romantic partner.",
            "es": "Elige una máscara simbólica de una cualidad. Describe a un personaje adulto ficticio que la lleva, sin convertir al cliente ni al coach en pareja romántica."
          },
          "question": {
            "ru": "Что эта маска помогает выразить?",
            "en": "What does the mask help express?",
            "es": "¿Qué ayuda a expresar esa máscara?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Две точки зрения",
            "en": "Two viewpoints",
            "es": "Dos perspectivas"
          },
          "narration": {
            "ru": "Показать одно нейтральное событие — приглашение на танец, разговор или новое путешествие — с двух точек зрения. У каждого героя сохраняется выбор.",
            "en": "Show a neutral event—a dance invitation, conversation or new journey—from two viewpoints. Each character keeps their choice.",
            "es": "Muestra un hecho neutro—una invitación a bailar, una conversación o un viaje—desde dos perspectivas. Cada personaje conserva su elección."
          },
          "question": {
            "ru": "Что стало понятнее после смены точки зрения?",
            "en": "What became clearer after changing viewpoints?",
            "es": "¿Qué se aclaró al cambiar de perspectiva?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Занавес",
            "en": "Curtain",
            "es": "Telón"
          },
          "narration": {
            "ru": "История может остаться только в воображении. Различить вымысел, важную ценность и возможное действие в реальной жизни, для которого нужно взаимное согласие.",
            "en": "The story may remain entirely imaginary. Distinguish fiction, a meaningful value and any real-life action that requires mutual agreement.",
            "es": "La historia puede quedarse por completo en la imaginación. Distingue ficción, un valor significativo y cualquier acción real que requiera acuerdo mutuo."
          },
          "question": {
            "ru": "Какое качество хочется просто сохранить как идею?",
            "en": "Which quality would you like to keep just as an idea?",
            "es": "¿Qué cualidad te gustaría conservar solo como idea?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "Воображение похоже на театр: можно менять декорации, смотреть со стороны и не переносить сцену в жизнь.",
            "en": "Imagination is like a theater: you can change the scenery, watch from outside, and leave the scene in fiction.",
            "es": "La imaginación se parece a un teatro: puedes cambiar el decorado, mirar desde fuera y dejar la escena en la ficción."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Какое качество героя сегодня интересно исследовать: смелость, нежность, независимость или юмор?",
            "en": "Which character quality is interesting today: courage, tenderness, independence or humor?",
            "es": "¿Qué cualidad interesa explorar hoy: valentía, ternura, independencia o humor?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Маска качества",
            "en": "A mask of qualities",
            "es": "La máscara de una cualidad"
          },
          "script": {
            "ru": "Выбрать символическую маску одного качества. Рассказчик описывает взрослого героя в ней, не превращая клиента или коуча в романтического партнёра.",
            "en": "Choose a symbolic mask for a quality. Describe an adult fictional character wearing it, without casting the client or coach as a romantic partner.",
            "es": "Elige una máscara simbólica de una cualidad. Describe a un personaje adulto ficticio que la lleva, sin convertir al cliente ni al coach en pareja romántica."
          },
          "question": {
            "ru": "Что эта маска помогает выразить?",
            "en": "What does the mask help express?",
            "es": "¿Qué ayuda a expresar esa máscara?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Две точки зрения",
            "en": "Two viewpoints",
            "es": "Dos perspectivas"
          },
          "script": {
            "ru": "Показать одно нейтральное событие — приглашение на танец, разговор или новое путешествие — с двух точек зрения. У каждого героя сохраняется выбор.",
            "en": "Show a neutral event—a dance invitation, conversation or new journey—from two viewpoints. Each character keeps their choice.",
            "es": "Muestra un hecho neutro—una invitación a bailar, una conversación o un viaje—desde dos perspectivas. Cada personaje conserva su elección."
          },
          "question": {
            "ru": "Что стало понятнее после смены точки зрения?",
            "en": "What became clearer after changing viewpoints?",
            "es": "¿Qué se aclaró al cambiar de perspectiva?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Занавес",
            "en": "Curtain",
            "es": "Telón"
          },
          "script": {
            "ru": "История может остаться только в воображении. Различить вымысел, важную ценность и возможное действие в реальной жизни, для которого нужно взаимное согласие.",
            "en": "The story may remain entirely imaginary. Distinguish fiction, a meaningful value and any real-life action that requires mutual agreement.",
            "es": "La historia puede quedarse por completo en la imaginación. Distingue ficción, un valor significativo y cualquier acción real que requiera acuerdo mutuo."
          },
          "question": {
            "ru": "Какое качество хочется просто сохранить как идею?",
            "en": "Which quality would you like to keep just as an idea?",
            "es": "¿Qué cualidad te gustaría conservar solo como idea?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_07",
      "number": 7,
      "title": {
        "ru": "За закрытой дверью",
        "en": "Behind the Closed Door",
        "es": "Detrás de la puerta cerrada"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Умение выразить потребность, согласие и границу без давления.",
        "en": "Express a need, agreement and boundary without pressure.",
        "es": "Expresar una necesidad, acuerdo y límite sin presión."
      },
      "outcome": {
        "ru": "Одна выбранная фраза для уважительного общения и право отказаться.",
        "en": "One chosen phrase for respectful communication and the right to decline.",
        "es": "Una frase elegida para la comunicación respetuosa y el derecho a negarse."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Свой порог",
            "en": "Your own threshold",
            "es": "Tu propio umbral"
          },
          "narration": {
            "ru": "Взрослый герой выбирает удобное место для обычной беседы, возможность уйти и объём того, чем он готов поделиться.",
            "en": "An adult character chooses a comfortable place for an ordinary conversation, the ability to leave and how much to share.",
            "es": "Un personaje adulto elige un lugar cómodo para conversar, la posibilidad de irse y cuánto compartir."
          },
          "question": {
            "ru": "Что сделало бы начало разговора спокойным?",
            "en": "What would make the beginning feel calm?",
            "es": "¿Qué haría tranquilo el comienzo?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Три простые фразы",
            "en": "Three simple sentences",
            "es": "Tres frases sencillas"
          },
          "narration": {
            "ru": "Рассмотреть нейтральные фразы: «Мне важно…», «Об этом я пока не хочу говорить», «Давай сначала договоримся». Можно выбрать готовую, не сообщая содержание.",
            "en": "Consider neutral phrases: “I value…”, “I don't want to discuss that now”, “Let's agree first.” A ready-made phrase is enough; no private content is needed.",
            "es": "Considera frases neutras: «Para mí es importante…», «Ahora no quiero hablar de eso», «Primero pongámonos de acuerdo». Basta elegir una frase sin revelar detalles."
          },
          "question": {
            "ru": "Какая фраза звучит естественнее?",
            "en": "Which phrase sounds more natural?",
            "es": "¿Qué frase suena más natural?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Ответ без давления",
            "en": "A pressure-free answer",
            "es": "Una respuesta sin presión"
          },
          "narration": {
            "ru": "Вымышленный собеседник уважает просьбу, паузу или отказ. Предложить финал, в котором достоинство обоих сохраняется. Вернуться к обычному разговору.",
            "en": "The fictional conversation partner respects a request, pause or refusal. Offer an ending that preserves both people's dignity. Return to ordinary conversation.",
            "es": "La otra persona ficticia respeta una petición, pausa o negativa. Ofrece un final que conserve la dignidad de ambos. Vuelve a la conversación normal."
          },
          "question": {
            "ru": "Как понять, что границу действительно услышали?",
            "en": "How can someone tell a boundary was heard?",
            "es": "¿Cómo saber que se respetó un límite?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "Дверь в этой истории означает право решать, о чём говорить и что оставить личным.",
            "en": "The door in this story represents the right to decide what to discuss and what to keep private.",
            "es": "La puerta de esta historia representa el derecho a decidir de qué hablar y qué conservar en privado."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Что помогает говорить честно и чувствовать уважение?",
            "en": "What helps you speak honestly and feel respected?",
            "es": "¿Qué te ayuda a hablar con sinceridad y sentir respeto?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Свой порог",
            "en": "Your own threshold",
            "es": "Tu propio umbral"
          },
          "script": {
            "ru": "Взрослый герой выбирает удобное место для обычной беседы, возможность уйти и объём того, чем он готов поделиться.",
            "en": "An adult character chooses a comfortable place for an ordinary conversation, the ability to leave and how much to share.",
            "es": "Un personaje adulto elige un lugar cómodo para conversar, la posibilidad de irse y cuánto compartir."
          },
          "question": {
            "ru": "Что сделало бы начало разговора спокойным?",
            "en": "What would make the beginning feel calm?",
            "es": "¿Qué haría tranquilo el comienzo?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Три простые фразы",
            "en": "Three simple sentences",
            "es": "Tres frases sencillas"
          },
          "script": {
            "ru": "Рассмотреть нейтральные фразы: «Мне важно…», «Об этом я пока не хочу говорить», «Давай сначала договоримся». Можно выбрать готовую, не сообщая содержание.",
            "en": "Consider neutral phrases: “I value…”, “I don't want to discuss that now”, “Let's agree first.” A ready-made phrase is enough; no private content is needed.",
            "es": "Considera frases neutras: «Para mí es importante…», «Ahora no quiero hablar de eso», «Primero pongámonos de acuerdo». Basta elegir una frase sin revelar detalles."
          },
          "question": {
            "ru": "Какая фраза звучит естественнее?",
            "en": "Which phrase sounds more natural?",
            "es": "¿Qué frase suena más natural?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Ответ без давления",
            "en": "A pressure-free answer",
            "es": "Una respuesta sin presión"
          },
          "script": {
            "ru": "Вымышленный собеседник уважает просьбу, паузу или отказ. Предложить финал, в котором достоинство обоих сохраняется. Вернуться к обычному разговору.",
            "en": "The fictional conversation partner respects a request, pause or refusal. Offer an ending that preserves both people's dignity. Return to ordinary conversation.",
            "es": "La otra persona ficticia respeta una petición, pausa o negativa. Ofrece un final que conserve la dignidad de ambos. Vuelve a la conversación normal."
          },
          "question": {
            "ru": "Как понять, что границу действительно услышали?",
            "en": "How can someone tell a boundary was heard?",
            "es": "¿Cómo saber que se respetó un límite?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    },
    {
      "id": "erotic_fantasies_08",
      "number": 8,
      "title": {
        "ru": "Моё искусство наслаждения",
        "en": "My Art of Enjoyment",
        "es": "Mi arte del disfrute"
      },
      "minutes": 25,
      "admission": "held",
      "purpose": {
        "ru": "Объединить открытия и выбрать собственный следующий шаг без требования результата.",
        "en": "Integrate discoveries and choose a next step without demanding an outcome.",
        "es": "Integrar descubrimientos y elegir un paso propio sin exigir resultados."
      },
      "outcome": {
        "ru": "Личное резюме открытий и добровольный следующий шаг или пауза.",
        "en": "A personal summary of discoveries and an optional next step or pause.",
        "es": "Un resumen personal de descubrimientos y un siguiente paso voluntario o una pausa."
      },
      "practicums": [
        {
          "id": "P1",
          "title": {
            "ru": "Альбом впечатлений",
            "en": "Album of impressions",
            "es": "Álbum de impresiones"
          },
          "narration": {
            "ru": "Предложить вспомнить только желаемые нейтральные образы: ключ, цвет, сад, скамейку, лабораторию, театр или дверь. Не требовать воспоминаний о прошлых ответах.",
            "en": "Invite recall of only welcome neutral images: key, color, garden, bench, laboratory, theater or door. Do not require previous private answers.",
            "es": "Invita a recordar solo imágenes neutras deseadas: llave, color, jardín, banco, laboratorio, teatro o puerta. No exijas respuestas privadas anteriores."
          },
          "question": {
            "ru": "Какой образ хочется сохранить в альбоме?",
            "en": "Which image belongs in the album?",
            "es": "¿Qué imagen quieres guardar en el álbum?"
          }
        },
        {
          "id": "P2",
          "title": {
            "ru": "Своя маленькая история",
            "en": "A little story of one's own",
            "es": "Una pequeña historia propia"
          },
          "narration": {
            "ru": "Собрать короткую третьеличную новеллу вокруг выбранного качества. Герой сам определяет темп, границы и финал; можно просто послушать.",
            "en": "Create a short third-person story around the chosen quality. The character determines pace, boundaries and ending; listening alone is valid.",
            "es": "Crea una breve historia en tercera persona alrededor de la cualidad elegida. El personaje decide ritmo, límites y final; basta con escuchar."
          },
          "question": {
            "ru": "Какой финал выражает эту ценность?",
            "en": "Which ending expresses that value?",
            "es": "¿Qué final expresa ese valor?"
          }
        },
        {
          "id": "P3",
          "title": {
            "ru": "Перенос в обычную жизнь",
            "en": "Back to ordinary life",
            "es": "Regreso a la vida cotidiana"
          },
          "narration": {
            "ru": "Выбрать маленькое доступное действие, которое поддерживает благополучие, или осознанную паузу. Не оценивать успешность по чувственной реакции.",
            "en": "Choose a small accessible action that supports wellbeing, or a deliberate pause. Do not judge success by a sensual response.",
            "es": "Elige una pequeña acción accesible que apoye el bienestar o una pausa deliberada. No juzgues el éxito por una respuesta sensual."
          },
          "question": {
            "ru": "Что из путешествия хочется унести с собой?",
            "en": "What would you like to take with you?",
            "es": "¿Qué te gustaría llevarte del recorrido?"
          }
        }
      ],
      "stages": [
        {
          "id": "S01",
          "fromSec": 0,
          "toSec": 180,
          "title": {
            "ru": "Тёплый контакт и выбор темы",
            "en": "Warm contact and topic choice",
            "es": "Contacto cálido y elección del tema"
          },
          "script": {
            "ru": "Сегодня не нужно ничего доказывать. Представим альбом маленьких открытий из нашего путешествия.",
            "en": "Today there is nothing to prove. Imagine an album of small discoveries from our journey.",
            "es": "Hoy no hay nada que demostrar. Imagina un álbum de pequeños descubrimientos del recorrido."
          },
          "question": {
            "ru": "Как вам эта тема сегодня? Хотите её исследовать?",
            "en": "How does this topic feel today? Would you like to explore it?",
            "es": "¿Cómo te resulta el tema hoy? ¿Quieres explorarlo?"
          },
          "cue": "explicit-adult-topic-consent"
        },
        {
          "id": "S02",
          "fromSec": 180,
          "toSec": 360,
          "title": {
            "ru": "Личный фокус",
            "en": "Personal focus",
            "es": "Enfoque personal"
          },
          "script": {
            "ru": "Выслушать, отразить услышанное и выбрать один нейтральный фокус. Объяснить конкретную практику и получить отдельное согласие; отказ, слушание без образа и пауза допустимы. Не требовать личных интимных подробностей.",
            "en": "Listen, reflect and agree on one neutral focus. Explain the specific exercise and obtain separate consent; refusal, listening without imagery and a pause are valid. Do not require intimate personal details.",
            "es": "Escucha, refleja y acuerda un enfoque neutro. Explica el ejercicio y pide consentimiento separado; rechazar, escuchar sin imágenes o hacer una pausa es válido. No exijas detalles íntimos personales."
          },
          "question": {
            "ru": "Какое из качеств или открытий курса хочется вспомнить?",
            "en": "Which quality or discovery from the course would you like to remember?",
            "es": "¿Qué cualidad o descubrimiento del curso te gustaría recordar?"
          },
          "cue": "separate-method-consent"
        },
        {
          "id": "S03",
          "fromSec": 360,
          "toSec": 660,
          "title": {
            "ru": "Альбом впечатлений",
            "en": "Album of impressions",
            "es": "Álbum de impresiones"
          },
          "script": {
            "ru": "Предложить вспомнить только желаемые нейтральные образы: ключ, цвет, сад, скамейку, лабораторию, театр или дверь. Не требовать воспоминаний о прошлых ответах.",
            "en": "Invite recall of only welcome neutral images: key, color, garden, bench, laboratory, theater or door. Do not require previous private answers.",
            "es": "Invita a recordar solo imágenes neutras deseadas: llave, color, jardín, banco, laboratorio, teatro o puerta. No exijas respuestas privadas anteriores."
          },
          "question": {
            "ru": "Какой образ хочется сохранить в альбоме?",
            "en": "Which image belongs in the album?",
            "es": "¿Qué imagen quieres guardar en el álbum?"
          },
          "cue": "P1"
        },
        {
          "id": "S04",
          "fromSec": 660,
          "toSec": 960,
          "title": {
            "ru": "Своя маленькая история",
            "en": "A little story of one's own",
            "es": "Una pequeña historia propia"
          },
          "script": {
            "ru": "Собрать короткую третьеличную новеллу вокруг выбранного качества. Герой сам определяет темп, границы и финал; можно просто послушать.",
            "en": "Create a short third-person story around the chosen quality. The character determines pace, boundaries and ending; listening alone is valid.",
            "es": "Crea una breve historia en tercera persona alrededor de la cualidad elegida. El personaje decide ritmo, límites y final; basta con escuchar."
          },
          "question": {
            "ru": "Какой финал выражает эту ценность?",
            "en": "Which ending expresses that value?",
            "es": "¿Qué final expresa ese valor?"
          },
          "cue": "P2"
        },
        {
          "id": "S05",
          "fromSec": 960,
          "toSec": 1260,
          "title": {
            "ru": "Перенос в обычную жизнь",
            "en": "Back to ordinary life",
            "es": "Regreso a la vida cotidiana"
          },
          "script": {
            "ru": "Выбрать маленькое доступное действие, которое поддерживает благополучие, или осознанную паузу. Не оценивать успешность по чувственной реакции.",
            "en": "Choose a small accessible action that supports wellbeing, or a deliberate pause. Do not judge success by a sensual response.",
            "es": "Elige una pequeña acción accesible que apoye el bienestar o una pausa deliberada. No juzgues el éxito por una respuesta sensual."
          },
          "question": {
            "ru": "Что из путешествия хочется унести с собой?",
            "en": "What would you like to take with you?",
            "es": "¿Qué te gustaría llevarte del recorrido?"
          },
          "cue": "P3"
        },
        {
          "id": "S06",
          "fromSec": 1260,
          "toSec": 1500,
          "title": {
            "ru": "Интеграция и обратная связь",
            "en": "Integration and feedback",
            "es": "Integración y comentarios"
          },
          "script": {
            "ru": "Мягко завершить образ и вернуть внимание к реальной комнате. Спросить, что изменилось, если что-то изменилось. Не навязывать оценку или вывод. Можно назвать одну общую находку, оставить её личной или закончить без результата.",
            "en": "Gently end the imagery and return attention to the room. Ask what changed, if anything. Do not impose a rating or conclusion. The person may name one broad insight, keep it private or finish without an outcome.",
            "es": "Cierra suavemente la imagen y vuelve a la habitación. Pregunta qué cambió, si cambió algo. No impongas una puntuación o conclusión. Se puede nombrar un hallazgo general, mantenerlo en privado o terminar sin resultado."
          },
          "question": {
            "ru": "Что из сегодняшней встречи хочется сохранить?",
            "en": "What would you like to keep from today's session?",
            "es": "¿Qué te gustaría conservar de la sesión de hoy?"
          },
          "cue": "optional-reviewed-close"
        }
      ]
    }
  ],
  "coachStyles": {
    "carmen": {
      "ru": "Романтика, лёгкий юмор и неожиданная развязка; тёплая беседа. Не играет участницу новеллы.",
      "en": "Romance, light humor and an unexpected ending; warm conversation. Never a character in the romance.",
      "es": "Romance, humor ligero y un final inesperado; conversación cálida. Nunca participa como personaje romántico."
    },
    "dion": {
      "ru": "Живой вкус к жизни, спонтанность, интерес к обычным радостям; не требовать удовольствия.",
      "en": "Lively enjoyment of life, spontaneity and everyday joys; no pressure to feel pleasure.",
      "es": "Gusto por la vida, espontaneidad y alegrías cotidianas; sin exigir disfrute."
    },
    "diana": {
      "ru": "Непосредственность, свобода выбора, природа и тихий восторг от открытий; независимая нежность.",
      "en": "Fresh curiosity, freedom of choice, nature and quiet wonder; independent tenderness.",
      "es": "Curiosidad fresca, libertad de elegir, naturaleza y asombro tranquilo; ternura independiente."
    },
    "cleopatra": {
      "ru": "Достоинство, загадка, внимание к взаимности и ясным границам.",
      "en": "Dignity, mystery, reciprocity and clear boundaries.",
      "es": "Dignidad, misterio, reciprocidad y límites claros."
    },
    "genie": {
      "ru": "Воображение, удивительные совпадения и неожиданные возможности без обещания чудес.",
      "en": "Imagination, surprising coincidences and possibilities without promises of miracles.",
      "es": "Imaginación, coincidencias sorprendentes y posibilidades sin prometer milagros."
    },
    "merlin": {
      "ru": "Символический сюжет, мудрость и спокойное отношение к неоднозначности.",
      "en": "Symbolic story, wisdom and calm acceptance of ambiguity.",
      "es": "Relato simbólico, sabiduría y aceptación serena de la ambigüedad."
    },
    "sofia": {
      "ru": "Доверие, уважительный контакт, нежность и ясность в отношениях.",
      "en": "Trust, respectful contact, tenderness and relational clarity.",
      "es": "Confianza, contacto respetuoso, ternura y claridad en relaciones."
    },
    "default": {
      "ru": "Использовать утверждённый голос и характер выбранного коуча, уважать согласие и общий сценарий; не подменять героя собой.",
      "en": "Use the selected coach's approved voice and character, honor consent and the shared scenario; never substitute the coach for a story character.",
      "es": "Usa la voz y personalidad aprobadas del coach elegido, respeta el consentimiento y el guion compartido; no sustituyas a un personaje por el coach."
    }
  },
  "delivery": {
    "format": "coach-first, narrative with optional neutral choices",
    "narratorOnly": true,
    "adultFictionalCharacters": true,
    "explicitSceneEnactment": false,
    "providerAdmission": "held",
    "paidEnrollment": "held",
    "storage": "no-story-text; any future completion-only save requires explicit reviewed consent",
    "voiceMode": "therapeutic",
    "noRequiredRatings": true,
    "plannedCoursePriceUsd": 40,
    "paidLessonsCount": 8,
    "paidLessonMinutes": 25
  }
})
export function loveStoriesCoachScenario(id){return typeof id==='string'?[LOVE_STORIES_COACH_EDITION.trial,...LOVE_STORIES_COACH_EDITION.lessons].find(s=>s.id===id)??null:null}
