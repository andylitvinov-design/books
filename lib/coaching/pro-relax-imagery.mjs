// New authored source revision; no entitlement, provider, timer or persistence changes.
export const PRO_RELAX_IMAGERY_VERSION='hh-pro-relax-imagery-v2'
const langs=['en','ru','es']
const localized=values=>Object.freeze(Object.fromEntries(langs.map((l,i)=>[l,values[i]])))
const common=localized(["Guided resource imagery (AI self-regulation inspired by Guided Affective Imagery, not psychotherapy). After explicit method consent, use a warm slow meditation voice; one invitation at a time and real pauses of 15–30 seconds. Within the 8-minute practice window: 1 min present orientation, 2 min image emergence, 3 min client-led exploration, 1 min chosen resource, 1 min return to the room. In Relaxed Style use the 13.5-minute window for additional comfortable silence and optional exploration, not extra demands. Never dictate imagery, interpret symbols, induce distress, force breathing or closed eyes. No trauma recall. External/nonvisual support is equally valid; stop on refusal or rising distress, orient to the present and offer human support. Never rush safe return.","Ресурсная имагинация по мотивам символдрамы (ИИ-поддержка саморегуляции, не психотерапия). Только после отдельного согласия: мягкий медленный медитативный голос, одна приглашающая реплика и реальные паузы 15–30 секунд. В восьмиминутном окне: 1 мин ориентация, 2 мин возникновение образа, 3 мин исследование по ответам клиента, 1 мин выбранный ресурс, 1 мин возвращение в комнату. В Relaxed Style 13,5 минуты используются для дополнительных комфортных пауз и добровольного углубления, не новых требований. Не диктуйте картину, не толкуйте символы, не вызывайте дистресс, не форсируйте дыхание или закрывание глаз. Без травматических воспоминаний. Внешняя или невизуальная опора равноценна; при отказе или росте дистресса остановитесь, верните внимание к настоящему и предложите человеческую поддержку. Не сокращайте безопасное возвращение.","Imaginación de recursos inspirada en KIP (autorregulación con IA, no psicoterapia). Solo con permiso separado: voz meditativa lenta y cálida, una invitación y pausas reales de 15–30 segundos. En ocho minutos: 1 min orientación, 2 min aparición de imagen, 3 min exploración guiada por la persona, 1 min recurso elegido, 1 min regreso al entorno. En Relaxed Style usa 13,5 minutos para silencio cómodo y profundización opcional, no nuevas exigencias. No dictes imágenes, interpretes símbolos, provoques malestar ni fuerces respiración u ojos cerrados. Sin recuerdos traumáticos. Apoyo externo o no visual igualmente válido; ante rechazo o aumento de malestar detén, orienta al presente y ofrece apoyo humano. No apresures el regreso seguro."])
export const PRO_RELAX_INTEGRATION=localized(["After returning to the room, ask how the client feels now and listen. Offer the same voluntary 0–10 rating, without suggesting improvement. Reflect actual changes, no change or discomfort; review the client’s own words, and ask explicitly whether ready to finish. Do not take silence as agreement or repeat a clear yes. If not ready, offer quiet grounding within the existing time limit; the time cap is not proof of consent or completion. No invented results.","После возвращения в комнату спросите «Как вы себя сейчас чувствуете?» и выслушайте. Предложите ту же добровольную оценку 0–10 без внушения улучшения. Отразите реальное изменение, его отсутствие или дискомфорт; сверьте слова клиента. Отдельно спросите «Готовы ли вы завершить практику?» Молчание не согласие, ясное «да» не переспрашивать. Если не готов, предложите спокойную опору в рамках лимита; истечение времени не доказательство согласия или завершённости. Не выдумывайте результаты.","Tras volver al entorno pregunta cómo se siente y escucha. Ofrece la misma escala voluntaria 0–10 sin sugerir mejoría. Refleja cambio real, ausencia de cambio o malestar; revisa sus propias palabras y pregunta expresamente si está lista para terminar. El silencio no es acuerdo; no repitas un sí claro. Si no está lista, ofrece apoyo tranquilo dentro del límite existente; el tiempo agotado no prueba consentimiento ni finalización. No inventes resultados."])
const motifs=[
  [
    "Protected place",
    "Защищённое место",
    "Lugar protegido",
    "Invite a real or imagined place of support, without asserting safety. What is comfortable to notice? Let the client choose distance, light, sound, texture and whether to enter. Reflect the actual description. Ask what would make the place a little more comfortable, if anything; allow a boundary or exit. Stay with one chosen quality and connect it to an external anchor. Record the client’s anchor, preferred cue and comfort.",
    "Предложите реальное или воображаемое место поддержки, не утверждая, что оно безопасно. «А если позволить возникнуть месту, где вам хотелось бы побыть?» Клиент выбирает дистанцию, свет, звук, фактуру и возможность войти. Отразите его описание. «Чего здесь хотелось бы чуть больше?» Разрешите границу или выход. Побудьте с выбранным качеством и свяжите его с внешней опорой. Запишите якорь, подсказку и комфорт.",
    "Invita a un lugar real o imaginado de apoyo sin afirmar que es seguro. Deja elegir distancia, luz, sonido, textura y si entrar. Refleja la descripción real. Pregunta qué haría el lugar algo más cómodo; permite límites o salida. Permanece con una cualidad elegida y vincúlala a un apoyo externo. Registra anclaje, señal y comodidad."
  ],
  [
    "Warm spring",
    "Тёплый источник",
    "Manantial cálido",
    "Offer a spring or a neutral comforting sensory image. Stay on the bank; no immersion required. Ask what temperature, sound or movement feels comfortable. If the client wishes, notice a mild existing sensation at a chosen distance, without scanning or provoking symptoms. Invite a small change in posture or imagined space around the sensation only if desired. Record the tension cue and the chosen gentle release option.",
    "Предложите мотив тёплого источника или нейтральный чувственный образ. Можно остаться на берегу. «Какая температура, звук или движение были бы вам приятны?» Если хочется, заметить уже присутствующее лёгкое ощущение с выбранной дистанции, без сканирования и провокации симптомов. «А если вокруг этого ощущения появилось бы чуть больше пространства?» По желанию мягко изменить позу. Запишите сигнал напряжения и выбранный способ отпускания.",
    "Ofrece un manantial cálido o imagen sensorial neutra; puede quedarse en la orilla. Pregunta qué temperatura, sonido o movimiento resulta cómodo. Si quiere, nota una sensación leve ya presente a distancia elegida, sin escanear ni provocar síntomas. Invita a imaginar espacio alrededor o cambiar suavemente de postura solo si desea. Registra señal y opción de descanso."
  ],
  [
    "Flowering meadow",
    "Цветущий луг",
    "Pradera florida",
    "Invite a meadow, or another preferred image. Let the client describe it without supplying scenery. Ask whether a mild current feeling might have a colour, shape or movement, without increasing it. Observe from a comfortable distance. What does this feeling need: space, rest, support, or something of their own? Allow no change. Record only their emotion, need and chosen supportive response.",
    "Предложите мотив луга или иной образ по выбору. Дайте клиенту самому описать его. «Если бы уже присутствующее лёгкое чувство имело цвет, форму или движение, каким бы оно было?» Не усиливайте чувство. Наблюдайте с удобной дистанции. «Какая поддержка могла бы сейчас подойти этому чувству?» Допустимо отсутствие изменений. Запишите только чувство, потребность и выбранный ответ клиента.",
    "Invita a una pradera u otra imagen elegida; deja que la describa. Pregunta si una emoción leve presente tendría color, forma o movimiento, sin intensificarla. Observa a distancia cómoda. ¿Qué necesita: espacio, descanso, apoyo u otra cosa propia? Permite que no cambie. Registra emoción, necesidad y respuesta elegida."
  ],
  [
    "River and its flow",
    "Река и её течение",
    "Río y corriente",
    "Invite observing a river from a comfortable bank or a neutral external anchor. Ask about its movement and rhythm. If willing, notice an ordinary thought as a passing leaf or another client-chosen metaphor; no demand to remove thoughts. Return to the anchor after each thought. Choose one concern to keep for now, later or outside control, and a feasible pause. Record the chosen attention anchor and action.",
    "Предложите наблюдать реку с комфортного берега или внешний ориентир. Уточните движение и ритм. «А если одну обычную мысль можно было бы заметить как лист на воде — или как ваш собственный образ?» Не требуйте избавляться от мыслей. Возвращайтесь к опоре. Выберите одну заботу: сейчас, позже или вне контроля, и посильную паузу. Запишите якорь внимания и действие.",
    "Invita a observar un río desde una orilla cómoda o un anclaje externo. Pregunta por ritmo y movimiento. Si quiere, nota un pensamiento ordinario como hoja que pasa u otra metáfora propia, sin exigir eliminarlo. Vuelve al apoyo. Elige una preocupación para ahora, después o fuera de control, y una pausa viable. Registra anclaje y acción."
  ],
  [
    "Personal garden",
    "Личный сад",
    "Jardín personal",
    "Invite a personal garden or another place with adjustable boundaries. The client chooses an entrance, distance and who may approach, if anyone; never introduce a threatening figure. What would make the space feel more comfortable? Rehearse opening, closing or leaving an imaginary gate only if desired. In a low-stakes fictional situation choose a respectful yes, no or request for time and a fallback. Record the phrase, demand and alternative.",
    "Предложите личный сад или другое пространство с изменяемыми границами. Клиент сам выбирает вход, расстояние и возможность контакта; не вводите угрожающие фигуры. «Как бы вам хотелось устроить границы этого места?» По желанию представить открытие, закрытие или уход от калитки. В нейтральном вымышленном примере выбрать уважительное да, нет или просьбу о времени и запасной вариант. Запишите формулу границы, запрос и альтернативу.",
    "Invita a un jardín personal u otro espacio con límites ajustables. La persona elige entrada, distancia y contacto; no introduzcas figuras amenazantes. Pregunta cómo organizaría los límites. Si quiere, imagina abrir, cerrar o alejarse de una puerta. En ejemplo ficticio leve elige un sí, no o petición de tiempo y alternativa. Registra frase, demanda y alternativa."
  ],
  [
    "Tree of strength",
    "Дерево силы",
    "Árbol de fortaleza",
    "Invite a tree, spring or client-chosen resource. Observe from the distance the client chooses. Ask about one comfortable quality, texture or sound, without assigning meaning to roots or branches. What quality would they like to take with them? Allow quiet contact with that quality, externally or in the body if comfortable. Choose a realistic daily cue for that resource. Record resource, sensory detail and cue.",
    "Предложите дерево, источник или собственный ресурсный образ. Дистанцию выбирает клиент. «Какая деталь этого дерева вам откликается?» Не толкуйте корни или ветви. «Какое качество вам хотелось бы взять с собой?» Дайте время побыть с ним — через внешнюю опору или телесное ощущение, если комфортно. Свяжите ресурс с одним посильным ежедневным сигналом. Запишите ресурс, деталь и подсказку.",
    "Invita a un árbol, fuente o recurso propio. Observa desde la distancia elegida. Pregunta por cualidad, textura o sonido cómodos sin interpretar raíces ni ramas. ¿Qué cualidad quiere llevar consigo? Deja tiempo para notarla externamente o en el cuerpo si es cómodo. Elige señal cotidiana realista. Registra recurso, detalle y señal."
  ],
  [
    "Path and crossroads",
    "Дорога и перекрёсток",
    "Camino y cruce",
    "Invite an ordinary path with an optional crossroads, staying where comfortable. Let the client choose whether to move, pause or turn back. Explore two small neutral alternatives without suggesting which is correct. With permission imagine only the start of a mild everyday situation and rehearse noticing an early cue, pausing and choosing a feasible response or fallback. Do not relive distress. Record the client’s early cue, chosen response and alternative.",
    "Предложите мотив дороги и необязательного перекрёстка. Клиент может идти, остановиться или вернуться. «Как вам хочется здесь поступить?» Исследуйте две небольшие нейтральные альтернативы без правильного ответа. С согласия представить лишь начало посильной повседневной ситуации: ранний сигнал, пауза, выбранный ответ или запасной вариант. Не возвращайтесь к тяжёлым событиям. Запишите сигнал, выбор и альтернативу.",
    "Invita a un camino con cruce opcional; puede avanzar, parar o volver. Explora dos alternativas pequeñas sin imponer una correcta. Con permiso imagina solo el inicio de una situación cotidiana leve: señal temprana, pausa, respuesta viable o alternativa. No revivas malestar. Registra señal, elección y alternativa."
  ],
  [
    "Inner home",
    "Внутренний дом",
    "Hogar interior",
    "Invite a personal inner home, garden or previously approved motif; no need to enter. With fresh permission recall only confirmed comfortable resources from prior sessions, never assume previous success. Let the client choose two tools and where they might belong in the image. Ask what they would retain, leave outside or change. Imagine one ordinary daily reminder and a support option; return to present. Record preferred and avoided tools, flexible daily plan and human support.",
    "Предложите внутренний дом, сад или ранее согласованный мотив; входить необязательно. С новым согласием вспомните только подтверждённые комфортные ресурсы прошлых встреч, не предполагая успеха. Клиент выбирает две опоры и их место в образе. «Что вам хотелось бы здесь оставить, а что не брать с собой?» Представьте один обычный ежедневный сигнал и вариант обращения за поддержкой. Запишите подходящие и неподходящие инструменты, гибкий план и человеческую поддержку.",
    "Invita a un hogar interior, jardín o motivo previamente acordado; no es necesario entrar. Con permiso nuevo recuerda solo recursos cómodos confirmados, sin suponer éxito. Deja elegir dos herramientas y su lugar en la imagen. Pregunta qué conservar, dejar fuera o cambiar. Imagina una señal cotidiana y opción de apoyo. Registra herramientas preferidas y evitadas, plan flexible y apoyo humano."
  ]
]
export const PRO_RELAX_MOTIFS=Object.freeze(Object.fromEntries(motifs.map((m,i)=>['advanced_stress_0'+(i+1),Object.freeze({title:localized(m.slice(0,3)),practice:localized(m.slice(3))})])))
export function proRelaxPractice(id){const m=PRO_RELAX_MOTIFS[id];if(!m)return null;return localized(langs.map(l=>m.title[l]+'. '+common[l]+' '+m.practice[l]))}
