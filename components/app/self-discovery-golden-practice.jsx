'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {discoveryLessonTestKeys} from '@/lib/app/self-discovery-lessons.mjs'
import {discoveryPracticeCount,discoverySourceQuery} from '@/lib/app/self-discovery-themes.mjs'
import {goldenPracticeState,goldenPracticeDraft} from '@/lib/app/discovery-golden-practice.mjs'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import DiscoveryWelcome from './discovery-welcome'
import AssessmentVoice from './assessment-voice'
import useDiscoveryVoiceMode from './use-discovery-voice-mode'
import styles from './discovery-golden-frame.module.css'
const COPY={
 en:{exercise:'Exercise',choose:'Which action would you like to try?',reflect:'What did you discover?',guide:'Try it now or at a comfortable time. You may pause.',optional:'Your observation (optional)',next:'Next',save:'I tried it — save and continue',exit:'Save & exit',back:'Back',loading:'Reading private progress…',retry:'Retry',error:'Could not confirm saving. Please retry.',third:'Choose your questionnaire',thirdNote:'Original questions and scoring are unchanged. There are no right or wrong answers.',unavailable:'No authorised questionnaire is available in this language.',start:'Start questionnaire',resume:'Continue questionnaire',result:'A saved result is available',saved:'Exercises saved privately',again:'Start a new practice',different:'Alternative questionnaires measure different things. Their scores are not equivalent.',language:'Questionnaire language',note:'Self-reflection, not a clinical diagnosis.'},
 ru:{exercise:'Упражнение',choose:'Какое действие вы хотите попробовать?',reflect:'Что вы открыли о себе?',guide:'Попробуйте сейчас или в удобное время. Можно сделать паузу.',optional:'Ваше наблюдение (необязательно)',next:'Далее',save:'Попробовал(а) — сохранить и продолжить',exit:'Сохранить и выйти',back:'Назад',loading:'Открываем личный прогресс…',retry:'Повторить',error:'Не удалось подтвердить сохранение. Повторите попытку.',third:'Выберите опросник',thirdNote:'Оригинальные вопросы и расчёт результата не меняются. Здесь нет правильных и неправильных ответов.',unavailable:'Нет разрешённого опросника на доступном языке.',start:'Начать опросник',resume:'Продолжить опросник',result:'Есть сохранённый результат',saved:'Упражнения сохранены в личном кабинете',again:'Начать новую практику',different:'Альтернативные опросники исследуют разные аспекты. Их баллы неравнозначны.',language:'Язык вопросов',note:'Саморефлексия, не клиническая диагностика.'},
 es:{exercise:'Ejercicio',choose:'¿Qué acción te gustaría probar?',reflect:'¿Qué descubriste de ti?',guide:'Prueba ahora o cuando te resulte cómodo. Puedes detenerte.',optional:'Tu observación (opcional)',next:'Continuar',save:'Lo probé — guardar y continuar',exit:'Guardar y salir',back:'Atrás',loading:'Leyendo el progreso privado…',retry:'Reintentar',error:'No se pudo confirmar el guardado. Reintenta.',third:'Elige tu cuestionario',thirdNote:'Las preguntas y la puntuación originales no cambian. No hay respuestas correctas o incorrectas.',unavailable:'No hay un cuestionario autorizado en el idioma disponible.',start:'Iniciar cuestionario',resume:'Continuar cuestionario',result:'Hay un resultado guardado',saved:'Ejercicios guardados en privado',again:'Iniciar una práctica nueva',different:'Los cuestionarios alternativos miden aspectos distintos; sus puntuaciones no son equivalentes.',language:'Idioma del cuestionario',note:'Autorreflexión, no diagnóstico clínico.'}
}
const auth=e=>e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'
export default function SelfDiscoveryGoldenPractice({accountId,locale,lesson,free,verified,runs,root,onExit,onSessionLost,onCount}){
 const t=COPY[locale]||COPY.en
 const [phase,setPhase]=useState('loading'),[stage,setStage]=useState(1),[choice,setChoice]=useState(null),[reflection,setReflection]=useState(''),[entry,setEntry]=useState(null),[rows,setRows]=useState([]),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0)
 const [welcomed,setWelcomed]=useState(false)
 const [voiceMode,setVoiceMode]=useDiscoveryVoiceMode(lesson.id)
 const saver=useRef(null),pending=useRef(null),launchPending=useRef(null),live=useRef(false),inFlight=useRef(false)
 useEffect(()=>{
  let current=true;live.current=true
  const instance=createJournalSaver(appFetch,accountId);saver.current=instance
  setPhase('loading');setRows([]);pending.current=null;launchPending.current=null;setFailed(false)
  collectJournalExport(appFetch,accountId,()=>current).then(data=>{
   if(!current)return
   const restored=goldenPracticeState(data.entries,lesson)
   setRows(data.entries);setStage(restored.stage);setChoice(restored.choice);setReflection(restored.reflection);setEntry(restored.entry);setPhase('ready')
   onCount?.(lesson.id,discoveryPracticeCount(data.entries,lesson.id))
  }).catch(e=>{if(current){if(auth(e))onSessionLost();else setPhase('error')}})
  return()=>{current=false;live.current=false;instance.discard();saver.current=null}
 },[accountId,lesson,retry,onSessionLost,onCount])
 async function persist(destination,complete=false){
  if(inFlight.current||!saver.current||choice===null||phase!=='ready')return
  inFlight.current=true;setBusy(true);setFailed(false)
  try{
   if(!pending.current){const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone
    pending.current={destination,draft:goldenPracticeDraft({lesson,locale,choice,reflection,entry,complete,timezone,localDay:localJournalDay(new Date().toISOString(),timezone),id:entry?.id||crypto.randomUUID()})}
   }
   const op=pending.current,result=await saver.current.save(op.draft)
   if(!live.current)return
   pending.current=null;setEntry(result)
   const next=[result,...rows.filter(row=>row.id!==result.id)]
   setRows(next);onCount?.(lesson.id,discoveryPracticeCount(next,lesson.id))
   if(op.destination==='exit')onExit();else setStage(op.destination)
  }catch(e){if(live.current){if(auth(e))onSessionLost();else setFailed(true)}}
  finally{inFlight.current=false;if(live.current)setBusy(false)}
 }
 const options=discoveryLessonTestKeys(lesson).map(key=>({key,entry:free.find(e=>e.key===key&&e.free===true&&e.selectable===true),result:verified.find(r=>r.definitionKey===key)})).filter(row=>row.entry?.definition?.id)
 async function launch(option){
  if(inFlight.current||stage!==3||!entry?.tags?.includes('self-discovery:'+lesson.id))return
  const def=option.entry.definition
  if(!discoveryLessonTestKeys(lesson).includes(def.key)||!option.entry.free||!option.entry.selectable)return
  inFlight.current=true;setBusy(true);setFailed(false)
  try{
   if(launchPending.current&&launchPending.current.key!==def.key)throw Error('RETRY_SAME_QUESTIONNAIRE')
   let run=(runs||[]).find(r=>r.definitionId===def.id&&['draft','in_progress'].includes(r.status))
   if(!run){
    if(!launchPending.current)launchPending.current={key:def.key,operationId:crypto.randomUUID()}
    run=await appFetch('runs',{definitionKey:def.key,definitionVersion:def.version,instrumentLocale:def.instrumentLocale,operationId:launchPending.current.operationId},'POST',{accountId})
   }
   if(!live.current)return
   if(!run?.id||run.definitionId!==def.id||!['draft','in_progress'].includes(run.status))throw Error('RUN_UNAVAILABLE')
   window.location.assign(root+'/runs/'+encodeURIComponent(run.id)+'?mode=guided&'+discoverySourceQuery(lesson.id,locale,3))
  }catch(e){if(live.current){if(auth(e))onSessionLost();else setFailed(true)}}
  finally{inFlight.current=false;if(live.current)setBusy(false)}
 }
 const restart=()=>{setStage(1);setChoice(null);setReflection('');setEntry(null);setFailed(false);pending.current=null;launchPending.current=null}
 const saveExit=()=>{if(stage===3||choice===null){onExit();return}void persist('exit')}
 const footer=<><div className={styles.footerRow}><button type="button" onClick={()=>stage===2?setStage(1):onExit()} disabled={busy||failed}>{t.back}</button><small>{t.exercise} {stage}/3</small><button type="button" disabled={busy||failed} onClick={saveExit}>{t.exit}</button></div><progress className={styles.progress} aria-label={t.exercise} max={3} value={stage===3?2:entry?1:0}/></>
 if(phase!=='ready')return <DiscoveryGoldenFrame locale={locale} title={lesson.title[locale]} stage={1} footer={<button type="button" className={styles.primary} onClick={onExit}>{t.back}</button>}><p role={phase==='error'?'alert':'status'}>{phase==='error'?t.error:t.loading}</p>{phase==='error'&&<button type="button" className={styles.secondary} onClick={()=>setRetry(n=>n+1)}>{t.retry}</button>}</DiscoveryGoldenFrame>
 if(!welcomed&&stage===1&&choice===null&&!entry)return <DiscoveryGoldenFrame locale={locale} title={lesson.title[locale]} stage={1} stepKey="welcome" footer={<><button type="button" className={styles.primary} onClick={()=>setWelcomed(true)}>{t.next} →</button><div className={styles.footerRow}><button type="button" onClick={onExit}>{t.back}</button></div></>}><DiscoveryWelcome coachId={lesson.coachId} locale={locale} itemId={'discovery:'+lesson.id+':welcome'} text={lesson.prompt[locale]} mode={voiceMode} onModeChange={setVoiceMode}/></DiscoveryGoldenFrame>
 return <DiscoveryGoldenFrame locale={locale} title={lesson.title[locale]} stage={stage} completed={stage===3?[1,2]:stage===2?[1]:[]} footer={footer}>
  <p className={styles.kicker}>{t.exercise} {stage}/3</p>
  {stage===1?<><h1>{lesson.prompt[locale]}</h1><AssessmentVoice coachId={lesson.coachId} locale={locale} item={{id:'discovery:'+lesson.id+':question',locale,text:lesson.prompt[locale]}} mode={voiceMode} onModeChange={setVoiceMode}/><p>{t.choose}</p><div className={styles.choices}>{lesson.choices.map((item,i)=><button key={i} type="button" aria-pressed={choice===i} disabled={busy||failed} onClick={()=>setChoice(i)}>{item[locale]}</button>)}</div><button className={styles.primary} type="button" disabled={busy||choice===null} onClick={()=>void persist(2)}>{failed?t.retry:t.next}</button></>:stage===2?<><h1>{t.reflect}</h1><p>{lesson.practiceGuide[locale]}</p><AssessmentVoice coachId={lesson.coachId} locale={locale} item={{id:'discovery:'+lesson.id+':practice',locale,text:lesson.practiceGuide[locale]}} mode={voiceMode} onModeChange={setVoiceMode} enabled={!failed}/><p><strong>{lesson.choices[choice]?.[locale]}</strong></p><p>{t.guide}</p><label>{t.optional}<textarea maxLength={1500} rows={4} value={reflection} onChange={e=>setReflection(e.target.value)} disabled={busy||failed}/></label><div className={styles.choices}><button type="button" className={styles.primary} disabled={busy} onClick={()=>void persist(3,true)}>{failed?t.retry:t.save}</button></div></>:<>
   <h1>{t.third}</h1><p role="status">{t.saved}</p><p>{t.thirdNote}</p><p>{lesson.measure[locale]}</p>{options.length>1&&<p>{t.different}</p>}
   <div className={styles.choices}>{options.map(option=>{const def=option.entry.definition;const active=(runs||[]).some(r=>r.definitionId===def.id&&['draft','in_progress'].includes(r.status));return <button key={option.key} type="button" disabled={busy||Boolean(launchPending.current&&launchPending.current.key!==def.key)} onClick={()=>void launch(option)}><span><strong>{option.key===lesson.testKey?lesson.test[locale]:lesson.alternative.test[locale]}</strong><br/><small>{t.language}: {def.instrumentLocale.toUpperCase()} · {def.questions.length} · {active?t.resume:t.start}{option.result?' · '+t.result:''}</small></span></button>})}</div>
   {!options.length&&<p role="status">{t.unavailable}</p>}<button className={styles.secondary} type="button" disabled={busy} onClick={restart}>{t.again}</button>
  </>}
  {failed&&<p role="alert">{t.error}</p>}<p><small>{t.note}</small></p>
 </DiscoveryGoldenFrame>
}
