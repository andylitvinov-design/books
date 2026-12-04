'use client'
import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {buildPersonalProgress,dailyProgressSeries,PERIODS,progressWeekBounds} from '@/lib/app/personal-progress.mjs'
import {tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import styles from './personal-progress.module.css'
import PersonalProgressCheckin from './personal-progress-checkin'
import {PROGRESS_METRICS,SKILL_LEVELS} from '@/lib/app/personal-progress-events.mjs'
import DeepPersonalProgress from './deep-personal-progress'
import PersonalProgressCourses from './personal-progress-courses'
import ClarityPersonalProgress from './clarity-personal-progress'
import {personalProgressPdfOptions} from '@/lib/app/personal-progress-report.mjs'
import {downloadCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'

const labels={
 en:['My results','Show personal progress','Loading private results…','Retry','Results unavailable. No incomplete history is shown.','No ratings in this period.','Before','After','Change','State','Period','days','All time','Course','All connected courses','Express Relax','Anti-stress workbook','Goal practices','Saved closed results','Completed workbook tasks','Skills explored','Method with reviewed feedback','Not yet reviewed','Self-ratings, not medical outcomes. The chart uses the last rated attempt per day. Gaps are not connected.','Only loaded records are shown.','Rating history','Period summary','Comparable pairs','Next step','Repeat a familiar method','Open My Goals','Achievements in this period','First saved result in period','First saved exercise in period','Five exercises','Open protocols','Completed goal tasks (not goal attainment)','Goal attainment is not measured','No comparable records','Methods with feedback','Refresh'],
 ru:['Мои результаты','Показать личный прогресс','Загрузка личных результатов…','Повторить','Результаты недоступны. Неполная история не показана.','За этот период нет оценок.','До','После','Изменение','Состояние','Период','дней','Всё время','Курс','Все подключённые курсы','Экспресс-антистресс','Практикум антистресс','Практики цели','Сохранённые завершённые записи','Выполненные задания практикума','Знакомство с навыками','Метод с подтверждённым откликом','Отклик ещё не сохранён','Это самооценки, а не медицинские результаты. На графике последняя попытка с оценкой за день. Пропуски не соединяются.','Показаны только загруженные записи.','История оценок','Итоги периода','Сопоставимые пары','Следующий шаг','Повторить знакомую методику','Открыть мои цели','Достижения за период','Первая завершённая запись периода','Первое упражнение периода','Пять упражнений','Открыть протоколы','Выполненные задания цели (не степень её достижения)','Степень достижения цели не измерена','Нет сопоставимых записей','Методики с откликом','Обновить'],
 es:['Mis resultados','Mostrar progreso personal','Cargando resultados privados…','Reintentar','Resultados no disponibles. No se muestra un historial incompleto.','No hay valoraciones en este periodo.','Antes','Después','Cambio','Estado','Periodo','días','Todo el tiempo','Curso','Todos los cursos conectados','Relajación exprés','Cuaderno antiestrés','Prácticas de metas','Registros cerrados guardados','Tareas del cuaderno completadas','Habilidades exploradas','Método con opinión revisada','Sin opinión revisada','Autoevaluaciones, no resultados médicos. El gráfico usa el último intento valorado de cada día. No une los días sin datos.','Solo se muestran registros cargados.','Historial de valoraciones','Resumen del periodo','Pares comparables','Siguiente paso','Repetir un método conocido','Abrir mis metas','Logros del periodo','Primer registro cerrado del periodo','Primer ejercicio del periodo','Cinco ejercicios','Abrir protocolos','Tareas de la meta completadas (no su consecución)','Consecución de la meta sin evaluar','No hay registros comparables','Métodos con opinión','Actualizar']
}
const keys='title load loading retry error empty before after change topic period days all courses allCourses express practiceCourse goal attempts practices skills introduced notYet note partial history weekly paired next openPractice openGoal actions first firstPractice five detail progress other unavailable reviewed reload'.split(' ')
const extras={en:{daily:'Independent daily ratings',own:'Self-assessed skill level',repeat:'Independent practice records',unique:'Unique practices',usefulness:'Usefulness',minutes:'min',current:'Current goal self-rating',initial:'First saved self-rating',lifetime:'All saved goal tasks',achievement:'Independent practice recorded'},ru:{daily:'Самостоятельные оценки состояния',own:'Уровень по самооценке',repeat:'Записи самостоятельных практик',unique:'Различных практик',usefulness:'Полезность',minutes:'мин',current:'Текущая самооценка цели',initial:'Первая сохранённая самооценка',lifetime:'Все сохранённые задания цели',achievement:'Самостоятельная практика записана'},es:{daily:'Valoraciones independientes del estado',own:'Nivel autoevaluado',repeat:'Registros de práctica autónoma',unique:'Prácticas distintas',usefulness:'Utilidad',minutes:'min',current:'Autoevaluación actual de la meta',initial:'Primera autoevaluación guardada',lifetime:'Todas las tareas guardadas de la meta',achievement:'Práctica autónoma registrada'}}
const weekCopy={en:{week:'Calendar week',previous:'Earlier week',nextWeek:'Later week',compare:'Previous week',review:'Review saved results',seven:'Seven methods with feedback',mastered:'Self-assessed mastery',goalStep:'Goal step recorded',lifetime:'Goal tasks as of period end',allCourses:'Course progress',journalPdf:'Journal progress PDF'},ru:{week:'Календарная неделя',previous:'Предыдущая неделя',nextWeek:'Следующая неделя',compare:'Прошлая неделя',review:'Посмотреть сохранённые результаты',seven:'Семь методик с откликом',mastered:'Навык освоен по самооценке',goalStep:'Шаг к цели записан',lifetime:'Задания цели к концу периода',allCourses:'Прогресс курсов',journalPdf:'PDF результатов дневника'},es:{week:'Semana natural',previous:'Semana anterior',nextWeek:'Semana siguiente',compare:'Semana pasada',review:'Revisar resultados guardados',seven:'Siete métodos con opinión',mastered:'Dominio autoevaluado',goalStep:'Paso hacia la meta registrado',lifetime:'Tareas de la meta al fin del periodo',allCourses:'Progreso de cursos',journalPdf:'PDF del diario'}}
const show=n=>n===null||n===undefined?'—':n+'/10'
function Trend({rows,t,single=false}){
 if(!rows.length)return <p>{t.empty}</p>
 const start=Date.parse(rows[0].day+'T00:00:00Z'),end=Date.parse(rows.at(-1).day+'T00:00:00Z')
 const x=day=>end===start?160:30+260*(Date.parse(day+'T00:00:00Z')-start)/(end-start),y=n=>134-n*10
 return <><svg className={styles.chart} role="img" aria-label={single?t.topic:t.topic+' · '+t.before+' / '+t.after} viewBox="0 0 320 158">
 {[0,5,10].map(n=><g key={n}><line x1="26" x2="300" y1={y(n)} y2={y(n)} stroke="currentColor" opacity=".15"/><text x="3" y={y(n)+4} fontSize="11" fill="currentColor">{n}</text></g>)}
 {(single?['before']:['before','after']).map((key,i)=><g key={key} fill={i?'#087f75':'#a85a16'} stroke={i?'#087f75':'#a85a16'}>
 {rows.map((row,j)=>{const prev=rows[j-1];return prev&&prev[key]!==null&&row[key]!==null&&Date.parse(row.day)-Date.parse(prev.day)===86400000?<line key={row.id} x1={x(prev.day)+(i?2:-2)} x2={x(row.day)+(i?2:-2)} y1={y(prev[key])} y2={y(row[key])} strokeWidth="1.5"/>:null})}
 {rows.map(row=>row[key]!==null?<circle key={row.id} cx={x(row.day)+(i?2:-2)} cy={y(row[key])} r="3.5"><title>{row.day+' · '+t[key]+': '+show(row[key])}</title></circle>:null)}
 </g>)}
 <text x="28" y="153" fontSize="10" fill="currentColor">{rows[0].day}</text><text x="300" y="153" textAnchor="end" fontSize="10" fill="currentColor">{rows.length>1?rows.at(-1).day:''}</text>
 </svg>{!single&&<p className={styles.legend}><span>{t.before}</span><span>{t.after}</span></p>}</>
}
export default function PersonalProgress({locale='en',accountId,entries,complete=false,goals=[],initialCourse='all',compact=false}){
 const lang=labels[locale]?locale:'en',t={...Object.fromEntries(keys.map((k,i)=>[k,labels[lang][i]])),...extras[lang],...weekCopy[lang]}
 const [opened,setOpened]=useState(!compact),[requested,setRequested]=useState(false),[snapshot,setSnapshot]=useState(null),[retry,setRetry]=useState(0)
 const [period,setPeriod]=useState(7),[topic,setTopic]=useState('general'),[course,setCourse]=useState(initialCourse),[dailyMetric,setDailyMetric]=useState('stress'),[weekOffset,setWeekOffset]=useState(0)
 const [writeLocked,setWriteLocked]=useState(false),[pdfError,setPdfError]=useState(false)
 const [today,setToday]=useState(null)
 useEffect(()=>{setToday(localJournalDay(new Date().toISOString(),Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'))},[])
 const external=Array.isArray(entries)
 useEffect(()=>{
  if(external||!accountId||!requested||!opened)return
  const c=new AbortController(),fetcher=(path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:c.signal})
  setSnapshot({accountId,phase:'loading'})
  collectJournalExport(fetcher,accountId,()=>!c.signal.aborted)
   .then(result=>{if(!c.signal.aborted)setSnapshot({accountId,phase:'ready',entries:result.entries})})
   .catch(()=>{if(!c.signal.aborted)setSnapshot({accountId,phase:'error'})})
  return()=>c.abort()
 },[external,accountId,requested,opened,retry])
 const own=snapshot?.accountId===accountId?snapshot:null
 const data=external?entries:own?.phase==='ready'?own.entries:null
 const week=period==='week'?progressWeekBounds(today,weekOffset):null,priorWeek=week?progressWeekBounds(today,weekOffset+1):null
 const periodEnd=week?.end||today,periodDays=week?7:period,fromDay=week?.start||null
 const model=useMemo(()=>data&&periodEnd?buildPersonalProgress(data,{locale:lang,complete:external?complete:true,today:periodEnd,period:periodDays,fromDay,topic,course,goalIds:goals.map(g=>g.id)}):null,[data,lang,external,complete,periodEnd,periodDays,fromDay,topic,course,goals])
 const prior=priorWeek&&data&&model?.complete?buildPersonalProgress(data,{locale:lang,complete:true,today:priorWeek.end,period:7,fromDay:priorWeek.start,topic:model.selectedTopic,course,goalIds:goals.map(g=>g.id)}):null
 const chart=dailyProgressSeries(model?.series,periodEnd,periodDays),latest=model?.latest,root='/'+lang+'/app'
 const checkinTopics=[...new Set((model?.checkins||[]).map(e=>e.metric))]
 const chosenDaily=checkinTopics.includes(dailyMetric)?dailyMetric:checkinTopics[0]
 const daily=dailyProgressSeries((model?.checkins||[]).filter(e=>e.metric===chosenDaily).map(e=>({...e,before:e.value,after:null})),periodEnd,periodDays)
 const saved=entry=>setSnapshot(old=>old?.accountId===accountId&&old.phase==='ready'?{...old,entries:[...old.entries.filter(row=>row.id!==entry.id),entry]}:old)
 const request=()=>{if(writeLocked)return;setOpened(true);setRequested(true);setRetry(v=>v+1)}
 const exportLabels=({en:['Download period PDF','Could not prepare the PDF. Choose a shorter period.'],ru:['Скачать PDF за период','Не удалось подготовить PDF. Выберите более короткий период.'],es:['Descargar PDF del periodo','No se pudo preparar el PDF. Elige un periodo más corto.']})[lang]
 const exportPdf=()=>{try{downloadCoachingSessionPdf(personalProgressPdfOptions(model,{locale:lang,today:periodEnd,period:periodDays,fromDay,goals}));setPdfError(false)}catch{setPdfError(true)}}
 if(!opened||!model)return <section className={styles.panel} data-personal-progress><h2>{t.title}</h2>{opened&&(own?.phase==='loading'||external&&!today)?<p role="status">{t.loading}</p>:<>{own?.phase==='error'&&<p role="alert">{t.error}</p>}<button className={styles.action} type="button" disabled={!accountId&&!external} onClick={request}>{own?.phase==='error'?t.retry:t.load}</button></>}</section>
 return <section className={styles.panel} data-personal-progress data-progress-complete={model.complete}>
 <h2>{t.title}</h2>
 {!external&&<button className={styles.action} type="button" disabled={writeLocked} onClick={request}>{t.reload}</button>}
 {!model.complete&&<p role="status">{t.partial}</p>}
 {!external&&accountId&&<PersonalProgressCheckin key={accountId} accountId={accountId} locale={lang} goals={goals} onSaved={saved} onLockChange={setWriteLocked}/>}
 {initialCourse==='all'&&<label>{t.courses}<select value={course} onChange={e=>setCourse(e.target.value)}><option value="all">{t.allCourses}</option><option value="express-relax">{t.express}</option><option value="anti-stress">{t.practiceCourse}</option><option value="goal">{t.goal}</option>{!external&&<><option value="deep">Deep Anti-Stress</option><option value="clarity">{lang==='ru'?'Экспресс-коучинг':lang==='es'?'Coaching exprés':'Express Coaching'}</option></>}</select></label>}
 <label>{t.period}<select value={period} onChange={e=>{setPeriod(['all','week'].includes(e.target.value)?e.target.value:Number(e.target.value));setWeekOffset(0)}}><option value="week">{t.week}</option>{PERIODS.map(p=><option key={p} value={p}>{p==='all'?t.all:p+' '+t.days}</option>)}</select></label>
 {week&&<div><p>{week.start} – {week.end}</p><div className={styles.metrics}><button type="button" className={styles.action} disabled={weekOffset>=103} onClick={()=>setWeekOffset(v=>v+1)}>{t.previous}</button><button type="button" className={styles.action} disabled={!weekOffset} onClick={()=>setWeekOffset(v=>v-1)}>{t.nextWeek}</button></div></div>}
 {latest&&<><p>{latest.day} · {latest.coachId} · {tensionTopicLabel(latest.topic,lang)||t.topic}</p><div className={styles.metrics}><div><small>{t.before}</small><strong>{show(latest.before)}</strong></div><div><small>{t.after}</small><strong>{show(latest.after)}</strong></div><div><small>{t.change}</small><strong>{latest.delta===null?'—':(latest.delta>0?'+':'')+latest.delta}</strong></div></div></>}
 {(course==='all'||course==='express-relax')&&<>{model.topics.length>0&&<label>{t.topic}<select value={model.selectedTopic} onChange={e=>setTopic(e.target.value)}>{model.topics.map(key=><option key={key} value={key}>{tensionTopicLabel(key,lang)}</option>)}</select></label>}<Trend rows={chart} t={t}/><p className={styles.note}>{t.note}</p></>}
 {course==='all'&&checkinTopics.length>0&&<><h3>{t.daily}</h3><label>{t.topic}<select value={chosenDaily} onChange={e=>setDailyMetric(e.target.value)}>{checkinTopics.map(id=><option key={id} value={id}>{PROGRESS_METRICS[id][lang]}</option>)}</select></label><Trend rows={daily} t={{...t,topic:PROGRESS_METRICS[chosenDaily][lang]}} single/><details><summary>{t.history} ({model.checkins.length})</summary><ul className={styles.history}>{model.checkins.slice().reverse().map(e=><li key={e.id}>{e.day} · {PROGRESS_METRICS[e.metric][lang]} · {show(e.value)}</li>)}</ul></details></>}
 {!external&&accountId&&course==='all'&&<PersonalProgressCourses key={accountId+':courses'} accountId={accountId} locale={lang}/>}
 {!external&&accountId&&(course==='all'||course==='deep')&&<DeepPersonalProgress key={accountId+':deep'} accountId={accountId} locale={lang} today={periodEnd} period={periodDays} fromDay={fromDay} Trend={Trend}/>}
 {!external&&accountId&&(course==='all'||course==='clarity')&&<ClarityPersonalProgress key={accountId+':clarity'} accountId={accountId} locale={lang} today={periodEnd} period={periodDays} fromDay={fromDay} Trend={Trend}/>}
 {!['deep','clarity'].includes(course)&&<><h3>{t.weekly}</h3><div className={styles.metrics}><div><small>{t.attempts}</small><strong>{model.closed}</strong></div><div><small>{t.practices}</small><strong>{model.practices.length}</strong></div><div><small>{t.paired}</small><strong>{model.paired}</strong></div></div>
 {prior&&<details><summary>{t.compare} · {priorWeek.start} – {priorWeek.end}</summary><p>{t.attempts}: {prior.closed} · {t.practices}: {prior.practices.length} · {t.repeat}: {prior.independent.length}</p>{model.selectedTopic&&prior.selectedTopic===model.selectedTopic&&<p>{t.paired} ({tensionTopicLabel(model.selectedTopic,lang)}): {prior.paired}</p>}</details>}
 {model.attempts.length>0&&<details><summary>{t.history} ({model.attempts.length})</summary><ol className={styles.history}>{[...model.attempts].reverse().map(a=><li key={a.id}><time>{a.day}</time> · {a.coachId} · {tensionTopicLabel(a.topic,lang)||t.unavailable}<br/>{t.before}: {show(a.before)} · {t.after}: {show(a.after)}{a.stars!==null?' · '+a.stars+'/5 ★':''}<br/><Link prefetch={false} href={root+'/my-coaching-plan?tab=reports&expressSession='+encodeURIComponent(a.coachId)}>{t.detail}</Link></li>)}</ol></details>}
 {model.skills.length>0&&<details><summary>{t.skills} · {t.reviewed}: {model.reviewedMethods}/7</summary><ul className={styles.history}>{model.skills.map(s=><li key={s.id}><strong>{s.name}</strong><br/>{s.selfReported?t.own+': '+SKILL_LEVELS[s.level-1][lang]+ ' · '+s.reportedAt:s.reviewed?t.introduced:t.notYet}</li>)}</ul></details>}
 {model.practices.length>0&&<details><summary>{t.practices} ({model.practices.length})</summary><ul className={styles.history}>{model.practices.map(p=><li key={p.id}>{p.day} · {p.name}</li>)}</ul></details>}
 {model.independent.length>0&&<details><summary>{t.repeat} ({model.independent.length})</summary><p>{t.unique}: {new Set(model.independent.map(p=>p.exercise)).size}</p><ul className={styles.history}>{model.independent.slice().reverse().map(p=><li key={p.id}>{p.day} · {p.name}{p.minutes!==null?' · '+p.minutes+' '+t.minutes:''}{p.usefulness!==null?' · '+t.usefulness+': '+show(p.usefulness):''}<br/><Link prefetch={false} href={root+'/daybook?program=express-relax#exercise-'+p.coachId}>{t.openPractice}</Link></li>)}</ul></details>}
 {model.goals.length>0&&<details><summary>{t.goal}</summary>{model.goals.map(g=><div key={g.id}><strong>{goals.find(x=>x.id===g.id)?.title||t.goal}</strong><p>{week?t.lifetime:t.progress}: {g.completed}/{g.total}</p><progress value={g.completed} max={g.total}/>{g.ratings.length>0?<><p>{t.initial}: {show(g.ratings[0].value)} · {g.ratings[0].day}</p><p>{t.current}: {show(g.ratings.at(-1).value)} · {g.ratings.at(-1).day}</p></>:<p>{t.other}</p>}<Link href={root+'/my-coaching-plan?goal='+encodeURIComponent(g.id)} prefetch={false}>{t.openGoal}</Link></div>)}</details>}
 {model.achievements.length>0&&<details><summary>{t.actions}</summary><ul>{model.achievements.map(a=><li key={a}>{a==='first-result'?t.first:a==='first-practice'?t.firstPractice:a==='independent'?t.achievement:a==='seven-methods'?t.seven:a==='self-assessed-skill'?t.mastered:a==='goal-step'?t.goalStep:t.five}</li>)}</ul></details>}
 {!weekOffset&&model.recommendation&&<p><strong>{t.next}</strong> · {model.recommendation.kind==='goal'?<Link href={root+'/my-coaching-plan?goal='+encodeURIComponent(model.recommendation.goalId)} prefetch={false}>{t.openGoal}</Link>:<Link href={root+'/my-coaching-plan?tab=reports&expressSession='+encodeURIComponent(model.recommendation.coachId)} prefetch={false}>{t.review}</Link>}</p>}
 {model.complete&&<button type="button" className={styles.action} disabled={writeLocked} onClick={exportPdf}>{course==='all'?t.journalPdf:exportLabels[0]}</button>}{pdfError&&<p role="alert">{exportLabels[1]}</p>}</>}
 </section>
}
