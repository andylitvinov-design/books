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
      "Устрой кисти удобно. Если комфортно, совсем слегка согни пальцы и отпусти; без боли и усилия.",
      "Позволь плечам опуститься без давления. Заметь разницу между усилием и отдыхом.",
      "Оставь руки, плечи и челюсть в удобном положении. Дыши обычно. Посмотри вокруг."
    ],
    "en": [
      "Rest your hands. If comfortable, gently curl the fingers and release; no pain or effort.",
      "Let the shoulders settle without pushing, and notice the contrast with holding them.",
      "Leave the hands, shoulders and jaw in a comfortable position. Breathe normally and look around."
    ],
    "es": [
      "Apoya las manos. Si es cómodo, flexiona suavemente los dedos y suéltalos; sin dolor ni esfuerzo.",
      "Deja descansar los hombros sin forzar y nota la diferencia entre sostener y soltar.",
      "Deja manos, hombros y mandíbula en una posición cómoda. Respira normalmente y mira alrededor."
    ],
    "privateRu": [
      "Положи руки удобно. Если нет боли, совсем слегка сожми пальцы, не больше четверти привычного усилия. Отпусти. Заметь разницу. Если сжимать неприятно, просто оставь ладони свободными.",
      "Если удобно, немного приподними плечи. Позволь им вернуться вниз. Не тянем и не давим. Оставь дыхание обычным. Заметь, нужно ли сейчас удерживать плечи так же, как раньше.",
      "Пусть губы и челюсть займут удобное положение. Не сжимай зубы. Оставь руки, плечи и лицо в покое. Можешь сохранять готовность действовать, не напрягаясь больше необходимого. Верни внимание сюда."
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
      "Представь три нейтральных слова: сейчас, позже, вне моего контроля. Первая группа может остаться пустой.",
      "Мысленно отложи один обычный пример того, что может подождать. Это пауза, не отказ.",
      "Оставь пример вне контроля там, где он есть. Выбери простой фокус или отдых. Посмотри вокруг."
    ],
    "en": [
      "Imagine three neutral labels: now, later, outside my control. The now group may be empty.",
      "Mentally set aside one ordinary example that can wait; it is a pause, not abandonment.",
      "Leave the uncontrollable example aside. Keep a single simple focus, or rest; look around."
    ],
    "es": [
      "Imagina tres etiquetas neutrales: ahora, después, fuera de mi control. El grupo ahora puede quedar vacío.",
      "Aparta mentalmente un ejemplo cotidiano que pueda esperar; es una pausa, no un abandono.",
      "Deja aparte el ejemplo que no controlas. Conserva un foco sencillo o descansa; mira alrededor."
    ],
    "privateRu": [
      "Представь три места на столе: сейчас, позже, вне моего контроля. Можно без картинки, просто три слова. Есть ли что-то одно, что действительно требует действия прямо сейчас? Если нет, первая группа может остаться пустой.",
      "Заметь одну задачу, которая важна, но не требует решения в эту минуту. Мысленно положи её в “позже”. Ты не отказываешься от неё, только переносишь внимание.",
      "Отметь то, что ты не можешь решить своим действием прямо сейчас: чужую реакцию, случайность или уже произошедшее. Не нужно решать это в следующие несколько секунд. Оставь только одну вещь, которой хочешь уделить внимание, или ни одной. Вернись сюда."
    ]
  },
  "merlin": {
    "ru": [
      "Устройтесь удобно. Сейчас ничего не нужно решать. Позвольте вниманию спокойно остановиться на том, что мы выбрали.",
      "Если приходит мысль, пусть она будет. Не нужно её прогонять или продолжать. Мягко вернитесь к тому, что замечали.",
      "Побудьте так ещё немного. Ничего особенного не должно происходить. Когда будете готовы, верните внимание к комнате."
    ],
    "en": [
      "Make yourself comfortable. There is nothing to solve right now. Let your attention settle on what we chose.",
      "If a thought comes, let it be. No need to push it away or follow it. Gently return to what you were noticing.",
      "Stay like that a little longer. Nothing special needs to happen. When you are ready, return your attention to the room."
    ],
    "es": [
      "Ponte cómodo. Ahora no hay nada que resolver. Deja que tu atención descanse en lo que elegimos.",
      "Si aparece un pensamiento, déjalo estar. No hace falta apartarlo ni seguirlo. Vuelve suavemente a lo que estabas notando.",
      "Quédate así un poco más. No tiene que ocurrir nada especial. Cuando estés listo, vuelve a observar la habitación."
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
      "Представь нейтральную задачу как лестницу. Заметь одну посильную ступеньку или выбери отдых.",
      "Проверь, что пример зависит от тебя и его легко остановить. Если нужно, уменьши шаг.",
      "Представь только начало обычного шага, а не результат. Сейчас ничего делать не нужно. Посмотри вокруг."
    ],
    "en": [
      "Imagine a neutral task as a staircase. Notice only one small manageable step, or choose rest.",
      "Check that the example is within your control and easy to stop. Make it smaller if needed.",
      "Imagine only beginning the ordinary step, not achieving a result. Nothing needs doing now. Look around."
    ],
    "es": [
      "Imagina una tarea neutra como una escalera. Observa solo el próximo paso manejable, o elige descansar.",
      "Comprueba que el ejemplo depende de ti y puedes detenerlo fácilmente. Reduce el paso si hace falta.",
      "Imagina solo el inicio del paso cotidiano, no el resultado. No tienes que hacer nada ahora. Mira alrededor."
    ],
    "privateRu": [
      "Представь свою задачу как лестницу. Не смотри на верхнюю площадку. Как выглядит одна ближайшая ступенька? Не весь проект, а действие, которое можно сделать за пару минут.",
      "Проверь: зависит ли этот шаг от тебя? Реально ли его сделать без лишнего усилия? Если шаг всё ещё слишком велик, уменьши его. Можно просто записать мысль, открыть нужный документ или решить отдохнуть.",
      "На несколько секунд представь, как начинаешь именно этот маленький шаг. Не результат, а начало. Скажи про себя: “Я выбираю только это; остальное может подождать”. Ничего не нужно делать прямо во время нашей сессии. Вернись сюда."
    ]
  }
}
export function expressRelaxScript(coachId,locale,{nonpersonal=true}={}){if(!Object.hasOwn(rows,coachId)||!['en','ru','es'].includes(locale))return null;const row=rows[coachId];return (locale==='ru'&&!nonpersonal?row.privateRu:row[locale]).slice()}
