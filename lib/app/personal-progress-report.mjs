import {PROGRESS_METRICS,SKILL_LEVELS} from './personal-progress-events.mjs'
import {tensionTopicLabel} from '../coaching/relax-tension-rating.mjs'
const copy={
 en:{title:'Personal progress',period:'Period',days:'days',all:'All time',attempts:'Closed saved journal results',before:'Before',after:'After',practice:'Workbook tasks',repeat:'Independent practice records',skills:'Self-assessed skills',goal:'Goal tasks completed',self:'Perceived goal progress',checkin:'Independent state ratings',method:'Reviewed methods',none:'Not recorded',notice:'Private self-report and saved activity, not medical outcomes or proof of course mastery. Goal task completion and perceived attainment are distinct.',date:'Report date'},
 ru:{title:'Мой персональный прогресс',period:'Период',days:'дней',all:'Всё время',attempts:'Завершённые записи дневника',before:'До',after:'После',practice:'Задания практикума',repeat:'Самостоятельные практики',skills:'Навыки по самооценке',goal:'Выполненные задания цели',self:'Субъективное продвижение к цели',checkin:'Самостоятельные оценки состояния',method:'Методики с откликом',none:'Не записано',notice:'Личная самооценка и сохранённая активность, не медицинские результаты и не подтверждение освоения курса. Выполнение заданий и субъективное достижение цели — разные показатели.',date:'Дата отчёта'},
 es:{title:'Mi progreso personal',period:'Periodo',days:'días',all:'Todo el tiempo',attempts:'Registros cerrados del diario',before:'Antes',after:'Después',practice:'Tareas del cuaderno',repeat:'Prácticas autónomas',skills:'Habilidades autoevaluadas',goal:'Tareas de la meta completadas',self:'Progreso percibido hacia la meta',checkin:'Valoraciones independientes',method:'Métodos con opinión',none:'No registrado',notice:'Autoevaluaciones privadas y actividad guardada, no resultados médicos ni certificación. Completar tareas y alcanzar una meta son indicadores distintos.',date:'Fecha del informe'}
}
export function personalProgressPdfOptions(model,{locale='en',period=7,today,fromDay=null,goals=[]}={}){
 if(!model?.complete||!['all',7,30,90].includes(period)||typeof today!=='string')throw Error('PROGRESS_PDF_INCOMPLETE')
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],value=n=>Number.isInteger(n)?n+'/10':t.none
 const entries=[]
 const add=(question,answer)=>entries.push({question,answer})
 add(t.period,fromDay?fromDay+' – '+today:period==='all'?t.all:period+' '+t.days)
 add(t.attempts,String(model.closed))
 add(t.practice,String(model.practices.length))
 add(t.repeat,String(model.independent.length))
 const assignedLabels=({en:['Assigned practice runs','Completed','Stopped','Some source records could not be verified'],ru:['Назначенные практики','Выполнено','Остановлено','Часть исходных записей не удалось проверить'],es:['Prácticas asignadas','Completada','Detenida','Algunos registros de origen no se pudieron verificar']})[lang]
 add(assignedLabels[0],String(model.assigned?.filter(r=>r.status==='completed').length||0))
 if(model.assignedUnverified)add(assignedLabels[0],assignedLabels[3])
 for(const r of model.assigned||[])add(r.day+' · '+assignedLabels[0]+' · '+r.name,(r.status==='completed'?assignedLabels[1]:assignedLabels[2])+' · '+t.before+': '+value(r.before)+' · '+t.after+': '+value(r.after))
 if(model.skills.length)add(t.method,model.reviewedMethods+'/7')
 for(const a of model.attempts)add(a.day+' · '+a.coachId+(a.topic?' · '+tensionTopicLabel(a.topic,lang):''),t.before+': '+value(a.before)+' · '+t.after+': '+value(a.after))
 for(const c of model.checkins)add(c.day+' · '+PROGRESS_METRICS[c.metric][lang],value(c.value))
 for(const p of model.practices)add(p.day+' · '+t.practice,p.name)
 for(const p of model.independent)add(p.day+' · '+t.repeat,p.name)
 for(const s of model.skills.filter(s=>s.selfReported))add(t.skills+' · '+s.name,SKILL_LEVELS[s.level-1][lang]+' · '+s.reportedAt)
 for(const g of model.goals){
  const name=goals.find(x=>x.id===g.id)?.title||t.goal
  add(name+' · '+t.goal,g.completed+'/'+g.total)
  for(const r of g.ratings)add(r.day+' · '+name+' · '+t.self,value(r.value))
 }
 if(entries.length>500)throw Error('PROGRESS_PDF_TOO_LARGE')
 return {locale:lang,title:t.title,slug:'personal-progress',sessionDate:today+'T12:00:00Z',entries,entryKind:'protocol',protocolNote:t.notice}
}
