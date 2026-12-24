import {VARIED_REST_RELEASE,variedRestCoursePractice} from './express-relax-varied-practices.mjs'
// Deep-rest authored release, only neutral general relaxation in Free voice.
export const DEEP_REST_RELEASE='express-antistress-20261208-deep-rest'
export const DEEP_REST_FIELD='practice_followup'
export const DEEP_REST_TIMING=Object.freeze({durationSeconds:300,stageBounds:Object.freeze([0,30,55,75,95,245,300]),targetPracticeSeconds:150,minPracticeSeconds:120,maxPracticeSeconds:180,practiceEndSeconds:245,closingReserveSeconds:55,quietPauseMs:24000,returnLeadMs:0})
// Each practice is a three-scene, character-specific guided experience.
// All images are optional metaphors; the previously verified neutral variant remains authoritative.
const scripts={
  "mira": [
    [
      "Если вам нравится воображать, представьте комнату с креслом у окна. Там никто не ждёт от вас результата. Можно устроиться так, как удобно, с открытыми глазами. Заметьте реальную опору, которую вы выбрали: поверхность или предмет рядом. Дыхание пусть идёт само.",
      "Может быть, в этой комнате есть мягкий свет, а на кресле — плед. В воображении он может быть любого цвета. Заметьте, каково это — не держать всё самостоятельно. Пусть поверхность примет столько веса, сколько удобно. Если образ не подходит, достаточно реального контакта.",
      "Пусть в этой комнате останется место для вас таких, какие вы сейчас. Не нужно становиться спокойнее. Устройтесь в доступном уюте, пусть даже совсем небольшом. Я оставлю вам немного времени, в котором никому ничего не нужно от вас."
    ],
    [
      "If you enjoy imagery, imagine a room with a chair by a window. No one there expects a result from you. Settle comfortably, eyes open if you wish. Notice the real support you chose, the surface or nearby object. Let breathing happen naturally.",
      "Perhaps there is soft light and a blanket on the chair, in any color you like. Notice what it is like not to hold everything yourself. Let the surface receive as much weight as feels comfortable. If imagery does not suit you, ordinary contact is enough.",
      "There is room here for you exactly as you are. No need to become calmer. Stay with whatever comfort is available, however small. I'll leave you some time in which no one needs anything from you."
    ],
    [
      "Si te gustan las imágenes, imagina una habitación con un sillón junto a una ventana. Nadie espera un resultado de ti. Acomódate, con los ojos abiertos si quieres. Nota el apoyo real que elegiste, la superficie o un objeto cercano. Respira naturalmente.",
      "Tal vez haya luz suave y una manta del color que prefieras. Nota cómo es no sostenerlo todo. Deja que la superficie reciba el peso que te resulte cómodo. Si la imagen no encaja, basta el contacto real.",
      "Aquí hay espacio para ti tal como estás. No tienes que sentir más calma. Quédate con el confort disponible, aunque sea pequeño. Te dejo un tiempo en el que nadie necesita nada de ti."
    ]
  ],
  "max": [
    [
      "Представьте, если хочется, что вы дошли до порога места отдыха. На эти минуты не нужно ничего защищать или доказывать. Вы можете мысленно оставить один элемент доспехов у порога. Кисти, плечи или челюсть — только выбранная область. Пусть она удобно устроится без специального напряжения.",
      "Доспехи останутся рядом, вам не нужно отказываться от своей силы. Заметьте, сколько усилия действительно необходимо, чтобы просто оставаться в этом положении. Всё остальное может подождать. Если образ не подходит, дайте выбранной области пассивно отдохнуть. Дышите свободно.",
      "Сила не измеряется тем, сколько времени вы способны нести тяжесть. Иногда она в том, что вы можете её поставить рядом. Ничего не надо поднимать обратно сейчас. Пусть выбранная область отдыхает, как получается. Оставлю вам немного времени без требований."
    ],
    [
      "Imagine, if you wish, reaching the threshold of a resting place. For these minutes there is nothing to defend or prove. You can picture leaving one piece of armor at the door. Hands, shoulders or jaw, only the area you chose. Let it settle without deliberately tensing.",
      "The armor can remain nearby; you are not giving up your strength. Notice how little effort may be needed simply to remain comfortably here. Everything else can wait. If imagery does not suit you, let the chosen area rest passively. Breathe naturally.",
      "Strength is not measured by how long you can carry a weight. Sometimes it is in setting it beside you. Nothing needs lifting again now. Let the chosen area rest as it can. I'll leave some time without demands."
    ],
    [
      "Si quieres, imagina el umbral de un lugar de descanso. Durante estos minutos no hay nada que defender ni demostrar. Puedes dejar mentalmente una pieza de armadura junto a la puerta. Manos, hombros o mandíbula: solo la zona elegida. Deja que se acomode sin tensarla.",
      "La armadura puede quedar cerca; no renuncias a tu fuerza. Nota cuánto esfuerzo necesitas realmente para estar aquí cómodamente. Todo lo demás puede esperar. Si la imagen no encaja, deja descansar la zona elegida sin esfuerzo. Respira naturalmente.",
      "La fuerza no se mide por cuánto tiempo soportas un peso. A veces consiste en dejarlo a tu lado. No hay que levantarlo de nuevo ahora. Deja descansar la zona como pueda. Te dejo un tiempo sin exigencias."
    ]
  ],
  "harry": [
    [
      "Давайте устроим маленький эксперимент без оценок. Заметьте выбранную область в её обычном состоянии. Если выбрали кисти, чуть согните пальцы на мгновение; если плечи, едва приподнимите их. При выборе покоя ничего не напрягайте. Никакой боли, дыхание свободное. Теперь отпустите движение.",
      "Самое интересное начинается после движения. Заметьте, как оно закончилось: может быть, пальцы легли свободнее или плечи устроились удобнее. А может, разница совсем небольшая. Не нужно повторять движение или искать эффект. Дайте себе время заметить отдых без усилия.",
      "Эксперимент уже не требует от вас ничего. Можно просто оставить выбранную область в покое. Не надо проверять каждую секунду, получается ли расслабляться. Даже отсутствие перемены — допустимое наблюдение. Побудем немного с этим ощущением без новой задачи."
    ],
    [
      "Let's make a tiny experiment with no grades. Notice your chosen area as it normally feels. If you chose hands, gently bend your fingers for a moment; if shoulders, make a tiny comfortable lift. If you chose rest, make no effort. No pain; breathe naturally. Now release the movement.",
      "The interesting part begins after movement. Notice how it ended: perhaps your fingers settled more freely or your shoulders found a comfortable position. The contrast may also be tiny. Do not repeat the effort or search for an effect. Take time to notice rest without effort.",
      "The experiment now asks nothing of you. Simply leave the chosen area at rest. No need to check every second whether relaxation is working. Even no change is a valid observation. Let's stay with this for a while without another task."
    ],
    [
      "Hagamos un pequeño experimento sin notas. Observa la zona elegida tal como está. Si elegiste manos, flexiona apenas los dedos un instante; si hombros, elévalos muy suavemente. Si elegiste descanso, no hagas esfuerzo. Sin dolor; respira naturalmente. Ahora suelta el movimiento.",
      "Lo interesante empieza después del movimiento. Nota cómo terminó: quizá los dedos reposen más libres o los hombros estén más cómodos. La diferencia también puede ser mínima. No repitas el esfuerzo ni busques un efecto. Date tiempo para notar el descanso.",
      "El experimento ya no te pide nada. Deja la zona elegida en reposo. No compruebes a cada segundo si la relajación funciona. No notar cambios también es válido. Permanezcamos un rato sin otra tarea."
    ]
  ],
  "genie": [
    [
      "Если воображение сегодня вам приятно, представьте сад с цветной мозаикой и маленьким фонтаном в вечернем свете. Никуда не нужно идти. Выберите только то, что уже подходит: цвет, звук или предмет рядом. Можно ничего не представлять и замечать реальную деталь. Дышите своим ритмом.",
      "В саду свет играет на воде, а мозаика собирает его в разные оттенки. Не нужно видеть всё сразу. Пусть один цвет или звук станет маленьким подарком для внимания. Останьтесь с ним, пока хочется. Если он нейтрален, этого достаточно. Никакой обязанности радоваться.",
      "Иногда мгновению достаточно одной красивой детали. Не нужно уносить её с собой, описывать или искать вторую. Пусть этот маленький оазис существует в вашем воображении столько, сколько приятно. Или побудьте рядом с реальным предметом. Я оставлю немного пространства для наслаждения без усилий."
    ],
    [
      "If imagination feels welcome today, picture a garden with colored mosaics and a small fountain in evening light. There is nowhere to go. Keep only what suits you: a color, sound or nearby object. You can also skip imagery and notice a real detail. Breathe in your own rhythm.",
      "In the garden, light plays on water and the mosaic catches different shades. You need not see everything. Let one color or sound be a small gift to attention. Stay with it as long as it suits you. Neutral is enough. There is no duty to feel joyful.",
      "Sometimes a moment needs only one beautiful detail. There is no need to take it away, describe it or find another. Let the little oasis remain in imagination as long as welcome, or stay with your real object. I'll leave space to enjoy without effort."
    ],
    [
      "Si hoy te apetece imaginar, piensa en un jardín con mosaicos y una pequeña fuente al atardecer. No tienes que ir a ningún sitio. Conserva solo lo que te convenga: un color, un sonido o un objeto cercano. También puedes notar un detalle real. Respira a tu ritmo.",
      "En el jardín, la luz juega sobre el agua y el mosaico recoge sus tonos. No hace falta verlo todo. Deja que un color o sonido sea un pequeño regalo para la atención. Quédate con él mientras quieras. Lo neutro basta; no tienes que alegrarte.",
      "A veces un instante solo necesita un detalle bello. No hace falta llevártelo, describirlo ni buscar otro. Deja que el oasis permanezca mientras te apetezca, o quédate con tu objeto real. Te dejo espacio para disfrutar sin esfuerzo."
    ]
  ],
  "alex": [
    [
      "На эти минуты отменим одну привычную обязанность разума: планировать, анализировать или принимать решения — в зависимости от вашего выбора. Ничего решать не будем. Устройтесь удобно и оставьте внимание на нейтральном ориентире, если хочется. Не нужно освобождать голову от мыслей. Дыхание остаётся естественным.",
      "Когда появляется мысль, попробуйте очень простую формулу: «Не сейчас». Это не спор с мыслью и не запрет думать. Мысль может оставаться, не превращаясь в следующую. Если формула не нравится, просто не продолжайте её. Оставьте на мгновение внимание там, где вам удобно.",
      "В этих минутах нет даже задачи разобраться, хорошо ли вы отдыхаете. Если возникла ещё одна мысль, ей тоже не обязательно отвечать. Вы можете не выбирать, не оценивать, не делать выводов. Пусть немного времени останется свободным от решений."
    ],
    [
      "For these minutes, suspend the mental duty you chose: planning, analysis or decision-making. We are not solving anything. Settle comfortably and rest attention on a neutral point if you wish. There is no need to empty your head of thoughts. Breathe naturally.",
      "When a thought appears, try a simple phrase: 'Not now.' This is neither an argument with the thought nor a ban on thinking. It can remain without turning into the next thought. If the phrase does not suit you, simply leave the thought unanswered. Rest attention wherever comfortable.",
      "These minutes do not even require you to work out whether you are resting well. If another thought appears, you need not answer it either. No choosing, evaluating or drawing conclusions. Let a little time remain free of decisions."
    ],
    [
      "Durante estos minutos, suspende la tarea mental elegida: planificar, analizar o decidir. No resolveremos nada. Acomódate y deja la atención en un punto neutro si quieres. No hace falta vaciar la mente. Respira naturalmente.",
      "Cuando aparezca un pensamiento, prueba una frase sencilla: «Ahora no». No es discutir con el pensamiento ni prohibir pensar. Puede quedar sin convertirse en otro. Si la frase no te gusta, déjalo sin respuesta. Deja reposar la atención donde te resulte cómodo.",
      "Estos minutos ni siquiera te exigen saber si descansas bien. Si surge otro pensamiento, tampoco tienes que responderle. No hay que elegir, evaluar ni sacar conclusiones. Deja un poco de tiempo libre de decisiones."
    ]
  ],
  "sofia": [
    [
      "Представьте, если это приятно, как вы принимаете дорогого гостя: ему не нужно быть идеальным, чтобы войти. Сейчас предложите такое же уважение себе. Если выбрали фразу, можно произнести её про себя. Если выбрали позу или тишину, останьтесь с ними. Дышите естественно.",
      "Пусть рядом с вами существует простая мысль: «Мне не обязательно быть другим, чтобы заслуживать отдых». Не нужно соглашаться с ней или чувствовать что-то особенное. Внутреннее внимание необязательно; если оно неприятно, посмотрите на обычный предмет рядом. Дайте месту для вашей настоящей реакции.",
      "Вам не нужно рассказывать мне о своих чувствах. Можно остаться на своей стороне даже в те моменты, когда тепло недоступно. Если хочется, повторите свою добрую фразу или просто побудьте в выбранной позе. Я оставлю пространство без оценки и ожидания."
    ],
    [
      "Imagine, if welcome, receiving a dear guest: they do not have to be perfect to enter. Offer yourself that same respect now. If you chose a kind phrase, say it inwardly; if posture or quiet, stay with your choice. Breathe naturally.",
      "Let a simple thought be nearby: 'I don't have to be different to deserve rest.' You do not have to agree with it or feel anything special. Inward attention is optional; if uncomfortable, look at an ordinary object around you. Make room for your actual response.",
      "You do not have to tell me about your feelings. You can be on your own side even when warmth is unavailable. If you wish, repeat your own kind phrase or stay in your chosen posture. I'll leave space without judgment or expectation."
    ],
    [
      "Si te apetece, imagina que recibes a un huésped querido: no tiene que ser perfecto para entrar. Ofrécete ahora ese mismo respeto. Si elegiste una frase amable, repítela para ti; si elegiste postura o silencio, quédate con ellos. Respira naturalmente.",
      "Deja cerca una idea sencilla: «No tengo que ser diferente para merecer descanso». No tienes que estar de acuerdo ni sentir nada especial. Mirar hacia dentro es opcional; si incomoda, mira un objeto corriente. Da espacio a tu reacción real.",
      "No tienes que contarme tus sentimientos. Puedes estar de tu lado incluso cuando no sientes calidez. Si quieres, repite tu frase amable o permanece en la postura elegida. Te dejo un espacio sin juicios ni expectativas."
    ]
  ],
  "merlin": [
    [
      "Если вам приятно воображать, представьте башню Мерлина под звёздным небом. Вы у открытого окна, а рядом лежит маленький волшебный фонарь. Это всего лишь образ внимания, которое принадлежит вам. Можно оставить глаза открытыми и выбрать реальный звук, предмет или тишину вместо картины. Дышите естественно.",
      "В этом воображаемом небе каждая мысль может стать маленькой звездой. Её свет не требует от вас ответа. Не нужно гасить звёзды или следовать за ними. Пусть фонарь мягко освещает только выбранный ориентир. Если образ исчезнет, просто останьтесь с реальным звуком, предметом или покоем.",
      "Может быть, в башне сейчас тихо, хотя звёзды продолжают мерцать. В этом и заключается маленькое волшебство метафоры: внимание может отдыхать, даже если мир продолжает жить. Не нужно видеть ничего особенного. Пусть фонарь останется рядом, а я подарю этим мгновениям немного тишины."
    ],
    [
      "If imagery is welcome, imagine Merlin's tower beneath a starry sky. You are by an open window, with a little magic lantern nearby. It is only a symbol of attention that belongs to you. Keep your eyes open if you like; a real sound, visible point or quiet can replace the image. Breathe naturally.",
      "In this imagined sky each thought may become a little star. Its light asks no answer from you. There is no need to extinguish the stars or follow them. Let the lantern softly illuminate only your chosen point. If the image fades, stay with the real sound, point or quiet.",
      "Perhaps the tower is quiet while stars continue to shine. That is the little magic of the metaphor: attention can rest even while the world goes on. No special vision is needed. Let the lantern remain nearby as I give these moments some quiet."
    ],
    [
      "Si te apetece imaginar, piensa en la torre de Merlín bajo un cielo estrellado. Estás junto a una ventana abierta, con una pequeña linterna mágica cerca. Es solo un símbolo de tu atención. Puedes dejar los ojos abiertos y elegir un sonido real, un punto visible o el silencio. Respira naturalmente.",
      "En ese cielo imaginado, cada pensamiento puede ser una pequeña estrella. Su luz no exige respuesta. No tienes que apagar las estrellas ni seguirlas. Deja que la linterna ilumine suavemente el punto elegido. Si la imagen desaparece, quédate con el sonido, el punto o el silencio reales.",
      "Tal vez la torre esté tranquila mientras las estrellas siguen brillando. Esa es la pequeña magia de la metáfora: la atención puede descansar aunque el mundo continúe. No necesitas ver nada especial. Deja la linterna cerca mientras concedo a estos instantes un poco de silencio."
    ]
  ]
}
const practiceTitles={
  "mira": [
    "Комната, где вас ждут",
    "The Room That Welcomes You",
    "La habitación que te acoge"
  ],
  "max": [
    "Доспехи у порога",
    "Armor at the Door",
    "La armadura en el umbral"
  ],
  "harry": [
    "Эксперимент с лёгкостью",
    "The Ease Experiment",
    "El experimento de la ligereza"
  ],
  "genie": [
    "Сад тысячи красок",
    "The Garden of a Thousand Colors",
    "El jardín de los mil colores"
  ],
  "alex": [
    "Режим «Не сейчас»",
    "Not Now Mode",
    "Modo «Ahora no»"
  ],
  "sofia": [
    "На своей стороне",
    "On Your Own Side",
    "De tu propio lado"
  ],
  "merlin": [
    "Магический фонарь и звёздная башня",
    "The Magic Lantern and the Star Tower",
    "La linterna mágica y la torre de las estrellas"
  ]
}
const practiceOffers={
  "mira": [
    "Предложите образ уютной комнаты, в которой человек может опереться на реальную поверхность и ничего не заслуживать; образ необязателен.",
    "Offer a welcoming room in which the participant can receive ordinary physical support without earning it; imagery is optional.",
    "Propón una habitación acogedora donde recibir apoyo físico sin tener que merecerlo; la imagen es opcional."
  ],
  "max": [
    "Предложите символически оставить один элемент доспехов у порога и дать выбранной части тела отдых без усилия; образ необязателен.",
    "Offer the optional metaphor of leaving one piece of armor at a doorway and letting the chosen area rest passively.",
    "Propón, como metáfora opcional, dejar una pieza de armadura en el umbral y descansar la zona elegida sin esfuerzo."
  ],
  "harry": [
    "Предложите маленький эксперимент: заметить момент отпускания после очень лёгкого движения или без напряжения, если выбран пассивный отдых.",
    "Offer a tiny experiment: notice the moment of release after a very gentle movement, or without tensing if passive rest was chosen.",
    "Propón un pequeño experimento: notar el momento de soltar tras un movimiento muy suave, o sin tensión si eligió descansar."
  ],
  "genie": [
    "Предложите воображаемый сад с фонтаном и одной выбранной чувственной деталью либо реальную деталь рядом; без требования что-либо визуализировать.",
    "Offer an imagined garden with a fountain and one chosen sensory detail, or an actual nearby detail, without requiring visualization.",
    "Propón un jardín imaginado con una fuente y un detalle sensorial elegido, o un detalle real cercano, sin exigir visualizar."
  ],
  "alex": [
    "Предложите практику когнитивной паузы: замечать мысли и мягко оставлять их без ответа словами «не сейчас», без анализа или планирования.",
    "Offer a cognitive pause: notice thoughts and leave them unanswered with 'not now', without analyzing or planning.",
    "Propón una pausa cognitiva: notar los pensamientos y dejarlos sin respuesta con «ahora no», sin analizar ni planificar."
  ],
  "sofia": [
    "Предложите опыт внутреннего гостеприимства: выбранная добрая фраза, мягкая поза или тишина без принуждения к теплу.",
    "Offer an experience of inner hospitality: the chosen kind phrase, comfortable posture or quiet, without forcing warmth.",
    "Propón una experiencia de hospitalidad interior: la frase amable, postura cómoda o silencio elegidos, sin forzar calidez."
  ],
  "merlin": [
    "Предложите символическое путешествие в звёздную башню Мерлина: фонарь как образ свободного внимания, мысли как звёзды; можно вместо образа выбрать реальный звук, предмет или тишину. Это метафора, не сверхъестественное действие.",
    "Offer a symbolic journey to Merlin's star tower: a lantern for free attention and thoughts as stars; a real sound, visible point or quiet is equally valid. This is a metaphor, not a supernatural act.",
    "Propón un viaje simbólico a la torre de Merlín: una linterna para la atención libre y los pensamientos como estrellas; un sonido real, un punto visible o el silencio también valen. Es una metáfora, no un acto sobrenatural."
  ]
}
export function deepRestPracticeTitle(coachId,locale,releaseId){if(releaseId===VARIED_REST_RELEASE)return variedRestCoursePractice(coachId,locale)?.title??null;const i=['ru','en','es'].indexOf(locale);return i<0||!Object.hasOwn(practiceTitles,coachId)?null:practiceTitles[coachId][i]}
export function deepRestPracticeOffer(coachId,locale,releaseId){if(releaseId===VARIED_REST_RELEASE){const p=variedRestCoursePractice(coachId,locale);return p?p.methodLabel+'. '+p.perspective:null;}const i=['ru','en','es'].indexOf(locale);return i<0||!Object.hasOwn(practiceOffers,coachId)?null:practiceOffers[coachId][i]}
export const deepRestCoachIds=Object.freeze(Object.keys(scripts))
export function deepRestScript(coachId,locale,releaseId){if(releaseId===VARIED_REST_RELEASE)return variedRestCoursePractice(coachId,locale)?.blocks.slice()??null;const i=['ru','en','es'].indexOf(locale);return i<0||!Object.hasOwn(scripts,coachId)?null:scripts[coachId][i].slice()}
export const isDeepRestRelease=id=>id===DEEP_REST_RELEASE||id===VARIED_REST_RELEASE
export const isDeepRestSpec=spec=>isDeepRestRelease(spec?.releaseId)&&deepRestCoachIds.includes(spec.coachId)
export const deepRestQuestion=locale=>locale==='ru'?'Готовы завершить эту практику сейчас?':locale==='en'?'Are you ready to finish this practice now?':'¿Estás listo para terminar esta práctica ahora?'
// A readiness answer can only bind to a standalone closing question. A
// rating request or another question in the same audible turn is not consent.
const finishNorm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[¿?？.,!…:;«»“”"’']/gu,' ').replace(/\s+/gu,' ').trim()
// A narrowly verified alternative for the coach's informal Russian wording.
export function deepRestFinishQuestionMatches(text,locale){
 const actual=finishNorm(text)
 return actual===finishNorm(deepRestQuestion(locale))||locale==='ru'&&
  /^(?:скажи )?готова? завершить эту практику сейчас$/u.test(actual)
}
export function deepRestStandaloneFinishTurn(text,locale){
 if(typeof text!=='string'||!text.trim())return false
 const spoken=text.trim(),last=spoken.split(/(?<=[.!…?？])\s+/u).at(-1)
 if(!deepRestFinishQuestionMatches(last,locale))return false
 const prefix=spoken.slice(0,spoken.length-last.length)
 if(/[?？¿«»"“”„]/u.test(prefix)||/[«»"“”„]/u.test(last)||
  (locale==='ru'&&/(?:например|если бы|цитир|не спрашива|не нужно отвечать)/iu.test(prefix)))return false
 const request={ru:/(?:отметьте|оцените|назовите|скажите|укажите|введите|оценить|поставьте)/iu,en:/\b(?:rate|enter|say|give|tell|mark|choose|select)\b/iu,es:/\b(?:valora|califica|indica|dime|di|marca|introduce|elige)\b/iu}[locale]
 const measure={ru:/(?:напряжен|напряжён|балл|цифр|числ|шкал|нуля|десят|0|10)/iu,en:/\b(?:tension|number|score|rating|scale|zero|ten|0|10)\b/iu,es:/(?:tensi[oó]n|n[uú]mero|puntuaci[oó]n|escala|cero|diez|0|10)/iu}[locale]
 return !(request?.test(prefix)&&measure?.test(prefix))
}
export const deepRestRatingInvite=(locale,when)=>locale==='ru'?(when==='before'?'Если хотите, отметьте на экране уровень напряжения от нуля до десяти: ноль — нет напряжения, десять — максимальное. Называть число вслух не нужно.':'Если хотите, отметьте на экране уровень того же напряжения от нуля до десяти сейчас. Называть число вслух не нужно.'):locale==='es'?(when==='before'?'Si quieres, valora la tensión en pantalla de cero (ninguna) a diez (máxima). No hace falta decir el número en voz alta.':'Si quieres, valora ahora la misma tensión en pantalla de cero a diez. No hace falta decir el número en voz alta.'):(when==='before'?'If you wish, rate tension on screen from zero (none) to ten (maximum). There is no need to say the number aloud.':'If you wish, rate the same tension on screen now, from zero to ten. There is no need to say the number aloud.')
export function deepRestBudget(elapsed,remaining){if(!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(remaining)||remaining<0)return null;const n=Math.min(245-elapsed,remaining-55);return n<120?null:Math.min(180,n)}
export function deepRestCloseAllowed(spec,snapshot,cursor){if(!isDeepRestSpec(spec))return true;const rows=snapshot?.rows??[];const row=id=>rows.find(r=>r.fieldId===id);return (cursor==='complete'&&row(DEEP_REST_FIELD)?.status==='candidate'&&row(DEEP_REST_FIELD)?.value===(spec.locale==='ru'?'Завершить':'Finish'))||['start_permission','practice_permission'].some(id=>row(id)?.status==='skipped'||(row(id)?.status==='candidate'&&row(id)?.value===(spec.locale==='ru'?'Нет':'No')))||row('neutral_anchor')?.status==='skipped'}
export function deepRestInstruction(coachId,locale){return 'DEEP REST RELEASE: signature practice — '+deepRestPracticeTitle(coachId,locale)+'. Before the exact, separate existing practice-permission question, briefly introduce this named experience in the selected language using this offer as the one relevant character observation: '+deepRestPracticeOffer(coachId,locale)+' Preserve the verified neutral variant and make every image optional. If imagery is unwelcome, use the literal selected anchor or rest; never force or imply supernatural effects. These release-specific blocks take precedence over older generic practice descriptions, without changing consent, pacing, safety or historical pins. Speak the three authored immersion blocks separately, slowly, about 75–95 words per minute, with real quiet space. No questions, return to the room, feedback or farewell until the application pacing return cue (at least 120 seconds of actual guided rest, target 150 seconds) unless the person explicitly stops or feels uncomfortable. If insufficient time do not compress the practice. The first-party private rating UI is independent of the voice model; do not ask for a personal rating in a spoken permission turn. After returning ask how the person feels, listen and acknowledge. Do not combine any rating request with the finish question. Ask exactly '+deepRestQuestion(locale)+' as the sole question of its own audible turn; wait for affirmative readiness before farewell. If not ready, leave quiet space without pressure. Explicit stop takes priority. Never request personal scores aloud or invent results. Authored blocks: '+deepRestScript(coachId,locale).join(' | ')}
