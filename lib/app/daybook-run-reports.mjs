// The approved reports screen reads one existing, authenticated run at a time.
import {validClarityRunSummary} from '../coaching/clarity-resume-scope.mjs'
import {projectClarityActionPlan} from '../coaching/personal-passport.mjs'
import {clarityProgressRecord} from './personal-progress-clarity.mjs'
import {validDeepRun,deepProgressRecord} from './personal-progress-deep.mjs'
import {deepPassportSession,deepAntiStressCopy} from '../coaching/deep-anti-stress-product.mjs'
import {deepPassportPdfOptions} from '../coaching/course-report-pdf.mjs'
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const langFor=v=>['en','ru','es'].includes(v)?v:'en'
const labels={
 en:{clarity:'Express Coaching',deep:'Deep Anti-Stress',clarityPassport:'Personal Action Plan',deepPassport:'Anti-Stress Passport',support:'Availability of support',tension:'Tension',confidence:'Confidence in the goal',situation:'Current situation and priorities',resources:'Resources and support',goal:'Goal and next steps',session:'Session',verified:'Sessions with reviewed results',missing:'No confirmed result yet',needs_review:'Awaiting review',reviewed:'Reviewed result',unavailable:'Could not verify this result',notice:'Private self-reports from this course run only. Ratings of different indicators or sessions are not combined. The desired level is not inferred.',next:'Saved next step',timing:'Timing',regulation:'Regulation sequence',daily:'Daily cue',fallback:'Alternative or stop rule',help:'When to seek support',meditation:'Saved meditation',sub:'Your saved results for this course',review:'Open original session',noAdvice:'No confirmed next steps yet.',notSet:'Not set',partial:'Partial report · the course is not fully reviewed.'},
 ru:{clarity:'Экспресс-коучинг',deep:'Deep Anti-Stress',clarityPassport:'Персональный план действий',deepPassport:'Антистресс-паспорт',support:'Ощущение доступности опоры',tension:'Напряжение',confidence:'Уверенность в достижении цели',situation:'Ситуация и приоритеты',resources:'Ресурсы и поддержка',goal:'Цель и ближайшие шаги',session:'Сессия',verified:'Сессии с проверенными результатами',missing:'Подтверждённого результата пока нет',needs_review:'Ожидает подтверждения',reviewed:'Проверенный результат',unavailable:'Не удалось проверить результат',notice:'Личные самооценки только этого прохождения курса. Разные показатели и сессии не объединяются. Желаемый уровень не назначается автоматически.',next:'Сохранённый следующий шаг',timing:'Срок',regulation:'Последовательность регуляции',daily:'Момент ежедневной практики',fallback:'Альтернатива или условие остановки',help:'Когда обратиться за поддержкой',meditation:'Сохранённая медитация',sub:'Ваши сохранённые результаты курса',review:'Открыть исходную сессию',noAdvice:'Подтверждённых следующих шагов пока нет.',notSet:'Не задано',partial:'Предварительный отчёт · курс ещё не полностью проверен.'},
 es:{clarity:'Coaching exprés',deep:'Deep Anti-Stress',clarityPassport:'Plan personal de acción',deepPassport:'Pasaporte antiestrés',support:'Disponibilidad de apoyo',tension:'Tensión',confidence:'Confianza en la meta',situation:'Situación y prioridades',resources:'Recursos y apoyo',goal:'Meta y próximos pasos',session:'Sesión',verified:'Sesiones con resultados revisados',missing:'Aún no hay resultado confirmado',needs_review:'Pendiente de revisión',reviewed:'Resultado revisado',unavailable:'No se pudo verificar el resultado',notice:'Autoevaluaciones privadas de este curso. No se combinan indicadores o sesiones diferentes. El nivel deseado no se infiere.',next:'Próximo paso guardado',timing:'Plazo',regulation:'Secuencia de regulación',daily:'Momento de práctica diaria',fallback:'Alternativa o parada',help:'Cuándo buscar apoyo',meditation:'Meditación guardada',sub:'Tus resultados guardados del curso',review:'Abrir sesión de origen',noAdvice:'Aún no hay próximos pasos confirmados.',notSet:'Sin definir',partial:'Informe parcial · el curso no está completamente revisado.'}
}
export const runReportCopy=locale=>labels[langFor(locale)]
export function daybookRunReportHref(course,locale){
 if(!uuid(course?.id)||!['clarity','therapy'].includes(course.kind))return null
 const program=course.kind==='therapy'?'anti-stress':'clarity'
 return '/'+langFor(locale)+'/app/daybook?program='+program+'&courseRunId='+encodeURIComponent(course.id)+'&view=reports'
}
export function daybookRunReportSelection(params){
 if(!params?.getAll('view').includes('reports'))return null
 const programs=params.getAll('program')
 if(!programs.some(p=>['clarity','anti-stress'].includes(p)))return null
 const ids=params.getAll('courseRunId')
 const valid=params.getAll('view').length===1&&programs.length===1&&ids.length===1&&uuid(ids[0])
 return {program:valid?programs[0]:null,id:valid?ids[0]:null,invalid:!valid}
}
const field=(label,value)=>typeof value==='string'&&value.trim()?{label,value}:null
export async function collectDaybookRunReport(fetcher,{accountId,program,runId,locale='en',signal}){
 if(!uuid(runId)||!['clarity','anti-stress'].includes(program)||!accountId)throw Error('REPORT_SCOPE')
 const lang=langFor(locale),t=runReportCopy(lang),opts={accountId,signal}
 const get=async path=>{if(signal?.aborted)throw Error('ABORTED');const result=await fetcher(path,undefined,'GET',opts);if(signal?.aborted)throw Error('ABORTED');return result}
 if(program==='clarity'){
  const {run}=await get('clarity-course/runs?id='+encodeURIComponent(runId))
  if(!validClarityRunSummary(run,runId))throw Error('REPORT_SCOPE')
  const snapshots=[],records=[]
  for(const day of run.days){
   if(day.status==='not_started')continue
   const data=await get('clarity-course/runs?'+new URLSearchParams({id:runId,day:String(day.day),locale:lang}))
   const record=clarityProgressRecord(run,day,data)
   snapshots.push(data);if(record)records.push(record)
  }
  const plan=projectClarityActionPlan(run,snapshots)
  if(!plan||plan.courseRunId!==runId||plan.sections.some(s=>s.status==='unavailable'))throw Error('REPORT_SCOPE')
  const sections=plan.sections.map((s,i)=>({id:s.protocolId,title:[t.situation,t.resources,t.goal][i],status:s.status,fields:s.fields,href:'/'+lang+'/app/daybook?program=clarity&courseRunId='+encodeURIComponent(runId)+'&clarityDay='+s.day}))
  const recommendations=plan.sections.flatMap(s=>s.fields.filter(f=>['transfer_action','timing_or_condition','next','timing','success','practices','selected_support'].includes(f.id)).map(f=>({id:s.protocolId+':'+f.id,label:f.label,value:f.value})))
  const latest=records.find(r=>r.session===2&&(r.before!==null||r.after!==null))||null
  const confidence=records.find(r=>r.session===3)?.confidence??null
  const entries=sections.map(s=>({question:s.title,answer:s.fields.length?s.fields.map(f=>f.label+': '+f.value).join('\n'):t[s.status]||t.missing}))
  if(latest)entries.push({question:t.support,answer:(latest.before??'—')+' → '+(latest.after??'—')+' / 10'})
  if(confidence!==null)entries.push({question:t.confidence,answer:confidence+'/10'})
  const pdf=plan.reviewed>0?{locale:lang,title:t.clarityPassport,slug:'express-coaching-action-plan',entryKind:'course',entries,protocolOverview:t.verified+': '+plan.reviewed+'/3'+(plan.complete?'':' · '+t.partial),protocolNote:t.notice}:null
  return {program,runId,title:t.clarity,passport:t.clarityPassport,metric:t.support,latest,confidence,sections,recommendations,reviewed:plan.reviewed,total:3,complete:plan.complete,records,pdf}
 }
 const {run}=await get('anti-stress/session?view=run&runId='+encodeURIComponent(runId))
 if(!validDeepRun(run)||run.id!==runId||!Number.isSafeInteger(run.revision)||run.revision<0||new Set(run.days.map(d=>d.protocolId)).size!==3||run.days.some(d=>!['not_started','active','paused','time_limit'].includes(d.status)))throw Error('REPORT_SCOPE')
 const copy=deepAntiStressCopy(lang),rows=[],records=[]
 for(const day of run.days){
  if(day.status!=='time_limit'){rows.push({day,result:null});continue}
  const data=await get('anti-stress/session?'+new URLSearchParams({runId,sessionId:day.sessionId,locale:lang,view:'result'}))
  if(data?.run?.id!==runId||data.run.revision!==run.revision||data.binding?.courseRunId!==runId||data.binding.protocolId!==day.protocolId||data.binding.sessionId!==day.sessionId)throw Error('REPORT_SCOPE')
  const result=deepPassportSession(run,day,data)
  if(data.finalization&&!result)throw Error('REPORT_FINALIZATION')
  const record=deepProgressRecord(run,day,data)
  if(result&&!record)throw Error('REPORT_FINALIZATION')
  rows.push({day,result,reviewRevision:data.reviewRevision,runRevision:data.run.revision})
  if(record)records.push(record)
 }
 const pdf=deepPassportPdfOptions(run,rows,lang)
 const reviewed=rows.filter(r=>r.result).length
 const sections=rows.map((r,i)=>({id:r.day.protocolId,title:copy.sessions[i].title,status:r.result?'reviewed':r.day.status==='time_limit'?'needs_review':'missing',fields:[],text:r.result?pdf?.entries[i]?.answer||null:null,href:'/'+lang+'/app/my-coaching-plan?tab=reports&antiStressRun='+encodeURIComponent(runId)}))
 const recommendations=rows.flatMap(r=>{const v=r.result;if(!v)return [];return [field(t.next,v.carryover),field(t.regulation,v.calmPlan?.steps),field(t.daily,v.resourcePlan?.dailyCue),field(t.fallback,v.calmPlan?.fallback),field(t.fallback,v.resourcePlan?.fallback),field(t.help,v.resourcePlan?.supportThreshold)].filter(Boolean).map((f,i)=>({...f,id:r.day.protocolId+':'+i}))})
 const latest=records.filter(r=>r.before!==null||r.after!==null).at(-1)||null
 return {program,runId,title:t.deep,passport:t.deepPassport,metric:t.tension,latest,confidence:null,sections,recommendations,reviewed,total:3,complete:reviewed===3,records,pdf}
}
