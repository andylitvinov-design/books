// Authored private protocol editions; publishing a template is not provider admission.
import {EXPRESS_RELAX_LESSONS} from './express-relax.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
const L=(en,ru,es)=>({en,ru,es})
const stages=[
 ['contact',0,15,L('Contact','Контакт','Contacto')],
 ['assess',15,45,L('Assess','Оценка','Evaluación')],
 ['insight',45,60,L('Insight','Подход','Enfoque')],
 ['practice',60,150,L('Practice','Практика','Práctica')],
 ['integrate',150,170,L('Integrate','Интеграция','Integración')],
 ['close',170,180,L('Close','Завершение','Cierre')]
]
const F=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label,question,...extra})
const common=[
 F('initial_state','contact','text',L('Initial state','Исходное состояние','Estado inicial'),L('How are you right now?','Как вы сейчас?','¿Cómo estás ahora?')),
 F('target_label','assess','text',L('Agreed focus','Согласованная тема','Enfoque acordado'),L('What one state would you like to focus on?','С каким одним состоянием вы хотите поработать?','¿En qué estado quieres centrarte?')),
 F('stress_before','assess','rating',L('Intensity before','Интенсивность до','Intensidad inicial'),L('How intense is that same state right now, from 0 to 10?','Насколько сильно именно это состояние сейчас, от 0 до 10?','¿Qué intensidad tiene ese mismo estado ahora, de 0 a 10?'),{min:0,max:10}),
 F('practice_consent','insight','consent',L('Practice choice','Согласие на практику','Permiso para practicar'),L('Would you like to try this gentle exercise?','Хотите попробовать эту мягкую практику?','¿Quieres probar esta práctica suave?')),
 F('practice_status','practice','choice',L('Practice status','Статус практики','Estado de práctica'),L('Did you try, adapt, stop or decline the practice?','Вы попробовали, изменили, остановили или решили не делать практику?','¿Probaste, adaptaste, detuviste o rechazaste la práctica?'),{choices:['attempted','adapted','stopped','declined','not_attempted']}),
 F('stress_after','integrate','rating',L('Intensity after','Интенсивность после','Intensidad final'),L('How intense is the original state now, on the same 0 to 10 scale?','Насколько сильно исходное состояние сейчас по той же шкале от 0 до 10?','¿Qué intensidad tiene el estado original ahora en la misma escala de 0 a 10?'),{min:0,max:10}),
 F('observation','integrate','text',L('Observation','Наблюдение','Observación'),L('What did you notice, if anything?','Что вы заметили, если что-то заметили?','¿Qué notaste, si algo?')),
 F('recommendation','close','text',L('Chosen reminder','Выбранная рекомендация','Recordatorio elegido'),L('What small reminder would you choose for later?','Какую небольшую подсказку вы хотели бы сохранить на будущее?','¿Qué pequeño recordatorio elegirías para después?'))
]
const specifics={
 mira:[['bodyArea','assess',L('Body area','Область тела','Zona corporal'),L('Where do you notice this, if comfortable to say?','Где это заметно, если вам комфортно сказать?','¿Dónde lo notas, si te resulta cómodo decirlo?')],['anchorType','insight',L('Chosen anchor','Выбранная опора','Anclaje elegido'),L('Which external support feels comfortable to notice?','Какую внешнюю опору комфортно замечать?','¿Qué apoyo externo te resulta cómodo notar?')],['noticedChange','integrate',L('Change in grounding','Изменение ощущения опоры','Cambio en el apoyo'),L('What changed in the feeling of support?','Что изменилось в ощущении опоры?','¿Qué cambió en la sensación de apoyo?')]],
 harry:[['muscleArea','assess',L('Muscle area','Область мышц','Zona muscular'),L('Where would you prefer to notice effort?','Где вам удобнее заметить усилие?','¿Dónde prefieres notar el esfuerzo?')],['releaseVariant','insight',L('Release option','Вариант расслабления','Opción de relajación'),L('Which gentle release would you choose?','Какой мягкий вариант расслабления выберете?','¿Qué opción suave elegirías?')],['noticedContrast','integrate',L('Noticed contrast','Замеченный контраст','Contraste observado'),L('What difference did you notice between effort and release?','Какую разницу заметили между усилием и расслаблением?','¿Qué diferencia notaste entre esfuerzo y relajación?')]],
 sofia:[['emotionLabel','assess',L('Emotion named','Названная эмоция','Emoción nombrada'),L('What emotion would you like to acknowledge, if any?','Какую эмоцию хотите признать, если хотите?','¿Qué emoción quieres reconocer, si alguna?')],['supportivePhrase','insight',L('Kind phrase','Поддерживающая фраза','Frase de apoyo'),L('Which kind words would you choose for yourself?','Какие добрые слова вы выбрали бы для себя?','¿Qué palabras amables elegirías para ti?')],['feltResponse','integrate',L('Response','Отклик','Respuesta'),L('How did the phrase feel, if you tried it?','Как откликнулась фраза, если вы её попробовали?','¿Cómo te sentiste con la frase, si la probaste?')]],
 alex:[['overloadTopic','assess',L('Overload focus','Тема перегрузки','Tema de sobrecarga'),L('Which part of the overload matters now?','Какая часть перегрузки сейчас важна?','¿Qué parte de la sobrecarga importa ahora?')],['postponedItem','integrate',L('Later','Можно отложить','Para después'),L('What could wait until later?','Что может подождать до потом?','¿Qué puede esperar hasta después?')],['controllableItem','integrate',L('Within control','В пределах контроля','Bajo tu control'),L('What is within your control now, if anything?','Что сейчас в пределах вашего контроля, если что-то есть?','¿Qué está bajo tu control ahora, si algo?')]],
 merlin:[['thoughtTheme','assess',L('Thought theme','Тема мыслей','Tema del pensamiento'),L('What kind of thought is present, if you wish to name it?','Какая мысль сейчас присутствует, если хотите назвать?','¿Qué pensamiento está presente, si quieres nombrarlo?')],['attentionAnchor','insight',L('Attention anchor','Ориентир внимания','Anclaje de atención'),L('Which neutral point of attention would you choose?','Какой нейтральный ориентир внимания выберете?','¿Qué punto neutro de atención elegirías?')],['observedExperience','integrate',L('Observed experience','Опыт наблюдения','Experiencia observada'),L('What was it like to notice a thought without following it?','Каково было замечать мысль, не следуя за ней?','¿Cómo fue notar un pensamiento sin seguirlo?')]],
 genie:[['resourceImageOrObject','insight',L('Image or object','Образ или предмет','Imagen u objeto'),L('Which neutral or pleasant image or object would you choose?','Какой нейтральный или приятный образ либо предмет выберете?','¿Qué imagen u objeto neutro o agradable elegirías?')],['sensoryDetail','integrate',L('Sensory detail','Сенсорная деталь','Detalle sensorial'),L('Which detail felt comfortable to notice?','Какую деталь было комфортно замечать?','¿Qué detalle te resultó cómodo notar?')],['resourceAction','close',L('Resource action','Ресурсное действие','Acción de recurso'),L('What small moment of comfort might you choose later?','Какой небольшой момент комфорта выберете позже?','¿Qué pequeño momento de comodidad elegirías después?')]],
 max:[['situation','assess',L('Situation','Ситуация','Situación'),L('What feels too large right now, if you wish to say?','Что сейчас кажется слишком большим, если хотите сказать?','¿Qué parece demasiado grande ahora, si quieres decirlo?')],['chosenMicroAction','integrate',L('Chosen small action','Выбранное микродействие','Pequeña acción elegida'),L('What small action or rest would you choose?','Какое маленькое действие или отдых выберете?','¿Qué pequeña acción o descanso elegirías?')],['readinessOptional','close',L('Readiness','Готовность','Disposición'),L('How ready do you feel to choose that step, if you wish to rate it, from 0 to 10?','Если хотите, насколько готовы выбрать этот шаг, от 0 до 10?','Si quieres, ¿qué disposición tienes para elegir ese paso, de 0 a 10?')]]
}
export function expressRelaxPrivateTemplates(){
 return EXPRESS_RELAX_LESSONS.map(lesson=>{
  const extra=specifics[lesson.coachId].map(([id,stage,label,question])=>F(id,stage,id==='readinessOptional'?'rating':'text',label,question,id==='readinessOptional'?{min:0,max:10}:{}))
  const version='hh-express-relax-private-v1-'+lesson.coachId
  const fields=stages.flatMap(([stage])=>[...common,...extra].filter(f=>f.stageId===stage))
  // Keep a brief required path; all extra reflections can be skipped.
  return validateProtocolTemplate({sessionId:lesson.id,templateVersion:version,schemaVersion:version,releaseId:'',programType:'therapy',durationSeconds:180,minuteDots:3,
   coachId:lesson.coachId,methodId:lesson.methodId,title:lesson.title,skill:lesson.description,
   stages:stages.map(([id,from,to,label])=>({id,from,to,label})),fields})
 })
}

