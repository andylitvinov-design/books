'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {appFetch} from '@/lib/app/client-fetch'
import {compileV16RussianCourse} from '@/lib/app/personality-v16-russian-release.mjs'
import {v16LessonNavigation} from '@/lib/app/personality-v16-lesson-navigation.mjs'
import {v16SourceQuery} from '@/lib/app/personality-v16-source-route.mjs'
import PersonalityV16LessonFrame from './personality-v16-lesson-frame'
import styles from './self-discovery.module.css'

export default function PersonalityV16RussianHub({initialLesson=null,initialPractice=false}){
 const router=useRouter(),epoch=useRef(0),pending=useRef(null),mounted=useRef(false),ownerRef=useRef(null)
 const [owner,setOwner]=useState(null),[snapshot,setSnapshot]=useState(null),[status,setStatus]=useState('loading'),[busy,setBusy]=useState(false),[error,setError]=useState(null)
 const [lesson,setLesson]=useState(initialLesson),[welcomed,setWelcomed]=useState(initialPractice),[active,setActive]=useState(null),[showResults,setShowResults]=useState(false),[consent,setConsent]=useState(false)
 async function load(){
  const token=++epoch.current
  setStatus('loading');setError(null);setBusy(false)
  try{
   const boot=await appFetch('bootstrap?view=portrait')
   if(!mounted.current||token!==epoch.current)return
   const id=boot.account.id
   ownerRef.current=id;setOwner(id)
   const next=await appFetch('self-discovery-v16',undefined,'GET',{accountId:id})
   if(!mounted.current||token!==epoch.current||ownerRef.current!==id)return
   if(next.assignment?.accountId!==id)throw Error('ACCOUNT_CHANGED')
   setSnapshot(next);setStatus('ready')
  }catch(e){
   if(!mounted.current||token!==epoch.current)return
   ownerRef.current=null;setOwner(null);setSnapshot(null)
   setStatus(e?.status===401?'guest':e?.code==='V16_NOT_RELEASED'?'unavailable':'error')
  }
 }
 useEffect(()=>{
  mounted.current=true;void load()
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=()=>{epoch.current++;ownerRef.current=null;setOwner(null);setSnapshot(null);setStatus('guest');pending.current=null;setBusy(false)}}catch{}
  return()=>{mounted.current=false;epoch.current++;channel?.close()}
 },[]) // eslint-disable-line react-hooks/exhaustive-deps
 const course=useMemo(()=>snapshot?compileV16RussianCourse(snapshot.assignment):null,[snapshot])
 const batteryLesson=snapshot?.battery.modules.flatMap(m=>m.lessons).find(l=>l.number===lesson)
 const progress=new Map((snapshot?.progress||[]).map(p=>[p.placementId,p]))
 const nav=batteryLesson&&course&&snapshot.enrolled?v16LessonNavigation(course,lesson,'ru',{assignedRevision:course.number,welcomed,activePlacementId:active,showResults,owner,results:snapshot.progress.flatMap(p=>p.linkedResult?[p.linkedResult]:[]),verify:()=>true,availablePlacementIds:batteryLesson.tests.filter(t=>t.available).map(t=>t.placementId),navigationLocked:busy}):null
 const selected=batteryLesson?.tests.find(t=>t.placementId===nav?.activePlacementId)
 const chooseLesson=number=>{setLesson(number);setWelcomed(false);setActive(null);setShowResults(false);setError(null)}
 const leaveLesson=()=>{setLesson(null);setActive(null);setShowResults(false);setError(null)}
 async function command(input){
  if(busy||!owner||ownerRef.current!==owner)return
  const token=epoch.current,id=owner
  setBusy(true);setError(null)
  try{
   const next=await appFetch('self-discovery-v16',input,'POST',{accountId:id})
   if(!mounted.current||token!==epoch.current||ownerRef.current!==id)return
   if(input.action==='enroll'){
    if(next.assignment?.accountId!==id||!next.enrolled)throw Error('V16_ASSIGNMENT_UNVERIFIED')
    setSnapshot(next);setConsent(false);chooseLesson(1)
   }else{
    if(!next.runId||next.definitionId!==input.definitionId||next.catalogRelease!==input.catalogRelease||next.revision!==input.assignedRevision)throw Error('V16_RUN_UNVERIFIED')
    pending.current=null
    if(next.completed){await load();return}
    router.push('/ru/app/runs/'+encodeURIComponent(next.runId)+'?mode=guided&'+v16SourceQuery(lesson))
   }
  }catch(e){
   if(!mounted.current||token!==epoch.current)return
   if(e?.status===401||e?.code==='ACCOUNT_CHANGED'){epoch.current++;ownerRef.current=null;setOwner(null);setSnapshot(null);setStatus('guest');pending.current=null}
   else setError('Не удалось подтвердить действие. Повторите попытку: сохранённые результаты не будут изменены.')
  }finally{if(mounted.current&&token===epoch.current)setBusy(false)}
 }
 function launch(test){
  if(!test?.preferredEditionId||busy)return
  const key=snapshot.assignment.catalogRelease+':'+course.number+':'+test.placementId+':'+test.preferredEditionId
  const operationId=pending.current?.key===key?pending.current.operationId:crypto.randomUUID()
  pending.current={key,operationId}
  void command({action:'launch',assignedRevision:course.number,catalogRelease:snapshot.assignment.catalogRelease,lessonId:batteryLesson.id,placementId:test.placementId,definitionId:test.preferredEditionId,operationId,consent:true})
 }
 const errorNode=error?<p role="alert">{error}</p>:null
 if(status!=='ready')return <main className="hh-app"><section className="hh-panel" aria-live="polite"><h1>Самопознание V16.0</h1><p>{status==='loading'?'Проверяем ваш кабинет…':status==='guest'?'Войдите в личный кабинет.':status==='unavailable'?'Русская версия ещё не опубликована.':'Не удалось подтвердить состояние курса.'}</p>{status==='guest'?<Link href="/ru/app/portrait" prefetch={false}>Войти в кабинет</Link>:status==='error'?<button onClick={()=>void load()}>Повторить</button>:null}<Link href="/ru/app/daybook/self-discovery?version=13" prefetch={false}>Действующий курс</Link></section></main>
 if(!snapshot.enrolled||!nav)return <main className="hh-app"><section className={styles.panel}><h1>Моё самопознание</h1><p>4 модуля · 16 занятий · 48 тестов · 398 вопросов</p><p>Язык опросников — русский. Это самопроверка, а не диагноз. Переводы HH не прошли независимую психометрическую валидацию.</p><p>Доступно русских методик: {snapshot.battery.totals.available}/{snapshot.battery.totals.tests}.</p>{!snapshot.enrolled&&<><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Хочу начать курс и сохранять личные результаты в кабинете.</label><button type="button" className="hh-primary" disabled={!consent||busy||snapshot.battery.totals.available!==snapshot.battery.totals.tests} onClick={()=>void command({action:'enroll',consent:true})}>Начать курс</button></>}{errorNode}</section>{snapshot.battery.modules.map(module=><section key={module.id} className={styles.panel}><h2>{module.title}</h2>{module.lessons.map(l=><div key={l.id}><button className="hh-secondary" type="button" disabled={!snapshot.enrolled||busy} onClick={()=>chooseLesson(l.number)}>{l.number}. {l.title} · {l.tests.filter(t=>progress.get(t.placementId)?.linkedResult).length}/{l.tests.length}</button></div>)}</section>)}</main>
 const onNavigate=target=>{if(target.kind==='welcome'){setWelcomed(false);setActive(null);setShowResults(false)}else if(target.kind==='results'){setWelcomed(true);setActive(null);setShowResults(true)}else if(target.kind==='test'){setWelcomed(true);setActive(target.placementId);setShowResults(false)}}
 const footer=nav.stage===1?<button className="hh-primary" type="button" onClick={()=>setWelcomed(true)}>Продолжить</button>:selected?<button type="button" className="hh-primary" disabled={!selected.preferredEditionId||busy} onClick={()=>launch(selected)}>{progress.get(selected.placementId)?.currentRunId?'Продолжить тест':progress.get(selected.placementId)?.linkedResult?'Повторить тест':'Начать тест'}</button>:<button type="button" className="hh-primary" onClick={leaveLesson}>К занятиям</button>
 return <PersonalityV16LessonFrame locale="ru" title={lesson+'/16 · '+batteryLesson.title} navigation={nav} onNavigate={onNavigate} onExit={leaveLesson} exitLabel="К занятиям" exitDisabled={busy} footer={footer}>
  <h1>{nav.stage===1?'Приветствие':selected?selected.displayName:'Результаты занятия'}</h1>
  {nav.stage===1?<><p>Сегодня исследуем тему «{batteryLesson.title}». Отвечайте спокойно, в своём темпе.</p>{batteryLesson.tests.map(t=><p key={t.placementId}>{t.displayName} · {t.questionCount} вопросов</p>)}</>:selected?<><p>{selected.questionCount} вопросов · Русский язык</p><p>Выберите ответы, которые лучше всего отражают ваш опыт. Здесь нет правильных и неправильных ответов.</p>{selected.definitionKey==='phq-9'&&<p>Включает вопрос о безопасности. Ответы не отслеживаются специалистом в реальном времени. Можно прекратить прохождение.</p>}{!selected.available&&<p>Русская редакция пока не допущена.</p>}</>:<><p>Подтверждено в курсе: {nav.coverage.covered}/{nav.coverage.configured}. Неизмеренные тесты не считаются завершёнными.</p>{batteryLesson.tests.map(t=>{const p=progress.get(t.placementId);return <div key={t.placementId}><strong>{t.displayName}</strong><p>{p?.linkedResult?'Результат сохранён':p?.historicalResult?'Есть личное измерение вне этого курса':p?.currentRunId?'Тест начат':t.available?'Не измерено':'Пока недоступно'}</p>{(p?.linkedResult||p?.historicalResult)&&<Link href={'/ru/app/results/'+encodeURIComponent((p.linkedResult||p.historicalResult).id)+'?'+v16SourceQuery(lesson)} prefetch={false}>Открыть результат</Link>}</div>})}</>}
  {errorNode}
 </PersonalityV16LessonFrame>
}
