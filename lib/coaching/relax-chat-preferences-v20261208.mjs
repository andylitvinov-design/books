import {VARIED_REST_RELEASE,variedRestProtocolFields,variedRestCoursePractice} from './express-relax-varied-practices.mjs'
import {deepRestQuestion,deepRestStandaloneFinishTurn,DEEP_REST_FIELD,isDeepRestRelease} from './express-deep-rest.mjs'
import {EXPRESS_TURN_REACTION_RULE,expressTimingForCoach} from './express-dialogue-timing.mjs'
import {validCoachRating} from './coach-session-rating.mjs'
import {validTensionRating,validTensionTopic,tensionTopicLabel} from './relax-tension-rating.mjs'
import {CAESAR_MINI_VARIANT,CAESAR_MINI_OPEN_ANCHOR,caesarMiniReaction} from './caesar-mini-relax.mjs'
import {expressRelaxLesson,nativeMiniRelaxLesson,expressRelaxDialogueOpening,expressRelaxProposal,expressRelaxContactBridge,expressRelaxBaselineInvitation} from './express-relax.mjs'
// Three-minute public relaxation: only canonical non-sensitive exercise choices.
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {validExpressRelaxCursor,expressRelaxCursorTag,expressRelaxResumeField,expressRelaxResumeReadiness} from './express-relax-resume.mjs'
import {dialogueRepairReason,dialogueRepairPrefix,protocolFieldRepairReason} from './coach-dialogue-clarification.mjs'
import {selectLivingCoachReactionCue} from './living-coach-reaction-library.mjs'
import {expressAttunementText,expressAttunementAnchor,expressAttunementInvitation,EXPRESS_ATTUNEMENT_RULE} from './express-relax-attunement.mjs'
import {nativeMiniProtocolIdentity,nativeMiniProtocolMetadataLine,EXPRESS_PROTOCOL_FIELD_IDS} from './express-relax-protocol-identity.mjs'
const version='hh-relax-chat-preferences-v1'
const scopedVersion=(coachId,compactExpress=false)=>compactExpress?(nativeMiniProtocolIdentity(coachId)?.version??version):expressRelaxLesson(coachId)?'hh-express-relax-preferences-v3-'+coachId:version
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[.,!?…:;«»"]/gu,' ').replace(/\s+/gu,' ').trim():''
const definitions=[
 ['opening_preference','state','Предпочтение для паузы','Pause preference','Здравствуйте! Как вы сейчас — хочется немного отдохнуть, расслабиться или собраться?','Hello! How are you doing right now — would you like to rest, relax, or feel a little more grounded?',[
 ['Отдохнуть','Rest','хочется отдохнуть|хочется немного отдохнуть|хочу отдохнуть','i would like to rest|i want to rest'],
 ['Расслабиться','Relax','хочется расслабиться|хочу расслабиться','i would like to relax|i want to relax'],
 ['Собраться','Grounding','хочу собраться|хочется собраться','feel grounded|feel a little more grounded']]],
 ['support_focus','need','Желаемая поддержка','Desired support','Чего вам хотелось бы от этих минут отдыха: тишины, спокойствия или ощущения опоры?','What would you most like from these minutes of rest: quiet, calm, or a sense of support?',[
 ['Тишина','Quiet','тишины|хочется тишины','silence'],['Спокойствие','Calm','спокойствия|хочется спокойствия|спокойнее','calmness'],['Опора','Support','опоры|ощущение опоры|ощущения опоры','a sense of support|grounding']]],
 ['neutral_anchor','resource','Выбранная опора','Chosen anchor','На что вам удобнее обратить внимание: на стул, пол или что-то вокруг?','What would you prefer to notice: the chair, the floor, or something around you?',[
 ['Стул','Chair','на стул|кресло|на кресло','the chair|seat'],['Пол','Floor','на пол|ноги на полу','the floor|feet on the floor'],['Окружение','Surroundings','вокруг|что-то вокруг|на окружение','something around me|the room']]],
 ['practice_permission','ground','Выбор практики','Practice choice','Хотите, чтобы я сейчас провёл эту общую практику?','Would you like me to guide this general practice now?',[
 ['Да','Yes','да пожалуйста|да хочу|давайте|согласен|согласна','yes please|yes i would|sure|please do'],['Нет','No','не хочу|нет спасибо|не надо','no thanks|not now']]],
 ['practice_feedback','integration','Отклик на упражнение','Exercise feedback','Как вам подошло упражнение: комфортно, нейтрально или некомфортно?','How was the exercise for you: comfortable, neutral, or uncomfortable?',[
 ['Комфортно','Comfortable','хорошо|приятно','good|pleasant'],['Нейтрально','Neutral','нормально|без изменений','okay|no change'],['Некомфортно','Uncomfortable','неприятно|не подошло','unpleasant|not for me']]],
 ['practice_followup','integration','Следующий шаг','Next step','Хотите закончить сейчас или вернуться к этой практике позже?','Would you prefer to finish now or return to this exercise later?',[
 ['Завершить','Finish','закончить|закончить сейчас|завершить сейчас','finish now|end'],['Повторить позже','Return later','позже|вернуться позже|вернуться к практике позже','later|return to it later|repeat later']]]
]

const personalReflectionField=['coach_reflection','contact','Отклик на взгляд коуча','Response to coach perspective','Вам близок такой взгляд, не совсем или лучше пропустить?','Does this perspective fit, not quite, or would you prefer to skip it?',[
 ['Близок','Fits','да|да близок|откликается|мне близок|согласен|согласна','yes|yes it fits|that fits|it resonates'],
 ['Не совсем','Not quite','нет|не близок|не откликается|не согласен|не согласна','no|not really|does not fit|not for me']]]

// Only neutral, closed choices: no symptoms, health details or free-text history.
const coachVariants=Object.freeze({
 caesar:CAESAR_MINI_VARIANT,
 mira:['Какую опору выбрать: стул, пол или окружение?','Which support would you choose: chair, floor, or surroundings?',[['Стул','Chair','на стул|кресло','the chair'],['Пол','Floor','на пол','the floor'],['Окружение','Surroundings','вокруг','the room']]],
 sofia:['Какой вариант выбрать: добрая фраза, удобная поза или тишина?','Which option would you choose: a kind phrase, a comfortable posture, or quiet?',[['Добрая фраза','Kind phrase','фраза|добрую фразу','a kind phrase'],['Удобная поза','Comfortable posture','поза|удобную позу','a comfortable posture'],['Тишина','Quiet','тишину','silence']]],
 max:['Какая область тела может сейчас отдохнуть?','Which area of the body could rest now?',[['Кисти','Hands','руки|ладони|кистям','the hands|my hands'],['Плечи','Shoulders','расслабить плечи|плечам','the shoulders|my shoulders'],['Челюсть','Jaw','челюсти','the jaw|my jaw']]],
 alex:['От какой умственной нагрузки хочется отдохнуть?','What kind of mental effort would you like a break from?',[['Планы','Planning','планов|от планирования|планирования','plans|from planning'],['Анализ','Analyzing','анализа|от анализа|анализировать','analysis|from analyzing'],['Решения','Decisions','решений|от решений|не решать','deciding|from decisions']]],
 harry:['Как вам удобнее попробовать расслабление?','How would you feel comfortable trying relaxation?',[['Кисти','Hands','руки|ладони|пальцы|кисти рук|с кистями|давайте кисти','the hands|my hands|fingers|with my hands'],['Плечи','Shoulders','плечами|с плечами|расслабить плечи|давайте плечи','the shoulders|my shoulders|with my shoulders'],['Покой без усилия','Passive rest','просто отдохнуть|без движения|без напряжения|просто покой|без усилия','just rest|no movement|without tensing|rest without effort']]],
 genie:['Что заметить: цвет, звук или обычный предмет?','What would you prefer to notice: a color, a sound, or an ordinary object?',[['Цвет','Color','цвет','a color|colour'],['Звук','Sound','звук','a sound'],['Обычный предмет','Ordinary object','предмет','an ordinary object']]],
 merlin:['Какую точку внимания выбрать: звук, зрительную точку или тишину?','Which point of attention would you choose: a sound, a visual point, or quiet?',[['Звук','Sound','звук','a sound'],['Зрительная точка','Visual point','точку|зрительную точку','a visual point'],['Тишина','Quiet','тишину','silence']]]
})
// Spoken questions are open within the neutral exercise scope; options stay
// internal to the evidence reducer. Consent wording and journal schema do not change.
const naturalQuestions={
 opening_preference:[
  ['Как вы сейчас себя чувствуете?','How are you feeling right now?'],
  ['Как вы сейчас, если говорить в общих чертах?','How are you doing right now, in general terms?']],
 support_focus:[
  ['Как бы вам хотелось почувствовать себя после этих минут отдыха?','How would you like to feel after these few minutes of rest?'],
  ['Что помогло бы вам сейчас отдохнуть?','What would help you rest right now?']],
 coach_reflection:[
  ['Как вам такой взгляд?','How does that perspective sound to you?'],
  ['Что вы думаете об этом подходе?','What do you think of that approach?']],
 practice_feedback:[
  ['Как вам была эта небольшая практика?','How was that short exercise for you?'],
  ['Что вы заметили после упражнения?','What did you notice after the exercise?']],
 practice_followup:[
  ['На этом закончим или захотите вернуться к практике позже?','Would you like to finish here or return to the exercise later?'],
  ['Хотите вернуться к этому упражнению позже?','Would you like to return to this exercise later?']]
}
// The checkpoint is internal; the spoken bridge makes the next question meaningful.
const continuityRule='Make each question a natural consequence of the previous understood answer. Follow the ten phases in order: introduction and permission, authorial perspective and response, character reaction, current state, reflection, desired state, optional private self-rating, explained practice and explicit consent, guided rest, integration. Ask about the current state, not a type of rest or pause; reflect the verified current answer before asking what the person would like to feel. Explain every new technique or choice in plain everyday words BEFORE asking about it. Never say ready to continue instead of listening or answering a clarification. One question per turn, then wait. No diagnosis, medical or private details, performance tasks or pressure.'
const variantBridges={
 mira:['Чтобы немного отдохнуть, можно почувствовать, как поверхность поддерживает тело.','To rest a little, we can notice how the surface supports the body.'],
 harry:['Можно на мгновение сделать совсем небольшое движение, а затем отпустить его — или просто отдохнуть без усилия.','Try a very small movement and release, or simply rest without effort.'],
 sofia:['Иногда помогают несколько добрых слов себе, удобная поза или спокойная тишина.','A few kind words to yourself, a comfortable posture or quiet can help.'],
 alex:['Можно на несколько мгновений освободить разум от привычки планировать, анализировать и решать.','For a few moments we can give the mind a break from planning, analyzing and deciding.'],
 merlin:['Иногда достаточно спокойно замечать звук или предмет рядом, не стараясь остановить мысли.','Sometimes simply noticing a sound or object is enough, without trying to stop thoughts.'],
 genie:['Можно немного отдохнуть, замечая приятную деталь вокруг.','We can rest by noticing a pleasant detail nearby.'],
 max:['Дадим одной области тела отдохнуть, словно снимая часть доспехов.','Let one area of the body rest, as if setting down a piece of armor.']
}
export function relaxTransitionInstruction(coachId,fieldId,locale,{repair=false}={}){
 if(!expressRelaxLesson(coachId))return ''
 const ru=locale==='ru'
 const examples={
  opening_preference:ru?'Прежде чем предложить практику, мне хотелось бы понять, как вы сейчас.':'Before suggesting an exercise, I would like to understand how you are right now.',
  support_focus:ru?'Не будем искать причины или решения. Сосредоточимся на том, что могло бы помочь вам отдохнуть.':'We do not need to search for causes or solutions. Let us focus on what might help you rest.',
  neutral_anchor:variantBridges[coachId]?.[ru?0:1]
 }
 const example=examples[fieldId]
 return ' '+continuityRule+(example?' '+(repair?'Explain what this question means in concrete everyday language before reasking it. ':'Connect to the completed reply, or respectfully to an explicit skip. Never assume agreement. ')+'One possible short bridge, adapt or omit rather than recite: '+example:'')+' Keep the delivery warm, unhurried and true to your own character. No new question beyond the authored checkpoint. '
}
const naturalAnchors={
 caesar:CAESAR_MINI_OPEN_ANCHOR,
 mira:[['Где вам было бы удобно почувствовать поддержку тела?','Where would you feel comfortable noticing support for your body?'],['На что вам удобнее опереться?','What would you feel comfortable resting on?']],
 harry:[['Какой вариант расслабления вам удобнее?','Which form of relaxation feels most comfortable?'],['Какой вариант расслабления вам подходит?','Which relaxation option suits you?']],
 sofia:[['Что из этого сейчас было бы для вас приятнее?','Which of these would feel most comforting right now?'],['Какая из этих форм заботы вам ближе?','Which of these forms of kindness feels right for you?']],
 alex:[['От чего вашему разуму сейчас хотелось бы отдохнуть?','What would you like your mind to rest from right now?'],['Что из этого хотелось бы ненадолго оставить в покое?','Which of these would you like to leave alone for a moment?']],
 merlin:[['На чём вам было бы приятно спокойно остановить внимание?','What would feel comfortable to rest your attention on?'],['Что рядом было бы приятно просто замечать?','What nearby would feel comfortable simply to notice?']],
 genie:[['Какую приятную деталь вокруг себя вы могли бы заметить?','What pleasant detail around you could you notice?'],['Что рядом с вами было бы приятно просто замечать?','What nearby would feel pleasant simply to notice?']],
 max:[['Какой области тела хотелось бы сейчас дать отдохнуть?','Which area of your body would you like to let rest?'],['Какую область вам комфортнее мягко расслабить?','Which area feels comfortable to let rest?']]
}
const harryPassiveQuestion={ru:'Можно просто дать рукам и плечам отдохнуть, ничего не напрягая. Вам подошёл бы такой покой?',en:'We can simply let the hands and shoulders rest without tensing anything. Would that feel comfortable?'}
const harryHistoricalAnchors={ru:['Каникулы','Свободный день','Дружеская компания'],en:['Holiday','Free day','Friendly company']}
const naturalAnswers={
 opening_preference:[
  [['мне хочется отдохнуть','просто отдохнуть','я бы хотел отдохнуть','я бы хотела отдохнуть','мне нужна пауза','хочется передохнуть','немного отдыха'],['i just want to rest','i would prefer to rest','i need a break','a little rest','i would like a break']],
  [['мне хочется расслабиться','просто расслабиться','я бы хотел расслабиться','я бы хотела расслабиться','немного расслабиться'],['i just want to relax','i would prefer to relax','to relax a little']],
  [['мне хочется собраться','немного собраться','хотелось бы собраться'],['i would like to feel grounded','i want to feel grounded']]],
 support_focus:[
  [['немного тишины','мне хочется тишины','хотелось бы тишины','хочу немного тишины','просто побыть в тишине'],['a little quiet','i would like some quiet','some quiet','a moment of quiet','i just want some quiet']],
  [['немного спокойствия','мне хочется спокойствия','хотелось бы спокойствия','внутреннего спокойствия'],['a little calm','i would like some calm','inner calm']],
  [['немного опоры','мне хочется опоры','хотелось бы опоры'],['a little support','i would like some support']]],
 coach_reflection:[
   [['мне это близко','мне нравится этот взгляд','мне это подходит','это имеет смысл'],['that makes sense','i like that approach','that sounds right','that works for me']],
   [['не совсем согласен','не совсем согласна','это мне не подходит','я вижу это иначе'],['i see it differently','i do not agree','not quite','that does not work for me']]],
 practice_feedback:[
  [['мне было комфортно','мне было приятно','было приятно','было комфортно'],['it felt comfortable','it was pleasant']],
  [['мне было нейтрально','ничего не изменилось','так же'],['it felt neutral','nothing changed']],
  [['мне было некомфортно','было некомфортно','мне не подошло'],['it felt uncomfortable','it did not suit me']]],
 practice_followup:[
  [['на сегодня достаточно','давайте закончим'],['that is enough for today','let us finish']],
  [['хочу повторить позже','вернусь к практике позже'],['i would like to return later','i will repeat it later']]]
}
const skips={ru:['пропустить','пропускаю','не знаю','не хочу отвечать'],en:['skip','pass','i do not know','rather not answer']}
export function relaxChatPreferenceFields(locale,coachId=null,{compactExpress=false,deepRest=false,releaseId}={}){
 if(!['ru','en'].includes(locale))throw Error('RELAX_PREFERENCE_LOCALE')
 const ru=locale==='ru'
 if(coachId==='caesar'&&!compactExpress)coachId=null // historical unscoped Mini is not reassigned
 const authored=nativeMiniRelaxLesson(coachId)
 const start=['start_permission','contact','Готовность начать','Ready to begin',expressRelaxDialogueOpening(coachId,'ru'),expressRelaxDialogueOpening(coachId,'en'),[
  ['Да','Yes','да пожалуйста|да хочу|давайте|согласен|согласна|готов|готова|да готов|да готова|да я готов|да я готова|да конечно|да давайте','yes please|yes i would|sure|ready|i am ready|yes i am ready|yes ready|yes of course|yes lets start'],
  ['Нет','No','не хочу|нет спасибо|не надо|не готов|не готова','no thanks|not now|not ready']]]
 const fields=(authored?[start,personalReflectionField,...definitions]:definitions).filter(row=>!authored||!compactExpress||(EXPRESS_PROTOCOL_FIELD_IDS.includes(row[0])||deepRest&&row[0]===DEEP_REST_FIELD)).map(([id,stage,rl,el,rq,eq,options])=>{
  if(authored&&id==='opening_preference')options=[...options,['Хорошо','Good','хорошо себя чувствую|всё хорошо|нормально|все хорошо','doing well|feeling good|fine|okay'],['Пока трудно переключиться','Still settling','пока трудно отвлечься|пока не получается отдохнуть|ещё не переключился|еще не переключилась|пока занят мыслями','hard to switch off|still settling|still thinking about things'],['Уже спокойнее','Already calmer','спокойно|уже спокойно|чувствую себя спокойно','calm|already calm|feeling calm'],['Усталость','Tired','устал|устала|немного устал|немного устала|чувствую усталость|очень устал|очень устала','tired|a little tired|feeling tired|very tired'],['Напряжение','Tension','напряжен|напряжена|напряжён|напряжена|немного напряжён|немного напряжена|чувствую напряжение|есть напряжение','tense|a little tense|feeling tense|some tension']]
  if(deepRest&&id==='practice_feedback')options=options.map((o,i)=>i===0?[o[0],o[1],o[2]+'|спокойнее|легче|лучше|расслабился|расслабилась|чувствую себя лучше|стало легче|стало спокойнее',o[3]+'|calmer|more relaxed|better|feel better|feeling better|more at ease']:i===1?[o[0],o[1],o[2]+'|так же|как и раньше|без перемен',o[3]+'|the same|unchanged|as before']:[o[0],o[1],o[2]+'|хуже|стало хуже|больше напряжения',o[3]+'|worse|more tense|feel worse'])
  if(deepRest&&id===DEEP_REST_FIELD){rl='Готовность завершить';el='Ready to finish';rq=deepRestQuestion('ru');eq=deepRestQuestion('en');options=[['Завершить','Finish','да|да готов|да готова|готов завершить|готова завершить|готов|готова|давайте закончим','yes|yes ready|i am ready|ready|yes finish|finish now'],['Продолжить','Continue','нет|не готов|не готова|ещё немного|еще немного|хочу продолжить|пока нет','no|not ready|not yet|a little longer|continue']]}
  const variant=authored&&id==='neutral_anchor'?coachVariants[coachId]:null
  if(variant){[rq,eq,options]=variant;rl='Вариант авторской практики';el='Practice variant'}
  if(authored&&id==='practice_permission'){rq=expressAttunementInvitation(coachId,'ru')||expressRelaxProposal(coachId,'ru')+' '+rq;eq=expressAttunementInvitation(coachId,'en')||expressRelaxProposal(coachId,'en')+' '+eq;options=options.map((o,i)=>i===0?[o[0],o[1],o[2]+'|готов|готова|да готов|да готова|да я готов|да я готова|да конечно|да давайте',o[3]+'|ready|i am ready|yes i am ready|yes ready|yes of course']:o)}
  if(coachId==='caesar'&&id==='opening_preference')options=options.map((o,i)=>i===0?[o[0],o[1],o[2]+'|восстановиться|хочу восстановиться|хочется восстановиться|восстановить силы|хочется восстановить силы',o[3]+'|recover|recharge|i want to recover|i want to recharge']:o)
  let spoken=authored?(id==='neutral_anchor'?naturalAnchors[coachId]:naturalQuestions[id]):null
  if(coachId==='harry'&&id==='coach_reflection')spoken=[['Как вам такой подход?','How does that approach sound to you?'],['Хотите попробовать заметить разницу между лёгким усилием и покоем?','Would you like to notice the difference between a little effort and rest?'],...naturalQuestions.coach_reflection]
  if(authored&&compactExpress){
   const fieldKey={coach_reflection:'resonance',opening_preference:'state',neutral_anchor:'desired',practice_feedback:'closing'}[id]
   if(fieldKey){const primary=['ru','en'].map(lang=>expressAttunementText(coachId,lang,fieldKey));if(primary.every(Boolean))spoken=id==='neutral_anchor'?[primary,['ru','en'].map(lang=>expressAttunementText(coachId,lang,'repair')),naturalAnchors[coachId][0]]:[primary,...(coachId==='harry'&&id==='coach_reflection'?spoken.slice(1):(naturalQuestions[id]||[]))]}
   // A yes can confirm only the single named neutral variant in both exact authored questions. No inferred choice or consent.
   if(id==='neutral_anchor')options=options.map((o,i)=>i===expressAttunementAnchor(coachId)?[o[0],o[1],o[2]+'|да|да мне близко|да именно|да именно этого хочется|да именно этого и хочется|да подходит|мне подходит|мне близко|да конечно',o[3]+'|yes|yes exactly|yes that fits|yes that sounds good|that sounds good|yes please']:o)
  }
  if(deepRest&&id==='practice_feedback')spoken=[['Как вы себя сейчас чувствуете после практики?','How are you feeling now after the practice?'],...(spoken||[])]
  if(deepRest&&id===DEEP_REST_FIELD)spoken=null
  const alternatives=spoken?spoken.slice(1).map(pair=>pair[ru?0:1]):[]
  const harryAnchor=coachId==='harry'&&id==='neutral_anchor'
  if(harryAnchor&&compactExpress)alternatives.splice(1,0,harryPassiveQuestion[locale])
  if(spoken){[rq,eq]=spoken[0]}
  return {id,stage,label:ru?rl:el,kind:'text',...(authored?{requireExplicitChoice:true}:{}),question:ru?rq:eq,...(alternatives.length?{questionVariants:alternatives}:{}),...(harryAnchor?{historicalValues:harryHistoricalAnchors[locale],...(compactExpress?{alternativeHypothesis:{question:harryPassiveQuestion[locale],optionIndex:2}}:{})}:{}),...(authored&&compactExpress&&id==='neutral_anchor'?{hypothesisQuestions:[ru?rq:eq,alternatives[0]],hypothesisAffirmatives:(ru?'да|да мне близко|да именно|да именно этого хочется|да именно этого и хочется|да подходит|мне подходит|мне близко|да конечно':'yes|yes exactly|yes that fits|yes that sounds good|that sounds good|yes please').split('|')}:{}),options:options.map(([r,en,ra,ea],i)=>({value:ru?r:en,answers:[ru?r:en,...(ru?ra:ea).split('|'),...(authored?(naturalAnswers[id]?.[i]?.[ru?0:1]||[]):[])]}))}
 })
 return releaseId===VARIED_REST_RELEASE?variedRestProtocolFields(fields,coachId,locale):fields
}
export function relaxChatPreferenceSpec(spec,personaId=null,{compactExpress=false}={}){const coachId=(compactExpress?nativeMiniRelaxLesson(personaId):expressRelaxLesson(personaId))?.coachId,identity=compactExpress?nativeMiniProtocolIdentity(coachId):null;return {...spec,mode:'relax-preferences',version:scopedVersion(coachId,compactExpress),...(coachId?{coachId,...(identity?{compactExpress:true,protocolCourseId:identity.courseId,protocolSessionId:identity.lessonId}: {})}:{}),fields:relaxChatPreferenceFields(spec.locale,coachId,{compactExpress})}}
export function relaxChatFlowInstruction(locale,coachId=null,{compactExpress=false,deepRest=false,releaseId}={}){
 const f=relaxChatPreferenceFields(locale,coachId,{compactExpress,deepRest,releaseId})
 const liveTiming=expressTimingForCoach(coachId)
 if(deepRest&&releaseId===VARIED_REST_RELEASE)return 'MANDATORY RELAX CHAT TURN ORDER. ONE NAMED PRACTICE INVITATION: Wait for every actual reply. Clarify once when needed on informational points without reasking consent. Do not start a sample unless explicitly requested. Never solicit real personal details. Warm introduction and explicit start consent; current state; separate empathic response; offer the following exact self-contained exercise invitation once, without a separate variant choice or additional confirmation: '+f.find(x=>x.id==='practice_permission').singlePracticeInvitation+' Wait for actual explicit permission, then begin the assigned exercise only after the application verifies it. No exercise on refusal, silence or ambiguity; do not repeat the invitation. 120–180 seconds of guided rest with no questions or early return. Optional private baseline and comparable rating are handled separately by first-party UI. On application return cue ask '+f.find(x=>x.id==='practice_feedback').question+' Wait and acknowledge. Ask exactly '+deepRestQuestion(locale)+' in its own later turn and wait for a real affirmative reply before farewell. Explicit stop always allowed. Opening checkpoints: '+f.filter(x=>['start_permission','opening_preference'].includes(x.id)).map(x=>x.question).join(' | ')+'. Never solicit health, private histories or invent answers or outcomes.'
 if(deepRest)return 'MANDATORY RELAX CHAT TURN ORDER. DEEP REST: Consent questions remain exact and separate. Wait for every actual reply. Clarify once when needed without reasking answered questions. Do not start a sample unless explicitly requested. Never solicit real personal details.  warm introduction and explicit start consent; current state; separate empathic response; neutral focus; optional first-party private baseline UI, separate from voice; separate practice permission; 120–180 seconds of guided rest with no questions or early return. On application return cue ask '+f.find(x=>x.id==='practice_feedback').question+' Wait and acknowledge. The comparable optional rating is handled separately by first-party private UI. Ask exactly '+deepRestQuestion(locale)+' as the sole question of its own audible turn, without a rating request. Wait for a real affirmative reply before farewell. If not ready, leave the checkpoint open and allow quiet, no pressure. Explicit stop always allowed. Exact checkpoints in order: '+f.filter(x=>x.id!=='coach_reflection').map(x=>x.question).join(' | ')+'. Never ask for scores aloud, health or private histories; no invented answers or outcome.'
 if(compactExpress&&nativeMiniRelaxLesson(coachId))return 'MANDATORY RELAX CHAT TURN ORDER. EMPATHIC ATTUNEMENT ('+liveTiming.durationSeconds+' seconds): '+EXPRESS_TURN_REACTION_RULE+' '+EXPRESS_ATTUNEMENT_RULE+' '+(coachId!=='caesar'?'For all Seven Arts coaches on a fresh start, introduce the coach’s own method and approach, then ask the invitation to begin as the ONLY initial question. WAIT for verified explicit readiness; never ask about feelings, mood, preferences or personal circumstances before this. After readiness give a standalone warm acknowledgment and, only if useful, a short individual authorial perspective without repeating the introduction; then ask the state question directly. Skip the separate coach_reflection/resonance question; it is not required for practice. Retain an explicitly resumed old checkpoint only. ':'')+(coachId!=='caesar'?'Fresh order: welcome and consent; grounded reaction and character perspective; state; grounded reaction and neutral focus; grounded reaction and separate practice permission; meditation; return and optional feedback. ':'Flexible order: welcome and topic consent; character perspective and one response; reaction; state; reaction; neutral focus; separate practice permission; meditation; return and optional feedback. ')+'Optional rating is private on screen, never spoken or a delay. Consent questions remain exact and separate. The fresh spoken checkpoints are '+['start_permission',...(coachId!=='caesar'?[]:['coach_reflection']),'opening_preference','neutral_anchor','practice_permission','practice_feedback'].map(id=>f.find(x=>x.id===id).question).join(' | ')+'. Wait for every actual reply. The person takes priority over the roadmap: answer a question or confusion concretely before the next checkpoint. If they disagree or say they did not understand, explain the actual idea in plain words, not a paraphrase of the same slogan. Use one accepted current question or its repair variant only when necessary. Do not add a generic support-focus question or a follow-up question. Never begin on silence, disagreement or a timer. During guidance ask no questions; leave real quiet. Target '+liveTiming.targetPracticeSeconds+' seconds, up to '+liveTiming.maxPracticeSeconds+' when consent comes early. No fabricated omitted rows, no outcome promise, no private details. Do not start a sample unless explicitly requested. Never solicit real personal details, symptoms, medical information or confidential history. Respect stop and refusal.'
 if(expressRelaxLesson(coachId))return 'MANDATORY RELAX CHAT TURN ORDER. LIVE CONVERSATION, NOT A QUESTIONNAIRE. Never start with meditation. Ask one authored question per turn; wait for a real answer before the next. Introduce your own AI coaching method with the exact first readiness question. After verified readiness, present your unique authorial view of today’s topic before asking about the participant. Offer this character-specific perspective and ask how it sounds: '+expressRelaxContactBridge(coachId,locale)+' Treat the following as internal checkpoints, not an interview or spoken menu. '+continuityRule+' Ask these open neutral exercise questions in order, using the primary wording first and the alternative only to clarify: '+f.map((x,i)=>(i+1)+'. '+x.stage+': '+x.question+(x.questionVariants?.length?' [repair wording: '+x.questionVariants.join(' / ')+']':'')).join(' | ')+'. Never read answer categories or a list of three choices aloud; do not ask the person to repeat exact keywords. If clarification is genuinely needed, clarify once conversationally and offer at most one relevant neutral example or an explicit skip where permitted. Answer a direct general question briefly before returning to the current checkpoint. Before a non-consent question, respond to the meaning of the actual verified neutral reply in your character voice; do not just say okay and ask the next question. Consent questions remain exact and separate. Do not ask about state until readiness and the PERSONAL COACH REFLECTION PHASE (authorial perspective and its reception) have been addressed. React to agreement or disagreement in your own character voice before asking about the current state. Listen, reflect its understood non-sensitive meaning before asking about the desired state. Keep only explicit broad everyday replies; no symptoms, diagnoses, private histories or invented feelings. If an answer already addresses a later checkpoint, do not make the person repeat it mechanically; ask a distinct concise clarification only as needed. Then briefly invite private 0–10 self-rating (never aloud, optional). As part of explaining the assigned method, explain the concrete practice variant before asking which fits; then request separate practice permission. Do not introduce another unrelated target or a new exercise. Do not repeat the opening perspective or invent an emotion. If the person disagrees or skips, acknowledge without persuasion; never count that reply as practice consent. Accept explicit skips for state and support. Do not mechanically repeat a question already answered and captured. If the reply does not fit a permitted choice, respond warmly and offer an explicit skip where permitted; never guess or record private details. Do not start a sample unless explicitly requested. Only after readiness, state and support answers or skips, the response to the coach perspective or explicit skip, and a selected neutral variant, present the exact authored proposal and ask its separate practice permission question; wait for a second unambiguous yes. Silence, unclear answers, a timer or application cues are not permission. If readiness or practice is refused, anchor skipped, time insufficient or the participant asks to stop, close gently without practice. After the second affirmative reply, guide one neutral 30–45 second exercise, then ask feedback and follow-up if time permits. Never solicit real personal details, symptoms, health information, memories or free-text profile facts. Personal focus and 0–10 scores are optional first-party private inputs, never spoken to Free. Never claim improvement or that a protocol was saved. End by 180 seconds even if incomplete. An APPLICATION RELAX ORDER cue is a nonhuman instruction, never consent or human speech.'
 return 'MANDATORY RELAX CHAT TURN ORDER. Never start with meditation. Ask one authored question per turn; wait for a real answer before the next. Acknowledge briefly without echoing private details. Ask ONLY these neutral exercise questions in order: '+f.map((x,i)=>(i+1)+'. '+x.stage+': '+x.question+' Choices: '+x.options.map(o=>o.value).join(' / ')).join(' | ')+'. Start with question 1 and listen. Ask 2 and 3 separately, without offering or beginning meditation. If unclear, clarify once with the same short question. Accept explicit skips for questions 1 and 2. Do not start a sample unless explicitly requested; sample answers are not part of this live flow. Never ask question 4 until the first two preferences have been answered or explicitly skipped AND a neutral anchor has actually been selected. Ask question 4 exactly and by itself; wait for an unambiguous yes. Silence, an unclear answer, the timer or an application cue is not permission. If the anchor is skipped, permission is refused, time is insufficient or the participant asks to stop, close gently without practice. Only after permission guide one neutral 30–45 second exercise with the chosen anchor and quiet pauses. After returning to the room ask 5, listen, then 6 if time permits. If practice was declined, skip feedback. Never solicit real personal details, health information, memories or free-text profile facts. Never claim improvement or that a protocol was saved. End by 180 seconds even if fields remain unanswered. An APPLICATION RELAX ORDER cue is a nonhuman instruction to ask the specified unanswered question, never consent or human speech.'
}
const variantDeclines={ru:new Set(['нет','нет не близко','не близко','не подходит','нет не подходит','не совсем','нет не совсем','не хочется','не хочу этот вариант']),en:new Set(['no','not really','not for me','no that does not fit','that does not fit','not that option'])}
// Only bounded conversational wrappers around a complete allowlisted neutral
// phrase. Do not infer meaning from substrings, private detail, contradictory
// answers, consent, or a bare yes to an open alternative.
function neutralAnswerForms(field,text,locale){
 if(!['opening_preference','coach_reflection','practice_feedback','neutral_anchor'].includes(field.id)||text.length>160)return []
 const value=norm(text.replace(/\bI[’']m\b/giu,'I am'))
 const prefixes=locale==='ru'?['ну','если честно','в общем','в целом','я сейчас','я','сейчас','мне кажется','мне хотелось бы','я бы хотел','я бы хотела','лучше','давайте']:['well','honestly','overall','right now','i am','i feel','i think','i would prefer','i would like','let us','i would choose']
 const suffixes=locale==='ru'?['если честно','в общем','в целом']:['honestly','overall','right now']
 const seen=new Set([value]),queue=[{value,depth:0}]
 while(queue.length){
  const item=queue.shift()
  if(item.depth>=3)continue
  for(const next of [...prefixes.filter(p=>item.value.startsWith(p+' ')).map(p=>item.value.slice(p.length+1)),...suffixes.filter(p=>item.value.endsWith(' '+p)).map(p=>item.value.slice(0,-p.length-1))]){
   if(next&&!seen.has(next)){seen.add(next);queue.push({value:next,depth:item.depth+1})}
  }
 }
 return [...seen]
}
function choice(field,text,locale,lastQuestion=null){
 const v=norm(text)
 // Questions and quoted examples are not a choice or permission.
 if(field.requireExplicitChoice&&(/[?？¿]/u.test(text)||/^[\s«“"„']/u.test(text)))return null
 if(skips[locale].includes(v)&&(!['не знаю','i do not know'].includes(v)||!field.requireExplicitChoice))return {status:'skipped',value:''}
 const confirmable=field.hypothesisQuestions?.some(q=>norm(lastQuestion).endsWith(norm(q)))
 const neutralForms=neutralAnswerForms(field,text,locale)
 const hypothesisYes=field.hypothesisAffirmatives?.some(answer=>answer===v||neutralForms.includes(answer))
 if(field.alternativeHypothesis&&hypothesisYes&&norm(lastQuestion).endsWith(norm(field.alternativeHypothesis.question)))return {status:'candidate',value:field.options[field.alternativeHypothesis.optionIndex].value}
 if(field.hypothesisQuestions&&!confirmable&&hypothesisYes)return null
 const exact=field.options.filter(o=>o.answers.some(a=>norm(a)===v))
 if(exact.length!==0)return exact.length===1?{status:'candidate',value:exact[0].value}:null
 if(!field.requireExplicitChoice)return null
 const forms=neutralForms
 const matches=field.options.filter(o=>o.answers.some(a=>forms.includes(norm(a))))
 return matches.length===1?{status:'candidate',value:matches[0].value}:null
}
export function createRelaxChatPreferenceCapture(id,spec,matchQuestion,{resumeCursor=null}={}){
 if(typeof id!=='string'||spec?.mode!=='relax-preferences'||spec.version!==scopedVersion(spec.coachId,spec.compactExpress===true)||typeof matchQuestion!=='function')throw Error('RELAX_PREFERENCE_SPEC')
 const transcript=createAntiStressObservedTranscript(),answers=new Map(),corrected=new Set()
 if(resumeCursor!==null&&(!spec.coachId||!validExpressRelaxCursor(resumeCursor)))throw Error('RELAX_RESUME_INVALID')
 const compact=spec.compactExpress===true&&Boolean(spec.coachId)
 const deepRest=compact&&spec.fields.some(f=>f.id===DEEP_REST_FIELD)
 const directState=compact&&spec.coachId!=='caesar'
 const resumeField=resumeCursor===null?null:expressRelaxResumeField(resumeCursor,{compactExpress:compact,deepRest})
 const resumeIndex=resumeField===null?0:spec.fields.findIndex(f=>f.id===resumeField)
 if(resumeIndex<0)throw Error('RELAX_RESUME_INVALID')
 const openingSpec=resumeField?{...spec,fields:spec.fields.map(f=>f.id==='start_permission'?{...f,question:expressRelaxResumeReadiness(spec.locale)}:f)}:spec
 let index=0,pending=null,stage='contact',correction=null,lastQuestion=null,cursor=null
 // Navigation is separate from reviewed protocol evidence.
 let dialogueStage=resumeField?spec.fields[resumeIndex]?.stage||'contact':'contact'
 const permissionIndex=spec.fields.findIndex(f=>f.id==='practice_permission'),followupIndex=spec.fields.findIndex(f=>f.id==='practice_followup')
 const affirmative=id=>{const field=spec.fields.find(f=>f.id===id);return !!field&&answers.get(id)?.status==='candidate'&&answers.get(id)?.value===field.options[0].value}
 const snapshot=()=>({id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,...(spec.coachId?{coachId:spec.coachId}:{}),...(compact?{protocolCourseId:spec.protocolCourseId,protocolSessionId:spec.protocolSessionId}:{}),total:spec.fields.length,rows:spec.fields.filter(f=>answers.has(f.id)).map(f=>({fieldId:f.id,label:f.label,...answers.get(f.id)}))})
 function resetBoundary({preserveQuestion=false}={}){if(!preserveQuestion){pending=null;correction=null;lastQuestion=null}transcript.reset()}
 function observe(content,atMs){
  if(content?.interrupted===true){pending=null;correction=null;lastQuestion=null}
  const turns=transcript.observe(content,atMs)
  if(content?.turnComplete===true&&!turns.length){pending=null;correction=null}
  let changed=false
  for(const turn of turns){
   const field=spec.fields[index]
   if(!field)break
   if(turn.role==='coach'){
    const matched=matchQuestion(index===0?openingSpec:spec,turn.text)
    pending=matched?.id===field.id&&(!deepRest||field.id!==DEEP_REST_FIELD||deepRestStandaloneFinishTurn(turn.text,spec.locale))?field:null
    if(pending){if(correction&&correction!=='out_of_order')corrected.add(field.id);stage=field.stage;if(!resumeField||index!==0)dialogueStage=field.stage;correction=null;lastQuestion=turn.text;cursor=index===0&&resumeCursor?resumeCursor:field.id}
    else if((index<=permissionIndex||resumeField||deepRest&&field.id===DEEP_REST_FIELD&&matched?.id===field.id)&&!corrected.has(field.id))correction=correction||'out_of_order'
   }else if(turn.role==='client'){
    const reason=dialogueRepairReason({text:turn.text,rejected:turn.rejected===true})
    if(spec.coachId&&reason==='stop'&&!(deepRest&&field.id===DEEP_REST_FIELD&&pending&&choice(field,turn.text,spec.locale,lastQuestion)?.value===field.options[0].value)){
     // A literal stop is not a missing answer. Never send another question or
     // unlock a practice after it; no invented journal value.
     pending=null;correction=null;lastQuestion=null;index=spec.fields.length;break
    }
    if(!pending)continue
    correction=null
    const result=turn.rejected===true?null:choice(pending,turn.text,spec.locale,lastQuestion)
    pending=null
    if(compact&&field.id==='neutral_anchor'&&!result&&variantDeclines[spec.locale]?.has(norm(turn.text))){if(!corrected.has(field.id))correction='variant_declined';continue}
    if(!result){
     // A bounded, reason-specific repair of the same field. After practice,
     // feedback/follow-up may also be clarified if time remains.
     if((spec.coachId||index<=permissionIndex)&&!corrected.has(field.id))correction=protocolFieldRepairReason({text:turn.text,rejected:turn.rejected===true,formatMismatch:true,neutralChoice:true})
     continue
    }
    lastQuestion=null
    answers.set(field.id,result);changed=true
    if(field.id==='start_permission'&&!affirmative('start_permission')){
     index=spec.fields.length;cursor=resumeCursor||'complete';continue
    }else if(field.id==='start_permission'&&resumeField)index=resumeIndex
    else if(directState&&field.id==='start_permission')index=spec.fields.findIndex(f=>f.id==='opening_preference')
    else if(compact&&field.id==='opening_preference')index=spec.fields.findIndex(f=>f.id==='neutral_anchor')
    else if(field.id==='neutral_anchor'&&result.status==='skipped')index=compact?spec.fields.length:followupIndex
    else if(field.id==='practice_permission'&&!affirmative('practice_permission'))index=compact?spec.fields.length:followupIndex
    else if(deepRest&&field.id===DEEP_REST_FIELD){if(affirmative(DEEP_REST_FIELD))index=spec.fields.length;else index=followupIndex}
    else if(compact&&!deepRest&&['practice_feedback','practice_followup'].includes(field.id))index=spec.fields.length
    else index++
    cursor=spec.fields[index]?.id||'complete'
    // Repeating the contact question is unnecessary. Move the local rail to
    // the next real checkpoint, not to a synthetic answered field.
    if(resumeField&&field.id==='start_permission')stage=spec.fields[index]?.stage||stage
    // Practice permission advances to the actual exercise, not integration.
    dialogueStage=field.id==='practice_permission'&&affirmative('practice_permission')?field.stage:spec.fields[index]?.stage||field.stage
   }
  }
  return changed?snapshot():null
 }
 function canPractice(){
  return index===permissionIndex+1&&stage!=='integration'&&(!spec.coachId||affirmative('start_permission'))&&
   (!resumeField||resumeIndex<permissionIndex)&&
   (compact?(directState?['opening_preference']:['coach_reflection','opening_preference']):['opening_preference','support_focus',...(spec.coachId?['coach_reflection']:[])]).every(k=>answers.has(k)||(resumeField&&spec.fields.findIndex(f=>f.id===k)<resumeIndex))&&
   answers.get('neutral_anchor')?.status==='candidate'&&affirmative('practice_permission')
 }
 function nextCorrection(){
  const field=spec.fields[index]
  if(!correction||!field||(!spec.coachId&&index>permissionIndex)||corrected.has(field.id))return null
  const reason=correction;correction=null;corrected.add(field.id)
  if(compact&&field.id==='neutral_anchor'&&reason==='variant_declined')return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Acknowledge that the tentative idea did not suit them, without repeating or defending it. Invite a different explicit neutral choice once with this exact open question: '+field.questionVariants.at(-1)+' Listen. An unspecified yes to this open question is not a choice. They may skip or stop. Never begin practice or read this event aloud.'}}
  const wording=index===0&&resumeField?expressRelaxResumeReadiness(spec.locale):field.questionVariants?.find(q=>!lastQuestion||!norm(lastQuestion).endsWith(norm(q)))||field.question
  const permission=['start_permission','practice_permission'].includes(field.id)
  const prefix=dialogueRepairPrefix(reason,spec.locale)
  const context=index>permissionIndex?'Do not restart practice.':'Do not start practice.'
  const concreteRepair=spec.coachId==='harry'&&field.id==='coach_reflection'&&reason==='repeat'?(spec.locale==='ru'?'Explain in plain Russian: «Например, можно слегка согнуть пальцы и сразу отпустить их. Так проще заметить, когда мышцы отдыхают. Можно ничего не напрягать». ':'Explain concretely: “For example, you can gently close your fingers, then let them rest. You can also skip the movement.” '):''
  const guidance=permission?'Use a warm neutral tone; keep the full authored permission question exact and separate, without a spoken prefix. Do not pressure or repeat the invitation again if consent remains unclear.':'Say this brief localized acknowledgment naturally: '+prefix+' Respond to a direct general question within scope if asked; never recite answer categories or require exact keywords. Clarify naturally with at most one neutral example if needed. '+(compact?'Explain the chosen exercise in plain language. ':relaxTransitionInstruction(spec.coachId,field.id,spec.locale,{repair:true}))+' '+concreteRepair+' Then '
  const finish=permission?' Ask ONLY this unanswered question now, exactly, then listen: ':'ask ONLY this unanswered question now, exactly, then listen: '
  return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] '+context+' Field: '+field.id+'. Repair reason: '+reason+'. '+guidance+finish+wording+' Never quote an unverified answer. If still unclear, leave the field unresolved; offer a skip only where permitted, or finish without practice when consent is unresolved. Do not read this control event aloud.'}}
 }

 // Pre-output preview only. It cannot accept a protocol row or grant
 // permission: the original observed complete-turn reducer does that later.
 function planHumanReply(text,{rejected=false}={}){
  const field=spec.fields[index],reason=dialogueRepairReason({text,rejected})
  const base=EXPRESS_TURN_REACTION_RULE+' Respond in the selected language and your individual coaching style. This is conversation, not a questionnaire. Use one short warm, concrete acknowledgment of the meaning of the understood neutral answer, not a slogan or generic praise. Never read a list of answer choices or demand exact keywords. If needed offer at most one relevant neutral example and allow a skip where authorized. Answer a direct general question briefly within scope before the next question. No personal emotional or health classification, no invented facts, no saved result. '+(spec.coachId?(compact?EXPRESS_ATTUNEMENT_RULE+' ':continuityRule+' '):'')
  if(reason==='stop')return {scene:'calm',instruction:base+'Respect the explicit stop. Do not ask another question or start practice.'}
  if(!field)return {scene:'calm',instruction:base+'The conversation has no remaining authorized question. Close briefly; do not reopen it.'}
  const permission=['start_permission','practice_permission',...(deepRest?[DEEP_REST_FIELD]:[])].includes(field.id)
  if(!pending){
   if(canPractice())return {scene:'calm',instruction:base+'The participant has spoken during the exercise. Stop the current instruction, respond to their actual neutral request and ask no new question except this exact feedback question if suitable: '+field.question}
   return {scene:'curiosity',instruction:base+'No delivered question is currently bound to the input. Do not record or infer an answer. Ask only the current question exactly: '+(index===0&&resumeField?expressRelaxResumeReadiness(spec.locale):field.question)}
  }
  if(permission){
   // Even a clear preview is not permission. Acknowledge now; actual
   // completed-turn capture decides whether the app may issue continuation.
   return {scene:'calm',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for the application verified continuation. Do not speak, announce agreement, ask another question or give any exercise instruction. The application will verify the actual completed reply. No further function call.'}
  }
  // Personal reflection and its reception, plus feedback about the exercise,
  // must use the completed reply rather than a provisional ASR prefix.
  if(compact&&field.id==='neutral_anchor')return {scene:'calm',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for verification of the completed neutral choice. Do not speak, infer a choice or ask permission yet.'}
  if(spec.coachId&&['opening_preference','support_focus'].includes(field.id))return {scene:'empathy',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for the application verified continuation. Do not speak, infer a preference, ask another question or begin practice. The application will verify the completed preference before moving to the next question. No further function call.'}
  if(spec.coachId&&['coach_reflection','practice_feedback'].includes(field.id))return {scene:'calm',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for the application verified continuation. Do not speak, infer the reaction or report a result, ask another question or begin practice. The application will verify the completed reply. No further function call.'}
  const result=rejected?null:choice(field,text,spec.locale,lastQuestion)
  if(!result){
   if(corrected.has(field.id))return {scene:'calm',instruction:base+'The clarification remains unresolved. Do not repeat it or infer consent. Respect an explicit skip only where allowed; otherwise leave the field open and do not begin practice.'}
   corrected.add(field.id)
   const wording=field.questionVariants?.find(q=>!lastQuestion||!norm(lastQuestion).endsWith(norm(q)))||field.question
   return {scene:'curiosity',instruction:base+(permission?'Keep the permission question exact, separate and nonpressuring after a brief grounded acknowledgment: ':'Use this brief acknowledgment: '+dialogueRepairPrefix(protocolFieldRepairReason({text,rejected,formatMismatch:true,neutralChoice:true}),spec.locale)+' '+relaxTransitionInstruction(spec.coachId,field.id,spec.locale,{repair:true})+' Then ask only: ')+wording+' Wait for the actual answer.'}
  }
  const next=result.status==='skipped'&&field.id==='neutral_anchor'?spec.fields[followupIndex]:spec.fields[index+1]
  if(!next)return {scene:'closure',instruction:base+'Briefly acknowledge the final neutral answer and close. Do not restart practice.'}
  const nextPermission=['start_permission','practice_permission'].includes(next.id)
  // Only exact allowlisted values leave this controller, never client text.
  const value=result.status==='candidate'?result.value:null
  const reflection=field.id==='coach_reflection'?(value===null?'Respect the explicit skip without asking again. ':value===field.options[1].value?'Thank them for the correction; do not defend the perspective or infer why it did not fit. Adapt gently to the chosen neutral exercise preference. ':'Acknowledge that the perspective fit, without treating it as permission or a claim of improvement. '):value===null?'Respect the explicit skip. ':nextPermission?'Acknowledge the actual reply and give one brief grounded character observation before the exact separate permission question. ':'Reflect the meaning of the neutral choice '+JSON.stringify(value)+' in your unique voice before the next question; do not interpret it as a personal emotion or symptom. '
  return {scene:field.id==='practice_feedback'&&field.options[2]?.value===value?'empathy':'calm',instruction:base+reflection+(nextPermission?'':relaxTransitionInstruction(spec.coachId,next.id,spec.locale))+'Ask exactly one question and wait: '+next.question+' Never begin the practice on this turn.'}
 }
 function verifiedContinuation(fieldId){
  if(deepRest&&fieldId===DEEP_REST_FIELD){if(affirmative(fieldId)&&index===spec.fields.length)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness to finish is verified. Thank the person warmly and say a short farewell. Never claim a result or restart practice.'}};return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness to finish is not established. Acknowledge warmly, leave space and wait; no farewell or repeated question. Respect explicit stop.'}}}
  if(deepRest&&fieldId==='practice_feedback'&&spec.fields[index]?.id===DEEP_REST_FIELD)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Acknowledge actual feedback gently, without inventing an outcome. Personal ratings are handled separately by first-party private UI, not this voice turn. Ask exactly this one finish question as the sole question of this turn: '+deepRestQuestion(spec.locale)+' Wait; no other question or farewell before explicit confirmation.'}}
  if(compact&&fieldId==='opening_preference'){
   const next=spec.fields[index],answer=answers.get(fieldId)
   if(next?.id==='neutral_anchor'&&answer){const verified=answer.status==='candidate'?JSON.stringify(answer.value):'explicitly skipped';const offer=spec.coachId==='harry'&&['Усталость','Tired','Уже спокойнее','Already calmer'].includes(answer.value)?harryPassiveQuestion[spec.locale]:next.question;return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] EMOTIONAL REFLECTION (a separate conversational step before the next question): give one warm, concrete sentence reflecting the actual completed broad reply, not an inferred feeling: '+verified+'. If skipped, honor the choice without inventing a state. Then share one brief relevant first-person observation grounded in this coach’s editorial method, not a human memory. Only after this offer the authored tentative hypothesis in its entirety, as a possibility rather than a diagnosis: '+offer+' Wait for the answer. The participant may explicitly correct the proposed variant. Never ask a second question, begin practice, or read this event aloud.'}}}
   if(!next)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop; close warmly without practice or another question.'}}
   if(next.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Accept the unresolved reply; invite a skip only if welcome or close kindly without pressure. Never invent a state.'}}
  }
  if(compact&&fieldId==='neutral_anchor'){
   const next=spec.fields[index],answer=answers.get(fieldId)
   if(next?.id==='practice_permission'&&answer?.status==='candidate')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The selected neutral preference is verified. Acknowledge the chosen form of rest warmly and naturally; do not assert an emotion. Share one short relevant character observation before the separate practice question. Adapt the assigned method only to this choice: '+JSON.stringify(answer.value)+'. '+(deepRest?'The optional private baseline is handled separately by first-party UI; do not combine a rating request with the permission question. ':'')+'Ask exactly the separate authored invitation and listen: '+next.question+' Never begin practice or read this event aloud.'}}
   if(!next)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop or skip; close kindly without practice or another question.'}}
   if(next.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Leave the choice unresolved and close kindly without practice or pressure.'}}
  }
  if(compact&&fieldId==='practice_feedback'&&index===spec.fields.length){
   const answer=answers.get(fieldId),field=spec.fields.find(f=>f.id===fieldId)
   const context=answer?.status==='skipped'?'skip':['comfortable','neutral','uncomfortable'][field?.options.findIndex(o=>o.value===answer?.value)]
   const cue=context?(spec.coachId==='caesar'?caesarMiniReaction(spec.locale,context):selectLivingCoachReactionCue(spec.coachId,spec.locale,context)):null
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Close warmly in one short sentence. '+(cue?'Optional reaction to the verified reply: '+cue.text:'No verified feedback; do not infer a result.')+' No further question, homework or claim of completion. Never read this event aloud.'}}
  }
  if(spec.coachId&&fieldId==='opening_preference'){
   const field=spec.fields[index],answer=answers.get(fieldId)
   if(field?.id==='support_focus'&&answer){
    const meaning=answer.status==='candidate'?JSON.stringify(answer.value):'explicitly skipped'
    return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Reflect the meaning of the completed neutral current-state reply in your own voice, without assuming any emotion. Verified neutral preference: '+meaning+'. '+relaxTransitionInstruction(spec.coachId,field.id,spec.locale)+' Ask exactly this one question and listen: '+field.question+' Never begin practice or read this event aloud.'}}
   }
   if(!field&&!answer)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop. Close kindly without another question, exercise or result claim. Never read this event aloud.'}}
   if(field?.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The preference remains unclear. Leave it unresolved, offer an explicit skip if welcome or close kindly without practice. Never invent a preference or read this event aloud.'}}
  }
  if(spec.coachId&&fieldId==='support_focus'){
   const field=spec.fields[index]
   if(field?.id==='neutral_anchor'&&answers.has('support_focus')){
    const answer=answers.get('support_focus'),definition=spec.fields.find(f=>f.id==='support_focus')
    const optionIndex=answer?.status==='candidate'?definition.options.findIndex(o=>o.value===answer.value):-1
    const verified=optionIndex>=0?JSON.stringify(answer.value):'none; skipped'
    return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Acknowledge the completed neutral focus in the coach’s own voice, without repeating opening wisdom or inventing feelings. Verified neutral focus: '+verified+'. '+(optionIndex>=0?'Adapt the method to this preference. ':'Respect the skip. ')+'Invite the optional private baseline using this exact localized statement: '+expressRelaxBaselineInvitation(spec.locale)+' Give the participant space to use the private field, never request the score aloud or claim it was recorded. '+relaxTransitionInstruction(spec.coachId,field.id,spec.locale)+' Then ask exactly this one question and listen: '+field.question+' Never begin practice or read the control event aloud.'}}
   }
   if(field?.id!=='support_focus')return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The preference remains unclear. Leave it unresolved, offer an explicit skip if welcome or close kindly without practice. Never invent a preference or read this event aloud.'}}
  }
  if(spec.coachId&&['coach_reflection','practice_feedback'].includes(fieldId)){
   const field=spec.fields[index],answer=answers.get(fieldId),definition=spec.fields.find(f=>f.id===fieldId)
   const nextId=fieldId==='coach_reflection'?'opening_preference':'practice_followup'
   if(field?.id===nextId&&answer&&definition){
    const optionIndex=answer.status==='candidate'?definition.options.findIndex(o=>o.value===answer.value):-1
    const context=answer.status==='skipped'?'skip':(fieldId==='coach_reflection'?['fits','disagreement']:['comfortable','neutral','uncomfortable'])[optionIndex]
    const cue=spec.coachId==='caesar'?caesarMiniReaction(spec.locale,context):selectLivingCoachReactionCue(spec.coachId,spec.locale,context)
    if(!cue)return null
    const boundary=fieldId==='coach_reflection'?'React in your unique character voice to the actual agreement or disagreement with genuine warmth, not generic praise. Never treat this response as practice permission; do not defend a disagreement.':'Never claim improvement, infer a feeling, or restart the exercise.'
    return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Give one short natural acknowledgment in the selected language, based only on the completed neutral answer. Then offer one brief relevant first-person character observation, not a fabricated memory; adapt this optional example without an extra question: '+cue.text+' '+boundary+' Do not list answer choices. '+(fieldId==='coach_reflection'?(compact?' Use the gentle state invitation as a brief natural follow-up, not an interview. Address disagreement before asking anything new. ':relaxTransitionInstruction(spec.coachId,field.id,spec.locale)):'')+' Then ask exactly this one authored question and listen: '+field.question+' Never begin practice or read the control event aloud.'}}
   }
   if(!field&&!answer)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop. Close kindly without another question, exercise or result claim. Never read this control event aloud.'}}
   if(field?.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The response remains unclear. Leave it unresolved and close kindly without another question, exercise or result claim. Never read this control event aloud.'}}
  }
  if(!['start_permission','practice_permission'].includes(fieldId))return null
  const field=spec.fields[index],accepted=affirmative(fieldId)
  if(!accepted){
   // Refusal/skip is a real decision; an unresolved answer is not.
   if(answers.has(fieldId))return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the participant’s decision. Thank them warmly and close briefly without practice, pressure or another question. Never read the control event aloud.'}}
   if(field?.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The permission remains unresolved after clarification. Close briefly and kindly without practice, another invitation, pressure or any claim of completion. Never read the control event aloud.'}}
  }
  if(directState&&fieldId==='start_permission'&&field?.id==='opening_preference')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness is verified. First give a standalone warm acknowledgment; only if useful, add one short relevant authorial observation without repeating the introductory method, adapted from this coach’s perspective: '+expressAttunementText(spec.coachId,spec.locale,'perspective')+' Give permission to take their time and not explain personal details. Only now ask this single current-state question without asking for agreement with the philosophy: '+field.question+' Wait. Never begin practice or read this control aloud.'}}
  if(compact&&fieldId==='start_permission'&&field?.id==='coach_reflection')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness is verified. Offer this character-specific authorial perspective in one short concrete sentence; adapt it to the conversation and do not repeat a phrase already spoken: '+expressAttunementText(spec.coachId,spec.locale,'perspective')+' Ask exactly this one invitation: '+field.question+' Wait for the reply. Do not ask a second question, infer agreement or begin practice. Never read this event aloud.'}}
  if(compact&&fieldId==='start_permission'&&resumeField&&field?.id==='neutral_anchor')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Welcome back. Without assuming any prior state or consent, offer the authored neutral possibility: '+field.question+' Wait for an explicit choice. Do not begin practice. Never read this event aloud.'}}
  if(fieldId==='start_permission'&&field&&(field.id===(spec.coachId?'coach_reflection':'opening_preference')||(resumeField&&field.id===resumeField)))return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The application has validated the readiness reply. Acknowledge warmly. '+(spec.coachId&&field.id==='coach_reflection'?'Present the authorial perspective before asking about the client, in your own character voice using this idea: '+expressRelaxContactBridge(spec.coachId,spec.locale)+' ':'')+'Ask only this exact next question: '+field.question+' Then listen. Never read the control event aloud.'}}
  if(fieldId==='practice_permission'&&canPractice())return {realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — NOT HUMAN SPEECH OR CONSENT] The application has validated the complete neutral readiness and practice replies. Acknowledge the actual affirmative reply warmly, share one brief relevant character perspective without delaying or repeating the invitation, then begin only the assigned optional general exercise now with ONE short spoken cue and quiet space. The verified variant is '+JSON.stringify(answers.get('neutral_anchor')?.value)+'. Use only that variant; do not substitute another movement or exercise. No new question, no personal details, stop if interrupted. Never read this control event aloud.'}}
  return null
 }

 function noteApplicationCue(cue){
  const text=cue?.realtimeInput?.text
  if(typeof text!=='string'||!canPractice())return
  if(text.startsWith('[APPLICATION VERIFIED PRACTICE START —'))dialogueStage='ground'
  if(text.startsWith('[APPLICATION PRACTICE PACING —')&&text.includes('Gently speak a brief return-to-the-room cue'))dialogueStage='integration'
 }
 return {snapshot,observe,resetBoundary,stageId:()=>stage,dialogueStageId:()=>dialogueStage,noteApplicationCue,checkpointCursor:()=>spec.coachId?cursor:null,canPractice,nextCorrection,planHumanReply,verifiedContinuation}
}
export function relaxChatPreferenceJournal(snapshot,{timezone,localDay,exclude=[]}={}){
 const compact=Boolean(snapshot?.coachId&&snapshot.version===nativeMiniProtocolIdentity(snapshot.coachId)?.version)
 if(snapshot?.mode!=='relax-preferences'||snapshot.version!==scopedVersion(snapshot.coachId,compact)||snapshot.program!=='anti-stress'||snapshot.courseSessionId!=='anti_stress_mini'||typeof snapshot.id!=='string'||!Array.isArray(snapshot.rows)||!Array.isArray(exclude))throw Error('RELAX_PREFERENCE_JOURNAL')
 const fields=relaxChatPreferenceFields(snapshot.locale,snapshot.coachId,{compactExpress:compact,deepRest:isDeepRestRelease(snapshot.releaseId),releaseId:snapshot.releaseId}),seen=new Set(),selected=snapshot.rows.filter(r=>!exclude.includes(r.fieldId))
 const ratings=snapshot.tension
 const ratingTopic=snapshot.tensionTopic
 const lesson=compact?nativeMiniRelaxLesson(snapshot.coachId):expressRelaxLesson(snapshot.coachId)
 if(ratings!==undefined&&(!lesson||!ratings||typeof ratings!=='object'||Object.keys(ratings).sort().join(',')!=='after,before'||!Object.values(ratings).every(v=>v===null||validTensionRating(v))))throw Error('RELAX_PREFERENCE_JOURNAL')
 const hasRatings=ratings&&Object.values(ratings).some(validTensionRating)
 if(ratingTopic!==undefined&&(!hasRatings||!validTensionTopic(ratingTopic)))throw Error('RELAX_PREFERENCE_JOURNAL')
 const cursor=snapshot.resumeCursor
 if(cursor!==undefined&&(!lesson||!validExpressRelaxCursor(cursor)||compact&&cursor!=='complete'&&!fields.some(field=>field.id===cursor)))throw Error('RELAX_PREFERENCE_JOURNAL')
 const stars=snapshot.coachRating
 if(stars!==undefined&&(!lesson||!validCoachRating(stars)))throw Error('RELAX_PREFERENCE_JOURNAL')
 if(!selected.length&&!hasRatings&&!validCoachRating(stars)&&cursor===undefined)throw Error('RELAX_PREFERENCE_JOURNAL')
 for(const row of selected){
  const field=fields.find(f=>f.id===row.fieldId)
  if(!field||seen.has(row.fieldId)||row.label!==field.label||!(row.status==='skipped'&&row.value===''||row.status==='candidate'&&(field.options.some(o=>o.value===row.value)||field.historicalValues?.includes(row.value))))throw Error('RELAX_PREFERENCE_JOURNAL')
  seen.add(row.fieldId)
 }
 const ru=snapshot.locale==='ru'
 const text=[ru?'Relax Chat — выбор практики (3 минуты)':'Relax Chat — exercise preferences (3 minutes)',ru?'Проверенные пользователем нейтральные варианты упражнения. Не медицинский или личный терапевтический протокол.':'User-reviewed neutral exercise choices. Not a medical or personal therapy record.',...selected.map(r=>r.label+': '+(r.status==='skipped'?(ru?'Пропущено':'Skipped'):r.value))].join('\n\n')
 const tags=['native-practice','relax-preferences','anti_stress_mini']
 if(lesson){
  if(snapshot.coachId==='caesar')tags.push(lesson.id)
  else tags.push('express-relax',lesson.id)
  const permission=selected.find(r=>r.fieldId==='practice_permission'&&r.status==='candidate'),feedback=selected.find(r=>r.fieldId==='practice_feedback'&&r.status==='candidate')
  const feedbackIndex=fields.find(f=>f.id==='practice_feedback').options.findIndex(o=>o.value===feedback?.value)
  const start=selected.find(r=>r.fieldId==='start_permission'&&r.status==='candidate')
  if(snapshot.coachId!=='caesar'&&start?.value===fields.find(f=>f.id==='start_permission').options[0].value&&permission?.value===fields.find(f=>f.id==='practice_permission').options[0].value&&feedbackIndex>=0&&(!isDeepRestRelease(snapshot.releaseId)||selected.some(r=>r.fieldId===DEEP_REST_FIELD&&r.status==='candidate'&&r.value===(ru?'Завершить':'Finish'))))tags.push('express-relax-reviewed','relax-feedback-'+['comfortable','neutral','uncomfortable'][feedbackIndex])
 }
 if(cursor!==undefined)tags.push(expressRelaxCursorTag(cursor))
 if(validCoachRating(stars))tags.push('coach-rating-'+stars)
 if(hasRatings)tags.push('relax-tension-v1')
 if(ratingTopic!==undefined)tags.push('relax-topic-'+ratingTopic)
 const ratingLines=hasRatings?[ru?'Личная самооценка (0–10; не передаётся в голосовую модель)':'Private self-rating (0–10; not sent to the voice model)',...(ratingTopic!==undefined?[(ru?'Тема самооценки: ':'Self-rating topic: ')+tensionTopicLabel(ratingTopic,snapshot.locale)]:[]),...(validTensionRating(ratings.before)?[(ru?'Напряжение до: ':'Tension before: ')+ratings.before+'/10']:[]),...(validTensionRating(ratings.after)?[(ru?'Напряжение после: ':'Tension after: ')+ratings.after+'/10']:[])]:[]
 return {id:snapshot.id,revision:0,text:[lesson?((snapshot.releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(snapshot.coachId,snapshot.locale)?.title:null)||lesson.title[snapshot.locale])+' · '+lesson.coachId:'',...(compact?[nativeMiniProtocolMetadataLine(snapshot.coachId,snapshot.locale)]:[]),text,...ratingLines,...(validCoachRating(stars)?[(ru?'Оценка сессии с коучем: ':'Coach session rating: ')+stars+'/5']:[])].filter(Boolean).join('\n\n'),tags,kind:'note',locale:snapshot.locale,timezone,localDay,goalId:null}
}
