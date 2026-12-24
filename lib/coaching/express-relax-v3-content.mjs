// Frozen v3 editorial content for immutable private template pins and historical notes. Never use for a new exercise.
const T=(en,ru,es)=>Object.freeze({en,ru,es})
const lesson=(coachId,methodId,title,description,insight,cue,fields)=>Object.freeze({
 id:'express_relax_'+coachId,coachId,methodId,title,description,insight,cue,fields:Object.freeze(fields),durationSeconds:180
})
export const EXPRESS_RELAX_ID='express-relax'
export const EXPRESS_RELAX_VERSION='hh-express-relax-v3'
export const EXPRESS_RELAX_LESSONS=Object.freeze([
 lesson('mira','external-grounding',T('My Ground','Моя опора','Mi apoyo'),
  T('Notice contact with the floor or chair.','Почувствовать опору стоп или стула.','Nota el apoyo de los pies o de la silla.'),
  T('You do not have to hold everything at once.','Не обязательно удерживать всё сразу.','No tienes que sostenerlo todo a la vez.'),
  'Warm, gentle delivery. Notice one neutral object and the contact of feet or seat with a surface. Allow natural breathing and quiet pauses. Offer an external anchor instead of body focus.', ['bodyArea','anchorType','noticedChange']),
 lesson('harry','gentle-muscle-release',T("Body Relaxation","Расслабление тела","Relajación corporal"),
  T("Let your muscles rest without effort.","Позволить мышцам отдохнуть без усилий.","Deja que los músculos descansen sin esfuerzo."),
  T("Strength includes letting your body rest.","Сила — это и умение давать телу отдых.","La fuerza también consiste en dejar descansar el cuerpo."),
  "Friendly, reassuring and slow. Rest hands on a surface; let shoulders and jaw settle naturally. Do not prescribe tension, stretching, exercise, breath control or painful movement. Leave quiet pauses.", ["muscleArea","releaseVariant","noticedContrast"]),
 lesson('sofia','self-compassion',T("Kindness to Myself","Тепло к себе","Amabilidad conmigo"),
  T("A moment of emotional acceptance and kindness.","Минута эмоционального отдыха и доброты к себе.","Un momento de descanso emocional y amabilidad."),
  T("You can be kind to yourself without fixing every feeling.","Можно быть к себе бережнее, не исправляя каждое чувство.","Puedes tratarte con amabilidad sin corregir cada emoción."),
  "Soft, accepting delivery. Invite a comfortable posture and a simple general phrase of kindness. Allow quiet. Do not require touch, disclosure, analysis or a positive emotion.", ["emotionLabel","supportivePhrase","feltResponse"]),
 lesson('alex','cognitive-rest',T("Rest from Thinking","Отдых от мыслей","Descanso de los pensamientos"),
  T("Take a break from planning, analyzing and deciding.","Отдохнуть от планирования, анализа и решений.","Descansa de planificar, analizar y decidir."),
  T("Your mind deserves an interval without decisions.","Ваш разум тоже заслуживает паузы без решений.","Tu mente también merece una pausa sin decisiones."),
  "Clear, unhurried and simple. Invite a temporary mental off-duty interval: nothing to plan, decide, sort, analyze or optimize. Use a neutral phrase 'not now' if thoughts arise, then allow silence. No tasks, lists, personal disclosure, thought suppression or homework.", ["mentalRestPreference","pausePhrase","mentalRestResponse"]),
 lesson('merlin','quiet-observation',T("Inner Silence","Внутренняя тишина","Silencio interior"),
  T("Observe passing thoughts without struggling with them.","Наблюдать мысли, не вступая с ними в борьбу.","Observa los pensamientos sin luchar contra ellos."),
  T("A thought can be noticed without following it.","Мысль можно заметить, не следуя за ней.","Puedes notar un pensamiento sin seguirlo."),
  "Low, calm, deep, measured and reflective delivery. Use a neutral sound or object; notice thoughts and return to the anchor without suppressing them. Leave genuine silence. No hypnosis, dissociation or forced imagery.", ["thoughtTheme","attentionAnchor","observedExperience"]),
 lesson('genie','pleasant-sensory-imagery',T('My Oasis','Мой оазис','Mi oasis'),
  T('Explore a neutral or pleasant sensory detail.','Заметить нейтральную или приятную деталь.','Explora un detalle sensorial neutro o agradable.'),
  T('There can be room for a little enjoyment without denying difficulty.','Можно оставить немного места радости, не отрицая сложности.','Puede haber espacio para disfrutar sin negar las dificultades.'),
  'Warm, light storytelling, never magical promises. Offer a neutral imagined garden, color or sound, or an ordinary object. Notice one comfortable detail; never insist on joy or personal memories.', ['resourceImageOrObject','sensoryDetail','resourceAction']),
 lesson('max','permission-to-rest',T("Permission to Rest","Право на отдых","Permiso para descansar"),
  T("Give yourself permission to do nothing for a moment.","Разрешить себе ненадолго ничего не делать.","Date permiso para no hacer nada por un momento."),
  T("Rest is not a reward you have to earn.","Отдых не нужно заслуживать.","No tienes que ganarte el descanso."),
  "Warm, straightforward, grounded confidence with a slow pace. Invite an entirely unproductive, comfortable pause: sit or lie comfortably if already safe, release the obligation to act, say 'I can simply rest' if welcome, then stay quietly present. No walking, staircase, steps, planning, notebook, action rehearsal, challenges or homework. Do not demand stillness or an improvement.", ["restPreference","restPermissionPhrase","restExperience"])
])

const openingCopy={
 "mira": [
  "Hello, I’m Mira, your AI coach. I work with stress through a sense of support and grounding. Are you ready to begin?",
  "Здравствуйте, я Мира, ваш ИИ-коуч. Я работаю со стрессом через ощущение опоры и контакт с телом. Готовы начать?",
  "Hola, soy Mira, tu coach de IA. Trabajo con el estrés a través del apoyo y el contacto con el cuerpo. ¿Quieres empezar?"
 ],
 "harry": [
  "Hello, I’m Harry, your AI coach. I help the body rest through gentle, effortless muscle relaxation. Are you ready to begin?",
  "Здравствуйте, я Гарри, ваш ИИ-коуч. Мой подход — дать мышцам отдохнуть, мягко и без усилия. Готовы начать?",
  "Hola, soy Harry, tu coach de IA. Ayudo al cuerpo a descansar con una relajación muscular suave y sin esfuerzo. ¿Quieres empezar?"
 ],
 "sofia": [
  "Hello, I’m Sofia, your AI coach. I work with stress through emotional acceptance and kindness toward yourself. Are you ready to begin?",
  "Здравствуйте, я София, ваш ИИ-коуч. Я работаю со стрессом через принятие эмоций и бережное отношение к себе. Готовы начать?",
  "Hola, soy Sofia, tu coach de IA. Trabajo con el estrés mediante la aceptación emocional y la amabilidad hacia ti. ¿Quieres empezar?"
 ],
 "alex": [
  "Hello, I’m Alex, your AI coach. My approach is a short break from thinking and making decisions. Are you ready to begin?",
  "Здравствуйте, я Алекс, ваш ИИ-коуч. Мой подход — дать разуму передышку от анализа и решений. Готовы начать?",
  "Hola, soy Alex, tu coach de IA. Mi enfoque es una pausa breve del análisis y las decisiones. ¿Quieres empezar?"
 ],
 "merlin": [
  "Hello, I’m Merlin, your AI coach. My approach is quiet, mindful observation without fighting thoughts. Are you ready to begin?",
  "Здравствуйте, я Мерлин, ваш ИИ-коуч. Мой подход — спокойное наблюдение за мыслями без борьбы с ними. Готовы начать?",
  "Hola, soy Merlin, tu coach de IA. Mi enfoque es observar los pensamientos con calma, sin luchar contra ellos. ¿Quieres empezar?"
 ],
 "genie": [
  "Hello, I’m Samir, your AI coach. I use gentle imagery and pleasant or neutral sensory details. Are you ready to begin?",
  "Здравствуйте, я Самир, ваш ИИ-коуч. Я использую мягкую визуализацию и приятные или нейтральные ощущения. Готовы начать?",
  "Hola, soy Samir, tu coach de IA. Uso imágenes suaves y sensaciones agradables o neutras. ¿Quieres empezar?"
 ],
 "max": [
  "Hello, I’m Max, your AI coach. My approach is giving yourself permission to rest without earning it. Are you ready to begin?",
  "Здравствуйте, я Макс, ваш ИИ-коуч. Мой подход — разрешить себе отдых без необходимости его заслуживать. Готовы начать?",
  "Hola, soy Max, tu coach de IA. Mi enfoque es darte permiso para descansar sin tener que ganártelo. ¿Quieres empezar?"
 ]
}
const offerCopy={
 "mira": [
  "I suggest a short exercise noticing support beneath your feet or seat.",
  "Предлагаю короткую практику ощущения опоры под стопами или телом.",
  "Te propongo un ejercicio breve para notar el apoyo de los pies o el asiento."
 ],
 "harry": [
  "I suggest letting your hands, shoulders or jaw rest without any effort.",
  "Предлагаю дать кистям, плечам или челюсти спокойно отдохнуть, без усилий.",
  "Te propongo dejar descansar las manos, los hombros o la mandíbula sin esfuerzo."
 ],
 "sofia": [
  "I suggest a brief pause with a kind, supportive phrase, without needing to change any feeling.",
  "Предлагаю короткую паузу с бережной поддерживающей фразой, без необходимости менять чувство.",
  "Te propongo una pausa breve con una frase amable, sin tener que cambiar ninguna emoción."
 ],
 "alex": [
  "I suggest a short interval with no planning, analyzing or decisions.",
  "Предлагаю короткую передышку без планов, анализа и решений.",
  "Te propongo una pausa breve sin planes, análisis ni decisiones."
 ],
 "merlin": [
  "I suggest a quiet exercise noticing thoughts and returning attention to a neutral anchor.",
  "Предлагаю спокойную практику наблюдения за мыслями и возвращения внимания к нейтральной опоре.",
  "Te propongo observar los pensamientos con calma y volver a un anclaje neutro."
 ],
 "genie": [
  "I suggest a brief visualization or noticing a pleasant or neutral detail nearby.",
  "Предлагаю короткую визуализацию или внимание к приятной либо нейтральной детали рядом.",
  "Te propongo una visualización breve o notar un detalle agradable o neutro."
 ],
 "max": [
  "I suggest a few moments of doing absolutely nothing, just resting.",
  "Предлагаю несколько мгновений ничего не делать, просто отдохнуть.",
  "Te propongo unos momentos sin hacer absolutamente nada, solo descansar."
 ]
}

const localized=(copy,coachId,locale)=>copy[coachId]?.[['en','ru','es'].indexOf(locale)]??null
export const expressRelaxOpening=(id,locale)=>localized(openingCopy,id,locale)
export const expressRelaxProposal=(id,locale)=>localized(offerCopy,id,locale)
