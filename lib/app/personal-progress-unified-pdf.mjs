// Compose existing verified projections. Never persist a second copy of a protocol.
// Export is scoped to the supported data sources, not every course or a clinical score.
import {personalProgressPdfOptions} from './personal-progress-report.mjs'
import {deepAntiStressCopy,DEEP_ANTI_STRESS_SESSION_IDS} from '../coaching/deep-anti-stress-product.mjs'
const copy={
 en:{title:'My progress · combined report',scope:'Sources included',journal:'Express Relax, private journal, practice and active goal results',deep:'Deep Anti-Stress · finalized results',clarity:'Express Coaching · reviewed results',count:'Saved session results',none:'No reviewed results in this period',missing:'Not recorded',before:'Before',after:'After',support:'Availability of support',confidence:'Confidence in the next step',tension:'Tension',session:'Session',run:'Run',notice:'Private self-ratings and reviewed records only. Each scale belongs to its own course and attempt; no combined health score. No draft, raw conversation or unsupported course result is included. Goal tasks and self-assessments are not goal attainment.'},
 ru:{title:'Мой прогресс · общий отчёт',scope:'Источники отчёта',journal:'Экспресс-антистресс, личный дневник, практики и активные цели',deep:'Deep Anti-Stress · зафиксированные результаты',clarity:'Экспресс-коучинг · проверенные результаты',count:'Сохранённые итоги сессий',none:'За период нет проверенных результатов',missing:'Не записано',before:'До',after:'После',support:'Доступность поддержки',confidence:'Уверенность в следующем шаге',tension:'Напряжение',session:'Сессия',run:'Прохождение',notice:'Только личные самооценки и проверенные записи. Каждая шкала относится к своему курсу и попытке; общего показателя здоровья нет. Черновики, исходные диалоги и неподключённые курсы не включаются. Выполнение заданий и самооценка не равны достижению цели.'},
 es:{title:'Mi progreso · informe combinado',scope:'Fuentes incluidas',journal:'Antiestrés exprés, diario privado, prácticas y metas activas',deep:'Deep Anti-Stress · resultados finalizados',clarity:'Coaching exprés · resultados revisados',count:'Resultados guardados',none:'No hay resultados revisados en este periodo',missing:'Sin registrar',before:'Antes',after:'Después',support:'Disponibilidad del apoyo',confidence:'Confianza en el siguiente paso',tension:'Tensión',session:'Sesión',run:'Curso',notice:'Solo autoevaluaciones y registros revisados. Cada escala corresponde a su curso e intento; no hay una puntuación global de salud. No incluye borradores, conversaciones originales ni cursos sin conexión. Las tareas y autoevaluaciones no equivalen a alcanzar una meta.'}
}
const dayNumber=v=>{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null
 const ms=Date.parse(v+'T00:00:00Z')
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===v?ms/86400000:null
}
const validRating=v=>v===null||Number.isInteger(v)&&v>=0&&v<=10
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
function localDay(at,zone){
 if(typeof at!=='string'||!Number.isFinite(Date.parse(at)))throw Error('UNIFIED_PROGRESS_DATE')
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at))
 const part=k=>parts.find(p=>p.type===k)?.value
 return part('year')+'-'+part('month')+'-'+part('day')
}
function selected(rows,{today,fromDay,period,timezone,kind}){
 if(!Array.isArray(rows))throw Error('UNIFIED_PROGRESS_INCOMPLETE')
 const end=dayNumber(today),start=fromDay===null?(period==='all'?-Infinity:end-period+1):dayNumber(fromDay)
 if(end===null||start===null||start>end)throw Error('UNIFIED_PROGRESS_DATE')
 const ids=new Set(),out=[]
 for(const row of rows){
  if(!row||!uuid(row.id)||!uuid(row.runId)||ids.has(row.id)||!validRating(row.before)||!validRating(row.after)||
     (kind==='deep'?!DEEP_ANTI_STRESS_SESSION_IDS.includes(row.sessionId):![1,2,3].includes(row.session)||!Number.isSafeInteger(row.ordinal)||row.ordinal<1||!validRating(row.confidence)))throw Error('UNIFIED_PROGRESS_SCOPE')
  if(kind==='clarity'&&(row.session!==2&&(row.before!==null||row.after!==null)||row.session!==3&&row.confidence!==null))throw Error('UNIFIED_PROGRESS_METRIC')
  ids.add(row.id)
  const day=localDay(row.at,timezone),n=dayNumber(day)
  if(n>=start&&n<=end)out.push({...row,day})
 }
 return out.sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))
}
export function unifiedProgressPdfOptions({model,deep,clarity},{locale='en',today,period=7,fromDay=null,timezone='UTC',goals=[]}={}){
 if(!model?.complete||model.assignedUnverified>0||!['all',7,30,90].includes(period))throw Error('UNIFIED_PROGRESS_INCOMPLETE')
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const opts={locale:lang,today,period,fromDay,goals,timezone}
 const journal=personalProgressPdfOptions(model,opts)
 const deepRows=selected(deep,{...opts,kind:'deep'}),clarityRows=selected(clarity,{...opts,kind:'clarity'})
 const score=v=>v===null?t.missing:v+'/10'
 const entries=[{question:t.scope,answer:[t.journal,t.deep,t.clarity].join('\n')},{question:t.journal,answer:t.count+': '+model.closed},...journal.entries]
 const count=(title,rows)=>entries.push({question:title,answer:rows.length?t.count+': '+rows.length:t.none})
 count(t.deep,deepRows)
 for(const r of deepRows){
  const name=deepAntiStressCopy(lang).sessions[DEEP_ANTI_STRESS_SESSION_IDS.indexOf(r.sessionId)].title
  entries.push({question:t.deep+' · '+r.day+' · '+name,answer:t.tension+' · '+t.before+': '+score(r.before)+' · '+t.after+': '+score(r.after)})
 }
 count(t.clarity,clarityRows)
 for(const r of clarityRows)entries.push({question:t.clarity+' · '+r.day+' · '+t.run+' '+r.ordinal+' · '+t.session+' '+r.session,answer:r.session===2?t.support+' · '+t.before+': '+score(r.before)+' · '+t.after+': '+score(r.after):r.session===3?t.confidence+': '+score(r.confidence):t.missing})
 if(entries.length>500)throw Error('UNIFIED_PROGRESS_LIMIT')
 return {...journal,title:t.title,slug:'personal-progress-combined',entryKind:'course',entries,protocolNote:t.notice}
}
