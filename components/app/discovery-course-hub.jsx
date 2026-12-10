'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {appFetch} from '@/lib/app/client-fetch'
import {courseStepNavigation} from '@/lib/app/discovery-course-engine.mjs'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import styles from './self-discovery.module.css'
const InlineRunner=dynamic(()=>import('./app-workspace').then(m=>m.DiscoveryInlineRunner))
const CourseProfile=dynamic(()=>import('./discovery-course-profile'))
const PROFILE_LABEL={ru:'Мой профиль и результаты',en:'My profile and results',es:'Mi perfil y resultados'}
const COPY={
 ru:{courses:'Все курсы',modules:'Модули',lessons:'Занятия',activities:'Активности',tests:'Тесты',preview:'Предварительная программа. Прохождение ещё не открыто.',loading:'Проверяем состояние курса…',guest:'Войдите в личный кабинет для прохождения.',signIn:'Войти',retry:'Повторить',error:'Не удалось подтвердить действие. Проверьте соединение и повторите.',privacy:'Для личного развития. Результаты не являются оценкой пригодности к работе или диагнозом. Не используйте их для кадровых решений.',consent:'Хочу начать доступную часть курса и сохранять личные результаты. Недоступные тесты не будут засчитаны.',start:'Начать курс',open:'Пройти занятие',resume:'Продолжить занятие',review:'Открыть занятие',back:'К занятиям',welcome:'Приветствие',next:'Продолжить',finish:'Подтверждаю выполнение задания',completed:'Выполнено',saved:'Результат сохранён',pending:'Не пройдено',unavailable:'Редакция пока недоступна',candidate:'Требует проверки и публикации',startTest:'Начать тест',resumeTest:'Продолжить тест',retake:'Повторить тест',results:'Результаты занятия',result:'Открыть результат',nextLesson:'Следующее занятие',questions:'Вопросов',coverage:'Подтверждено',note:'Недоступные и незавершённые активности не засчитываются. Практики отмечаются по вашему подтверждению.',assessment:'Тест',practice:'Практика',reflection:'Рефлексия',coaching:'Коучинговое задание',tierB:'Дополнительно'},
 en:{courses:'All courses',modules:'Modules',lessons:'Lessons',activities:'Activities',tests:'Tests',preview:'Programme preview. Participation is not open yet.',loading:'Checking course status…',guest:'Sign in to take the course.',signIn:'Sign in',retry:'Try again',error:'Unable to verify the action. Please check your connection and retry.',privacy:'For personal development only. Results are not a diagnosis or an employment suitability assessment. Do not use for personnel decisions.',consent:'I want to begin the available part of the course and save my personal results. Unavailable tests will not be counted.',start:'Start course',open:'Start lesson',resume:'Continue lesson',review:'Open lesson',back:'Back to lessons',welcome:'Welcome',next:'Continue',finish:'Confirm I completed this activity',completed:'Completed',saved:'Result saved',pending:'Not completed',unavailable:'Edition unavailable',candidate:'Review and publication required',startTest:'Start test',resumeTest:'Continue test',retake:'Retake test',results:'Lesson results',result:'Open result',nextLesson:'Next lesson',questions:'Questions',coverage:'Confirmed',note:'Unavailable and unfinished activities do not count as complete. Practice completion is self-reported.',assessment:'Test',practice:'Practice',reflection:'Reflection',coaching:'Coaching exercise',tierB:'Additional'},
 es:{courses:'Todos los cursos',modules:'Módulos',lessons:'Lecciones',activities:'Actividades',tests:'Pruebas',preview:'Vista previa del programa. La participación aún no está abierta.',loading:'Comprobando el estado del curso…',guest:'Inicia sesión para realizar el curso.',signIn:'Iniciar sesión',retry:'Reintentar',error:'No se pudo verificar la acción. Comprueba la conexión y vuelve a intentarlo.',privacy:'Solo para el desarrollo personal. Los resultados no son un diagnóstico ni una evaluación de aptitud laboral. No los uses para decisiones de personal.',consent:'Quiero comenzar la parte disponible y guardar mis resultados personales. No se contabilizarán las pruebas no disponibles.',start:'Comenzar curso',open:'Comenzar lección',resume:'Continuar lección',review:'Abrir lección',back:'Volver a las lecciones',welcome:'Bienvenida',next:'Continuar',finish:'Confirmo que completé esta actividad',completed:'Completado',saved:'Resultado guardado',pending:'Pendiente',unavailable:'Edición no disponible',candidate:'Requiere revisión y publicación',startTest:'Comenzar prueba',resumeTest:'Continuar prueba',retake:'Repetir prueba',results:'Resultados de la lección',result:'Abrir resultado',nextLesson:'Siguiente lección',questions:'Preguntas',coverage:'Confirmado',note:'Las actividades no disponibles o pendientes no se contabilizan. La práctica se confirma personalmente.',assessment:'Prueba',practice:'Práctica',reflection:'Reflexión',coaching:'Ejercicio de coaching',tierB:'Adicional'}
}
export default function DiscoveryCourseHub({locale,outline:previewOutline,released}){
 const t=COPY[locale],path='discovery-courses/'+previewOutline.courseId+'/'+locale
 const [snapshot,setSnapshot]=useState(null),[status,setStatus]=useState(released?'loading':'preview'),[lessonId,setLessonId]=useState(null),[welcomed,setWelcomed]=useState(false),[active,setActive]=useState(null),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false),[run,setRun]=useState(null),[profileOpen,setProfileOpen]=useState(false)
 const outline=snapshot?.outline||previewOutline,lessons=outline.modules.flatMap(m=>m.lessons)
 const epoch=useRef(0),mounted=useRef(false),owner=useRef(null),inflight=useRef(false),pending=useRef(null)
 const verify=(next,id,expected=null)=>Boolean(next?.accountId===id&&next.courseId===previewOutline.courseId&&next.locale===locale&&next.release===previewOutline.release&&Number.isSafeInteger(next.revision)&&next.revision>=1&&(expected===null||expected===next.revision))
 const verifiedOutline=next=>Boolean(next.outline?.courseId===next.courseId&&next.outline.release===next.release&&next.outline.revision===next.revision&&Array.isArray(next.outline.modules))
 function reset(){epoch.current++;owner.current=null;pending.current=null;inflight.current=false;setSnapshot(null);setRun(null);setProfileOpen(false);setLessonId(null);setActive(null);setWelcomed(false);setConsent(false);setBusy(false);setStatus('guest')}
 async function load({resume=false}={}){
  if(!released)return
  const token=++epoch.current
  setStatus('loading');setError(false);setRun(null);setBusy(false);inflight.current=false
  try{
   const boot=await appFetch('bootstrap?view=portrait')
   if(!mounted.current||token!==epoch.current)return
   const id=boot.account.id
   if(owner.current!==id){setSnapshot(null);setProfileOpen(false);setLessonId(null);setActive(null);setWelcomed(false);setConsent(false);pending.current=null}
   owner.current=id
   const next=await appFetch(path,undefined,'GET',{accountId:id})
   if(!mounted.current||token!==epoch.current||owner.current!==id)return
   if(!verify(next,id)||!verifiedOutline(next))throw Error('ACCOUNT_CHANGED')
   setSnapshot(next);setStatus('ready')
   if(resume&&next.enrolled){
    const admitted=new Set(next.battery.modules.flatMap(m=>m.lessons.flatMap(l=>l.tests.filter(t=>t.requestedLanguageAvailable&&t.preferredEditionId).map(t=>t.placementId))))
    const started=next.progress.find(p=>p.currentRunId&&admitted.has(p.placementId))
    const lesson=started&&next.outline.modules.flatMap(m=>m.lessons).find(l=>l.activities.some(a=>a.id===started.placementId))
    if(lesson){setLessonId(lesson.id);setWelcomed(true);setActive(started.placementId)}
   }
  }catch(e){if(!mounted.current||token!==epoch.current)return;owner.current=null;pending.current=null;setSnapshot(null);setProfileOpen(false);setLessonId(null);setActive(null);setWelcomed(false);setConsent(false);setStatus(e?.status===401?'guest':e?.code==='DISCOVERY_NOT_RELEASED'?'preview':'error')}
 }
 useEffect(()=>{
  mounted.current=true;void load({resume:true})
  let channel
  if(released)try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=reset}catch{}
  return()=>{mounted.current=false;epoch.current++;channel?.close()}
 },[released,path]) // eslint-disable-line react-hooks/exhaustive-deps
 const progress=new Map((snapshot?.progress||[]).map(p=>[p.placementId,p]))
 const tests=new Map((snapshot?.battery?.modules||[]).flatMap(m=>m.lessons.flatMap(l=>l.tests)).map(p=>[p.placementId,p]))
 const lesson=lessons.find(l=>l.id===lessonId)
 const available=a=>a.kind!=='assessment'||Boolean(tests.get(a.id)?.requestedLanguageAvailable&&tests.get(a.id)?.preferredEditionId)
 const completed=a=>progress.get(a.id)?.completed===true
 const nav=lesson?courseStepNavigation({activities:lesson.activities.map(a=>({id:a.id,method:{kind:a.kind,title:a.title}}))},locale,{completedIds:lesson.activities.filter(completed).map(a=>a.id),availableIds:lesson.activities.filter(available).map(a=>a.id),welcomed,activePlacementId:active}):null
 const selected=lesson?.activities.find(a=>a.id===nav?.steps[nav.stage-1]?.placementId)
 const choose=l=>{setProfileOpen(false);setLessonId(l?.id||null);setActive(null);setWelcomed(false);setError(false)}
 const activityStatus=a=>completed(a)?a.kind==='assessment'?t.saved:t.completed:!available(a)?t.unavailable:t.pending
 async function command(input){
  if(!owner.current||inflight.current||status!=='ready')return
  const id=owner.current,token=epoch.current
  const payload={...input,release:outline.release,expectedRevision:outline.revision}
  inflight.current=true;setBusy(true);setError(false)
  try{
   const next=await appFetch(path,payload,'POST',{accountId:id})
   if(!mounted.current||token!==epoch.current||owner.current!==id)return
   if(!verify(next,id,payload.expectedRevision))throw Error('ACCOUNT_CHANGED')
   if(input.action==='launch'){
    const test=tests.get(input.placementId),edition=test?.editions.find(e=>e.definitionId===input.definitionId&&e.locale===locale&&e.status==='available')
    if(!edition||!next.runId||next.placementId!==input.placementId||next.definitionId!==input.definitionId)throw Error('DISCOVERY_RUN_UNVERIFIED')
    pending.current=null
    if(next.completed){setActive(null);await load();return}
    setRun({courseId:outline.courseId,courseTitle:outline.title,locale,runId:next.runId,placementId:input.placementId,definitionKey:test.definitionKey,edition,navigation:{...nav,lessonId:lesson.id,lessonNumber:lesson.number,activePlacementId:input.placementId},title:lesson.number+'/'+lessons.length+' · '+lesson.title,lessonProgress:{done:lesson.activities.filter(a=>a.kind==='assessment'&&(completed(a)||a.id===input.placementId)).length,total:lesson.activities.filter(a=>a.kind==='assessment').length}})
   }else{
    if(!next.enrolled||!verifiedOutline(next))throw Error('DISCOVERY_ASSIGNMENT_UNVERIFIED')
    setSnapshot(next);setActive(null)
    if(input.action==='enroll'){setConsent(false);choose(next.outline.modules.flatMap(m=>m.lessons)[0])}
   }
  }catch(e){if(!mounted.current||token!==epoch.current)return;if(e?.status===401||e?.code==='ACCOUNT_CHANGED'||e.message==='ACCOUNT_CHANGED')reset();else if(e?.code==='DISCOVERY_STALE_REVISION'){setActive(null);setConsent(false);await load()}else setError(true)}
  finally{if(mounted.current&&token===epoch.current){inflight.current=false;setBusy(false)}}
 }
 function launch(a){
  const definitionId=tests.get(a.id)?.preferredEditionId
  if(!definitionId)return
  const key=a.id+':'+definitionId,operationId=pending.current?.key===key?pending.current.operationId:crypto.randomUUID()
  pending.current={key,operationId}
  void command({action:'launch',lessonId:lesson.id,placementId:a.id,definitionId,operationId,consent:true})
 }
 const alert=error?<p role="alert">{t.error}</p>:null
 const index=lessons.findIndex(l=>l.id===lessonId),nextLesson=lessons[index+1]
 if(run&&owner.current&&snapshot)return <InlineRunner key={owner.current+':'+run.runId} owner={owner.current} locale={locale} context={run} onReturn={async()=>{setRun(null);setActive(null);await load()}}/>
 if(profileOpen&&snapshot?.enrolled&&owner.current&&status==='ready')return <CourseProfile key={owner.current+':'+outline.courseId+':'+outline.revision} owner={owner.current} locale={locale} courseId={outline.courseId} release={outline.release} revision={outline.revision} onExit={()=>setProfileOpen(false)}/>
 if(snapshot?.enrolled&&nav&&status==='ready'){
  const title=lesson.number+'/'+lessons.length+' · '+lesson.title
  const footer=nav.stage===1?<button className="hh-primary" type="button" onClick={()=>setWelcomed(true)}>{t.next}</button>:selected?<button type="button" className="hh-primary" disabled={busy||!available(selected)} onClick={()=>selected.kind==='assessment'?launch(selected):void command({action:'complete-activity',lessonId:lesson.id,placementId:selected.id,confirmed:true})}>{selected.kind==='assessment'?progress.get(selected.id)?.currentRunId?t.resumeTest:completed(selected)?t.retake:t.startTest:completed(selected)?t.next:t.finish}</button>:<button className="hh-primary" type="button" onClick={()=>{choose(nextLesson);if(!nextLesson)setProfileOpen(true)}}>{nextLesson?t.nextLesson:PROFILE_LABEL[locale]}</button>
  return <DiscoveryGoldenFrame locale={locale} courseTitle={outline.title} title={title} stage={nav.stage} stageLabels={nav.labels} completed={nav.completed} compactCourse namedSteps stepKey={lesson.id+':'+nav.stage} onExit={()=>choose(null)} exitLabel={t.back} exitDisabled={busy} footer={footer} selectableStages={busy?[]:nav.selectableStages} onStageSelect={stage=>{const step=nav.steps[stage-1];if(!step)return;setWelcomed(stage!==1);setActive(step.placementId||null)}}>
   <h1>{nav.stage===1?t.welcome:selected?selected.title:t.results}</h1>
   {nav.stage===1?<><p>{lesson.title}</p>{lesson.activities.map(a=><p key={a.id}>{a.title} · {t[a.kind]}{!available(a)?' · '+t.unavailable:''}</p>)}</>:selected?<><p>{t[selected.kind]}{selected.tier==='B'?' · '+t.tierB:''}</p>{selected.kind==='assessment'?<><p>{t.questions}: {selected.questionCount}</p><p>{t.privacy}</p></>:<p>{selected.instructions}</p>}</>:<><p>{t.coverage}: {nav.coverage.covered}/{nav.coverage.configured}</p><p>{t.note}</p>{lesson.activities.map(a=><div key={a.id}><strong>{a.title}</strong><p>{activityStatus(a)}</p>{progress.get(a.id)?.linkedResult&&<Link href={'/'+locale+'/app/results/'+encodeURIComponent(progress.get(a.id).linkedResult.id)} prefetch={false}>{t.result}</Link>}</div>)}</>}
   {alert}
  </DiscoveryGoldenFrame>
 }
 return <main className="hh-app" data-discovery-course={outline.courseId}>
  <section className={styles.panel}><Link href={'/'+locale+'/app/daybook/courses'} prefetch={false}>{t.courses}</Link><h1>{outline.title}</h1><p>{t.modules}: {outline.totals.modules} · {t.lessons}: {outline.totals.lessons} · {t.activities}: {outline.totals.activities} · {t.tests}: {outline.totals.tests}</p><p>{t.privacy}</p>
   {status==='preview'?<p>{t.preview}</p>:status==='loading'?<p aria-live="polite">{t.loading}</p>:status==='guest'?<><p>{t.guest}</p><Link href={'/'+locale+'/app/portrait'}>{t.signIn}</Link> <button onClick={()=>void load({resume:true})}>{t.retry}</button></>:status==='error'?<><p role="alert">{t.error}</p><button onClick={()=>void load({resume:true})}>{t.retry}</button></>:!snapshot?.enrolled?<><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</label><button className="hh-primary" disabled={!consent||busy} onClick={()=>void command({action:'enroll',consent:true,acceptUnavailable:true})}>{t.start}</button></>:<p>{t.coverage}: {snapshot.progress.filter(p=>p.completed).length}/{outline.totals.activities} · {t.tests}: {snapshot.battery.totals.available}/{outline.totals.tests} </p>}{snapshot?.enrolled&&status==='ready'&&<button className="hh-primary" type="button" disabled={busy} onClick={()=>setProfileOpen(true)}>{PROFILE_LABEL[locale]}</button>}{alert}
  </section>
  {outline.modules.map((m,i)=><section className={styles.panel} key={m.id}><h2>{i+1}. {m.title}</h2>{m.lessons.map(l=>{const done=l.activities.filter(completed).length,started=l.activities.some(a=>progress.get(a.id)?.currentRunId);return <details key={l.id}><summary>{l.number}. {l.title}{snapshot?.enrolled?' · '+done+'/'+l.activities.length:''}</summary>{l.activities.map(a=><p key={a.id}>{a.title} · {t[a.kind]}{a.questionCount?' · '+t.questions+': '+a.questionCount:''}{a.kind==='assessment'?(snapshot?available(a)?'':' · '+t.unavailable:a.held||!a.hasLocalePin?' · '+t.candidate:''):''}</p>)}{snapshot?.enrolled&&status==='ready'&&<button type="button" className="hh-primary" style={{width:'100%',background:'#18764d',color:'#fff'}} disabled={busy} onClick={()=>choose(l)}>{done===l.activities.length?t.review:done||started?t.resume:t.open}</button>}</details>})}</section>)}
 </main>
}
