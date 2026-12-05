'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {PERSONALITY_ASSESSMENT_TITLE,PERSONALITY_MODULES} from '@/lib/app/personality-assessment-v8.mjs'
import {personalityPassport,personalityPlanLatest,personalityPlanDraft,personalityPlanDays,personalityPlanWithDay} from '@/lib/app/personality-assessment-v8-passport.mjs'
import {discoveryV4Href,discoveryV4SourceQuery} from '@/lib/app/self-discovery-v4-catalog.mjs'
import styles from './self-discovery.module.css'
import passportStyles from './personality-assessment-v8.module.css'
const COPY={
 ru:{subtitle:'Бесплатно · 4 модуля · 16 занятий · 48 заданий',intro:'Выберите интересующую сферу. Каждый модуль можно пройти отдельно и получить собственный паспорт и программу развития.',disclaimer:'Самостоятельное исследование и авторские рефлексии. Материал соотнесён с темами OPD-2 и Bodynamic; это не клиническая диагностика, не Bodymap и не медицинское заключение.',course:'Мои курсы',lesson:'Занятие',open:'Открыть',resume:'Продолжить',done:'Завершено',signin:'Войдите в личный кабинет для приватного сохранения.',loading:'Проверяем сохранённые результаты…',error:'Сохранённые данные пока не подтверждены.',partial:'Частичный паспорт',passport:'Мой паспорт',waiting:'Паспорт появится после сохранения наблюдений. Программа развития — после четырёх занятий этого модуля.',observations:'Мои подтверждённые наблюдения',noObservations:'Пока нет сохранённых открытий.',next:'Мой следующий шаг',tests:'Результаты оригинальных тестов',result:'Открыть результат',unverified:'Результат не подтверждён в текущей истории',professional:'Профессиональные темы для уточнения',source:'Ваше описание реального примера',none:'Материал пока не собран',coverage:'Источники наблюдений, не баллы или оценки личности.',plan:'Моя программа развития',choose:'Выберите одну основную практику',backup:'Запасная практика (по желанию)',noBackup:'Без запасной',save:'Сохранить в Daybook',saving:'Сохраняем…',saved:'Программа сохранена в Daybook',saveError:'Сохранение не подтверждено. Повторите ту же операцию или обновите страницу.',retry:'Обновить',day:'День',free:'Бесплатно',old:'Предыдущая версия курса',archive:'Мои тесты, отчёты и колёса',start:'Начать развитие после модуля',noPlan:'Выберите практику по собственному желанию, а не по баллам. По 1–3 минуты в день; любой шаг можно пропустить.',completeCount:'Завершено занятий',notReady:'Сначала завершите четыре занятия этого модуля.',planConflict:'Сохранённый план требует уточнения. Откройте Daybook.',select:'Выберите практику',main:'Основная практика',savedDate:'Начало программы',professionalNote:'Клинические уровни, причины симптомов, конфликты, характерологические позиции и мышечную отзывчивость уточняет специалист.',legacy:'Ранее сохранённые результаты не изменены.'},
 en:{subtitle:'Free · 4 modules · 16 lessons · 48 activities',intro:'Choose an area that interests you. Complete any module independently to receive its passport and development plan.',disclaimer:'Independent self-observation and original reflections. Topics are mapped to OPD-2 and Bodynamic; this is not a clinical diagnosis, Bodymap or medical assessment.',course:'My courses',lesson:'Lesson',open:'Open',resume:'Continue',done:'Completed',signin:'Sign in to save your results privately.',loading:'Checking saved results…',error:'Saved data could not be confirmed.',partial:'Partial passport',passport:'My passport',waiting:'Your passport opens when observations are saved. The development plan opens after the four lessons in this module.',observations:'My confirmed observations',noObservations:'No saved insights yet.',next:'My next step',tests:'Original questionnaire results',result:'Open result',unverified:'Result not confirmed in the current history',professional:'Professional topics to explore',source:'Your account of a real example',none:'No material yet',coverage:'Observation sources, not scores or personality ratings.',plan:'My development plan',choose:'Choose one primary practice',backup:'Optional backup practice',noBackup:'No backup',save:'Save to Daybook',saving:'Saving…',saved:'Plan saved in Daybook',saveError:'Saving was not confirmed. Retry the same operation or refresh the page.',retry:'Refresh',day:'Day',free:'Free',old:'Previous course version',archive:'My tests, reports and wheels',start:'Start development after the module',noPlan:'Choose a practice you want to explore, not one assigned by a score. 1–3 minutes a day; skip any step.',completeCount:'Lessons completed',notReady:'Complete this module’s four lessons first.',planConflict:'The saved plan needs clarification. Open Daybook.',select:'Choose a practice',main:'Primary practice',savedDate:'Plan starts',professionalNote:'Clinical levels, symptom causes, conflicts, character positions and muscle responsiveness require a specialist.',legacy:'Previously saved results are unchanged.'},
 es:{subtitle:'Gratis · 4 módulos · 16 lecciones · 48 actividades',intro:'Elige un área que te interese. Completa cada módulo por separado para obtener su pasaporte y plan de desarrollo.',disclaimer:'Autoobservación autónoma y reflexiones originales. Temas relacionados con OPD-2 y Bodynamic; no es diagnóstico clínico, Bodymap ni evaluación médica.',course:'Mis cursos',lesson:'Lección',open:'Abrir',resume:'Continuar',done:'Completada',signin:'Inicia sesión para guardar tus resultados en privado.',loading:'Comprobando los resultados guardados…',error:'No se pudieron confirmar los datos guardados.',partial:'Pasaporte parcial',passport:'Mi pasaporte',waiting:'El pasaporte aparece al guardar observaciones. El plan se abre al completar las cuatro lecciones de este módulo.',observations:'Mis observaciones confirmadas',noObservations:'Aún no hay descubrimientos guardados.',next:'Mi próximo paso',tests:'Resultados de cuestionarios originales',result:'Abrir resultado',unverified:'Resultado no confirmado en el historial actual',professional:'Temas profesionales para explorar',source:'Tu relato de un ejemplo real',none:'Aún no hay material',coverage:'Fuentes de observación, no puntuaciones ni valoraciones de personalidad.',plan:'Mi plan de desarrollo',choose:'Elige una práctica principal',backup:'Práctica alternativa opcional',noBackup:'Sin alternativa',save:'Guardar en Daybook',saving:'Guardando…',saved:'Plan guardado en Daybook',saveError:'No se confirmó el guardado. Reintenta la misma operación o actualiza la página.',retry:'Actualizar',day:'Día',free:'Gratis',old:'Versión anterior del curso',archive:'Mis pruebas, informes y ruedas',start:'Empezar el desarrollo tras el módulo',noPlan:'Elige una práctica que quieras explorar, no una asignada por una puntuación. 1–3 minutos al día; puedes omitir cualquier paso.',completeCount:'Lecciones completadas',notReady:'Completa primero las cuatro lecciones del módulo.',planConflict:'El plan guardado necesita aclaración. Abre Daybook.',select:'Elige una práctica',main:'Práctica principal',savedDate:'Inicio del plan',professionalNote:'Los niveles clínicos, causas de síntomas, conflictos, posiciones de carácter y respuesta muscular requieren un especialista.',legacy:'Los resultados guardados anteriormente no cambian.'}
}
const EXTRA={
 ru:{criterion:'Мой критерий развития (необязательно)',criterionPlaceholder:'Что я хочу замечать или делать иначе?',practiceSource:'Ваше наблюдение после практики',intentionSource:'Ваше намерение, не выполненное действие',specialist:'Не оценивается курсом; добровольное уточнение у специалиста',structures:'Структуры развития Bodynamic',ego:'Функции Я Bodynamic',axes:'Другие темы OPD-2',structural:'Структурные функции OPD-2',record:'Отметка за день',notRecorded:'Не отмечено',tried:'Попробовал(а)',skipped:'Пропустил(а)',dayNote:'Моё наблюдение (необязательно)',saveDay:'Сохранить отметку',retrySave:'Повторить сохранение',recorded:'Практики отмечены',newPlan:'Сохранить новый план',keepPlan:'План уже сохранён',history:'При изменении выбора создаётся новый план; предыдущий остаётся в Daybook.',unknown:'Запись занятия требует проверки',notice:'Паспорт отражает только ваши ответы. Наличие материала не означает оценку способности или клинического уровня.'},
 en:{criterion:'My development criterion (optional)',criterionPlaceholder:'What would I like to notice or do differently?',practiceSource:'Your observation after trying a practice',intentionSource:'Your intention, not a completed action',specialist:'Not assessed by this course; optional specialist exploration',structures:'Bodynamic developmental themes',ego:'Bodynamic ego functions',axes:'Other OPD-2 themes',structural:'OPD-2 structural functions',record:'Daily record',notRecorded:'Not recorded',tried:'Tried',skipped:'Skipped',dayNote:'My observation (optional)',saveDay:'Save daily record',retrySave:'Retry save',recorded:'Practices recorded',newPlan:'Save new plan',keepPlan:'Plan already saved',history:'Changing the choice creates a new plan; the previous one remains in Daybook.',unknown:'The saved lesson needs checking',notice:'The passport reflects only your answers. Available material is not a rating of ability or clinical level.'},
 es:{criterion:'Mi criterio de desarrollo (opcional)',criterionPlaceholder:'¿Qué quiero notar o hacer de otra manera?',practiceSource:'Tu observación después de probar una práctica',intentionSource:'Tu intención, no una acción realizada',specialist:'No se evalúa en este curso; exploración opcional con especialista',structures:'Temas del desarrollo Bodynamic',ego:'Funciones del yo Bodynamic',axes:'Otros temas OPD-2',structural:'Funciones estructurales OPD-2',record:'Registro del día',notRecorded:'Sin registrar',tried:'Probada',skipped:'Omitida',dayNote:'Mi observación (opcional)',saveDay:'Guardar registro',retrySave:'Reintentar guardado',recorded:'Prácticas registradas',newPlan:'Guardar nuevo plan',keepPlan:'Plan ya guardado',history:'Cambiar la elección crea un nuevo plan; el anterior permanece en Daybook.',unknown:'Hay que comprobar la lección guardada',notice:'El pasaporte refleja solo tus respuestas. El material disponible no es una valoración de capacidad ni de nivel clínico.'}
}
const authError=e=>e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'
function DevelopmentDay({day,t,x,disabled,onSave}){
 const [status,setStatus]=useState(day.status),[note,setNote]=useState(day.note)
 const changed=status!==day.status||(status!=='not-recorded'&&note.trim()!==day.note)
 return <li>
  <strong>{t.day} {day.day} · {day.date}</strong><span>{day.title}</span><small>{day.practice}: {day.action}</small>
  <small>{day.status==='tried'?x.tried:day.status==='skipped'?x.skipped:x.notRecorded}</small>
  <details><summary>{x.record}</summary>
   <label>{x.record}<select value={status} disabled={disabled} onChange={e=>setStatus(e.target.value)}><option value="not-recorded">{x.notRecorded}</option><option value="tried">{x.tried}</option><option value="skipped">{x.skipped}</option></select></label>
   {status!=='not-recorded'&&<label>{x.dayNote}<textarea rows={2} maxLength={350} value={note} disabled={disabled} onChange={e=>setNote(e.target.value)}/></label>}
   <button className={styles.action} type="button" disabled={disabled||!changed} onClick={()=>onSave(day.day,status,status==='not-recorded'?'':note)}>{x.saveDay}</button>
  </details>
 </li>
}
function DevelopmentPlan({module,entries,accountId,locale,t,onSessionLost}){
 const x=EXTRA[locale]
 const initial=()=>{try{return {...personalityPlanLatest(entries,module.id),invalid:false}}catch{return {entry:null,plan:null,invalid:true}}}
 const [stored,setStored]=useState(initial),[practiceId,setPracticeId]=useState(()=>initial().plan?.practiceId||''),[backupId,setBackupId]=useState(()=>initial().plan?.backupId||''),[criterion,setCriterion]=useState(()=>initial().plan?.criterion||''),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const saver=useRef(null),pending=useRef(null),active=useRef(null),inFlight=useRef(false)
 useEffect(()=>{const token={},instance=createJournalSaver(appFetch,accountId);active.current=token;saver.current=instance;pending.current=null;inFlight.current=false;return()=>{active.current=null;instance.discard();saver.current=null}},[accountId])
 const unchanged=Boolean(stored.plan&&practiceId===stored.plan.practiceId&&(backupId||null)===stored.plan.backupId&&criterion.trim()===(stored.plan.criterion||''))
 async function persist(plan,existing=null){
  if(!saver.current||inFlight.current||stored.invalid)return
  const token=active.current;inFlight.current=true;setBusy(true);setError(false)
  try{
   if(!pending.current){
    if(!plan)return
    const timezone=existing?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    const today=localJournalDay(new Date().toISOString(),timezone)
    const draft=personalityPlanDraft({plan,entry:existing,id:existing?.id||crypto.randomUUID(),timezone,localDay:existing?.localDay||today})
    pending.current={plan,draft}
   }
   const op=pending.current,entry=await saver.current.save(op.draft)
   if(active.current!==token)return
   setStored({entry,plan:op.plan,invalid:false});pending.current=null
  }catch(e){if(active.current===token){if(authError(e))onSessionLost();else setError(true)}}
  finally{if(active.current===token){inFlight.current=false;setBusy(false)}}
 }
 function saveSelection(){
  if(!practiceId||unchanged||error||busy)return
  const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
  const today=localJournalDay(new Date().toISOString(),timezone)
  // A changed program starts a new record; do not replace previous daily observations.
  void persist({version:8,moduleId:module.id,locale,practiceId,backupId:backupId&&backupId!==practiceId?backupId:null,startDay:today,criterion:criterion.trim(),dayEntries:{}})
 }
 function saveDay(day,status,note){
  if(!stored.plan||!stored.entry||error||busy)return
  void persist(personalityPlanWithDay(stored.plan,day,status,note),stored.entry)
 }
 if(stored.invalid)return <p role="alert">{t.planConflict}</p>
 const days=stored.plan?personalityPlanDays(stored.plan):[]
 return <div className={passportStyles.development}>
  <h3>{t.plan}</h3><p>{t.noPlan}</p>
  <label>{t.choose}<select value={practiceId} disabled={busy||error} onChange={e=>{setPracticeId(e.target.value);if(backupId===e.target.value)setBackupId('')}}><option value="">{t.select}</option>{module.practices.map(p=><option key={p.id} value={p.id}>{p.title[locale]}</option>)}</select></label>
  <label>{t.backup}<select value={backupId} disabled={busy||error} onChange={e=>setBackupId(e.target.value)}><option value="">{t.noBackup}</option>{module.practices.filter(p=>p.id!==practiceId).map(p=><option key={p.id} value={p.id}>{p.title[locale]}</option>)}</select></label>
  <label>{x.criterion}<textarea rows={2} maxLength={200} value={criterion} placeholder={x.criterionPlaceholder} disabled={busy||error} onChange={e=>setCriterion(e.target.value)}/></label>
  {practiceId&&<p>{module.practices.find(p=>p.id===practiceId)?.action[locale]}</p>}
  {stored.plan&&!unchanged&&<p>{x.history}</p>}
  <button type="button" className={styles.action} disabled={busy||error||!practiceId||unchanged} onClick={saveSelection}>{busy?t.saving:unchanged?x.keepPlan:stored.plan?x.newPlan:t.save}</button>
  {error&&<div role="alert"><p>{t.saveError}</p><button className={styles.action} type="button" disabled={busy} onClick={()=>void persist(null)}>{x.retrySave}</button></div>}
  {stored.plan&&<><p role="status">{t.saved} · {t.savedDate}: {stored.plan.startDay}</p><p>{x.recorded}: {days.filter(d=>d.status==='tried').length}/7</p><ol className={passportStyles.days}>{days.map(d=><DevelopmentDay key={stored.entry.id+':'+d.day} day={d} t={t} x={x} disabled={busy||error} onSave={saveDay}/>)}</ol></>}
 </div>
}
function TopicEvidence({topic,locale,t,x}){
 return <div className={passportStyles.aspect}><strong>{topic.label[locale]}</strong>
  {topic.status==='specialist-only'?<small>{x.specialist}</small>:topic.sources.length?<ul className={passportStyles.observations}>{topic.sources.map(s=><li key={s.lessonId+':'+s.field}><small>{t.lesson} {s.number} · {s.sourceType==='self-reported-practice'?x.practiceSource:s.sourceType==='self-reported-intention'?x.intentionSource:t.source}</small><p lang={s.locale}><strong>{s.prompt}</strong><br/>{s.answer}</p></li>)}</ul>:<small>{t.none}</small>}
 </div>
}
function Passport({report,entries,accountId,locale,t,onSessionLost}){
 const {module}=report,x=EXTRA[locale]
 const insights=report.lessons.filter(x=>x.state?.finished&&(x.state.insight.observation||x.state.insight.action))
 const tested=report.lessons.filter(x=>x.state?.test)
 return <section className={passportStyles.passport} id={'passport-'+module.id} aria-labelledby={'passport-title-'+module.id}>
  <h3 id={'passport-title-'+module.id}>{module.passport[locale]}</h3>
  <p>{report.complete?t.passport:t.partial} · {report.finished}/4 {t.completeCount}</p>
  <strong>{t.observations}</strong>
  {insights.length?<ul className={passportStyles.observations}>{insights.map(x=><li key={x.row.id}><strong>{x.row.title[locale]}</strong>{x.state.insight.observation&&<p lang={x.state.locale}>{x.state.insight.observation}</p>}{x.state.insight.action&&<small lang={x.state.locale}>{t.next}: {x.state.insight.action}</small>}</li>)}</ul>:<p>{t.noObservations}</p>}
  {tested.length>0&&<div><strong>{t.tests}</strong><ul className={passportStyles.observations}>{tested.map(x=><li key={x.row.id}><span>{x.row.stages[2].title[locale]}</span>{x.result?<Link href={'/'+(x.state.locale==='es'?'en':x.state.locale)+'/app/results/'+encodeURIComponent(x.result.id)+'?'+discoveryV4SourceQuery(x.row.id,x.state.locale)} prefetch={false}>{t.result}</Link>:<small>{t.unverified}</small>}</li>)}</ul></div>}
  <details className={passportStyles.details}><summary>{t.professional}</summary>
   <p>{module.functions[locale]} · {module.bodynamic[locale]}</p><p>{module.axisFocus[locale]}</p><p>{t.coverage}</p>
   <p>{x.notice}</p>
   <h4>{x.structural}</h4>{report.aspects.map(topic=><TopicEvidence key={topic.id} topic={topic} locale={locale} t={t} x={x}/>)}
   {[['development',x.structures],['ego',x.ego],['opd',x.axes]].map(([kind,label])=><div key={kind}><h4>{label}</h4>{report.topics.filter(topic=>topic.kind===kind).map(topic=><TopicEvidence key={topic.id} topic={topic} locale={locale} t={t} x={x}/>)}</div>)}
   <p>{t.professionalNote}</p>
  </details>
  {report.complete&&accountId?<DevelopmentPlan key={accountId+':'+module.id} module={module} entries={entries} accountId={accountId} locale={locale} t={t} onSessionLost={onSessionLost}/>:<p>{t.notReady}</p>}
 </section>
}
export default function PersonalityAssessmentV8Overview({locale,accountId,phase,signIn,onSessionLost,results=[]}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [entries,setEntries]=useState(null),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0)
 useEffect(()=>{
  let live=true;setEntries(null);setFailed(false)
  if(!accountId)return()=>{live=false}
  collectJournalExport(appFetch,accountId,()=>live).then(data=>{if(live)setEntries(data.entries)}).catch(e=>{if(live){if(authError(e))onSessionLost();else setFailed(true)}})
  return()=>{live=false}
 },[accountId,onSessionLost,retry])
 const reports=PERSONALITY_MODULES.map(m=>personalityPassport(m.id,entries||[],results,verifiedHistoryResult))
 return <main className={styles.page} data-personality-assessment-v8>
  <div className={styles.mast}><Link href={'/'+lang+'/my-page#my-courses'} prefetch={false}>‹ {t.course}</Link></div>
  <header className={styles.hero}><h1>{PERSONALITY_ASSESSMENT_TITLE[lang]}</h1><p>{t.subtitle}</p><p>{t.intro}</p></header>
  {lang==='ru'&&<section className={styles.panel}><h2>Моё самочувствие</h2><p>Первое практическое занятие: настроение, тревога, благополучие и личная карта результатов.</p><Link className={styles.action} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>Открыть занятие 1 →</Link></section>}
  {phase==='guest'&&<section className={styles.panel}><p>{t.signin}</p>{signIn}</section>}
  {(phase==='loading'||accountId&&!entries&&!failed)&&<p className={passportStyles.status} role="status">{t.loading}</p>}
  {(phase==='error'||failed)&&<section className={styles.panel}><p role="alert">{t.error}</p>{accountId&&<button type="button" className={styles.action} onClick={()=>setRetry(n=>n+1)}>{t.retry}</button>}</section>}
  {reports.map(report=><section key={report.module.id} className={styles.panel} data-personality-module={report.module.id}>
   <header className={passportStyles.moduleHeader}><span>0{report.module.id}</span><div><h2>{report.module.title[lang]}</h2><p>{report.module.functions[lang]}</p><small>{entries?report.finished+'/4 · '+t.completeCount:'4 · '+t.lesson}</small></div></header>
   <ul className={styles.catalog}>{report.lessons.map(x=><li key={x.row.id}><div><strong>{t.lesson} {x.row.number}. {x.row.title[lang]}</strong><small>{x.row.stages.map(s=>s.title[lang]).join(' · ')}</small>{entries&&x.status==='finished'&&<small>✓ {t.done}</small>}{entries&&x.status==='unknown'&&<small role="alert">{EXTRA[lang].unknown}</small>}</div><Link href={discoveryV4Href(lang,x.row.id)} prefetch={false}>{x.status==='draft'?t.resume:t.open} →</Link></li>)}</ul>
   {accountId&&entries&&report.hasMaterial?<Passport report={report} entries={entries} accountId={accountId} locale={lang} t={t} onSessionLost={onSessionLost}/>:<div className={passportStyles.passport} id={'passport-'+report.module.id}><h3>{report.module.passport[lang]}</h3><p>{t.waiting}</p></div>}
  </section>)}
  <section className={styles.panel}><p>{t.disclaimer}</p><p>{t.legacy}</p><Link className={styles.action} href={'/'+lang+'/app/daybook/self-discovery?version=6'} prefetch={false}>{t.old}</Link><Link className={styles.action} href={'/'+lang+'/app/daybook/self-discovery?theme=integration&view=results#my-discovery-reports'} prefetch={false}>{t.archive}</Link></section>
 </main>
}
