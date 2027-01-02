import Link from 'next/link'
import {Check,ChevronRight,Headphones,Leaf,Play} from 'lucide-react'
import styles from './my-page-daybook.module.css'
import {daybookExpressSessionCaption} from '@/lib/app/my-page-daybook.mjs'

export const JOURNEY_COPY={
 en:{progress:'Course Progress',completed:'completed',journey:'Course Journey',sessions:'sessions',session:'Session',current:'CURRENT',live:'Coach session',coach:'With your coach',practice:'Practice Exercises',guided:'Step-by-step practice',done:'Completed',ready:'Ready to start',resume:'Continue',next:'Up next',unknown:'Progress not yet available',retry:'Retry'},
 ru:{progress:'Прогресс курса',completed:'пройдено',journey:'Путь курса',sessions:'занятий',session:'Занятие',current:'ТЕКУЩЕЕ',live:'Сессия с коучем',coach:'С вашим коучем',practice:'Практические упражнения',guided:'Пошаговая практика',done:'Выполнено',ready:'Можно начать',resume:'Продолжить',next:'Впереди',unknown:'Прогресс пока неизвестен',retry:'Повторить'},
 es:{progress:'Progreso del curso',completed:'completadas',journey:'Tu recorrido',sessions:'sesiones',session:'Sesión',current:'ACTUAL',live:'Sesión con tu coach',coach:'Con tu coach',practice:'Ejercicios prácticos',guided:'Práctica paso a paso',done:'Completado',ready:'Listo para empezar',resume:'Continuar',next:'A continuación',unknown:'Progreso aún no disponible',retry:'Reintentar'}
}
const CARD_COPY={
 en:{practice:'Practice',start:'Start',open:'Open',review:'Review',exercises:n=>n+' '+(n===1?'exercise':'exercises'),unknown:'Status unknown'},
 ru:{practice:'Практика',start:'Начать',open:'Открыть',review:'Просмотр',exercises:n=>n+' '+(n%10===1&&n%100!==11?'упражнение':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'упражнения':'упражнений'),unknown:'Статус неизвестен'},
 es:{practice:'Práctica',start:'Empezar',open:'Abrir',review:'Revisar',exercises:n=>n+' '+(n===1?'ejercicio':'ejercicios'),unknown:'Estado desconocido'}
}
const PORTRAITS={mira:'mira-still.webp',harry:'harry-soft-still.webp',sofia:'sofia-still.webp',alex:'alex-still.webp',merlin:'merlin-still.webp',genie:'genie-photo.webp',max:'max-still.webp'}

function JourneyMark({done,practice=false}){
 return <span className={styles.journeyMark} data-done={done===true} aria-hidden="true">{done===true?<Check size={22} strokeWidth={3}/>:practice?<Headphones size={21}/>:<Play size={20} fill="currentColor"/>}</span>
}
export default function DaybookCourseJourney({locale,sessions,progress,selected,active,loading,failed,onRetry}){
 const t=JOURNEY_COPY[locale]||JOURNEY_COPY.en,c=CARD_COPY[locale]||CARD_COPY.en
 return <section className={styles.journey} aria-label={t.journey} data-daybook-course-journey data-daybook-practice>
  <div className={styles.journeyHeading}><h2><Leaf size={25} aria-hidden="true"/>{t.journey}</h2><span>{sessions.length} {t.sessions}</span></div>
  {loading?<p role="status" className={styles.journeyNotice}>{t.unknown}</p>:failed?<p role="status" className={styles.journeyNotice}>{t.unknown} <button type="button" onClick={onRetry}>{t.retry}</button></p>:null}
  {sessions.map(s=>{
   const status=progress.rows.find(row=>row.number===s.number),isCurrent=s.number===active&&!status.complete,isSelected=s.number===selected
   const exercise=s.practices[0],portrait=PORTRAITS[s.coachId],sessionTitle=s.sessionTitle||exercise?.title||s.title
   const liveStatus=status.live===true?t.done:status.live===null?t.unknown:s.notes?.length?t.resume:isCurrent?t.ready:t.next
   const practiceStatus=status.practice===true?t.done:status.practice===null?t.unknown:isCurrent&&status.live===true?t.ready:t.next
   const liveActive=isCurrent&&status.live!==true,practiceActive=isCurrent&&status.live===true&&status.practice!==true
   const liveAction=status.live===true?c.review:s.notes?.length?t.resume:c.start
   const practiceAction=status.practice===true?c.review:c.open
   return <article className={styles.journeySession} id={'daybook-course-session-'+s.number} key={s.lessonId||s.coachId||s.number} data-journey-session={s.number} data-journey-lesson={s.lessonId} data-journey-coach={s.coachId} data-current={isCurrent}>
    <div className={styles.journeySessionHeading}><h3>{t.session} {s.number} · {sessionTitle}</h3>{isCurrent&&<small>{t.current}</small>}</div>
    {/* Fresh document required for the destination's route-scoped Gemini CSP. */}
    <a href={s.sessionHref} data-express-live-document-entry aria-label={s.title+' · '+t.live+' · '+liveStatus} className={styles.journeyCard+' '+styles.journeyLive} data-journey-step="live" data-complete={status.live===null?'unknown':String(status.live)} data-active-step={liveActive} data-daybook-resume={isSelected?'true':undefined} data-daybook-session-kind="live">
     <span className={styles.journeyPhoto} aria-hidden="true">{portrait&&<img alt="" src={'/images/holistic-house/my-coach-motion/'+portrait} loading={s.number===1?'eager':'lazy'} decoding="async"/>}<JourneyMark done={status.live}/></span>
     <span className={styles.journeyCopy}><strong>{s.coachName||t.coach}</strong><span>{daybookExpressSessionCaption(locale,s,status)}</span><small>{status.live===null?c.unknown:liveStatus}</small></span>
     <span className={styles.journeyAction}>{liveAction}<ChevronRight size={18} aria-hidden="true"/></span>
    </a>
    {exercise?.href&&<Link href={exercise.href} prefetch={false} aria-label={s.title+' · '+t.practice+' · '+practiceStatus} className={styles.journeyCard+' '+styles.journeyExercise} data-journey-step="practice" data-coach={s.coachId} data-complete={status.practice===null?'unknown':String(status.practice)} data-active-step={practiceActive} data-daybook-task={isSelected?'exercise':undefined} data-goal-practice={exercise.number} data-practice-complete={status.practice===null?'unknown':String(status.practice)}>
     <span className={styles.journeyArt} aria-hidden="true"><JourneyMark done={status.practice} practice/></span>
     <span className={styles.journeyCopy}><strong>{c.practice}</strong><span>{Number.isInteger(exercise.exerciseCount)?c.exercises(exercise.exerciseCount):t.guided}</span><small>{status.practice===null?c.unknown:practiceStatus}</small></span>
     <span className={styles.journeyAction}>{practiceAction}<ChevronRight size={18} aria-hidden="true"/></span>
    </Link>}
   </article>
  })}
 </section>
}
