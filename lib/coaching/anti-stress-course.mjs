import {therapySafetyDisposition} from './therapy-safety-disposition.mjs'
import {deepPracticeGuidance} from './deep-anti-stress-guidance.mjs'
import {ANTI_STRESS_PROGRAM_ID,ANTI_STRESS_SESSION_IDS,coachProgramSettings,coachProgramModeInstruction} from './coach-program-mode.mjs'
const L=(en,ru,es)=>Object.freeze({en,ru,es})
const local=(v,locale)=>v[locale]||v.en
export const ANTI_STRESS_VERSION='hh-anti-stress-v2'
export const ANTI_STRESS_SESSION_SECONDS=900
export const ANTI_STRESS_PROGRAM_SECONDS=2700
export const ANTI_STRESS_MINI_SESSION_ID='anti_stress_mini'
export const ANTI_STRESS_MINI_VERSION='hh-anti-stress-mini-v1'
export const ANTI_STRESS_MINI_SECONDS=180
const F=(id,stage,kind,label,question,choices)=>Object.freeze({id,stage,kind,label,question,...(choices?{choices:Object.freeze(choices)}:{})})
const rating=(id,stage,label,question)=>F(id,stage,'rating',label,question)
const textField=(id,stage,en,ru,es,qen,qru,qes)=>F(id,stage,'text',L(en,ru,es),L(qen,qru,qes))
const reuseConsent=F('meditation_consent','reflect','choice',L('Permission for personalized meditation','Согласие на персональную медитацию','Permiso para meditación personal'),L('May the confirmed resource and its confirmed details, quality and phrase be used in your personal meditation text?','Можно ли использовать подтверждённый ресурс, его согласованные детали, качество и фразу в вашей медитации?','¿Podemos usar el recurso confirmado y sus detalles, cualidad y frase acordados en tu meditación?'),['accepted','declined'])
const resourceResponse=F('resource_response','reflect','choice',L('Resource response','Отклик на ресурс','Respuesta al recurso'),L('Was this resource comfortable, neutral, uncomfortable, or not tried?','Этот ресурс был комфортным, нейтральным, некомфортным или не был опробован?','¿El recurso fue cómodo, neutro, incómodo o no probado?'),['comfortable','neutral','uncomfortable','not_tried'])
const status=F('practice_status','practice','choice',L('Practice status','Статус практики','Estado de práctica'),L('Did you try, adapt, stop or decline the practice?','Вы попробовали, изменили, остановили или решили не делать практику?','¿Probaste, adaptaste, detuviste o rechazaste la práctica?'),['attempted','adapted','stopped','declined','not_attempted'])
const consent=F('practice_consent','prepare','choice',L('Practice permission','Согласие на практику','Permiso para practicar'),L('Would you like to try this, adapt it, or skip it?','Хотите попробовать эту практику, изменить её или пропустить?','¿Quieres probar esta práctica, adaptarla u omitirla?'),['accepted','declined'])
const before=rating('stress_before','checkin',L('Tension before','Напряжение до','Tensión inicial'),L('If you want, how much tension do you feel right now, from 0 to 10?','Если хотите, сколько напряжения сейчас по шкале от 0 до 10?','Si quieres, ¿cuánta tensión sientes ahora, de 0 a 10?'))
const after=rating('stress_after','reflect',L('Tension after','Напряжение после','Tensión final'),L('If you want, what is your tension now on the same 0–10 scale?','Если хотите, сколько напряжения сейчас по той же шкале от 0 до 10?','Si quieres, ¿cuánta tensión sientes ahora en la misma escala de 0 a 10?'))
const confidence=rating('skill_confidence','transfer',L('Confidence using the skill','Уверенность в применении навыка','Confianza para usar la habilidad'),L('How confident do you feel trying this on your own, from 0 to 10?','Насколько уверенно вы сможете попробовать это самостоятельно, от 0 до 10?','¿Cuánta confianza tienes para probarlo por tu cuenta, de 0 a 10?'))
const stages=Object.freeze([
 ['contact',0,120,L('Contact','Контакт','Contacto')],
 ['checkin',120,240,L('Check-in','Самонаблюдение','Observación')],
 ['prepare',240,360,L('Preparation','Подготовка','Preparación')],
 ['practice',360,660,L('Practice','Практика','Práctica')],
 ['reflect',660,780,L('Reflection','Обратная связь','Reflexión')],
 ['transfer',780,900,L('Integration','Интеграция','Integración')]
].map(([id,from,to,label])=>Object.freeze({id,from,to,label})))
const lessons=Object.freeze([
 {title:L('My Ground','Моя опора','Mi apoyo'),skill:L('Discover personal resource imagery','Открытие личного ресурсного образа','Descubrir imágenes personales de apoyo'),
  practice:L('With explicit permission, invite one client-originated supportive image or nonvisual anchor, without suggesting a scene. Ask one sensory detail or quality at a time, only if comfortable. Try 30–90 seconds with natural breathing and eyes open if preferred; stay at a comfortable distance, then return attention to the room. If distress increases, stop and offer external orientation. No forced imagery or memory exploration.',
   'С явного согласия предложите заметить собственный поддерживающий образ или невизуальную опору клиента, не подсказывая сюжет. Уточняйте по одной детали или качеству, только если комфортно. Короткая проба 30–90 секунд, естественное дыхание, глаза можно оставить открытыми; комфортная дистанция, затем возвращение к комнате. При ухудшении прекратить и предложить внешнюю ориентацию. Без форсирования образов и исследования воспоминаний.',
   'Con permiso explícito, invita a notar una imagen de apoyo propia o un anclaje no visual, sin sugerir escenas. Pregunta por un detalle o cualidad a la vez, si resulta cómodo. Prueba breve de 30–90 segundos, respiración natural, ojos abiertos si prefiere; distancia cómoda y vuelta a la habitación. Si aumenta el malestar, parar y orientar al presente. Sin forzar imágenes ni explorar recuerdos.'),
  specific:[
   F('early_signal','checkin','text',L('Early stress signal','Ранний сигнал стресса','Señal temprana'),L('What lets you notice tension beginning, if anything?','По чему вы замечаете начало напряжения, если замечаете?','¿Qué te permite notar el inicio de la tensión, si algo?')),
   F('ground_anchor','prepare','text',L('Chosen anchor','Выбранная опора','Apoyo elegido'),L('Which neutral thing feels okay to notice: the chair, floor, or something around you?','Что вам комфортно замечать: стул, пол или что-то вокруг?','¿Qué te resulta cómodo notar: la silla, el suelo o algo alrededor?')),
   textField('support_need','checkin','Desired quality','Желаемое качество','Cualidad deseada','What kind of support would you like right now?','Какой поддержки сейчас хотелось бы?','¿Qué apoyo te gustaría ahora?'),
   textField('resource_images','prepare','Client-originated images','Ресурсные образы клиента','Imágenes propias','What image or nonvisual resource comes from you, if any?','Какой ваш собственный образ или невизуальный ресурс возникает, если возникает?','¿Qué imagen propia o recurso no visual aparece, si aparece?'),
   F('resource_kind','prepare','choice',L('Resource type','Тип ресурса','Tipo de recurso'),L('Is your chosen resource an image or a nonvisual anchor?','Выбранный ресурс — образ или невизуальная опора?','¿El recurso elegido es una imagen o un anclaje no visual?'),['imagery','nonvisual']),
   textField('resource_selected','reflect','Confirmed chosen resource','Подтверждённый выбранный ресурс','Recurso elegido confirmado','Which exact resource would you keep, if any?','Какой именно ресурс вы хотели бы сохранить?','¿Qué recurso exacto conservarías, si alguno?'),
   textField('resource_details','reflect','Confirmed sensory details','Подтверждённые детали','Detalles confirmados','Which details are comfortable and may be kept?','Какие детали комфортны и их можно сохранить?','¿Qué detalles son cómodos y se pueden conservar?'),
   textField('resource_quality','reflect','Supportive quality','Поддерживающее качество','Cualidad de apoyo','What quality do you associate with it?','Какое качество вы связываете с ним?','¿Qué cualidad asocias con ello?'),
   textField('resource_phrase','reflect','Own supportive phrase','Своя поддерживающая фраза','Frase propia','Is there a phrase of your own you would like to retain?','Есть ли ваша фраза, которую хотелось бы сохранить?','¿Hay una frase propia que quieras conservar?'),
   resourceResponse,reuseConsent,
   F('ground_observation','reflect','text',L('What I noticed','Что я заметил','Lo que noté'),L('What, if anything, did you notice during the practice?','Что, если что-то, вы заметили во время практики?','¿Qué notaste durante la práctica, si algo?')),
   F('ground_when','transfer','text',L('When to use the anchor','Когда применять опору','Cuándo usar el apoyo'),L('When might you choose to notice this anchor again?','Когда вы могли бы снова заметить эту опору?','¿Cuándo podrías volver a notar este apoyo?'))
  ]},
 {title:L('My Calm','Моё спокойствие','Mi calma'),skill:L('Notice and regulate gently','Мягкая саморегуляция','Regulación suave'),
  practice:L('Recall the chosen grounding cue only with permission. Offer a choice: notice an ordinary unforced breath, gently loosen shoulders if comfortable, or stay with a neutral external cue. Guide one short round, then wait and ask whether to repeat or stop. No breath holds, forced breathing, body scanning when uncomfortable, or intense memories.',
   'С разрешения напомните прежнюю опору. Предложите выбор: замечать обычное дыхание без усилия, мягко отпустить плечи, если комфортно, или остаться с внешним нейтральным ориентиром. Один короткий круг, пауза, затем спросите, повторить ли или остановиться. Без задержек и форсирования дыхания, сканирования тела при дискомфорте и тяжёлых воспоминаний.',
   'Con permiso, recuerda el apoyo anterior. Ofrece elegir: notar la respiración natural sin esfuerzo, aflojar suavemente los hombros si es cómodo o mantener una referencia externa neutra. Una ronda breve, pausa y pregunta si quiere repetir o parar. Sin retenciones, respiración forzada, exploración corporal incómoda ni recuerdos intensos.'),
  specific:[
   textField('meditation_feedback','checkin','Meditation experience','Опыт медитации','Experiencia de meditación','If you tried your meditation, what suited you or did not?','Если пробовали медитацию, что подошло или не подошло?','Si probaste tu meditación, ¿qué te sirvió o no?'),
   textField('calm_context','checkin','Mild everyday context','Обычная ситуация','Contexto cotidiano','In which ordinary manageable situation do you notice tension?','В какой обычной посильной ситуации замечаете напряжение?','¿En qué situación cotidiana manejable notas tensión?'),
   textField('calm_steps','transfer','Personal sequence','Личная последовательность','Secuencia personal','Which small sequence would you choose after noticing the signal?','Какую короткую последовательность выберете при появлении сигнала?','¿Qué secuencia breve elegirías al notar la señal?'),
   textField('calm_fallback','transfer','Alternative or stop rule','Запасной вариант или остановка','Alternativa o parada','When would you stop or choose another option?','Когда остановитесь или выберете другой вариант?','¿Cuándo pararías o elegirías otra opción?'),
   F('calm_signal','checkin','text',L('Current signal','Текущий сигнал','Señal actual'),L('What signal feels manageable to notice right now?','Какой сигнал сейчас можно заметить без лишнего напряжения?','¿Qué señal te resulta manejable notar ahora?')),
   F('calm_variant','prepare','text',L('Chosen regulation option','Выбранный способ регуляции','Opción de regulación elegida'),L('Would you prefer natural breathing, a gentle shoulder release, or an external anchor?','Что комфортнее: обычное дыхание, мягкое отпускание плеч или внешний ориентир?','¿Prefieres respiración natural, aflojar los hombros o un apoyo externo?')),
   F('calm_observation','reflect','text',L('Response to practice','Реакция на практику','Respuesta a la práctica'),L('What changed, stayed the same, or became uncomfortable?','Что изменилось, осталось как было или стало некомфортно?','¿Qué cambió, siguió igual o resultó incómodo?')),
   F('calm_when','transfer','text',L('Personal regulation cue','Личная подсказка','Señal personal'),L('In what everyday moment might this option be useful to try?','В какой повседневный момент вы могли бы попробовать этот способ?','¿En qué momento cotidiano podrías probar esta opción?'))
  ]},
 {title:L('My Resource','Мой ресурс','Mi recurso'),skill:L('Choose and use accessible support','Выбор доступной поддержки','Elegir y usar apoyo accesible'),
  practice:L('Choose an accessible present-day resource: a neutral object, supportive phrase in the client’s own words, a short rest or a trusted person. With permission rehearse one small if–then sequence in a mild ordinary situation, without reliving it. Use the earlier grounding cue only if desired. Offer a fallback and stop if distress rises.',
   'Выберите доступный ресурс в настоящем: нейтральный предмет, поддерживающую фразу клиента, короткий отдых или доверенного человека. С согласия отрепетируйте один маленький сценарий «если — то» в лёгкой бытовой ситуации без её повторного проживания. Прежнюю опору используйте только по желанию. Предложите запасной вариант; при усилении дистресса остановитесь.',
   'Elige un recurso disponible hoy: un objeto neutro, una frase propia de apoyo, un descanso breve o una persona de confianza. Con permiso ensaya una pequeña secuencia si–entonces en una situación cotidiana leve, sin revivirla. Usa el apoyo anterior solo si quiere. Ofrece una alternativa y para si aumenta el malestar.'),
  specific:[
   textField('previous_practice_feedback','checkin','Experience of prior practices','Опыт предыдущих практик','Experiencia previa','Which previous practices, if any, were useful?','Что из предыдущих практик оказалось полезным, если что-то?','¿Qué prácticas anteriores te sirvieron, si alguna?'),
   textField('available_resources','checkin','Available personal resources','Доступные личные ресурсы','Recursos disponibles','What people, places or actions are actually available to you?','Какие люди, места или действия реально доступны вам?','¿Qué personas, lugares o acciones tienes realmente disponibles?'),
   textField('routine_cue','transfer','Daily moment','Момент дня','Momento del día','When could you choose a small daily practice?','Когда могли бы выбрать маленькую ежедневную практику?','¿Cuándo podrías elegir una práctica diaria breve?'),
   textField('low_energy_option','transfer','Smallest fallback','Минимальный запасной вариант','Alternativa mínima','What would be manageable with little time or energy?','Что посильно, если мало времени или сил?','¿Qué sería manejable con poco tiempo o energía?'),
   textField('support_threshold','transfer','When to seek support','Когда обратиться за поддержкой','Cuándo buscar apoyo','When would you prefer support from a person or professional?','Когда предпочли бы поддержку человека или специалиста?','¿Cuándo preferirías apoyo de una persona o profesional?'),
   F('resource_need','checkin','text',L('Support need','Потребность в поддержке','Necesidad de apoyo'),L('What kind of support would feel useful today?','Какая поддержка сегодня была бы полезна?','¿Qué tipo de apoyo te resultaría útil hoy?')),
   F('chosen_resource','prepare','text',L('Chosen resource','Выбранный ресурс','Recurso elegido'),L('Which available resource would you like to try?','Какой доступный ресурс вы хотели бы попробовать?','¿Qué recurso disponible te gustaría probar?')),
   F('resource_observation','reflect','text',L('Response to resource','Отклик на ресурс','Respuesta al recurso'),L('What was your experience of trying or considering this resource?','Что вы заметили, пробуя или рассматривая этот ресурс?','¿Qué notaste al probar o considerar este recurso?')),
   F('resource_plan','transfer','text',L('My if–then reminder','Моя подсказка если — то','Mi recordatorio si–entonces'),L('If you notice an early stress signal, what small supportive step might you choose?','Если заметите ранний сигнал стресса, какой небольшой шаг поддержки могли бы выбрать?','Si notas una señal temprana de estrés, ¿qué pequeño paso de apoyo podrías elegir?'))
  ]}
].map(Object.freeze))
const stageLabels=Object.freeze([
 [L('Contact','Контакт','Contacto'),L('Stress and support need','Напряжение и потребность в опоре','Tensión y necesidad de apoyo'),L('Personal resource and permission','Личный ресурс и согласие','Recurso personal y permiso'),L('Grounding trial','Проба опоры','Prueba de apoyo'),L('Resource and meditation details','Ресурс и детали медитации','Recurso y detalles de meditación'),L('Everyday grounding cue','Опора в повседневности','Apoyo cotidiano')],
 [L('Contact','Контакт','Contacto'),L('Current signal and context','Текущий сигнал и ситуация','Señal y contexto actuales'),L('Regulation choice and permission','Выбор регуляции и согласие','Elección y permiso de regulación'),L('Regulation trial','Проба регуляции','Prueba de regulación'),L('Response to practice','Отклик на практику','Respuesta a la práctica'),L('Personal calm plan','Личный план спокойствия','Plan personal de calma')],
 [L('Contact','Контакт','Contacto'),L('Previous experience and support','Прежний опыт и поддержка','Experiencia previa y apoyo'),L('Resource choice and permission','Выбор ресурса и согласие','Elección y permiso del recurso'),L('Resource rehearsal','Репетиция ресурса','Ensayo del recurso'),L('Response to resource','Отклик на ресурс','Respuesta al recurso'),L('Recovery routine','План восстановления','Rutina de recuperación')]
])
export const MY_GROUND_TEMPLATE_VERSION='hh-anti-stress-v2-s1-ground-2.0'

const groundStages=Object.freeze([
 ['contact',0,120,L('Contact','Контакт','Contacto')],
 ['checkin',120,300,L('My State','Моё состояние','Mi estado')],
 ['need',300,420,L('My Need','Моя потребность','Mi necesidad')],
 ['resources',420,660,L('My Resources','Мои ресурсы','Mis recursos')],
 ['practice',660,780,L('My Practice','Моя практика','Mi práctica')],
 ['transfer',780,900,L('Integration','Интеграция','Integración')]
].map(([id,from,to,label])=>Object.freeze({id,from,to,label})))

const groundField=(id,label,question)=>F(id,null,'text',label,question)
const groundPublishedFields=new Map([before,after,consent,status,confidence,...lessons[0].specific].map(field=>[field.id,field]))
const existingGroundField=id=>groundPublishedFields.get(id)
const placeQuestion=L('Is there a real or imagined place where you feel supported, or a nonvisual point of support you would prefer?',
 'Есть ли реальное или воображаемое место, где вы чувствуете опору, или вам ближе невизуальная опора?',
 '¿Hay un lugar real o imaginado donde sientas apoyo, o prefieres un apoyo no visual?')

const groundTopics=[
 ['contact',[
  ['name',groundField('name',L('Preferred name','Предпочтительное имя','Nombre preferido'),L('How would you like me to address you?','Как к вам лучше обращаться?','¿Cómo prefieres que me dirija a ti?'))],
  ['context',groundField('context',L('Context','Контекст','Contexto'),L('What would you like me to know about today?','Что мне важно знать о сегодняшнем дне?','¿Qué te gustaría que supiera sobre el día de hoy?'))],
  ['initial_state',groundField('initial_state',L('Initial state','Исходное состояние','Estado inicial'),L('How do you feel right now?','Как вы себя чувствуете сейчас?','¿Cómo te sientes ahora?'))]
 ]],
 ['checkin',[
  ['stress_source',groundField('stress_source',L('Source of tension','Источник напряжения','Origen de la tensión'),L('What is taking the most energy right now?','Что сейчас больше всего забирает силы?','¿Qué te está quitando más energía ahora?'))],
  ['triggers',groundField('triggers',L('When tension rises','Когда растёт напряжение','Cuándo aumenta la tensión'),L('When do you notice the tension increasing?','В какие моменты напряжение усиливается?','¿Cuándo notas que aumenta la tensión?'))],
  ['body_signals',groundField('body_signals',L('Body signals','Телесные сигналы','Señales corporales'),L('How do you notice tension in your body, if at all?','Как вы замечаете напряжение в теле, если замечаете?','¿Cómo notas la tensión en tu cuerpo, si la notas?'))],
  ['emotions',groundField('emotions',L('Emotions','Эмоции','Emociones'),L('What happens with your emotions or thoughts then?','Что в этот момент происходит с эмоциями или мыслями?','¿Qué ocurre entonces con tus emociones o pensamientos?'))],
  ['life_impact',groundField('life_impact',L('Impact on daily life','Влияние на повседневность','Efecto en la vida diaria'),L('How does that affect your daily life?','Как это отражается на вашей повседневной жизни?','¿Cómo afecta eso a tu vida diaria?'))],
  ['stress_before',before],
  [null,existingGroundField('early_signal')]
 ]],
 ['need',[
  ['need',existingGroundField('support_need')],
  ['desired_state',groundField('desired_state',L('Desired state','Желаемое состояние','Estado deseado'),L('What would you most like to feel in place of this tension?','Что вам хотелось бы почувствовать вместо этого напряжения?','¿Qué te gustaría sentir en lugar de esta tensión?'))],
  ['personal_meaning',groundField('personal_meaning',L('Personal meaning','Личный смысл','Sentido personal'),L('What would change for you if you felt a little more of that?','Что бы для вас изменилось, если бы этого ощущения стало немного больше?','¿Qué cambiaría para ti si sintieras un poco más de eso?'))],
  ['therapy_focus',groundField('therapy_focus',L('Agreed focus','Согласованный фокус','Enfoque acordado'),L('What would you like us to focus on today?','На чём вам хотелось бы сосредоточиться сегодня?','¿En qué te gustaría que nos centráramos hoy?'))]
 ]],
 ['resources',[
  ['resource_place',{...existingGroundField('resource_selected'),question:placeQuestion}],
  ['sensory_details',existingGroundField('resource_details')],
  ['resource_symbol',groundField('resource_symbol',L('Supportive symbol','Поддерживающий символ','Símbolo de apoyo'),L('Does an image, object or presence of your own feel supportive?','Есть ли ваш образ, предмет или присутствие, которое даёт ощущение поддержки?','¿Hay una imagen, objeto o presencia propia que te sirva de apoyo?'))],
  ['body_anchor',existingGroundField('ground_anchor')],
  ['resource_phrase',existingGroundField('resource_phrase')],
  ['boundaries',groundField('boundaries',L('Personal boundaries','Личные границы','Límites personales'),L('What would you prefer to leave out or avoid?','Что вы предпочли бы исключить или обойти?','¿Qué prefieres dejar fuera o evitar?'))],
  [null,existingGroundField('resource_kind')],
  [null,existingGroundField('resource_images')],
  [null,existingGroundField('resource_quality')]
 ]],
 ['practice',[
  ['practice_selected',groundField('practice_selected',L('Selected practice','Выбранная практика','Práctica elegida'),L('Which of your supports, if any, would you like to try briefly?','Какую из своих опор, если хочется, вы бы попробовали ненадолго?','¿Cuál de tus apoyos, si alguno, te gustaría probar brevemente?'))],
  ['practice_consent',consent],
  ['practice_experience',existingGroundField('ground_observation')],
  ['practice_response',resourceResponse],
  [null,status]
 ]],
 ['transfer',[
  ['stress_after',after],
  ['insight',groundField('insight',L('Personal insight','Личное открытие','Descubrimiento personal'),L('What felt most valuable to you about our conversation?','Что в нашей встрече оказалось для вас самым ценным?','¿Qué fue lo más valioso de nuestra conversación para ti?'))],
  [null,reuseConsent],
  ['home_practice',existingGroundField('ground_when')],
  ['next_focus',groundField('next_focus',L('Focus for My Calm','Фокус для «Моего спокойствия»','Enfoque para Mi calma'),L('What, if anything, would you like to bring into the next session?','Что, если хочется, вы бы перенесли в следующую встречу?','¿Qué te gustaría llevar a la próxima sesión, si hay algo?'))],
  [null,confidence]
 ]]
]
const groundFields=Object.freeze(groundTopics.flatMap(([stage,fields])=>
 fields.map(([topicId,field],index)=>Object.freeze({...field,stage,order:index*2,...(topicId?{topicId}:{})}))))
const groundArtifacts=Object.freeze([
 Object.freeze({id:'meditation',topicId:'meditation',stage:'transfer',order:3,confirmationFieldId:'meditation_consent',
  label:L('Personal meditation','Персональная медитация','Meditación personal')})
])

const localeOf=l=>['en','ru','es'].includes(l)?l:'en'
export function antiStressScenario(sessionId,locale='en',{version,template}={}){
 if(template!==undefined){
  const mini=sessionId===ANTI_STRESS_MINI_SESSION_ID
  const number=mini?1:ANTI_STRESS_SESSION_IDS.indexOf(sessionId)+1
  const seconds=mini?ANTI_STRESS_MINI_SECONDS:ANTI_STRESS_SESSION_SECONDS
  if(!number||!template||template.sessionId!==sessionId||template.schemaVersion!==version||
     (mini&&version!==ANTI_STRESS_MINI_VERSION)||template.programType!=='therapy'||template.durationSeconds!==seconds||template.minuteDots!==seconds/60||
     !template.templateVersion||!Array.isArray(template.stages)||!Array.isArray(template.fields))return null
  const lang=localeOf(locale)
  return {sessionId,number,version,templateVersion:template.templateVersion,programId:ANTI_STRESS_PROGRAM_ID,
   programType:'therapy',durationSeconds:template.durationSeconds,minuteDots:template.minuteDots,
   title:template.title[lang],skill:template.skill[lang],practice:template.practice[lang],
   stages:template.stages.map(s=>({...s,label:s.label[lang]})),
   fields:template.fields.map(f=>({...f,stage:f.stageId,label:f.label[lang],question:f.question[lang]})),
   ...(template.artifacts?{artifacts:template.artifacts.map(a=>({...a,stage:a.stageId??a.stage,label:a.label[lang]}))}:{})}
 }
 const n=ANTI_STRESS_SESSION_IDS.indexOf(sessionId);if(n<0)return null
 const l=localeOf(locale),d=lessons[n]
 const legacyVersion=ANTI_STRESS_VERSION+'-s'+(n+1)
 const ground=n===0&&version===MY_GROUND_TEMPLATE_VERSION
 if(version!==undefined&&version!==legacyVersion&&!ground)return null
 const fields=ground?groundFields:[before,...d.specific.filter(f=>f.stage==='checkin'),...d.specific.filter(f=>f.stage==='prepare'),consent,status,after,...d.specific.filter(f=>f.stage==='reflect'),confidence,...d.specific.filter(f=>f.stage==='transfer')]
 return {version:ground?version:legacyVersion,programId:ANTI_STRESS_PROGRAM_ID,programType:coachProgramSettings(ANTI_STRESS_PROGRAM_ID).type,sessionId,number:n+1,title:local(d.title,l),skill:local(d.skill,l),durationSeconds:ANTI_STRESS_SESSION_SECONDS,minuteDots:15,
 stages:(ground?groundStages:stages).map((s,i)=>({...s,label:local(ground?s.label:stageLabels[n][i],l)})),
 ...(ground?{artifacts:groundArtifacts.map(a=>({...a,label:local(a.label,l)}))}:{}),practice:local(d.practice,l),fields:fields.map(f=>({...f,label:local(f.label,l),question:local(f.question,l)}))}
}
const miniStages=[
 ['contact',0,20,L('Contact','Контакт','Contacto'),[]],
 ['state',20,45,L('State','Состояние','Estado'),['stress_before','early_signal']],
 ['need',45,70,L('Need','Потребность','Necesidad'),['support_need']],
 ['resource',70,105,L('Resource','Ресурс','Recurso'),['ground_anchor','resource_images','resource_kind','resource_selected','resource_details','resource_quality','resource_phrase']],
 ['ground',105,150,L('Ground','Опора','Anclaje'),['practice_consent','practice_status','resource_response','ground_observation','stress_after']],
 ['integration',150,ANTI_STRESS_MINI_SECONDS,L('Integration','Интеграция','Integración'),['ground_when','skill_confidence','meditation_consent']]
]

export function antiStressMiniScenario(locale='en',template){
 if(template!==undefined)return antiStressScenario(ANTI_STRESS_MINI_SESSION_ID,locale,{version:ANTI_STRESS_MINI_VERSION,template})
 const l=localeOf(locale)
 const ground=antiStressScenario(ANTI_STRESS_SESSION_IDS[0],l)
 const fields=new Map(ground.fields.map(field=>[field.id,field]))
 return {
  ...ground,
  sessionId:ANTI_STRESS_MINI_SESSION_ID,
  version:ANTI_STRESS_MINI_VERSION,
  title:local(L('Anti-Stress Mini','Антистресс Мини','Antiestrés Mini'),l),
  durationSeconds:ANTI_STRESS_MINI_SECONDS,
  minuteDots:ANTI_STRESS_MINI_SECONDS/60,
  practice:local(L(
   'With explicit permission, briefly notice the chosen support while breathing naturally. Eyes can stay open. Return attention to the room after at most 30 seconds or sooner if uncomfortable.',
   'С явного согласия ненадолго отметьте выбранную опору, дыша естественно. Глаза можно оставить открытыми. Верните внимание к комнате не позднее чем через 30 секунд или раньше при дискомфорте.',
   'Con permiso explícito, nota brevemente el apoyo elegido con la respiración natural. Puedes dejar los ojos abiertos. Vuelve a prestar atención a la habitación en un máximo de 30 segundos o antes si hay malestar.'
  ),l),
  stages:miniStages.map(([id,from,to,label])=>({id,from,to,label:local(label,l)})),
  fields:miniStages.flatMap(([stage,,,,fieldIds])=>fieldIds.map(id=>({...fields.get(id),stage})))
 }
}
export const ANTI_STRESS_COURSE=Object.freeze({id:ANTI_STRESS_PROGRAM_ID,type:'therapy',title:L('Anti-Stress · Inner Balance','Антистресс · Внутренняя опора','Antiestrés · Equilibrio interior'),durationSeconds:ANTI_STRESS_PROGRAM_SECONDS,sessionSeconds:ANTI_STRESS_SESSION_SECONDS,sessions:Object.freeze(ANTI_STRESS_SESSION_IDS.map((id,i)=>Object.freeze({id,programId:ANTI_STRESS_PROGRAM_ID,number:i+1,title:lessons[i].title,description:lessons[i].skill})))})
// Advisory only. Does not start the clock, advance a stage or authorize practice.
// Stock authored cues only; a customized pinned practice remains authoritative.
function deepPracticeInstruction(s,locale){
 const authored=antiStressScenario(s.sessionId,locale,{version:s.version})
 return [s.practice,authored?.practice===s.practice?deepPracticeGuidance(s.sessionId,locale):''].filter(Boolean).join(' ')
}
// Symptom-centred RESET coaching guidance for stock full sessions only.
// Advisory: no new fields, version changes, practice permission or writes.
const resetCommon=L(
 'Use one client-chosen recurring stress symptom throughout this run. Treat any stress link as the client’s observation, not a medical explanation. Address the client respectfully, reflect emotion and meaning before choosing one relevant question, offer a tentative professional perspective and invite correction. Never invent or copy coach speech into client evidence; record only client-confirmed answers in existing compatible fields. Leave missing answers unknown. Use prior results only with permission and verified same-run context; if absent, ask briefly rather than assume. Never provoke a symptom, force recall or promise improvement. New severe or unexplained physical symptoms require appropriate medical assessment; urgent signs override coaching.',
 'Сохраняйте один выбранный клиентом повторяющийся симптом на весь курс. Связь со стрессом — наблюдение клиента, не медицинское объяснение. Обращайтесь на «вы», сначала отражайте эмоцию и смысл ответа, затем делитесь осторожным профессиональным наблюдением и приглашайте уточнить; задавайте один уместный вопрос. В протокол — только подтверждённые ответы клиента, не реплики коуча; используйте подходящие существующие поля, неизвестное не додумывайте. Предыдущие результаты используйте только с разрешения и из проверенного контекста того же прохождения. Не вызывайте симптом, не форсируйте воспоминания и не обещайте улучшения. Новые, сильные или необъяснимые физические симптомы требуют медицинской оценки; при неотложных признаках приоритет безопасности.',
 'Mantén un síntoma recurrente elegido por la persona durante todo el curso. La relación con el estrés es una observación, no una explicación médica. Trata a la persona con respeto, refleja primero su emoción y el significado, ofrece una perspectiva profesional tentativa e invita a corregirla; haz una sola pregunta pertinente. Registra solo respuestas confirmadas de la persona en campos existentes compatibles, nunca palabras del coach; deja lo desconocido sin completar. Usa resultados previos solo con permiso y contexto verificado del mismo recorrido. No provoques síntomas, fuerces recuerdos ni prometas mejoría. Los síntomas físicos nuevos, intensos o inexplicados requieren valoración médica; los signos urgentes prevalecen.'
)
const resetStages={
 anti_stress_ground:{
 contact:L('Agree on one symptom in the client’s own words and what would count as a useful change; do not select a symptom for them.','Согласуйте один симптом словами клиента и желаемое изменение; не выбирайте за него.','Acuerda un síntoma en sus propias palabras y qué cambio sería útil; no elijas por la persona.'),
 checkin:L('Explore one recent manageable episode, not a life history: context, earliest noticed sign, thoughts or feelings, body response, usual action and consequence. Ask what happened first instead of imposing a sequence. Use stress_source, triggers, body_signals, emotions, life_impact, early_signal or other existing matching fields only when present. Rate current tension voluntarily, not imagined peak intensity.','Исследуйте один недавний посильный эпизод: обстоятельства, первый сигнал, мысли или чувства, телесный отклик, привычное действие и последствия. Уточните, что было первым, не навязывая порядок. Используйте stress_source, triggers, body_signals, emotions, life_impact, early_signal и другие подходящие поля только если они есть. Добровольная оценка текущего напряжения, не воображаемого пика.','Explora un episodio reciente manejable: contexto, primera señal, pensamientos o emociones, respuesta corporal, conducta habitual y consecuencias. Pregunta qué pasó primero sin imponer un orden. Usa solo los campos existentes compatibles. Valora voluntariamente la tensión actual, no un pico imaginado.'),
 need:L('Explore what support or freedom of action the client wants in that episode; confirm the agreed focus and a realistic goal. A need is not a diagnosis or cause.','Исследуйте, какой поддержки или свободы действий хочется в этом эпизоде; подтвердите фокус и реалистичную цель. Потребность не является диагнозом или причиной.','Explora qué apoyo o libertad de acción desea en ese episodio; confirma el foco y una meta realista. Una necesidad no es diagnóstico ni causa.'),
 prepare:L('Find an accessible anchor linked to the early signal; allow an external nonvisual option. Do not prescribe imagery.','Найдите доступную опору для момента раннего сигнала; разрешите внешний невизуальный вариант, не навязывайте образ.','Encuentra un apoyo accesible al notar la señal temprana; permite una opción externa no visual, sin imponer imágenes.'),
 resources:L('Ask about an actual exception: when was a similar situation a little easier, what helped, and which detail is comfortable now? Choose one client-originated support or external anchor.','Найдите реальное исключение: когда похожая ситуация была чуть легче, что помогало и какая деталь сейчас комфортна? Выберите одну собственную опору клиента или внешний ориентир.','Busca una excepción real: cuándo fue algo más fácil una situación similar, qué ayudó y qué detalle resulta cómodo ahora. Elige un apoyo propio o una referencia externa.'),
 practice:L('Try the already agreed anchor only if explicitly permitted, at ordinary present-moment intensity; no symptom induction.','Пробуйте только согласованную опору при явном разрешении, в текущем обычном состоянии, без вызова симптома.','Prueba solo el apoyo acordado con permiso explícito, en el estado actual, sin inducir síntomas.'),
 reflect:L('Ask what was actually noticed, including no change or discomfort; compare the same current tension measure only when comparable.','Уточните реальный отклик, включая отсутствие изменений или дискомфорт; сопоставляйте только одинаковую текущую шкалу.','Pregunta qué notó realmente, incluso sin cambios o con malestar; compara solo la misma medida actual.'),
 transfer:L('Reflect the confirmed map and earliest choice point; agree an optional observation of one naturally occurring episode. Do not require symptom monitoring.','Отразите подтверждённую карту и раннюю точку выбора; согласуйте добровольное наблюдение одного естественного эпизода. Не требуйте контроля симптома.','Refleja el mapa confirmado y el primer punto de elección; acuerda observar opcionalmente un episodio natural. No exijas vigilar síntomas.')
 },
 anti_stress_calm:{
 contact:L('With permission revisit the same symptom and the real experience of the prior anchor; absence of practice is valid.','С разрешения вернитесь к тому же симптому и реальному опыту опоры; отсутствие практики допустимо.','Con permiso vuelve al mismo síntoma y a la experiencia real con el apoyo; no practicar es válido.'),
 checkin:L('Use calm_context and calm_signal to explore one manageable occurrence of the same symptom agreed with the client. Ask which emotion, need or protective action the client notices and when the pattern is less strong; capture only answers in matching available fields, not a causal theory.','Через calm_context и calm_signal уточните один посильный эпизод того же симптома. Исследуйте, какую эмоцию, потребность или защитное действие замечает клиент и когда реакция слабее; вносите только ответы в подходящие поля, не причинную теорию.','Con calm_context y calm_signal explora un episodio manejable del mismo síntoma. Pregunta qué emoción, necesidad o acción protectora nota y cuándo la reacción es menor; registra solo respuestas en campos compatibles, no una teoría causal.'),
 prepare:L('Offer a choice based on what the client reported: external orientation, gentle release, natural breath if comfortable, or an agreed supportive phrase. Ask explicit permission; respect refusal.','Предложите выбор с учётом ответа: внешний ориентир, мягкое отпускание усилия, естественное дыхание если комфортно или согласованная фраза. Запросите явное согласие; уважайте отказ.','Ofrece opciones según su relato: orientación externa, soltar esfuerzo suavemente, respiración natural si es cómoda o una frase acordada. Pide permiso explícito; respeta el rechazo.'),
 practice:L('Test one chosen small regulation action; never repeat a completed trial just to fill time.','Проверьте один выбранный малый способ регуляции; не повторяйте завершённую пробу ради заполнения времени.','Prueba una pequeña acción elegida; no repitas una prueba ya realizada para llenar el tiempo.'),
 reflect:L('Compare actual experience before and after, including no change or worsening; ask what was helpful and what should be avoided.','Сопоставьте реальный отклик до и после, включая отсутствие изменения или ухудшение; уточните, что помогло и что исключить.','Compara la experiencia real antes y después, incluso sin cambio o empeoramiento; pregunta qué ayudó y qué evitar.'),
 transfer:L('Confirm the personal regulator: early signal → chosen small step → fallback or stop rule. Record calm_steps, calm_fallback and calm_when from the client’s own confirmed wording. Optional test only in an ordinary natural situation.','Подтвердите личный регулятор: ранний сигнал → выбранный малый шаг → запасной вариант или остановка. Запишите calm_steps, calm_fallback и calm_when из подтверждённых слов клиента. Добровольная проба только в обычной естественной ситуации.','Confirma el regulador: señal temprana → pequeño paso elegido → alternativa o parada. Registra calm_steps, calm_fallback y calm_when en palabras confirmadas. Prueba opcional solo en una situación natural.')
 },
 anti_stress_resource:{
 contact:L('Ask what actually happened when the client tried their chosen regulator, if they tried it. Do not claim prior success.','Уточните, что реально происходило при применении выбранного регулятора, если клиент пробовал. Не утверждайте прошлый успех.','Pregunta qué ocurrió al probar el regulador elegido, si lo probó. No supongas éxito previo.'),
 checkin:L('Choose one upcoming ordinary situation connected to the same symptom. Explore the familiar response, the desired feasible action, available resources and real barriers.','Выберите одну ближайшую обычную ситуацию, связанную с тем же симптомом. Уточните привычную реакцию, желаемое посильное действие, доступные ресурсы и реальные препятствия.','Elige una situación cotidiana próxima vinculada al mismo síntoma. Explora la respuesta habitual, una acción deseada viable, los recursos disponibles y las barreras reales.'),
 prepare:L('Agree on one if–then plan using the confirmed early signal and accessible support, including an option to do less or skip. Seek permission before rehearsal.','Согласуйте один план «если — то» с подтверждённым ранним сигналом и доступной опорой, включая возможность сделать меньше или пропустить. До репетиции получите согласие.','Acuerda un plan si–entonces con la señal temprana confirmada y el apoyo disponible, con opción de hacer menos u omitir. Pide permiso antes del ensayo.'),
 practice:L('Rehearse one feasible action in a neutral ordinary situation, not reliving a memory; return to the room and stop if uncomfortable.','Отрепетируйте одно посильное действие в нейтральной бытовой ситуации без повторного проживания; верните внимание к комнате и остановитесь при дискомфорте.','Ensaya una acción viable en una situación cotidiana neutra, sin revivir recuerdos; vuelve al entorno y para si hay malestar.'),
 reflect:L('Ask whether the action felt feasible even with tension present, what might block it, and what the client would change. Do not infer symptom resolution.','Уточните, посильно ли действие даже при напряжении, что может помешать и что клиент изменил бы. Не делайте вывода об исчезновении симптома.','Pregunta si la acción resulta viable incluso con tensión, qué podría dificultarla y qué cambiaría. No infieras que desapareció el síntoma.'),
 transfer:L('Confirm the if–then response in resource_plan, a routine cue, a low-energy fallback and when to seek human support. Offer an optional seven-day plan using only agreed actions; no unconfirmed outcome or automatic homework.','Подтвердите «если — то» в resource_plan, подсказку routine_cue, минимальный вариант low_energy_option и условие обращения за помощью support_threshold. Предложите добровольный семидневный план только из согласованных действий; без вымышленных результатов и автоматических заданий.','Confirma el plan si–entonces en resource_plan, una señal routine_cue, alternativa low_energy_option y cuándo buscar apoyo support_threshold. Ofrece un plan opcional de siete días solo con acciones acordadas; sin resultados inventados ni tareas automáticas.')
 }
}
function deepResetGuidance(s,locale,stage){
 const authored=antiStressScenario(s.sessionId,locale,{version:s.version})
 if(!authored||authored.practice!==s.practice||!Object.hasOwn(resetStages,s.sessionId))return ''
 const l=localeOf(locale),st=resetStages[s.sessionId]
 if(stage)return st[stage]?local(st[stage],l):''
 return [local(resetCommon,l),...s.stages.map(x=>st[x.id]?x.label+': '+local(st[x.id],l):'').filter(Boolean)].join('\n')
}
export function antiStressTimeGuidance(sessionId,seconds,locale='en',options){
 const s=antiStressScenario(sessionId,locale,options)
 if(!s||!Number.isFinite(seconds)||seconds<0)return ''
 if(seconds>=900)return 'End the practice gently. No new questions or tasks; do not claim a trusted timed end or mastery.'
 const stage=s.stages.find(x=>seconds>=x.from&&seconds<x.to)
 const focus=deepResetGuidance(s,locale,stage.id);const withFocus=instruction=>[instruction,focus].filter(Boolean).join(' ')
 if(stage.id==='contact')return withFocus('Reconnect using verified preferred name and previous protocol; ask whether the client wants to begin. Explicit consent is required before active time. Never rush.')
 if(stage.id==='practice')return withFocus('Only after recorded explicit practice consent: '+deepPracticeInstruction(s,locale)+' Stop or adapt when asked; skip if consent absent. Do not rush to fill fields.')
 if(stage.id==='transfer')return withFocus('Close gently, no new intervention or forced homework. Only if useful, confirm a small carryover or an already discussed plan. '+s.fields.filter(f=>f.stage===stage.id).map(f=>f.question).join(' / ')+' Ask at most one, skip any unwanted question.')
 return withFocus(stage.label+': '+s.fields.filter(f=>f.stage===stage.id).map(f=>f.question).join(' / ')+' Ask at most one at a time, not a checklist. Skip any unwanted question.')
}
export function antiStressLiveInstruction(sessionId,locale='en',options){
 const s=antiStressScenario(sessionId,locale,options);if(!s)throw Error('ANTI_STRESS_SESSION_INVALID')
 return [coachProgramModeInstruction(ANTI_STRESS_PROGRAM_ID),'15 active minutes maximum; six advisory stages, not proof of completion. Session '+s.number+': '+s.skill+'.',
  'Before the clock: load owner-authorized prior protocol and verified preferred name, invite explicit session start/resume. Advisory minutes: '+s.stages.map(stage=>stage.label+' '+stage.from/60+'–'+stage.to/60).join(', ')+'. Safety overrides the schedule.',
  'For authorized personal protocols, ask the baseline stress_before as its own question, on the 0–10 scale, before practice. Wait for a completed explicit number or explicit decline; use the existing reviewed-field gate, clarify ambiguous or out-of-range numbers, and never infer a score. After practice feedback, ask stress_after for the same target and scale in its own turn and wait for the verified number or explicit decline. Ask readiness to finish separately, only after the rating question is resolved. Respect stop requests, safety, and time limits; missing measurements remain missing.',
  deepResetGuidance(s,locale),'Practice: '+deepPracticeInstruction(s,locale), 'After real explicit practice permission, guide the exercise in the live audio dialogue, one spoken cue at a time with comfortable silence. Do not substitute a discussion or the written meditation artifact for an attempted exercise. Use the bound practice window; never extend it by shortening safe closure. Stop on refusal, distress or interruption. Only reviewed client evidence may mark a practice attempted. In My Ground the personal meditation artifact remains a distinct, consented resource for later use, not evidence of live delivery.', 'Session 1: confirm resource wording, comfort and explicit permission; do not invent images, details or effects. Only a confirmed comfortable or neutral tried resource can enter a personal meditation. No imagery is required. Session 2: use previous meditation only with fresh permission; session 3: review actual experience and agree a realistic optional routine.','Protocol fields by session stage (ask only when relevant, one at a time, never invent answers): '+s.stages.map(stage=>stage.label+' ['+s.fields.filter(f=>f.stage===stage.id).map(f=>f.id+(s.version===MY_GROUND_TEMPLATE_VERSION?' ('+f.label+')':'')+': '+f.question).join('; ')+']').join(' → '),
  'Practice refusal is a valid choice; do not call it mastery or pressure a different exercise. No automatic homework, medical interpretation or guarantee of stress reduction. Pause/disconnect is not completion.'].join('\n')
}
// This projection consumes ONLY an authenticated server-reviewed field ledger;
// it is not an endpoint, extractor, consent validator or storage writer.
// Missing/ambiguous/duplicate/unverified rows are never turned into results.
const validValue=(f,v)=>f.kind==='rating'?Number.isInteger(v)&&v>=0&&v<=10:f.kind==='choice'?f.choices.includes(v):typeof v==='string'&&v.trim().length>0&&v.length<=2000
export function antiStressProtocolRows(sessionId,ledger=[],locale='en',options){
 const s=antiStressScenario(sessionId,locale,options);if(!s)throw Error('ANTI_STRESS_SESSION_INVALID')
 return projectAntiStressRows(s,ledger)
}

export function antiStressMiniProtocolRows(ledger=[],locale='en',template){
 return projectAntiStressRows(antiStressMiniScenario(locale,template),ledger)
}

function projectAntiStressRows(s,ledger){
 const rows=Array.isArray(ledger)?ledger:[]
 const projected=s.fields.map(f=>{
  const candidates=rows.filter(r=>r?.fieldId===f.id)
  const r=candidates.length===1?candidates[0]:null
  const base={fieldId:f.id,stage:f.stage,label:f.label,question:f.question}
  if(!r||r.scenarioVersion!==s.version||r.reviewed!==true||typeof r.evidenceId!=='string'||!r.evidenceId.trim())return {...base,status:'not_explored',value:null}
  if(r.status==='skipped')return {...base,status:'skipped',value:null,evidenceId:r.evidenceId}
  if(r.status!=='confirmed'||!validValue(f,r.value))return {...base,status:'needs_confirmation',value:null}
  return {...base,status:'confirmed',value:r.value,evidenceId:r.evidenceId}
 })
 const consentRow=projected.find(r=>r.fieldId==='practice_consent')
 // A reported attempt is never attributed to this guided practice if no
 // recorded consent exists. A separately reported refusal remains readable.
 return projected.map(r=>r.fieldId==='practice_status'&&['attempted','adapted','stopped'].includes(r.value)&&consentRow?.value!=='accepted'?{...r,status:'needs_confirmation',value:null,evidenceId:undefined}:r)
}
// Deterministic text draft: no model call, no invented imagery and no automatic audio.
// Only exact reviewed rows, explicitly accepted reuse, and a tried comfortable
// or neutral resource. Omit optional details until individually approved.
// A decline, stopped practice or adverse response never produces a meditation.
function antiStressMeditation(rows,locale='en',paced=false){
 const get=id=>rows.find(r=>r.fieldId===id&&r.status==='confirmed')?.value??null
 const kind=get('resource_kind'),selected=get('resource_selected'),response=get('resource_response')
 if(get('meditation_consent')==='declined')return {status:'declined',body:null}
 if(get('practice_consent')!=='accepted'||!['attempted','adapted'].includes(get('practice_status'))||!['comfortable','neutral'].includes(response)||get('meditation_consent')!=='accepted'||!['imagery','nonvisual'].includes(kind)||!selected)return {status:'needs_input',body:null}
 const l=localeOf(locale)
 const t={
 en:{title:'My Personal Meditation',intro:'If comfortable, notice the surface supporting you. Keep your eyes open if you wish. Let your breathing remain natural.',image:'If you wish, recall your own chosen image: ',anchor:'If you wish, notice your chosen nonvisual support: ',middle:'Stay at a comfortable distance. There is no need to change how you feel. You may leave the resource at any moment.',end:'When ready, notice the room and the surface beneath you again. If discomfort increases, stop. Do not practice while driving.'},
 ru:{title:'Моя персональная медитация',intro:'Если комфортно, почувствуйте поверхность под собой. Можно оставить глаза открытыми. Пусть дыхание остаётся естественным.',image:'Если хочется, вспомните ваш собственный выбранный образ: ',anchor:'Если хочется, обратите внимание на выбранную невизуальную опору: ',middle:'Оставайтесь на комфортном расстоянии. Не нужно менять своё состояние. Можно оставить ресурс в любой момент.',end:'Когда будете готовы, снова обратите внимание на комнату и поверхность под собой. При усилении дискомфорта остановитесь. Не практикуйте за рулём.'},
 es:{title:'Mi meditación personal',intro:'Si te resulta cómodo, nota la superficie que te sostiene. Puedes dejar los ojos abiertos. Mantén la respiración natural.',image:'Si quieres, recuerda tu propia imagen elegida: ',anchor:'Si quieres, nota tu apoyo no visual elegido: ',middle:'Mantén una distancia cómoda. No necesitas cambiar cómo te sientes. Puedes dejar el recurso en cualquier momento.',end:'Cuando quieras, vuelve a notar la habitación y la superficie que te sostiene. Si aumenta el malestar, detente. No practiques al conducir.'}
 }[l]
 const labels={
 en:{resource_details:'If it still feels comfortable, notice the detail you described: ',resource_quality:'You named this quality: ',resource_phrase:'If you wish, recall your own words: '},
 ru:{resource_details:'Если по-прежнему комфортно, обратите внимание на описанные вами детали: ',resource_quality:'Вы назвали такое качество: ',resource_phrase:'Если хочется, вспомните свои слова: '},
 es:{resource_details:'Si sigue siendo cómodo, nota el detalle que describiste: ',resource_quality:'Nombraste esta cualidad: ',resource_phrase:'Si quieres, recuerda tus propias palabras: '}
 }[l]
 const fields=['resource_selected',...Object.keys(labels).filter(id=>get(id)!==null)]
 const detailParagraphs=fields.slice(1).map(id=>labels[id]+'«'+get(id)+'».')
 const sources=fields.map(id=>rows.find(r=>r.fieldId===id&&r.status==='confirmed'))
 // Include all gates, not only the words included in the text. A changed
 // resource type, practice outcome or consent invalidates the old artifact.
 const gateFields=['practice_consent','practice_status','resource_kind','resource_response','meditation_consent']
 const gateEvidenceIds=gateFields.map(id=>rows.find(r=>r.fieldId===id&&r.status==='confirmed').evidenceId)
 const sourceEvidenceIds=sources.map(r=>r.evidenceId)
 if(new Set([...sourceEvidenceIds,...gateEvidenceIds]).size!==sourceEvidenceIds.length+gateEvidenceIds.length)return {status:'needs_input',body:null}
 const anchor=(kind==='imagery'?t.image:t.anchor)+'«'+selected+'».'
 let paragraphs=[t.intro,anchor,t.middle,...detailParagraphs,t.end]
 if(paced){
  // The stops belong to the private reading guide, never to the verified course clock.
  const guidance={
   en:{opening:'Allow about three to five minutes if you wish. You can shorten any pause or finish at any time.',pause:'Pause here for about 30 seconds, if comfortable.',notice:'Notice what it is like to stay with your chosen support. You can return to the surface supporting you whenever you wish.',return:'Take your time returning. Notice what you would like to carry into the next part of your day.'},
   ru:{opening:'Если хочется, отведите на практику от трёх до пяти минут. Любую паузу можно сократить, а практику закончить в любой момент.',pause:'Если вам комфортно, побудьте здесь около 30 секунд.',notice:'Заметьте, как вам сейчас с выбранной опорой. Когда захотите, можно снова почувствовать поверхность, на которой вы находитесь.',return:'Возвращайтесь в удобном для вас темпе. Заметьте, что вам хочется взять из этой практики в свой день.'},
   es:{opening:'Si quieres, dedica entre tres y cinco minutos a esta práctica. Puedes acortar cualquier pausa o terminar en cualquier momento.',pause:'Si te resulta cómodo, haz una pausa de unos 30 segundos.',notice:'Observa cómo te sientes con el apoyo que elegiste. Si quieres, vuelve a notar la superficie que te sostiene.',return:'Vuelve a tu propio ritmo. Observa qué te gustaría llevarte de esta práctica para el resto del día.'}
  }[l]
  paragraphs=[guidance.opening,t.intro,guidance.pause,anchor,guidance.pause,t.middle,...detailParagraphs,guidance.pause,guidance.notice,guidance.pause,t.end,guidance.return]
 }
 return {status:'draft',language:l,title:t.title,body:paragraphs.join('\n\n'),sourceEvidenceIds,sourceFieldIds:fields,gateEvidenceIds}
}
export function antiStressResult(sessionId,ledger=[],locale='en',options){
 const s=antiStressScenario(sessionId,locale,options);if(!s)throw Error('ANTI_STRESS_SESSION_INVALID')
 return buildAntiStressResult(s,ledger,locale)
}

export function antiStressMiniResult(ledger=[],locale='en',template){
 return buildAntiStressResult(antiStressMiniScenario(locale,template),ledger,locale)
}

function buildAntiStressResult(s,ledger,locale){
 const rows=projectAntiStressRows(s,ledger)
 const get=id=>rows.find(r=>r.fieldId===id&&r.status==='confirmed')?.value??null
 const before=get('stress_before'),after=get('stress_after')
 // Owner edits can revise the archive, but cannot certify that a changed
 // meditation resource was actually tried under the recorded practice.
 const ownerChangedMeditationSource=s.number===1&&Array.isArray(ledger)&&ledger.some(row=>
  row?.origin==='owner_batch_review'&&['resource_selected','resource_details','resource_quality','resource_phrase'].includes(row.fieldId))
 const ids=[['early_signal','ground_anchor','ground_observation','ground_when'],['calm_signal','calm_variant','calm_observation','calm_when'],['resource_need','chosen_resource','resource_observation','resource_plan']][s.number-1]
 return {version:s.version,sessionId:s.sessionId,programType:'therapy',skill:s.skill,stress:{before,after,change:before!==null&&after!==null?after-before:null,scale:[0,10],selfReported:true},
  signalOrNeed:get(ids[0]),chosenResource:get(ids[1]),observation:get(ids[2]),carryover:get(ids[3]),practiceStatus:get('practice_status'),practiceConsent:get('practice_consent'),confidence:get('skill_confidence'),
  ...(s.number===1?{meditation:ownerChangedMeditationSource?{status:'needs_input',body:null}:antiStressMeditation(rows,locale,s.version===MY_GROUND_TEMPLATE_VERSION),resources:{images:get('resource_images'),kind:get('resource_kind'),selected:get('resource_selected'),details:get('resource_details'),quality:get('resource_quality'),phrase:get('resource_phrase'),response:get('resource_response')}}:s.number===2?{calmPlan:{meditationFeedback:get('meditation_feedback'),context:get('calm_context'),steps:get('calm_steps'),fallback:get('calm_fallback')}}:{resourcePlan:{previousFeedback:get('previous_practice_feedback'),availableResources:get('available_resources'),dailyCue:get('routine_cue'),fallback:get('low_energy_option'),supportThreshold:get('support_threshold')}}),
  partial:rows.some(r=>r.status!=='confirmed'),unresolved:rows.filter(r=>!['confirmed','skipped'].includes(r.status)).map(r=>r.fieldId)}
}

// Server Director seam for future authenticated runner. Inputs must come from
// the owner-scoped consent/clock ledger and safety classifier, not the model,
// a query parameter or the browser. This function does not persist or advance.
export function antiStressDirective(sessionId,context={},locale='en'){
 const options={version:context.scenarioVersion,template:context.template}
 const scenario=antiStressScenario(sessionId,locale,options);if(!scenario)throw Error('ANTI_STRESS_SESSION_INVALID')
 const {sessionConsent,practiceConsent,practiceStatus,elapsedSeconds,clientRequest}=context
 const base={programType:'therapy',scenarioVersion:scenario.version,pace:'slow',maxQuestions:1,allowSilence:true}
 // Only the bound server-reviewed ledger supplies resolved field IDs. A
 // resolved field is not necessarily a successful or completed practice.
 const resolved=new Set(Array.isArray(context.resolvedFieldIds)?context.resolvedFieldIds:[])
 const ground=scenario.version===MY_GROUND_TEMPLATE_VERSION
 const openQuestions=stage=>{
  const open=scenario.fields.filter(f=>f.stage===stage&&!resolved.has(f.id))
  return (ground?open.slice(0,1):open).map(f=>f.question)
 }
 const reflection=()=>{const stage=ground?'practice':'reflect';const questions=openQuestions(stage);return {...base,stage,action:'listen-and-reflect',maxQuestions:questions.length?1:0,instruction:'The practice is already reported as tried or adapted. Do not repeat it merely to fill the time window. Listen first; invite at most one still-open reflection if welcome. '+questions.join(' / ')}}
 const safetyAction=therapySafetyDisposition(context)
 if(safetyAction)return {...base,action:safetyAction,maxQuestions:safetyAction==='assess-safety'?1:0}
 if(sessionConsent!=='accepted')return {...base,action:'invite-explicit-start',maxQuestions:1}
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0)return {...base,action:'hold',maxQuestions:0}
 if(elapsedSeconds>=900)return {...base,action:'gentle-close',maxQuestions:0}
 const stage=scenario.stages.find(s=>elapsedSeconds>=s.from&&elapsedSeconds<s.to).id
 if(clientRequest==='slow')return {...base,stage,action:'reflect-and-wait',maxQuestions:0}
 if(stage==='practice'){
  if(practiceConsent==='declined'||clientRequest==='skip')return {...base,stage,action:'respect-skip',maxQuestions:0}
  if(practiceStatus==='stopped'||practiceStatus==='declined'||practiceStatus==='not_attempted'||resolved.has('practice_status')&&!practiceStatus)return {...base,stage,action:'respect-skip',maxQuestions:0}
  if(practiceConsent!=='accepted')return resolved.has('practice_consent')?{...base,stage,action:'respect-skip',maxQuestions:0}:{...base,stage,action:'invite-practice-consent',maxQuestions:1}
  if(practiceStatus==='attempted'||practiceStatus==='adapted')return reflection()
  return {...base,stage,action:'guide-one-cue-and-wait',instruction:[deepPracticeInstruction(scenario,locale),deepResetGuidance(scenario,locale,'practice')].filter(Boolean).join(' '),maxQuestions:0}
 }
 const questions=openQuestions(stage)
 if(stage!=='contact'||ground)return {...base,stage,action:stage==='transfer'?'gentle-integration':'listen-and-reflect',maxQuestions:questions.length?1:0,instruction:(stage==='transfer'?'Close gently; no new intervention or forced homework. ':'Respond to the client first. ')+(questions.length?'One still-open question only if welcome: '+questions.join(' / ')+' '+deepResetGuidance(scenario,locale,stage):'All listed questions have been answered or skipped; do not repeat them. Reflect or allow silence.')}
 return {...base,stage,action:'listen-and-reflect',instruction:antiStressTimeGuidance(sessionId,elapsedSeconds,locale,options)}
}
// Course report keeps each session distinct; no averaging, interpolation or
// automatic clinical conclusion. Caller must already scope one exact courseRun.
export function antiStressCourseResult(ledgersBySession={},locale='en'){
 return {programId:ANTI_STRESS_PROGRAM_ID,programType:'therapy',version:ANTI_STRESS_VERSION,
  sessions:ANTI_STRESS_SESSION_IDS.map(id=>antiStressResult(id,ledgersBySession[id]??[],locale))}
}
