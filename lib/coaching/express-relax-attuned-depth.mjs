// Owner-requested deep, attuned practice edition, 2026-12-12.
 // Source-owned authorial content and fail-closed projections. Not registered,
 // gated independently of the Director and player. Keep historical pins.
import {deepRestQuestion} from './express-deep-rest.mjs';
import {validTensionRating,tensionChange} from './relax-tension-rating.mjs';
import {guidedImmersionPractice,GUIDED_IMMERSION_PACING as compactTiming} from './express-relax-guided-immersion.mjs';
import {expressOpeningQuestions,expressOpeningReady} from './express-relax-opening-standard.mjs';
import {bodyRelaxInitialQuestion,resolveBodyRelaxPlan} from './express-body-relax-assessment.mjs';
export const ATTUNED_DEPTH_RELEASE="express-antistress-20261212-attuned-depth";
const compactRelease="express-antistress-20261212-guided-immersion";
const data=[
  [
    "mira",
    600,
    [
      "chair",
      "floor",
      "other",
      "rest"
    ],
    "Caring, warm, unhurried; make the existing physical support the thread of the whole meditation.",
    [
      [
        "Как вы себя сейчас чувствуете, если прислушаться к себе без спешки?",
        "Для меня расслабление начинается не с требования успокоиться, а с ощущения, что нас что-то поддерживает. Когда опора уже есть, можно перестать удерживать всё самостоятельно.",
        "Сначала вместе найдём удобную опору. Затем я помогу вам постепенно обжиться в этом ощущении и побыть с ним, не меняя дыхание и не добиваясь результата. Если что-то неудобно, мы остановимся.",
        "Какая опора сейчас была бы для вас наиболее удобной?",
        "Кресло или стул|Пол под стопами|Другая доступная опора|Простой отдых без выбранной опоры",
        "Устройтесь так, как вам действительно удобно. Не нужно принимать специальную позу или готовиться к какому-то особому состоянию.|Позвольте моему голосу идти рядом с вами в спокойном ритме. Если хочется, глаза можно оставить открытыми.|Мы выбрали: {focus}. Если это ощущение доступно, побудем с ним, не пытаясь сделать его сильнее.|Заметьте, как поверхность уже поддерживает вас. Можно не прибавлять усилия и не искать дополнительную опору.|Дыхание пусть идёт само. Не нужно делать его глубже или следить за каждым вдохом.|Если какая-то часть тела устроилась удобно, пусть она остаётся именно так, столько, сколько хочется.|Пусть это маленькое ощущение удобства постепенно станет знакомым. Не обязательно переносить его на всё тело.|Возможно, вам близок образ мягкого тепла; если нет, реального контакта с окружающим вполне достаточно.|В эти минуты не нужно быть полезным или собранным. Можно просто занимать своё место, не оправдываясь.|Позвольте поверхности принимать ту часть веса, которую ей удобно доверить. Можно ничего не менять.|Если внутри есть беспокойство, не выталкивайте его. Оно может оставаться, пока вы находите немного доступного отдыха.|Останемся ещё с этим простым контактом. Я не буду предлагать новую задачу или искать более яркое ощущение.|Сохраните то, что сейчас удобно, даже если это совсем немного. Не нужно проверять, насколько успешно вы расслабились.|Пусть эти последние мгновения будут вашими: немного времени, когда можно не удерживать всё самостоятельно.",
        "Достаточно ли вам сейчас удобства и опоры, чтобы продолжить в таком ритме?",
        "Постепенно вернитесь к ощущению поверхности и комнаты. Можно пошевелить пальцами, если хочется, или остаться неподвижно; торопиться не нужно.",
        "Что изменилось в ощущении опоры, уюта или напряжения по сравнению с началом?"
      ],
      [
        "How are you feeling right now, if you notice yourself without hurry?",
        "For me, relaxation begins not with a demand to calm down, but with a sense that something supports us. When support is available, we need not hold everything ourselves.",
        "First we will find a comfortable support together. I will then guide you to settle into it and stay with it, without changing your breathing or needing a result. We can stop if anything feels unwelcome.",
        "What support would feel most comfortable for you right now?",
        "Chair or seat|Floor beneath the feet|Another available support|Simple rest without a chosen support",
        "Settle in whatever way truly feels comfortable. There is no special posture or state you need to prepare for.|Let my voice accompany you at a gentle pace. You may leave your eyes open if you wish.|We chose: {focus}. If that experience is available, stay with it without making it stronger.|Notice how the surface is already supporting you. You need not add effort or find another support.|Let breathing happen by itself. There is no need to deepen it or follow every breath.|If some part of your body is comfortable, let it stay that way as long as you like.|Let this small ease become familiar gradually. It need not spread through your whole body.|An image of gentle warmth might suit you; otherwise ordinary contact with your surroundings is quite enough.|In these moments you need not be useful or composed. You can simply occupy your place without explanation.|Let the surface receive whatever weight is comfortable to give it. You may also change nothing.|If uneasiness is present, do not push it away. It can coexist with a little available rest.|Stay with this ordinary contact a little longer. I will not add a new task or look for a brighter sensation.|Keep whatever is comfortable, even if very little. There is no need to test how well you relaxed.|Let these final moments belong to you: a little time in which you need not hold everything yourself.",
        "Is there enough comfort and support to continue at this pace?",
        "Gradually return to the surface and room. You may move your fingers if you wish or remain still; there is no hurry.",
        "What, if anything, feels different in your sense of support, comfort, or tension compared with the beginning?"
      ],
      [
        "¿Cómo te sientes ahora, si te escuchas sin prisa?",
        "Para mí, relajarse empieza por sentir un apoyo, no por exigirse calma. Cuando hay apoyo disponible, no tenemos que sostenerlo todo.",
        "Primero encontraremos juntos un apoyo cómodo. Luego te acompañaré a instalarte en esa sensación y permanecer con ella, sin cambiar la respiración ni exigir resultados. Podemos parar si algo incomoda.",
        "¿Qué apoyo te resultaría más cómodo ahora?",
        "Silla o asiento|Suelo bajo los pies|Otro apoyo disponible|Descanso sencillo sin un apoyo elegido",
        "Acomódate como de verdad te resulte cómodo. No necesitas una postura especial ni prepararte para un estado distinto.|Deja que mi voz te acompañe a un ritmo suave. Puedes mantener los ojos abiertos si quieres.|Elegimos: {focus}. Si esa experiencia está disponible, permanece con ella sin intensificarla.|Nota cómo la superficie ya te sostiene. No necesitas añadir esfuerzo ni buscar otro apoyo.|Deja que la respiración suceda sola. No tienes que hacerla más profunda ni seguir cada respiración.|Si alguna parte del cuerpo está cómoda, permite que siga así tanto como quieras.|Deja que esa pequeña comodidad se vuelva familiar poco a poco. No tiene que extenderse a todo el cuerpo.|Tal vez te sirva una imagen de calor suave; si no, basta el contacto habitual con el entorno.|Durante estos instantes no necesitas ser útil ni mostrar seguridad. Puedes ocupar tu lugar sin explicaciones.|Deja que la superficie reciba el peso que resulte cómodo cederle. También puedes no cambiar nada.|Si hay inquietud, no la apartes a la fuerza. Puede coexistir con un poco de descanso disponible.|Permanece con ese contacto sencillo un poco más. No añadiré tareas ni buscaré una sensación más intensa.|Conserva lo que resulte cómodo, por pequeño que sea. No hace falta comprobar si te has relajado bien.|Que estos últimos instantes sean tuyos: un tiempo en el que no tienes que sostenerlo todo.",
        "¿Hay suficiente comodidad y apoyo para continuar a este ritmo?",
        "Vuelve poco a poco a la superficie y a la habitación. Puedes mover los dedos si quieres o permanecer quieto; no hay prisa.",
        "¿Qué ha cambiado, si algo, en tu sensación de apoyo, comodidad o tensión desde el comienzo?"
      ]
    ]
  ],
  [
    "max",
    600,
    [
      "hurry",
      "action",
      "prove",
      "rest"
    ],
    "Steady and grounded, confident without motivational pressure; allow the warrior to finish effort.",
    [
      [
        "Как вы сейчас — больше в напряжении, в усталости или в готовности действовать?",
        "Я считаю, что сила заключается и в умении вовремя остановить усилие. Восстановление не нужно заслуживать: это такой же достойный выбор, как действие.",
        "Мы не будем тренировать мышцы, строить планы или преодолевать себя. Я предложу постепенно завершить режим усилия, словно после долгого дня, а затем спокойно побыть без задачи.",
        "Какую необходимость вам хотелось бы оставить на потом на эти несколько минут?",
        "Спешку|Необходимость действовать|Необходимость что-то доказывать|Просто отдохнуть",
        "Устройтесь устойчиво. Сегодня здесь не будет испытаний, заданий или необходимости сделать что-либо лучше.|Выбрали: {focus}. На эти несколько минут не нужно возвращаться к этому требованию.|Если близок образ воина после пути, представьте, что путь на сегодня окончен. Если нет, останемся в обычной комнате.|Воину не требуется носить снаряжение в каждый момент отдыха. Его можно оставить в стороне до следующего пути.|Позвольте телу находиться в удобном положении. Не нужно намеренно напрягать или расслаблять какую-либо мышцу.|Дыхание идёт своим ритмом, и вам не нужно подстраивать его под мой голос.|Дела могут существовать, не требуя сейчас вашего немедленного ответа. Не нужно перечислять их или решать.|Даже если внутри всё ещё есть готовность действовать, ей не обязательно исчезать. Просто не добавляйте к ней усилия.|На время отдыха сила не теряется. Вам не нужно подтверждать её ни действием, ни выдержкой.|Можно почувствовать различие между необходимостью действовать и возможностью ничего не предпринимать прямо сейчас.|Побудем в этой возможности ещё немного. Если мысль предлагает очередную задачу, не нужно с ней бороться.|Сохраните право выбирать, когда снова действовать. Сейчас можно просто находиться здесь, с доступной опорой.|Я продолжу сопровождать вас спокойно. Никакого нового испытания не будет.|Пусть этот отрезок времени останется отдыхом, даже если расслабление оказалось совсем небольшим.",
        "Удобно ли вам продолжить без усилия и задач, или хочется что-то изменить?",
        "Вернёмся к комнате, не переходя сразу к делам. Если нужно, немного измените позу; право выбирать свой темп остаётся с вами.",
        "Что сейчас стало с ощущением необходимости всё время действовать или удерживать усилие?"
      ],
      [
        "How are you now: more tense, tired, or ready to act?",
        "I believe strength includes knowing when to stop making an effort. Recovery does not need to be earned; it is as worthy a choice as action.",
        "We will not train muscles, make plans, or overcome ourselves. I will guide you to end the mode of striving, as after a long day, and then remain without a task.",
        "Which demand would you like to leave until later for these few minutes?",
        "Hurry|The need to act|The need to prove something|Simply rest",
        "Settle securely. There will be no test, assignment, or need to do anything better here today.|We chose: {focus}. For these minutes you need not return to that demand.|If the warrior after a journey suits you, imagine today's journey is finished. Otherwise stay in the ordinary room.|A warrior need not carry equipment into every moment of rest. It can remain aside until the next journey.|Let your body stay comfortable. There is no need to deliberately tense or relax any muscle.|Your breathing has its own rhythm; you need not match it to my voice.|Tasks can exist without requiring your immediate answer. There is no need to list or solve them.|Even if readiness for action remains, it need not disappear. Simply avoid adding more effort.|Strength is not lost during rest. You need not demonstrate it through action or endurance.|You may notice the difference between needing to act and being able to do nothing right now.|Stay with that possibility a little longer. If a thought offers another task, you need not fight it.|Keep your right to choose when to act again. For now you can stay here with available support.|I will keep accompanying you calmly. There will be no new challenge.|Let this stretch of time remain rest, even if relaxation was very small.",
        "Is it comfortable to continue without effort or tasks, or would you like to change something?",
        "Return to the room without immediately moving to work. Adjust your position a little if needed; your own pace remains your choice.",
        "What, if anything, has changed in the feeling that you must keep acting or making an effort?"
      ],
      [
        "¿Cómo estás ahora: con más tensión, cansancio o disposición para actuar?",
        "Creo que la fuerza incluye saber cuándo terminar el esfuerzo. La recuperación no se gana; es una elección tan digna como actuar.",
        "No entrenaremos músculos, haremos planes ni intentaremos superarnos. Te guiaré a terminar el esfuerzo, como al final de un día largo, y a permanecer un rato sin tareas.",
        "¿Qué exigencia te gustaría dejar para después durante estos minutos?",
        "La prisa|La necesidad de actuar|La necesidad de demostrar algo|Descansar sin más",
        "Acomódate de forma estable. Hoy no habrá pruebas, tareas ni necesidad de hacer nada mejor.|Elegimos: {focus}. Durante estos minutos no tienes que volver a esa exigencia.|Si te sirve la imagen del guerrero tras el viaje, imagina que el recorrido de hoy terminó. Si no, quédate aquí.|El guerrero no tiene que cargar el equipo en cada momento de descanso. Puede dejarlo a un lado hasta el próximo camino.|Deja el cuerpo en una postura cómoda. No necesitas tensar ni relajar ningún músculo a propósito.|Tu respiración tiene su ritmo; no hace falta adaptarla a mi voz.|Las tareas pueden existir sin exigir una respuesta inmediata. No necesitas enumerarlas ni resolverlas.|Aunque siga la disposición a actuar, no tiene que desaparecer. Simplemente no añadas esfuerzo.|La fuerza no se pierde al descansar. No tienes que demostrarla actuando ni resistiendo.|Puedes notar la diferencia entre tener que actuar y poder no hacer nada ahora.|Permanece un poco más con esa posibilidad. Si una idea propone otra tarea, no hace falta luchar con ella.|Conserva el derecho a elegir cuándo volver a actuar. Por ahora puedes estar aquí con el apoyo disponible.|Seguiré acompañándote con calma. No habrá un nuevo desafío.|Deja que este tiempo sea descanso, aunque la relajación haya sido pequeña.",
        "¿Te resulta cómodo continuar sin esfuerzo ni tareas, o quieres cambiar algo?",
        "Vuelve a la habitación sin pasar de inmediato a las tareas. Si lo necesitas, cambia un poco de postura; tú eliges el ritmo.",
        "¿Qué ha cambiado, si algo, en la sensación de tener que actuar o esforzarte continuamente?"
      ]
    ]
  ],
  [
    "harry",
    600,
    [
      "room",
      "image",
      "rest"
    ],
    "Friendly and light, no jokes about distress, performance, games or attention switching.",
    [
      [
        "Как вам сейчас — получилось хоть немного выдохнуть от дел или пока трудно остановиться?",
        "Мне близка лёгкость, которая не зависит от того, всё ли сделано правильно. Иногда лучшее время отдыха — то, в котором от нас ничего не требуют.",
        "Я предложу спокойное сопровождение без игры, поиска деталей и попыток развеселить себя. Вы сможете просто обжиться в атмосфере свободного времени.",
        "Вам ближе оставаться в комнате или представить место, где не нужно никуда спешить?",
        "Реальная комната|Необязательный образ спокойного места|Просто отдых без образа",
        "Устройтесь в удобном положении. Не нужно превращать даже эти минуты в ещё одно упражнение, которое должно получиться.|Выбрали: {focus}. Мы останемся с этим вариантом, не будем переключать внимание или искать новые детали.|Если выбран образ, пусть это будет место, где от вас ничего не ждут. Иначе достаточно того, где вы уже находитесь.|Представьте, если это приятно, свободное время без расписания. Не нужно придумывать, чем его заполнить.|Можно просто оставаться здесь. Позвольте дыханию идти естественно, а телу устроиться так, как удобно.|Вам не нужно улыбаться, развлекаться или доказывать, что настроение стало лучше.|Даже если внутри есть серьёзность или усталость, им тоже можно дать место, не исправляя их.|Пусть на эти минуты исчезнет сама необходимость выглядеть так, словно всё под контролем.|Если мысли о делах приходят, не превращайте их в новую задачу. Мы можем спокойно продолжить отдых.|Почувствуйте, сколько пространства даёт возможность ничего сейчас не достигать. Не нужно искать особого ощущения.|Останемся ещё немного в свободном времени, не меняя картинку или место, если вы выбрали образ.|Возможно, появляется чуть больше лёгкости; возможно, нет. Оба варианта подходят для отдыха.|Я продолжу мягко сопровождать вас, не предлагая игры или нового задания.|Пусть этот небольшой отрезок дня останется таким, каким вы разрешили ему быть.",
        "Подходит ли вам такой отдых без заданий, или хочется изменить что-нибудь в сопровождении?",
        "Мягко вернитесь к комнате и обычному положению тела. Не нужно сразу вставать, улыбаться или браться за дела.",
        "Появилось ли немного больше свободы от требований или ощущение осталось таким же?"
      ],
      [
        "Have you been able to let go of work a little, or is stopping still difficult?",
        "I value a lightness that does not depend on getting everything right. Sometimes the best resting time is time in which nothing is demanded of us.",
        "I will guide a quiet rest without games, finding details, or trying to cheer yourself up. You can simply settle into an atmosphere of unclaimed time.",
        "Would you rather stay in the room or imagine a place where there is no need to hurry?",
        "Actual room|Optional image of a peaceful place|Simple rest without imagery",
        "Settle comfortably. There is no need to turn even these minutes into another exercise that must go well.|We chose: {focus}. We will stay with it, without shifting attention or searching for new details.|If you chose an image, let it be somewhere nothing is expected of you. Otherwise where you are is enough.|If welcome, imagine free time without a schedule. You need not invent something to fill it with.|You can simply stay here. Let breathing happen naturally and keep the body comfortable.|There is no need to smile, entertain yourself, or prove that your mood has improved.|Even if seriousness or tiredness is present, let it have room without trying to fix it.|For these minutes you need not look as though everything is under control.|If thoughts of work arrive, do not turn them into a new task. We can calmly continue resting.|Notice the room available when nothing needs to be achieved now. No special sensation is required.|Stay a little longer with this unclaimed time, without changing the image or place if you chose one.|Perhaps a little lightness arrives; perhaps not. Both are welcome in rest.|I will continue guiding you gently without a game or new assignment.|Let this little stretch of the day be exactly as you allow it to be.",
        "Does this rest without tasks suit you, or would you like anything in the guidance to change?",
        "Return gently to the room and ordinary body position. No need to get up, smile, or start work immediately.",
        "Do you feel a little freer from demands, or does it feel about the same?"
      ],
      [
        "¿Has podido soltar un poco las tareas, o todavía cuesta detenerte?",
        "Me gusta una ligereza que no depende de hacerlo todo bien. A veces el mejor descanso es un tiempo en que no se nos exige nada.",
        "Te guiaré en un descanso tranquilo sin juegos, búsqueda de detalles ni obligación de animarte. Puedes instalarte en un ambiente de tiempo libre.",
        "¿Prefieres quedarte en la habitación o imaginar un lugar donde no tengas que apurarte?",
        "Habitación real|Imagen opcional de un lugar tranquilo|Descanso sencillo sin imágenes",
        "Acomódate. No necesitas convertir estos minutos en otro ejercicio que deba salir bien.|Elegimos: {focus}. Permaneceremos ahí, sin cambiar el foco ni buscar nuevos detalles.|Si elegiste una imagen, que sea un lugar donde no esperan nada de ti. Si no, basta donde estás.|Si es agradable, imagina tiempo libre sin horarios. No tienes que inventar con qué llenarlo.|Puedes quedarte aquí. Deja que la respiración suceda naturalmente y el cuerpo esté cómodo.|No necesitas sonreír, entretenerte ni demostrar que tu ánimo mejoró.|Aunque haya seriedad o cansancio, pueden tener espacio sin que intentes corregirlos.|Durante estos minutos no tienes que parecer que todo está bajo control.|Si aparecen pensamientos de tareas, no los conviertas en otra obligación. Podemos seguir descansando.|Nota el espacio que deja no tener que conseguir nada ahora. No hace falta sentir algo especial.|Permanece un poco más en este tiempo libre, sin cambiar la imagen o lugar si elegiste uno.|Quizás aparezca algo de ligereza, quizás no. Ambas posibilidades son válidas.|Seguiré guiándote suavemente sin juegos ni nuevos encargos.|Deja que este pequeño tramo del día sea tal como permitas que sea.",
        "¿Te resulta adecuado este descanso sin tareas, o quieres cambiar algo del acompañamiento?",
        "Vuelve suavemente a la habitación y a la posición habitual del cuerpo. No hace falta levantarte, sonreír ni empezar tareas enseguida.",
        "¿Sientes algo más de libertad frente a las exigencias o sigue siendo parecido?"
      ]
    ]
  ],
  [
    "genie",
    720,
    [
      "garden",
      "shore",
      "room",
      "real",
      "rest"
    ],
    "Warm storyteller, spacious sensory imagery, linger in one selected scene; no forced delight or rapid sensory switching.",
    [
      [
        "Как вы сейчас себя чувствуете и насколько доступен для вас спокойный приятный момент?",
        "Для меня наслаждение — не яркое событие и не обязанность радоваться. Это возможность дать одному приятному или нейтральному мгновению раскрыться постепенно, без спешки.",
        "Мы выберем одно пространство и останемся в нём. Я буду мягко вести вас: сначала устроимся, потом дадим одной доступной чувственной детали время стать знакомой. Новую деталь добавим только если это естественно, не будем менять картину.",
        "В каком пространстве вам хотелось бы побыть, если образ вообще подходит?",
        "Сад|Берег|Уютная комната|Реальное окружение без воображения|Просто отдохнуть",
        "Устройтесь удобно и позвольте дыханию идти своим ритмом. Мы не торопимся создавать картину или искать удовольствие.|Выбрали: {focus}. {scene} Можно сохранить глаза открытыми и в любой момент отказаться от образа.|Достаточно одного простого впечатления, которое уже доступно. Не нужно представлять сразу весь пейзаж.|Пусть оно побудет с вами ещё немного. Я не стану предлагать следующее ощущение, пока мы только обживаем это.|Если вы выбрали образ, можно заметить его мягкий свет, не добавляя ничего специально. В реальном пространстве достаточно того, что уже есть.|Останемся с этим впечатлением. Если оно совсем нейтральное, не нужно делать его красивее или ярче.|Если комфортно, пусть станет доступной мягкость поверхности или температура воздуха в том же пространстве. Можно ничего не добавлять.|Не торопитесь усиливать ощущение. Позвольте знакомому впечатлению иметь свой естественный размер и длительность.|Пусть всё остаётся на месте. Если приятная деталь действительно появилась, у неё есть время раскрыться без вашего усилия.|Дыхание остаётся свободным. Мы не ищем ароматов или звуков и не переходим к новому образу.|Если удовольствие недоступно, можно просто находиться в нейтральном спокойном пространстве. Это не делает практику неудачной.|Я оставляю вам ещё немного времени с выбранным впечатлением и мягко сопровождаю его своим голосом.|Возможно, в этом мгновении есть что-то, что хочется сохранить; если нет, не нужно ничего придумывать.|Останемся ещё немного именно здесь. Не меняем сцену, не проверяем результат, просто даём этому времени быть.",
        "Удобно ли вам оставаться с выбранным впечатлением, или лучше вернуться к простому реальному отдыху?",
        "Постепенно отпустите образ, если он был, и вернитесь к комнате и доступной опоре. Можно сохранить маленькое приятное или нейтральное впечатление, если хочется.",
        "Удалось ли вам побыть с чем-то приятным или нейтральным достаточно долго, и каким был этот опыт?"
      ],
      [
        "How are you feeling, and how available does a quiet pleasant moment seem right now?",
        "For me, enjoyment is not a dramatic event or a duty to feel happy. It is the chance to let one pleasant or neutral moment unfold gradually, without hurry.",
        "We will choose one space and remain there. I will guide you to settle, then give one available sensory impression time to become familiar. We will add a detail only if it feels natural, without changing scenes.",
        "In which space would you like to stay, if imagery suits you at all?",
        "Garden|Shore|Cozy room|Real surroundings without imagery|Simply rest",
        "Settle comfortably and let breathing keep its own rhythm. We are not rushing to build a picture or find pleasure.|We chose: {focus}. {scene} You may keep your eyes open and leave the image whenever you wish.|One simple impression already available is enough. There is no need to imagine a whole landscape at once.|Let it stay with you a little longer. I will not offer another sensation while we are just settling into this one.|If you chose an image, its gentle light may be present without adding anything deliberately. In real space, what is already there is enough.|Stay with that impression. If it is entirely neutral, there is no need to make it brighter or more beautiful.|If comfortable, the softness of a surface or temperature of the air in the same space may be available. Adding nothing is also fine.|Do not hurry to intensify the sensation. Let a familiar impression have its natural size and duration.|Let everything remain where it is. If a pleasant detail appeared, it has time to unfold without effort.|Breathing remains free. We are not searching for scents or sounds or moving to another image.|If enjoyment is unavailable, you may stay in a neutral quiet space. That does not make this practice unsuccessful.|I give you a little more time with the chosen impression and gently accompany it with my voice.|Perhaps something in this moment is worth keeping; if not, there is no need to invent it.|Let us remain here a little longer. No new scene or result to check; simply let this time be.",
        "Is it comfortable to remain with that impression, or would simple real-world rest be better?",
        "Gradually let the image go if there was one, and return to the room and available support. Keep a small pleasant or neutral impression if you wish.",
        "Were you able to stay with something pleasant or neutral long enough, and what was that experience like?"
      ],
      [
        "¿Cómo te sientes ahora y qué tan disponible parece un momento tranquilo y agradable?",
        "Para mí, disfrutar no es un suceso espectacular ni una obligación de estar feliz. Es permitir que un momento agradable o neutro se revele poco a poco, sin prisa.",
        "Elegiremos un espacio y permaneceremos allí. Te acompañaré a acomodarte y dar tiempo a una impresión sensorial disponible para que se vuelva familiar. Solo añadiremos un detalle si surge naturalmente, sin cambiar de escena.",
        "¿En qué espacio te gustaría estar, si te apetecen las imágenes?",
        "Jardín|Orilla|Habitación acogedora|Entorno real sin imaginar|Descansar sin más",
        "Acomódate y deja que la respiración conserve su ritmo. No tenemos prisa por crear una imagen ni buscar placer.|Elegimos: {focus}. {scene} Puedes mantener los ojos abiertos y abandonar la imagen cuando quieras.|Basta una impresión sencilla que ya esté disponible. No hace falta imaginar todo un paisaje a la vez.|Deja que permanezca contigo un poco más. No ofreceré otra sensación mientras te acomodas en esta.|Si elegiste una imagen, puede estar presente su luz suave sin añadir nada a propósito. En el espacio real basta lo que ya existe.|Permanece con esa impresión. Si es totalmente neutra, no necesitas hacerla más bonita ni intensa.|Si resulta cómodo, quizás esté disponible la suavidad de una superficie o la temperatura del aire en el mismo lugar. No añadir nada también vale.|No te apresures a intensificar la sensación. Deja que tenga su tamaño y duración naturales.|Que todo permanezca en su sitio. Si apareció un detalle agradable, tiene tiempo de desplegarse sin esfuerzo.|La respiración sigue libre. No buscamos olores o sonidos ni pasamos a otra imagen.|Si no está disponible el disfrute, puedes quedarte en un espacio neutro y tranquilo. Eso no hace fracasar la práctica.|Te doy un poco más de tiempo con la impresión elegida y la acompaño suavemente con mi voz.|Tal vez haya algo en este momento que quieras conservar; si no, no tienes que inventarlo.|Permanezcamos aquí un poco más. Sin otra escena ni resultado que comprobar; deja que este tiempo exista.",
        "¿Te resulta cómodo permanecer con esa impresión, o sería mejor un descanso sencillo en el entorno real?",
        "Deja ir poco a poco la imagen, si la hubo, y vuelve a la habitación y al apoyo disponible. Conserva una pequeña impresión agradable o neutra si quieres.",
        "¿Pudiste permanecer el tiempo suficiente con algo agradable o neutro y cómo fue esa experiencia?"
      ]
    ]
  ],
  [
    "alex",
    600,
    [
      "planning",
      "decisions",
      "tasks",
      "rest"
    ],
    "Composed, precise, warm; concrete guided mental unloading without analyzing the actual workload.",
    [
      [
        "Как сейчас ощущается ваш внутренний темп — спокойно или словно нужно продолжать решать задачи?",
        "Для меня ясность появляется и тогда, когда можно ненадолго перестать удерживать всё одновременно. Отдых не обязан решать задачи, чтобы иметь ценность.",
        "Я предложу не анализировать реальные дела, а символически оставить необходимость решать их на потом. Затем будем постепенно замечать свободное пространство и доступный телесный комфорт под моим голосом.",
        "Какую часть умственной нагрузки вам легче ненадолго отложить, не называя конкретных дел?",
        "Планирование|Принятие решений|Общий груз задач|Просто отдохнуть",
        "Устройтесь устойчиво, так чтобы телу не приходилось специально поддерживать неудобную позу.|Мы выбрали: {focus}. Не нужно перечислять дела, сравнивать варианты или формулировать очередную цель.|Если вам подходит образ закрытой папки, пусть в ней условно останется всё, что не требует ответа прямо сейчас. Содержание открывать не нужно.|Можно оставить эту папку в доступном месте на потом, не теряя ничего и не решая сейчас ни одного вопроса.|Если образы не подходят, достаточно самого разрешения временно не отвечать на каждую мысль.|Побудьте в удобном положении. Дыхание может идти самостоятельно; его тоже не нужно контролировать.|Когда мысль о задаче возникает, можно не продолжать её. Она не обязана исчезнуть, чтобы отдых был возможен.|Обратите внимание на время между делами, в котором прямо сейчас ничего не требуется решать.|Пусть это пространство будет достаточно обычным. Не нужно очищать ум или измерять тишину внутри.|Если приятно, сохраните доступное ощущение поверхности под телом как спокойный фон, без нового упражнения.|Вам не надо проверять, сколько мыслей осталось. Можно отдыхать даже с незавершённым внутренним разговором.|Я буду вести вас дальше спокойно, без предложения решения или задания на концентрацию.|Оставим ещё немного времени, которое не принадлежит планированию. Вы сможете вернуться к задачам после отдыха.|Пусть это право временно ничего не решать останется с вами до мягкого завершения.",
        "Достаточно ли вам сейчас пространства без решений, или лучше изменить способ сопровождения?",
        "Постепенно возвращайтесь к комнате. Папку, если был такой образ, можно оставить на потом; сейчас не нужно открывать её и составлять план.",
        "Что изменилось в ощущении умственной нагрузки и необходимости сразу отвечать на каждую задачу?"
      ],
      [
        "Does your inner pace feel calm now, or as though you need to keep solving tasks?",
        "For me, clarity also arrives when we can stop holding everything at once. Rest need not solve a problem to have value.",
        "Instead of analyzing actual tasks, I will guide you to symbolically leave the need to solve them for later. Then we will gradually notice available space and ordinary physical comfort with my voice.",
        "Which part of the mental load is easiest to set aside briefly, without naming actual tasks?",
        "Planning|Making decisions|General weight of tasks|Simply rest",
        "Settle securely so your body does not have to maintain an uncomfortable position.|We chose: {focus}. No need to list tasks, compare options, or set another goal.|If a closed folder suits you, let everything that need not be answered now symbolically remain inside it. There is no need to open it.|Leave that folder somewhere accessible for later, without losing anything or resolving a single question now.|If imagery does not suit you, the permission not to answer every thought for a while is enough.|Stay in a comfortable position. Breathing can happen by itself; it need not be managed either.|When a task-related thought arises, you may leave it unfinished. It need not disappear for rest to be possible.|Notice the time between tasks in which nothing needs to be decided right now.|Let this space be entirely ordinary. No need to clear your mind or measure inner silence.|If welcome, let the surface under your body be a quiet background, without a new exercise.|You need not check how many thoughts remain. Rest is possible even with an unfinished inner conversation.|I will guide you calmly onward, without a proposed solution or concentration task.|Let a little more time be free from planning. You can return to tasks after resting.|Keep that permission to decide nothing for a while until we gently finish.",
        "Is there enough room without decisions now, or would you prefer a different way of being guided?",
        "Gradually return to the room. If you used the folder image, leave it for later; there is no need to open it and make a plan now.",
        "What changed, if anything, in the mental load or the feeling of needing to respond to every task immediately?"
      ],
      [
        "¿Tu ritmo interior se siente tranquilo o como si tuvieras que seguir resolviendo tareas?",
        "Para mí, la claridad también aparece cuando dejamos de sostenerlo todo a la vez. Descansar no necesita resolver un problema para tener valor.",
        "En vez de analizar tareas reales, te guiaré a dejar simbólicamente para después la necesidad de resolverlas. Luego notaremos poco a poco el espacio disponible y la comodidad corporal cotidiana.",
        "¿Qué parte de la carga mental te resulta más fácil dejar un rato, sin nombrar tareas concretas?",
        "Planificar|Tomar decisiones|El peso general de las tareas|Descansar sin más",
        "Acomódate de forma estable para que el cuerpo no tenga que mantener una postura incómoda.|Elegimos: {focus}. No necesitas enumerar tareas, comparar alternativas ni fijar otra meta.|Si te sirve la imagen de una carpeta cerrada, deja simbólicamente dentro lo que no requiere respuesta ahora. No hace falta abrirla.|Deja la carpeta en un lugar accesible para después, sin perder nada ni resolver una sola cuestión ahora.|Si las imágenes no te sirven, basta el permiso de no responder a cada pensamiento por un rato.|Permanece en una postura cómoda. La respiración puede suceder sola; tampoco necesita gestión.|Cuando aparezca una idea de trabajo, puedes dejarla sin terminar. No tiene que desaparecer para poder descansar.|Nota el tiempo entre tareas en el que ahora mismo no hay que decidir nada.|Deja que este espacio sea cotidiano. No necesitas vaciar la mente ni medir el silencio interior.|Si te apetece, que la superficie bajo el cuerpo sea un fondo tranquilo, sin añadir otro ejercicio.|No necesitas comprobar cuántos pensamientos quedan. Puedes descansar aunque el diálogo interior no haya terminado.|Seguiré guiándote con calma, sin proponer soluciones ni tareas de concentración.|Deja un poco más de tiempo libre de planificación. Podrás volver a las tareas después de descansar.|Conserva el permiso de no decidir nada por un rato hasta que terminemos suavemente.",
        "¿Hay espacio suficiente sin decisiones, o prefieres otra forma de acompañamiento?",
        "Vuelve poco a poco a la habitación. Si usaste la imagen de la carpeta, déjala para después; no hace falta abrirla y planificar ahora.",
        "¿Qué cambió, si algo, en la carga mental o la necesidad de responder de inmediato a cada tarea?"
      ]
    ]
  ],
  [
    "sofia",
    600,
    [
      "space",
      "support",
      "rest"
    ],
    "Queenly, measured and compassionate; dignity and ownership of personal space, no posture performance.",
    [
      [
        "Как вы себя ощущаете сейчас, когда можно немного времени уделить только себе?",
        "Для меня достоинство не зависит от того, насколько хорошо человек отвечает ожиданиям окружающих. Спокойствие начинается с права занимать собственное пространство без оправданий.",
        "Предлагаю сначала устроиться удобно, затем мягко почувствовать, что это время и пространство принадлежат вам. Не нужно вспоминать конкретные отношения, доказывать уверенность или держать особую осанку.",
        "Что поможет вам сейчас ощущать своё пространство наиболее спокойно?",
        "Пространство вокруг|Удобная опора|Просто отдых без фокуса",
        "Устройтесь так, как удобно именно вам. Не нужно специально выпрямляться или принимать уверенный вид.|Выбрали: {focus}. Останемся с этим, без необходимости проверять, достаточно ли хорошо получается.|Пусть вокруг будет ровно столько пространства, сколько вам сейчас комфортно занимать. Можно оставить глаза открытыми.|Если близок образ личного места, его границы принадлежат вам. Если нет, достаточно реального пространства.|Здесь не требуется объяснять или оправдывать выбор отдыха. Эти несколько минут уже находятся в вашем распоряжении.|Дыхание может идти естественно, а положение тела меняться только по вашему желанию.|Не нужно вспоминать, что от вас ожидают другие. Можно оставить это за пределами этих минут.|Даже если привычка соответствовать ожиданиям остаётся, ей не нужно отдавать всё ваше внимание.|Побудьте с ощущением права выбирать, сколько места занимать и как долго оставаться в покое.|Уверенность может не появиться, и всё же вы можете отдыхать без необходимости её изображать.|Если удобно, сохраните ощущение обычной опоры как часть своего пространства. Ничего нового искать не нужно.|Я продолжаю спокойно сопровождать вас, не задавая требований к тому, что должно измениться.|Можно оставить себе этот небольшой участок времени, в котором не нужно играть ни одной роли.|Пусть ваше право быть собой останется с вами, когда мы постепенно закончим практику.",
        "Удобно ли вам продолжить в таком личном пространстве, или хотелось бы изменить фокус?",
        "Мягко обратите внимание на реальную комнату и опору, сохраняя собственный темп. Вы сами решаете, когда изменить положение.",
        "Что изменилось в ощущении собственного пространства, достоинства или свободы от чужих ожиданий?"
      ],
      [
        "How do you feel now that a little time can belong just to you?",
        "For me, dignity does not depend on meeting other people's expectations. Calm begins with the right to occupy your own space without explanation.",
        "First we will settle comfortably, then gently notice that this time and space belong to you. There is no need to recall relationships, prove confidence, or hold a special posture.",
        "What would help you feel your own space most comfortably right now?",
        "Space around you|Comfortable support|Simple rest without a focus",
        "Settle in a way that feels right for you. No need to straighten up or put on a confident appearance.|We chose: {focus}. Stay with it without testing whether it is working well enough.|Take up as much space around you as feels comfortable. Your eyes may remain open.|If an image of a private place suits you, its boundaries are yours. Otherwise the real space is enough.|You need not explain or justify choosing rest. These few minutes are already yours to use.|Breathing can remain natural, and your position changes only if you wish.|There is no need to recall what others expect. That can remain outside these minutes.|Even if the habit of meeting expectations remains, it need not take all of your attention.|Stay with the right to choose how much space to occupy and how long to remain at rest.|Confidence may not appear, and you may still rest without having to perform it.|If comfortable, keep ordinary support as part of your space. There is nothing new to find.|I continue guiding you calmly, without demanding that anything change.|Keep this small stretch of time in which you need not play any role.|Let your right to be yourself remain with you as we gradually finish.",
        "Is it comfortable to continue in your own space, or would you like to change the focus?",
        "Gently notice the real room and support while keeping your own pace. You decide when to change position.",
        "What changed, if anything, in your sense of personal space, dignity, or freedom from others' expectations?"
      ],
      [
        "¿Cómo te sientes ahora que puedes dedicar un poco de tiempo solo a ti?",
        "Para mí, la dignidad no depende de cumplir expectativas ajenas. La calma empieza con el derecho a ocupar tu propio espacio sin explicaciones.",
        "Primero nos acomodaremos y luego notaremos suavemente que este tiempo y espacio te pertenecen. No necesitas recordar relaciones, demostrar confianza ni mantener una postura especial.",
        "¿Qué te ayudaría a sentir tu propio espacio con más comodidad ahora?",
        "Espacio alrededor|Apoyo cómodo|Descanso sencillo sin foco",
        "Acomódate como te resulte cómodo a ti. No necesitas enderezarte ni parecer seguro.|Elegimos: {focus}. Permanece con ello sin comprobar si lo haces suficientemente bien.|Ocupa tanto espacio alrededor como te resulte cómodo. Puedes mantener los ojos abiertos.|Si te sirve la imagen de un lugar privado, sus límites son tuyos. Si no, basta el espacio real.|No necesitas explicar ni justificar elegir el descanso. Estos minutos ya están a tu disposición.|La respiración puede seguir natural y la postura cambia solo si lo deseas.|No hace falta recordar qué esperan los demás. Puedes dejarlo fuera de estos instantes.|Aunque siga el hábito de cumplir expectativas, no tiene por qué ocupar toda tu atención.|Permanece con el derecho a elegir cuánto espacio ocupar y cuánto tiempo descansar.|Puede que no aparezca confianza, y aun así puedes descansar sin fingirla.|Si resulta cómodo, conserva el apoyo habitual como parte de tu espacio. No necesitas buscar nada nuevo.|Sigo guiándote con calma, sin exigir que cambie algo.|Conserva este pequeño tiempo en el que no tienes que representar ningún papel.|Que tu derecho a ser tú permanezca mientras terminamos poco a poco.",
        "¿Te resulta cómodo continuar en tu espacio, o te gustaría cambiar el foco?",
        "Nota suavemente la habitación real y el apoyo, manteniendo tu ritmo. Tú decides cuándo cambiar de postura.",
        "¿Qué cambió, si algo, en tu sensación de espacio propio, dignidad o libertad frente a expectativas ajenas?"
      ]
    ]
  ],
  [
    "merlin",
    600,
    [
      "body",
      "support",
      "rest"
    ],
    "Contemplative and grounded, guided body-as-a-whole or external anchor; no imposed silence or spiritual claims.",
    [
      [
        "Как вы сейчас ощущаете себя, если не искать объяснений тому, что происходит?",
        "Для меня созерцание — не остановка мыслей и не поиск особого состояния. Это возможность видеть происходящее без оценки и не требовать от себя перемен.",
        "Я буду мягко сопровождать созерцание тела как целого либо внешней опоры. Мы не станем перескакивать между ощущениями, стремиться к пустоте или долго оставаться без голосового сопровождения.",
        "Что для вас сейчас удобнее созерцать?",
        "Тело как целое|Обычная внешняя опора|Просто отдых без фокуса",
        "Устройтесь удобно. Можно оставить глаза открытыми и не менять привычного положения, если оно подходит.|Выбрали: {focus}. Мы останемся с этим способом присутствия, не будем искать следующий объект внимания.|Если выбрано тело, замечайте его целиком, не обследуя отдельные участки. Если опора — оставайтесь с обычным внешним контактом.|Дыхание происходит естественно. Не нужно наблюдать за ним, если это вызывает усилие или неудобство.|Позвольте доступному впечатлению быть таким, какое оно есть. Ничего не нужно объяснять, исправлять или делать ярче.|Если возникает мысль, она может оставаться в поле происходящего. Не нужно специально возвращать или переключать внимание.|Возможно, у покоя есть едва заметный оттенок; возможно, его нет. Мы ничего не будем искать за пределами того, что есть.|Я буду мягко сопровождать вас, оставляя небольшие промежутки, чтобы сказанное успевало восприниматься.|Пусть выбранный способ созерцания не требует от вас усилия, как простое присутствие рядом с обычным миром.|Если ощущения тела неприятны, можно прекратить внутренний фокус и сообщить мне; мы не будем продвигаться через дискомфорт.|Не нужно проверять, стала ли медитация глубже. Возможность побыть с собой уже достаточна для этих минут.|Останемся с этим простым присутствием. Я не буду оставлять вас без объяснения или подталкивать к новой задаче.|Сохраните свободу относиться к происходящему без оценки. Ничего не требуется понять до конца.|Пусть эти мгновения созерцания постепенно перейдут в обычное присутствие, без резкой смены ритма.",
        "Удобно ли вам оставаться в таком созерцании, или лучше выбрать обычную внешнюю опору?",
        "Постепенно заметьте реальную комнату и поверхность под вами. Если хочется, немного измените положение; сохраните мягкий темп.",
        "Как вы сейчас воспринимаете себя и своё состояние по сравнению с началом — спокойнее, иначе или без изменений?"
      ],
      [
        "How do you experience yourself now, without looking for explanations for what is happening?",
        "For me, contemplation is not stopping thoughts or seeking a special state. It is the opportunity to observe what happens without judgment or demanding change.",
        "I will gently guide contemplation of the body as a whole or an external support. We will not jump between sensations, strive for emptiness, or stay without voice guidance for long.",
        "What feels most comfortable to contemplate right now?",
        "Body as a whole|Ordinary external support|Simple rest without focus",
        "Settle comfortably. You may keep your eyes open and your familiar position if it suits you.|We chose: {focus}. We will remain with this way of being present, without searching for the next object of attention.|If you chose the body, notice it as a whole without examining parts. If support, stay with ordinary external contact.|Breathing happens naturally. You need not observe it if that involves effort or discomfort.|Let the available impression be exactly what it is. No need to explain it, fix it, or make it brighter.|If a thought arises, it may remain part of what is happening. There is no need to deliberately redirect attention.|Perhaps stillness has a subtle quality; perhaps not. We will not seek anything beyond what is here.|I will guide you gently, leaving brief spaces for the words to settle.|Let your chosen way of contemplating require no effort, like simple presence with the ordinary world.|If body sensations become unwelcome, you can stop inward attention and tell me; we will not move through discomfort.|No need to check whether meditation has become deeper. Time to be with yourself is enough for these moments.|Remain with this simple presence. I will not leave you unexplained or prompt another task.|Keep the freedom to relate to what happens without judgment. There is nothing you must fully understand.|Let these moments of contemplation gradually become ordinary presence, without a sudden change of rhythm.",
        "Is it comfortable to stay with this contemplation, or would ordinary external support be better?",
        "Gradually notice the actual room and surface beneath you. Change position a little if you wish, keeping a gentle pace.",
        "How do you experience yourself and your state now compared with the beginning: calmer, different, or unchanged?"
      ],
      [
        "¿Cómo te percibes ahora si no buscas explicaciones para lo que ocurre?",
        "Para mí, contemplar no es detener pensamientos ni buscar un estado especial. Es observar lo que ocurre sin juzgar ni exigir cambios.",
        "Te acompañaré a contemplar el cuerpo como conjunto o un apoyo externo. No saltaremos entre sensaciones, no buscaremos vacío ni permaneceremos mucho tiempo sin guía de voz.",
        "¿Qué resulta más cómodo contemplar ahora?",
        "Cuerpo como conjunto|Apoyo externo cotidiano|Descanso sencillo sin foco",
        "Acomódate. Puedes mantener los ojos abiertos y tu postura habitual si te resulta adecuada.|Elegimos: {focus}. Permaneceremos con esta forma de presencia sin buscar otro objeto de atención.|Si elegiste el cuerpo, percíbelo en conjunto sin examinar partes. Si elegiste apoyo, quédate con el contacto externo habitual.|La respiración sucede naturalmente. No tienes que observarla si implica esfuerzo o incomodidad.|Deja que la impresión disponible sea tal como es. No necesitas explicarla, corregirla ni hacerla más intensa.|Si surge un pensamiento, puede formar parte de lo que ocurre. No hace falta cambiar deliberadamente la atención.|Tal vez haya un matiz de quietud, tal vez no. No buscaremos nada más allá de lo que está presente.|Te guiaré suavemente dejando breves espacios para que se asienten las palabras.|Que la forma elegida de contemplar no requiera esfuerzo, como estar sencillamente con el mundo cotidiano.|Si las sensaciones corporales incomodan, puedes dejar la atención interior y decírmelo; no avanzaremos a través de la incomodidad.|No hace falta comprobar si la meditación se ha profundizado. Un tiempo contigo es suficiente para estos instantes.|Permanece con esta presencia sencilla. No te dejaré sin explicación ni propondré otra tarea.|Conserva la libertad de relacionarte con lo que ocurre sin juzgar. No hay nada que debas comprender por completo.|Deja que estos momentos de contemplación se vuelvan presencia cotidiana poco a poco, sin cambiar bruscamente de ritmo.",
        "¿Te resulta cómodo permanecer en esta contemplación o sería mejor el apoyo externo habitual?",
        "Nota poco a poco la habitación real y la superficie que te sostiene. Cambia un poco la postura si quieres, conservando un ritmo suave.",
        "¿Cómo te percibes y cómo está tu estado respecto al comienzo: con más calma, diferente o igual?"
      ]
    ]
  ],
  [
    "caesar",
    600,
    [
      "monitor",
      "decide",
      "rest"
    ],
    "Measured regal authority without dominance; delegate no actual duties, keep autonomy and safety.",
    [
      [
        "Как вы сейчас себя чувствуете — есть ли ощущение, что приходится всё держать под контролем?",
        "Для меня ответственное лидерство включает способность выбирать, когда управлять, а когда отдыхать. Сила не требует держать каждую минуту под надзором.",
        "Мы не будем передавать реальные обязанности кому-либо или принимать решения. Я проведу вас через спокойный отдых от необходимости постоянно наблюдать и управлять, сохраняя полную свободу выбора.",
        "Какую обязанность вам сейчас удобнее оставить за пределами отдыха?",
        "Наблюдать за всем|Принимать решения|Просто отдохнуть",
        "Устройтесь устойчиво, сохраняя право изменить положение или остановить практику в любой момент.|Выбрали: {focus}. Мы не будем обсуждать реальные обязанности или искать решения.|На эти минуты можно оставить необходимость управлять происходящим за пределами вашего отдыха.|Если близок образ закрытых дверей кабинета, пусть они обозначают временное решение отдохнуть. Иначе останемся в комнате.|Вам не нужно воображать, что происходит за дверями, и проверять, всё ли там правильно.|Позвольте окружающему миру идти своим обычным ходом, не требуя от себя ответа на каждую деталь.|Дыхание пусть происходит естественно. Не нужно управлять даже им для достижения какого-то состояния.|Сохраните ровно тот контроль, который требуется для собственного комфорта и безопасности.|Если появляется мысль о долге, она может подождать. Не нужно бороться с ней или доказывать, что вы забыли о ней.|Побудьте в возможности самостоятельно решать, когда вернуться к ответственности, без необходимости сделать это сейчас.|Даже если внутреннее напряжение остаётся, вы вправе отдыхать, не исправляя его.|Я продолжу сопровождать вас спокойно, без новых поручений, проверок или необходимости показывать уверенность.|Оставьте немного времени для себя, не превращая отдых в ещё один объект управления.|Сохраните право выбирать; этим правом можно воспользоваться и для спокойного завершения практики.",
        "Комфортно ли вам продолжать такой отдых от управления, сохраняя возможность выбора?",
        "Вернитесь к комнате и опоре, не спеша принимать решения. Вы сами определите, когда снова заняться делами.",
        "Что сейчас стало с ощущением необходимости контролировать происходящее или нести ответственность каждую минуту?"
      ],
      [
        "How are you now: does it feel as though everything must remain under your control?",
        "For me, responsible leadership includes choosing when to manage and when to rest. Strength does not require supervising every moment.",
        "We will not delegate real duties or make decisions. I will guide a quiet rest from the need to monitor and manage continually, while keeping your freedom of choice.",
        "Which duty is easiest to leave outside this rest for now?",
        "Monitoring everything|Making decisions|Simply rest",
        "Settle securely, retaining the right to change position or stop at any moment.|We chose: {focus}. We will not discuss actual duties or look for solutions.|For these minutes, the need to manage what happens can remain outside your rest.|If an image of closed office doors suits you, let it mark a temporary choice to rest. Otherwise stay in the room.|You need not imagine what is happening beyond the doors or check whether all is well.|Let the world around you continue normally without demanding an answer to every detail.|Let breathing happen naturally. You need not manage even that to produce a state.|Keep exactly the control required for your own comfort and safety.|If a thought of duty appears, it can wait. You need not fight it or prove you forgot it.|Stay with your right to decide when to return to responsibility, without needing to do so now.|Even if internal tension remains, you have the right to rest without fixing it.|I will continue accompanying you without new orders, checks, or demands to appear confident.|Keep a little time for yourself without turning rest into another thing to manage.|Retain your freedom of choice; it can also guide a gentle ending.",
        "Is it comfortable to continue resting from managing while keeping your freedom to choose?",
        "Return to the room and support without hurrying into decisions. You decide when to resume your duties.",
        "What, if anything, changed in the need to control what happens or carry responsibility every minute?"
      ],
      [
        "¿Cómo te sientes ahora: parece que todo tiene que permanecer bajo tu control?",
        "Para mí, liderar con responsabilidad incluye elegir cuándo gestionar y cuándo descansar. La fuerza no exige vigilar cada momento.",
        "No delegaremos obligaciones reales ni tomaremos decisiones. Te guiaré en un descanso de la necesidad de observar y gestionar continuamente, conservando tu libertad de elección.",
        "¿Qué obligación te resulta más fácil dejar fuera de este descanso?",
        "Vigilarlo todo|Tomar decisiones|Descansar sin más",
        "Acomódate de forma estable y conserva el derecho a cambiar de postura o parar en cualquier momento.|Elegimos: {focus}. No hablaremos de obligaciones reales ni buscaremos soluciones.|Durante estos minutos, la necesidad de gestionar lo que ocurre puede quedar fuera del descanso.|Si te sirve la imagen de puertas cerradas del despacho, que señalen la decisión temporal de descansar. Si no, quédate aquí.|No necesitas imaginar lo que sucede detrás de las puertas ni comprobar si todo está bien.|Deja que el mundo siga su curso sin exigirte una respuesta a cada detalle.|La respiración puede suceder naturalmente. Tampoco necesitas gestionarla para alcanzar un estado.|Conserva exactamente el control necesario para tu comodidad y seguridad.|Si aparece un pensamiento de deber, puede esperar. No necesitas combatirlo ni demostrar que lo olvidaste.|Permanece con tu derecho a decidir cuándo volver a la responsabilidad, sin hacerlo ahora.|Aunque siga la tensión interna, tienes derecho a descansar sin corregirla.|Seguiré acompañándote sin nuevas órdenes, controles ni exigencias de mostrar confianza.|Conserva algo de tiempo para ti sin convertir el descanso en otra cosa que gestionar.|Mantén tu libertad de elección; también puede guiar un final suave.",
        "¿Te resulta cómodo seguir descansando de la gestión, conservando tu libertad de elegir?",
        "Vuelve a la habitación y al apoyo sin apresurarte a decidir. Tú determinas cuándo retomar tus tareas.",
        "¿Qué cambió, si algo, en la necesidad de controlar lo que ocurre o asumir responsabilidad cada minuto?"
      ]
    ]
  ],
  [
    "carmen",
    600,
    [
      "warmth",
      "softness",
      "support",
      "external",
      "rest"
    ],
    "Sensual in the sense of ordinary felt comfort; warm and nonsexual, no body judgment or required movement.",
    [
      [
        "Как вы сейчас ощущаете себя — есть ли в теле или вокруг что-то хотя бы немного удобное?",
        "Мне близка свобода чувствовать себя живым человеком без требования выглядеть или чувствовать определённым образом. Чувственность для меня начинается с обычного тепла, мягкости и права выбирать.",
        "Я предложу постепенно побыть с одним комфортным или нейтральным ощущением. Не будет сексуализированных инструкций, прикосновений или обязательного движения. Если телесный фокус не подходит, можно остаться с окружением.",
        "С каким обычным ощущением вам было бы приятнее или спокойнее побыть?",
        "Тепло|Мягкость ткани|Опора|Внешний ориентир|Просто отдых",
        "Устройтесь так, как вам действительно удобно, не стараясь выглядеть определённым образом.|Выбрали: {focus}. Мы останемся с этим ощущением, не будем искать более яркое или другое.|Глаза можно оставить открытыми. Дыхание пусть идёт естественно, без необходимости подстраиваться под меня.|Если ощущение доступно, позвольте ему оставаться таким, какое оно есть. Не нужно прикасаться к себе или усиливать впечатление.|Возможно, его качество совсем простое: мягкость, тепло, обычная опора. Не нужно придумывать красивое описание.|Побудем с этим знакомым впечатлением дольше, не переходя к новым частям тела или ощущениям.|Если хочется чуть изменить положение, можно сделать это свободно. Неподвижность тоже полностью подходит.|У вас есть право не испытывать удовольствие и не искать его специально. Нейтральный комфорт уже может быть достаточным.|Позвольте себе оставаться в собственном ритме. Не нужно чувствовать себя привлекательным или соответствовать образу.|Если внутреннее внимание стало неудобным, можно сказать об этом и вернуться к обычному внешнему пространству.|Я продолжаю мягко сопровождать вас, не предлагая усиливать ощущения или выполнять что-то новое.|Оставьте себе ещё немного времени с выбранным комфортом, если он доступен, или просто отдыхайте.|Пусть ощущение принадлежит только вам. Не нужно делиться подробностями или объяснять его.|Сохраните свободу быть в своём теле на своих условиях, даже если ощущение осталось прежним.",
        "Комфортно ли вам продолжать с этим ощущением, или лучше остаться с обычной внешней опорой?",
        "Постепенно вернитесь к комнате и положению тела. Можно мягко пошевелиться, только если хочется; не нужно менять состояние резко.",
        "Было ли вам комфортно оставаться с выбранным ощущением и что изменилось в вашем телесном самочувствии?"
      ],
      [
        "How do you feel now: is anything in your body or surroundings even a little comfortable?",
        "I value the freedom to feel alive without needing to look or feel a certain way. Sensual presence begins with ordinary warmth, softness, and the right to choose.",
        "I will guide you to stay with one comfortable or neutral sensation. There will be no sexualized instructions, touching, or required movement. If body focus is unwelcome, we can stay with surroundings.",
        "Which ordinary sensation would be most pleasant or calm to stay with?",
        "Warmth|Softness of fabric|Support|External anchor|Simple rest",
        "Settle in a way that truly feels comfortable without trying to look a particular way.|We chose: {focus}. We will remain with it, without seeking something brighter or different.|You may keep your eyes open. Let breathing happen naturally, with no need to match my rhythm.|If the sensation is available, let it stay exactly as it is. No need to touch yourself or intensify it.|Its quality may be very ordinary: softness, warmth, or support. There is no need to invent a beautiful description.|Stay with this familiar impression longer without moving through new body areas or sensations.|If you want to change position a little, you can choose to. Stillness is entirely welcome too.|You have the right not to feel pleasure or seek it deliberately. Neutral comfort can be enough.|Let yourself remain in your own rhythm. You need not feel attractive or meet an ideal.|If inward attention becomes uncomfortable, tell me and we can return to ordinary external space.|I continue gently accompanying you without asking you to intensify sensations or do anything new.|Keep a little more time with the chosen comfort, if available, or simply rest.|Let the experience belong to you. You need not share details or explain it.|Keep the freedom to inhabit your body on your terms, even if nothing has changed.",
        "Is it comfortable to continue with this sensation, or would ordinary external support be better?",
        "Gradually return to the room and body position. Move gently only if you wish; there is no need for a sudden change.",
        "Was it comfortable to remain with your chosen sensation, and what, if anything, changed in how your body feels?"
      ],
      [
        "¿Cómo te sientes ahora: hay algo en tu cuerpo o alrededor que resulte un poco cómodo?",
        "Valoro la libertad de sentirte vivo sin tener que verte ni sentirte de cierta manera. La presencia sensorial empieza con calor cotidiano, suavidad y derecho a elegir.",
        "Te acompañaré a permanecer con una sensación cómoda o neutra. No habrá instrucciones sexualizadas, contacto ni movimiento obligatorio. Si el foco corporal no te apetece, podemos quedarnos con el entorno.",
        "¿Con qué sensación cotidiana te resultaría más agradable o tranquilo permanecer?",
        "Calor|Suavidad de la tela|Apoyo|Referencia externa|Descanso sencillo",
        "Acomódate como de verdad te resulte cómodo, sin intentar verte de una manera determinada.|Elegimos: {focus}. Permaneceremos con ello sin buscar algo más intenso o distinto.|Puedes mantener los ojos abiertos. Deja la respiración natural sin adaptarla a mi ritmo.|Si la sensación está disponible, deja que siga tal como es. No necesitas tocarte ni intensificarla.|Su cualidad puede ser cotidiana: suavidad, calor o apoyo. No necesitas inventar una descripción bonita.|Permanece más tiempo con esta impresión familiar sin pasar a nuevas zonas o sensaciones.|Si deseas cambiar un poco de postura, puedes elegirlo. La quietud también es totalmente válida.|Tienes derecho a no sentir placer ni buscarlo deliberadamente. La comodidad neutra puede bastar.|Permítete permanecer en tu ritmo. No tienes que sentirte atractivo ni corresponder a un ideal.|Si la atención interior incomoda, dímelo y podemos volver al espacio externo habitual.|Sigo acompañándote suavemente sin pedirte intensificar sensaciones ni hacer nada nuevo.|Conserva un poco más de tiempo con la comodidad elegida, si está disponible, o simplemente descansa.|Deja que la experiencia sea tuya. No tienes que compartir detalles ni explicarla.|Conserva la libertad de habitar tu cuerpo a tu manera, aunque nada haya cambiado.",
        "¿Te resulta cómodo continuar con esta sensación, o sería mejor un apoyo externo habitual?",
        "Vuelve poco a poco a la habitación y a tu postura. Muévete suavemente solo si quieres; no hace falta un cambio brusco.",
        "¿Fue cómodo permanecer con la sensación elegida y qué cambió, si algo, en cómo sientes el cuerpo?"
      ]
    ]
  ],
  [
    "cleopatra",
    600,
    [
      "support",
      "breath",
      "space",
      "rest"
    ],
    "Quiet authority, measured and precise; inner center as metaphor, no breath control or supernatural claims.",
    [
      [
        "Как вы сейчас себя ощущаете — есть ли место для спокойствия или больше требуется удерживать себя?",
        "Для меня внутренняя сила — это не напряжение и не власть над своими ощущениями. Она связана с правом выбирать, как оставаться в собственном центре, без необходимости что-либо доказывать.",
        "Я проведу медитацию спокойного центра: сначала устроимся и выберем один доступный ориентир, затем будем оставаться с ним в естественном ритме. Дыхание менять не нужно, а слово «центр» можно понимать просто как метафору.",
        "Что сейчас помогло бы почувствовать устойчивое спокойное присутствие без усилия?",
        "Устойчивая опора|Естественное дыхание|Пространство вокруг|Просто отдохнуть",
        "Устройтесь удобно, сохраняя свободу менять положение, открывать глаза или остановить практику.|Выбрали: {focus}. Останемся с этим ориентиром, не требуя от него особой силы или глубины.|Дыхание происходит само. Если вы не выбирали дыхание как ориентир, его не нужно отслеживать.|Если близко слово «центр», пусть оно обозначает ваше спокойное присутствие здесь, а не особую точку или энергию.|Позвольте выбранному ориентиру оставаться доступным без дополнительного усилия. Ничего не нужно усиливать.|Вам не нужно принимать царственную позу, выглядеть уверенно или вызывать чувство власти над собой.|Право выбирать уже принадлежит вам. Оно сохраняется даже тогда, когда вы не предпринимаете никаких действий.|Побудьте с этим правом в привычном пространстве. Если ощущение совсем нейтрально, оно тоже подходит.|Может быть, есть немного устойчивости без усилия. Не нужно проверять её или искать подтверждение.|Если ощущается напряжение, не пытайтесь преодолеть его с помощью дыхания или воли.|Я буду продолжать сопровождение мягким размеренным голосом. Нового объекта внимания или задания не будет.|Пусть возможность оставаться собой постепенно станет знакомой, в том состоянии, которое сейчас доступно.|Не требуется вызывать уверенность или переживать особую энергию. Можно просто отдыхать.|Сохраните спокойную свободу выбора, когда мы постепенно вернёмся к обычному ритму.",
        "Достаточно ли вам удобства с выбранным ориентиром, чтобы продолжить без усилия?",
        "Постепенно заметьте обычное пространство и опору. Если хочется, измените положение; не нужно резко переходить к активности.",
        "Изменилось ли ощущение внутреннего равновесия, устойчивости или свободы выбора?"
      ],
      [
        "How do you feel now: is there room for calm, or does it feel like you must hold yourself together?",
        "For me, inner strength is not tension or control over sensation. It is the right to choose how to remain in your own center without needing to prove anything.",
        "I will guide a calm-center meditation: first settle and choose one available anchor, then remain with it in a natural rhythm. Breathing need not change, and center is simply an optional metaphor.",
        "What would help you feel a steady, calm presence without effort?",
        "Stable support|Natural breathing|Space around you|Simply rest",
        "Settle comfortably, keeping the freedom to change position, open your eyes, or stop.|We chose: {focus}. Stay with this anchor without requiring special strength or depth.|Breathing happens by itself. If breathing was not your chosen anchor, you need not follow it.|If the word center suits you, let it describe your calm presence here, not a special point or energy.|Allow your chosen anchor to remain available without extra effort. Nothing needs intensifying.|You need not take a regal posture, look confident, or produce a feeling of control.|The right to choose already belongs to you. It remains even when you take no action.|Stay with that right in ordinary space. An entirely neutral feeling is welcome too.|Perhaps some steadiness is available without effort. There is no need to test or confirm it.|If tension is present, do not try to overcome it through breathing or willpower.|I will continue guiding you in a soft measured voice. There will be no new object or assignment.|Let the possibility of being yourself become familiar in whatever state is available now.|No confidence or special energy is required. You can simply rest.|Keep your quiet freedom of choice as we gradually return to an ordinary rhythm.",
        "Is your chosen anchor comfortable enough to continue without effort?",
        "Gradually notice ordinary space and support. Change position if you wish; there is no need to shift abruptly into activity.",
        "What, if anything, changed in your sense of inner balance, steadiness, or freedom of choice?"
      ],
      [
        "¿Cómo te sientes ahora: hay espacio para la calma o parece que tienes que sostenerte?",
        "Para mí, la fuerza interior no es tensión ni control de las sensaciones. Es el derecho a elegir cómo permanecer en tu centro sin demostrar nada.",
        "Te guiaré en una meditación del centro tranquilo: primero te acomodas y eliges un apoyo disponible, luego permanecemos con él a un ritmo natural. No hay que cambiar la respiración; centro es una metáfora opcional.",
        "¿Qué te ayudaría a sentir una presencia estable y tranquila sin esfuerzo?",
        "Apoyo estable|Respiración natural|Espacio alrededor|Descansar sin más",
        "Acomódate conservando la libertad de cambiar de postura, abrir los ojos o parar.|Elegimos: {focus}. Permanece con esa referencia sin exigir fuerza ni profundidad especiales.|La respiración sucede sola. Si no la elegiste como referencia, no necesitas seguirla.|Si te sirve la palabra centro, que describa tu presencia tranquila aquí, no un punto o energía especial.|Deja que el apoyo elegido siga disponible sin esfuerzo adicional. Nada necesita intensificarse.|No tienes que adoptar una postura regia, parecer seguro ni producir sensación de control.|El derecho a elegir ya te pertenece. Sigue contigo incluso cuando no actúas.|Permanece con ese derecho en el espacio cotidiano. Una sensación totalmente neutra también es válida.|Tal vez haya algo de estabilidad sin esfuerzo. No necesitas comprobarla ni confirmarla.|Si hay tensión, no intentes vencerla mediante respiración o fuerza de voluntad.|Seguiré guiándote con voz suave y medida. No habrá otra referencia ni otra tarea.|Deja que la posibilidad de ser tú se vuelva familiar en el estado disponible ahora.|No se exige confianza ni energía especial. Puedes simplemente descansar.|Conserva tu libertad tranquila de elegir mientras volvemos poco a poco al ritmo cotidiano.",
        "¿La referencia elegida resulta suficientemente cómoda para continuar sin esfuerzo?",
        "Nota poco a poco el espacio habitual y el apoyo. Cambia de postura si quieres; no hace falta pasar bruscamente a la actividad.",
        "¿Qué cambió, si algo, en tu sensación de equilibrio interior, estabilidad o libertad de elegir?"
      ]
    ]
  ],
  [
    "dion",
    720,
    [],
    "Warm, earthy, steady, attentive to verified areas; no active contraction, forced body scan or body judgment.",
    [
      [
        "Как сейчас ощущается ваше тело в целом — настолько, насколько удобно об этом говорить?",
        "Для меня телесная свобода начинается с реального контакта с собой, а не с требования расслабить всё тело. Лучше сначала услышать, где уже есть опора, и только затем вместе выбрать то, чему можно дать отдых.",
        "Мы по одному обсудим зоны большего и меньшего напряжения, доступную опору и ваш выбор. После отдельного согласия на выбранные области я буду медленно сопровождать их пассивный отдых, без силового напряжения, растяжки или изменения дыхания.",
        "В каких частях тела вы сейчас чувствуете наибольшее напряжение?",
        "",
        "Устройтесь удобно, не заставляя тело двигаться и не стараясь менять дыхание. Мы будем работать только в пределах согласованного выбора.|{verifiedSupport}|Если удобно, останьтесь с доступной опорой. Не нужно сканировать всё тело или искать скрытые ощущения.|{verifiedTarget}|Позвольте выбранной области или областям просто немного отдохнуть, если это комфортно. Не нужно добиваться полного расслабления.|Если напряжение остаётся, не пытайтесь преодолевать его. Можно дать телу время, не меняя выбранную область.|Побудем с тем, что уже доступно: опорой и выбранным отдыхом. Не добавляем движения или новых частей тела.|Дыхание пусть идёт естественным ритмом. Не нужно специально направлять его в какую-либо область.|Если появляется небольшая свобода или удобство, позвольте им быть, не стараясь распространить это на всё тело.|Если ничего не меняется, мы не будем усиливать воздействие или искать другое место. Отдых остаётся возможным.|Я продолжаю сопровождать вас спокойно. При дискомфорте можно остановиться или сказать, что нужен другой фокус.|Останемся ещё немного именно в согласованном отдыхе, без новых упражнений, напряжения или проверки результата.|{verifiedIntegration}|Пусть тело постепенно возвращается к обычному присутствию, сохраняя доступный комфорт, если он есть.",
        "Удобно ли вам продолжать именно с выбранными областями или нужен простой отдых?",
        "Постепенно вернитесь к обычному ощущению опоры и комнаты. Можно изменить положение только по желанию, без растяжки или резкого движения.",
        "Как сейчас ощущаются выбранные области по сравнению с началом?"
      ],
      [
        "How does your body feel overall right now, as far as it is comfortable to describe?",
        "For me, bodily freedom begins with real contact with yourself, not a demand to relax your whole body. First hear where support is available, then choose together what can rest.",
        "We will discuss stronger and lesser tension, available support, and your choice one question at a time. After separate consent to the chosen areas, I will slowly guide passive rest, without force, stretching, or changing breathing.",
        "Which parts of your body feel most tense right now?",
        "",
        "Settle comfortably without making the body move or trying to change breathing. We will stay within what we agreed together.|{verifiedSupport}|If comfortable, stay with available support. No whole-body scan or search for hidden sensations is needed.|{verifiedTarget}|Allow the selected area or areas to rest a little if comfortable. There is no need for complete relaxation.|If tension remains, do not try to overcome it. Give the body time without changing the selected area.|Stay with what is available: support and the chosen rest. We will not add movement or other body areas.|Let breathing keep its natural rhythm. You need not direct it deliberately into any area.|If a little ease becomes available, let it be without trying to spread it through the whole body.|If nothing changes, we will not intensify the practice or seek another place. Rest is still possible.|I continue accompanying you calmly. If uncomfortable, stop or say that you need a different focus.|Stay a little longer in this agreed rest, without new exercises, tension, or testing results.|{verifiedIntegration}|Let the body gradually return to ordinary presence, keeping any comfort that is available.",
        "Is it comfortable to continue with the selected areas, or would simple rest be better?",
        "Gradually return to ordinary support and the room. Adjust position only if you wish, without stretching or sudden movement.",
        "How do your selected areas feel now compared with the beginning?"
      ],
      [
        "¿Cómo sientes el cuerpo en general ahora, hasta donde te resulte cómodo contarlo?",
        "Para mí, la libertad corporal empieza con un contacto real contigo, no con exigir relajar todo el cuerpo. Primero escuchamos dónde hay apoyo y luego elegimos juntos qué puede descansar.",
        "Hablaremos, una pregunta cada vez, de mayor y menor tensión, apoyo disponible y tu elección. Tras el consentimiento específico para las zonas elegidas, te guiaré lentamente en el descanso pasivo, sin fuerza, estiramientos ni cambiar la respiración.",
        "¿En qué partes del cuerpo notas más tensión ahora?",
        "",
        "Acomódate sin obligar al cuerpo a moverse ni intentar cambiar la respiración. Permaneceremos dentro de lo que acordamos.|{verifiedSupport}|Si resulta cómodo, permanece con el apoyo disponible. No hace falta recorrer todo el cuerpo ni buscar sensaciones ocultas.|{verifiedTarget}|Permite que la zona o zonas elegidas descansen un poco si resulta cómodo. No necesitas una relajación completa.|Si sigue la tensión, no intentes vencerla. Dale tiempo al cuerpo sin cambiar la zona elegida.|Permanece con lo disponible: apoyo y descanso elegido. No añadiremos movimiento ni nuevas zonas.|Deja que la respiración conserve su ritmo natural. No necesitas dirigirla a ninguna zona.|Si aparece algo de soltura, déjala estar sin intentar extenderla a todo el cuerpo.|Si nada cambia, no intensificaremos la práctica ni buscaremos otro lugar. Descansar sigue siendo posible.|Sigo acompañándote con calma. Si algo incomoda, para o dime que necesitas cambiar el foco.|Permanece un poco más en este descanso acordado, sin ejercicios nuevos, tensión ni comprobar resultados.|{verifiedIntegration}|Deja que el cuerpo vuelva poco a poco a la presencia habitual, conservando la comodidad disponible.",
        "¿Te resulta cómodo continuar con las zonas elegidas o sería mejor un descanso sencillo?",
        "Vuelve poco a poco al apoyo habitual y a la habitación. Cambia de postura solo si quieres, sin estirar ni hacer movimientos bruscos.",
        "¿Cómo sientes ahora las zonas elegidas en comparación con el comienzo?"
      ]
    ]
  ],
  [
    "diana",
    600,
    [
      "forest",
      "meadow",
      "shore",
      "real",
      "rest"
    ],
    "Fresh, tender and independent; gentle nature immersion in one place, no forced happiness or excitement.",
    [
      [
        "Как вы себя сейчас чувствуете, если дать себе немного времени без спешки?",
        "Мне близка естественность — возможность быть внимательным и нежным к себе без обязанности радоваться. Иногда простота одного места помогает ощутить свободу от требований.",
        "Предлагаю выбрать один природный образ, если вам это близко, или остаться в реальном пространстве. Я буду вести вас спокойно, не меняя пейзаж и не требуя особых открытий или ярких ощущений.",
        "Где вам сейчас хотелось бы побыть, если воображение вообще подходит?",
        "Лес|Луг|Берег|Реальное окружение без воображения|Просто отдохнуть",
        "Устройтесь так, как удобно вам, оставляя глаза открытыми или закрытыми по желанию.|Выбрали: {focus}. {scene} Не нужно придумывать подробности или создавать идеальную картину.|Пусть у этого места будет простое пространство, в котором не нужно никуда идти. Достаточно присутствия.|Если выбран образ, возможно, в нём есть мягкий свет или ощущение воздуха. В реальном пространстве достаточно обычного контакта.|Останемся с тем, что уже доступно. Не нужно добавлять новые растения, звуки или менять пейзаж.|Дыхание идёт самостоятельно. Можно побыть в своём ритме, не стараясь сделать его каким-то особым.|Если приятно, ощущайте доступную опору так, словно у вас есть место для отдыха. Ничего не нужно усиливать.|Можно быть здесь с любым настроением. Свобода не требует немедленно чувствовать радость.|Пусть любопытство будет совсем тихим и необязательным. Не нужно открывать или исследовать что-либо ещё.|Я буду мягко вести вас в этом же пространстве, без перехода к другому месту или задания.|Если образ перестаёт быть удобным, можно вернуться к комнате. Это тоже естественный способ отдыхать.|Оставьте себе ещё немного времени, когда не требуется соответствовать чьим-либо ожиданиям или быть особенным.|Побудем с простым ощущением того, что можно существовать в своём ритме. Любое изменение или его отсутствие допустимо.|Сохраним эту естественность на переходе обратно, не торопясь завершить приятное мгновение.",
        "Комфортно ли вам оставаться в выбранном месте или лучше вернуться к реальному окружению?",
        "Постепенно отпустите образ, если он был. Заметьте реальную комнату, опору и возможность мягко изменить положение по желанию.",
        "Как сейчас ощущаются естественность, свобода или спокойствие, если сравнить с началом?"
      ],
      [
        "How are you feeling now, if you give yourself a little unhurried time?",
        "I value naturalness: being attentive and tender with yourself without having to feel happy. Sometimes the simplicity of one place allows freedom from demands.",
        "I suggest choosing one nature image if welcome, or staying with real space. I will guide you calmly without changing scenery or requiring discoveries or bright sensations.",
        "Where would you like to stay for now, if imagery suits you at all?",
        "Forest|Meadow|Shore|Real surroundings without imagery|Simply rest",
        "Settle in whatever way feels comfortable, with eyes open or closed as you choose.|We chose: {focus}. {scene} No need to invent details or create a perfect picture.|Let this place be a simple space where you need not go anywhere. Being present is enough.|If you chose imagery, gentle light or a sense of air may be present. In real space, ordinary contact is enough.|Stay with what is already available. No need to add plants, sounds, or a new landscape.|Breathing happens by itself. Stay in your own rhythm without trying to make it special.|If welcome, notice available support, as though you have a place to rest. Nothing needs intensifying.|You can be here with any mood. Freedom does not require immediate joy.|Let curiosity be very quiet and optional. Nothing else needs discovering or exploring.|I will keep guiding you gently in this same space, without another place or task.|If the image stops feeling comfortable, you may return to the room. That is also a natural way to rest.|Keep a little more time when you need not meet anyone's expectations or be special.|Stay with the simple possibility of existing in your own rhythm. Change or no change are both welcome.|Keep that naturalness as we return, without rushing to end a pleasant moment.",
        "Is it comfortable to remain in your chosen place, or would real surroundings be better?",
        "Gradually let go of the image if you used one. Notice the room, support, and freedom to gently change your position if you wish.",
        "How do naturalness, freedom, or calm feel now compared with the beginning?"
      ],
      [
        "¿Cómo te sientes ahora, si te das un poco de tiempo sin prisa?",
        "Valoro la naturalidad: prestar atención y ternura hacia ti sin tener que sentir alegría. A veces la sencillez de un lugar permite sentir libertad frente a las exigencias.",
        "Te propongo elegir una imagen natural, si te apetece, o permanecer en el espacio real. Te guiaré con calma sin cambiar de paisaje ni exigir descubrimientos o sensaciones intensas.",
        "¿Dónde te gustaría permanecer por ahora, si las imágenes te resultan agradables?",
        "Bosque|Pradera|Orilla|Entorno real sin imaginar|Descansar sin más",
        "Acomódate como te resulte cómodo, con los ojos abiertos o cerrados a tu elección.|Elegimos: {focus}. {scene} No necesitas inventar detalles ni crear una imagen perfecta.|Deja que este lugar sea un espacio sencillo donde no tengas que ir a ninguna parte. Basta estar presente.|Si elegiste una imagen, tal vez haya luz suave o sensación de aire. En el espacio real basta el contacto habitual.|Permanece con lo que ya está disponible. No necesitas añadir plantas, sonidos ni otro paisaje.|La respiración sucede sola. Puedes estar a tu ritmo sin intentar hacerlo especial.|Si te apetece, nota el apoyo disponible como si tuvieras un lugar para descansar. Nada necesita intensificarse.|Puedes estar aquí con cualquier estado de ánimo. La libertad no exige alegría inmediata.|Deja que la curiosidad sea muy tranquila y opcional. No hay nada más que descubrir o explorar.|Seguiré guiándote suavemente en este mismo espacio, sin pasar a otro lugar ni otra tarea.|Si la imagen deja de ser cómoda, puedes volver a la habitación. También es una forma natural de descansar.|Conserva algo más de tiempo en el que no tengas que cumplir expectativas ni ser especial.|Permanece con la posibilidad sencilla de existir a tu ritmo. Cualquier cambio o su ausencia son válidos.|Conserva esa naturalidad al volver, sin apresurarte a terminar un momento agradable.",
        "¿Te resulta cómodo permanecer en el lugar elegido o sería mejor volver al entorno real?",
        "Deja ir poco a poco la imagen, si la hubo. Nota la habitación real, el apoyo y la libertad de cambiar suavemente la postura si quieres.",
        "¿Cómo sientes ahora la naturalidad, libertad o calma en comparación con el comienzo?"
      ]
    ]
  ]
];
const sceneGuidance={
  "genie": {
    "garden": [
      [
        "Если сад приятен, пусть в нём будет мягкий свет на листьях. Останемся с этим одним впечатлением.",
        "Пусть тот же свет на листьях остаётся доступным. Не нужно добавлять ароматы, звуки или новые детали.",
        "Побудем в том же саду ещё немного. Этому простому впечатлению можно дать время раскрыться без усилия."
      ],
      [
        "If the garden feels welcome, let there be soft light on leaves. Stay with that single impression.",
        "Let the same light on leaves remain available. No need to add scents, sounds, or other details.",
        "Stay a little longer in this same garden. Give the simple impression time to unfold without effort."
      ],
      [
        "Si el jardín resulta agradable, deja que haya luz suave sobre las hojas. Permanece con esa impresión.",
        "Deja que siga esa misma luz sobre las hojas. No añadas olores, sonidos u otros detalles.",
        "Quédate un poco más en ese jardín. Dale tiempo a esa impresión sencilla para desplegarse sin esfuerzo."
      ]
    ],
    "shore": [
      [
        "Если берег приятен, можно представить мягкую линию горизонта, не придумывая движение воды.",
        "Останемся с той же спокойной далью. Ничего нового в этом месте добавлять не требуется.",
        "Пусть ощущение пространства у этого берега останется с вами ещё немного, в собственном ритме."
      ],
      [
        "If the shore feels welcome, imagine a gentle horizon without needing to picture moving water.",
        "Stay with the same quiet distance. Nothing new needs adding to this place.",
        "Let this sense of space by the shore stay a little longer, at its own pace."
      ],
      [
        "Si la orilla resulta agradable, imagina un horizonte suave sin tener que imaginar el agua en movimiento.",
        "Permanece con esa misma distancia tranquila. No necesitas añadir nada a este lugar.",
        "Que esa sensación de espacio junto a la orilla permanezca un poco más, a su ritmo."
      ]
    ],
    "room": [
      [
        "Если выбранная комната приятна, представьте мягкий рассеянный свет. Не нужно достраивать весь интерьер.",
        "Побудем с этим же мягким светом, не добавляя новых предметов, фактур или звуков.",
        "Пусть это простое впечатление останется в той же комнате и раскрывается столько, сколько удобно."
      ],
      [
        "If the chosen room feels welcome, picture soft diffuse light without inventing the entire interior.",
        "Stay with this same soft light without adding objects, textures, or sounds.",
        "Let this simple impression remain in the same room and unfold for as long as comfortable."
      ],
      [
        "Si la habitación elegida resulta agradable, imagina una luz suave y difusa sin inventar todo el interior.",
        "Permanece con esa misma luz suave sin añadir objetos, texturas o sonidos.",
        "Deja que esta impresión sencilla permanezca en la misma habitación y se despliegue mientras resulte cómodo."
      ]
    ]
  },
  "diana": {
    "forest": [
      [
        "Если лес приятен, пусть в нём будет немного мягкого света среди деревьев. Одного впечатления достаточно.",
        "Останемся с тем же светом в лесу, без прогулки и поиска новых растений или звуков.",
        "Пусть именно это место остаётся доступным ещё немного. Можно просто побыть здесь, без открытий и задач."
      ],
      [
        "If the forest feels welcome, let there be a little gentle light among trees. One impression is enough.",
        "Stay with the same forest light without walking or seeking plants or sounds.",
        "Let this same place remain available a little longer. Simply be here without discoveries or tasks."
      ],
      [
        "Si el bosque resulta agradable, deja que haya un poco de luz suave entre árboles. Una impresión basta.",
        "Permanece con esa misma luz del bosque sin caminar ni buscar plantas o sonidos.",
        "Deja que este lugar siga disponible un poco más. Puedes estar aquí sin descubrimientos ni tareas."
      ]
    ],
    "meadow": [
      [
        "Если луг приятен, можно просто ощутить открытое пространство. Не нужно представлять каждый цветок.",
        "Останемся на том же лугу, с этим ощущением открытости, без смены места.",
        "Пусть это пространство будет простым и свободным столько, сколько вам удобно."
      ],
      [
        "If the meadow feels welcome, simply notice open space. No need to imagine every flower.",
        "Stay in the same meadow with this sense of openness, without changing places.",
        "Let this space remain simple and free for as long as comfortable."
      ],
      [
        "Si la pradera resulta agradable, percibe el espacio abierto. No necesitas imaginar cada flor.",
        "Permanece en la misma pradera con esa apertura, sin cambiar de lugar.",
        "Deja que ese espacio siga sencillo y libre mientras resulte cómodo."
      ]
    ],
    "shore": [
      [
        "Если берег приятен, можно представить спокойную даль. Подробный пейзаж не требуется.",
        "Останемся с той же открытой далью, без прогулки, смены картинки или новых впечатлений.",
        "Пусть именно этот берег остаётся местом отдыха, в котором не нужно ничего открывать."
      ],
      [
        "If the shore feels welcome, picture quiet distance. No detailed landscape is required.",
        "Stay with the same open distance without walking, changing scenes, or seeking impressions.",
        "Let this same shore remain a resting place with nothing to discover."
      ],
      [
        "Si la orilla resulta agradable, imagina una distancia tranquila. No hace falta un paisaje detallado.",
        "Permanece con esa misma distancia abierta sin caminar, cambiar la escena ni buscar impresiones.",
        "Deja que esta misma orilla sea un lugar de descanso sin nada que descubrir."
      ]
    ]
  }
};
const restPhrases={
  dion:["Можно отдохнуть без необходимости искать или менять ощущения.","You can rest without needing to find or change sensations.","Puedes descansar sin buscar ni cambiar sensaciones."],
  "mira": [
    "Вам не нужно заслуживать этот отдых. Пусть возможность немного побыть с собой остаётся доступной.",
    "You need not earn this rest. Let the possibility of being with yourself remain available.",
    "No tienes que ganarte este descanso. Conserva la posibilidad de estar contigo."
  ],
  "max": [
    "Отдых не отменяет вашу силу. Сейчас не требуется предпринимать следующее действие.",
    "Rest does not cancel your strength. No next action is needed now.",
    "Descansar no borra tu fuerza. Ahora no hace falta actuar."
  ],
  "harry": [
    "Эти минуты свободны от заданий и оценок. Даже лёгкости не нужно достигать.",
    "These moments are free from tasks and grades. Even lightness need not be achieved.",
    "Estos instantes están libres de tareas y notas. Ni siquiera tienes que alcanzar ligereza."
  ],
  "genie": [
    "Мгновение имеет ценность и без особенного удовольствия. Пусть оно раскрывается в своём ритме.",
    "A moment has value even without special enjoyment. Let it unfold at its own pace.",
    "Un momento tiene valor sin un disfrute especial. Deja que se despliegue a su ritmo."
  ],
  "alex": [
    "Это время не принадлежит планированию. Ничего не требуется решать прямо сейчас.",
    "This time belongs to no plan. Nothing needs deciding right now.",
    "Este tiempo no pertenece a ningún plan. No necesitas decidir nada ahora."
  ],
  "sofia": [
    "Эти минуты уже принадлежат вам. Не нужно оправдывать право на отдых.",
    "These moments already belong to you. You need not justify your right to rest.",
    "Estos instantes ya te pertenecen. No necesitas justificar tu derecho a descansar."
  ],
  "merlin": [
    "Можно просто присутствовать, не выбирая объект для созерцания и не стремясь остановить мысли.",
    "Simply be present without choosing an object to contemplate or trying to stop thoughts.",
    "Puedes estar presente sin elegir un objeto de contemplación ni intentar detener pensamientos."
  ],
  "caesar": [
    "Решение отдохнуть тоже выражает вашу свободу выбора. Не нужно руководить самим отдыхом.",
    "Choosing rest also expresses your autonomy. No need to manage the resting process.",
    "Elegir descansar también expresa tu autonomía. No necesitas dirigir el descanso."
  ],
  "carmen": [
    "Вы вправе отдыхать без необходимости замечать или усиливать телесные ощущения, на своих условиях.",
    "You may rest on your own terms without needing to notice or intensify body sensations.",
    "Puedes descansar a tu manera sin notar ni intensificar sensaciones corporales."
  ],
  "cleopatra": [
    "Свобода выбора остаётся с вами, даже если сейчас вы ничего не меняете.",
    "Your freedom of choice remains even when you change nothing.",
    "Tu libertad de elección permanece aunque no cambies nada."
  ],
  "diana": [
    "Можно просто быть собой, не искать красоту и не требовать от себя радости.",
    "You can simply be yourself without seeking beauty or demanding joy.",
    "Puedes ser tú sin buscar belleza ni exigirte alegría."
  ]
};
const neutralNarration=[
  [
    "Устройтесь настолько удобно, насколько сейчас получается. Можно оставить глаза открытыми и ничего специально не менять в положении.",
    "{personal}",
    "Позвольте голосу спокойно сопровождать эти минуты. Не нужно искать особенное ощущение или выбирать новый предмет внимания.",
    "Дыхание может идти самостоятельно, без необходимости прислушиваться к нему, ускорять или замедлять его.",
    "Можно оставаться таким, как сейчас, даже если напряжение или усталость пока не изменились. Никакой результат не требуется.",
    "{selected}",
    "Побудем ещё немного в обычном присутствии, без необходимости придумывать образ или наблюдать за собой особым способом.",
    "Если хочется изменить положение или остановиться, право выбирать остаётся у вас. Не требуется терпеть неудобство.",
    "Можно оставить мысли незавершёнными, не отвечая на них сейчас. Они не обязаны исчезать для того, чтобы отдых был возможен.",
    "{personal}",
    "Я продолжу спокойно сопровождать вас в том же простом отдыхе, не предлагая нового упражнения или задачи на внимание.",
    "Пусть эти минуты проходят в доступном вам ритме. Не нужно превращать отдых в попытку достигнуть какого-то состояния.",
    "Даже если состояние не изменилось, вы можете оставить себе время без оценки и обязательного результата.",
    "Постепенно приблизимся к завершению, сохраняя возможность не спешить и не предпринимать ничего лишнего."
  ],
  [
    "Settle as comfortably as is available right now. You may keep your eyes open without deliberately changing your position.",
    "{personal}",
    "Let the voice accompany these moments calmly. No need to find a special sensation or choose another object of attention.",
    "Breathing can happen by itself without needing to follow it, speed it up, or slow it down.",
    "You can remain as you are even if tension or tiredness has not changed. There is no required result.",
    "{selected}",
    "Remain a little longer in ordinary presence, without needing to invent an image or observe yourself in a particular way.",
    "If you want to adjust your position or stop, the choice remains yours. You need not tolerate discomfort.",
    "You may leave thoughts unfinished without answering them now. They need not disappear for rest to be possible.",
    "{personal}",
    "I will continue guiding you calmly in this same simple rest without proposing a new exercise or attention task.",
    "Let these moments pass at your available pace. Rest need not become an attempt to produce a state.",
    "Even if nothing changes, keep a little time without evaluation or a required outcome.",
    "We will gradually approach the end, keeping the freedom not to hurry or do anything extra."
  ],
  [
    "Acomódate tanto como te resulte posible ahora. Puedes mantener los ojos abiertos sin cambiar a propósito de postura.",
    "{personal}",
    "Deja que la voz acompañe estos instantes con calma. No necesitas buscar una sensación especial ni otro objeto de atención.",
    "La respiración puede suceder sola, sin necesidad de seguirla, acelerarla o ralentizarla.",
    "Puedes permanecer tal como estás, aunque la tensión o el cansancio no hayan cambiado. No se exige ningún resultado.",
    "{selected}",
    "Permanece un poco más en la presencia cotidiana sin inventar una imagen ni observarte de una manera especial.",
    "Si quieres cambiar de postura o parar, la elección sigue siendo tuya. No necesitas soportar incomodidad.",
    "Puedes dejar pensamientos sin terminar sin responder ahora. No necesitan desaparecer para poder descansar.",
    "{personal}",
    "Seguiré acompañándote con calma en este mismo descanso, sin proponerte otro ejercicio ni tarea de atención.",
    "Deja que estos instantes pasen al ritmo disponible. Descansar no tiene que convertirse en un intento de lograr un estado.",
    "Aunque nada cambie, conserva un tiempo sin evaluación ni resultado obligatorio.",
    "Nos acercaremos poco a poco al final, conservando la libertad de no apresurarte ni hacer nada adicional."
  ]
];
// A deliberate rest choice never gets the longer imagery or scanning track.
// Both the entry and the return leave space for real replies within 300 seconds.
const briefRest=[
 'Дайте себе немного времени устроиться так, как вам сейчас хочется.|Глаза можно оставить открытыми. Пусть дыхание идёт своим чередом.|Я буду говорить негромко, а между словами оставлю немного тишины.|Можно ничего специально не делать. Это время принадлежит вам.|{personal}|Если захочется переменить положение, можно сделать это в любой момент.|Даже если рядом есть звуки, их можно оставить как есть.|Сейчас я помолчу ещё немного и снова заговорю.|Я здесь. Можно по-прежнему отдыхать так, как получается.|Дадим этим последним мгновениям пройти без спешки, в вашем ритме.',
 'Take a little time to settle however you like.|You can keep your eyes open. Let breathing be natural.|I’ll speak softly and leave quiet between my words.|There’s nothing special to do. This time belongs to you.|{personal}|If you want to change position, do so whenever you like.|Sounds around you can stay just as they are.|I’ll be quiet for a moment and then speak again.|I’m here. You can keep resting in your own way.|Let these last moments pass at your own pace.',
 'Date tiempo para acomodarte como más te apetezca ahora.|Puedes dejar los ojos abiertos. Deja que la respiración siga sola.|Hablaré en voz baja y dejaré silencio entre mis palabras.|No tienes que hacer nada especial. Este tiempo es tuyo.|{personal}|Si quieres cambiar de postura, hazlo cuando te apetezca.|Los sonidos a tu alrededor pueden seguir tal como están.|Guardaré silencio un momento y volveré a hablar.|Estoy aquí. Puedes seguir descansando a tu manera.|Deja pasar estos últimos instantes con calma, a tu ritmo.'
].map(text=>text.split('|'));
const compactDialogue={
 carmen:[['Как вы себя сейчас чувствуете?', 'Что из выбранного ощущения было вам приятно, если что-то было?'],['How are you feeling right now?', 'What, if anything, felt pleasurable about the sensation you chose?'],['¿Cómo te sientes ahora?', '¿Qué te resultó placentero de la sensación elegida, si algo lo fue?']],
 caesar:[['Как вы сейчас себя чувствуете?', 'Как сейчас ощущается необходимость всё контролировать?'],['How do you feel right now?', 'How does the need for control feel now?'],['¿Cómo te sientes ahora?', '¿Cómo sientes ahora la necesidad de controlar?']],
 mira:[['Как вам сейчас?', 'Что изменилось в ощущении опоры, если что-то изменилось?'],['How do you feel right now?', 'What, if anything, feels different about your support?'],['¿Cómo te encuentras ahora?', '¿Qué cambió en tu sensación de apoyo, si algo cambió?']],
 max:[['Как вы себя сейчас чувствуете?', 'Как сейчас ощущается желание действовать?'],['How are you feeling right now?', 'How does the urge to act feel now?'],['¿Cómo te encuentras en este momento?', '¿Cómo sientes ahora las ganas de actuar?']],
 harry:[['Как вам сейчас, в начале этой паузы?', 'Что вы заметили в эти свободные минуты?'],['How does taking a break feel today?', 'What did you notice during this time off?'],['¿Cómo te sienta esta pausa?', '¿Qué notaste durante este rato libre?']],
 genie:[['Как вы себя чувствуете в эту минуту?', 'Каким для вас было это мгновение?'],['How are you feeling in this moment?', 'What was that moment like for you?'],['¿Cómo te sientes en este instante?', '¿Cómo fue ese momento para ti?']],
 alex:[['Как вы сейчас себя чувствуете?', 'Как сейчас ощущается умственная нагрузка?'],['How are you feeling as we begin?', 'How does your mental load feel now?'],['¿Cómo te sientes al empezar?', '¿Cómo sientes ahora la carga mental?']],
 sofia:[['Как вам сейчас в своём пространстве?', 'Что вы заметили в ощущении собственного пространства?'],['How do you feel in your space?', 'What did you notice about your own space?'],['¿Cómo te sientes en tu espacio?', '¿Qué notaste en tu propio espacio?']],
 merlin:[['Как вам в эту минуту?', 'Что вы заметили за время созерцания?'],['How do you feel in this moment?', 'What did you notice as you rested?'],['¿Cómo te sientes en este momento?', '¿Qué notaste mientras descansabas?']]
};
// Carmen's short-practice continuation keeps the pleasure focus; the depth edition is unchanged.
const carmenCompactExpansion={
  "ru": [
    "Будем оставаться с тем, что вам подходит, а не искать правильный результат.",
    "Если удовольствие очень тихое, это тоже полноценное ощущение.",
    "Эта маленькая пауза только для вас.",
    "Позвольте себе замечать приятные качества без усилия.",
    "Не торопитесь. Иногда именно длительность момента помогает полнее его почувствовать.",
    "Если вам нравится то, что вы замечаете, разрешите себе немного побыть с этим.",
    "Удовольствие не обязательно должно расти. Его можно просто принимать.",
    "Можно сменить фокус или остановиться, когда захочется.",
    "Если приятное ощущение доступно, побудьте с ним ещё немного.",
    "Запомните возможность выбирать то, что приносит вам простую радость."
  ],
  "en": [
    "We can stay with what suits you, rather than looking for a correct outcome.",
    "Even very subtle pleasure is a real sensation.",
    "This little pause is just for you.",
    "Let yourself notice pleasant qualities without effort.",
    "Take your time. Sometimes staying with a moment lets you enjoy it more fully.",
    "If you like what you notice, allow yourself to stay with it a little.",
    "Pleasure need not grow stronger. You can simply receive it.",
    "You can change your focus or stop whenever you want.",
    "If your pleasant sensation is available, stay with it a little longer.",
    "Remember the freedom to choose what brings you a little joy."
  ],
  "es": [
    "Podemos quedarnos con lo que te sirve, sin buscar un resultado correcto.",
    "Incluso un placer sutil es una sensación real.",
    "Esta pequeña pausa es solo para ti.",
    "Permítete notar cualidades agradables sin esfuerzo.",
    "Tómate tu tiempo. A veces permanecer en un instante permite disfrutarlo más.",
    "Si te gusta lo que notas, permítete quedarte un poco con ello.",
    "El placer no tiene que crecer. Puedes simplemente recibirlo.",
    "Puedes cambiar el enfoque o parar cuando quieras.",
    "Si la sensación agradable sigue disponible, quédate un poco más.",
    "Recuerda tu libertad de elegir lo que te aporta una pequeña alegría."
  ]
};
// Reuse Carmen's optional cues in both halves of the shorter RU external
// practice. Keep attention outside and leave the verified timing rules intact.
const carmenExternalExpansion={
  "ru": [
    "Можно смотреть на выбранную деталь, не напрягая взгляд." + ' ' + carmenCompactExpansion.ru[0],
    "Пусть звуки и свет вокруг остаются такими, какие есть.",
    "Это время для вас.",
    "Заметьте приятное или нейтральное качество этой детали.",
    "Не нужно оценивать, насколько хорошо получилось." + ' ' + carmenCompactExpansion.ru[4],
    "Можно оставаться в настоящем моменте, не обращая внимание внутрь." + ' ' + carmenCompactExpansion.ru[5],
    "Если хочется, измените положение или остановитесь.",
    "Дайте себе ещё немного времени.",
    "Просто присутствуйте здесь в своём ритме.",
    "Пусть этот момент пройдёт без спешки." + ' ' + carmenCompactExpansion.ru[9]
  ],
  "en": [
    "Let your gaze rest on the selected detail without effort.",
    "Let the sounds and light around you be as they are.",
    "These moments are yours.",
    "Notice that detail's pleasant or neutral quality.",
    "There is no need to assess your progress.",
    "Stay with the real surroundings, without turning inward.",
    "Change position or stop whenever you wish.",
    "Give yourself a little more time.",
    "Remain here at your own pace.",
    "Let this moment pass without hurry."
  ],
  "es": [
    "Deja la mirada en el detalle elegido sin esfuerzo.",
    "Deja que los sonidos y la luz sigan como están.",
    "Estos instantes son tuyos.",
    "Nota la cualidad agradable o neutra de ese detalle.",
    "No hace falta evaluar el resultado.",
    "Quédate con el entorno real, sin mirar hacia dentro.",
    "Cambia de postura o para cuando quieras.",
    "Date un poco más de tiempo.",
    "Permanece aquí a tu ritmo.",
    "Deja pasar este instante sin prisa."
  ]
};
const briefClosing=[
 ['Постепенно возвращайтесь. Почувствуйте опору и заметьте комнату вокруг.','Отметьте напряжение снова на экране или пропустите.','Как вы сейчас?','Что вам подошло или что изменить?', 'Что вы заметили за это время?'],
 ['Come back slowly. Notice your support and the room.','Rate tension again on screen or skip.','How are you now?','What worked or could change?', 'What did you notice during this time?'],
 ['Vuelve despacio. Nota el apoyo y la habitación.','Valora la tensión en pantalla o pasa.','¿Cómo estás ahora?','¿Qué te sirvió o cambiarías?', '¿Qué notaste durante este rato?']
];
function createAttunedDepth(data,compactId,depthId,compact,openingApi,bodyApi){
 const locales=['ru','en','es'];
 const byId=new Map(data.map(([id,duration,ids,tone,translations])=>[id,{duration,ids,tone,translations}]));
 const shared={
  ru:{returnReserve:'Сейчас можно постепенно возвращаться, в своём темпе.',rating:'Если хочется, отметьте на экране напряжение в том же фокусе по шкале от 0 до 10, либо пропустите оценку.',real:'Остаёмся в реальном пространстве без воображаемой сцены.',image:'Если образ по-прежнему приятен, останемся в одном выбранном месте.',focus:'Мы выбрали: ',noFocus:'Просто отдых без дополнительного фокуса.'},
  en:{returnReserve:'You can gradually return at your own pace.',rating:'If you wish, mark tension in the same focus from 0 to 10 on screen, or skip the rating.',real:'We will stay in real space without an imagined scene.',image:'If the image still feels welcome, stay in the one chosen place.',focus:'We chose: ',noFocus:'Simple rest without an additional focus.'},
  es:{returnReserve:'Puedes volver poco a poco, a tu ritmo.',rating:'Si quieres, marca en pantalla la tensión en el mismo foco de 0 a 10 u omite la valoración.',real:'Permanecemos en el espacio real sin una escena imaginada.',image:'Si la imagen sigue siendo agradable, permanezcamos en el lugar elegido.',focus:'Elegimos: ',noFocus:'Descanso sencillo sin un foco adicional.'}
 };
 const scopeKeys=['releaseId','sessionId','attemptId','coachId','locale','revision'];
 // Extra guidance in each half. Extending the practice does not mean
 // inserting one long silence or overriding the selected method.
 const twoStageLines={
  ru:['Дайте себе время заметить опору, не меняя дыхания.','Если хочется, представьте мягкий свет на знакомой поверхности. Можно остаться с реальной опорой.'],
  en:['Take a moment to feel support without changing your breath.','If welcome, picture soft light on a familiar surface, or stay with your real support.'],
  es:['Date tiempo para notar el apoyo sin cambiar la respiración.','Si te apetece, imagina una luz suave sobre una superficie conocida o quédate con el apoyo real.']
 };
 const groundedSecond={ru:'Побудьте с ощущением опоры, без необходимости что-либо представлять.',en:'Stay with the feeling of support, with nothing to imagine.',es:'Quédate con la sensación de apoyo sin tener que imaginar nada.'};
 const freeze=o=>Object.freeze(o);
 const wordCount=s=>(s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length;
 const formatOf=id=>id===depthId?'depth':id===compactId?'express':null;
 function scenario(id,locale,format='depth'){
  const r=byId.get(id),i=locales.indexOf(locale),b=compact.guidedImmersionPractice(id,locale);
  if(!r||i<0||!b||!['depth','express'].includes(format))return null;
  const [state,method,explanation,focusQuestion,labels,script,,returnText,feedback]=r.translations[i];
  const detailed=format==='depth',standardDion=id==='dion'&&!detailed&&!b.requiresBodyAssessment;
  const requiresBodyAssessment=id==='dion'&&!standardDion;
  const choices=freeze(standardDion?[freeze({id:'rest',label:locale==='ru'?'Просто отдых':'Simple rest'})]:r.ids.map((key,j)=>freeze({id:key,label:labels.split('|')[j]})));
  const releaseId=detailed?depthId:compactId;
  const texts=detailed?script.split('|'):b.beats.map(x=>x.text);
  const beats=freeze(texts.map((text,j)=>freeze({id:j+1,phase:detailed?(j<4?'settle':j<6?'self-contact':j<11?'signature-immersion':'integrate'):b.beats[j].phase,text,
    quietAfterMs:detailed?(j<3?2500:j<6?4000:5500):b.beats[j].quietAfterMs,maxQuietAfterMs:detailed?(j<3?4000:8000):b.beats[j].maxQuietAfterMs})));
  const timing=freeze({durationSeconds:detailed?r.duration:compactTiming.durationSeconds,minPracticeSeconds:detailed?(r.duration===720?240:210):compactTiming.minPracticeSeconds,targetPracticeSeconds:detailed?(r.duration===720?330:270):compactTiming.targetPracticeSeconds,closingReserveSeconds:detailed?80:compactTiming.closingReserveSeconds,
    openingTargetSeconds:detailed?(id==='dion'?220:r.duration===720?180:150):compactTiming.openingTargetSeconds,planningWpm:detailed?60:standardDion?72:76,voiceTargetWpm:freeze(detailed?[60,68]:standardDion?[72,78]:[76,84]),pauseTargetsAreEditorial:true});
  const local=shared[locale],brief=!detailed&&compactDialogue[id]?.[i];
  const [back,score,feeling,experience,restFeedbackQuestion]=briefClosing[i];
  const s={...b,id,locale,format,releaseId,status:detailed?b.sourceStatus:b.status,requiresBodyAssessment,tone:standardDion?"Warm, velvety lower-middle resonance; expressive, richly sensory yet nonsexual, slow and unhurried. Leave natural space between phrases; no whisper, flirtation, body scan, imagery or pressure.":!detailed&&id==='carmen'?"Warm, attentive and gently savoring ordinary nonsexual sensory pleasure; no performance, pressure, or required result.":r.tone,choices,currentStateQuestion:brief?brief[0]:state,methodExplanation:detailed?method:b.perspective,
   practiceExplanation:detailed?explanation:'',focusQuestion:requiresBodyAssessment?bodyApi.bodyRelaxInitialQuestion(locale):b.focusLines?b.focusQuestion:focusQuestion,
   timing,beats,checkIn:freeze({afterBeat:Math.floor(beats.length/2),question:sharedMidpoint[locale]}),
   closure:freeze({...(!detailed&&b.focusLines?{restFeedbackQuestion}:{}),returnText:brief?back:returnText,feedbackQuestion:brief?brief[1]:feedback,finalStateQuestion:brief?feeling:closingWords[locale].state,processFeedbackQuestion:brief?experience:closingWords[locale].experience,ratingInvitation:brief?score:local.rating,finishQuestion:deepRestQuestion(locale),privateNumeric:true})};
  return freeze({...s,opening:openingApi.expressOpeningQuestions(s,locale)});
 }
 function scopeMatch(a,b){return !!a&&!!b&&scopeKeys.every(k=>a[k]===b[k]);}
 function resolve(scope,openingRows,bodyRows){
  const format=formatOf(scope?.releaseId);
  if(!format||!openingApi.expressOpeningReady(scope,openingRows))return null;
  const s=scenario(scope.coachId,scope.locale,format);
  if(!s)return null;
  const focus=openingRows[3],local=shared[s.locale];
  let selected=null,plan=null;
  if(s.requiresBodyAssessment){
   plan=bodyApi.resolveBodyRelaxPlan(scope,bodyRows);
   if(!plan||!Array.isArray(bodyRows)||bodyRows[0].sequence<=openingRows[2].sequence||bodyRows.at(-1).sequence>focus.sequence||bodyRows.at(-1).sequence>=openingRows[4].sequence||((focus.outcome==='rest')!==(plan.target.length===1&&plan.target[0]==='rest')))return null;
  }else{
   selected=s.choices.find(c=>c.id===focus.focusId);
   if(!selected||((focus.outcome==='rest')!==(selected.id==='rest')))return null;
  }
  const isImage=s.id==='genie'?['garden','shore','room'].includes(selected?.id):s.id==='diana'?['forest','meadow','shore'].includes(selected?.id):false;
  const substitutions={'{focus}':selected?.label??local.noFocus,'{scene}':isImage?local.image:local.real,'{verifiedSupport}':plan?.blocks[0],'{verifiedTarget}':plan?.blocks[1],'{verifiedIntegration}':plan?.blocks[2]};
  const li=locales.indexOf(s.locale);
  const compactCourse=s.format==='express'&&!!s.focusLines;
  // These approved short scripts do not carry focusLines. Keep their own
  // selected focus and cues, but reuse the established grounding narration
  // in both halves, without borrowing a deeper or unapproved protocol.
  const extendApprovedCompact=s.format==='express'&&s.status==='course'&&
   ['ru','en'].includes(s.locale)&&['carmen','cleopatra'].includes(s.id);

  const focusLine=s.focusLines?.[selected?.id];
  if(compactCourse&&selected?.id!=='rest'&&!focusLine)return null;
  const scene=sceneGuidance[s.id]?.[selected?.id]?.[li];
  const neutral=selected?.id==='rest'||s.id==='harry'&&selected?.id==='room'||['genie','diana'].includes(s.id)&&selected?.id==='real'||s.id==='carmen'&&selected?.id==='external'||s.id==='merlin'&&selected?.id==='support';
  const neutralScript=neutral?(s.format==='depth'?neutralNarration[li]:[...neutralNarration[li].slice(0,8),neutralNarration[li][9],neutralNarration[li][13]]):null;
  const beats=freeze(s.beats.map((beat,i)=>{
   // Preserve the authored Dion ambient-rest arc rather than generic rest narration.
   if(s.id==='dion'&&s.format==='express'&&!s.requiresBodyAssessment&&selected?.id==='rest')return beat;
   if(compactCourse){
    const text=selected.id==='rest'?briefRest[li][i].replace('{personal}',restPhrases[s.id][li]):i===3?focusLine:beat.text;
    const extra=[2,6].indexOf(i);
    const line=extra===1&&(neutral||s.id!=='mira')?groundedSecond[s.locale]:twoStageLines[s.locale][extra];
    // Reuse the author’s longer narration. Focus stays with the already
    // verified choice; simple rest must never switch into imagery.
    const source=[0,2,4,5,6,7,8,9,11,13][i];
    const longer=(s.id==='carmen'&&selected.id==='external'?carmenExternalExpansion[s.locale][i]:s.id==='carmen'&&!neutral?carmenCompactExpansion[s.locale][i]:(neutral?neutralNarration[li]:byId.get(s.id).translations[li][5].split('|'))[source])
      .replaceAll('{focus}',selected.label).replaceAll('{personal}',restPhrases[s.id][li])
      .replaceAll('{selected}',local.focus+selected.label+'. '+local.real)
      .replaceAll('{scene}',isImage?local.image:local.real);
    return freeze({...beat,text:text+(line?' '+line:'')+' '+longer});
   }
   let text=neutral?neutralScript[i]:beat.text;
   if(neutral)text=text.replaceAll('{personal}',restPhrases[s.id][li]).replaceAll('{selected}',local.focus+selected.label+'. '+local.real);
   if(scene){const positions=s.format==='depth'?[1,5,9]:[1,4,7],j=positions.indexOf(i);if(j>=0)text=(j===0?local.focus+selected.label+'. ':'')+scene[j];}
   for(const [token,value] of Object.entries(substitutions))if(text.includes(token)&&value)text=text.replaceAll(token,value);
   if(s.format==='express'&&i===0&&!s.requiresBodyAssessment)text=local.focus+selected.label+'. '+text;
   if(extendApprovedCompact&&(!neutral||(i!==0&&i!==9))){
    const grounding=[0,2,3,4,7,8,10,11,12,13][i];
    text+=' '+neutralNarration[li][grounding];
   }

   return freeze({...beat,text});
  }));
  if(beats.some(b=>/[{}]/.test(b.text)))return null;
  const target=plan?.target?.length?'body:'+plan.target.slice().sort().join(','):selected?.id?'focus:'+selected.id:'general';
  const baseline=openingRows[4];
  if(baseline.outcome==='rated'&&(!validTensionRating(baseline.ratingValue)||!['general',target].includes(baseline.ratingTarget)))return null;
  const timing=neutral&&s.format==='depth'?freeze({...s.timing,minPracticeSeconds:210,targetPracticeSeconds:270}):s.timing;
  const estimateMs=beats.reduce((a,b)=>a+Math.ceil(wordCount(b.text)*60000/timing.planningWpm)+b.quietAfterMs,0);
  const requiredPracticeMs=Math.max(timing.minPracticeSeconds*1000,estimateMs)+(s.format==='express'?15000:0);
  const plannedSlackMs=timing.durationSeconds*1000-timing.openingTargetSeconds*1000-timing.closingReserveSeconds*1000-requiredPracticeMs;
  const recommendedDurationSeconds=Math.max(timing.durationSeconds,Math.ceil((timing.openingTargetSeconds*1000+timing.closingReserveSeconds*1000+requiredPracticeMs+30000)/60000)*60);
  return freeze({...s,timing,beats,selectedFocusId:selected?.id??null,selectedBodyRegions:plan?.target??null,closure:freeze({...s.closure,feedbackQuestion:plan?.feedbackQuestion??(compactCourse&&selected.id==='rest'?s.closure.restFeedbackQuestion:s.closure.feedbackQuestion)}),estimateMs,requiredPracticeMs,plannedSlackMs,recommendedDurationSeconds});
 }
 // Editorial/source projection only. Actual application-owned admission and verified
 // playback evidence are additional requirements; held personas/locales never get cues.
 function budget(plan,remainingMs){
  if(!plan||!Number.isFinite(remainingMs)||remainingMs<0||remainingMs>plan.timing.durationSeconds*1000)return null;
  const neededMs=plan.requiredPracticeMs+plan.timing.closingReserveSeconds*1000;
  return freeze({canStart:remainingMs>=neededMs,neededMs,remainingMs,reason:remainingMs>=neededMs?'fits':'insufficient-unrushed-time'});
 }
 function cue(scope,openingRows,bodyRows,beat,pacer){
  const s=resolve(scope,openingRows,bodyRows);
  if(!s||s.status!=='course'||!['ru','en'].includes(s.locale)||!Number.isInteger(beat)||beat<1||beat>s.beats.length||!scopeMatch(scope,pacer)||
   pacer.authorized!==true||pacer.connected!==true||pacer.paused!==false||pacer.stopped!==false||pacer.interrupted!==false||pacer.checkInPending!==false||
   pacer.lastCompletedBeat!==beat-1||pacer.admittedDurationSeconds!==s.timing.durationSeconds||!Number.isFinite(pacer.remainingMs)||pacer.remainingMs>s.timing.durationSeconds*1000||pacer.remainingMs<=s.timing.closingReserveSeconds*1000)return null;
  if(beat>s.checkIn.afterBeat&&pacer.checkInContinued!==true)return null;
  if(beat===1&&!budget(s,pacer.remainingMs).canStart)return null;
  if(beat>1){const prev=s.beats[beat-2];if(pacer.previousAudioDrained!==true||!Number.isFinite(pacer.previousQuietMs)||pacer.previousQuietMs<prev.quietAfterMs)return null;
   if(pacer.previousQuietMs>prev.maxQuietAfterMs&&(!scopeMatch(scope,pacer.recovery)||pacer.recovery.verified!==true||pacer.recovery.previousBeatId!==beat-1||pacer.recovery.statusDelivered!==true))return null;
  }
  const remaining=s.beats.slice(beat-1).reduce((a,b)=>a+Math.ceil(wordCount(b.text)*60000/s.timing.planningWpm)+b.quietAfterMs,0);
  if(pacer.remainingMs<remaining+s.timing.closingReserveSeconds*1000)return null;
  const b=s.beats[beat-1];
  return freeze({realtimeInput:{text:'[APPLICATION VERIFIED GUIDED PRACTICE — NOT HUMAN SPEECH OR CONSENT] Speak only this authorized fragment in the selected language, softly, without adding a question, next fragment or farewell. '+s.tone+' Aim for '+s.timing.voiceTargetWpm.join('–')+' words per minute. The application provides quiet between phrases. Stop on discomfort or refusal. Do not read this control event. '+b.text},beat,quietAfterMs:b.quietAfterMs,maxQuietAfterMs:b.maxQuietAfterMs});
 }
 function deliveryComplete(scope,openingRows,bodyRows,evidence){
  const s=resolve(scope,openingRows,bodyRows);
  if(!s||!scopeMatch(scope,evidence)||evidence.verified!==true||evidence.stopped!==false||evidence.interrupted!==false||evidence.checkInContinued!==true||evidence.paused!==false||evidence.connected!==true||!Array.isArray(evidence.completedBeatIds)||
   evidence.completedBeatIds.length!==s.beats.length||!evidence.completedBeatIds.every((x,i)=>x===i+1)||evidence.lastAudioDrained!==true||
   ![evidence.actualAudioMs,evidence.actualQuietMs].every(v=>Number.isFinite(v)&&v>=0))return false;
  const plannedQuiet=s.beats.reduce((sum,b)=>sum+b.quietAfterMs,0);
  // Quiet is bounded; long unexpected gaps or disconnected wall time never count.
  return evidence.actualAudioMs+evidence.actualQuietMs<=s.timing.durationSeconds*1000&&evidence.actualQuietMs>=plannedQuiet-s.beats.at(-1).quietAfterMs&&evidence.actualAudioMs>=s.timing.minPracticeSeconds*1000-plannedQuiet&&evidence.actualAudioMs+Math.min(evidence.actualQuietMs,plannedQuiet)>=s.timing.minPracticeSeconds*1000;
 }
 // Source-level closing projection only; immediate stop bypasses normal dialogue.
 // Private rating values never enter model prompts or public conversation notes.
 const sharedMidpoint={ru:'Как вам сейчас? Если удобно, скажите «продолжим». Если хочется закончить, скажите «завершить».',en:'How are you doing? If you feel comfortable, say continue. If you would rather stop here, say finish.',es:'¿Cómo te sientes ahora? Si te resulta cómodo, di continuar. Si prefieres parar aquí, di terminar.'};
 const closingWords={
  ru:{state:'Как вы себя чувствуете сейчас, после практики?',experience:'Что в этой практике вам подошло, а что хотелось бы изменить?'},
  en:{state:'How are you feeling now, after the practice?',experience:'What worked for you in this practice, and what would you change?'},
  es:{state:'¿Cómo te sientes ahora, después de la práctica?',experience:'¿Qué te ha resultado útil de esta práctica y qué te gustaría cambiar?'}
 };
 function ratingTarget(s){
  return s.selectedBodyRegions?.length?'body:'+s.selectedBodyRegions.slice().sort().join(','):s.selectedFocusId?'focus:'+s.selectedFocusId:'general';
 }
 function privateRating(s,row){
  if(row?.outcome!=='rated'||row.source!=='private-ui'||row.finalInput!==true||!validTensionRating(row.ratingValue)||!['general',ratingTarget(s)].includes(row.ratingTarget))return null;
  return {value:row.ratingValue,target:row.ratingTarget};
 }
 function closingStep(scope,openingRows,bodyRows,delivery,rows=[]){
  const s=resolve(scope,openingRows,bodyRows);
  if(!s||!Array.isArray(rows)||rows.length>6||!scopeMatch(scope,delivery)||delivery.verified!==true)return null;
  const complete=deliveryComplete(scope,openingRows,bodyRows,delivery);
  if(!complete&&delivery.incompleteAcknowledged!==true)return null;
  const incomplete=delivery.noTimeToStart===true?{ru:'На полную практику времени мало. Завершим встречу без спешки.',en:'There is too little time for the full practice. Let’s finish gently.',es:'Queda poco tiempo para la práctica completa. Terminemos sin prisa.'}[s.locale]:{ru:'Практика закончилась раньше, чем мы планировали. Опишем только то, что действительно произошло.',en:'The practice ended earlier than planned. We will describe only what actually happened.',es:'La práctica terminó antes de lo previsto. Describiremos solo lo que ocurrió.'}[s.locale];
  const before=privateRating(s,openingRows[4]);
  const steps=[
   {id:'return',kind:'narration',text:(complete?'':incomplete+' ')+s.closure.returnText},
   {id:'post_rating',kind:'private-ui',text:s.closure.ratingInvitation},
   {id:'change_observation',kind:'human',question:s.closure.feedbackQuestion},
   {id:'final_state',kind:'human',question:s.closure.finalStateQuestion},
   {id:'feedback',kind:'human',question:s.closure.processFeedbackQuestion},
   {id:'finish',kind:'human',question:s.closure.finishQuestion}
  ];
  if(!rows.every((r,i)=>{
   if(!scopeMatch(scope,r)||r.verified!==true||r.fieldId!==steps[i].id||!Number.isSafeInteger(r.sequence)||r.sequence<=openingRows[4].sequence||(i>0&&r.sequence<=rows[i-1].sequence))return false;
   if(i===0)return r.source==='player'&&r.audioDrained===true;
   if(i===1){
    if(r.source!=='private-ui'||r.finalInput!==true)return false;
    if(r.outcome==='skipped')return true;
    const after=privateRating(s,r);
    return !!after&&(!before||after.target===before.target);
   }
   return r.source==='human'&&r.finalHumanTurn===true&&(i===5?r.outcome==='accepted'&&r.explicitConsent===true:['answered','skipped'].includes(r.outcome));
  }))return null;
  return rows.length===6?freeze({id:'closed',completePractice:complete}):freeze({...steps[rows.length],completePractice:complete});
 }
 // Existing private self-report UI/report path only. Null is missing, not zero.
 function tensionResult(scope,openingRows,bodyRows,delivery,rows=[]){
  if(rows.length<2||!closingStep(scope,openingRows,bodyRows,delivery,rows))return null;
  const s=resolve(scope,openingRows,bodyRows);
  const b=privateRating(s,openingRows[4]),a=privateRating(s,rows[1]);
  const before=b?.value??null,after=a?.value??null;
  return freeze({before,after,delta:b&&a&&b.target===a.target?tensionChange(before,after):null});
 }

 return {attunedRestScenario:scenario,resolveAttunedRestPlan:resolve,attunedRestBudget:budget,attunedRestBeatCue:cue,attunedRestDeliveryComplete:deliveryComplete,attunedRestClosingStep:closingStep,attunedRestTensionResult:tensionResult};
}
export const {attunedRestScenario,resolveAttunedRestPlan,attunedRestBudget,attunedRestBeatCue,attunedRestDeliveryComplete,attunedRestClosingStep,attunedRestTensionResult}=createAttunedDepth(data,compactRelease,ATTUNED_DEPTH_RELEASE,{guidedImmersionPractice},{expressOpeningQuestions,expressOpeningReady},{bodyRelaxInitialQuestion,resolveBodyRelaxPlan});
