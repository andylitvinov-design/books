'use client'
import {VARIED_REST_RELEASE,variedRestCourseCard} from '@/lib/coaching/express-relax-varied-practices.mjs'
import {Check,ArrowRight,BookOpen,Flower2,Star} from 'lucide-react'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {expressRelaxCompletion,expressRelaxCompletionTarget,expressRelaxExercisesHref,validCoachRating} from '@/lib/coaching/express-relax-completion.mjs'
import {validTensionRating,tensionChange,validTensionTopic,tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import styles from './express-relax-completion.module.css'
const copy={
 ru:{done:'Сессия завершена',course:'Экспресс-антистресс',session:'Сессия',of:'из',minutes:'мин',tension:'Уровень напряжения',before:'Было',after:'Стало',missing:'Не записано',lower:n=>'На '+n+' балл(а) ниже',higher:n=>'На '+n+' балл(а) выше',same:'Без изменений',noPair:'Добавьте оценку, если хотите сравнить',stars:'Как прошла сессия?',rate:n=>'Оценить сессию на '+n+' из 5',next:'Начать следующую сессию',nextHeading:'Следующее занятие',exercises:'Мои упражнения',cabinet:'В личный кабинет',results:'Итоги программы',save:'Сохраняем в Daybook…',saved:'Сохранено в Daybook',error:'Сохранение не подтверждено. Повторите перед переходом.',retry:'Повторить сохранение',skip:'Оценка по желанию',beforeMissing:'До практики не записано'},
 en:{done:'Session ended',course:'Express Anti-Stress',session:'Session',of:'of',minutes:'min',tension:'Tension level',before:'Before',after:'After',missing:'Not recorded',lower:n=>n+' points lower',higher:n=>n+' points higher',same:'No change',noPair:'Add a rating if you would like to compare',stars:'How was your session?',rate:n=>'Rate the session '+n+' out of 5',next:'Start next session',nextHeading:'Next lesson',exercises:'My exercises',cabinet:'Open my cabinet',results:'Program results',save:'Saving to Daybook…',saved:'Saved in Daybook',error:'Save not confirmed. Retry before continuing.',retry:'Retry save',skip:'Optional rating',beforeMissing:'No pre-practice rating'},
 es:{done:'Sesión finalizada',course:'Antiestrés exprés',session:'Sesión',of:'de',minutes:'min',tension:'Nivel de tensión',before:'Antes',after:'Después',missing:'Sin registrar',lower:n=>n+' puntos menos',higher:n=>n+' puntos más',same:'Sin cambios',noPair:'Añade una valoración si quieres comparar',stars:'¿Cómo fue tu sesión?',rate:n=>'Valorar la sesión '+n+' de 5',next:'Iniciar la siguiente sesión',nextHeading:'Siguiente lección',exercises:'Mis ejercicios',cabinet:'Mi espacio',results:'Resultados del programa',save:'Guardando en el diario…',saved:'Guardado en el diario',error:'Guardado no confirmado. Reintenta antes de continuar.',retry:'Reintentar',skip:'Valoración opcional',beforeMissing:'Sin valoración inicial'}
}
function Meter({label,value,missing}){
 const known=validTensionRating(value)
 const color=known?(value<=3?'#42824d':value<=6?'#d8a347':'#e8a32b'):'#d9cfba'
 return <div className={styles.meter}><span>{label}</span><svg viewBox="0 0 140 81" role="img" aria-label={label+': '+(known?value+'/10':missing)}><path d="M12 70 A58 58 0 0 1 128 70" pathLength="100" fill="none" stroke="#e7decd" strokeWidth="10" strokeLinecap="round"/>{known&&value>0&&<path d="M12 70 A58 58 0 0 1 128 70" pathLength="100" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={value*10+' 100'}/>}<text x="70" y="66" textAnchor="middle" fill="#173c2b" fontSize="29" fontWeight="650">{known?value:'—'}{known&&<tspan fontSize="15">/10</tspan>}</text></svg>{!known&&<small>{missing}</small>}</div>
}
export function ExpressRelaxNextLesson({coachId,locale='en',busy=false,onContinue,compact=false}){
 const target=expressRelaxCompletionTarget(locale,coachId),t=copy[locale]
 if(!target||!t)return null
 // A blocked save has no navigable href (including modified clicks or long presses).
 const linkProps={href:busy?undefined:target.href,role:busy?'link':undefined,'aria-disabled':busy?'true':undefined,tabIndex:busy?-1:undefined}
 // The native end modal must flush reviewed data before navigation, even on modified clicks.
 // A real button has no independent href or automatic microphone start.
 const continueButton=(label,marker,ariaLabel)=> <button type="button" className={styles.primary} {...marker} aria-label={ariaLabel} disabled={busy} aria-disabled={busy||undefined} onClick={onContinue}>{label}<ArrowRight size={21} aria-hidden="true"/></button>
 if(target.kind==='results')return onContinue?continueButton(t.results,{'data-express-relax-results-link':true},t.results):<a className={styles.primary} data-express-relax-results-link {...linkProps}>{t.results}<ArrowRight size={21} aria-hidden="true"/></a>
 return <section className={styles.next} data-compact={compact?'true':undefined} data-express-relax-next={target.coachId} aria-label={t.nextHeading}>
  <p className={styles.nextLabel}>{t.nextHeading}</p>
  <div className={styles.nextInfo}><img width={84} height={88} alt="" src={target.portrait} decoding="async"/><div><small>{t.session} {target.position} {t.of} {target.total} · {target.minutes} {t.minutes}</small><h3>{target.name} · {target.title}</h3><p>{target.description}</p></div></div>
  {onContinue?continueButton(t.next,{'data-express-relax-next-link':true},t.next+' · '+target.name):<a className={styles.primary} data-express-relax-next-link aria-label={t.next+' · '+target.name} {...linkProps}>{t.next}<ArrowRight size={21} aria-hidden="true"/></a>}
 </section>
}
export default function ExpressRelaxCompletion({spec,state,ready,onRate,onRetry,children,compact=false,navigationBusy=false,onContinue}){
 const model=expressRelaxCompletion(spec.coachId),lang=copy[spec.locale]?spec.locale:'en',t=copy[lang]
 if(!model)return null
 const {current,position,total}=model
 const currentName=localCoachText(getCoachPersona(current.coachId)?.name,lang)
 const currentTitle=spec.releaseId===VARIED_REST_RELEASE?variedRestCourseCard(current.coachId,lang)?.title||current.title[lang]:current.title[lang]
 const delta=validTensionTopic(state.tensionTopic)?tensionChange(state.tension.before,state.tension.after):null
 const busy=navigationBusy||!ready||state.state==='saving'||state.state==='error'
 // Position rail, not an invented completed-course counter. Previous positions are unverified.
 const navigate=(event)=>{if(busy)event.preventDefault()}
 const linkProps={onClick:navigate,'aria-disabled':busy?'true':undefined}
 const russianPoints=n=>n===1?'балл':n>=2&&n<=4?'балла':'баллов'
 const deltaLabel=delta===null?t.noPair:delta===0?t.same:lang==='ru'?'На '+Math.abs(delta)+' '+russianPoints(Math.abs(delta))+(delta<0?' ниже':' выше'):delta<0?t.lower(-delta):t.higher(delta)
 return <section className={styles.root} data-express-relax-completion data-compact={compact?'true':undefined} aria-labelledby={compact?undefined:'express-relax-completion-title'} aria-label={compact?t.course:undefined}>
  {!compact&&<header className={styles.header}><div className={styles.brand}><Flower2 size={23} aria-hidden="true"/> HOLISTIC HOUSE</div><h2 id="express-relax-completion-title"><Check className={styles.check} size={32} aria-hidden="true"/>{t.done}</h2><p>{t.course} · {currentName} · {currentTitle}</p></header>}
  <div className={styles.position}><strong>{t.session} {position} {t.of} {total}</strong><div aria-hidden="true" className={styles.rail}>{Array.from({length:total},(_,i)=><i key={i} data-current={i===position-1?'true':undefined}/>)}</div></div>
  <section className={styles.result}><h3><Flower2 size={23} aria-hidden="true"/>{t.tension}</h3>{validTensionTopic(state.tensionTopic)&&<p className={styles.topic}>{tensionTopicLabel(state.tensionTopic,lang)}</p>}<div className={styles.meters}><Meter label={t.before} value={state.tension.before} missing={t.missing}/><ArrowRight size={23} aria-hidden="true"/><Meter label={t.after} value={state.tension.after} missing={t.missing}/></div><p className={styles.delta} data-direction={delta===null?'missing':delta<0?'lower':delta>0?'higher':'same'}>{deltaLabel}</p>{children}</section>
  <section className={styles.rating}><div><h3>{t.stars}</h3><small>{t.skip}</small></div><div className={styles.stars} role="group" aria-label={t.stars}>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={t.rate(n)} aria-pressed={state.coachRating===n} disabled={!ready||navigationBusy} onClick={()=>onRate(n)}><Star size={28} fill={validCoachRating(state.coachRating)&&state.coachRating>=n?'currentColor':'none'} aria-hidden="true"/></button>)}</div></section>
  {state.state==='saving'&&<p className={styles.status} role="status">{t.save}</p>}{state.state==='saved'&&<p className={styles.status} role="status">{t.saved}</p>}{state.state==='error'&&<div className={styles.status} role="alert">{t.error} <button type="button" disabled={navigationBusy} onClick={onRetry}>{t.retry}</button></div>}
  <ExpressRelaxNextLesson coachId={current.coachId} locale={lang} busy={busy} compact={compact} onContinue={onContinue}/>
  {!compact&&<><a className={styles.secondary} href={expressRelaxExercisesHref(lang,current.coachId)} {...linkProps}><BookOpen size={21} aria-hidden="true"/>{t.exercises}</a><a className={styles.cabinet} href={'/'+lang+'/app/portrait'} {...linkProps}>{t.cabinet}</a></>}
 </section>
}
