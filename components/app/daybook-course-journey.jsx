import Link from 'next/link'
import {Check,Leaf,Play} from 'lucide-react'
import styles from './my-page-daybook.module.css'

export const JOURNEY_COPY={
 en:{progress:'Course Progress',completed:'completed',journey:'Course Journey',sessions:'sessions',session:'Session',current:'CURRENT',live:'Live Video Session',coach:'With your coach',practice:'Practice Exercises',guided:'Step-by-step practice',done:'Completed',ready:'Ready to start',resume:'Continue',next:'Up next',unknown:'Progress not yet available',retry:'Retry'},
 ru:{progress:'Прогресс курса',completed:'пройдено',journey:'Путь курса',sessions:'занятий',session:'Занятие',current:'ТЕКУЩЕЕ',live:'Видеосессия',coach:'С вашим коучем',practice:'Практические упражнения',guided:'Пошаговая практика',done:'Выполнено',ready:'Можно начать',resume:'Продолжить',next:'Впереди',unknown:'Прогресс пока неизвестен',retry:'Повторить'},
 es:{progress:'Progreso del curso',completed:'completadas',journey:'Tu recorrido',sessions:'sesiones',session:'Sesión',current:'ACTUAL',live:'Sesión de vídeo en vivo',coach:'Con tu coach',practice:'Ejercicios prácticos',guided:'Práctica paso a paso',done:'Completado',ready:'Listo para empezar',resume:'Continuar',next:'A continuación',unknown:'Progreso aún no disponible',retry:'Reintentar'}
}
const PORTRAITS={mira:'mira-still.webp',harry:'harry-soft-still.webp',sofia:'sofia-still.webp',alex:'alex-still.webp',merlin:'merlin-still.webp',genie:'genie-photo.webp',max:'max-still.webp'}

function JourneyMark({done}){
 return <span className={styles.journeyMark} data-done={done===true} aria-hidden="true">{done===true?<Check size={22} strokeWidth={3}/>:<Play size={18} fill="currentColor"/>}</span>
}
export default function DaybookCourseJourney({locale,sessions,progress,selected,active,loading,failed,onRetry}){
 const t=JOURNEY_COPY[locale]||JOURNEY_COPY.en
 return <section className={styles.journey} aria-label={t.journey} data-daybook-course-journey data-daybook-practice>
  <div className={styles.journeyHeading}><h2><Leaf size={25} aria-hidden="true"/>{t.journey}</h2><span>{sessions.length} {t.sessions}</span></div>
  {loading?<p role="status" className={styles.journeyNotice}>{t.unknown}</p>:failed?<p role="status" className={styles.journeyNotice}>{t.unknown} <button type="button" onClick={onRetry}>{t.retry}</button></p>:null}
  {sessions.map(s=>{
   const status=progress.rows.find(row=>row.number===s.number),isCurrent=s.number===active&&!status.complete,isSelected=s.number===selected
   const exercise=s.practices[0],portrait=PORTRAITS[s.coachId],sessionTitle=s.sessionTitle||exercise?.title||s.title
   const liveStatus=status.live===true?t.done:status.live===null?t.unknown:s.notes?.length?t.resume:isCurrent?t.ready:t.next
   const practiceStatus=status.practice===true?t.done:status.practice===null?t.unknown:isCurrent&&status.live===true?t.ready:t.next
   return <article className={styles.journeySession} id={'daybook-course-session-'+s.number} key={s.lessonId||s.coachId||s.number} data-journey-session={s.number} data-journey-lesson={s.lessonId} data-journey-coach={s.coachId} data-current={isCurrent}>
    <div className={styles.journeySessionHeading}><h3>{t.session} {s.number} · {sessionTitle}</h3>{isCurrent&&<small>{t.current}</small>}</div>
    <Link href={s.sessionHref} prefetch={false} aria-label={s.title+' · '+t.live+' · '+liveStatus} className={styles.journeyCard+' '+styles.journeyLive} data-journey-step="live" data-complete={status.live===null?'unknown':String(status.live)} data-active-step={isCurrent&&status.live!==true} data-daybook-resume={isSelected?'true':undefined} data-daybook-session-kind="live">
     {portrait?<span className={styles.journeyPhoto} aria-hidden="true"><img alt="" src={'/images/holistic-house/my-coach-motion/'+portrait} loading={s.number<=2?'eager':'lazy'} decoding="async"/></span>:<span className={styles.journeyPhoto} aria-hidden="true"/>}
     <span className={styles.journeyCopy}><strong>{sessionTitle}</strong><span>{t.live}{s.coachName?' · '+s.coachName:''}</span><small>{liveStatus}</small></span><JourneyMark done={status.live}/>
    </Link>
    <span className={styles.journeyConnector} aria-hidden="true"/>
    {exercise?.href&&<Link href={exercise.href} prefetch={false} aria-label={s.title+' · '+t.practice+' · '+practiceStatus} className={styles.journeyCard+' '+styles.journeyExercise} data-journey-step="practice" data-coach={s.coachId} data-complete={status.practice===null?'unknown':String(status.practice)} data-active-step={isCurrent&&status.live===true&&status.practice!==true} data-daybook-task={isSelected?'exercise':undefined} data-goal-practice={exercise.number} data-practice-complete={status.practice===null?'unknown':String(status.practice)}>
     <span className={styles.journeyArt} aria-hidden="true"/><span className={styles.journeyCopy}><strong>{exercise.title||sessionTitle}</strong><span>{t.practice}{exercise.exerciseCount?' · '+exercise.exerciseCount+' '+({ru:'упр.',en:'exercises',es:'ejercicios'})[locale]:''}</span><small>{practiceStatus}</small></span><JourneyMark done={status.practice}/>
    </Link>}
   </article>
  })}
 </section>
}
