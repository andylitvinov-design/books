// Editorial course blueprint only. Not a runtime session template, checkout SKU,
// clinical assessment, entitlement, or evidence of completed sessions.
export const PSYCHOSOMATICS_ID='psychosomatics'
export const PSYCHOSOMATICS_DURATION_MINUTES=15
export const PSYCHOSOMATICS_PRICE_EUR=19.99
const T=(en,ru,es)=>Object.freeze({en,ru,es})
const row=(key,coachId,title,description,question,result,fields)=>Object.freeze({
 id:'psychosomatics_'+key,coachId,title,description,question,result,fields:Object.freeze(fields),durationSeconds:900
})
export const PSYCHOSOMATICS_SESSIONS=Object.freeze([
 row('body','mira',T('Body map','Карта тела','Mapa corporal'),
 T('Notice where, when and how sensations occur, without interpreting their medical cause.','Заметь, где, когда и как возникают телесные ощущения, не делая выводов об их медицинской причине.','Observa dónde, cuándo y cómo aparecen las sensaciones, sin interpretar su causa médica.'),
 T('What sensation would you like to explore today?','Какое телесное ощущение тебе хочется исследовать сегодня?','¿Qué sensación te gustaría explorar hoy?'),
 T('A personal map of sensations and their context','Личная карта ощущений и их контекста','Mapa personal de sensaciones y su contexto'),
 ['bodyArea','sensation','onsetAndDuration','context','intensity','whatHelps']),
 row('emotions','sofia',T('Emotional map','Карта эмоций','Mapa emocional'),
 T('Explore feelings and needs with kindness, including uncertainty.','Бережно исследуй чувства и потребности, оставляя место неопределённости.','Explora sentimientos y necesidades con amabilidad, dejando espacio para la incertidumbre.'),
 T('What emotions, if any, accompany this experience?','Какие эмоции, если они есть, сопровождают это переживание?','¿Qué emociones, si las hay, acompañan esta experiencia?'),
 T('Emotions, needs and helpful support','Эмоции, потребности и подходящая поддержка','Emociones, necesidades y apoyos útiles'),
 ['emotion','intensity','associatedContext','needs','support']),
 row('stress','harry',T('Stress responses','Стрессовые реакции','Respuestas al estrés'),
 T('Observe your own responses to everyday pressure and signs of relief.','Исследуй свои реакции на повседневную нагрузку и признаки облегчения.','Observa tus respuestas a la presión cotidiana y las señales de alivio.'),
 T('What happens in your body and behavior when pressure increases?','Что происходит с телом и поведением, когда нагрузка растёт?','¿Qué ocurre en tu cuerpo y tu conducta cuando aumenta la presión?'),
 T('A map of early signals and manageable responses','Карта ранних сигналов и посильных реакций','Mapa de señales tempranas y respuestas manejables'),
 ['trigger','earlySignal','response','duration','relief']),
 row('resources','genie',T('Energy and resources','Энергия и ресурсы','Energía y recursos'),
 T('Reflect on sleep, rest, daily rhythms and activities that feel supportive.','Исследуй сон, отдых, ритм дня и занятия, которые дают ощущение поддержки.','Reflexiona sobre sueño, descanso, ritmos diarios y actividades que te ayudan.'),
 T('When do you feel most rested or supported?','Когда ты чувствуешь себя наиболее отдохнувшим или получаешь поддержку?','¿Cuándo te sientes más descansado o acompañado?'),
 T('A realistic personal resource plan','Реалистичный план восстановления ресурсов','Plan personal y realista de recursos'),
 ['sleep','rest','energyPattern','resources','smallRecoveryAction']),
 row('relationships','alex',T('Relationships and boundaries','Отношения и границы','Relaciones y límites'),
 T('Explore everyday interactions and their possible association with tension.','Исследуй повседневные взаимодействия и их возможную связь с напряжением.','Explora las interacciones cotidianas y su posible relación con la tensión.'),
 T('In which interactions do you notice a change in how you feel?','В каких взаимодействиях ты замечаешь изменение своего состояния?','¿En qué interacciones notas cambios en cómo te sientes?'),
 T('A map of situations, boundaries and support options','Карта ситуаций, границ и возможностей поддержки','Mapa de situaciones, límites y opciones de apoyo'),
 ['interaction','observedResponse','boundary','supportOption','alternativeExplanation']),
 row('conflicts','merlin',T('Inner conflicts and beliefs','Внутренние конфликты и убеждения','Conflictos internos y creencias'),
 T('Notice competing priorities or beliefs without forcing an explanation or revisiting traumatic memories.','Заметь конкурирующие желания и убеждения без поиска обязательной причины и погружения в травматические воспоминания.','Observa prioridades o creencias en conflicto sin forzar explicaciones ni revivir recuerdos traumáticos.'),
 T('Are there different needs or priorities pulling you in different directions?','Есть ли разные потребности или приоритеты, которые тянут тебя в разные стороны?','¿Hay necesidades o prioridades que te llevan en direcciones distintas?'),
 T('A reflection on competing needs and personal choices','Размышление о противоречивых потребностях и личном выборе','Reflexión sobre necesidades en conflicto y decisiones personales'),
 ['competingNeeds','belief','context','choice','uncertainty']),
 row('integration','max',T('My personal map','Моя личная карта','Mi mapa personal'),
 T('Review the observations you chose to save and identify one achievable next step.','Обобщи наблюдения, которые ты решил сохранить, и выбери один посильный следующий шаг.','Revisa las observaciones que decidiste guardar y elige un próximo paso alcanzable.'),
 T('Which observations seem most useful to you, and what would you like to do next?','Какие наблюдения кажутся тебе наиболее полезными и что хочется сделать дальше?','¿Qué observaciones te parecen más útiles y qué te gustaría hacer después?'),
 T('A personal mind-body map and a flexible action plan','Личная карта связи тела и эмоций и гибкий план действий','Mapa personal de cuerpo y emociones y plan flexible de acción'),
 ['confirmedPatterns','strengths','openQuestions','nextAction','professionalSupport'])
])
const words={
 en:{title:'Psychosomatics',description:'Understand the language of your body. Explore sensations, emotions and everyday stress, and build your personal mind-body map.',duration:'7 sessions × 15 min · 105 minutes',planned:'Coming soon · enrollment not open',report:'Your personal mind-body map',reportDescription:'Seven reviewed session summaries, observed patterns, resources and practical next steps. A PDF report is planned.',note:'AI-guided self-reflection, not medical or psychological diagnosis or treatment. Symptoms may have medical causes; seek professional care for persistent, unexplained or concerning symptoms. You can skip questions or stop at any time.'},
 ru:{title:'Психосоматика',description:'Пойми язык своего тела. Исследуй ощущения, эмоции и повседневный стресс, создай личную карту связи тела и эмоций.',duration:'7 сессий × 15 мин · 105 минут',planned:'Скоро · запись пока не открыта',report:'Твоя личная психосоматическая карта',reportDescription:'Семь проверенных тобой протоколов, наблюдаемые закономерности, ресурсы и посильные следующие шаги. Планируется PDF-отчёт.',note:'Самоисследование с ИИ, не медицинская или психологическая диагностика и не лечение. У симптомов могут быть медицинские причины; при стойких, необъяснимых или тревожных симптомах обратись к специалисту. Любой вопрос можно пропустить, сессию — остановить.'},
 es:{title:'Psicosomática',description:'Comprende el lenguaje de tu cuerpo. Explora sensaciones, emociones y estrés cotidiano, y crea tu mapa personal de cuerpo y emociones.',duration:'7 sesiones × 15 min · 105 minutos',planned:'Próximamente · inscripción aún no disponible',report:'Tu mapa personal de cuerpo y emociones',reportDescription:'Siete resúmenes revisados por ti, patrones observados, recursos y próximos pasos prácticos. Se prevé un informe PDF.',note:'Autoexploración con IA, no diagnóstico médico o psicológico ni tratamiento. Los síntomas pueden tener causas médicas; consulta a un profesional ante síntomas persistentes, inexplicados o preocupantes. Puedes omitir preguntas o parar.'}
}
export function psychosomaticsPreview(locale='en'){
 const lang=Object.hasOwn(words,locale)?locale:'en'
 const t=words[lang]
 const price=new Intl.NumberFormat(lang==='en'?'en-IE':lang==='es'?'es-ES':'ru-RU',{style:'currency',currency:'EUR'}).format(PSYCHOSOMATICS_PRICE_EUR)
 return {id:PSYCHOSOMATICS_ID,...t,count:PSYCHOSOMATICS_SESSIONS.length,durationMinutes:PSYCHOSOMATICS_DURATION_MINUTES,price,available:false,previewOnly:true,draft:true,rows:PSYCHOSOMATICS_SESSIONS.map(s=>({id:s.id,coachId:s.coachId,title:s.title[lang],description:s.description[lang],question:s.question[lang],result:s.result[lang]}))}
}
