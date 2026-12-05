// Version 2 authored sequence. The Free provider receives only neutral general cues; full RU private script is gated to the existing authorized private path.
const rows={
  "mira": {
    "ru": [
      "Заметь спокойный предмет рядом и поверхность под стопами или телом.",
      "Позволь поверхности принять часть веса. Дыхание идёт само.",
      "Заметь одну точку опоры или предмет, затем верни внимание к комнате."
    ],
    "en": [
      "Notice a neutral object, its color and the surface supporting your feet or seat.",
      "Allow the surface to carry some of your weight. Let breathing stay natural.",
      "Notice one point of contact or the object, then return attention to the room."
    ],
    "es": [
      "Observa un objeto neutro, su color y la superficie que sostiene tus pies o tu cuerpo.",
      "Deja que la superficie sostenga parte de tu peso. Respira con naturalidad.",
      "Nota un punto de contacto o el objeto; vuelve a observar la habitación."
    ],
    "privateRu": [
      "Оставь глаза открытыми, если так удобнее. Посмотри на один спокойный предмет рядом. Заметь его цвет. Теперь почувствуй, где твои ноги или тело соприкасаются с поверхностью. Ничего не меняй.",
      "Если удобно, чуть перенеси внимание на стопы или сиденье. Почувствуй, как поверхность принимает часть веса. Дыхание пусть идёт само. Не нужно добиваться особого ощущения. Просто замечай контакт.",
      "Найди одно место, где контакт ощущается яснее. Может быть, ладонь, стопы или спина. Мысленно скажи: “Сейчас я могу опереться на то, что есть”. Посмотри вокруг, вернись к нашему разговору."
    ]
  },
  "harry": {
      "ru": [
          "Устройте кисти удобно. Не нужно их напрягать.",
          "Позвольте плечам и челюсти отдохнуть настолько, насколько это удобно.",
          "Оставьте тело в покое на несколько мгновений. Дыхание естественное."
      ],
      "en": [
          "Let your hands rest comfortably. No need to tense them.",
          "Let your shoulders and jaw rest as much as feels comfortable.",
          "Allow your body a few quiet moments. Breathe naturally."
      ],
      "es": [
          "Deja descansar las manos cómodamente. No hace falta tensarlas.",
          "Deja descansar los hombros y la mandíbula cuanto resulte cómodo.",
          "Deja el cuerpo tranquilo unos instantes. Respira con naturalidad."
      ],
      "privateRu": [
          "Устройтесь удобно. Пусть кисти отдыхают. Не нужно специально их напрягать или двигать.",
          "Позвольте плечам и челюсти занять удобное положение. Не нужно добиваться расслабления.",
          "Несколько секунд ничего не меняйте. Пусть дыхание идёт само."
      ]
  },
  "sofia": {
    "ru": [
      "Устройся удобно. Не возвращайся к личным историям. К трудному чувству можно отнестись без осуждения.",
      "Попробуй нейтральную добрую фразу: я могу дать себе немного времени.",
      "Если хочется, повтори её про себя. Не нужно менять чувство. Вернись к комнате."
    ],
    "en": [
      "Adopt a comfortable posture. Without recalling a personal story, notice that a difficult feeling can be met without judgment.",
      "Consider an ordinary kind phrase, such as I can give myself a little time; neutral words are fine.",
      "Repeat the phrase silently if welcome. There is no need to feel differently. Return attention to the room."
    ],
    "es": [
      "Adopta una postura cómoda. Sin recordar una historia personal, nota que una emoción difícil puede recibirse sin juicio.",
      "Considera una frase amable: puedo darme un poco de tiempo. Las palabras neutrales también sirven.",
      "Repítela en silencio si quieres. No necesitas sentirte de otra manera. Vuelve a observar la habitación."
    ],
    "privateRu": [
      "Устройся удобно. Глаза могут оставаться открытыми. Не нужно снова вспоминать историю. Просто отметь: “Сейчас мне непросто”. Или назови своё чувство про себя, если так комфортнее.",
      "Представь, какие спокойные слова ты сказал бы дорогому человеку в похожем положении. Может быть: “Ты можешь дать себе немного времени”. Если хочется, положи ладонь на руку или грудь; если нет — ничего не делай.",
      "Выбери слова, которым можешь поверить хотя бы немного: “Я могу быть к себе мягче” или “Мне не обязательно решать всё сейчас”. Повтори их про себя один раз. Заметь реакцию, даже если ничего не изменилось. Вернись к разговору."
    ]
  },
  "alex": {
      "ru": [
          "На эти несколько мгновений не нужно ничего решать, планировать или анализировать.",
          "Если появляется мысль о деле, можно мягко сказать себе: «Не сейчас». Не нужно её прогонять.",
          "Оставьте разум в покое. Побудем несколько секунд без необходимости что-либо обдумывать."
      ],
      "en": [
          "For these few moments, there is nothing to decide, plan or analyze.",
          "If a task comes to mind, gently say 'not now' if you like. No need to push it away.",
          "Give your mind a quiet interval. Nothing needs to be worked out."
      ],
      "es": [
          "Por unos instantes no hay que decidir, planificar ni analizar nada.",
          "Si aparece una tarea en tu mente, puedes decirte «ahora no». No hace falta expulsarla.",
          "Deja descansar la mente unos segundos. No hay que resolver nada."
      ],
      "privateRu": [
          "Сейчас не нужно ничего решать. Не будем перечислять задачи, искать решения или строить планы.",
          "Если мысль напоминает о каком-то деле, можно сказать: «Не сейчас». Не нужно спорить с мыслью или избавляться от неё.",
          "Дадим разуму несколько секунд передышки. Ничего не надо обдумывать. Просто побудем здесь."
      ]
  },
  "merlin": {
    "ru": [
      "Позволь взгляду остановиться на предмете или заметь обычный звук. Дыхание не меняй.",
      "Если появляется мысль, отметь: это мысль. Не прогоняй её и не следуй за ней.",
      "Облака проходят. Небо не обязано их удерживать. Побудь немного в тишине и посмотри вокруг."
    ],
    "en": [
      "Rest your gaze on a neutral object or notice an ordinary sound. No need to change breathing.",
      "When a thought appears, silently note: a thought. Do not suppress or follow it; return gently to the anchor.",
      "Clouds pass. The sky need not hold them. Allow a quiet moment, then look around."
    ],
    "es": [
      "Deja descansar la mirada en un objeto neutro o nota un sonido habitual. No cambies la respiración.",
      "Si aparece un pensamiento, obsérvalo en silencio: es un pensamiento. No lo suprimas ni lo sigas; vuelve al ancla.",
      "Las nubes pasan. El cielo no necesita retenerlas. Permite un momento de silencio y mira alrededor."
    ],
    "privateRu": [
      "Устройся так, как удобно. Можно смотреть на один предмет. Заметь звук вокруг или естественное движение дыхания, если это приятно.",
      "Если приходит мысль, тихо отметь: “Это мысль”. Не нужно её прогонять или завершать. Пусть она будет, а внимание мягко возвращается к звуку или предмету.",
      "Облака меняются. Небо не обязано их удерживать. Можно просто замечать происходящее, не отвечая каждой мысли. Теперь посмотри вокруг и вернись к разговору."
    ]
  },
  "genie": {
    "ru": [
      "Выбери обычный приятный или нейтральный образ, цвет, звук либо предмет рядом. Личная история не нужна.",
      "Заметь одну комфортную деталь; не заставляй себя радоваться.",
      "Побудь с деталью немного. При желании представь, как заметишь что-то приятное позже. Вернись к комнате."
    ],
    "en": [
      "Choose an ordinary neutral or pleasant image, color, sound or nearby object. No personal story is needed.",
      "Notice one comfortable sensory detail; no need to force joy or find a perfect image.",
      "Stay with that detail for a moment. If welcome, imagine noticing an ordinary pleasant object later. Return to the room."
    ],
    "es": [
      "Elige una imagen cotidiana neutra o agradable, un color, sonido u objeto cercano. No necesitas una historia personal.",
      "Nota un detalle sensorial cómodo; no fuerces la alegría ni busques una imagen perfecta.",
      "Quédate un momento con ese detalle. Si quieres, imagina notar algo agradable después. Vuelve a la habitación."
    ],
    "privateRu": [
      "Если хочется, вспомни нейтральное или приятное место: сад, берег, любимое кресло. Не нужно искать идеальную картинку. Если образ не приходит, посмотри на приятный цвет или предмет рядом.",
      "Выбери одну деталь: свет, цвет, звук или приятную температуру. Заметь её так, как получается. Не заставляй себя чувствовать радость.",
      "Спроси себя: какую маленькую часть этого ощущения я могу взять в сегодняшний день? Может быть, чашку тёплого напитка, свежий воздух или любимую музыку позже. Отметь выбранную деталь и снова посмотри вокруг."
    ]
  },
  "max": {
      "ru": [
          "Если удобно, устройтесь так, как вам хочется. Сейчас ничего не нужно делать.",
          "Можно сказать себе: «Мне не нужно заслуживать отдых. Я могу просто отдохнуть».",
          "Побудем несколько секунд в тишине. Не нужно выполнять упражнение идеально или достигать результата."
      ],
      "en": [
          "If comfortable, settle as you like. Right now there is nothing you need to do.",
          "If you like, say to yourself: 'I don't have to earn rest. I can simply rest.'",
          "Stay with a few quiet moments. There is nothing to perform perfectly or achieve."
      ],
      "es": [
          "Si te resulta cómodo, ponte a gusto. Ahora no tienes que hacer nada.",
          "Si quieres, dite: «No tengo que ganarme el descanso. Puedo simplemente descansar».",
          "Pasemos unos instantes en silencio. No hay que hacerlo perfecto ni alcanzar ningún resultado."
      ],
      "privateRu": [
          "Устройтесь удобно, если хочется. Сегодня ничего не нужно преодолевать, выполнять или доказывать.",
          "Если вам близки эти слова, скажите себе: «Я имею право на отдых. Мне не нужно его заслуживать». Можно обойтись и без слов.",
          "Побудем немного в тишине. Не нужно контролировать дыхание, удерживать позу или добиваться особого состояния."
      ]
  }
}
export function expressRelaxScript(coachId,locale,{nonpersonal=true}={}){if(!Object.hasOwn(rows,coachId)||!['en','ru','es'].includes(locale))return null;const row=rows[coachId];return (locale==='ru'&&!nonpersonal?row.privateRu:row[locale]).slice()}
