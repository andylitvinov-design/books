// Owner-requested 2026-12-12 guided immersion edition. Editorial text is
// neither an admission nor an audio cue. The existing Director,
// scope-bound opening/body evidence, and real playback pacer must authorize use.
// Never speak Dion's placeholders; resolve them only from the verified body plan.
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
const moduleRestIds=Object.freeze(['carmen','cleopatra','dion']);
const moduleRestAllowed=(id,locale)=>moduleRestIds.includes(id)&&['ru','en'].includes(locale)&&COACH_MODULE_REGISTRY.voiceAllowed(id,locale);
const dionRest=Object.freeze({
 ru:Object.freeze(['Искусство спокойного отдыха','Пассивный отдых с опорой','Можно отдыхать с доступной опорой, ничего не меняя в ощущениях.','Предлагаю несколько минут спокойного отдыха без движения и оценки тела. Хотите, я сопровожу вас?','Что вы выбираете: просто отдых без фокуса на теле или завершение?','Устройтесь так, как вам сейчас удобно. Опора уже под вами, и ничего не требуется делать. Глаза могут оставаться открытыми.|Пусть вокруг остаётся знакомая комната. Мягкий свет, воздух или тишина могут присутствовать рядом без усилия. Дыхание пусть идёт своим естественным ритмом.|Эти минуты принадлежат вам. Не нужно менять положение, напряжение или настроение. Иногда в простоте отдыха открывается тихий вкус жизни, даже если ничего не меняется.|Если цвет, звук или качество света уже приятно само по себе, пусть это остаётся рядом. Не нужно искать впечатление, создавать образ или сосредотачиваться на теле.|Пусть этот момент не спеша раскрывается. В нём есть место и приятному, и нейтральному, и усталости. Не надо заслуживать радость.|Останемся в том же свободном пространстве. Не требуйте от себя большего, чем сейчас доступно. Можно ничего не замечать и всё равно отдыхать.|Пусть мир вокруг сохраняет свой обычный ритм. Если уединение приятно, можно принять его. Если нет, побудьте в доступной вам тишине.|Не торопите эти несколько мгновений. Можно остановиться или изменить положение в любой момент. Нет обязанности удерживать удовольствие или что-либо доказывать.|Побудьте ещё немного в своём темпе. Возможно, остаётся тепло момента, возможно, обычное спокойствие или нейтральность. Любое переживание может быть таким, какое оно есть.|Теперь постепенно вернитесь к обычному присутствию. Заметьте комнату, свет и доступную опору, не спеша двигаться. Возьмите только то, что действительно вам подходит.',Object.freeze({rest:'Можно просто отдохнуть.'})]),
 en:Object.freeze(['The Art of Quiet Rest','Passive rest with support','You can rest with available support without trying to change what you feel.','I suggest a few minutes of quiet rest without moving or assessing the body. Would you like me to accompany you?','Would you prefer simple rest without focusing on the body, or to finish?','Settle in whatever way feels comfortable. Support is already there beneath you. Nothing needs doing, and your eyes may remain open.|Let the familiar room remain as it is. Soft light, air or quiet may be nearby. Let breathing keep its natural rhythm.|These moments belong to you. There is no need to change your position, tension or mood. Ordinary rest can have its own subtle richness.|If a sound or quality of light is already welcome, let it be nearby. No need to search for sensations or focus on the body.|Let this moment unfold unhurriedly. There is space for delight, neutrality and tiredness alike. You do not need to earn joy.|We can stay in the same easy space. Do not require more of yourself than is available. You may notice nothing and still rest.|Let the world keep its ordinary rhythm. If solitude feels pleasant, receive it. Otherwise, remain with whatever quiet is available without effort.|Do not hurry these moments. You may stop or change position whenever you wish. There is no obligation to sustain pleasure or prove anything.|Stay a little longer at your own pace. Perhaps there is warmth in the moment, familiar calm or neutrality. All experiences are welcome.|Gradually return to presence. Notice the room, light and support without rushing into movement. Take only what fits you.',Object.freeze({rest:'You can simply rest.'})]),
});
export const GUIDED_IMMERSION_RELEASE="express-antistress-20261212-guided-immersion";
const rows=[
  [
    "mira",
    "welcoming-support",
    "course",
    [
      [
        "Искусство защищённости",
        "Мягкая опора и уют",
        "Я начинаю с опоры. Когда что-то уже держит нас, можно немного отпустить усилие.",
        "Я помогу устроиться удобнее и дать опоре принять немного веса. Попробуем?",
        "Что сейчас удобнее — кресло, пол, другая опора или просто отдых?",
        "Дайте себе время устроиться. Глаза можно оставить открытыми.|Пусть дыхание идёт своим чередом, пока вы привыкаете к этому месту.|Можно чуть изменить положение, если так будет уютнее.|Почувствуйте, как выбранная опора принимает часть вашего веса.|Совсем немного веса уже приходится на эту поверхность.|Если удобно, можно позволить ей принять ещё самую малость.|Побудем здесь. Удобству можно дать время, даже если оно едва заметно.|Когда захочется что-то поправить, вы вольны устроиться по-своему.|Я рядом. Ещё несколько мгновений можно просто отдыхать.|Пусть то, что поддерживает вас, остаётся с вами и дальше.",
        {
          "chair": "Почувствуйте, как сиденье кресла или стула уже поддерживает вас.",
          "floor": "Если удобно, почувствуйте пол под стопами, без нажима и усилия.",
          "other": "Пусть та опора, которую вы выбрали, примет немного вашего веса."
        }
      ],
      [
        "The Art of Feeling Supported",
        "Gentle support and comfort",
        "I start with support. When something holds us, we can ease our effort.",
        "I’ll guide you to settle and let a surface take some weight. Shall we try?",
        "Would you prefer a chair, the floor, another support or just rest?",
        "Take time to settle. Your eyes can stay open.|Let breathing find its own rhythm as you settle here.|A small change of position might make you more comfortable.|Notice how your chosen surface is already supporting you.|Some of your weight is already resting on that surface.|If comfortable, let it take a little more weight.|Stay here awhile. Even the faintest ease can take time.|You can adjust your position whenever that feels more comfortable.|I’m here. Let these next moments be yours to rest.|That support can stay with you as we go on.",
        {
          "chair": "Notice the seat already holding some of your weight.",
          "floor": "Feel the floor beneath your feet without pressing down.",
          "other": "Let your chosen support take a little of your weight."
        }
      ],
      [
        "El arte de sentirse sostenido",
        "Apoyo suave y confort",
        "Empiezo por el apoyo. Cuando algo nos sostiene, podemos soltar un poco el esfuerzo.",
        "Te guiaré para acomodarte y dejar que el apoyo reciba tu peso. ¿Probamos?",
        "¿Prefieres una silla, el suelo, otro apoyo o simplemente descansar?",
        "Date tiempo para acomodarte. Puedes mantener los ojos abiertos.|Deja que la respiración siga su propio ritmo mientras te acomodas.|Quizá un pequeño cambio de postura te dé más comodidad.|Nota cómo el apoyo que elegiste ya te sostiene.|Parte de tu peso ya descansa sobre esa superficie.|Si te resulta cómodo, deja que reciba un poco más.|Quedémonos aquí un momento. Incluso una comodidad pequeña merece tiempo.|Puedes acomodarte de otra forma en cualquier momento que quieras.|Estoy aquí. Estos instantes son tuyos para descansar.|Deja que ese apoyo siga contigo mientras avanzamos poco a poco.",
        {
          "chair": "Nota cómo el asiento de la silla ya te sostiene.",
          "floor": "Siente el suelo bajo los pies, sin tener que presionar.",
          "other": "Deja que el apoyo elegido reciba un poco de peso."
        }
      ]
    ]
  ],
  [
    "max",
    "warrior-off-duty",
    "course",
    [
      [
        "Искусство отдыха воина",
        "Завершение усилия",
        "Для меня сила ещё и в том, чтобы вовремя закончить дежурство.",
        "Я помогу ненадолго отложить усилие и почувствовать, каково это — быть свободным от задач. Попробуем?",
        "Что отложим — спешку, действия, желание что-то доказать или просто отдохнём?",
        "Устройтесь поудобнее. Здесь можно опереться на то, что вас поддерживает.|Дыхание пусть идёт свободно. Оставим телу его собственный ритм.|Когда будете готовы, позвольте себе немного побыть без следующего шага.|На эти минуты можно оставить усилие за порогом.|Представьте, если хочется, что ваша смена только что закончилась.|У вас есть время снять с себя обязанности и передохнуть.|Даже если дела напоминают о себе, отвечать им сейчас необязательно.|Сделаем ещё одну небольшую остановку. Я побуду здесь с вами.|Пока можно просто отдыхать, сохраняя за собой право выбирать.|Когда снова понадобится действовать, вы сами решите, с чего начать.",
        {
          "hurry": "Сейчас можно перестать спешить. Времени на эту остановку достаточно.",
          "action": "Следующее действие может подождать. Позвольте себе остаться на месте.",
          "prove": "Эти минуты ваши. Здесь вам никому ничего доказывать не нужно."
        }
      ],
      [
        "The Art of the Warrior’s Rest",
        "Leaving effort behind",
        "For me, strength includes knowing when to go off duty.",
        "I’ll guide a short break from effort and responsibility. Want to try?",
        "What can wait — rushing, action, proving something, or would you prefer just rest?",
        "Settle comfortably. Let the surface beneath you support you.|Let your breathing continue at its own natural pace.|When you’re ready, leave the next step for later.|For these few moments, you can set effort aside.|Imagine, if you like, your shift has just ended.|There’s time to put down your responsibilities and rest awhile.|Even if tasks come to mind, they can wait.|Let’s pause a little longer. I’ll stay here with you.|You can simply rest and keep the choice entirely yours.|When action matters again, you can decide where to begin.",
        {
          "hurry": "The rush can ease now. There’s time for this pause.",
          "action": "The next action can wait. You can stay right here.",
          "prove": "This time is yours. There’s nothing here to prove."
        }
      ],
      [
        "El arte del descanso del guerrero",
        "Dejar atrás el esfuerzo",
        "Para mí, la fuerza también consiste en saber terminar la guardia.",
        "Te acompañaré a descansar un momento de tus obligaciones. ¿Te apetece probar?",
        "¿Qué puede esperar — la prisa, actuar, demostrar algo o prefieres solo descansar?",
        "Acomódate. Deja que te sostenga la superficie que tienes debajo.|Permite que tu respiración siga su propio ritmo natural.|Cuando quieras, puedes dejar el siguiente paso para más tarde.|Por un momento, puedes dejar el esfuerzo a un lado.|Imagina, si te apetece, que tu turno acaba de terminar.|Hay tiempo para dejar las obligaciones y descansar un rato.|Aunque aparezcan tareas en tu mente, pueden esperar.|Hagamos una pausa un poco más larga. Me quedo contigo.|Puedes descansar y conservar la libertad de elegir en cada momento.|Cuando toque actuar, tú decidirás por dónde empezar.",
        {
          "hurry": "La prisa puede esperar. Hay tiempo para esta pausa.",
          "action": "La próxima acción puede esperar. Puedes quedarte aquí un rato.",
          "prove": "Este tiempo es tuyo. Aquí no tienes que demostrar nada."
        }
      ]
    ]
  ],
  [
    "harry",
    "carefree-companionship",
    "course",
    [
      [
        "Искусство беззаботности",
        "Отдых без требований",
        "Я люблю минуты, когда можно ничего не планировать. Даже собственный отдых.",
        "Предлагаю побыть вместе без заданий, как в свободный выходной. Хотите?",
        "Останемся в комнате, представим спокойное место или просто отдохнём?",
        "Устройтесь как нравится. Можно даже немного развалиться, если так удобно.|Дайте поверхности под вами принять ваш вес. Дышите как обычно.|Я оставлю между словами немного тишины, потом снова заговорю.|Эта свободная минутка целиком ваша. Её можно оставить незаполненной.|Словно выдался свободный час, а планов на него совсем нет.|Всё, что хотелось успеть, может побыть в стороне.|Если мысли разбегутся, пусть. Их можно даже не собирать обратно.|Может быть, захочется просто оставить всё как есть. Можно и так.|Побудем ещё немного в этом свободном от заданий времени.|Можно сохранить за собой эту маленькую вольность — отдыхать как хочется.",
        {
          "room": "Можно остаться прямо здесь, в этой комнате, как вам удобно.",
          "image": "Если хочется, представьте тихое место, где вас никто не торопит."
        }
      ],
      [
        "The Art of Carefree Rest",
        "Rest without demands",
        "I love those little breaks when even rest needs no plan.",
        "Let’s take a break with nothing to get right. Shall I guide you?",
        "Would you prefer this room, an imagined place, or just rest?",
        "Get comfortable. You can even slouch if that feels good.|Let the surface take your weight. Breathe as usual.|There’ll be space between my words. I’ll speak again shortly.|This little bit of free time belongs entirely to you.|Like a free afternoon with absolutely nothing planned for it.|Anything you meant to get done can wait awhile.|If thoughts wander off, you can let them wander.|Even the urge to rest perfectly can take time off.|Let’s stay a little longer in this time without assignments.|You can keep this small freedom to rest your way.",
        {
          "room": "Stay right here in this room, settled as you are.",
          "image": "If you like, picture somewhere nobody needs you to hurry."
        }
      ],
      [
        "El arte de la despreocupación",
        "Descanso sin exigencias",
        "Me gustan esos ratitos libres en los que hasta el descanso se improvisa.",
        "Te propongo un descanso sin tareas, como una tarde libre. ¿Te acompaño?",
        "¿Prefieres esta habitación, imaginar un lugar tranquilo o simplemente descansar?",
        "Acomódate a tu manera. Puedes repantigarte si te apetece.|Deja que la superficie reciba tu peso. Respira como siempre.|Habrá silencios entre mis palabras. Volveré a hablar enseguida.|Este pequeño rato libre es completamente tuyo.|Como una tarde libre en la que no tienes planes.|Todo lo que querías hacer puede esperar un poco.|Si los pensamientos se dispersan, puedes dejarlos ir a su aire.|Hasta las ganas de descansar perfectamente pueden tomarse un descanso.|Sigamos un poco más en este tiempo sin tareas.|Puedes conservar esta pequeña libertad de descansar a tu manera.",
        {
          "room": "Quédate aquí en esta habitación, como te resulte más cómodo.",
          "image": "Si quieres, imagina un lugar donde nadie te mete prisa."
        }
      ]
    ]
  ],
  [
    "genie",
    "sensory-oasis-immersion",
    "course",
    [
      [
        "Искусство наслаждения",
        "Неторопливое чувственное путешествие",
        "Для меня наслаждение начинается с возможности задержаться рядом с чем-то приятным.",
        "Побудем с одним впечатлением. Если оно нейтральное, это тоже подходит. Хотите попробовать?",
        "Что вам ближе — сад, берег, уютная комната, реальное окружение или просто отдых?",
        "Устройтесь поудобнее. Почувствуйте опору под собой, если это приятно.|Дыхание может идти как обычно. Мы никуда не торопимся.|Дадим себе ещё немного времени, чтобы привыкнуть к этой тишине.|Пусть проявится одно приятное или нейтральное впечатление в выбранном месте.|Останемся с этим единственным впечатлением. У нас есть для этого время.|Если в нём уже есть что-то приятное, можно немного посмаковать это.|Пусть ощущение раскрывается само, едва заметно, в своём темпе.|Я помолчу ещё немного и снова буду рядом с вами.|Если ощущение начнёт таять, можно позволить ему уйти.|Побудьте с тем, что осталось, даже если это просто тишина.",
        {
          "garden": "Если хочется, представьте сад и мягкий свет на листьях.",
          "shore": "Если хочется, представьте берег и спокойную даль у горизонта.",
          "room": "Если хочется, представьте мягкий вечерний свет в уютной комнате.",
          "real": "Останемся здесь, с одной привычной деталью вашего реального окружения."
        }
      ],
      [
        "The Art of Enjoyment",
        "Unhurried sensory immersion",
        "For me, pleasure begins with time to linger over something small.",
        "We’ll stay with one impression. Neutral is fine too. Shall we try?",
        "Would you like a garden, shore, cozy room, real surroundings or just rest?",
        "Settle comfortably. Feel the support beneath you if welcome.|Let breathing continue naturally. We have time to spare.|Give yourself a little longer to settle into this quiet.|Let one pleasant or neutral impression come into view.|Stay with that single impression. There’s time to linger here.|If anything feels pleasant, let yourself savor it awhile.|It can unfold very gently, at its own pace.|I’ll leave some quiet, then join you again shortly.|If that impression starts to fade, let it go gently.|Stay with what remains, even if it’s simply quiet.",
        {
          "garden": "If welcome, picture soft light on leaves in a garden.",
          "shore": "If welcome, picture a quiet horizon from the shore.",
          "room": "If welcome, picture soft evening light in a cozy room.",
          "real": "Stay here with one familiar detail of your real surroundings."
        }
      ],
      [
        "El arte del disfrute",
        "Inmersión sensorial sin prisa",
        "Para mí, el placer empieza al saborear algo pequeño sin prisa.",
        "Nos quedaremos con una sola impresión. También puede ser neutra. ¿Probamos?",
        "¿Prefieres jardín, orilla, habitación acogedora, entorno real o solo descansar?",
        "Acomódate. Si te apetece, siente el apoyo que tienes debajo.|Deja que la respiración siga su curso. Tenemos tiempo.|Date un poco más de tiempo para asentarte en esta calma.|Deja que surja una sola impresión agradable o neutra.|Quedémonos con esa misma impresión. Hay tiempo para disfrutarla.|Si algo te resulta agradable, puedes saborearlo un poquito más.|Deja que se vaya desplegando suavemente a su propio ritmo.|Guardaré silencio unos instantes y volveré a acompañarte.|Si la impresión empieza a desvanecerse, puedes dejarla ir.|Permanece con lo que queda, aunque sea simplemente silencio.",
        {
          "garden": "Si quieres, imagina la luz sobre las hojas del jardín.",
          "shore": "Si quieres, imagina el horizonte tranquilo desde la orilla.",
          "room": "Si quieres, imagina la luz tenue de una habitación acogedora.",
          "real": "Quédate aquí, con un detalle familiar de tu entorno real."
        }
      ]
    ]
  ],
  [
    "alex",
    "guided-mental-unloading",
    "course",
    [
      [
        "Искусство разгрузки",
        "Ведомое освобождение от умственного груза",
        "Я предлагаю дать мыслям передышку, сохранив возможность вернуться к делу.",
        "Предлагаю мысленно поставить закладку и отложить дела, сохранив место. Попробуем?",
        "Что отложим — планы, решения, задачи или просто отдохнём?",
        "Устройтесь как удобно. Дайте себе время почувствовать опору под собой.|Пусть дыхание остаётся естественным, а мысли идут своим чередом.|Вам не нужно перечислять дела или вспоминать подробности.|Пусть то, что может подождать, останется на своей странице.|Если этот образ вам подходит, оставьте на странице закладку.|Теперь книгу можно прикрыть. Ваше место в ней сохранится.|Даже если мысль вернётся, её можно оставить на той же странице.|Дадим себе немного времени между делами. Я побуду с вами.|Следующие несколько мгновений пусть останутся свободными от решений.|Вы сами выберете, когда захочется снова открыть эту книгу.",
        {
          "planning": "Можно оставить планы там, где вы остановились, словно на странице книги.",
          "decisions": "Решение может подождать на этой странице, даже если ответа пока нет.",
          "tasks": "Пусть все задачи останутся на одной странице, без списка и подробностей."
        }
      ],
      [
        "The Art of Unburdening",
        "Guided release of mental load",
        "I like to leave a place to return to so the mind can rest.",
        "We can place an imaginary bookmark and put work aside. Shall we try?",
        "What can wait — plans, decisions, tasks, or would you prefer just rest?",
        "Settle comfortably. Feel the support already there beneath you.|Let your breathing stay natural and your thoughts come and go.|You can leave the details of your work alone.|Let whatever can wait stay on its own page.|If this image suits you, leave a bookmark there.|Close the book gently. Your place will still be there.|A returning thought can rest on that same page.|Let’s spend some time between tasks. I’ll stay with you.|These next few moments can be free of decisions.|You can choose when to open that book again.",
        {
          "planning": "Leave your plans on the page where you paused.",
          "decisions": "The decision can stay on this page, even without an answer.",
          "tasks": "Let your tasks rest together on one page, without listing them."
        }
      ],
      [
        "El arte de aligerar la carga",
        "Descarga mental guiada",
        "Propongo descansar sabiendo dónde retomar el hilo después.",
        "Podemos poner un marcador imaginario y dejar los asuntos en pausa. ¿Probamos?",
        "¿Qué puede esperar — los planes, las decisiones, las tareas o prefieres descansar?",
        "Acomódate. Date tiempo para sentir el apoyo que tienes debajo.|Deja que la respiración y los pensamientos sigan su curso.|Puedes dejar los detalles de tus asuntos a un lado.|Deja en su página lo que pueda esperar.|Si te resulta útil la imagen, deja ahí un marcador.|Puedes cerrar el libro suavemente. La página seguirá marcada.|Si una idea vuelve, déjala descansar en esa misma página.|Pasemos un ratito entre tareas. Me quedo contigo.|Que estos instantes queden libres de decisiones pendientes.|Tú eliges cuándo te apetece volver a abrir ese libro.",
        {
          "planning": "Deja los planes en la página donde hiciste una pausa.",
          "decisions": "La decisión puede quedar en esta página, incluso sin respuesta.",
          "tasks": "Deja las tareas juntas en una página, sin enumerarlas."
        }
      ]
    ]
  ],
  [
    "sofia",
    "dignified-personal-space",
    "course",
    [
      [
        "Искусство достоинства",
        "Покой в собственном пространстве",
        "Для меня достоинство начинается с права занимать своё место и выбирать свой темп.",
        "Предлагаю обжиться в собственном пространстве так, как удобно вам. Хотите попробовать?",
        "Что вам ближе — пространство вокруг, опора или просто отдых?",
        "Устройтесь так, как вам удобно именно сейчас. Вы можете сменить позу.|Дайте поверхности под вами принять часть веса. Дышите как обычно.|Побудем здесь несколько мгновений, пока вы осваиваетесь в своём темпе.|Вы сами выбираете, что поможет вам почувствовать своё место.|Дайте себе немного времени, чтобы освоиться в этой позе.|Можно чуть откинуться или остаться в том же положении.|Эти минуты принадлежат вам. Здесь можно побыть собой.|Можно побыть наедине с собой, оставив привычные роли в стороне.|Позвольте этому времени пройти неспешно. Я побуду рядом.|Право выбирать свой ритм остаётся с вами и после этой паузы.",
        {
          "space": "Пусть вокруг вас останется столько свободного пространства, сколько удобно.",
          "support": "Устройтесь с опорой так, чтобы осанка могла быть совершенно свободной."
        }
      ],
      [
        "The Art of Dignity",
        "Rest in your own space",
        "To me, dignity means having your own space and choosing your pace.",
        "I’ll guide you to settle on your own terms. Shall we try?",
        "Would you prefer space around you, support or just rest?",
        "Settle in a position that feels comfortable right now.|Let the surface take some weight. Breathe as usual.|Stay here a moment and settle at your own pace.|Choose what helps you feel this place is yours.|Give yourself a little time to settle into this position.|You can lean back a little or stay just as you are.|These moments are yours. You can simply be yourself here.|Even the roles you carry can wait for a while.|Let this time pass slowly. I’ll stay here with you.|Your own pace is yours to keep after this pause.",
        {
          "space": "Leave yourself as much open space as feels comfortable.",
          "support": "Let your support hold you. There’s no posture to maintain."
        }
      ],
      [
        "El arte de la dignidad",
        "Descanso en tu propio espacio",
        "Para mí, dignidad es tener tu propio espacio y elegir tu ritmo.",
        "Te acompañaré a ocupar tu lugar a tu manera. ¿Te apetece probar?",
        "¿Prefieres el espacio alrededor, un apoyo cómodo o simplemente descansar?",
        "Acomódate en la postura que prefieras en este momento.|Deja que la superficie reciba tu peso. Respira como siempre.|Quédate aquí un instante y acomódate a tu propio ritmo.|Tú eliges qué te ayuda a sentir tuyo este lugar.|Date unos instantes para acomodarte en esta postura.|Puedes recostarte un poco o quedarte tal como estás.|Estos minutos son tuyos. Aquí puedes ser tú.|Hasta tus responsabilidades pueden esperar durante un rato.|Deja que este tiempo transcurra despacio. Me quedo contigo.|Al terminar esta pausa, podrás seguir eligiendo tu propio ritmo.",
        {
          "space": "Deja a tu alrededor el espacio libre que te resulte cómodo.",
          "support": "Descansa en tu apoyo sin tener que mantener una postura."
        }
      ]
    ]
  ],
  [
    "merlin",
    "guided-contemplation",
    "course",
    [
      [
        "Искусство созерцания",
        "Ведомое созерцание тела и покоя",
        "Для меня созерцать — значит дать тому, что уже есть, какое-то время просто быть.",
        "Предлагаю побыть с одним ощущением. Между фразами я оставлю тишину. Попробуем?",
        "Что выберем — тело целиком, внешнюю опору или просто отдых?",
        "Дайте себе время устроиться в удобном месте. Глаза можно оставить открытыми.|Дыхание пусть идёт своим чередом, как до нашей встречи.|Между моими словами будет немного тишины. Я снова заговорю.|Останемся с тем, что сейчас доступно вашему вниманию.|Ничего здесь не требуется объяснять. Можно дать этому просто быть.|Если приходят мысли, пусть побудут где-то на заднем плане.|Даже в присутствии мыслей остаётся место для спокойного наблюдения.|Побудем так ещё немного. Тишину можно оставить такой, какая она есть.|Я здесь. Спешить к какому-то особому состоянию совсем необязательно.|Позвольте этому мгновению закончиться самому, когда придёт его время.",
        {
          "body": "Если удобно, ощутите тело целиком, без поиска отдельных ощущений.",
          "support": "Можно спокойно созерцать ту опору рядом, которую вы выбрали."
        }
      ],
      [
        "The Art of Contemplation",
        "Guided contemplation of body and stillness",
        "For me, contemplation means letting what is already here simply be.",
        "We’ll stay with one impression, with quiet between phrases. Shall we try?",
        "Would you prefer your whole body, external support or just rest?",
        "Take time to settle. Your eyes can stay open.|Let breathing keep its own rhythm, just as before.|I’ll leave quiet between my words and speak again shortly.|Stay with what feels most available to you right now.|This needs no explanation. You can simply let it be.|If thoughts arrive, let them stay in the background.|Even with thoughts present, there’s room for quiet observation.|Stay here a little longer. Let the quiet be itself.|I’m here. There’s no special state to hurry toward.|Allow this moment to come to its own gentle end.",
        {
          "body": "If comfortable, sense your whole body without searching for details.",
          "support": "Rest with the support you chose in your immediate surroundings."
        }
      ],
      [
        "El arte de la contemplación",
        "Contemplación guiada del cuerpo y la quietud",
        "Para mí, contemplar es dejar que lo que ya está aquí simplemente exista.",
        "Nos quedaremos con una impresión, con silencios entre frases. ¿Probamos?",
        "¿Prefieres todo el cuerpo, un apoyo externo o simplemente descansar?",
        "Date tiempo para acomodarte. Puedes mantener los ojos abiertos.|Deja que la respiración conserve su ritmo de siempre.|Dejaré silencio entre mis palabras y volveré a hablar enseguida.|Quédate con lo que tengas más a mano en este momento.|Nada necesita explicación. Puedes dejar que siga su curso.|Si aparecen pensamientos, pueden quedarse en un segundo plano.|Incluso con pensamientos hay lugar para observar con calma.|Sigamos así un rato. Deja que el silencio siga presente.|Estoy aquí. No hay prisa por alcanzar ningún estado especial.|Permite que este instante termine suavemente a su propio ritmo.",
        {
          "body": "Si te apetece, siente todo el cuerpo sin buscar detalles.",
          "support": "Quédate con el apoyo externo que elegiste en tu entorno."
        }
      ]
    ]
  ],
  [
    "caesar",
    "releasing-control",
    "course",
    [
      [
        "Искусство отпускать контроль",
        "Отдых от обязанности управлять",
        "Ответственность не требует контролировать каждую минуту; временный отдых остаётся вашим выбором.",
        "Предлагаю ненадолго отложить необходимость управлять происходящим. Хотите попробовать?",
        "Что легче отложить: наблюдение, решения или просто отдохнуть?",
        "Устройтесь устойчиво, сохраняя право выбора. Пусть тело найдёт удобную опору, глаза могут оставаться открытыми.|Не нужно вспоминать конкретные обязанности. Дыхание может идти своим чередом. Сейчас от вас не требуется никаких усилий.|На эти минуты можно оставить управление за пределами отдыха.|Если близок образ, представьте закрытые до возвращения двери кабинета.|Вам не нужно следить за каждым воображаемым событием.|Мир может идти своим обычным ходом, пока вы отдыхаете.|Сохраняйте контроль, необходимый для комфорта и безопасности.|Не нужно отдавать право выбора или терпеть неудобство.|Я продолжу сопровождать вас без новых поручений.|Пусть это время отдыха будет вашим собственным решением.",
        {"monitor":"Мягко оставьте наблюдение за происходящим. Сейчас вам не нужно ничего проверять.","decide":"На эти минуты можно отложить необходимость принимать решения. Вы сами выбираете, когда вернуться."}
      ],
      [
        "The Art of Releasing Control",
        "Rest from managing everything",
        "Responsibility need not mean controlling every moment; temporary rest is your choice.",
        "I suggest leaving the need to manage things aside for a little while. Would you like to try?",
        "Would you set aside monitoring, decisions, or simply rest?",
        "Settle securely while keeping ownership of your choices. Let your breathing stay natural.|There is no need to recall specific responsibilities.|For these moments management can remain outside your rest.|If welcome, picture the office doors closed until you return.|You need not monitor every imagined event.|The world can continue normally while you rest.|Keep the control needed for comfort and safety.|You need not surrender choice or tolerate discomfort.|I will continue accompanying you without new assignments.|Let this resting time be your own decision.",
        {"monitor":"Gently set aside monitoring what happens. There is no need to check or keep track right now.","decide":"For these moments, let the duty to decide rest. You choose when to take it up again."}
      ],
      [
        "El arte de soltar el control",
        "Descanso de gestionar todo",
        "La responsabilidad no exige controlar cada minuto; descansar es tu elección.",
        "Te propongo dejar de lado un momento la necesidad de gestionar las cosas. ¿Quieres probar?",
        "¿Prefieres dejar la vigilancia, las decisiones o simplemente descansar?",
        "Acomódate de forma estable, conservando tus elecciones. Deja que el cuerpo encuentre un apoyo cómodo y que la respiración siga sola.|No hace falta recordar responsabilidades concretas.|Durante estos instantes la gestión puede quedar fuera del descanso.|Si te sirve, imagina las puertas del despacho cerradas hasta tu regreso.|No tienes que vigilar cada suceso imaginado.|El mundo puede seguir su curso mientras descansas.|Conserva el control necesario para comodidad y seguridad.|No tienes que renunciar a elegir ni soportar incomodidad.|Seguiré acompañándote sin nuevos encargos.|Deja que este descanso sea tu propia decisión.",
        {"monitor":"Deja por un momento la vigilancia de lo que sucede. Ahora no hace falta comprobar nada.","decide":"Durante estos instantes puedes dejar la obligación de decidir. Tú eliges cuándo volver a ella."}
      ]
    ]
  ],
  [
    "carmen",
    "gentle-sensual-presence",
    "admission-held",
    [
      [
        "Искусство чувственности",
        "Удовольствие от простых ощущений",
        "Для меня расслабление — не только отсутствие напряжения. Это возможность заметить, что приятно, и дать себе время насладиться простым ощущением.",
        "Предлагаю выбрать маленький приятный момент и ненадолго побыть с ним. Если его сейчас нет, можно просто отдохнуть. Попробуем?",
        "Что вам сейчас по-настоящему приятно: тепло, мягкость ткани, ощущение опоры, что-то вокруг или просто отдых?",
        "Устройтесь так, чтобы вам было приятно находиться здесь.|Дышите естественно, как вам хочется. Глаза можно оставить открытыми.|Вспомните выбранную деталь, не нужно искать что-то особенное.|Заметьте, что именно в этом ощущении вам приятно.|Может быть, его приятно ощущать ещё несколько секунд.|Дайте себе время посмаковать эту маленькую радость, если она доступна.|Не нужно делать ощущение сильнее; можно просто наслаждаться тем, что уже есть.|При желании немного измените положение, сохраняя право остановиться.|Побудьте с этим приятным моментом. Если он исчез, просто отдыхайте.|Пусть небольшое удовольствие останется вашим, без всяких требований.",
        {
          "warmth": "Если тепло приятно, заметьте его мягкое качество и побудьте с ним столько, сколько хочется.",
          "softness": "Если мягкость ткани радует вас, дайте себе немного времени насладиться её приятным ощущением.",
          "support": "Если приятно чувствовать, как опора держит вас, можно ненадолго задержаться именно на этом.",
          "external": "Выберите одну приятную или нейтральную деталь вокруг: цвет, свет или тихий звук. Не надо фокусироваться на теле."
        }
      ],
      [
        "The Art of Sensual Presence",
        "Enjoying simple sensations",
        "For me, relaxation is more than a lack of tension. It is a chance to notice what feels good and give yourself time to enjoy an ordinary sensation.",
        "I suggest choosing one little pleasant moment and staying with it for a while. If nothing feels pleasant now, simply rest. Shall we try?",
        "What genuinely feels good right now: warmth, soft fabric, support, something around you, or simply resting?",
        "Settle in a way that feels good to be here.|Let breathing happen naturally. Your eyes may stay open.|Recall the detail you selected; nothing special needs to be found.|Notice what you actually like about this sensation.|Perhaps it feels good to enjoy it for a few more seconds.|Take time to savor this little pleasure, if it is available.|There is no need to make it stronger; simply enjoy what is already here.|If you wish, adjust your position and keep your freedom to stop.|Stay with this pleasant moment. If it fades, just rest.|Let this small pleasure remain yours, with nothing demanded of you.",
        {
          "warmth": "If warmth feels good, notice its gentle quality and enjoy it for as long as you like.",
          "softness": "If soft fabric feels enjoyable, give yourself a moment to savor that sensation.",
          "support": "If it feels pleasurable to be held by a surface, linger with that feeling for a moment.",
          "external": "Choose one pleasant or neutral detail around you: color, light, or a quiet sound. No need to focus inward."
        }
      ],
      [
        "El arte de la sensualidad",
        "Disfrutar de las sensaciones sencillas",
        "Para mí, relajarse es más que dejar de sentir tensión. Es una oportunidad para notar lo que resulta agradable y dedicarle tiempo para disfrutarlo.",
        "Te propongo elegir un pequeño momento agradable y permanecer con él un rato. Si no aparece, puedes simplemente descansar. ¿Probamos?",
        "¿Qué te resulta verdaderamente agradable ahora: calor, suavidad de la tela, apoyo, algo a tu alrededor o simplemente descansar?",
        "Acomódate de una manera que te resulte agradable estar aquí.|Deja la respiración natural. Puedes mantener los ojos abiertos.|Recuerda el detalle elegido sin buscar nada especial.|Nota qué te gusta de esta sensación.|Quizá sea agradable disfrutarla unos segundos más.|Date tiempo para saborear este pequeño placer, si está disponible.|No hace falta intensificarlo; basta disfrutar lo que ya hay.|Si quieres, cambia un poco de postura y conserva la libertad de parar.|Permanece con este momento agradable. Si desaparece, descansa.|Deja que este pequeño placer sea tuyo, sin exigencias.",
        {
          "warmth": "Si el calor te resulta agradable, nota su cualidad suave y disfrútala mientras quieras.",
          "softness": "Si disfrutas de la suavidad de la tela, date un momento para saborear esa sensación.",
          "support": "Si te resulta agradable sentir cómo una superficie te sostiene, quédate un momento con ello.",
          "external": "Elige un detalle agradable o neutro a tu alrededor: color, luz o un sonido tranquilo. No hace falta enfocarte en el cuerpo."
        }
      ]
    ]
  ],
  [
    "cleopatra",
    "calm-inner-center",
    "admission-held",
    [
      [
        "Искусство внутренней силы",
        "Медитация спокойного центра",
        "Сила не равна напряжению; внутренний центр можно ощущать без необходимости управлять собой.",
        "Предлагаю медитацию спокойного центра с естественным дыханием и свободой выбора. Хотите, я проведу вас?",
        "Что сейчас удобнее: устойчивость в опоре, естественное дыхание или пространство вокруг?",
        "Устройтесь удобно, сохраняя свободу изменить положение.|Позвольте дыханию идти самостоятельно, без заданного ритма.|Останьтесь с выбранной устойчивостью или обычным пространством вокруг.|Если слово «центр» близко, используйте его как метафору своего присутствия.|Не нужно выпрямляться, задерживать дыхание или создавать особую энергию.|Право выбирать остаётся с вами на протяжении всей практики.|Можно отдохнуть от необходимости быть убедительным или сильным.|Пусть выбранная опора остаётся доступной без усилия.|Не требуется пережить уверенность; достаточно возможности оставаться собой.|Я мягко сопровождаю вас дальше в вашем ритме."
      ],
      [
        "The Art of Inner Strength",
        "Meditation of a calm center",
        "Strength is not tension; you can notice an inner center without controlling yourself.",
        "I suggest a calm center meditation with natural breathing and freedom of choice. Would you like me to guide you?",
        "What is more comfortable: stable support, natural breathing, or the space around you?",
        "Settle comfortably, keeping freedom to change position.|Let breathing happen by itself without a prescribed rhythm.|Stay with selected support or the ordinary space around you.|If the word center suits you, use it as a metaphor for quiet presence.|No need to straighten up, hold your breath, or create special energy.|Your right to choose remains throughout the practice.|Rest from needing to be convincing or strong.|Let the selected support remain available without effort.|No confidence is required; freedom to be yourself is enough.|I will guide you gently onward in your rhythm."
      ],
      [
        "El arte de la fuerza interior",
        "Meditación del centro tranquilo",
        "La fuerza no equivale a tensión; puedes sentir tu centro sin controlarte.",
        "Te propongo una meditación del centro tranquilo con respiración natural y libertad de elección. ¿Quieres que te guíe?",
        "¿Qué resulta más cómodo: estabilidad del apoyo, respiración natural o espacio alrededor?",
        "Acomódate conservando la libertad de cambiar de postura.|Deja que la respiración suceda sola, sin ritmo impuesto.|Permanece con el apoyo elegido o el espacio cotidiano alrededor.|Si te sirve la palabra centro, úsala como metáfora de presencia tranquila.|No necesitas enderezarte, retener el aire ni crear energía especial.|Tu derecho a elegir permanece durante la práctica.|Descansa de la necesidad de convencer o mostrar fuerza.|Deja que el apoyo elegido siga disponible sin esfuerzo.|No se exige confianza; basta la libertad de ser tú.|Seguiré guiándote suavemente a tu ritmo."
      ]
    ]
  ],
  [
    "dion",
    "selected-body-release",
    "editorial-concept",
    [
      [
        "Искусство телесного освобождения",
        "Персонализированная пассивная релаксация",
        "Телесная свобода начинается с опоры и выбора областей, которым можно дать отдых.",
        "Предлагаю вместе определить напряжённые и свободные области, затем мягко дать отдохнуть только выбранным. Хотите попробовать?",
        "В каких частях тела вы сейчас чувствуете наибольшее напряжение?",
        "Устройтесь удобно, не меняя дыхание и не заставляя тело двигаться.|{verifiedSupport}|Глаза можно оставить открытыми, не нужно сканировать всё тело.|{verifiedTarget}|Позвольте выбранной области или областям отдохнуть, если удобно.|Не нужно напрягать мышцы, растягивать их или усиливать ощущения.|Можно оставаться с доступной опорой, не переходя к другим областям.|Если ощущения не изменились, исправлять ничего не нужно.|Я продолжу сопровождать вас без новых заданий и требования расслабиться.|Оставьте выбранные области в покое или просто отдыхайте, пока комфортно."
      ],
      [
        "The Art of Bodily Release",
        "Personalized passive muscle rest",
        "Bodily freedom begins with support and choosing what to let rest.",
        "I suggest identifying tense and easier areas together, then letting only selected areas rest gently. Would you like to try?",
        "Which parts of your body feel most tense right now?",
        "Settle comfortably without changing breathing or making your body move.|{verifiedSupport}|Your eyes may remain open; no whole-body scan is needed.|{verifiedTarget}|If comfortable, let only the selected area or areas rest.|No need to deliberately tense muscles, stretch, or intensify sensations.|Stay with available support without moving to other areas.|If sensations have not changed, nothing needs fixing.|I will continue accompanying you without new tasks or demands to relax.|Let the chosen areas rest, or simply rest as long as comfortable."
      ],
      [
        "El arte de la liberación corporal",
        "Relajación muscular pasiva personalizada",
        "La libertad corporal empieza con el apoyo y elegir qué dejar descansar.",
        "Te propongo identificar juntos las zonas tensas y cómodas y dejar descansar solo las elegidas. ¿Quieres probar?",
        "¿En qué partes del cuerpo notas más tensión ahora?",
        "Acomódate sin cambiar la respiración ni obligar al cuerpo a moverse.|{verifiedSupport}|Puedes mantener los ojos abiertos; no hace falta recorrer todo el cuerpo.|{verifiedTarget}|Si es cómodo, deja descansar solo las zonas elegidas.|No necesitas tensar músculos a propósito, estirarlos ni intensificar sensaciones.|Permanece con el apoyo disponible sin pasar a otras zonas.|Si las sensaciones no cambian, no hay nada que corregir.|Seguiré acompañándote sin nuevas tareas ni exigencia de relajarte.|Deja descansar las zonas elegidas, o simplemente descansa mientras sea cómodo."
      ]
    ]
  ],
  [
    "diana",
    "nature-freshness-immersion",
    "admission-held",
    [
      [
        "Искусство естественности",
        "Ведомое погружение в природу",
        "Можно встречать мир с любопытством и нежностью, ничего не требуя от себя.",
        "Предлагаю спокойное путешествие в природный образ или отдых с реальным окружением. Хотите, я проведу вас?",
        "Какое место ближе: лес, луг, берег или реальное пространство без воображения?",
        "Устройтесь удобно, оставляя дыхание естественным.|Если хочется, представьте выбранное природное место; можно остаться в комнате.|Пусть в этом месте будет достаточно пространства без необходимости искать детали.|Если приятен образ света или свежего воздуха, дайте ему присутствовать.|Не нужно менять пейзаж или отправляться куда-то дальше.|Можно оставаться в одном месте, ощущая доступную опору.|Пусть любопытство будет тихим и необязательным, без требований новых открытий.|Даже если настроение не меняется, эти минуты принадлежат вам.|Не нужно чувствовать радость или единение с природой по заказу.|Я продолжу мягко вести вас в этом спокойном пространстве без спешки."
      ],
      [
        "The Art of Naturalness",
        "Guided immersion in nature",
        "You can meet the world with curiosity and tenderness without demanding anything of yourself.",
        "I suggest a calm journey into a nature image or rest with real surroundings. Would you like me to guide you?",
        "Which place feels closer: forest, meadow, shore, or the real space without imagery?",
        "Settle comfortably and let breathing remain natural.|If you like, imagine your chosen nature place or stay in the actual room.|Let this place be spacious without needing to search for details.|If the image of light or fresh air is welcome, let it be present.|No need to change scenery or travel further.|Stay in one place while noticing available support.|Let curiosity be quiet and optional, without demanding a discovery.|Even if your mood does not change, these moments belong to you.|No joy or unity with nature is required.|I will keep guiding you gently in this peaceful space without hurry."
      ],
      [
        "El arte de la naturalidad",
        "Inmersión guiada en la naturaleza",
        "Puedes mirar el mundo con curiosidad y ternura sin exigirte nada.",
        "Te propongo un viaje tranquilo a una imagen natural o descansar con el entorno real. ¿Quieres que te guíe?",
        "¿Qué lugar te resulta cercano: bosque, pradera, orilla o espacio real sin imaginar?",
        "Acomódate y deja que la respiración siga natural.|Si quieres, imagina el lugar natural elegido o permanece en la habitación real.|Deja que el lugar sea espacioso sin buscar detalles.|Si te gusta la imagen de luz o aire fresco, permite que esté presente.|No hace falta cambiar de paisaje ni viajar más lejos.|Permanece en un lugar, notando el apoyo disponible.|Deja que la curiosidad sea tranquila y opcional, sin exigir descubrimientos.|Aunque no cambie tu ánimo, estos instantes te pertenecen.|No se exige alegría ni sentir unión con la naturaleza.|Seguiré guiándote suavemente en este espacio tranquilo, sin prisa."
      ]
    ]
  ]
];
function makeCatalog(rows,release){
 const locales=["ru","en","es"];
 const index=new Map(rows.map(([id,method,status,translations])=>[id,{method,status,translations}]));
 const ids=Object.freeze([...index.keys()]);
 const original=Object.freeze(ids.filter(id=>index.get(id).status==="course"));
 const existing=Object.freeze(ids.filter(id=>original.includes(id)||locales.some(locale=>moduleRestAllowed(id,locale))));
 const pacing=Object.freeze({durationSeconds:480,minPracticeSeconds:205,targetPracticeSeconds:270,openingTargetSeconds:90,closingReserveSeconds:55,earlyQuietMs:3500,middleQuietMs:5000,laterQuietMs:6500,maxEarlyQuietMs:6500,maxLaterQuietMs:10000});
 function practice(id,locale){
  const r=index.get(id),i=locales.indexOf(locale);
  if(!r||i<0)return null;
  const live=moduleRestAllowed(id,locale),standardDion=id==="dion"&&live;
  const [title,methodLabel,perspective,permission,focusQuestion,script,focusLines]=standardDion?dionRest[locale]:r.translations[i];
  const beats=Object.freeze(script.split("|").map((text,j)=>Object.freeze({id:j+1,phase:j<3?"settle":j<8?"immerse":"integrate",text,quietAfterMs:j<3?pacing.earlyQuietMs:j<6?pacing.middleQuietMs:pacing.laterQuietMs,maxQuietAfterMs:j<3?pacing.maxEarlyQuietMs:pacing.maxLaterQuietMs})));
  return Object.freeze({id,locale,releaseId:release,method:standardDion?"passive-rest":r.method,status:live?"course":r.status,sourceStatus:r.status,title,methodLabel,perspective,permission,focusQuestion,...(focusLines?{focusLines:Object.freeze(focusLines)}:{}),requiresBodyAssessment:id==="dion"&&!standardDion,beats});
 }
 return {GUIDED_IMMERSION_EDITORIAL_IDS:ids,GUIDED_IMMERSION_EXISTING_COURSE_IDS:original,GUIDED_IMMERSION_LIVE_COURSE_IDS:existing,GUIDED_IMMERSION_PACING:pacing,guidedImmersionPractice:practice};
}
export const {GUIDED_IMMERSION_EDITORIAL_IDS,GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_LIVE_COURSE_IDS,GUIDED_IMMERSION_PACING,guidedImmersionPractice}=makeCatalog(rows,GUIDED_IMMERSION_RELEASE);
