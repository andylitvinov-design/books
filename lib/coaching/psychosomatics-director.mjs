// Pure private runtime candidate. The caller must supply server-verified consent,
// clock, safety and exact pinned identity. No provider, persistence or entitlement.
import {psychosomaticsDraftTemplates} from './psychosomatics-draft-templates.mjs'
const messages={
 en:{safety:'Use the established safety path; stop the exercise.',stop:'Respect the decision; no new practice.',hold:'Wait without questions.',distress:'Stop the exercise, offer external orientation and human support; do not restart.',guide:'Give one brief spoken cue at a time with real pauses; wait for a response. No forced disclosure or imagery.',reflect:'Reflect the client’s words without assuming causes; one relevant question at most.',close:'No new intervention; review confirmed observations, invite correction and offer one optional step.'},
 ru:{safety:'Останови упражнение, используй действующий маршрут безопасности.',stop:'Уважай решение; без новой практики.',hold:'Подожди без вопросов.',distress:'Останови упражнение, предложи внешний ориентир и поддержку человека; не возобновляй упражнение.',guide:'Одна короткая реплика за раз, реальные паузы и ожидание отклика. Не требуй раскрытия или образов.',reflect:'Отражай слова клиента без выводов о причинах; не более одного уместного вопроса.',close:'Без нового вмешательства; проверь подтверждённые наблюдения, предложи исправление и один необязательный шаг.'},
 es:{safety:'Detén el ejercicio y usa la vía de seguridad establecida.',stop:'Respeta la decisión; no inicies otra práctica.',hold:'Espera sin preguntas.',distress:'Detén el ejercicio, ofrece orientación externa y apoyo humano; no reinicies.',guide:'Una indicación breve cada vez, con pausas reales y espera. No fuerces revelaciones ni imágenes.',reflect:'Refleja las palabras sin suponer causas; una pregunta pertinente como máximo.',close:'Sin nueva intervención; revisa observaciones confirmadas, invita a corregir y ofrece un paso opcional.'}
}
export function psychosomaticsDirective(id,c={},locale='en'){
 const lang=Object.hasOwn(messages,locale)?locale:'en',m=messages[lang]
 const t=psychosomaticsDraftTemplates().find(x=>x.sessionId===id&&x.schemaVersion===c.scenarioVersion&&x.templateVersion===c.templateVersion&&x.coachId===c.coachId)
 if(!t)return null
 const out=(action,instruction,maxQuestions=0,extra={})=>({sessionId:id,scenarioVersion:t.schemaVersion,templateVersion:t.templateVersion,coachId:t.coachId,action,instruction,maxQuestions,allowSilence:true,allowPriorReview:false,...extra})
 if(['urgent','crisis'].includes(c.safetyState))return out('existing-safety-path',m.safety)
 if(c.safetyState!=='clear')return out('assess-safety',m.safety,1)
 if(c.clientRequest==='stop'||c.sessionConsent==='declined')return out('stop-with-support',m.stop)
 if(c.paused||c.connected!==true||c.clientRequest==='pause')return out('hold',m.hold)
 if(c.distressIncreased)return out('stop-practice-and-offer-support',m.distress)
 const resolved=new Set(Array.isArray(c.resolvedFieldIds)?c.resolvedFieldIds:[])
 const ask=id=>t.fields.find(f=>f.id===id).question[lang]
 if(c.sessionConsent!=='accepted')return resolved.has('session_consent')?out('stop-with-support',m.stop):out('invite-explicit-start',ask('session_consent'),1,{questionId:'session_consent'})
 if(!Number.isFinite(c.elapsedSeconds)||c.elapsedSeconds<0)return out('hold',m.hold)
 if(c.elapsedSeconds>=900)return out('gentle-close',m.close)
 const stage=t.stages.find(s=>c.elapsedSeconds>=s.from&&c.elapsedSeconds<s.to).id
 if(c.clientRequest==='slow')return out('reflect-and-wait',m.hold,0,{stage})
 const prior=id==='psychosomatics_integration'&&c.priorReviewConsent==='accepted'&&c.priorReviewScopeVerified===true
 const attempted=['attempted','adapted','stopped'].includes(c.practiceStatus)
 function question(s,exclude=[]){
  const f=t.fields.find(f=>f.stageId===s&&!resolved.has(f.id)&&!exclude.includes(f.id)&&f.id!=='session_consent'&&f.id!=='practice_status'&&
   (f.requiresConsent!=='practice_consent'||c.practiceConsent==='accepted')&&
   (!['stress_after','observation'].includes(f.id)||attempted))
  return out(s==='transfer'?'gentle-integration':'listen-and-reflect',(s==='transfer'?m.close:m.reflect)+(f?' '+f.question[lang]:''),f?1:0,{stage:s,questionId:f?.id??null,allowPriorReview:prior})
 }
 if(stage==='practice'){
  if(c.clientRequest==='skip'||c.practiceConsent==='declined'||['stopped','declined','not_attempted'].includes(c.practiceStatus))return out('respect-skip',m.stop,0,{stage})
  if(c.practiceConsent!=='accepted')return resolved.has('practice_consent')?out('respect-skip',m.stop,0,{stage}):out('invite-practice-consent',ask('practice_consent'),1,{stage,questionId:'practice_consent'})
  if(attempted)return question('reflect')
  if(resolved.has('practice_status'))return out('respect-skip',m.stop,0,{stage})
  return out('guide-one-cue-and-wait',m.guide+' '+t.practice[lang],0,{stage,allowPriorReview:prior})
 }
 return question(stage,stage==='prepare'&&c.practiceConsent==='declined'?['practice_consent','practice_variant']:[])
}
