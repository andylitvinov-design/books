'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {PERSONALITY_ASSESSMENT_TITLE,PERSONALITY_MODULES} from '@/lib/app/personality-assessment-v8.mjs'
import {personalityPassport,personalityPlanLatest,personalityPlanDraft,personalityPlanDays} from '@/lib/app/personality-assessment-v8-passport.mjs'
import {discoveryV4Href,discoveryV4SourceQuery} from '@/lib/app/self-discovery-v4-catalog.mjs'
import styles from './self-discovery.module.css'
import passportStyles from './personality-assessment-v8.module.css'
const COPY={
 ru:{subtitle:'Бесплатно · 4 модуля · 16 занятий · 48 заданий',intro:'Выберите интересующую сферу. Каждый модуль можно пройти отдельно и получить собственный паспорт и программу развития.',disclaimer:'Самостоятельное исследование и авторские рефлексии. Материал соотнесён с темами OPD-2 и Bodynamic; это не клиническая диагностика, не Bodymap и не медицинское заключение.',course:'Мои курсы',lesson:'Занятие',open:'Открыть',resume:'Продолжить',done:'Завершено',signin:'Войдите в личный кабинет для приватного сохранения.',loading:'Проверяем сохранённые результаты…',error:'Сохранённые данные пока не подтверждены.',partial:'Частичный паспорт',passport:'Мой паспорт',waiting:'Паспорт появится после сохранения наблюдений. Программа развития — после четырёх занятий этого модуля.',observations:'Мои подтверждённые наблюдения',noObservations:'Пока нет сохранённых открытий.',next:'Мой следующий шаг',tests:'Результаты оригинальных тестов',result:'Открыть результат',unverified:'Результат не подтверждён в текущей истории',professional:'Профессиональные темы для уточнения',source:'Ваше описание реального примера',none:'Материал пока не собран',coverage:'Источники наблюдений, не баллы или оценки личности.',plan:'Моя программа развития',choose:'Выберите одну основную практику',backup:'Запасная практика (по желанию)',noBackup:'Без запасной',save:'Сохранить в Daybook',saving:'Сохраняем…',saved:'Программа сохранена в Daybook',saveError:'Сохранение не подтверждено. Повторите ту же операцию или обновите страницу.',retry:'Обновить',day:'День',free:'Бесплатно',old:'Предыдущая версия курса',archive:'Мои тесты, отчёты и колёса',start:'Начать развитие после модуля',noPlan:'Выберите практику по собственному желанию, а не по баллам. По 1–3 минуты в день; любой шаг можно пропустить.',completeCount:'Завершено занятий',notReady:'Сначала завершите четыре занятия этого модуля.',planConflict:'Сохранённый план требует уточнения. Откройте Daybook.',select:'Выберите практику',main:'Основная практика',savedDate:'Начало программы',professionalNote:'Клинические уровни, причины симптомов, конфликты, характерологические позиции и мышечную отзывчивость уточняет специалист.',legacy:'Ранее сохранённые результаты не изменены.'},
 en:{subtitle:'Free · 4 modules · 16 lessons · 48 activities',intro:'Choose an area that interests you. Complete any module independently to receive its passport and development plan.',disclaimer:'Independent self-observation and original reflections. Topics are mapped to OPD-2 and Bodynamic; this is not a clinical diagnosis, Bodymap or medical assessment.',course:'My courses',lesson:'Lesson',open:'Open',resume:'Continue',done:'Completed',signin:'Sign in to save your results privately.',loading:'Checking saved results…',error:'Saved data could not be confirmed.',partial:'Partial passport',passport:'My passport',waiting:'Your passport opens when observations are saved. The development plan opens after the four lessons in this module.',observations:'My confirmed observations',noObservations:'No saved insights yet.',next:'My next step',tests:'Original questionnaire results',result:'Open result',unverified:'Result not confirmed in the current history',professional:'Professional topics to explore',source:'Your account of a real example',none:'No material yet',coverage:'Observation sources, not scores or personality ratings.',plan:'My development plan',choose:'Choose one primary practice',backup:'Optional backup practice',noBackup:'No backup',save:'Save to Daybook',saving:'Saving…',saved:'Plan saved in Daybook',saveError:'Saving was not confirmed. Retry the same operation or refresh the page.',retry:'Refresh',day:'Day',free:'Free',old:'Previous course version',archive:'My tests, reports and wheels',start:'Start development after the module',noPlan:'Choose a practice you want to explore, not one assigned by a score. 1–3 minutes a day; skip any step.',completeCount:'Lessons completed',notReady:'Complete this module’s four lessons first.',planConflict:'The saved plan needs clarification. Open Daybook.',select:'Choose a practice',main:'Primary practice',savedDate:'Plan starts',professionalNote:'Clinical levels, symptom causes, conflicts, character positions and muscle responsiveness require a specialist.',legacy:'Previously saved results are unchanged.'},
 es:{subtitle:'Gratis · 4 módulos · 16 lecciones · 48 actividades',intro:'Elige un área que te interese. Completa cada módulo por separado para obtener su pasaporte y plan de desarrollo.',disclaimer:'Autoobservación autónoma y reflexiones originales. Temas relacionados con OPD-2 y Bodynamic; no es diagnóstico clínico, Bodymap ni evaluación médica.',course:'Mis cursos',lesson:'Lección',open:'Abrir',resume:'Continuar',done:'Completada',signin:'Inicia sesión para guardar tus resultados en privado.',loading:'Comprobando los resultados guardados…',error:'No se pudieron confirmar los datos guardados.',partial:'Pasaporte parcial',passport:'Mi pasaporte',waiting:'El pasaporte aparece al guardar observaciones. El plan se abre al completar las cuatro lecciones de este módulo.',observations:'Mis observaciones confirmadas',noObservations:'Aún no hay descubrimientos guardados.',next:'Mi próximo paso',tests:'Resultados de cuestionarios originales',result:'Abrir resultado',unverified:'Resultado no confirmado en el historial actual',professional:'Temas profesionales para explorar',source:'Tu relato de un ejemplo real',none:'Aún no hay material',coverage:'Fuentes de observación, no puntuaciones ni valoraciones de personalidad.',plan:'Mi plan de desarrollo',choose:'Elige una práctica principal',backup:'Práctica alternativa opcional',noBackup:'Sin alternativa',save:'Guardar en Daybook',saving:'Guardando…',saved:'Plan guardado en Daybook',saveError:'No se confirmó el guardado. Reintenta la misma operación o actualiza la página.',retry:'Actualizar',day:'Día',free:'Gratis',old:'Versión anterior del curso',archive:'Mis pruebas, informes y ruedas',start:'Empezar el desarrollo tras el módulo',noPlan:'Elige una práctica que quieras explorar, no una asignada por una puntuación. 1–3 minutos al día; puedes omitir cualquier paso.',completeCount:'Lecciones completadas',notReady:'Completa primero las cuatro lecciones del módulo.',planConflict:'El plan guardado necesita aclaración. Abre Daybook.',select:'Elige una práctica',main:'Práctica principal',savedDate:'Inicio del plan',professionalNote:'Los niveles clínicos, causas de síntomas, conflictos, posiciones de carácter y respuesta muscular requieren un especialista.',legacy:'Los resultados guardados anteriormente no cambian.'}
}
const authError=e=>e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'
function DevelopmentPlan({module,entries,accountId,locale,t,onSessionLost}){
 const initial=()=>{try{return {...personalityPlanLatest(entries,module.id),invalid:false}}catch{return {entry:null,plan:null,invalid:true}}}
 const [stored,setStored]=useState(initial),[practiceId,setPracticeId]=useState(()=>initial().plan?.practiceId||''),[backupId,setBackupId]=useState(()=>initial().plan?.backupId||''),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const saver=useRef(null),pending=useRef(null),active=useRef(false),inFlight=useRef(false)
 useEffect(()=>{active.current=true;const instance=createJournalSaver(appFetch,accountId);saver.current=instance;return()=>{active.current=false;instance.discard();saver.current=null}},[accountId])
 async function save(){
  if(!practiceId||!saver.current||inFlight.current||stored.invalid)return
  inFlight.current=true;setBusy(true);setError(false)
  try{
   if(!pending.current){
    const timezone=stored.entry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    const today=localJournalDay(new Date().toISOString(),timezone)
    const plan={version:8,moduleId:module.id,locale,practiceId,backupId:backupId&&backupId!==practiceId?backupId:null,startDay:today}
    const draft=personalityPlanDraft({plan,entry:stored.entry,id:stored.entry?.id||crypto.randomUUID(),timezone,localDay:stored.entry?.localDay||today})
    pending.current={plan,draft}
   }
   const op=pending.current,entry=await saver.current.save(op.draft)
   if(!active.current)return
   setStored({entry,plan:op.plan,invalid:false});pending.current=null
  }catch(e){if(active.current){if(authError(e))onSessionLost();else setError(true)}}
  finally{inFlight.current=false;if(active.current)setBusy(false)}
 }
 if(stored.invalid)return <p role="alert">{t.planConflict}</p>
 return <div className={passportStyles.development}>
  <h3>{t.plan}</h3><p>{t.noPlan}</p>
  <label>{t.choose}<select value={practiceId} disabled={busy||Boolean(pending.current)} onChange={e=>{setPracticeId(e.target.value);if(backupId===e.target.value)setBackupId('')}}><option value="">{t.select}</option>{module.practices.map(p=><option key={p.id} value={p.id}>{p.title[locale]}</option>)}</select></label>
  <label>{t.backup}<select value={backupId} disabled={busy||Boolean(pending.current)} onChange={e=>setBackupId(e.target.value)}><option value="">{t.noBackup}</option>{module.practices.filter(p=>p.id!==practiceId).map(p=><option key={p.id} value={p.id}>{p.title[locale]}</option>)}</select></label>
  {practiceId&&<p>{module.practices.find(p=>p.id===practiceId)?.action[locale]}</p>}
  <button type="button" className={styles.action} disabled={busy||!practiceId} onClick={()=>void save()}>{busy?t.saving:t.save}</button>
  {error&&<p role="alert">{t.saveError}</p>}
  {stored.plan&&<><p role="status">{t.saved} · {t.savedDate}: {stored.plan.startDay}</p><ol className={passportStyles.days}>{personalityPlanDays(stored.plan).map(d=><li key={d.day}><strong>{t.day} {d.day} · {d.date}</strong><span>{d.title}</span><small>{d.practice}: {d.action}</small></li>)}</ol></>}
 </div>
}
function Passport({report,entries,accountId,locale,t,onSessionLost}){
 const {module}=report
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
   {report.aspects.map(a=><div key={a.id} className={passportStyles.aspect}><strong>{a.label[locale]}</strong>{a.sources.length?<ul className={passportStyles.observations}>{a.sources.map(s=><li key={s.lessonId+':'+s.field}><small>{t.lesson} {s.number} · {t.source}</small><p lang={s.locale}><strong>{s.prompt}</strong><br/>{s.answer}</p></li>)}</ul>:<small>{t.none}</small>}</div>)}
   <p>{t.professionalNote}</p>
  </details>
  {report.complete&&accountId?<DevelopmentPlan key={accountId+':'+module.id} module={module} entries={entries} accountId={accountId} locale={locale} t={t} onSessionLost={onSessionLost}/>:<p>{t.notReady}</p>}
 </section>
}
export default function PersonalityAssessmentV8Overview({locale,accountId,phase,selectedSession,signIn,onSessionLost,results=[]}){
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
  {phase==='guest'&&<section className={styles.panel}><p>{t.signin}</p>{signIn}</section>}
  {(phase==='loading'||accountId&&!entries&&!failed)&&<p className={passportStyles.status} role="status">{t.loading}</p>}
  {(phase==='error'||failed)&&<section className={styles.panel}><p role="alert">{t.error}</p>{accountId&&<button type="button" className={styles.action} onClick={()=>setRetry(n=>n+1)}>{t.retry}</button>}</section>}
  {reports.map(report=><section key={report.module.id} className={styles.panel} data-personality-module={report.module.id}>
   <header className={passportStyles.moduleHeader}><span>0{report.module.id}</span><div><h2>{report.module.title[lang]}</h2><p>{report.module.functions[lang]}</p><small>{entries?report.finished+'/4 · '+t.completeCount:'4 · '+t.lesson}</small></div></header>
   <ul className={styles.catalog}>{report.lessons.map(x=><li key={x.row.id}><div><strong>{t.lesson} {x.row.number}. {x.row.title[lang]}</strong><small>{x.row.stages.map(s=>s.title[lang]).join(' · ')}</small>{entries&&x.status==='finished'&&<small>✓ {t.done}</small>}</div><Link href={discoveryV4Href(lang,x.row.id)} prefetch={false}>{x.status==='draft'?t.resume:t.open} →</Link></li>)}</ul>
   {accountId&&entries&&report.hasMaterial?<Passport report={report} entries={entries} accountId={accountId} locale={lang} t={t} onSessionLost={onSessionLost}/>:<div className={passportStyles.passport} id={'passport-'+report.module.id}><h3>{report.module.passport[lang]}</h3><p>{t.waiting}</p></div>}
  </section>)}
  <section className={styles.panel}><p>{t.disclaimer}</p><p>{t.legacy}</p><Link className={styles.action} href={'/'+lang+'/app/daybook/self-discovery?version=6'} prefetch={false}>{t.old}</Link><Link className={styles.action} href={'/'+lang+'/app/daybook/self-discovery?theme=integration&view=results#my-discovery-reports'} prefetch={false}>{t.archive}</Link></section>
 </main>
}
