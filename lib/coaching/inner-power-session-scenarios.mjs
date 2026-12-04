// Course-level authored content; not a live admission or database enrollment.
import {INNER_POWER_SESSIONS,INNER_POWER_PHASES} from './inner-power.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
export const INNER_POWER_COACH_MODE='single-fixed'
export const INNER_POWER_COURSE_VERSION='hh-inner-power-course-v2'
const scenarios=[
  {
    "id": "meadow",
    "number": 1,
    "objective": {
      "en": "Find an accessible sense of comfort and permission to rest.",
      "ru": "Найти доступное ощущение комфорта и разрешение на отдых.",
      "es": "Encontrar comodidad accesible y permiso para descansar."
    },
    "continuity": {
      "en": "What would make today's meeting feel comfortable for you?",
      "ru": "Что помогло бы тебе чувствовать себя комфортно на нашей первой встрече?",
      "es": "¿Qué haría cómoda nuestra primera sesión?"
    },
    "offer": {
      "en": "You decide how close to come, whether to sit or simply observe.",
      "ru": "Ты решаешь, где находиться, приблизиться ли, сесть или просто наблюдать.",
      "es": "Tú decides dónde estar, acercarte, sentarte o solo observar."
    },
    "dialogue": {
      "en": [
        "What is the meadow like just now?",
        "Is there any detail you feel comfortable noticing?",
        "What would you choose to do or not do here?"
      ],
      "ru": [
        "Как выглядит луг сейчас?",
        "Есть ли деталь, которую тебе комфортно замечать?",
        "Что тебе хочется здесь делать или не делать?"
      ],
      "es": [
        "¿Cómo es el prado ahora?",
        "¿Hay algún detalle que te resulte cómodo notar?",
        "¿Qué elegirías hacer o no hacer aquí?"
      ]
    },
    "fallback": {
      "en": "If the landscape is uncomfortable, leave it unchanged and return to a neutral detail of the room.",
      "ru": "Если пейзаж неприятен, не меняй его насильно: вернись к нейтральной детали комнаты.",
      "es": "Si el paisaje es incómodo, no lo fuerces: vuelve a un detalle neutro de la habitación."
    },
    "resource": {
      "en": "What tells you that you can rest, even a little?",
      "ru": "По чему ты замечаешь, что можешь хотя бы немного отдохнуть?",
      "es": "¿Qué te indica que puedes descansar, aunque sea un poco?"
    },
    "transfer": {
      "en": "Where in your day could you give yourself that permission?",
      "ru": "В какой момент дня ты мог бы дать себе такое разрешение?",
      "es": "¿En qué momento del día podrías darte ese permiso?"
    },
    "result": {
      "en": "An accessible comfort cue, permission to rest, and one everyday example.",
      "ru": "Признак доступного комфорта, разрешение на отдых и один бытовой пример.",
      "es": "Una señal de comodidad, permiso para descansar y un ejemplo cotidiano."
    }
  },
  {
    "id": "spring",
    "number": 2,
    "objective": {
      "en": "Discover a personal source of restoration without demanding more energy.",
      "ru": "Найти личный источник восстановления без требования немедленно стать энергичнее.",
      "es": "Descubrir una fuente personal de recuperación sin exigir más energía."
    },
    "continuity": {
      "en": "Did any detail of the meadow or its alternative stay useful since we met?",
      "ru": "Осталась ли полезной какая-то деталь луга или другой опоры после нашей встречи?",
      "es": "¿Te sirvió algún detalle del prado o de su alternativa desde la última sesión?"
    },
    "offer": {
      "en": "You can notice the stream at a distance; touching water is unnecessary.",
      "ru": "Можно наблюдать ручей с расстояния; соприкасаться с водой необязательно.",
      "es": "Puedes observar el arroyo a distancia; no necesitas tocar el agua."
    },
    "dialogue": {
      "en": [
        "What is the water doing?",
        "How do you feel watching it?",
        "Is there anything that would make this encounter more comfortable?"
      ],
      "ru": [
        "Как движется вода?",
        "Как тебе наблюдать за ней?",
        "Что могло бы сделать встречу с источником комфортнее?"
      ],
      "es": [
        "¿Qué hace el agua?",
        "¿Cómo te sientes al observarla?",
        "¿Qué haría más cómodo este encuentro?"
      ]
    },
    "fallback": {
      "en": "If water feels threatening or absent, use a neutral external anchor or a list of real restorative activities.",
      "ru": "Если вода тревожит или образ отсутствует, выбери нейтральную внешнюю опору или список реальных восстанавливающих занятий.",
      "es": "Si el agua inquieta o no aparece, usa un apoyo externo neutro o una lista de actividades reparadoras reales."
    },
    "resource": {
      "en": "What quality of restoration, if any, feels available to you?",
      "ru": "Какое качество восстановления, если оно появилось, кажется тебе доступным?",
      "es": "¿Qué cualidad de recuperación, si aparece, sientes disponible?"
    },
    "transfer": {
      "en": "What is one way to rest or replenish yourself that is actually available today?",
      "ru": "Какой способ отдыха или восстановления реально доступен тебе сегодня?",
      "es": "¿Qué forma de descansar o recuperarte está realmente a tu alcance hoy?"
    },
    "result": {
      "en": "A personally chosen restorative activity, realistic time and fallback.",
      "ru": "Выбранный способ восстановления, подходящее время и альтернатива.",
      "es": "Una actividad reparadora elegida, tiempo realista y alternativa."
    }
  },
  {
    "id": "tree",
    "number": 3,
    "objective": {
      "en": "Connect an available bodily anchor with personal stability and support.",
      "ru": "Связать доступную телесную опору с переживанием устойчивости.",
      "es": "Vincular un apoyo corporal accesible con estabilidad personal."
    },
    "continuity": {
      "en": "Which source of recovery, if any, did you try? What did you notice?",
      "ru": "Какой способ восстановления, если хотелось, ты попробовал? Что заметил?",
      "es": "¿Qué forma de recuperación probaste, si quisiste? ¿Qué notaste?"
    },
    "offer": {
      "en": "Let the tree be as it appears; no need to strengthen or repair it.",
      "ru": "Пусть дерево будет таким, каким появилось; не нужно его укреплять или исправлять.",
      "es": "Deja el árbol tal como aparece; no necesitas fortalecerlo ni repararlo."
    },
    "dialogue": {
      "en": [
        "What do you notice about the tree and its surroundings?",
        "What seems to support it, if anything?",
        "What support can you notice under your own feet or seat?"
      ],
      "ru": [
        "Что ты замечаешь в дереве и вокруг него?",
        "Что, если что-то, помогает ему стоять?",
        "Какую опору под своими стопами или сиденьем ты замечаешь?"
      ],
      "es": [
        "¿Qué notas en el árbol y su entorno?",
        "¿Qué parece sostenerlo, si algo?",
        "¿Qué apoyo notas bajo tus pies o asiento?"
      ]
    },
    "fallback": {
      "en": "Do not demand roots, strength or stability; offer an external contact point or stop.",
      "ru": "Не требуй крепких корней и устойчивости; предложи внешнюю точку опоры или остановку.",
      "es": "No exijas raíces ni estabilidad; ofrece un punto de apoyo externo o parar."
    },
    "resource": {
      "en": "Is there a quality of support you would like to remember?",
      "ru": "Есть ли качество опоры, которое тебе хочется запомнить?",
      "es": "¿Hay una cualidad de apoyo que quieras recordar?"
    },
    "transfer": {
      "en": "When might you notice this support before taking a small decision?",
      "ru": "Когда можно заметить эту опору перед небольшим решением?",
      "es": "¿Cuándo podrías notar este apoyo antes de una pequeña decisión?"
    },
    "result": {
      "en": "A bodily or external anchor and an ordinary situation for using it.",
      "ru": "Телесный или внешний ориентир и обычная ситуация применения.",
      "es": "Un apoyo corporal o externo y una situación cotidiana para usarlo."
    }
  },
  {
    "id": "home",
    "number": 4,
    "objective": {
      "en": "Explore personal space and boundaries without pressure or confrontation.",
      "ru": "Исследовать личное пространство и границы без давления и конфронтации.",
      "es": "Explorar espacio personal y límites sin presión ni confrontación."
    },
    "continuity": {
      "en": "What helped you feel supported during the last week or since our last meeting?",
      "ru": "Что помогало тебе ощущать опору после прошлой встречи?",
      "es": "¿Qué te ayudó a sentir apoyo desde nuestra última sesión?"
    },
    "offer": {
      "en": "You decide whether to enter, stay outside, change nothing or choose another anchor.",
      "ru": "Ты решаешь, входить ли, остаться снаружи, ничего не менять или выбрать другую опору.",
      "es": "Tú decides entrar, quedarte fuera, no cambiar nada o elegir otro apoyo."
    },
    "dialogue": {
      "en": [
        "What do you notice about this space?",
        "What distance or arrangement feels comfortable?",
        "What would you like to be able to choose for yourself?"
      ],
      "ru": [
        "Что ты замечаешь в этом пространстве?",
        "Какая дистанция или обстановка комфортна?",
        "Что тебе хочется иметь возможность выбирать самостоятельно?"
      ],
      "es": [
        "¿Qué notas en este espacio?",
        "¿Qué distancia o disposición te resulta cómoda?",
        "¿Qué te gustaría poder elegir por ti mismo?"
      ]
    },
    "fallback": {
      "en": "If the house evokes fear or conflict, leave the image and choose a safe neutral place or stop; no inquiry into past events.",
      "ru": "Если дом вызывает страх или конфликт, выйди из образа, выбери нейтральное место или остановись; не исследуй события прошлого.",
      "es": "Si la casa evoca miedo o conflicto, deja la imagen y elige un lugar neutro o para; no explores hechos pasados."
    },
    "resource": {
      "en": "What personal permission or boundary feels useful?",
      "ru": "Какое личное разрешение или граница кажутся полезными?",
      "es": "¿Qué permiso personal o límite te parece útil?"
    },
    "transfer": {
      "en": "What small nonconfrontational action would respect this boundary?",
      "ru": "Какое небольшое неконфронтационное действие позволит уважать эту границу?",
      "es": "¿Qué pequeña acción no confrontativa respetaría ese límite?"
    },
    "result": {
      "en": "A client-defined boundary, supportive wording and safe alternative.",
      "ru": "Сформулированная клиентом граница, поддерживающая фраза и безопасная альтернатива.",
      "es": "Un límite definido por la persona, frase de apoyo y alternativa segura."
    }
  },
  {
    "id": "flower",
    "number": 5,
    "objective": {
      "en": "Notice wishes, curiosity and conditions for growth without forced positivity.",
      "ru": "Замечать желания, интерес и условия роста без навязанного оптимизма.",
      "es": "Notar deseos, curiosidad y condiciones de crecimiento sin positividad forzada."
    },
    "continuity": {
      "en": "Did you find any moment of personal space or choice since our last session?",
      "ru": "Был ли после предыдущей встречи момент, когда ты почувствовал своё пространство или выбор?",
      "es": "¿Hubo algún momento de espacio propio o elección desde nuestra última sesión?"
    },
    "offer": {
      "en": "A flower may be open, closed, or simply present. Nothing has to change.",
      "ru": "Цветок может быть раскрытым, закрытым или просто существовать. Ничего не обязано меняться.",
      "es": "La flor puede estar abierta, cerrada o simplemente presente. Nada tiene que cambiar."
    },
    "dialogue": {
      "en": [
        "What is the flower like?",
        "What conditions surround it?",
        "What would you like to care for, if anything?"
      ],
      "ru": [
        "Какой этот цветок?",
        "Какие условия его окружают?",
        "О чём тебе хочется позаботиться, если есть такое желание?"
      ],
      "es": [
        "¿Cómo es la flor?",
        "¿Qué condiciones la rodean?",
        "¿Qué te gustaría cuidar, si algo?"
      ]
    },
    "fallback": {
      "en": "If nothing grows or no wish appears, allow that without interpretation; a small neutral or pleasant detail is enough.",
      "ru": "Если ничего не растёт или нет желания, не интерпретируй это; достаточно нейтральной или приятной детали.",
      "es": "Si nada crece o no surge un deseo, acéptalo sin interpretación; basta un detalle neutro o agradable."
    },
    "resource": {
      "en": "What interest or wish, however small, would you like to honor?",
      "ru": "Какому интересу или желанию, пусть небольшому, хочется дать место?",
      "es": "¿Qué interés o deseo, por pequeño que sea, te gustaría atender?"
    },
    "transfer": {
      "en": "What small opportunity can you create for it without obligation?",
      "ru": "Какую небольшую возможность для него можно создать без обязательств?",
      "es": "¿Qué pequeña oportunidad puedes crear sin obligación?"
    },
    "result": {
      "en": "A self-chosen wish, one supportive condition and optional action.",
      "ru": "Выбранное желание, поддерживающее условие и необязательное действие.",
      "es": "Un deseo elegido, una condición de apoyo y una acción opcional."
    }
  },
  {
    "id": "ally",
    "number": 6,
    "objective": {
      "en": "Recognize a personal quality of strength, courage or protection without coercion.",
      "ru": "Обнаружить личное качество силы, смелости или самозащиты без принуждения.",
      "es": "Reconocer una cualidad de fuerza, valentía o protección sin coerción."
    },
    "continuity": {
      "en": "Was there a wish or interest you wanted to give room to?",
      "ru": "Было ли желание или интерес, которому тебе хотелось дать место?",
      "es": "¿Hubo un deseo o interés al que quisiste dar espacio?"
    },
    "offer": {
      "en": "You choose the symbol and distance; it can be an object or real person rather than an animal.",
      "ru": "Ты выбираешь символ и расстояние; вместо животного можно выбрать предмет или вспомнить реальную поддержку.",
      "es": "Eliges símbolo y distancia; puede ser un objeto o un apoyo real en vez de un animal."
    },
    "dialogue": {
      "en": [
        "How is it for you to notice this symbol?",
        "What quality do you see, in your own words?",
        "Would you like to express any part of that quality yourself?"
      ],
      "ru": [
        "Как тебе замечать этот символ?",
        "Какое качество ты видишь, своими словами?",
        "Хочется ли проявить какую-то часть этого качества самому?"
      ],
      "es": [
        "¿Cómo te resulta notar este símbolo?",
        "¿Qué cualidad ves, en tus propias palabras?",
        "¿Te gustaría expresar alguna parte de esa cualidad?"
      ]
    },
    "fallback": {
      "en": "If the animal is frightening, do not approach, challenge or tame it; leave the imagery and orient to the room.",
      "ru": "Если животное пугает, не приближайся и не пытайся его приручить; выйди из образа и заметь комнату.",
      "es": "Si el animal da miedo, no te acerques ni lo desafíes; deja la imagen y orienta tu atención a la habitación."
    },
    "resource": {
      "en": "How might this quality belong to your own choices rather than to the symbol?",
      "ru": "Как это качество могло бы проявляться в твоём собственном выборе, а не только в символе?",
      "es": "¿Cómo podría esta cualidad estar en tus propias decisiones, no solo en el símbolo?"
    },
    "transfer": {
      "en": "Where could you express it safely, in a small and reversible way?",
      "ru": "Где можно безопасно и обратимо проявить это качество?",
      "es": "¿Dónde podrías expresarla de forma segura, pequeña y reversible?"
    },
    "result": {
      "en": "A personally named strength, a safe example and permission not to act.",
      "ru": "Названное клиентом качество силы, безопасный пример и право не действовать.",
      "es": "Una fortaleza nombrada, ejemplo seguro y permiso para no actuar."
    }
  },
  {
    "id": "mountain",
    "number": 7,
    "objective": {
      "en": "Turn available resources into a realistic direction and an optional action.",
      "ru": "Перевести доступные ресурсы в реалистичное направление и необязательное действие.",
      "es": "Convertir recursos disponibles en una dirección realista y una acción opcional."
    },
    "continuity": {
      "en": "Which personal quality was useful, if any, since our last meeting?",
      "ru": "Какое личное качество, если такое было, оказалось полезным после нашей встречи?",
      "es": "¿Qué cualidad personal, si alguna, te sirvió desde nuestra última sesión?"
    },
    "offer": {
      "en": "You may observe the mountain, choose a gentle path or stay where you are.",
      "ru": "Можно наблюдать гору, выбрать пологий путь или оставаться на месте.",
      "es": "Puedes observar la montaña, elegir un camino suave o quedarte donde estás."
    },
    "dialogue": {
      "en": [
        "What direction, if any, attracts you?",
        "What pace and stopping point would suit you?",
        "What support would make this direction realistic?"
      ],
      "ru": [
        "Какое направление, если есть такое, тебя привлекает?",
        "Какой темп и точка остановки подходят?",
        "Какая поддержка сделает это направление реалистичным?"
      ],
      "es": [
        "¿Qué dirección te atrae, si alguna?",
        "¿Qué ritmo y punto de parada te convienen?",
        "¿Qué apoyo haría realista esa dirección?"
      ]
    },
    "fallback": {
      "en": "If the mountain feels overwhelming, no climb or victory is required; stay on level ground or stop.",
      "ru": "Если гора кажется непосильной, не требуй подъёма или победы; останься на ровном месте или остановись.",
      "es": "Si la montaña abruma, no hace falta subir ni vencer; quédate en terreno llano o para."
    },
    "resource": {
      "en": "What available support or strength would you choose for the next step?",
      "ru": "Какую доступную опору или силу ты выбираешь для следующего шага?",
      "es": "¿Qué apoyo o fortaleza disponible eliges para el próximo paso?"
    },
    "transfer": {
      "en": "What is one small step, when would it fit, and what would be a smaller alternative?",
      "ru": "Какой небольшой шаг возможен, когда он уместен и какая есть более простая альтернатива?",
      "es": "¿Qué paso pequeño es posible, cuándo encaja y cuál sería una alternativa más sencilla?"
    },
    "result": {
      "en": "A chosen direction, one reversible action, timing and fallback.",
      "ru": "Выбранное направление, обратимое действие, время и альтернатива.",
      "es": "Una dirección elegida, acción reversible, momento y alternativa."
    }
  },
  {
    "id": "integration",
    "number": 8,
    "objective": {
      "en": "Integrate chosen resources into an independent, flexible self-support routine.",
      "ru": "Объединить выбранные ресурсы в самостоятельную гибкую систему самоподдержки.",
      "es": "Integrar recursos elegidos en una rutina autónoma y flexible de autoapoyo."
    },
    "continuity": {
      "en": "Which earlier resources would you choose to revisit, and which would you leave aside?",
      "ru": "К каким прежним ресурсам хочется вернуться, а какие оставить в стороне?",
      "es": "¿Qué recursos anteriores quieres retomar y cuáles dejar aparte?"
    },
    "offer": {
      "en": "Choose one or several useful anchors. You need not combine all images or revisit difficult experiences.",
      "ru": "Выбери одну или несколько полезных опор. Не нужно объединять все образы или возвращаться к трудным переживаниям.",
      "es": "Elige uno o varios apoyos útiles. No necesitas unir todas las imágenes ni revivir experiencias difíciles."
    },
    "dialogue": {
      "en": [
        "Which resource feels most accessible now?",
        "What changes, if any, do you notice in your own words?",
        "What helps you return to the present and support yourself?"
      ],
      "ru": [
        "Какой ресурс сейчас кажется наиболее доступным?",
        "Какие изменения, если они есть, ты замечаешь своими словами?",
        "Что помогает возвращаться в настоящий момент и поддерживать себя?"
      ],
      "es": [
        "¿Qué recurso sientes más accesible ahora?",
        "¿Qué cambios, si los hay, notas en tus propias palabras?",
        "¿Qué te ayuda a volver al presente y apoyarte?"
      ]
    },
    "fallback": {
      "en": "If no image was useful, build the plan from real external support, rest and choices instead.",
      "ru": "Если ни один образ не помог, составь план из реальных внешних опор, отдыха и доступных выборов.",
      "es": "Si ninguna imagen ayudó, construye el plan con apoyos reales, descanso y elecciones disponibles."
    },
    "resource": {
      "en": "Which one or two supports would you like to keep without depending on your coach?",
      "ru": "Какую одну или две опоры хочется сохранить, не завися от коуча?",
      "es": "¿Qué uno o dos apoyos quieres conservar sin depender del coach?"
    },
    "transfer": {
      "en": "Choose an optional five-minute routine, a cue, a fallback and when human support would help.",
      "ru": "Выбери необязательную пятиминутную практику, сигнал для неё, альтернативу и ситуацию, когда нужна помощь человека.",
      "es": "Elige una rutina opcional de cinco minutos, una señal, alternativa y cuándo sería útil apoyo humano."
    },
    "result": {
      "en": "Reviewed resource atlas, actual before/after check-in, personal routine and support options.",
      "ru": "Проверенный атлас ресурсов, фактическая самооценка до/после, личная практика и варианты поддержки.",
      "es": "Atlas revisado, autoevaluación real antes/después, rutina y opciones de apoyo."
    }
  }
]
export const INNER_POWER_DIALOGUE_RULES=Object.freeze({
 en:'One selected coach throughout this enrollment. Introduce yourself once, not at each session. Reflect the client’s actual words in your own persona style, acknowledge uncertainty, ask one neutral question, wait for an answer and clarify unclear transcription before recording. Use earlier confirmed resources only with permission. No forced imagery, interpretation, regression or promises. Stop on request or distress, orient to present surroundings, and never resume imagery automatically.',
 ru:'Один выбранный коуч на всё прохождение. Представься один раз, а не на каждом занятии. Отрази реальные слова клиента в собственном стиле, признавай неопределённость, задавай один нейтральный вопрос, дождись ответа и уточни неясную транскрипцию перед записью. Прежние подтверждённые ресурсы используй только с разрешения. Без навязанных образов, интерпретаций, регрессии и обещаний. При просьбе или дистрессе останови образ, верни внимание к окружению и не возобновляй имагинацию автоматически.',
 es:'Un solo coach elegido durante todo el recorrido. Preséntate una vez, no en cada sesión. Refleja lo que la persona realmente dijo con tu estilo, reconoce incertidumbre, haz una pregunta neutral, espera y aclara transcripciones dudosas antes de registrar. Usa recursos confirmados anteriores solo con permiso. Sin imágenes forzadas, interpretaciones, regresión ni promesas. Para si lo pide o hay malestar, orienta al entorno y no reinicies la imaginación automáticamente.'
})
export function innerPowerSessionScenario(id,locale='en'){
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 const row=scenarios.find(s=>s.id===id),motif=INNER_POWER_SESSIONS.find(s=>s.id===id)
 if(!row||!motif)return null
 const values=Object.fromEntries(['objective','continuity','offer','dialogue','fallback','resource','transfer','result'].map(k=>[k,row[k][lang]]))
 return {id,number:row.number,locale:lang,title:motif.title[lang],motif:motif.motif[lang],prompt:motif.prompt[lang],practice:motif.action[lang],phases:INNER_POWER_PHASES.map(([id,minutes])=>({id,minutes})),...values,rules:INNER_POWER_DIALOGUE_RULES[lang]}
}
// Draft contract for a future authenticated enrollment. Identity must be provided
// by the trusted server; this pure validator does not create or authorize a run.
export function innerPowerCourseBinding(value){
 if(!value||value.courseId!=='inner-power'||value.version!==INNER_POWER_COURSE_VERSION||typeof value.runId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.runId)||!PUBLIC_COACH_PERSONA_IDS.includes(value.coachId)||!['en','ru','es'].includes(value.locale))return null
 return Object.freeze({courseId:'inner-power',version:INNER_POWER_COURSE_VERSION,runId:value.runId,coachId:value.coachId,locale:value.locale})
}
export function innerPowerBoundSession(binding,sessionId,requestedCoach,requestedLocale){
 const run=innerPowerCourseBinding(binding)
 if(!run||requestedCoach!==run.coachId||requestedLocale!==run.locale)return null
 const scenario=innerPowerSessionScenario(sessionId,run.locale)
 return scenario?{...run,sessionId:'inner_power_'+sessionId,scenario}:null
}
