// Authored private protocol editions; publishing a template is not provider admission.
import {EXPRESS_RELAX_LESSONS,expressRelaxOpening,expressRelaxProposal} from './express-relax.mjs'
import {EXPRESS_RELAX_LESSONS as historicalLessons,expressRelaxOpening as historicalOpening,expressRelaxProposal as historicalProposal} from './express-relax-legacy-content.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
import {EXPRESS_RELAX_LESSONS as v3Lessons,expressRelaxOpening as v3Opening,expressRelaxProposal as v3Proposal} from './express-relax-v3-content.mjs'
import {EXPRESS_RELAX_ARTS} from './express-relax-arts.mjs'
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
const privatePractice={
 mira:L('Notice a neutral object, then contact of feet or seat with a supporting surface. Let breathing remain natural, pause, and return to the room.','Заметьте нейтральный предмет, затем контакт стоп или сиденья с поверхностью. Дышите естественно, сделайте паузу и вернитесь вниманием в комнату.','Nota un objeto neutro y el contacto de los pies o el asiento con la superficie. Respira naturalmente, haz una pausa y vuelve a la habitación.'),
 harry:L('Rest the hands. If comfortable, briefly contrast very light effort and release, then rest shoulders or jaw. Never strain or hold breath.','Дайте кистям отдохнуть. Если комфортно, ненадолго сравните лёгкое усилие и отпускание, затем расслабьте плечи или челюсть. Без боли и задержек дыхания.','Descansa las manos. Si es cómodo, contrasta un esfuerzo muy ligero con soltarlo y relaja hombros o mandíbula. Sin dolor ni retener la respiración.'),
 sofia:L('Acknowledge the chosen emotion gently if desired. Choose a kind phrase or a neutral external anchor; allow quiet without requiring a positive feeling.','Если хочется, мягко признайте выбранную эмоцию. Выберите добрую фразу или нейтральный ориентир; побудьте в тишине без требования позитивного чувства.','Si quieres, reconoce suavemente la emoción elegida. Elige una frase amable o un anclaje externo; permite silencio sin exigir una emoción positiva.'),
 alex:L('Sort one manageable item into now, later, or outside your control. The now group can remain empty. Return attention to the present.','Отнесите один посильный пункт к «сейчас», «позже» или «вне контроля». Группа «сейчас» может остаться пустой. Вернитесь к настоящему.','Clasifica un asunto manejable en ahora, después o fuera de tu control. Ahora puede quedar vacío. Vuelve al presente.'),
 merlin:L('Choose an external sound or object. If a thought arises, label it a thought and gently return to the anchor. Do not suppress thoughts.','Выберите внешний звук или предмет. Если возникает мысль, отметьте её как мысль и мягко вернитесь к ориентиру. Не подавляйте мысли.','Elige un sonido u objeto externo. Si surge un pensamiento, nótalo como pensamiento y vuelve suavemente al anclaje. No lo suprimas.'),
 genie:L('Choose a neutral or pleasant object or imagined scene. Notice one comfortable detail and return to the room. No forced memory or joy.','Выберите нейтральный или приятный предмет либо образ. Заметьте одну комфортную деталь и вернитесь в комнату. Без навязывания воспоминаний или радости.','Elige un objeto o imagen neutra o agradable. Nota un detalle cómodo y vuelve a la habitación. Sin forzar recuerdos ni alegría.'),
 max:L('Choose one voluntary tiny action or rest. Imagine starting it, not the final result. Reduce the step if it feels too large. Nothing has to be done now.','Выберите одно добровольное микродействие или отдых. Представьте его начало, а не результат. Уменьшите шаг, если он слишком велик. Сейчас ничего не нужно выполнять.','Elige una acción diminuta voluntaria o descansar. Imagina su inicio, no el resultado. Reduce el paso si es demasiado grande. No tienes que hacerlo ahora.')
}
function legacyExpressRelaxPrivateTemplates(lessons=historicalLessons,specificRows=specifics,practiceRows=privatePractice){
 return lessons.map(lesson=>{
  const extra=specificRows[lesson.coachId].map(([id,stage,label,question])=>F(id,stage,id==='readinessOptional'?'rating':'text',label,question,id==='readinessOptional'?{min:0,max:10}:{}))
  const version='hh-express-relax-private-v1-'+lesson.coachId
  const fields=stages.flatMap(([stage])=>[...common,...extra].filter(f=>f.stageId===stage))
  // Keep a brief required path; all extra reflections can be skipped.
  return validateProtocolTemplate({sessionId:lesson.id,templateVersion:version,schemaVersion:version,releaseId:'',programType:'therapy',durationSeconds:180,minuteDots:3,
   coachId:lesson.coachId,methodId:lesson.methodId,title:lesson.title,skill:lesson.description,practice:practiceRows[lesson.coachId],
   stages:stages.map(([id,from,to,label])=>({id,from,to,label})),fields})
 })
}


// New authored edition. Preserve v1 exactly for historical pins and results.
const dialogueStages=[
 ['contact',0,20,L('Contact','Контакт','Contacto')],
 ['state',20,50,L('State','Состояние','Estado')],
 ['assess',50,90,L('Clarify','Уточнение','Aclaración')],
 ['insight',90,105,L('Proposal','Предложение','Propuesta')],
 ['practice',105,150,L('Practice','Практика','Práctica')],
 ['integrate',150,180,L('Result','Результат','Resultado')]
]
const localizedFor=(fn,coachId)=>L(...['en','ru','es'].map(locale=>fn(coachId,locale)))
function buildDialogueEdition(legacy,opening,proposal,edition){
 return legacy.map(t=>{
  const consent=F('session_consent','contact','consent',L('Ready to begin','Готовность начать','Disposición para empezar'),localizedFor(opening,t.coachId))
  const symptom=F('symptom_description','assess','text',L('Where or how the state is felt','Где или как ощущается состояние','Dónde o cómo se siente'),L('Where or how do you notice that state right now?','Где или как именно вы ощущаете это состояние сейчас?','¿Dónde o cómo notas ese estado ahora?'),{requiresConsent:'session_consent'})
  const question=localizedFor((coachId,locale)=>proposal(coachId,locale)+' '+({en:'Would you like to try it now?',ru:'Хотите попробовать эту практику сейчас?',es:'¿Quieres probarla ahora?'}[locale]),t.coachId)
  const byId=id=>t.fields.find(f=>f.id===id)
  const gated=(id,stageId,requiresConsent='session_consent')=>({...byId(id),stageId,requiresConsent})
  const standard=new Set(common.map(f=>f.id))
  const extras=t.fields.filter(f=>!standard.has(f.id)).map(f=>({...f,stageId:f.stageId==='close'?'integrate':f.stageId,requiresConsent:f.stageId==='integrate'||f.stageId==='close'?'practice_consent':'session_consent'}))
  const fields=[consent,gated('initial_state','state'),gated('target_label','state'),symptom,
   gated('stress_before','assess'),{...gated('practice_consent','insight'),question},
   gated('practice_status','practice'),gated('stress_after','integrate','practice_consent'),gated('observation','integrate','practice_consent'),gated('recommendation','integrate','practice_consent')]
  // Optional method-specific fields never precede the core baseline and never replace either affirmative decision.
  for(const stage of dialogueStages){const id=stage[0];const additional=extras.filter(f=>f.stageId===id);if(additional.length){
    const at=fields.findLastIndex(f=>f.stageId===id)
    // For assessment/offer, keep optional method questions after core symptom
    // clarification and baseline, before explicit practice permission.
    const insertAt=id==='insight'?fields.findIndex(f=>f.id==='practice_consent'):at+1
    fields.splice(insertAt,0,...additional)
  }}
  const version='hh-express-relax-private-v'+edition+'-'+t.coachId
  return validateProtocolTemplate({...t,templateVersion:version,schemaVersion:version,stages:dialogueStages.map(([id,from,to,label])=>({id,from,to,label})),fields})
 })
}


const restSpecifics={...specifics,
 harry:[["muscleArea","assess",L("Muscle area","Область мышц","Zona muscular"),L("Where would you like to rest your muscles?","Каким мышцам хотелось бы дать отдохнуть?","¿Qué músculos te gustaría dejar descansar?")],["releaseVariant","insight",L("Rest option","Вариант отдыха","Opción de descanso"),L("Which gentle rest option feels comfortable?","Какой мягкий вариант отдыха вам подходит?","¿Qué opción de descanso suave te resulta cómoda?")],["noticedContrast","integrate",L("Noticed change","Замеченное изменение","Cambio observado"),L("What did you notice while resting your muscles?","Что заметили во время отдыха мышц?","¿Qué notaste al descansar los músculos?")]],
 alex:[["mentalRestPreference","assess",L("Mental rest preference","Предпочтение умственного отдыха","Preferencia de descanso mental"),L("What kind of mental effort would you like a break from?","От какой умственной нагрузки хочется отдохнуть?","¿De qué esfuerzo mental te gustaría descansar?")],["pausePhrase","insight",L("Pause phrase","Фраза для паузы","Frase de pausa"),L("Would a simple phrase such as not now feel comfortable?","Подходит ли вам фраза «не сейчас»?","¿Te resulta cómoda una frase como ahora no?")],["mentalRestResponse","integrate",L("Mental rest response","Отклик на умственный отдых","Respuesta al descanso mental"),L("What did you notice during the interval?","Что заметили во время передышки?","¿Qué notaste durante la pausa?")]],
 max:[["restPreference","assess",L("Rest preference","Предпочтение отдыха","Preferencia de descanso"),L("What kind of rest feels welcome?","Какого отдыха вам сейчас хочется?","¿Qué tipo de descanso te apetece?")],["restPermissionPhrase","insight",L("Permission phrase","Фраза разрешения","Frase de permiso"),L("Would the words I can simply rest feel comfortable?","Подходят ли вам слова «я могу просто отдохнуть»?","¿Te resultan cómodas las palabras puedo simplemente descansar?")],["restExperience","integrate",L("Rest experience","Переживание отдыха","Experiencia de descanso"),L("What did you notice during the quiet rest?","Что вы заметили во время спокойного отдыха?","¿Qué notaste durante el descanso tranquilo?")]]
}
const restPractice={...privatePractice,
 harry:L("Rest hands, shoulders or jaw comfortably without prescribed muscle tension or controlled breathing. Allow quiet.","Дайте кистям, плечам или челюсти спокойно отдохнуть без намеренного напряжения мышц или контроля дыхания. Побудьте в тишине.","Deja descansar manos, hombros o mandíbula sin tensar los músculos ni controlar la respiración. Permite el silencio."),
 alex:L("Set aside planning, analysis and decisions for a brief interval. If a thought arises, use a gentle not now phrase if welcome; then allow quiet. No sorting or solving.","На короткое время оставьте планы, анализ и решения. Если возникла мысль, можно мягко сказать «не сейчас» и побыть в тишине. Без сортировки задач и поиска решений.","Deja de lado planes, análisis y decisiones por un instante. Si aparece un pensamiento, puedes decir ahora no y permitir silencio. Sin clasificar ni resolver."),
 max:L("Allow a comfortable pause in which nothing needs to be done. If welcome, say I can simply rest. Remain quietly present; no task, next action or performance goal.","Позвольте себе удобную паузу, в которой ничего не нужно делать. Если хочется, скажите «я могу просто отдохнуть». Побудьте в тишине без задач, следующих действий и целей достижения.","Permítete una pausa cómoda en la que no haya nada que hacer. Si quieres, di puedo simplemente descansar. Quédate en calma sin tareas, próximas acciones ni metas de rendimiento.")
}
const artSpecifics={...restSpecifics,
 max:[["releaseArea","assess",L("Resting muscle area","Область расслабления","Zona de relajación"),L("Which area would you like to let rest?","Какой области тела хотелось бы дать отдохнуть?","¿Qué zona te gustaría dejar descansar?")],["releaseComfort","insight",L("Comfortable release","Комфортное отпускание","Relajación cómoda"),L("Would simple passive rest or an optional armor image suit you?","Подойдёт простой отдых мышц или образ снятия доспехов?","¿Te sirve el descanso pasivo o la imagen opcional de la armadura?")],["releaseExperience","integrate",L("Experience of release","Переживание освобождения","Experiencia de soltar"),L("What did you notice as you rested?","Что вы заметили во время отдыха?","¿Qué notaste al descansar?")]],
 harry:[["carefreePreference","assess",L("Carefree preference","Предпочтение беззаботного отдыха","Preferencia de descanso despreocupado"),L("What kind of light, carefree rest feels welcome?","Какой лёгкий, беззаботный отдых вам близок?","¿Qué tipo de descanso despreocupado te apetece?")],["carefreeImage","insight",L("Light image","Лёгкий образ","Imagen ligera"),L("Which neutral image or simple friendly presence would suit you?","Какой нейтральный образ или дружеское присутствие вам подходит?","¿Qué imagen neutra o compañía amistosa te resulta cómoda?")],["carefreeResponse","integrate",L("Carefree experience","Переживание беззаботности","Experiencia despreocupada"),L("What did you notice in this carefree interval?","Что вы заметили в эти беззаботные мгновения?","¿Qué notaste durante este intervalo despreocupado?")]]
}
const artPractice=Object.fromEntries(EXPRESS_RELAX_ARTS.map(art=>[art.id,L(...art.script.map(lines=>lines.join(' ')))]))
export function expressRelaxPrivateTemplates({includeLegacy=false}={}){
 const legacy=legacyExpressRelaxPrivateTemplates()
 const v2=buildDialogueEdition(legacy,historicalOpening,historicalProposal,2)
 const v3=buildDialogueEdition(legacyExpressRelaxPrivateTemplates(v3Lessons,restSpecifics,restPractice),v3Opening,v3Proposal,3)
 const current=buildDialogueEdition(legacyExpressRelaxPrivateTemplates(EXPRESS_RELAX_LESSONS,artSpecifics,artPractice),expressRelaxOpening,expressRelaxProposal,4)
 return includeLegacy?[...legacy,...v2,...v3,...current]:current
}

// Projection for the owner-scoped private ledger only. Callers must establish
// server-observed/reviewed provenance and an immutable attempt binding first.
// A missing or differently targeted score is not a measurement pair.
export function expressRelaxPrivateResult(binding,ledger=[]){
 const template=expressRelaxPrivateTemplates({includeLegacy:true}).find(t=>t.sessionId===binding?.sessionId&&t.schemaVersion===binding?.scenarioVersion&&t.coachId===binding?.coachId)
 if(!template||typeof binding?.protocolId!=='string'||!binding.protocolId||typeof binding?.targetId!=='string'||!binding.targetId||!Array.isArray(ledger))return null
 const get=(id)=>{
  const rows=ledger.filter(row=>row?.fieldId===id)
  if(rows.length!==1)return null
  const row=rows[0]
  return row.protocolId===binding.protocolId&&row.sessionId===binding.sessionId&&row.scenarioVersion===binding.scenarioVersion&&row.targetId===binding.targetId&&row.reviewed===true&&row.status==='confirmed'&&typeof row.evidenceId==='string'&&row.evidenceId.trim()?row.value:null
 }
 const score=id=>{const v=get(id);return Number.isInteger(v)&&v>=0&&v<=10?v:null}
 const before=score('stress_before'),after=score('stress_after'),delta=before===null||after===null?null:after-before
 const target=get('target_label')
 return {sessionId:template.sessionId,coachId:template.coachId,methodId:template.methodId,protocolId:binding.protocolId,scenarioVersion:template.schemaVersion,
  targetLabel:typeof target==='string'&&target.trim()?target:null,stress:{before,after,delta:typeof target==='string'&&target.trim()?delta:null,scale:[0,10],selfReported:true},
  partial:before===null||after===null||typeof target!=='string'||!target.trim()}
}
