'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {buildExplorerEntries} from '@/lib/assessments/test-explorer'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {discoveryV4FullSession} from '@/lib/app/self-discovery-v4.mjs'
import {PERSONALITY_ASSESSMENT_V8} from '@/lib/app/personality-assessment-v8.mjs'
import {SELF_DISCOVERY_V4_CATALOG,discoveryV4Href,discoveryV4SourceQuery} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {v4Steps,v4Initial,v4Latest,v4Draft,v4Progress,v4Eligible,v4Result,v4Choose,v4Move,v4Applicable,v4Label} from '@/lib/app/self-discovery-v4-progress.mjs'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import DiscoveryWelcome from './discovery-welcome'
import AssessmentVoice from './assessment-voice'
import useDiscoveryVoiceMode from './use-discovery-voice-mode'
import DiscoveryExerciseInput from './discovery-exercise-input'
import styles from './discovery-golden-frame.module.css'
const COPY={
 ru:{lesson:'Занятие',exercise:'Упражнение',question:'Вопрос',next:'Далее',back:'Назад',skip:'Пропустить',exit:'Сохранить и выйти',loading:'Открываем личный прогресс…',error:'Сохранение или загрузка не подтверждены.',retry:'Повторить',reload:'Открыть сохранённую версию',note:'Саморефлексия, не диагноз. Любой вопрос можно пропустить. Не нужно вспоминать травматический опыт или указывать чужие имена.',pick:'Выберите до',text:'Ваш ответ (необязательно)',test:'Выберите способ исследования',original:'Оригинальные вопросы, язык и подсчёт баллов сохраняются.',reflection:'Продолжить без теста — авторская рефлексия',resume:'Продолжить опросник',different:'Инструменты исследуют разные аспекты; результаты не заменяют друг друга.',lang:'Язык',minute:'мин',finished:'Занятие завершено',review:'Мои наблюдения',finish:'Сохранить и завершить занятие',summary:'Подтвердите завершение',result:'Открыть сохранённый результат теста',unverified:'Результат теста пока не подтверждён.',saved:'Сохранено в личном кабинете',answers:'Ответы',skipped:'Пропущено / не исследовано',nextLesson:'Следующее занятие',course:'К занятиям',autosave:'При переходе сохраняются ответ и позиция.',sameLanguage:'Продолжаем на языке сохранённого занятия.'},
 en:{lesson:'Lesson',exercise:'Exercise',question:'Question',next:'Next',back:'Back',skip:'Skip',exit:'Save & exit',loading:'Reading private progress…',error:'Saving or loading could not be confirmed.',retry:'Retry',reload:'Open saved version',note:'Self-reflection, not diagnosis. Skip any question. You do not need to recall trauma or name other people.',pick:'Choose up to',text:'Your answer (optional)',test:'Choose how to explore',original:'Original questions, language and scoring are preserved.',reflection:'Continue without a test — personal reflection',resume:'Continue questionnaire',different:'These instruments measure different aspects; results are not interchangeable.',lang:'Language',minute:'min',finished:'Lesson completed',review:'My observations',finish:'Save & complete lesson',summary:'Confirm completion',result:'Open saved assessment result',unverified:'The test result has not been confirmed.',saved:'Saved in your private account',answers:'Answers',skipped:'Skipped / not explored',nextLesson:'Next lesson',course:'Back to lessons',autosave:'Moving on saves your answer and position.',sameLanguage:'Continuing in the saved lesson language.'},
 es:{lesson:'Lección',exercise:'Ejercicio',question:'Pregunta',next:'Continuar',back:'Atrás',skip:'Omitir',exit:'Guardar y salir',loading:'Leyendo el progreso privado…',error:'No se confirmó el guardado o la carga.',retry:'Reintentar',reload:'Abrir versión guardada',note:'Autorreflexión, no diagnóstico. Puedes omitir cualquier pregunta. No necesitas recordar traumas ni nombrar a otras personas.',pick:'Elige hasta',text:'Tu respuesta (opcional)',test:'Elige cómo explorar',original:'Se conservan las preguntas, el idioma y la puntuación originales.',reflection:'Continuar sin prueba — reflexión personal',resume:'Continuar cuestionario',different:'Los instrumentos miden aspectos distintos; los resultados no son intercambiables.',lang:'Idioma',minute:'min',finished:'Lección completada',review:'Mis observaciones',finish:'Guardar y completar la lección',summary:'Confirmar finalización',result:'Abrir resultado guardado',unverified:'El resultado aún no está confirmado.',saved:'Guardado en tu cuenta privada',answers:'Respuestas',skipped:'Omitido / sin explorar',nextLesson:'Siguiente lección',course:'Volver a las lecciones',autosave:'Al continuar se guardan la respuesta y la posición.',sameLanguage:'Continuamos en el idioma de la lección guardada.'}
}
const INSIGHT={ru:{intro:'Обращение коуча',title:'Моё открытие',observation:'Что вы заметили о себе?',action:'Какой небольшой следующий шаг вы выбираете?',unavailable:'Оригинальный тест сейчас недоступен на подходящем языке. Можно сохранить отдельное наблюдение без балла.',test:'Оригинальный авторский опросник',language:'Вопросы на английском; продолжайте только если этот язык вам понятен.',notApplicable:'Этот вопрос не относится к вашему предыдущему выбору.',optional:'Необязательно',finish:'Подтвердить и сохранить',complete:'Занятие сохранено',answered:'Заполнено',notMeasured:'Не измерено — отдельная рефлексия'},en:{intro:'Coach introduction',title:'My Insight',observation:'What did you notice about yourself?',action:'What small next step do you choose?',unavailable:'The original test is not currently available in a suitable language. You can save a separate observation without a score.',test:'Original self-reflection questionnaire',language:'The questionnaire is in English. Continue only if you understand it.',notApplicable:'This question does not apply to your previous choice.',optional:'Optional',finish:'Confirm and save',complete:'Lesson saved',answered:'Answered',notMeasured:'Not measured — separate reflection'},es:{intro:'Introducción del coach',title:'Mi descubrimiento',observation:'¿Qué notaste sobre ti?',action:'¿Qué pequeño paso eliges ahora?',unavailable:'La prueba original no está disponible en un idioma adecuado. Puedes guardar una observación sin puntuación.',test:'Cuestionario original de reflexión',language:'El cuestionario está en inglés. Continúa solo si lo entiendes.',notApplicable:'Esta pregunta no corresponde a tu elección anterior.',optional:'Opcional',finish:'Confirmar y guardar',complete:'Lección guardada',answered:'Respondido',notMeasured:'Sin medir — reflexión independiente'}}
const isAuth=e=>e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'
const coursePath=lang=>'/'+lang+'/app/daybook/self-discovery'
const runRoot=lang=>'/'+(lang==='es'?'en':lang)+'/app'
export default function SelfDiscoveryV4Practice({accountId,locale,sessionId,results,runs,onSessionLost}){
 const row=discoveryV4FullSession(sessionId),steps=v4Steps(row)
 const [record,setRecord]=useState(null),[entry,setEntry]=useState(null),[phase,setPhase]=useState('loading'),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0),[input,setInput]=useState(null)
 const [insight,setInsight]=useState({observation:'',action:''})
 const [welcomed,setWelcomed]=useState(false)
 const [voiceMode,setVoiceMode]=useDiscoveryVoiceMode(row.id)
 const saver=useRef(null),pending=useRef(null),launchPending=useRef(null),active=useRef(null),inFlight=useRef(false)
 const lang=record?.locale||locale,t=COPY[lang]||COPY.en,step=record&&steps[record.cursor]
 const result=v4Result(record,results,verifiedHistoryResult)
 const x=INSIGHT[lang]||INSIGHT.en
 const options=step?.kind==='test'?v4Eligible(row,buildExplorerEntries({locale:lang,audience:'account'}),lang):[]
 const progress=record?v4Progress(row,record):{completed:[],answered:0}
 const overviewHref=coursePath(locale)+(row.curriculumVersion===8?'':'?version=6')
 const goCourse=()=>window.location.assign(overviewHref)
 useEffect(()=>{
  const token={},instance=createJournalSaver(appFetch,accountId);active.current=token;saver.current=instance;pending.current=null;launchPending.current=null;inFlight.current=false
  setPhase('loading');setRecord(null);setEntry(null);setInput(null);setFailed(false);setBusy(false)
  collectJournalExport(appFetch,accountId,()=>active.current===token).then(data=>{
   if(active.current!==token)return
   const restored=v4Latest(data.entries,row),saved=restored.state||v4Initial(row,locale)
   setRecord(saved);setEntry(restored.entry);setInput(saved.answers[steps[saved.cursor]?.id]??null);setInsight(saved.insight);setPhase('ready')
  }).catch(e=>{if(active.current===token){if(isAuth(e))onSessionLost();else setPhase('error')}})
  return()=>{active.current=null;instance.discard();saver.current=null}
 // row and step definitions are immutable for a keyed session.
 },[accountId,row,locale,retry,onSessionLost])
 async function persist(next,exit=false){
  if(!pending.current){
   const timezone=entry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
   pending.current={next,exit,draft:v4Draft({row,state:next,entry,id:entry?.id||crypto.randomUUID(),timezone,localDay:entry?.localDay||localJournalDay(new Date().toISOString(),timezone)})}
  }
  const op=pending.current,saved=await saver.current.save(op.draft)
  pending.current=null
  return {saved,next:op.next,exit:op.exit}
 }
 function apply(outcome){setEntry(outcome.saved);setRecord(outcome.next);setInput(outcome.next.answers[steps[outcome.next.cursor]?.id]??null);setInsight(outcome.next.insight)}
 async function transition(next,exit=false){
  if(inFlight.current||phase!=='ready'||!saver.current)return
  const token=active.current;inFlight.current=true;setBusy(true);setFailed(false)
  try{const outcome=await persist(next,exit);if(active.current!==token)return;apply(outcome);if(outcome.exit)goCourse()}
  catch(e){if(active.current===token){if(isAuth(e))onSessionLost();else setFailed(true)}}
  finally{if(active.current===token){inFlight.current=false;setBusy(false)}}
 }
 const answer=input===null||Array.isArray(input)&&!input.length||typeof input==='string'&&!input.trim()?null:typeof input==='string'?input.trim():input
 function move(cursor,skip=false){
  const applicable=step?.kind!=='question'||v4Applicable(step.question,record.answers)
  let next=v4Move(row,{...record,insight},step,skip||!applicable?null:answer,cursor)
  if(cursor>record.cursor){while(steps[next.cursor]?.kind==='question'&&!v4Applicable(steps[next.cursor].question,next.answers)){next=v4Move(row,next,steps[next.cursor],null,next.cursor+1)}}
  if(cursor<record.cursor){while(next.cursor>0&&steps[next.cursor]?.kind==='question'&&!v4Applicable(steps[next.cursor].question,next.answers))next={...next,cursor:next.cursor-1}}
  return next
 }
 function choose(i){setInput(old=>v4Choose(step.question,old,i))}
 async function launch(option){
  if(inFlight.current||!saver.current||step?.kind!=='test')return
  if(record.test&&record.test.key!==option.key)return
  const token=active.current;inFlight.current=true;setBusy(true);setFailed(false)
  try{
   const d=option.definition
   if(!v4Eligible(row,[option],lang).length)throw Error('TEST_UNAVAILABLE')
   let linked=record.test
   if(!linked){
    if(launchPending.current?.definitionId&&launchPending.current.definitionId!==d.id)throw Error('RETRY_SAME_TEST')
    if(!launchPending.current)launchPending.current={definitionId:d.id,operationId:crypto.randomUUID(),run:null}
    let run=launchPending.current.run||(runs||[]).find(r=>r.definitionId===d.id&&['draft','in_progress'].includes(r.status))
    if(!run)run=await appFetch('runs',{definitionKey:d.key,definitionVersion:d.version,instrumentLocale:d.instrumentLocale,operationId:launchPending.current.operationId},'POST',{accountId})
    if(active.current!==token)return
    if(!run?.id||run.definitionId!==d.id||!['draft','in_progress'].includes(run.status))throw Error('RUN_UNAVAILABLE')
    launchPending.current.run=run
    linked={runId:run.id,definitionId:d.id,definitionVersion:d.version,key:d.key,instrumentLocale:d.instrumentLocale}
    const outcome=await persist({...record,test:linked});if(active.current!==token)return;apply(outcome)
   }
   window.location.assign(runRoot(lang)+'/runs/'+encodeURIComponent(linked.runId)+'?mode=guided&'+discoveryV4SourceQuery(row.id,lang))
  }catch(e){if(active.current===token){if(isAuth(e))onSessionLost();else setFailed(true)}}
  finally{if(active.current===token){inFlight.current=false;setBusy(false)}}
 }
 const finished=record?.finished===true,confirm=Boolean(record&&!finished&&(record.cursor===steps.length||result))
 const stage=finished||confirm?3:step?.stage||1
 const app=step?.kind==='question'?v4Applicable(step.question,record?.answers||{}):true
 const summaryState=(finish=false)=>({...record,insight:{observation:insight.observation.trim(),action:insight.action.trim()},cursor:steps.length,test:record.test&&result?{...record.test,resultId:result.id}:record.test,finished:finish})
 const pendingRetry=()=>{if(pending.current&&!launchPending.current)void transition(pending.current.next,pending.current.exit);else setRetry(n=>n+1)}
 if(phase!=='ready'||!record)return <DiscoveryGoldenFrame locale={lang} title={row.title[lang]} stage={1} footer={<button type="button" className={styles.primary} onClick={goCourse}>{t.course}</button>}><p role={phase==='error'?'alert':'status'}>{phase==='error'?t.error:t.loading}</p>{phase==='error'&&<button type="button" className={styles.secondary} onClick={()=>setRetry(n=>n+1)}>{t.retry}</button>}</DiscoveryGoldenFrame>
 if(!welcomed&&!record.finished&&record.cursor===0&&!Object.keys(record.answers||{}).length&&!record.test)return <DiscoveryGoldenFrame locale={lang} title={t.lesson+' '+row.number+'/16 · '+row.title[lang]} stage={1} stepKey="welcome" footer={<><button type="button" className={styles.primary} onClick={()=>setWelcomed(true)}>{t.next} →</button><div className={styles.footerRow}><button type="button" onClick={goCourse}>{t.course}</button><small>{x.intro}</small></div></>}><DiscoveryWelcome coachId={row.coach} locale={lang} itemId={row.id+':welcome'} text={row.intro[lang]} mode={voiceMode} onModeChange={setVoiceMode}/></DiscoveryGoldenFrame>
 const stageQuestions=steps.filter(q=>q.kind==='question'&&q.stage===stage)
 const number=stageQuestions.findIndex(q=>q.id===step?.id)+1,nextRow=(row.curriculumVersion===8?PERSONALITY_ASSESSMENT_V8:SELF_DISCOVERY_V4_CATALOG)[row.number]
 const moduleFinished=row.curriculumVersion===8&&row.number%4===0
 const passportLabel={ru:'Открыть паспорт модуля',en:'Open module passport',es:'Abrir pasaporte del módulo'}[lang]
 const saveExit=()=>finished?goCourse():void transition(confirm?summaryState(false):move(record.cursor),true)
 const footer=<>
  {!finished&&!confirm&&step?.kind==='question'&&<button type="button" className={styles.primary} disabled={busy||failed||(app&&answer===null)} onClick={()=>void transition(move(record.cursor+1,!app))}>{t.next} →</button>}
  {!finished&&confirm&&<button type="button" className={styles.primary} disabled={busy||failed||Boolean(record.test&&!result)} onClick={()=>void transition(summaryState(true))}>{x.finish}</button>}
  {finished&&moduleFinished&&<Link className={styles.primary} href={overviewHref+'#passport-'+row.module} prefetch={false}>{passportLabel} →</Link>}
  {finished&&!moduleFinished&&nextRow&&<Link className={styles.primary} href={discoveryV4Href(locale,nextRow.id)} prefetch={false}>{t.nextLesson} →</Link>}
  <div className={styles.footerRow}><button type="button" disabled={busy||failed||finished||Boolean(record.test)||!record.cursor} onClick={()=>void transition(move(record.cursor-1))}>{t.back}</button>
   {!finished&&!confirm&&step?.kind==='question'?<button type="button" disabled={busy||failed} onClick={()=>void transition(move(record.cursor+1,true))}>{t.skip}</button>:<small>{t.exercise} {stage}/3</small>}
   <button type="button" disabled={busy||failed} onClick={saveExit}>{finished?t.course:t.exit}</button></div>
  <progress className={styles.progress} aria-label={t.exercise} max={steps.length} value={finished||confirm?steps.length:record.cursor}/>
 </>;
 return <DiscoveryGoldenFrame locale={lang} title={t.lesson+' '+row.number+'/16 · '+row.title[lang]} stage={stage} completed={progress.completed} footer={footer} stepKey={finished?'finished':confirm?'insight':step?.id}>
  {lang!==locale&&<p><small>{t.sameLanguage}</small></p>}
  <p className={styles.kicker}>{finished||confirm?x.title:t.exercise+' '+stage+'/3 · '+row.stages[stage-1].title[lang]}</p>
  {finished||confirm?<><h1>{finished?x.complete:x.title}</h1><p role="status">{finished?t.saved:x.observation} · {x.answered}: {progress.answered}</p>
   {result&&<Link className={styles.secondary} href={runRoot(lang)+'/results/'+encodeURIComponent(result.id)+'?'+discoveryV4SourceQuery(row.id,lang)} prefetch={false}>{t.result}</Link>}
   {record.test&&!result&&<p role="status">{t.unverified}</p>}
   {!record.test&&<p><small>{x.notMeasured}</small></p>}
   {finished?<><p><strong>{x.observation}</strong><br/>{record.insight.observation||t.skipped}</p><p><strong>{x.action}</strong><br/>{record.insight.action||t.skipped}</p></>:<>
    <AssessmentVoice coachId={row.coach} locale={lang} item={{id:row.id+':insight',locale:lang,text:row.insight[lang]}} mode={voiceMode} onModeChange={setVoiceMode} enabled={!failed}/><label className={styles.insightLabel}>{x.observation}<small>{row.insight[lang]}</small><textarea rows={3} maxLength={350} value={insight.observation} disabled={busy||failed} onChange={e=>setInsight(old=>({...old,observation:e.target.value}))}/></label>
    <label className={styles.insightLabel}>{x.action}<small>{x.optional}</small><textarea rows={3} maxLength={350} value={insight.action} disabled={busy||failed} onChange={e=>setInsight(old=>({...old,action:e.target.value}))}/></label>
   </>}
   <details className={styles.review}><summary>{t.review}</summary>{steps.filter(q=>q.kind==='question'&&(!record.test||q.stage<3)).map(q=><p key={q.id}><strong>{q.question.prompt[lang]}</strong><br/>{record.answers[q.id]==null?t.skipped:v4Label(q.question,record.answers[q.id],lang)}</p>)}</details>
  </>:step?.kind==='test'?<><h1>{row.stages[2].title[lang]}</h1><p>{x.test}. {t.original}</p>
   {record.test?<><p>{options.find(o=>o.key===record.test.key)?.title||row.stages[2].title[lang]}</p><button className={styles.primary} disabled={busy} onClick={()=>{const o=options.find(e=>e.key===record.test.key&&e.definition.id===record.test.definitionId);if(o)void launch(o);else setFailed(true)}}>{t.resume}</button></>:<div className={styles.choices}>{options.map(o=><button key={o.key} type="button" disabled={busy||failed&&launchPending.current?.definitionId!==o.definition.id} onClick={()=>void launch(o)}><span><strong>{o.title||row.stages[2].title[lang]}</strong><br/><small>{t.lang}: {o.definition.instrumentLocale.toUpperCase()} · {o.definition.questions.length} · {o.durationMinutes} {t.minute}</small></span></button>)}</div>}
   {!options.length&&<p className={styles.mutedNotice}>{x.unavailable}</p>}
   {options.some(o=>o.definition.instrumentLocale!==lang)&&<p className={styles.mutedNotice}>{x.language}</p>}
   <button type="button" className={styles.secondary} disabled={busy||failed} onClick={()=>void transition({...record,test:null,cursor:record.cursor+1})}>{t.reflection}</button>
  </>:step?.kind==='question'?<>
   <p className={styles.questionCount}>{t.question} {number}/{stageQuestions.length}</p><h1>{step.question.prompt[lang]}</h1>
   {app&&<AssessmentVoice coachId={row.coach} locale={lang} item={{id:row.id+':'+step.id,locale:lang,text:step.question.prompt[lang]}} mode={voiceMode} onModeChange={setVoiceMode} enabled={!failed}/>} 
   {app?<DiscoveryExerciseInput question={step.question} value={input} onChoose={choose} onText={setInput} disabled={busy||failed} locale={lang}/>:<p className={styles.mutedNotice}>{x.notApplicable}</p>}
   <p><small>{t.autosave}</small></p>
  </>:null}
  {failed&&<div role="alert"><p>{t.error}</p>{pending.current&&!launchPending.current&&<button type="button" className={styles.secondary} disabled={busy} onClick={pendingRetry}>{t.retry}</button>}<button type="button" className={styles.secondary} disabled={busy} onClick={()=>setRetry(n=>n+1)}>{t.reload}</button></div>}
  <p><small>{t.note}</small></p>
 </DiscoveryGoldenFrame>
}
