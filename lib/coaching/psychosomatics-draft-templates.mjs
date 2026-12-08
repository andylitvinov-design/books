// AUTHORING CANDIDATE ONLY: do not register, seed, admit, or start a session here.
// No provider access, payment or entitlement. The therapy discriminator matches the
// existing template validator; it is not a clinical claim or a runtime course binding.
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
import {PSYCHOSOMATICS_SESSIONS} from './psychosomatics-product.mjs'
const L=(en,ru,es)=>({en,ru,es})
const stages=[
 ['contact',0,120,L('Contact','Контакт','Contacto')],
 ['explore',120,300,L('Explore','Исследование','Exploración')],
 ['prepare',300,420,L('Prepare','Подготовка','Preparación')],
 ['practice',420,660,L('Practice','Практика','Práctica')],
 ['reflect',660,780,L('Reflect','Рефлексия','Reflexión')],
 ['transfer',780,900,L('Integrate','Интеграция','Integración')]
].map(([id,from,to,label])=>({id,from,to,label}))
const F=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label,question,...extra})
const gate={requiresConsent:'session_consent'}
const rating={...gate,min:0,max:10}
const practiceGate={requiresConsent:'practice_consent'}
const common=[
 F('session_consent','contact','consent',L('Ready to start','Готовность начать','Disposición para empezar'),L('Would you like to start this self-reflection session?','Хочешь начать эту встречу для самоисследования?','¿Quieres comenzar esta sesión de autoexploración?')),
 F('initial_state','contact','text',L('Initial state','Исходное состояние','Estado inicial'),L('How are you right now?','Как ты сейчас?','¿Cómo estás ahora?'),gate),
 F('target_label','explore','text',L('Agreed current focus','Согласованная текущая тема','Enfoque actual acordado'),L('What one topic would you like to explore?','Какую одну тему хочется исследовать?','¿Qué tema te gustaría explorar?'),gate),
 F('stress_before','prepare','rating',L('Current discomfort before','Текущий дискомфорт до','Malestar actual antes'),L('If you wish, how intense is this current discomfort, from 0 (none) to 10 (maximum for you)?','Если хочешь, насколько силён этот дискомфорт сейчас, от 0 (нет) до 10 (максимум для тебя)?','Si quieres, ¿qué intensidad tiene este malestar ahora, de 0 (ninguno) a 10 (máximo para ti)?'),rating),
 F('practice_variant','prepare','text',L('Chosen option','Выбранный вариант','Opción elegida'),L('Which gentle option, if any, would you prefer?','Какой мягкий вариант, если хочется, ты бы выбрал?','¿Qué opción suave preferirías, si alguna?'),gate),
 F('practice_consent','prepare','consent',L('Practice permission','Согласие на практику','Permiso para practicar'),L('Would you like to try the chosen exercise?','Хочешь попробовать выбранное упражнение?','¿Quieres probar el ejercicio elegido?'),gate),
 F('practice_status','practice','choice',L('Practice status','Статус практики','Estado de práctica'),L('Did you try, adapt, stop, decline or not attempt the practice?','Ты попробовал, адаптировал, остановил, отказался или не начал практику?','¿Probaste, adaptaste, detuviste, rechazaste o no iniciaste la práctica?'),{...gate,choices:['attempted','adapted','stopped','declined','not_attempted']}),
 F('stress_after','reflect','rating',L('Current discomfort after','Текущий дискомфорт после','Malestar actual después'),L('If you wish, how intense is the original current discomfort now on the same scale?','Если хочешь, насколько силён исходный текущий дискомфорт теперь по той же шкале?','Si quieres, ¿qué intensidad tiene ahora el malestar original en la misma escala?'),{...practiceGate,min:0,max:10}),
 F('observation','reflect','text',L('Observed response','Замеченный отклик','Respuesta observada'),L('What changed, stayed the same or was uncomfortable, if anything?','Что изменилось, осталось прежним или стало некомфортным?','¿Qué cambió, siguió igual o resultó incómodo, si algo?'),practiceGate),
 F('home_practice','transfer','text',L('Optional next step','Необязательный следующий шаг','Próximo paso opcional'),L('What small step or rest, if any, would you choose?','Какой маленький шаг или отдых, если хочется, ты бы выбрал?','¿Qué pequeño paso o descanso elegirías, si alguno?'),gate),
 F('summary_review','transfer','review',L('Review of observations','Проверка наблюдений','Revisión de observaciones'),L('Is this summary accurate, or would you like to change or remove anything?','Это резюме верно или хочется что-то изменить либо убрать?','¿Es correcto este resumen o quieres cambiar o quitar algo?'),gate)
]
const t=(id,stage,en,ru,es,qen,qru,qes,kind='text')=>F(id,stage,kind,L(en,ru,es),L(qen,qru,qes),kind==='rating'?rating:gate)
const specific={
 body:[
 t('bodyArea','explore','Body area','Область тела','Zona corporal','Where do you notice it, if you wish to say?','Где ты это замечаешь, если хочется описать?','¿Dónde lo notas, si quieres decirlo?'),
 t('sensation','explore','Sensation','Ощущение','Sensación','How would you describe it?','Как бы ты описал это ощущение?','¿Cómo describirías la sensación?'),
 t('onsetAndDuration','explore','Timing','Время и длительность','Momento y duración','When does it appear or pass, if you know?','Когда оно появляется или проходит, если известно?','¿Cuándo aparece o desaparece, si lo sabes?'),
 t('context','explore','Context','Контекст','Contexto','What was happening around that time?','Что происходило в это время?','¿Qué ocurría en ese momento?'),
 t('intensity','explore','Past intensity','Интенсивность в эпизоде','Intensidad pasada','If you wish, how intense was it in that episode, from 0 to 10?','Если хочешь, насколько сильным было ощущение в том эпизоде, от 0 до 10?','Si quieres, ¿qué intensidad tenía en aquel episodio, de 0 a 10?','rating'),
 t('whatHelps','reflect','What seems helpful','Что помогает','Qué parece ayudar','What, if anything, seemed to help?','Что, если что-то, помогало?','¿Qué pareció ayudar, si algo?')],
 emotions:[
 t('emotion','explore','Emotion','Эмоция','Emoción','What emotion, if any, was present?','Какая эмоция, если она была, присутствовала?','¿Qué emoción, si alguna, estaba presente?'),
 t('intensity','explore','Past emotional intensity','Сила эмоции в эпизоде','Intensidad emocional pasada','If you wish, how strong was that feeling then, from 0 to 10?','Если хочешь, насколько сильным было то чувство тогда, от 0 до 10?','Si quieres, ¿qué intensidad tenía ese sentimiento entonces, de 0 a 10?','rating'),
 t('associatedContext','explore','Associated context','Сопутствующая ситуация','Contexto asociado','What was happening at that moment?','Что происходило в тот момент?','¿Qué ocurría en ese momento?'),
 t('needs','explore','Needs','Потребности','Necesidades','What mattered to you then?','Что тебе тогда было важно?','¿Qué te importaba entonces?'),
 t('support','transfer','Chosen support','Выбранная поддержка','Apoyo elegido','What support would you choose?','Какую поддержку ты бы выбрал?','¿Qué apoyo elegirías?')],
 stress:[
 t('trigger','explore','Preceding situation','Предшествующая ситуация','Situación previa','What happened just before you noticed the reaction?','Что происходило перед тем, как ты заметил реакцию?','¿Qué pasó justo antes de notar la reacción?'),
 t('earlySignal','explore','Early signal','Ранний сигнал','Señal temprana','What was the first sign you noticed?','Какой признак ты заметил первым?','¿Cuál fue la primera señal que notaste?'),
 t('response','explore','Response','Реакция','Respuesta','What did you do or notice next?','Что ты сделал или заметил дальше?','¿Qué hiciste o notaste después?'),
 t('duration','explore','Duration','Длительность','Duración','How long did it last, if known?','Как долго это длилось, если известно?','¿Cuánto duró, si lo sabes?'),
 t('relief','reflect','Relief','Облегчение','Alivio','What, if anything, was associated with relief?','Что, если что-то, сопровождало облегчение?','¿Qué se asoció con el alivio, si algo?')],
 resources:[
 t('sleep','explore','Sleep observation','Наблюдение за сном','Observación del sueño','What do you notice about your sleep, if you wish to share?','Что замечаешь в своём сне, если хочешь поделиться?','¿Qué observas sobre tu sueño, si quieres compartirlo?'),
 t('rest','explore','Rest','Отдых','Descanso','When do you have a chance to rest?','Когда у тебя есть возможность отдохнуть?','¿Cuándo tienes oportunidad de descansar?'),
 t('energyPattern','explore','Daily energy pattern','Ритм энергии','Patrón diario de energía','When does the day feel easier or harder?','В какой момент дня легче или труднее?','¿En qué momento del día te resulta más fácil o difícil?'),
 t('resources','prepare','Available resources','Доступные ресурсы','Recursos disponibles','What available support would you choose?','Какую доступную опору ты бы выбрал?','¿Qué apoyo disponible elegirías?'),
 t('smallRecoveryAction','transfer','Small recovery action','Маленькое действие','Pequeña acción','What manageable action could you choose for later?','Какое посильное действие можно оставить на потом?','¿Qué acción manejable puedes elegir para después?')],
 relationships:[
 t('interaction','explore','Interaction','Взаимодействие','Interacción','What happened, without guessing intentions?','Что произошло, без необходимости угадывать намерения?','¿Qué ocurrió, sin adivinar intenciones?'),
 t('observedResponse','explore','Observed response','Замеченная реакция','Respuesta observada','What did you notice in yourself?','Что ты заметил в себе?','¿Qué notaste en ti?'),
 t('boundary','prepare','Preferred boundary','Желаемая граница','Límite preferido','What safe choice or boundary would you prefer?','Какой безопасный выбор или границу ты бы предпочёл?','¿Qué elección o límite seguro preferirías?'),
 t('supportOption','transfer','Support option','Вариант поддержки','Opción de apoyo','What support or alternative is available?','Какая поддержка или альтернатива доступна?','¿Qué apoyo o alternativa está disponible?'),
 t('alternativeExplanation','reflect','Other possible context','Другой возможный контекст','Otro contexto posible','What other factors might matter, or is it unclear?','Какие ещё обстоятельства могли иметь значение, или пока неясно?','¿Qué otros factores podrían importar, o todavía no está claro?')],
 conflicts:[
 t('competingNeeds','explore','Competing needs','Конкурирующие потребности','Necesidades en conflicto','Which priorities pull in different directions?','Какие приоритеты тянут в разные стороны?','¿Qué prioridades te llevan en direcciones distintas?'),
 t('belief','explore','Thought or belief','Мысль или убеждение','Pensamiento o creencia','What thought, if any, comes up?','Какая мысль, если есть, появляется?','¿Qué pensamiento surge, si alguno?'),
 t('context','explore','Context','Контекст','Contexto','In what ordinary situation does this happen?','В какой обычной ситуации это происходит?','¿En qué situación cotidiana ocurre?'),
 t('choice','transfer','Reversible choice','Обратимый выбор','Elección reversible','What small reversible choice would you consider?','Какой маленький обратимый выбор ты бы рассмотрел?','¿Qué pequeña elección reversible considerarías?'),
 t('uncertainty','reflect','Uncertainty','Неопределённость','Incertidumbre','What remains unclear?','Что остаётся неясным?','¿Qué sigue sin estar claro?')],
 integration:[
 F('prior_review_consent','explore','consent',L('Review previous records','Просмотр прежних записей','Revisar registros anteriores'),L('May we review confirmed records of this exact course run?','Можно посмотреть подтверждённые записи именно этого прохождения?','¿Podemos revisar los registros confirmados de este recorrido?'),gate),
 t('confirmedPatterns','explore','Confirmed observations','Подтверждённые наблюдения','Observaciones confirmadas','What observation do you confirm, without assuming a cause?','Какое наблюдение ты подтверждаешь, не предполагая причины?','¿Qué observación confirmas, sin suponer una causa?'),
 t('strengths','explore','Strengths','Сильные стороны','Fortalezas','What strength or support would you keep?','Какую сильную сторону или опору хочется сохранить?','¿Qué fortaleza o apoyo quieres conservar?'),
 t('openQuestions','reflect','Open questions','Открытые вопросы','Preguntas abiertas','What remains unanswered?','Что осталось без ответа?','¿Qué sigue sin respuesta?'),
 t('nextAction','transfer','Next action','Следующий шаг','Próxima acción','What one achievable step would you choose?','Какой один посильный шаг ты бы выбрал?','¿Qué paso alcanzable elegirías?'),
 t('professionalSupport','transfer','Professional support','Профессиональная поддержка','Apoyo profesional','Is there a question for a professional?','Есть ли вопрос, который хотелось бы обсудить со специалистом?','¿Hay una pregunta que quieras comentar con un profesional?')]
}
const practice={
 body:L('With permission notice a neutral object or chair support, pause 15–20 seconds. If comfortable name one sensation briefly, without intensifying it, then return to the object. Alternatively describe it without body focus. Stop if uncomfortable.','С разрешения заметь нейтральный предмет или опору стула, пауза 15–20 секунд. Если комфортно, кратко назови ощущение, не усиливая его, и вернись к предмету. Альтернатива — описать словами без фокуса на теле. При дискомфорте остановиться.','Con permiso, observa un objeto neutro o el apoyo de la silla, pausa 15–20 segundos. Si es cómodo, nombra una sensación sin intensificarla y vuelve al objeto. Alternativa: describirla sin centrarte en el cuerpo. Para si es incómodo.'),
 emotions:L('Name a feeling in the person’s words, if desired. Pause. Acknowledge without requiring change. Choose a kind phrase or external anchor. Pause and return to the room. No forced positivity.','По желанию назови чувство словами клиента. Пауза. Признай его без требования изменить. Выбери добрую фразу или внешний ориентир. Пауза и возвращение в комнату. Без навязывания позитивности.','Si lo desea, nombra un sentimiento con sus palabras. Pausa. Reconócelo sin exigir cambios. Elige una frase amable o un anclaje externo. Pausa y vuelve al entorno. Sin positividad forzada.'),
 stress:L('Use a neutral everyday example. Name an early signal, pause 10–15 seconds. Choose an external anchor or gentle rest of hands or shoulders if comfortable. Choose a safe next action or rest. Do not evoke stress.','Нейтральный бытовой пример. Назови ранний сигнал, пауза 10–15 секунд. Выбери внешний ориентир или мягкий отдых рук/плеч, если комфортно. Выбери безопасное действие или отдых. Не вызывать стресс.','Usa un ejemplo cotidiano neutro. Nombra una señal temprana, pausa 10–15 segundos. Elige un anclaje externo o descansa manos/hombros si es cómodo. Elige una acción segura o descanso. No provoques estrés.'),
 resources:L('Choose a neutral or pleasant available detail, eyes open. Pause 20–30 seconds. A self-chosen neutral image is optional. Return to the room and choose one tiny available action. A list of rest options is an alternative.','Выбери доступную нейтральную или приятную деталь, глаза открыты. Пауза 20–30 секунд. Собственный нейтральный образ по желанию. Вернись к окружению, выбери малое доступное действие. Альтернатива — список вариантов отдыха.','Elige un detalle neutro o agradable disponible, ojos abiertos. Pausa 20–30 segundos. Una imagen neutra propia es opcional. Vuelve al entorno y elige una acción pequeña. Alternativa: lista de descansos.'),
 relationships:L('Use a safe neutral example. Separate facts, needs and choices. If safe and desired, say or write a short chosen phrase. Pause and consider a nonconfrontational fallback. Never rehearse confrontation in unsafe relationships.','Безопасный нейтральный пример: раздели факты, потребность и выбор. Если безопасно и хочется, произнеси или напиши свою короткую фразу. Пауза, неконфронтационная альтернатива. В небезопасных отношениях не репетировать конфронтацию.','Usa un ejemplo neutro seguro. Separa hechos, necesidades y elecciones. Si es seguro y lo desea, di o escribe una frase propia. Pausa y considera una alternativa sin confrontación. Nunca ensayes confrontación en relaciones inseguras.'),
 conflicts:L('Name two priorities in the person’s words, pausing after each. Both may matter without an immediate decision. Choose a reversible step or postpone. No hypnosis, regression or trauma exploration.','Назови два приоритета словами клиента, после каждого пауза. Оба могут быть важны без немедленного решения. Выбери обратимый шаг или отсрочку. Без гипноза, регрессии и исследования травмы.','Nombra dos prioridades con sus palabras, con una pausa tras cada una. Ambas pueden importar sin decidir ahora. Elige un paso reversible o posponer. Sin hipnosis, regresión ni exploración de trauma.'),
 integration:L('Only with explicit permission review verified records of this exact owner and run. Separate observations, helpful resources and open questions. Confirm each phrase, pause, choose one optional step and fallback. Without permission or records, use only today’s account. Never infer a cause.','Только с явным разрешением просматривай подтверждённые записи этого владельца и прохождения. Раздели наблюдения, ресурсы и вопросы. Подтверди каждую фразу, пауза, один необязательный шаг и альтернатива. Без разрешения или записей — только сегодняшние слова. Не выводи причину.','Solo con permiso explícito revisa registros verificados del titular y recorrido. Separa observaciones, recursos y preguntas. Confirma cada frase, pausa, elige un paso opcional y alternativa. Sin permiso o registros, usa solo lo dicho hoy. No infieras causas.')
}
export function psychosomaticsDraftTemplates(){
 return PSYCHOSOMATICS_SESSIONS.map(s=>{
  const key=s.id.replace(/^psychosomatics_/,'')
  const extra=specific[key]
  if(!extra||!practice[key]||s.fields.some(id=>!extra.some(f=>f.id===id)))throw Error('PSYCHOSOMATICS_DRAFT_MISMATCH')
  const version='hh-psychosomatics-private-v1-'+key
  const final=new Set(['practice_consent','summary_review'])
  const fields=stages.flatMap(stage=>[
   ...common.filter(f=>f.stageId===stage.id&&!final.has(f.id)),
   ...extra.filter(f=>f.stageId===stage.id),
   ...common.filter(f=>f.stageId===stage.id&&final.has(f.id))
  ])
  return validateProtocolTemplate(structuredClone({sessionId:s.id,templateVersion:version,schemaVersion:version,releaseId:'',programType:'therapy',durationSeconds:900,minuteDots:15,coachId:s.coachId,title:s.title,skill:s.description,practice:practice[key],stages,fields}))
 })
}
