'use client'
import {Check,ArrowRight,BookOpen,Flower2,Star} from 'lucide-react'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {expressRelaxCompletion,expressRelaxSessionHref,expressRelaxExercisesHref,validCoachRating} from '@/lib/coaching/express-relax-completion.mjs'
import {validTensionRating,tensionChange,validTensionTopic,tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import styles from './express-relax-completion.module.css'
const copy={
 ru:{done:'Сессия завершена',course:'Экспресс-антистресс',session:'Сессия',of:'из',minutes:'мин',tension:'Уровень напряжения',before:'Было',after:'Стало',missing:'Не записано',lower:n=>'На '+n+' балл(а) ниже',higher:n=>'На '+n+' балл(а) выше',same:'Без изменений',noPair:'Добавьте оценку, если хотите сравнить',stars:'Как прошла сессия?',rate:n=>'Оценить сессию на '+n+' из 5',next:'Начать следующую сессию',exercises:'Мои упражнения',cabinet:'В личный кабинет',results:'Итоги программы',save:'Сохраняем в Daybook…',saved:'Сохранено в Daybook',error:'Сохранение не подтверждено. Повторите перед переходом.',retry:'Повторить сохранение',skip:'Оценка по желанию',beforeMissing:'До практики не записано'},
 en:{done:'Session ended',course:'Express Anti-Stress',session:'Session',of:'of',minutes:'min',tension:'Tension level',before:'Before',after:'After',missing:'Not recorded',lower:n=>n+' points lower',higher:n=>n+' points higher',same:'No change',noPair:'Add a rating if you would like to compare',stars:'How was your session?',rate:n=>'Rate the session '+n+' out of 5',next:'Start next session',exercises:'My exercises',cabinet:'Open my cabinet',results:'Program results',save:'Saving to Daybook…',saved:'Saved in Daybook',error:'Save not confirmed. Retry before continuing.',retry:'Retry save',skip:'Optional rating',beforeMissing:'No pre-practice rating'},
 es:{done:'Sesión finalizada',course:'Antiestrés exprés',session:'Sesión',of:'de',minutes:'min',tension:'Nivel de tensión',before:'Antes',after:'Después',missing:'Sin registrar',lower:n=>n+' puntos menos',higher:n=>n+' puntos más',same:'Sin cambios',noPair:'Añade una valoración si quieres comparar',stars:'¿Cómo fue tu sesión?',rate:n=>'Valorar la sesión '+n+' de 5',next:'Iniciar la siguiente sesión',exercises:'Mis ejercicios',cabinet:'Mi espacio',results:'Resultados del programa',save:'Guardando en el diario…',saved:'Guardado en el diario',error:'Guardado no confirmado. Reintenta antes de continuar.',retry:'Reintentar',skip:'Valoración opcional',beforeMissing:'Sin valoración inicial'}
}
function Meter({label,value,missing}){
 const known=validTensionRating(value)
 const color=known?(value<=3?'#42824d':value<=6?'#d8a347':'#e8a32b'):'#d9cfba'
 return <div className={styles.meter}><span>{label}</span><svg viewBox="0 0 140 81" role="img" aria-label={label+': '+(known?value+'/10':missing)}><path d="M12 70 A58 58 0 0 1 128 70" pathLength="100" fill="none" stroke="#e7decd" strokeWidth="10" strokeLinecap="round"/>{known&&value>0&&<path d="M12 70 A58 58 0 0 1 128 70" pathLength="100" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={value*10+' 100'}/>}<text x="70" y="66" textAnchor="middle" fill="#173c2b" fontSize="29" fontWeight="650">{known?value:'—'}{known&&<tspan fontSize="15">/10</tspan>}</text></svg>{!known&&<small>{missing}</small>}</div>
}
export default function ExpressRelaxCompletion({spec,state,ready,onRate,onRetry,children}){
 const model=expressRelaxCompletion(spec.coachId),lang=copy[spec.locale]?spec.locale:'en',t=copy[lang]
 if(!model)return null
 const {current,position,total,next}=model
 const currentName=localCoachText(getCoachPersona(current.coachId)?.name,lang)
 const nextName=next&&localCoachText(getCoachPersona(next.coachId)?.name,lang)
 const delta=validTensionTopic(state.tensionTopic)?tensionChange(state.tension.before,state.tension.after):null
 const busy=!ready||state.state==='saving'||state.state==='error'
 const resultHref='/'+lang+'/app/daybook?program=express-relax'
 // Position rail, not an invented completed-course counter. Previous positions are unverified.
 const navigate=(event)=>{if(busy)event.preventDefault()}
 const linkProps={onClick:navigate,'aria-disabled':busy?'true':undefined}
 const russianPoints=n=>n===1?'балл':n>=2&&n<=4?'балла':'баллов'
 const deltaLabel=delta===null?t.noPair:delta===0?t.same:lang==='ru'?'На '+Math.abs(delta)+' '+russianPoints(Math.abs(delta))+(delta<0?' ниже':' выше'):delta<0?t.lower(-delta):t.higher(delta)
 return <section className={styles.root} data-express-relax-completion aria-labelledby="express-relax-completion-title">
  <header className={styles.header}><div className={styles.brand}><Flower2 size={23} aria-hidden="true"/> HOLISTIC HOUSE</div><h2 id="express-relax-completion-title"><Check className={styles.check} size={32} aria-hidden="true"/>{t.done}</h2><p>{t.course} · {currentName} · {current.title[lang]}</p></header>
  <div className={styles.position}><strong>{t.session} {position} {t.of} {total}</strong><div aria-hidden="true" className={styles.rail}>{Array.from({length:total},(_,i)=><i key={i} data-current={i===position-1?'true':undefined}/>)}</div></div>
  <section className={styles.result}><h3><Flower2 size={23} aria-hidden="true"/>{t.tension}</h3>{validTensionTopic(state.tensionTopic)&&<p className={styles.topic}>{tensionTopicLabel(state.tensionTopic,lang)}</p>}<div className={styles.meters}><Meter label={t.before} value={state.tension.before} missing={t.missing}/><ArrowRight size={23} aria-hidden="true"/><Meter label={t.after} value={state.tension.after} missing={t.missing}/></div><p className={styles.delta} data-direction={delta===null?'missing':delta<0?'lower':delta>0?'higher':'same'}>{deltaLabel}</p>{children}</section>
  <section className={styles.rating}><div><h3>{t.stars}</h3><small>{t.skip}</small></div><div className={styles.stars} role="group" aria-label={t.stars}>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={t.rate(n)} aria-pressed={state.coachRating===n} disabled={!ready} onClick={()=>onRate(n)}><Star size={28} fill={validCoachRating(state.coachRating)&&state.coachRating>=n?'currentColor':'none'} aria-hidden="true"/></button>)}</div></section>
  {state.state==='saving'&&<p className={styles.status} role="status">{t.save}</p>}{state.state==='saved'&&<p className={styles.status} role="status">{t.saved}</p>}{state.state==='error'&&<div className={styles.status} role="alert">{t.error} <button type="button" onClick={onRetry}>{t.retry}</button></div>}
  {next?<section className={styles.next}><div className={styles.nextInfo}><img width={84} height={88} alt="" src={'/images/holistic-house/my-coach-motion/'+(next.coachId==='harry'?'harry-soft-still.webp':next.coachId==='genie'?'genie-natural-opening-v2.webp':next.coachId+'-still.webp')} loading="lazy"/><div><small>{t.session} {position+1} {t.of} {total} · {next.durationSeconds/60} {t.minutes}</small><h3>{nextName} · {next.title[lang]}</h3><p>{next.description[lang]}</p></div></div><a className={styles.primary} href={expressRelaxSessionHref(lang,next.coachId)} {...linkProps}>{t.next}<ArrowRight size={21} aria-hidden="true"/></a></section>:<a className={styles.primary} href={resultHref} {...linkProps}>{t.results}<ArrowRight size={21} aria-hidden="true"/></a>}
  <a className={styles.secondary} href={expressRelaxExercisesHref(lang,current.coachId)} {...linkProps}><BookOpen size={21} aria-hidden="true"/>{t.exercises}</a><a className={styles.cabinet} href={'/'+lang+'/app/portrait'} {...linkProps}>{t.cabinet}</a>
 </section>
}
