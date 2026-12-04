import {validCoachRating} from './coach-session-rating.mjs'
import {validTensionRating,validTensionTopic,tensionTopicLabel} from './relax-tension-rating.mjs'
import {expressRelaxLesson} from './express-relax.mjs'
// Three-minute public relaxation: only canonical non-sensitive exercise choices.
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
const version='hh-relax-chat-preferences-v1'
const scopedVersion=coachId=>expressRelaxLesson(coachId)?'hh-express-relax-preferences-v2-'+coachId:version
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[.,!?…:;«»"]/gu,' ').replace(/\s+/gu,' ').trim():''
const definitions=[
 ['opening_preference','state','Предпочтение для паузы','Pause preference','Здравствуйте! Как вы сейчас — хочется немного отдохнуть, расслабиться или собраться?','Hello! How are you doing right now — would you like to rest, relax, or feel a little more grounded?',[
 ['Отдохнуть','Rest','хочется отдохнуть|хочется немного отдохнуть|хочу отдохнуть','i would like to rest|i want to rest'],
 ['Расслабиться','Relax','хочется расслабиться|хочу расслабиться','i would like to relax|i want to relax'],
 ['Собраться','Grounding','хочу собраться|хочется собраться','feel grounded|feel a little more grounded']]],
 ['support_focus','need','Желаемая поддержка','Desired support','Чего вам сейчас больше хотелось бы от этой короткой паузы: тишины, спокойствия или ощущения опоры?','What would you most like from this short pause: quiet, calm, or a sense of support?',[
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

// Only neutral, closed choices: no symptoms, health details or free-text history.
const coachVariants=Object.freeze({
 mira:['Какую опору выбрать: стул, пол или окружение?','Which support would you choose: chair, floor, or surroundings?',[['Стул','Chair','на стул|кресло','the chair'],['Пол','Floor','на пол','the floor'],['Окружение','Surroundings','вокруг','the room']]],
 sofia:['Какой вариант выбрать: добрая фраза, удобная поза или тишина?','Which option would you choose: a kind phrase, a comfortable posture, or quiet?',[['Добрая фраза','Kind phrase','фраза|добрую фразу','a kind phrase'],['Удобная поза','Comfortable posture','поза|удобную позу','a comfortable posture'],['Тишина','Quiet','тишину','silence']]],
 max:['Какое нейтральное микродействие представим: паузу, открыть блокнот или отдохнуть?','Which tiny neutral action would you like to imagine: pause, open a notebook, or rest?',[['Пауза','Pause','пауза','take a pause'],['Открыть блокнот','Open a notebook','блокнот','notebook'],['Отдохнуть','Rest','отдых','take a rest']]],
 alex:['Какую общую группу потренируем: сейчас, позже или вне контроля?','Which general sorting group would you like to practise: now, later, or outside control?',[['Сейчас','Now','сейчас','right now'],['Позже','Later','позже','for later'],['Вне контроля','Outside control','вне контроля','outside my control']]],
 harry:['Что удобнее мягко расслабить: кисти, плечи или челюсть?','Which gentle release would you prefer: hands, shoulders, or jaw?',[['Кисти','Hands','руки|ладони','the hands'],['Плечи','Shoulders','расслабить плечи','the shoulders'],['Челюсть','Jaw','челюсть','the jaw']]],
 genie:['Что заметить: цвет, звук или обычный предмет?','What would you prefer to notice: a color, a sound, or an ordinary object?',[['Цвет','Color','цвет','a color|colour'],['Звук','Sound','звук','a sound'],['Обычный предмет','Ordinary object','предмет','an ordinary object']]],
 merlin:['Какую точку внимания выбрать: звук, зрительную точку или тишину?','Which point of attention would you choose: a sound, a visual point, or quiet?',[['Звук','Sound','звук','a sound'],['Зрительная точка','Visual point','точку|зрительную точку','a visual point'],['Тишина','Quiet','тишину','silence']]]
})
const skips={ru:['пропустить','пропускаю','не знаю','не хочу отвечать'],en:['skip','pass','i do not know','rather not answer']}
export function relaxChatPreferenceFields(locale,coachId=null){
 if(!['ru','en'].includes(locale))throw Error('RELAX_PREFERENCE_LOCALE')
 const ru=locale==='ru'
 return definitions.map(([id,stage,rl,el,rq,eq,options])=>{
  const variant=expressRelaxLesson(coachId)&&id==='neutral_anchor'?coachVariants[coachId]:null
  if(variant){[rq,eq,options]=variant;rl='Вариант авторской практики';el='Practice variant'}
  return {id,stage,label:ru?rl:el,kind:'text',question:ru?rq:eq,options:options.map(([r,en,ra,ea])=>({value:ru?r:en,answers:[ru?r:en,...(ru?ra:ea).split('|')]}))}
 })
}
export function relaxChatPreferenceSpec(spec,personaId=null){const coachId=expressRelaxLesson(personaId)?.coachId;return {...spec,mode:'relax-preferences',version:scopedVersion(coachId),...(coachId?{coachId}:{}),fields:relaxChatPreferenceFields(spec.locale,coachId)}}
export function relaxChatFlowInstruction(locale,coachId=null){
 const f=relaxChatPreferenceFields(locale,coachId)
 return 'MANDATORY RELAX CHAT TURN ORDER. Never start with meditation. Ask one authored question per turn; wait for a real answer before the next. Acknowledge briefly without echoing private details. Ask ONLY these neutral exercise questions in order: '+f.map((x,i)=>(i+1)+'. '+x.stage+': '+x.question+' Choices: '+x.options.map(o=>o.value).join(' / ')).join(' | ')+'. Start with question 1 and listen. Ask 2 and 3 separately, without offering or beginning meditation. If unclear, clarify once with the same short question. Accept explicit skips for questions 1 and 2. Do not start a sample unless explicitly requested; sample answers are not part of this live flow. Never ask question 4 until the first two preferences have been answered or explicitly skipped AND a neutral anchor has actually been selected. Ask question 4 exactly and by itself; wait for an unambiguous yes. Silence, an unclear answer, the timer or an application cue is not permission. If the anchor is skipped, permission is refused, time is insufficient or the participant asks to stop, close gently without practice. Only after permission guide one neutral 30–45 second exercise with the chosen anchor and quiet pauses. After returning to the room ask 5, listen, then 6 if time permits. If practice was declined, skip feedback. Never solicit real personal details, health information, memories or free-text profile facts. Never claim improvement or that a protocol was saved. End by 180 seconds even if fields remain unanswered. An APPLICATION RELAX ORDER cue is a nonhuman instruction to ask the specified unanswered question, never consent or human speech.'
}
function choice(field,text,locale){
 const v=norm(text)
 if(skips[locale].includes(v))return {status:'skipped',value:''}
 const o=field.options.find(o=>o.answers.some(a=>norm(a)===v))
 return o?{status:'candidate',value:o.value}:null
}
export function createRelaxChatPreferenceCapture(id,spec,matchQuestion){
 if(typeof id!=='string'||spec?.mode!=='relax-preferences'||spec.version!==scopedVersion(spec.coachId)||typeof matchQuestion!=='function')throw Error('RELAX_PREFERENCE_SPEC')
 const transcript=createAntiStressObservedTranscript(),answers=new Map(),corrected=new Set()
 let index=0,pending=null,stage='contact',correction=false
 const snapshot=()=>({id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,...(spec.coachId?{coachId:spec.coachId}:{}),total:spec.fields.length,rows:spec.fields.filter(f=>answers.has(f.id)).map(f=>({fieldId:f.id,label:f.label,...answers.get(f.id)}))})
 function resetBoundary(){pending=null;correction=false;transcript.reset()}
 function observe(content,atMs){
  if(content?.interrupted===true){pending=null;correction=false}
  const turns=transcript.observe(content,atMs)
  if(content?.turnComplete===true&&!turns.length){pending=null;correction=false}
  let changed=false
  for(const turn of turns){
   const field=spec.fields[index]
   if(!field)break
   if(turn.role==='coach'){
    const matched=matchQuestion(spec,turn.text)
    pending=matched?.id===field.id?field:null
    if(pending){stage=field.stage;correction=false}
    else if(index<=3&&!corrected.has(field.id))correction=true
   }else if(turn.role==='client'){
    correction=false
    if(!pending)continue
    const result=choice(pending,turn.text,spec.locale)
    pending=null
    if(!result)continue
    answers.set(field.id,result);changed=true
    if(field.id==='neutral_anchor'&&result.status==='skipped')index=5
    else if(field.id==='practice_permission'&&(result.status==='skipped'||result.value!==field.options[0].value))index=5
    else index++
   }
  }
  return changed?snapshot():null
 }
 function canPractice(){
  return index===4&&['opening_preference','support_focus','neutral_anchor','practice_permission'].every(k=>answers.has(k))&&answers.get('neutral_anchor')?.status==='candidate'&&answers.get('practice_permission')?.value===spec.fields[3].options[0].value
 }
 function nextCorrection(){
  const field=spec.fields[index]
  if(!correction||!field||index>3||corrected.has(field.id))return null
  correction=false;corrected.add(field.id)
  return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Do not start practice. Ask ONLY this unanswered question now, exactly, then listen: '+field.question+' Do not read this control event aloud.'}}
 }
 return {snapshot,observe,resetBoundary,stageId:()=>stage,canPractice,nextCorrection}
}
export function relaxChatPreferenceJournal(snapshot,{timezone,localDay,exclude=[]}={}){
 if(snapshot?.mode!=='relax-preferences'||snapshot.version!==scopedVersion(snapshot.coachId)||snapshot.program!=='anti-stress'||snapshot.courseSessionId!=='anti_stress_mini'||typeof snapshot.id!=='string'||!Array.isArray(snapshot.rows)||!Array.isArray(exclude))throw Error('RELAX_PREFERENCE_JOURNAL')
 const fields=relaxChatPreferenceFields(snapshot.locale,snapshot.coachId),seen=new Set(),selected=snapshot.rows.filter(r=>!exclude.includes(r.fieldId))
 const ratings=snapshot.tension
 const ratingTopic=snapshot.tensionTopic
 const lesson=expressRelaxLesson(snapshot.coachId)
 if(ratings!==undefined&&(!lesson||!ratings||typeof ratings!=='object'||Object.keys(ratings).sort().join(',')!=='after,before'||!Object.values(ratings).every(v=>v===null||validTensionRating(v))))throw Error('RELAX_PREFERENCE_JOURNAL')
 const hasRatings=ratings&&Object.values(ratings).some(validTensionRating)
 if(ratingTopic!==undefined&&(!hasRatings||!validTensionTopic(ratingTopic)))throw Error('RELAX_PREFERENCE_JOURNAL')
 const stars=snapshot.coachRating
 if(stars!==undefined&&(!lesson||!validCoachRating(stars)))throw Error('RELAX_PREFERENCE_JOURNAL')
 if(!selected.length&&!hasRatings&&!validCoachRating(stars))throw Error('RELAX_PREFERENCE_JOURNAL')
 for(const row of selected){
  const field=fields.find(f=>f.id===row.fieldId)
  if(!field||seen.has(row.fieldId)||row.label!==field.label||!(row.status==='skipped'&&row.value===''||row.status==='candidate'&&field.options.some(o=>o.value===row.value)))throw Error('RELAX_PREFERENCE_JOURNAL')
  seen.add(row.fieldId)
 }
 const ru=snapshot.locale==='ru'
 const text=[ru?'Relax Chat — выбор практики (3 минуты)':'Relax Chat — exercise preferences (3 minutes)',ru?'Проверенные пользователем нейтральные варианты упражнения. Не медицинский или личный терапевтический протокол.':'User-reviewed neutral exercise choices. Not a medical or personal therapy record.',...selected.map(r=>r.label+': '+(r.status==='skipped'?(ru?'Пропущено':'Skipped'):r.value))].join('\n\n')
 const tags=['native-practice','relax-preferences','anti_stress_mini']
 if(lesson){
  tags.push('express-relax',lesson.id)
  const permission=selected.find(r=>r.fieldId==='practice_permission'&&r.status==='candidate'),feedback=selected.find(r=>r.fieldId==='practice_feedback'&&r.status==='candidate')
  const feedbackIndex=fields[4].options.findIndex(o=>o.value===feedback?.value)
  if(permission?.value===fields[3].options[0].value&&feedbackIndex>=0)tags.push('express-relax-reviewed','relax-feedback-'+['comfortable','neutral','uncomfortable'][feedbackIndex])
 }
 if(validCoachRating(stars))tags.push('coach-rating-'+stars)
 if(hasRatings)tags.push('relax-tension-v1')
 if(ratingTopic!==undefined)tags.push('relax-topic-'+ratingTopic)
 const ratingLines=hasRatings?[ru?'Личная самооценка (0–10; не передаётся в голосовую модель)':'Private self-rating (0–10; not sent to the voice model)',...(ratingTopic!==undefined?[(ru?'Тема самооценки: ':'Self-rating topic: ')+tensionTopicLabel(ratingTopic,snapshot.locale)]:[]),...(validTensionRating(ratings.before)?[(ru?'Напряжение до: ':'Tension before: ')+ratings.before+'/10']:[]),...(validTensionRating(ratings.after)?[(ru?'Напряжение после: ':'Tension after: ')+ratings.after+'/10']:[])]:[]
 return {id:snapshot.id,revision:0,text:[lesson?lesson.title[snapshot.locale]+' · '+lesson.coachId:'',text,...ratingLines,...(validCoachRating(stars)?[(ru?'Оценка сессии с коучем: ':'Coach session rating: ')+stars+'/5']:[])].filter(Boolean).join('\n\n'),tags,kind:'note',locale:snapshot.locale,timezone,localDay,goalId:null}
}
