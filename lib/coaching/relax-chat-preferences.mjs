// Three-minute public relaxation: only canonical non-sensitive exercise choices.
import {expressRelaxMethod,expressRelaxMethodForVersion} from './express-relax-methods.mjs'
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
const version='hh-relax-chat-preferences-v1'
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
const skips={ru:['пропустить','пропускаю','не знаю','не хочу отвечать'],en:['skip','pass','i do not know','rather not answer']}
export function relaxChatPreferenceFields(locale,coachId=null){
 if(!['ru','en'].includes(locale))throw Error('RELAX_PREFERENCE_LOCALE')
 const ru=locale==='ru'
 const method=expressRelaxMethod(coachId)
 return definitions.map(([id,stage,rl,el,rq,eq,options])=>id==='neutral_anchor'&&method?{id,stage,label:ru?'Выбранный вариант метода':'Chosen method option',kind:'text',question:method.questions[locale],options:method.choices.map(o=>({value:o[locale],answers:[o[locale],...(ru?o.ruAliases:o.enAliases).split('|')]}))}:({id,stage,label:ru?rl:el,kind:'text',question:ru?rq:eq,options:options.map(([r,en,ra,ea])=>({value:ru?r:en,answers:[ru?r:en,...(ru?ra:ea).split('|')]}))}))
}
export function relaxChatPreferenceSpec(spec,coachId=null){const method=expressRelaxMethod(coachId);return {...spec,mode:'relax-preferences',version:method?.version||version,...(method?{methodTitle:method.title[spec.locale],expressSessionId:method.sessionId}:{}),fields:relaxChatPreferenceFields(spec.locale,coachId)}}
export function relaxChatFlowInstruction(locale,coachId=null){
 const method=expressRelaxMethod(coachId),f=relaxChatPreferenceFields(locale,coachId)
 return 'MANDATORY RELAX CHAT TURN ORDER. Never start with meditation. Ask one authored question per turn; wait for a real answer before the next. Acknowledge briefly without echoing private details. Ask ONLY these neutral exercise questions in order: '+f.map((x,i)=>(i+1)+'. '+x.stage+': '+x.question+' Choices: '+x.options.map(o=>o.value).join(' / ')).join(' | ')+'. '+(method?'This coach uses '+method.method.en+'. '+method.practice+' Only use the chosen neutral option and never collect private protocol fields. ':'')+'Start with question 1 and listen. Ask 2 and 3 separately, without offering or beginning meditation. If unclear, clarify once with the same short question. Accept explicit skips for questions 1 and 2. Do not start a sample unless explicitly requested; sample answers are not part of this live flow. Never ask question 4 until the first two preferences have been answered or explicitly skipped AND a neutral anchor has actually been selected. Ask question 4 exactly and by itself; wait for an unambiguous yes. Silence, an unclear answer, the timer or an application cue is not permission. If the anchor is skipped, permission is refused, time is insufficient or the participant asks to stop, close gently without practice. Only after permission guide one neutral 30–45 second exercise with the chosen anchor and quiet pauses. After returning to the room ask 5, listen, then 6 if time permits. If practice was declined, skip feedback. Never solicit real personal details, health information, memories or free-text profile facts. Never claim improvement or that a protocol was saved. End by 180 seconds even if fields remain unanswered. An APPLICATION RELAX ORDER cue is a nonhuman instruction to ask the specified unanswered question, never consent or human speech.'
}
function choice(field,text,locale){
 const v=norm(text)
 if(skips[locale].includes(v))return {status:'skipped',value:''}
 const o=field.options.find(o=>o.answers.some(a=>norm(a)===v))
 return o?{status:'candidate',value:o.value}:null
}
export function createRelaxChatPreferenceCapture(id,spec,matchQuestion){
 if(typeof id!=='string'||spec?.mode!=='relax-preferences'||(spec.version!==version&&!expressRelaxMethodForVersion(spec.version))||typeof matchQuestion!=='function')throw Error('RELAX_PREFERENCE_SPEC')
 const transcript=createAntiStressObservedTranscript(),answers=new Map(),corrected=new Set()
 let index=0,pending=null,stage='contact',correction=false
 const snapshot=()=>({id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,total:spec.fields.length,rows:spec.fields.filter(f=>answers.has(f.id)).map(f=>({fieldId:f.id,label:f.label,...answers.get(f.id)}))})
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
 if(snapshot?.mode!=='relax-preferences'||(snapshot.version!==version&&!expressRelaxMethodForVersion(snapshot.version))||snapshot.program!=='anti-stress'||snapshot.courseSessionId!=='anti_stress_mini'||typeof snapshot.id!=='string'||!Array.isArray(snapshot.rows)||!Array.isArray(exclude))throw Error('RELAX_PREFERENCE_JOURNAL')
 const method=expressRelaxMethodForVersion(snapshot.version)
 const fields=relaxChatPreferenceFields(snapshot.locale,method?.coachId),seen=new Set(),selected=snapshot.rows.filter(r=>!exclude.includes(r.fieldId))
 if(!selected.length)throw Error('RELAX_PREFERENCE_JOURNAL')
 for(const row of selected){
  const field=fields.find(f=>f.id===row.fieldId)
  if(!field||seen.has(row.fieldId)||row.label!==field.label||!(row.status==='skipped'&&row.value===''||row.status==='candidate'&&field.options.some(o=>o.value===row.value)))throw Error('RELAX_PREFERENCE_JOURNAL')
  seen.add(row.fieldId)
 }
 const ru=snapshot.locale==='ru'
 const text=[method?method.title[snapshot.locale]+' · '+method.method[snapshot.locale]+' (3 '+(ru?'минуты':'minutes')+')':ru?'Relax Chat — выбор практики (3 минуты)':'Relax Chat — exercise preferences (3 minutes)',ru?'Проверенные пользователем нейтральные варианты упражнения. Не медицинский или личный терапевтический протокол.':'User-reviewed neutral exercise choices. Not a medical or personal therapy record.',...selected.map(r=>r.label+': '+(r.status==='skipped'?(ru?'Пропущено':'Skipped'):r.value))].join('\n\n')
 return {id:snapshot.id,revision:0,text,tags:['native-practice','relax-preferences','anti_stress_mini',...(method?[method.sessionId]:[])],kind:'note',locale:snapshot.locale,timezone,localDay,goalId:null}
}
