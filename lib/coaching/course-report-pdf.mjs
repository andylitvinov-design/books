// Private course PDF content. The caller must provide fresh owner-scoped results;
// these projections never fetch, infer missing answers, or send data to a provider.
import {DEEP_ANTI_STRESS_SESSION_IDS,deepAntiStressCopy} from './deep-anti-stress-product.mjs'
const words={
 en:{title:'My Anti-Stress Passport',psych:'My psychosomatic map',verified:'Reviewed sessions',missing:'No finalized result',before:'Before',after:'After',change:'Change',signal:'Early signal or need',support:'Chosen support',observation:'My observation',next:'Next step',practice:'Practice status',confidence:'Confidence using the skill',sequence:'Regulation sequence',fallback:'Fallback or stop rule',resources:'Available resources',daily:'Daily cue',help:'When to seek support',meditation:'My saved meditation',source:'Reviewed protocol revision',note:'Private record of self-reported observations, not a diagnosis or proof of treatment effectiveness. Missing scores are not zero. Separate sessions are not combined.',states:{attempted:'Tried',adapted:'Adapted',stopped:'Stopped',declined:'Declined',not_attempted:'Not tried'}},
 ru:{title:'Мой Anti-Stress Passport',psych:'Моя психосоматическая карта',verified:'Проверенные сессии',missing:'Нет зафиксированного результата',before:'До',after:'После',change:'Изменение',signal:'Ранний сигнал или потребность',support:'Выбранная опора',observation:'Мои наблюдения',next:'Следующий шаг',practice:'Статус практики',confidence:'Уверенность в применении навыка',sequence:'Последовательность регуляции',fallback:'Альтернатива или условие остановки',resources:'Доступные ресурсы',daily:'Момент практики',help:'Когда обратиться за поддержкой',meditation:'Моя сохранённая медитация',source:'Версия проверенного протокола',note:'Личная запись самоотчётных наблюдений, не диагноз и не доказательство эффективности лечения. Пропущенная оценка не равна нулю. Разные сессии не объединяются.',states:{attempted:'Попробовали',adapted:'Адаптировали',stopped:'Остановили',declined:'Отказались',not_attempted:'Не пробовали'}},
 es:{title:'Mi Anti-Stress Passport',psych:'Mi mapa psicosomático',verified:'Sesiones revisadas',missing:'Sin resultado finalizado',before:'Antes',after:'Después',change:'Cambio',signal:'Señal o necesidad',support:'Apoyo elegido',observation:'Mi observación',next:'Próximo paso',practice:'Estado de práctica',confidence:'Confianza en la habilidad',sequence:'Secuencia de regulación',fallback:'Alternativa o parada',resources:'Recursos disponibles',daily:'Momento de práctica',help:'Cuándo buscar apoyo',meditation:'Mi meditación guardada',source:'Revisión del protocolo',note:'Registro privado de observaciones autoinformadas, no diagnóstico ni prueba de eficacia del tratamiento. Un dato ausente no es cero. No se combinan sesiones distintas.',states:{attempted:'Probada',adapted:'Adaptada',stopped:'Detenida',declined:'Rechazada',not_attempted:'No realizada'}}
}
const langOf=l=>Object.hasOwn(words,l)?l:'en'
const score=v=>Number.isInteger(v)&&v>=0&&v<=10?v+'/10':'—'
const line=(label,value)=>typeof value==='string'&&value.trim()?label+': '+value:null
const note=(t,n,total)=>t.verified+': '+n+'/'+total+'. '+t.note
function options(t,lang,title,slug,entries,n,total,exportDate){
 return {locale:lang,title,slug,sessionDate:exportDate,entryKind:'course',entries,protocolOverview:note(t,n,total),protocolNote:t.note}
}
export function deepPassportPdfOptions(run,rows,locale='en',exportDate){
 const lang=langOf(locale),t=words[lang],copy=deepAntiStressCopy(lang)
 if(!run||run.programType!=='therapy'||!Array.isArray(run.days)||run.days.length!==3||!Array.isArray(rows)||rows.length!==3||
  !run.days.every((d,i)=>d.sessionId===DEEP_ANTI_STRESS_SESSION_IDS[i]&&typeof d.protocolId==='string'&&d.protocolId)||
  new Set(run.days.map(d=>d.protocolId)).size!==3)return null
 let n=0
 const entries=[]
 for(let i=0;i<3;i++){
  const day=run.days[i],r=rows[i],result=r?.result
  if(r?.error||r?.day?.sessionId!==day.sessionId||r.day.protocolId!==day.protocolId||r.day.status!==day.status)return null
  if(!result){entries.push({question:copy.sessions[i].title,answer:t.missing});continue}
  if(day.status!=='time_limit'||result.sessionId!==day.sessionId||result.programType!=='therapy'||r.runRevision!==run.revision||
    !Number.isSafeInteger(r.reviewRevision)||r.reviewRevision<1)return null
  n++
  const stress=result.stress?.selfReported===true?result.stress:{}
  const med=result.meditation?.status==='saved'&&result.meditation.courseRunId===run.id&&result.meditation.protocolId===day.protocolId?result.meditation:null
  const answer=[
   t.source+': '+r.reviewRevision,t.before+': '+score(stress.before),t.after+': '+score(stress.after),
   line(t.signal,result.signalOrNeed),line(t.support,result.chosenResource),line(t.observation,result.observation),line(t.next,result.carryover),
   line(t.practice,t.states[result.practiceStatus]),Number.isInteger(result.confidence)&&result.confidence>=0&&result.confidence<=10?t.confidence+': '+score(result.confidence):null,
   line(t.sequence,result.calmPlan?.steps),line(t.fallback,result.calmPlan?.fallback),line(t.resources,result.resourcePlan?.availableResources),
   line(t.daily,result.resourcePlan?.dailyCue),line(t.fallback,result.resourcePlan?.fallback),line(t.help,result.resourcePlan?.supportThreshold),
   line(t.meditation,med?.body)
  ].filter(Boolean).join('\n')
  entries.push({question:copy.sessions[i].title,answer})
 }
 return n?options(t,lang,t.title,'deep-anti-stress-passport',entries,n,3,exportDate):null
}
// Future Psychosomatics UI must pass ONLY the output of the owner-scoped
// projectPsychosomaticsReport projection, never raw model or browser inputs.
export function psychosomaticsPassportPdfOptions(report,locale='en',exportDate){
 const lang=langOf(locale),t=words[lang]
 if(report?.programId!=='psychosomatics'||report.medicalDiagnosis!==false||report.locale!==lang||report.total!==7||
    !Array.isArray(report.sections)||report.sections.length!==7||new Set(report.sections.map(s=>s?.sessionId)).size!==7)return null
 const ids=['body','emotions','stress','resources','relationships','conflicts','integration'].map(s=>'psychosomatics_'+s)
 if(!report.sections.every((s,i)=>s.sessionId===ids[i]&&typeof s.title==='string'))return null
 let n=0
 const entries=report.sections.map(s=>{
  if(s.status!=='finalized')return {question:s.title,answer:t.missing}
  if(!Number.isSafeInteger(s.reviewRevision)||s.reviewRevision<1||!Array.isArray(s.observations)||
     s.observations.some(o=>o?.kind!=='client_report'||o.source?.sessionId!==s.sessionId||o.source?.protocolId!==s.protocolId||o.source?.reviewRevision!==s.reviewRevision))return null
  n++
  const stress=s.stress?.selfReported===true?s.stress:{},change=Number.isInteger(stress.change)&&stress.change===stress.after-stress.before&&score(stress.before)!=='—'&&score(stress.after)!=='—'?stress.change:null
  return {question:s.title,answer:[t.source+': '+s.reviewRevision,t.before+': '+score(stress.before),t.after+': '+score(stress.after),
   change!==null?t.change+': '+(change>0?'+':'')+change:null,line(t.practice,t.states[s.practiceStatus]),
   ...s.observations.map(o=>line(o.label,typeof o.value==='number'?String(o.value):o.value))].filter(Boolean).join('\n')}
 })
 return n&&n===report.finalized&&entries.every(Boolean)?options(t,lang,t.psych,'psychosomatics-map',entries,n,7,exportDate):null
}
