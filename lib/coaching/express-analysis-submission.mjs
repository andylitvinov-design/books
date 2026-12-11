import {expressAnalysisFieldLabel} from './express-analysis-intake.mjs'
import {COACHING_FIELDS} from './intake-model.js'
import {validateAnalysisProtocol,analysisReviewProblems} from './express-analysis-voice.mjs'
import {validAnalysisAttemptId} from './express-analysis-journal-identity.mjs'

const fail=()=>{throw Error('ANALYSIS_SUBMISSION_INVALID')}
const control=/[\u0000-\u001f\u007f]/u
const valid=(value,max)=>typeof value==='string'&&value.length<=max&&!control.test(value)
const copy={
 ru:{title:'Экспресс-анализ · материалы для личного письменного разбора',coach:'Коуч',attempt:'Протокол',date:'Дата',name:'Имя',city:'Страна и город',answers:'Подтверждённые ответы',turns:'Распознанный диалог (не дословная аудиозапись)',client:'Клиент',speaker:'Коуч',private:'История разговора не передана по выбору клиента.',note:'Предварительный сбор материалов, не медицинский диагноз. Личный отчёт готовит специалист.'},
 en:{title:'Express Analysis · materials for a personal written review',coach:'Coach',attempt:'Protocol',date:'Date',name:'Name',city:'Country and city',answers:'Confirmed answers',turns:'Recognized dialogue (not a verbatim audio recording)',client:'Client',speaker:'Coach',private:'The client chose not to share the conversation history.',note:'Intake materials, not a medical diagnosis. The practitioner prepares the personal report.'},
 es:{title:'Análisis exprés · materiales para la revisión escrita personal',coach:'Coach',attempt:'Protocolo',date:'Fecha',name:'Nombre',city:'País y ciudad',answers:'Respuestas confirmadas',turns:'Diálogo reconocido (no es una grabación literal)',client:'Cliente',speaker:'Coach',private:'El cliente eligió no compartir el historial del diálogo.',note:'Materiales previos, no un diagnóstico médico. El profesional prepara el informe personal.'},
}
export function normalizeAnalysisSubmission(value){
 const keys=['attemptId','revision','shareConfirmed','includeTranscript','name','city']
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)&&k!=='channel')||
    (Object.hasOwn(value,'channel')&&!['telegram','whatsapp'].includes(value.channel))||
    keys.some(k=>!Object.hasOwn(value,k))||!validAnalysisAttemptId(value.attemptId)||
    !Number.isSafeInteger(value.revision)||value.revision<1||value.shareConfirmed!==true||
    typeof value.includeTranscript!=='boolean'||!valid(value.name,120)||!valid(value.city,150))fail()
 return {attemptId:value.attemptId.toLowerCase(),revision:value.revision,shareConfirmed:true,
  includeTranscript:value.includeTranscript,name:value.name.trim(),city:value.city.trim(),channel:value.channel??'telegram'}
}
export function formatAnalysisSubmission(record,input){
 const p=validateAnalysisProtocol(record.protocol),v=normalizeAnalysisSubmission(input)
 if(p.status!=='reviewed'||p.id.toLowerCase()!==v.attemptId||record.revision!==v.revision||analysisReviewProblems(p.answers,p.locale).length||
    typeof record.localDay!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(record.localDay))fail()
 const t=copy[p.locale]
 const lines=[t.title,t.note,t.attempt+': '+p.id,t.date+': '+record.localDay,t.coach+': '+p.personaId]
 if(v.name)lines.push(t.name+': '+v.name)
 if(v.city)lines.push(t.city+': '+v.city)
 lines.push('',t.answers)
 for(const field of COACHING_FIELDS)if(p.answers[field.id])lines.push(expressAnalysisFieldLabel(field,p.locale)+'\n'+p.answers[field.id],'')
 if(v.includeTranscript){
  lines.push(t.turns)
  for(const turn of p.turns)lines.push((turn.role==='client'?t.client:t.speaker)+': '+turn.text)
 }else lines.push(t.private)
 const description=lines.join('\n').trim()
 if(!description||description.length>40000)throw Error('ANALYSIS_SUBMISSION_TOO_LONG')
 return {description,locale:p.locale,personaId:p.personaId,attemptId:p.id,revision:record.revision}
}
export function analysisOperationId(digest){
 if(typeof digest!=='string'||!/^[a-f0-9]{64}$/u.test(digest))fail()
 const h=digest.slice(0,32)
 return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20,32)
}
