'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {appFetch} from '@/lib/app/client-fetch'
import {businessResultHref,requestedCourseLesson} from '@/lib/app/business-course-navigation.mjs'
import {courseStepNavigation,discoveryCourseProgress} from '@/lib/app/discovery-course-engine.mjs'
import frameStyles from './discovery-golden-frame.module.css'
import DiscoveryGoldenFrame from './discovery-golden-frame'
import {ProgramStartLink} from './clarity-program'
import styles from './self-discovery.module.css'
import {CourseTabs,CourseAbout} from './discovery-course-tabs'
import {COURSE_TAB_COPY} from '@/lib/app/discovery-course-tabs.mjs'
import pathStyles from './personality-v13-path.module.css'
const InlineRunner=dynamic(()=>import('./app-workspace').then(m=>m.DiscoveryInlineRunner))
const CourseProfile=dynamic(()=>import('./discovery-course-profile'))
const PROFILE_LABEL={ru:'Мой профиль и результаты',en:'My profile and results',es:'Mi perfil y resultados'}
const OPTIONAL_REFLECTION={
 ru:{label:'Отдельная практика HH',newTab:'откроется в новой вкладке',note:'Практика помогает обсудить близкую тему, но не заменяет эту методику и не засчитывается в её результат.'},
 en:{label:'Separate HH reflection',newTab:'opens in a new tab',note:'This reflection explores a related topic. It does not replace this assessment or count toward its result.'},
 es:{label:'Práctica independiente de HH',newTab:'se abre en una pestaña nueva',note:'Esta práctica explora un tema relacionado; no sustituye esta prueba ni cuenta para su resultado.'}
}
const ACCESS={
 ru:{available:'Доступно тестов',exercises:'Заданий без тестов',partial:'Доступная часть пройдена',draft:'Тест начат',retaking:'Повторное прохождение начато',language:'Вы начали курс на другом языке. Чтобы сохранить связь с вашими результатами, откройте исходный язык курса.',onboarding:'Завершите настройку кабинета, чтобы начать курс.',offline:'Открыть самостоятельный замер без записи на курс',practiceOnly:'Сейчас на этом языке доступны только задания без тестов. Язык курса закрепляется при записи.'},
 en:{available:'Tests available',exercises:'Non-test activities',partial:'Available activities completed',draft:'Test in progress',retaking:'Retake in progress',language:'You started this course in another language. Open it in its original language to continue with your saved results.',onboarding:'Finish setting up your account to start the course.',offline:'Open a standalone check-in without enrolling',practiceOnly:'Only non-test activities are available in this language. The course language is fixed at enrollment.'},
 es:{available:'Pruebas disponibles',exercises:'Actividades sin pruebas',partial:'Parte disponible completada',draft:'Prueba en curso',retaking:'Repetición en curso',language:'Empezaste el curso en otro idioma. Ábrelo en el idioma original para continuar con tus resultados guardados.',onboarding:'Termina de configurar tu cuenta para empezar el curso.',offline:'Hacer una autoevaluación sin inscribirme',practiceOnly:'En este idioma solo están disponibles las actividades sin pruebas. El idioma se fija al inscribirte.'}
}
const LANGUAGES={ru:'Русский',en:'English',es:'Español'}
const COPY={
 ru:{courses:'Все курсы',modules:'Модули',lessons:'Занятия',activities:'Активности',tests:'Тесты',preview:'Предварительная программа. Прохождение ещё не открыто.',loading:'Проверяем состояние курса…',guest:'Войдите в личный кабинет для прохождения.',signIn:'Войти',retry:'Повторить',error:'Не удалось подтвердить действие. Проверьте соединение и повторите.',privacy:'Для личного развития. Результаты не являются оценкой пригодности к работе или диагнозом. Не используйте их для кадровых решений.',consent:'Хочу начать доступную часть курса и сохранять личные результаты. Недоступные тесты не будут засчитаны.',start:'Начать курс',open:'Пройти занятие',resume:'Продолжить занятие',review:'Открыть занятие',back:'К занятиям',welcome:'Приветствие',next:'Продолжить',finish:'Подтверждаю выполнение задания',completed:'Выполнено',saved:'Результат сохранён',pending:'Не пройдено',unavailable:'Редакция пока недоступна',candidate:'Требует проверки и публикации',startTest:'Начать тест',resumeTest:'Продолжить тест',retake:'Повторить тест',results:'Результаты занятия',result:'Открыть результат',nextLesson:'Следующее занятие',questions:'Вопросов',coverage:'Подтверждено',note:'Недоступные и незавершённые активности не засчитываются. Практики отмечаются по вашему подтверждению.',assessment:'Тест',practice:'Практика',reflection:'Рефлексия',coaching:'Коучинговое задание',tierB:'Дополнительно'},
 en:{courses:'All courses',modules:'Modules',lessons:'Lessons',activities:'Activities',tests:'Tests',preview:'Programme preview. Participation is not open yet.',loading:'Checking course status…',guest:'Sign in to take the course.',signIn:'Sign in',retry:'Try again',error:'Unable to verify the action. Please check your connection and retry.',privacy:'For personal development only. Results are not a diagnosis or an employment suitability assessment. Do not use for personnel decisions.',consent:'I want to begin the available part of the course and save my personal results. Unavailable tests will not be counted.',start:'Start course',open:'Start lesson',resume:'Continue lesson',review:'Open lesson',back:'Back to lessons',welcome:'Welcome',next:'Continue',finish:'Confirm I completed this activity',completed:'Completed',saved:'Result saved',pending:'Not completed',unavailable:'Edition unavailable',candidate:'Review and publication required',startTest:'Start test',resumeTest:'Continue test',retake:'Retake test',results:'Lesson results',result:'Open result',nextLesson:'Next lesson',questions:'Questions',coverage:'Confirmed',note:'Unavailable and unfinished activities do not count as complete. Practice completion is self-reported.',assessment:'Test',practice:'Practice',reflection:'Reflection',coaching:'Coaching exercise',tierB:'Additional'},
 es:{courses:'Todos los cursos',modules:'Módulos',lessons:'Lecciones',activities:'Actividades',tests:'Pruebas',preview:'Vista previa del programa. La participación aún no está abierta.',loading:'Comprobando el estado del curso…',guest:'Inicia sesión para realizar el curso.',signIn:'Iniciar sesión',retry:'Reintentar',error:'No se pudo verificar la acción. Comprueba la conexión y vuelve a intentarlo.',privacy:'Solo para el desarrollo personal. Los resultados no son un diagnóstico ni una evaluación de aptitud laboral. No los uses para decisiones de personal.',consent:'Quiero comenzar la parte disponible y guardar mis resultados personales. No se contabilizarán las pruebas no disponibles.',start:'Comenzar curso',open:'Comenzar lección',resume:'Continuar lección',review:'Abrir lección',back:'Volver a las lecciones',welcome:'Bienvenida',next:'Continuar',finish:'Confirmo que completé esta actividad',completed:'Completado',saved:'Resultado guardado',pending:'Pendiente',unavailable:'Edición no disponible',candidate:'Requiere revisión y publicación',startTest:'Comenzar prueba',resumeTest:'Continuar prueba',retake:'Repetir prueba',results:'Resultados de la lección',result:'Abrir resultado',nextLesson:'Siguiente lección',questions:'Preguntas',coverage:'Confirmado',note:'Las actividades no disponibles o pendientes no se contabilizan. La práctica se confirma personalmente.',assessment:'Prueba',practice:'Práctica',reflection:'Reflexión',coaching:'Ejercicio de coaching',tierB:'Adicional'}
}
export default function DiscoveryCourseHub({locale,outline:previewOutline,released,initialLesson=null,initialTab='feed'}){
 const t={...COPY[locale],...ACCESS[locale]},path='discovery-courses/'+previewOutline.courseId+'/'+locale
 const [snapshot,setSnapshot]=useState(null),[status,setStatus]=useState(released?'loading':'preview'),[lessonId,setLessonId]=useState(null),[welcomed,setWelcomed]=useState(false),[active,setActive]=useState(null),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false),[run,setRun]=useState(null),[tab,setTab]=useState(initialTab)
 const tabIntent=useRef(initialTab)
 const selectTab=next=>{tabIntent.current=next;setTab(next)}
 const setProfileOpen=open=>selectTab(open?'results':'feed')
 const outline=snapshot?.outline||previewOutline,lessons=outline.modules.flatMap(m=>m.lessons)
 const epoch=useRef(0),mounted=useRef(false),owner=useRef(null),inflight=useRef(false),pending=useRef(null)
 const verify=(next,id,expected=null)=>Boolean(next?.accountId===id&&next.courseId===previewOutline.courseId&&next.locale===locale&&next.release===previewOutline.release&&Number.isSafeInteger(next.revision)&&next.revision>=1&&(expected===null||expected===next.revision))
 const verifiedOutline=next=>Boolean(next.outline?.courseId===next.courseId&&next.outline.release===next.release&&next.outline.revision===next.revision&&Array.isArray(next.outline.modules))
 function reset(){epoch.current++;owner.current=null;pending.current=null;inflight.current=false;setSnapshot(null);setRun(null);setProfileOpen(false);setLessonId(null);setActive(null);setWelcomed(false);setConsent(false);setBusy(false);setStatus('guest')}
 async function load({resume=false,returning=null}={}){
  if(!released)return
  const token=++epoch.current
  setStatus('loading');setError(false);setRun(null);setBusy(false);inflight.current=false
  try{
   const boot=await appFetch('bootstrap?view=portrait')
   if(!mounted.current||token!==epoch.current)return
   const id=boot.account.id
   if(owner.current!==id){setSnapshot(null);setLessonId(null);setActive(null);setWelcomed(false);setConsent(false);pending.current=null}
   owner.current=id
   const next=await appFetch(path,undefined,'GET',{accountId:id})
   if(!mounted.current||token!==epoch.current||owner.current!==id)return
   if(!verify(next,id)||!verifiedOutline(next))throw Error('ACCOUNT_CHANGED')
   setSnapshot(next);setStatus('ready')
   if(next.enrolled&&(returning||resume&&tabIntent.current==='feed')){
    const view=discoveryCourseProgress(next)
    const requested=resume?requestedCourseLesson(view,initialLesson):null
    const target=returning?view.lessons.get(returning.lessonId):requested||view.next
    if(target?.drafts.length){
     const placement=target.drafts.includes(returning?.placementId)?returning.placementId:target.drafts[0]
     setLessonId(target.lesson.id);setWelcomed(true);setActive(placement)
    }else if(requested)choose(requested.lesson,requested)
   }
  }catch(e){
   if(!mounted.current||token!==epoch.current)return
   owner.current=null;pending.current=null;setSnapshot(null);setLessonId(null);setActive(null);setWelcomed(false);setConsent(false)
   setStatus(e?.status===401?'guest':e?.code==='DISCOVERY_NOT_RELEASED'?'preview':e?.code==='DISCOVERY_ASSIGNED_LOCALE_MISMATCH'?'language':e?.code==='CONSENT_REQUIRED'?'onboarding':'error')
  }
 }
 useEffect(()=>{
  mounted.current=true;void load({resume:true})
  let channel
  if(released)try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=reset}catch{}
  return()=>{mounted.current=false;epoch.current++;channel?.close()}
 },[released,path,initialLesson]) // eslint-disable-line react-hooks/exhaustive-deps
 const view=status==='ready'&&snapshot?discoveryCourseProgress(snapshot):null
 const {progress,tests,available,completed}=view||{}
 const current=view?.lessons.get(lessonId),lesson=current?.lesson
 const nav=lesson?courseStepNavigation({activities:lesson.activities.map(a=>({id:a.id,method:{kind:a.kind,title:a.title}}))},locale,{completedIds:current.completedIds,availableIds:current.availableIds,welcomed,activePlacementId:active}):null
 const selected=lesson?.activities.find(a=>a.id===nav?.steps[nav.stage-1]?.placementId)
 const choose=(l,target=view?.lessons.get(l?.id))=>{
  setProfileOpen(false);setLessonId(l?.id||null);setActive(target?.drafts[0]||null)
  setWelcomed(target?.action==='resume'||target?.action==='review');setError(false)
 }
 const activityStatus=a=>{
  if(available(a)&&progress.get(a.id)?.currentRunId)return completed(a)?t.retaking:t.draft
  if(completed(a))return a.kind==='assessment'?t.saved:t.completed
  return available(a)?t.pending:t.unavailable
 }
 const partial=coverage=>coverage.canAdvance&&coverage.covered>0&&!coverage.complete
 const statusText=coverage=>partial(coverage)?t.partial:t.coverage
 function activitySuffix(a){
  if(view&&snapshot.enrolled)return ' · '+activityStatus(a)
  if(a.kind!=='assessment')return ''
  if(view)return available(a)?'':' · '+t.unavailable
  return a.held||!a.hasLocalePin?' · '+t.candidate:''
 }
 function lessonSummary(row){
  if(!row||!snapshot.enrolled)return ''
  const {coverage,drafts}=row
  const label=drafts.length?t.draft:partial(coverage)?t.partial:''
  return ' · '+coverage.covered+'/'+coverage.configured+(label?' · '+label:'')
 }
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
    if(next.completed){setActive(null);await load({returning:input});return}
    setRun({courseId:outline.courseId,courseTitle:outline.title,locale,runId:next.runId,placementId:input.placementId,definitionKey:test.definitionKey,edition,navigation:{...nav,lessonId:lesson.id,lessonNumber:lesson.number,activePlacementId:input.placementId},title:lesson.number+'/'+lessons.length+' · '+lesson.title,lessonProgress:{done:lesson.activities.filter(a=>a.kind==='assessment'&&(completed(a)||a.id===input.placementId)).length,total:lesson.activities.filter(a=>a.kind==='assessment'&&(available(a)||completed(a))).length}})
   }else{
    if(!next.enrolled||!verifiedOutline(next))throw Error('DISCOVERY_ASSIGNMENT_UNVERIFIED')
    setSnapshot(next);setActive(null)
    if(input.action==='enroll'){
     const assigned=discoveryCourseProgress(next)
     const target=requestedCourseLesson(assigned,initialLesson)||assigned.next
     setConsent(false);choose(target?.lesson,target)
    }
   }
  }catch(e){if(!mounted.current||token!==epoch.current)return;if(e?.status===401||e?.code==='ACCOUNT_CHANGED'||e.message==='ACCOUNT_CHANGED')reset();else if(['DISCOVERY_STALE_REVISION','DISCOVERY_ASSIGNED_LOCALE_MISMATCH','CONSENT_REQUIRED'].includes(e?.code)){setActive(null);setConsent(false);await load()}else setError(true)}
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
 const index=lessons.findIndex(l=>l.id===lessonId),nextLesson=lessons.slice(index+1).find(l=>view?.lessons.get(l.id)?.action!=='unavailable')
 if(run&&owner.current&&snapshot)return <InlineRunner key={owner.current+':'+run.runId} owner={owner.current} locale={locale} context={run} onReturn={async()=>{setRun(null);setActive(null);await load({returning:{lessonId:lesson.id,placementId:run.placementId}})}}/>

 if(snapshot?.enrolled&&nav&&status==='ready'){
  const title=lesson.number+'/'+lessons.length+' · '+lesson.title
  const footer=nav.stage===1?<button className={frameStyles.primary} type="button" onClick={()=>setWelcomed(true)}>{t.next}</button>:selected?<button type="button" className={frameStyles.primary} disabled={busy||!available(selected)} onClick={()=>selected.kind==='assessment'?launch(selected):void command({action:'complete-activity',lessonId:lesson.id,placementId:selected.id,confirmed:true})}>{selected.kind==='assessment'?progress.get(selected.id)?.currentRunId?t.resumeTest:completed(selected)?t.retake:t.startTest:completed(selected)?t.next:t.finish}</button>:<button className={frameStyles.primary} type="button" onClick={()=>{choose(nextLesson);if(!nextLesson)setProfileOpen(true)}}>{nextLesson?t.nextLesson:PROFILE_LABEL[locale]}</button>
  return <DiscoveryGoldenFrame locale={locale} courseTitle={outline.title} title={title} stage={nav.stage} stageLabels={nav.labels} completed={nav.completed} compactCourse namedSteps stepKey={lesson.id+':'+nav.stage} onExit={()=>choose(null)} exitLabel={t.back} exitDisabled={busy} footer={footer} selectableStages={busy?[]:nav.selectableStages} onStageSelect={stage=>{const step=nav.steps[stage-1];if(!step)return;setWelcomed(stage!==1);setActive(step.placementId||null)}}>
   <h1>{nav.stage===1?t.welcome:selected?selected.title:t.results}</h1>
   {nav.stage===1?<><p>{lesson.title}</p>{lesson.activities.map(a=><div key={a.id}>
     <p>{a.title} · {t[a.kind]}{!available(a)?' · '+t.unavailable:''}</p>
     {!available(a)&&a.reflection&&<>
      <p>{OPTIONAL_REFLECTION[locale].label}</p><p>{OPTIONAL_REFLECTION[locale].note}</p>
      <Link className={styles.refresh} href={a.reflection.href} prefetch={false} target="_blank" rel="noopener noreferrer"
       aria-label={a.reflection.title+' ('+OPTIONAL_REFLECTION[locale].newTab+')'}>{a.reflection.title}</Link>
     </>}
    </div>)}</>:selected?<><p>{t[selected.kind]}{selected.tier==='B'?' · '+t.tierB:''}</p>{selected.kind==='assessment'?<><p>{t.questions}: {selected.questionCount}</p><p>{t.privacy}</p></>:<p>{selected.instructions}</p>}</>:<><p>{statusText(nav.coverage)} · {nav.coverage.covered}/{nav.coverage.configured}</p><p>{t.note}</p>{lesson.activities.map(a=><div key={a.id}><strong>{a.title}</strong><p>{activityStatus(a)}</p>{progress.get(a.id)?.linkedResult&&<Link className={styles.refresh} href={businessResultHref(locale,progress.get(a.id).linkedResult.id,lesson.number)} prefetch={false}>{t.result}</Link>}</div>)}</>}
   {alert}
  </DiscoveryGoldenFrame>
 }
 return <main className={"hh-app "+styles.page} data-discovery-course={outline.courseId}>
  <section className={styles.panel}><Link className={styles.refresh} style={{width:'fit-content'}} href={'/'+locale+'/app/daybook/courses'} prefetch={false}>{t.courses}</Link><h1 style={{font:'700 26px/1.18 Georgia,serif',margin:'16px 0 10px'}}>{outline.title}</h1><p>{t.modules}: {outline.totals.modules} · {t.lessons}: {outline.totals.lessons} · {t.activities}: {outline.totals.activities} · {({ru:'Тестов в плане',en:'Tests in the plan',es:'Pruebas previstas'})[locale]}: {outline.totals.tests}</p><p>{t.privacy}</p></section>
  <CourseTabs locale={locale} courseId={outline.courseId} tab={tab} label={outline.title} disabled={busy} onSelect={selectTab}/>
  {tab==='feed'&&<><section className={styles.panel}>
   {status==='guest'&&outline.totals.tests>0&&!lessons.some(l=>l.activities.some(a=>a.kind==='assessment'&&a.hasLocalePin&&!a.held))&&<p>{t.practiceOnly}</p>}
   {status==='preview'&&<><p>{t.preview}</p>{outline.courseId==='business-efficiency'&&<Link className={styles.action} href={'/'+locale+'/my-coach/programs/professional-discovery'} prefetch={false}>{t.offline}</Link>}</>}
   {status==='loading'&&<p aria-live="polite">{t.loading}</p>}
   {status==='language'&&<><p role="status">{t.language}</p>{Object.entries(LANGUAGES).filter(([lang])=>lang!==locale).map(([lang,name])=>
    <Link key={lang} href={'/'+lang+'/app/daybook/courses/'+outline.courseId} className={styles.refresh} lang={lang} prefetch={false}>{name}</Link>)}</>}
   {(status==='guest'||status==='onboarding')&&<><p>{t[status]}</p><ProgramStartLink locale={locale} program="business-efficiency" className={styles.action}>{status==='guest'?t.signIn:({ru:'Завершить настройку',en:'Finish setup',es:'Completar configuración'})[locale]}</ProgramStartLink> <button onClick={()=>void load({resume:true})}>{t.retry}</button></>}
   {status==='error'&&<><p role="alert">{t.error}</p><button onClick={()=>void load({resume:true})}>{t.retry}</button></>}
   {view&&<>
    <p>{t.available} · {view.availableTests}/{outline.totals.tests} · {t.exercises} · {outline.totals.activities-outline.totals.tests}</p>
    {!view.availableTests&&outline.totals.tests>0&&outline.totals.activities>outline.totals.tests&&<p>{t.practiceOnly}</p>}
    {!snapshot.enrolled&&view.coverage.outstanding===0&&<p>{t.unavailable}</p>}
    {!snapshot.enrolled&&view.coverage.outstanding>0&&<><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</label>
     <button className={styles.action} disabled={!consent||busy} onClick={()=>void command({action:'enroll',consent:true,acceptUnavailable:true})}>{t.start}</button></>}
    {snapshot.enrolled&&<>
     <p>{statusText(view.coverage)} · {view.coverage.covered}/{view.coverage.configured}</p>
     {view.next&&<button className={styles.action} type="button" disabled={busy} onClick={()=>choose(view.next.lesson)}>{t[view.next.action]} {view.next.lesson.number}</button>}

    </>}
   </>}{alert}
  </section>
  {outline.modules.map((m,i)=><section className={styles.panel} key={m.id}><h2>{i+1}. {m.title}</h2>{m.lessons.map(l=>{
   const row=view?.lessons.get(l.id)
   return <details key={l.id}><summary>{l.number}. {l.title}{lessonSummary(row)}</summary>
    {l.activities.map(a=><p key={a.id}>{a.title} · {t[a.kind]}{a.questionCount?' · '+t.questions+': '+a.questionCount:''}
     {activitySuffix(a)}</p>)}
    {row&&snapshot.enrolled&&<button type="button" className={styles.action} style={{width:'100%',background:'#18764d',color:'#fff'}} disabled={busy||row.action==='unavailable'} onClick={()=>choose(l)}>{t[row.action]}</button>}
   </details>
  })}</section>)}</>}
  {tab==='results'&&(snapshot?.enrolled&&owner.current&&status==='ready'?<CourseProfile key={owner.current+':'+outline.courseId+':'+outline.revision} owner={owner.current} locale={locale} courseId={outline.courseId} release={outline.release} revision={outline.revision} embedded onExit={()=>setProfileOpen(false)}/>:<section className={pathStyles.report}><p>{(COURSE_TAB_COPY[locale]||COURSE_TAB_COPY.en).resultsUnavailable}</p><button type="button" className={pathStyles.courseInfoAction} onClick={()=>selectTab('feed')}>{(COURSE_TAB_COPY[locale]||COURSE_TAB_COPY.en).back}</button></section>)}
  {(tab==='tests'||tab==='analysis')&&<CourseAbout locale={locale} professional tab={tab} onResults={()=>selectTab('results')} modules={tab==='tests'?outline.modules.map(m=>({id:m.id,title:m.title,lessons:m.lessons.map(l=>({id:l.id,title:l.title,tests:l.activities.filter(a=>a.kind==='assessment').map(a=>({id:a.id,title:a.title,detail:a.questionCount?t.questions+': '+a.questionCount:null,status:view?(completed(a)?'measured':available(a)?'available':'pending'):a.held||!a.hasLocalePin?'pending':'unknown'}))}))})):[]}/>}
 </main>
}
