'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {loadCoachPracticeReview,coachPracticeReviewScope} from '@/lib/app/coach-practice-review.mjs'
import {expressRelaxLesson} from '@/lib/coaching/express-relax.mjs'
import styles from './coach-practice-review.module.css'

const COPY={
 en:{title:'Before your next session',intro:'Review your previous practice privately, if you wish.',load:'Review my practice',loading:'Checking your saved practice…',error:'Could not verify your saved practice. You can still start the session.',retry:'Try again',empty:'No verified previous practice result for this session.',previous:'Previous session',before:'Before',after:'After',attempts:'Saved attempts',exercises:'Independent exercises',homework:'Reviewed-session homework',unverified:'Some records could not be verified. Review them in Daybook.',privacy:'Only you see this review here. It is not sent to the voice model and does not give course credit.',open:'Open Daybook',question:'What would you like to take into today’s session?',keep:'Keep a useful approach',change:'Try a different approach',skip:'Start fresh',chosenKeep:'If you wish, retain what felt helpful. There is no need to repeat anything automatically.',chosenChange:'Choose a gentle alternative only if it feels right. Stop if uncomfortable.',chosenSkip:'You can start fresh at your own pace.',avoid:'Do not repeat a method that felt uncomfortable or increased tension. Choose rest or a different gentle approach if you wish.',completed:'Saved practice result',stopped:'Practice stopped',declined:'Practice declined',pending:'No independent result recorded yet',in_progress:'Practice in progress',useful:'Useful',neutral:'Neutral',uncomfortable:'Uncomfortable',reflect:'What felt useful, and what would you change? There is no required improvement.',optional:'Practice is optional. You may continue with the next session.',noPressure:'There is no obligation to repeat. Continue only if you wish.'},
 ru:{title:'Перед следующей сессией',intro:'Если хотите, посмотрите результат предыдущей практики — только для себя.',load:'Проверить мою практику',loading:'Проверяем сохранённую практику…',error:'Не удалось подтвердить сохранённую практику. Вы всё равно можете начать сессию.',retry:'Повторить',empty:'Для этой сессии нет подтверждённого результата предыдущей практики.',previous:'Предыдущая сессия',before:'Было',after:'Стало',attempts:'Сохранённые попытки',exercises:'Самостоятельные упражнения',homework:'Задания проверенной сессии',unverified:'Некоторые записи не удалось подтвердить. Проверьте их в Daybook.',privacy:'Этот обзор видите только вы. Он не передаётся голосовой модели и не засчитывает сессию.',open:'Открыть Daybook',question:'Что хотите учесть в сегодняшней сессии?',keep:'Сохранить полезный подход',change:'Попробовать другой подход',skip:'Начать с чистого листа',chosenKeep:'Если хотите, сохраните то, что было полезно. Ничего не нужно повторять автоматически.',chosenChange:'Выберите мягкую альтернативу, если она вам подходит. При дискомфорте остановитесь.',chosenSkip:'Можно начать заново в своём темпе.',avoid:'Не повторяйте метод, если он вызвал дискомфорт или усилил напряжение. При желании выберите отдых или другой мягкий подход.',completed:'Сохранённый результат практики',stopped:'Практика остановлена',declined:'Практика отклонена',pending:'Самостоятельный результат пока не записан',in_progress:'Практика в процессе',useful:'Полезно',neutral:'Нейтрально',uncomfortable:'Некомфортно',reflect:'Что было полезно, а что хотелось бы изменить? Не нужно добиваться обязательного улучшения.',optional:'Практика добровольная. Можно перейти к следующей сессии.',noPressure:'Повторять упражнение необязательно. Продолжайте, если хотите.'},
 es:{title:'Antes de tu próxima sesión',intro:'Si quieres, revisa en privado el ejercicio anterior.',load:'Revisar mi práctica',loading:'Comprobando la práctica guardada…',error:'No se pudo verificar la práctica guardada. Puedes iniciar la sesión igualmente.',retry:'Reintentar',empty:'No hay un resultado anterior verificado para esta sesión.',previous:'Sesión anterior',before:'Antes',after:'Después',attempts:'Intentos guardados',exercises:'Ejercicios independientes',homework:'Tareas de la sesión revisada',unverified:'No se pudieron verificar algunos registros. Revísalos en Daybook.',privacy:'Solo tú ves esta revisión aquí. No se envía al modelo de voz ni acredita una sesión.',open:'Abrir Daybook',question:'¿Qué quieres tener en cuenta hoy?',keep:'Conservar un enfoque útil',change:'Probar otro enfoque',skip:'Empezar de nuevo',chosenKeep:'Si quieres, conserva lo que te resultó útil. No hace falta repetir nada automáticamente.',chosenChange:'Elige una alternativa suave solo si te resulta adecuada. Para si sientes molestias.',chosenSkip:'Puedes empezar de nuevo a tu ritmo.',avoid:'No repitas un método que te resultó incómodo o aumentó la tensión. Si quieres, descansa o elige otro enfoque suave.',completed:'Resultado de práctica guardado',stopped:'Práctica detenida',declined:'Práctica rechazada',pending:'Todavía no hay un resultado independiente registrado',in_progress:'Práctica en curso',useful:'Útil',neutral:'Neutral',uncomfortable:'Incómoda',reflect:'¿Qué fue útil y qué cambiarías? No es necesario mejorar.',optional:'La práctica es opcional. Puedes continuar con la siguiente sesión.',noPressure:'No tienes que repetirla. Continúa solo si quieres.'}
}
const CONTINUITY={
 en:{comfortable:'Comfortable',independent:'Current independent exercises: saved self-reports',usefulness:'Most recent reported usefulness',voice:'Previous voice session self-rating',correction:'Your latest private correction',correctionUnavailable:'A correction could not be verified. Review the original protocol before reusing its result.',reviewAgain:'Review your updated note and confirm what is relevant today. No previous practice or goal is carried forward automatically.',refresh:'Refresh review'},
 ru:{comfortable:'Комфортно',independent:'Новые самостоятельные упражнения: сохранённые самоотчёты',usefulness:'Последняя самооценка полезности',voice:'Самооценка предыдущей голосовой сессии',correction:'Ваша последняя личная корректировка',correctionUnavailable:'Не удалось подтвердить корректировку. Проверьте протокол перед использованием прежних результатов.',reviewAgain:'Учитывайте уточнение и заново определите, что актуально сегодня. Предыдущая практика или цель не переносится автоматически.',refresh:'Обновить обзор'},
 es:{comfortable:'Cómodo',independent:'Ejercicios independientes actuales: autorregistros guardados',usefulness:'Última utilidad autoinformada',voice:'Autoevaluación de la sesión de voz anterior',correction:'Tu última corrección privada',correctionUnavailable:'No se pudo verificar una corrección. Revisa el protocolo antes de reutilizar el resultado.',reviewAgain:'Revisa tu nota actualizada y confirma qué es relevante hoy. No se traslada automáticamente una práctica ni una meta anterior.',refresh:'Actualizar revisión'}}
export default function CoachPracticeReview({accountId,locale='en',intent}){
 const scope=coachPracticeReviewScope(intent)
 if(!accountId||!scope)return null
 return <Review key={accountId+':'+scope.kind+':'+(scope.previous||scope.runId)+':'+(scope.session||scope.day)} accountId={accountId} locale={locale} scope={scope}/>
}
function Review({accountId,locale='en',scope}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],c=CONTINUITY[lang]
 const [view,setView]=useState({phase:'idle'}),[choice,setChoice]=useState(null)
 const active=useRef(null)
 useEffect(()=>{
  // Reopen explicitly after backgrounding or sign-out; do not retain private
  // correction text in an unattended greeting or stale browser history.
  const clear=()=>{active.current?.abort();active.current=null;setView({phase:'idle'});setChoice(null)}
  const visibility=()=>{if(document.visibilityState==='hidden')clear()}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')clear()}}catch{}
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',clear)
  return()=>{active.current?.abort();active.current=null;channel?.close();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',clear)}
 },[])
 async function load(){
  if(active.current)return
  const abort=new AbortController();active.current=abort
  setView({phase:'loading'});setChoice(null)
  try{
   const value=await loadCoachPracticeReview(appFetch,accountId,scope,lang,abort.signal)
   if(active.current===abort&&!abort.signal.aborted)setView({phase:'ready',value})
  }catch{if(active.current===abort&&!abort.signal.aborted)setView({phase:'error'})}
  finally{if(active.current===abort)active.current=null}
 }
 const value=view.phase==='ready'?view.value:null
 const isExpress=scope.kind==='express-relax'
 const href='/'+lang+'/app/daybook?program='+scope.kind+(scope.kind==='clarity'?'&courseRunId='+encodeURIComponent(scope.runId)+'&clarityDay='+(scope.day-1):'')
 const reflection=value?.direction==='avoid'?t.avoid:value?.direction==='reflect'?t.reflect:value?.direction==='no-pressure'?t.noPressure:value?.direction==='optional'?t.optional:value?.direction==='keep'?t.chosenKeep:null
 return <section className={styles.review} data-coach-practice-review>
  <h2>{t.title}</h2>
  {view.phase==='idle'&&<><p>{t.intro}</p><button type="button" className={styles.primary} onClick={()=>void load()}>{t.load}</button></>}
  {view.phase==='loading'&&<p role="status">{t.loading}</p>}
  {view.phase==='error'&&<><p role="alert">{t.error}</p><button type="button" className={styles.primary} onClick={()=>void load()}>{t.retry}</button></>}
  {view.phase==='ready'&&!value&&<p>{t.empty}</p>}
  {value&&<div className={styles.body} data-practice-review-kind={value.kind}>
   <strong>{t.previous} {value.previous}{isExpress?' · '+(expressRelaxLesson(value.coachId)?.title?.[lang]||''):''}</strong>
   {isExpress?<><p>{value.status==='avoid'?t.avoid:t[value.status]}</p>{value.currentEdition&&(value.before!==null||value.after!==null)&&<small>{c.voice}</small>}{(value.before!==null||value.after!==null)&&<div className={styles.scores}><span>{t.before}<b>{value.before===null?'—':value.before+'/10'}</b></span><span>{t.after}<b>{value.after===null?'—':value.after+'/10'}</b></span></div>}{value.feedback&&<p>{t[value.feedback]||c[value.feedback]}</p>}{value.independent&&<p>{c.independent}: <strong>{value.independent.count}</strong>{value.independent.usefulness!==null&&<><br/>{c.usefulness}: <strong>{value.independent.usefulness}/10</strong></>}</p>}{value.attempts>0&&<small>{t.attempts}: {value.attempts}</small>}</>:<><p>{t.exercises}: <strong>{value.exercises}/{value.exerciseTotal}</strong></p>{value.homeworkTotal>0&&<p>{t.homework}: <strong>{value.homeworkDone}/{value.homeworkTotal}</strong></p>}{value.unverified>0&&<p role="status">{t.unverified}</p>}</>}
   {value.correction&&<section><h3>{c.correction}</h3>{value.correction.status==='available'?<p lang={value.correction.locale} style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{value.correction.text}</p>:<p role="status">{c.correctionUnavailable}</p>}<p>{c.reviewAgain}</p></section>}
   {reflection&&value.status!=='avoid'&&<p>{reflection}</p>}
   <fieldset><legend>{t.question}</legend>{(['avoid','unknown'].includes(value.direction)?['change','skip']:['keep','change','skip']).map(id=><button type="button" key={id} aria-pressed={choice===id} onClick={()=>setChoice(id)}>{t[id]}</button>)}</fieldset>
   {choice&&<p role="status">{t[choice==='keep'?'chosenKeep':choice==='change'?'chosenChange':'chosenSkip']}</p>}
  </div>}
  {view.phase==='ready'&&<button type="button" className={styles.primary} onClick={()=>void load()}>{c.refresh}</button>}
  {view.phase!=='idle'&&<Link href={href} prefetch={false}>{t.open}</Link>}
  <small>{t.privacy}</small>
 </section>
}
