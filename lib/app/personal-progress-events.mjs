// Language-independent private self-reports. Not course credit or clinical measurements.
import {isCoachFormatJournalSource} from '../coaching/coach-format-journal-contract.mjs'
import {coachingEffectJournalId,coachingEffectRows,normalizeCoachingEffect,validCoachingEffectTransition} from '../coaching/coaching-effect.mjs'
import {isAnalysisJournalSource} from '../coaching/express-analysis-journal-identity.mjs'
import {isNativeDraftSource} from '../coaching/native-draft-contract.mjs'
import {validTensionTopic,tensionTopicLabel} from '../coaching/relax-tension-rating.mjs'
import {EXPRESS_RELAX_ARTS} from '../coaching/express-relax-arts.mjs'
import {EXPRESS_INDEPENDENT_EDITION} from '../coaching/express-relax-independent-practices.mjs'
const labels=(en,ru,es)=>({en,ru,es})
export const PROGRESS_METRICS=Object.freeze({
 stress:labels('Tension','Напряжение','Tensión'),
 anxiety:labels('Anxiety','Тревога','Ansiedad'),
 'emotional-comfort':labels('Emotional comfort','Эмоциональный комфорт','Bienestar emocional'),
 'body-comfort':labels('Body comfort','Телесный комфорт','Bienestar corporal'),
 energy:labels('Energy','Энергия','Energía'),
 grounding:labels('Inner grounding','Внутренняя опора','Apoyo interior'),
 confidence:labels('Confidence','Уверенность','Confianza'),
 'goal-clarity':labels('Goal clarity','Ясность цели','Claridad de la meta'),
 motivation:labels('Motivation','Мотивация','Motivación'),
 'goal-progress':labels('Perceived goal progress','Ощущение продвижения к цели','Progreso percibido hacia la meta')
})
export const PERSONAL_SKILLS=Object.freeze({
 grounding:labels('Inner grounding','Внутренняя опора','Apoyo interior'),
 relaxation:labels('Body relaxation','Телесное расслабление','Relajación corporal'),
 breathing:labels('Breathing regulation','Регуляция дыхания','Regulación de la respiración'),
 emotions:labels('Emotional self-regulation','Эмоциональная саморегуляция','Autorregulación emocional'),
 attention:labels('Attention regulation','Управление вниманием','Regulación de la atención'),
 mindfulness:labels('Mindfulness','Осознанность','Atención plena'),
 'tension-awareness':labels('Recognizing tension','Распознавание напряжения','Reconocer la tensión'),
 resources:labels('Resource awareness','Восстановление ресурсов','Recuperación de recursos'),
 boundaries:labels('Personal boundaries','Личные границы','Límites personales'),
 'self-support':labels('Self-support','Самоподдержка','Autoapoyo'),
 confidence:labels('Confidence','Уверенность','Confianza'),
 'goal-clarity':labels('Goal setting','Целеполагание','Definición de metas'),
 decisions:labels('Decision making','Принятие решений','Toma de decisiones'),
 organization:labels('Self-organization','Самоорганизация','Autoorganización'),
 motivation:labels('Motivation','Управление мотивацией','Gestión de la motivación'),
 'mental-clarity':labels('Mental clarity','Ясность мыслей','Claridad mental'),
 'next-step':labels('Small achievable steps','Посильные шаги','Pequeños pasos')
})
export const SKILL_LEVELS=Object.freeze([
 labels('Explored','Знакомство','Explorado'),
 labels('Practised with a coach','Практика с коучем','Practicado con un coach'),
 labels('Practised independently','Самостоятельная практика','Practicado de forma autónoma'),
 labels('Mastered, by my own assessment','Освоено по моей самооценке','Dominado según mi autoevaluación')
])
export const EXPRESS_PRACTICES=Object.freeze({
 mira:labels('Grounding','Внутренняя опора','Apoyo interior'),
 harry:labels('Gentle muscle relaxation','Мягкое расслабление мышц','Relajación muscular suave'),
 sofia:labels('Self-compassion','Самоподдержка','Autocompasión'),
 alex:labels('Mental unloading','Разгрузка мыслей','Descarga mental'),
 merlin:labels('Quiet observation','Тихое наблюдение','Observación tranquila'),
 genie:labels('Sensory imagery','Сенсорный образ','Imaginación sensorial'),
 max:labels('Small voluntary action','Посильный шаг','Pequeño paso voluntario')
})
export const CURRENT_EXPRESS_PRACTICES=Object.freeze(Object.fromEntries(EXPRESS_RELAX_ARTS.map(art=>[art.id,labels(...art.title)])))
export function expressPracticeProgressLabel(event,locale='en'){
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 const bank=event?.practiceEdition===EXPRESS_INDEPENDENT_EDITION?CURRENT_EXPRESS_PRACTICES:EXPRESS_PRACTICES
 return Object.hasOwn(bank,event?.coachId)?bank[event.coachId][lang]:null
}
const tag='personal-progress-v1',format='hh-personal-progress-v1'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const rating=n=>Number.isInteger(n)&&n>=0&&n<=10
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const exact=(o,keys)=>Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
export function progressEvent(input,goalId=null){
 if(!input||typeof input!=='object'||Array.isArray(input))return null
 if(input.type==='coaching-effect'&&goalId===null)return normalizeCoachingEffect(input)
 if(input.type==='checkin'&&exact(input,['type','metric','value'])&&own(PROGRESS_METRICS,input.metric)&&rating(input.value)){
  if((input.metric==='goal-progress'&&typeof goalId==='string'&&uuid.test(goalId))||(input.metric!=='goal-progress'&&goalId===null))return {type:'checkin',metric:input.metric,value:input.value}
 }
 if(goalId===null&&input.type==='express-target'&&exact(input,['type','topic','value'])&&validTensionTopic(input.topic)&&input.topic!=='other'&&(input.value===null||rating(input.value)))return {type:'express-target',topic:input.topic,value:input.value}
 if(goalId===null&&input.type==='skill'&&exact(input,['type','skill','level'])&&own(PERSONAL_SKILLS,input.skill)&&Number.isInteger(input.level)&&input.level>=1&&input.level<=4)return {type:'skill',skill:input.skill,level:input.level}
 if(goalId===null&&input.type==='practice'&&(exact(input,['type','coachId','minutes','usefulness'])||exact(input,['type','coachId','minutes','usefulness','practiceEdition'])&&input.practiceEdition===EXPRESS_INDEPENDENT_EDITION)&&own(EXPRESS_PRACTICES,input.coachId)&&(input.minutes===null||Number.isInteger(input.minutes)&&input.minutes>=1&&input.minutes<=240)&&(input.usefulness===null||rating(input.usefulness)))return {type:'practice',coachId:input.coachId,minutes:input.minutes,usefulness:input.usefulness,...(input.practiceEdition?{practiceEdition:input.practiceEdition}:{})}
 return null
}
export function progressJournalDraft(input,{id,goalId=null,locale,timezone,localDay}={}){
 const event=progressEvent(input,goalId)
 if(!event||typeof id!=='string'||!uuid.test(id)||!['en','ru','es'].includes(locale)||event.type==='coaching-effect'&&id!==coachingEffectJournalId(event.sessionId))throw Error('INVALID_PROGRESS_EVENT')
 return {id,revision:0,text:JSON.stringify({format,...event}),tags:[tag],kind:'note',locale,timezone,localDay,goalId}
}
export function readProgressEvent(row){
 if(row?.kind!=='note'||!Number.isSafeInteger(row.revision)||row.revision<1||!Array.isArray(row.tags)||row.tags.length!==1||row.tags[0]!==tag||typeof row.text!=='string'||row.text.length>500)return null
 try{
  const {format:f,...input}=JSON.parse(row.text)
  if(f!==format)return null
  const data=progressEvent(input,row.goalId)
  if(data?.type==='coaching-effect'&&(row.id!==coachingEffectJournalId(data.sessionId)||row.material!==undefined))return null
  return data?{...data,id:row.id,goalId:row.goalId,day:row.localDay,at:row.createdAt||row.updatedAt||''}:null
 }catch{return null}
}

export function isPersonalProgressNote(row){
 if(Array.isArray(row?.tags)&&row.tags.includes(tag))return true
 if(typeof row?.text!=='string'||row.text.length>20000)return false
 try{return JSON.parse(row.text)?.format===format}catch{return false}
}
export function isPrivateProgressSource(row){
 return isNativeDraftSource(row)||isCoachFormatJournalSource(row)||isAnalysisJournalSource(row)||isPersonalProgressNote(row)||Array.isArray(row?.tags)&&row.tags.some(t=>['relax-tension-v1','hh-assigned-practice-v1','express-relax-practice'].includes(t)||typeof t==='string'&&t.startsWith('coach-rating-'))
}
export function assertProgressJournalWrite(previous,next){
 const prior=isPersonalProgressNote(previous),current=isPersonalProgressNote(next)
 if(!prior&&!current)return
 if(previous&&prior!==current)throw Error('PROGRESS_SCOPE_CHANGED')
 const value=readProgressEvent({...next,revision:Math.max(1,next.revision||0)})
 if(!value||next.material!==undefined)throw Error('PROGRESS_INVALID')
 if(value.type==='coaching-effect'){
  const source=JSON.parse(next.text),oldSource=prior?JSON.parse(previous.text):null
  const exactEffect=({format,...event})=>event
  if(!validCoachingEffectTransition(oldSource?exactEffect(oldSource):null,exactEffect(source))||prior&&(previous.locale!==next.locale||previous.timezone!==next.timezone||previous.localDay!==next.localDay))throw Error('PROGRESS_SCOPE_CHANGED')
 }
 if(prior){
  const old=readProgressEvent(previous)
  if(!old||old.type!==value.type||old.metric!==value.metric||old.topic!==value.topic||old.skill!==value.skill||old.coachId!==value.coachId||old.practiceEdition!==value.practiceEdition||old.goalId!==value.goalId||old.day!==value.day)throw Error('PROGRESS_SCOPE_CHANGED')
 }
}
export function progressEventCorrection(row,changes){
 const e=readProgressEvent(row)
 if(!e||e.type==='coaching-effect'||!changes||typeof changes!=='object'||Array.isArray(changes))return null
 const permitted=['checkin','express-target'].includes(e.type)?['value']:e.type==='skill'?['level']:['minutes','usefulness']
 if(Object.keys(changes).some(k=>!permitted.includes(k)))return null
 const input=e.type==='express-target'?{type:e.type,topic:e.topic,value:e.value}:e.type==='checkin'?{type:e.type,metric:e.metric,value:e.value}:e.type==='skill'?{type:e.type,skill:e.skill,level:e.level}:{type:e.type,coachId:e.coachId,minutes:e.minutes,usefulness:e.usefulness,...(e.practiceEdition?{practiceEdition:e.practiceEdition}:{})}
 const normalized=progressEvent({...input,...changes},row.goalId)
 return normalized?JSON.stringify({format,...normalized}):null
}
export function progressEventReadable(row,locale='en'){
 const event=readProgressEvent(row)
 if(!event)return null
 const lang=['ru','en','es'].includes(locale)?locale:'en'
 if(event.type==='coaching-effect'){
  const title=event.sessionKind==='life'?labels('Life Coaching','Коучинг жизни','Coaching de vida')[lang]:labels('Goal Coaching','Коучинг цели','Coaching de metas')[lang]
  const missing='—',value=n=>n===null?missing:n+'/10'
  return title+' · '+labels('Private self-report: before → after','Личная самооценка: до → после','Autoevaluación privada: antes → después')[lang]+'\n'+coachingEffectRows(event,lang).map(r=>r.label+': '+value(r.before)+' → '+value(r.after)+(r.change===null?'':' ('+(r.change>0?'+':'')+r.change+')')).join('\n')
 }
 if(event.type==='express-target')return ({en:'Express Relax target',ru:'Цель экспресс-антистресс',es:'Meta de antiestrés exprés'})[lang]+' · '+tensionTopicLabel(event.topic,lang)+': '+(event.value===null?({en:'Not set',ru:'Не задана',es:'Sin definir'})[lang]:event.value+'/10')
 if(event.type==='checkin')return PROGRESS_METRICS[event.metric][lang]+': '+event.value+'/10'
 if(event.type==='skill')return PERSONAL_SKILLS[event.skill][lang]+': '+SKILL_LEVELS[event.level-1][lang]
 return expressPracticeProgressLabel(event,lang)+(event.minutes!==null?' · '+event.minutes+' '+({en:'min',ru:'мин',es:'min'})[lang]:'')+(event.usefulness!==null?' · '+({en:'Usefulness',ru:'Полезность',es:'Utilidad'})[lang]+': '+event.usefulness+'/10':'')
}
