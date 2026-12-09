import {PRO_RELAX_INTEGRATION as previousIntegration} from './pro-relax-imagery.mjs'
export const PRO_RELAX_RESOURCE_VERSION='hh-pro-relax-resource-v3'
const langs=['en','ru','es']
const L=a=>Object.freeze(Object.fromEntries(langs.map((l,i)=>[l,a[i]])))
const common=L(["Resource-first guided imagery inspired by Guided Affective Imagery (AI wellness support, not psychotherapy). After explicit method consent, use a slow warm meditation voice. Invite, never command; one cue at a time. Allow real pauses of 15–30 seconds and quiet intervals of 45–90 seconds if welcome. Standard 12-minute practice: 1 minute orientation; 2 minutes letting the image emerge; 3 minutes gentle sensory exploration; 4 minutes quiet contemplation of the client-chosen resource quality, alternating silence with brief responsive guidance; 1 minute anchoring; 1 minute return. Relaxed Style 18 minutes: 1+3+4+7+2+1 minutes respectively. No pressure to fill the silence, analyse problems, recall stress, intensify emotion, interpret symbols, force breathing or closed eyes. External/nonvisual support is equally valid. Stop on refusal or rising distress, return to present, offer human support; never shorten safe return. If the client speaks, listen and reflect before the next invitation.","Ресурсная имагинация и созерцание по мотивам символдрамы (ИИ-поддержка благополучия, не психотерапия). После отдельного согласия — медленный тёплый медитативный голос. Приглашайте, не командуйте; одна реплика за раз. Реальные паузы 15–30 секунд и тихие интервалы 45–90 секунд, если комфортно. Standard: 12 минут практики — 1 мин ориентация, 2 мин возникновение образа, 3 мин мягкое чувственное исследование, 4 мин созерцание выбранного ресурсного качества с чередованием тишины и коротких откликающихся реплик, 1 мин закрепление, 1 мин возвращение. Relaxed Style: 18 минут — соответственно 1+3+4+7+2+1 мин. Не заполняйте тишину вопросами, не анализируйте проблемы, не вызывайте стресс, не усиливайте эмоции, не толкуйте символы, не форсируйте дыхание или закрывание глаз. Внешняя/невизуальная опора равноценна. При отказе или росте дистресса остановитесь, верните внимание к настоящему, предложите поддержку человека; не сокращайте безопасное возвращение. Если клиент говорит, выслушайте и отразите перед следующей репликой.","Imaginación de recursos y contemplación inspiradas en KIP (bienestar con IA, no psicoterapia). Tras permiso separado, voz meditativa lenta y cálida. Invita, no ordenes; una indicación a la vez. Pausas reales de 15–30 segundos e intervalos de silencio de 45–90 segundos si son bienvenidos. Standard: 12 minutos: 1 orientación, 2 aparición de imagen, 3 exploración sensorial suave, 4 contemplación de la cualidad elegida con silencio y guía breve, 1 anclaje, 1 regreso. Relaxed Style: 18 minutos, respectivamente 1+3+4+7+2+1. No llenes el silencio, analices problemas, evoques estrés, intensifiques emociones, interpretes símbolos ni fuerces respiración u ojos cerrados. Apoyo externo/no visual igualmente válido. Ante rechazo o malestar creciente, para, orienta al presente y ofrece apoyo humano; no acortes el regreso. Si habla, escucha y refleja antes de invitar de nuevo."])
const result=L(["Personal resource image, felt quality and recall cue","Личный ресурсный образ, пережитое качество и ключ возвращения","Imagen de recurso, cualidad vivida y señal para recordarla"])
export const PRO_RELAX_RESOURCE_FIELDS=Object.freeze(["resource_image","resource_detail","resource_feeling","resource_quality","resource_recall_cue"])
const rows=[
  [
    [
      "My safety",
      "Моя безопасность",
      "Mi seguridad"
    ],
    [
      "Protected place",
      "Защищённое место",
      "Lugar protegido"
    ],
    [
      "What quality of protection or support would you welcome today?",
      "Какого ощущения защищённости или опоры вам хотелось бы сегодня?",
      "¿Qué sensación de protección o apoyo te gustaría hoy?"
    ],
    [
      "A place of one's own can offer room to rest, without having to solve anything.",
      "В своём пространстве можно дать себе время на отдых, ничего не решая.",
      "Un lugar propio puede ofrecer espacio para descansar sin resolver nada."
    ],
    [
      "Invite a real or imagined place where the person would like to spend time. Let distance, entrances and surroundings be theirs. Ask what detail gives even a little comfort and whether anything would make it more welcoming. Stay with the chosen quality for several quiet intervals; no need to enter or feel safe. If the place is uncomfortable, leave the image and use a present neutral anchor.",
      "Предложите реальное или воображаемое место, где хотелось бы побыть. «Какое пространство вам было бы приятно сейчас?» Не задавайте сюжет. По отклику уточните одну деталь, возможность входа и выхода. «Что здесь помогает вам чувствовать себя чуть защищённее, если что-то помогает?» Дайте несколько длинных тихих интервалов, чтобы побыть с этим качеством. Входить и чувствовать безопасность необязательно; если образ неприятен, вернитесь к нейтральной внешней опоре.",
      "Invita a un lugar real o imaginado donde le gustaría estar. Deja que elija distancia, entradas y entorno. Pregunta qué detalle aporta algo de comodidad o qué lo haría acogedor. Permite varios intervalos de silencio con esa cualidad; no es necesario entrar ni sentirse a salvo. Si incomoda, abandona la imagen y usa un apoyo neutro presente."
    ]
  ],
  [
    [
      "My rest",
      "Мой глубокий отдых",
      "Mi descanso"
    ],
    [
      "Warm spring",
      "Тёплый источник",
      "Manantial cálido"
    ],
    [
      "What kind of rest or comfort would feel welcome?",
      "Какого отдыха или ощущения комфорта вам сейчас хочется?",
      "¿Qué tipo de descanso o comodidad te gustaría?"
    ],
    [
      "Rest does not have to be earned; comfort can be small and unforced.",
      "Отдых не нужно заслуживать; даже небольшой комфорт имеет значение.",
      "No hay que ganarse el descanso; una pequeña comodidad cuenta."
    ],
    [
      "Offer a warm spring, a comfortable shore or another sensory image. Invite the person to choose temperature, distance and sound, and simply spend time there. Notice any welcome sensation of warmth, ease or spaciousness if it arises; otherwise stay with the neutral scene. Do not search for tension, painful body regions or a release. Allow natural breathing and several periods of uninterrupted rest.",
      "Предложите тёплый источник, удобный берег или иной приятный чувственный образ. «Каким вам хотелось бы ощутить это место?» Клиент выбирает температуру, дистанцию и звук. Можно просто находиться рядом и отдыхать. Если возникает тепло, лёгкость или простор, предложите побыть с этим ощущением; иначе — с нейтральной деталью. Не ищите зажимы, боль или обязательное расслабление. Естественное дыхание, несколько периодов непрерывного отдыха.",
      "Ofrece un manantial cálido, una orilla cómoda u otra imagen sensorial. Deja elegir temperatura, distancia y sonido, y estar allí. Nota calor, alivio o amplitud si surgen; si no, permanece con el detalle neutro. No busques tensión, dolor ni liberación obligatoria. Respiración natural y varios periodos de descanso continuo."
    ]
  ],
  [
    [
      "My joy and nourishment",
      "Моя радость и наполненность",
      "Mi alegría y plenitud"
    ],
    [
      "Flowering meadow",
      "Цветущий луг",
      "Pradera florida"
    ],
    [
      "What feeling of ease, beauty or pleasure would you like to make room for?",
      "Какому ощущению лёгкости, красоты или удовольствия хотелось бы дать место?",
      "¿A qué sensación de ligereza, belleza o placer te gustaría dar espacio?"
    ],
    [
      "Small pleasant or neutral experiences can be worth noticing without demanding happiness.",
      "Даже маленькое приятное или нейтральное переживание достойно внимания; радость не обязательна.",
      "Vale la pena notar experiencias pequeñas agradables o neutras sin exigir alegría."
    ],
    [
      "Invite a meadow or another preferred landscape. Ask which colours, scents, sounds or textures the person enjoys, one at a time. Let them choose a place to sit, walk or observe. Spend quiet time with any gentle feeling of delight, curiosity or contentment they actually notice. If no pleasant feeling arises, stay with a neutral detail or stop. Ask what this experience offers them, not what is wrong.",
      "Предложите луг или иной пейзаж. «Какая деталь притягивает ваше внимание?» По желанию — цвет, запах, звук или фактура, по одной детали. Клиент сам выбирает, сидеть, гулять или наблюдать. Дайте время побыть с возникшим удовольствием, любопытством, лёгкостью или просто нейтральным ощущением. Если приятного чувства нет, не внушайте его. «Что вам даёт возможность просто побыть здесь?» Не переходите к анализу трудностей.",
      "Invita a una pradera u otro paisaje. Pregunta por colores, aromas, sonidos o texturas agradables, de uno en uno. Deja elegir sentarse, pasear u observar. Permite silencio con alegría, curiosidad o calma si aparecen; si no, usa un detalle neutro o para. Pregunta qué aporta la experiencia, no qué está mal."
    ]
  ],
  [
    [
      "My stability",
      "Моя устойчивость",
      "Mi estabilidad"
    ],
    [
      "Mountain and solid earth",
      "Гора и прочная земля",
      "Montaña y tierra firme"
    ],
    [
      "What quality of steadiness would feel useful now?",
      "Какого ощущения устойчивости вам хотелось бы сейчас?",
      "¿Qué cualidad de estabilidad te sería útil ahora?"
    ],
    [
      "Steadiness may be experienced through contact with something reliable, without effort.",
      "Устойчивость можно почувствовать рядом с чем-то надёжным, без усилий.",
      "La estabilidad puede sentirse junto a algo firme, sin esfuerzo."
    ],
    [
      "Invite a mountain seen from a comfortable distance, solid ground or a neutral object. No climbing or heights are required. Ask what detail suggests steadiness to the person, without interpreting rock or earth. Invite quiet contemplation of the chosen detail and optional contact with chair or floor. Allow rest rather than effort; ask whether any quality feels worth remembering.",
      "Предложите гору, видимую с удобной дистанции, прочную землю или нейтральный предмет. Подниматься и находиться на высоте не нужно. «Какая деталь кажется вам надёжной, если такая есть?» Не толкуйте камень или землю. Дайте время созерцать выбранную деталь и, если удобно, замечать опору стула или пола. Не требуйте усилий. «Есть ли качество, которое хочется сохранить?»",
      "Invita a una montaña vista desde una distancia cómoda, tierra firme u objeto neutro. No hace falta subir ni estar en altura. Pregunta qué detalle sugiere estabilidad sin interpretar roca ni tierra. Permite contemplarlo y notar la silla o suelo si es cómodo. No exijas esfuerzo; pregunta qué cualidad querría recordar."
    ]
  ],
  [
    [
      "My protected space",
      "Моё защищённое пространство",
      "Mi espacio protegido"
    ],
    [
      "Protected garden",
      "Защищённый сад",
      "Jardín protegido"
    ],
    [
      "What kind of personal space would feel comfortable today?",
      "Какое личное пространство было бы вам приятно сегодня?",
      "¿Qué tipo de espacio personal te resultaría cómodo?"
    ],
    [
      "Personal space can be a source of calm and freedom to choose.",
      "Личное пространство может давать спокойствие и свободу выбора.",
      "El espacio personal puede aportar calma y libertad de elegir."
    ],
    [
      "Invite a garden, courtyard or private space. The person chooses its size, boundaries, entrance, privacy and optional company. Ask how they would arrange the space for rest, not what they must defend against. Spend quiet time in the preferred spot; allow changing or leaving it at any moment. No intrusive figures, confrontation or rehearsal of conflict. Identify a small reminder of the chosen privacy or freedom.",
      "Предложите сад, двор или личное пространство. Клиент выбирает размер, границы, вход, уединение или компанию. «Как вам хотелось бы устроить это место, чтобы в нём можно было отдыхать?» Не спрашивайте, от кого защищаться. Побудьте в выбранной части сада, оставляя свободу изменить образ или выйти. Без вторжения, конфликтов и репетиций отказа. Найдите по желанию небольшое напоминание о пережитой свободе и защищённости.",
      "Invita a un jardín, patio o espacio privado. La persona elige tamaño, límites, entrada, intimidad y compañía opcional. Pregunta cómo lo organizaría para descansar, no de qué debe defenderse. Permite silencio en el lugar elegido, cambiarlo o salir. Sin figuras intrusivas ni conflictos. Elige un pequeño recordatorio de intimidad o libertad."
    ]
  ],
  [
    [
      "My vitality",
      "Моя жизненная сила",
      "Mi vitalidad"
    ],
    [
      "Tree of life",
      "Дерево жизни",
      "Árbol de la vida"
    ],
    [
      "What quality of vitality or nourishment would you welcome?",
      "Какого качества жизненной силы или наполненности вам хотелось бы?",
      "¿Qué cualidad de vitalidad o plenitud te gustaría?"
    ],
    [
      "Vitality can be quiet and gentle; it does not require pushing oneself.",
      "Жизненная сила может быть спокойной и мягкой; для неё не нужно себя подгонять.",
      "La vitalidad puede ser tranquila y suave, sin exigirse más."
    ],
    [
      "Invite a tree or another living image chosen by the person. Let them observe from a comfortable distance and choose a detail of growth, shade, light or texture. Ask what quality, if any, feels nourishing and how it is experienced. Allow quiet contemplation and optional felt sense; no need to absorb energy or feel stronger. Choose one comfortable reminder for everyday life.",
      "Предложите дерево или другой живой образ. Пусть клиент наблюдает с удобной дистанции и выбирает деталь: свет, тень, фактуру, движение или рост. «Какое качество этого образа вам хотелось бы почувствовать?» «Как оно переживается, если откликается?» Оставьте время созерцанию и добровольному телесному отклику. Не утверждайте передачу энергии и не требуйте прилива сил. Выберите комфортное напоминание на каждый день.",
      "Invita a un árbol u otra imagen viva elegida. Permite observar a distancia cómoda y elegir un detalle de crecimiento, sombra, luz o textura. Pregunta qué cualidad resulta nutritiva y cómo se vive, si aparece. Contemplación tranquila y sensación opcional, sin exigir absorber energía ni sentirse fuerte. Elige un recordatorio cotidiano cómodo."
    ]
  ],
  [
    [
      "My warmth and support",
      "Моё тепло и поддержка",
      "Mi calidez y apoyo"
    ],
    [
      "Kind presence",
      "Доброжелательное присутствие",
      "Presencia amable"
    ],
    [
      "What kind of gentle support would you welcome, if any?",
      "Какой бережной поддержки вам хотелось бы, если она сейчас нужна?",
      "¿Qué tipo de apoyo amable te gustaría, si lo deseas?"
    ],
    [
      "Support can be felt in companionship, nature, a symbol or peaceful solitude.",
      "Поддержка может переживаться в присутствии другого, природы, символа или спокойного уединения.",
      "El apoyo puede sentirse en compañía, naturaleza, un símbolo o soledad tranquila."
    ],
    [
      "Invite an optional kind presence: a person of their own choosing, animal, natural element, symbol or no figure at all. Do not introduce relatives, deceased people, spiritual entities or contact. The person controls distance and interaction. Ask what quality of kindness or company is welcome, if any, and allow silence. If the image is uncomfortable or grief arises, leave it and orient to the room; offer human support if appropriate.",
      "Предложите необязательный образ доброжелательного присутствия: выбранный самим клиентом человек, животное, природа, символ или спокойное уединение. Не вводите родственников, умерших людей, духовных сущностей и прикосновений. Клиент определяет дистанцию и контакт. «Что в таком присутствии было бы для вас поддерживающим?» Оставьте время теплу или тишине, если они возникают. При дискомфорте или горе выйдите из образа, вернитесь к комнате, при необходимости предложите поддержку человека.",
      "Invita a una presencia amable opcional: persona elegida, animal, naturaleza, símbolo o ninguna figura. No introduzcas familiares, fallecidos, entidades espirituales ni contacto. La persona controla distancia e interacción. Pregunta qué cualidad de compañía sería bienvenida y deja silencio. Si incomoda o surge duelo, abandona la imagen, orienta al entorno y ofrece apoyo humano si procede."
    ]
  ],
  [
    [
      "My inner resource sanctuary",
      "Моё пространство восстановления",
      "Mi refugio de recursos"
    ],
    [
      "Inner sanctuary",
      "Внутреннее святилище",
      "Refugio interior"
    ],
    [
      "Which resource quality would you like to keep accessible?",
      "Какое ресурсное качество вам хотелось бы сохранить доступным?",
      "¿Qué cualidad de apoyo te gustaría conservar accesible?"
    ],
    [
      "An inner refuge can be personal and flexible, without requiring every practice to have worked.",
      "Внутреннее убежище может быть личным и гибким; не обязательно, чтобы все практики подошли.",
      "Un refugio interior puede ser personal y flexible, sin exigir que todas las prácticas hayan funcionado."
    ],
    [
      "Invite an inner sanctuary, a home, garden or any chosen neutral place; no religious meaning or entry required. With fresh permission recall only confirmed comfortable resources from earlier sessions. Let the person choose one or two images, sensations or qualities and arrange them freely. Allow extended quiet contemplation and ask what to retain or leave out. Choose an optional reminder and real-world support. If earlier resources are unavailable, discover one new comfortable detail without inventing history.",
      "Предложите внутреннее святилище — дом, сад, убежище или любое выбранное место без обязательного религиозного смысла. С новым согласием вспомните лишь подтверждённые комфортные ресурсы прошлых встреч. Клиент выбирает один-два образа, ощущения или качества и свободно размещает их. Дайте время созерцать; уточните, что сохранить и что исключить. По желанию выберите напоминание и реальную поддержку. Если предыдущих данных нет, найдите новую комфортную деталь, не выдумывая историю.",
      "Invita a un refugio interior, hogar, jardín o lugar neutro elegido, sin significado religioso ni entrada obligatorios. Con permiso nuevo recuerda solo recursos cómodos confirmados. Deja elegir una o dos imágenes, sensaciones o cualidades y disponerlas libremente. Permite contemplación prolongada; pregunta qué conservar u omitir. Elige recordatorio y apoyo real opcionales. Si no hay datos anteriores, descubre un detalle nuevo sin inventar historia."
    ]
  ]
]
export const PRO_RELAX_RESOURCE_LESSONS=Object.freeze(rows.map((row,i)=>{const [title,motif,question,view,practice]=row.map(L);return Object.freeze({id:'advanced_stress_0'+(i+1),title,motif,question,view,practice:L(langs.map(l=>motif[l]+'. '+common[l]+' '+practice[l])),result,fields:PRO_RELAX_RESOURCE_FIELDS})}))
export const PRO_RELAX_TIMING=Object.freeze({1200:Object.freeze([0,40,65,80,130,160,220,255,300,1020,1200]),1800:Object.freeze([0,60,100,120,200,240,350,420,480,1560,1800])})
const reflection=L(["Ask what the client actually experienced, which detail and quality they would retain, and whether a gentle reminder is welcome. Ask only one question at a time; no demand to complete the resource record. ","Спросите о реально пережитом: какую деталь и качество хочется сохранить, нужен ли мягкий ключ возвращения. По одному вопросу, не требуйте заполнения всех полей. ","Pregunta qué vivió realmente, qué detalle y cualidad conservaría y si desea un recordatorio suave. Una pregunta a la vez; no exijas completar el registro. "])
export const PRO_RELAX_RESOURCE_INTEGRATION=L(langs.map(l=>reflection[l]+previousIntegration[l]))
