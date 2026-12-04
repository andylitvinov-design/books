'use client'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {expressRelaxJournalProgress,expressRelaxJournalComparison} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxSessionHref,expressRelaxExercisesHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from '../express-relax.module.css'
import {readRelaxTensionNote,tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import {AntiStressTensionSummary} from '../anti-stress-result'
import {relaxPassportPreferences} from '@/lib/coaching/personal-passport.mjs'
import {PRACTICE_GOALS,choosePractice,expressPracticeMemoryFromProgress} from '@/lib/coaching/practice-intelligence.mjs'
import PersonalProgress from './personal-progress'
import ExpressSessionPractice from './express-session-practice'
import ExpressDaybookReports from './express-daybook-reports'
const copy={
 en:{title:'My Relaxation Profile',back:'Express Relax',count:'Practices with reviewed feedback',partial:'At least',more:'Load more saved entries',note:'Your own reviewed journal choices, not clinical measurements or verified voice-session completion. Repeated notes do not increase the number of practices.',open:'Open coach',again:'Repeat',notes:'Saved notes',empty:'No reviewed feedback yet',comfortable:'Comfortable',neutral:'Neutral',uncomfortable:'Uncomfortable',error:'Could not load more. Try again.'},
 ru:{title:'Мой профиль релаксации',back:'Экспресс-релакс',count:'Практики с подтверждённым откликом',partial:'Не менее',more:'Загрузить ещё записи',note:'Ваши подтверждённые записи дневника, а не медицинская оценка или проверка завершения голосовой сессии. Повторные записи не увеличивают число практик.',open:'Открыть коуча',again:'Повторить',notes:'Сохранённые записи',empty:'Пока нет подтверждённого отклика',comfortable:'Комфортно',neutral:'Нейтрально',uncomfortable:'Некомфортно',error:'Не удалось загрузить записи. Повторите.'},
 es:{title:'Mi perfil de relajación',back:'Relajación exprés',count:'Prácticas con opinión revisada',partial:'Al menos',more:'Cargar más entradas',note:'Tus propias notas revisadas, no mediciones clínicas ni prueba de finalización de la sesión de voz. Repetir no aumenta el número de prácticas.',open:'Abrir coach',again:'Repetir',notes:'Notas guardadas',empty:'Sin opinión revisada',comfortable:'Cómodo',neutral:'Neutral',uncomfortable:'Incómodo',error:'No se pudieron cargar las notas. Inténtalo de nuevo.'}
}
const comparisonCopy={
 en:{title:'My results · before and after',before:'Before',after:'After',change:'Change',missing:'Not recorded',pairs:'Methods with both ratings',note:'Latest saved note for each coach. Scores are subjective and may concern different situations. A missing score is not zero; results are not combined across attempts.'},
 ru:{title:'Мои результаты · было и стало',before:'Было',after:'Стало',change:'Изменение',missing:'Не записано',pairs:'Методик с двумя оценками',note:'Последняя сохранённая запись каждого коуча. Оценки субъективны и могут относиться к разным ситуациям. Пропуск не равен нулю; разные попытки не объединяются.'},
 es:{title:'Mis resultados · antes y después',before:'Antes',after:'Después',change:'Cambio',missing:'Sin registrar',pairs:'Métodos con ambas valoraciones',note:'Última nota guardada de cada coach. Las valoraciones son subjetivas y pueden corresponder a distintas situaciones. Un dato ausente no es cero; no se mezclan intentos.'}
}
function ComparisonRating({value,label,missing}){
 return <div className={styles.comparisonRating}><span>{label}</span><strong>{value===null?'—':value+'/10'}</strong>{value!==null?<meter min={0} max={10} value={value} aria-label={label}/>:<small>{missing}</small>}</div>
}
function RelaxationComparison({comparison,lang,partial}){
 const t=comparisonCopy[lang]
 return <section className={styles.comparison} data-express-relax-comparison aria-label={t.title}>
  <h2>{t.title}</h2><p>{t.pairs}: <strong>{!comparison.complete&&partial+' '}{comparison.paired}/7</strong></p>
  <p className={styles.comparisonNote}>{t.note}</p>
  <ol className={styles.comparisonRows}>{comparison.rows.map(row=><li key={row.lesson.id} data-express-relax-summary-coach={row.lesson.coachId}>
   <div className={styles.comparisonHeading}><strong>{localCoachText(getCoachPersona(row.lesson.coachId).name,lang)} · {row.lesson.title[lang]}</strong>{row.localDay&&<time dateTime={row.localDay}>{row.localDay}</time>}</div>
   {row.topic&&<p className={styles.comparisonNote}>{tensionTopicLabel(row.topic,lang)}</p>}
   <div className={styles.comparisonGrid}>
    <ComparisonRating label={t.before} value={row.before} missing={t.missing}/>
    <ComparisonRating label={t.after} value={row.after} missing={t.missing}/>
    <div className={styles.comparisonRating}><span>{t.change}</span><strong>{row.delta===null?'—':(row.delta>0?'+':'')+row.delta}</strong></div>
   </div>
  </li>)}</ol>
 </section>
}
const practiceCopy={
 en:{title:'Find a practice',goal:'What would you like to practise?',placeholder:'Choose a focus',goals:['Grounding','Calm','Kindness toward yourself','Clarity','Quiet attention','Resources','A small step'],body:'Avoid body focus or muscle effort',imagery:'Avoid imagery',inward:'Avoid inward attention',partial:'Load the remaining saved notes before getting a suggestion.',none:'No suitable practice in this collection. You can stop here.',reason:'Matches your selected focus.',related:'A related way to work with your selected focus.',alternative:'Alternative',open:'Open exercise',note:'Optional, general self-guided exercises; not an assessment or treatment. Stop if uncomfortable.'},
 ru:{title:'Подобрать практику',goal:'Чему хочется уделить внимание?',placeholder:'Выберите направление',goals:['Опора','Спокойствие','Бережность к себе','Ясность','Тихое внимание','Ресурс','Маленький шаг'],body:'Без внимания к телу и мышечных усилий',imagery:'Без визуализации',inward:'Без внимания к внутренним переживаниям',partial:'Для подбора загрузите остальные сохранённые записи.',none:'Подходящей практики в этой коллекции нет. Можно остановиться.',reason:'Соответствует выбранной потребности.',related:'Близкий способ работы с выбранной потребностью.',alternative:'Альтернатива',open:'Открыть упражнение',note:'Добровольные общие упражнения, не диагностика и не лечение. Остановитесь при дискомфорте.'},
 es:{title:'Encontrar una práctica',goal:'¿Qué te gustaría practicar?',placeholder:'Elige un enfoque',goals:['Apoyo','Calma','Amabilidad contigo','Claridad','Atención tranquila','Recursos','Un paso pequeño'],body:'Evitar atención al cuerpo o esfuerzo muscular',imagery:'Evitar la visualización',inward:'Evitar la atención interior',partial:'Carga las notas restantes antes de recibir una sugerencia.',none:'No hay una práctica adecuada en esta colección. Puedes parar.',reason:'Coincide con el enfoque elegido.',related:'Una forma relacionada de trabajar el enfoque elegido.',alternative:'Alternativa',open:'Abrir ejercicio',note:'Ejercicios generales voluntarios; no son una evaluación ni un tratamiento. Detente si sientes malestar.'}
}
function ExpressPracticeRecommendation({lang,progress}){
 const t=practiceCopy[lang],memory=expressPracticeMemoryFromProgress(progress)
 const [goal,setGoal]=useState(''),[body,setBody]=useState(false),[imagery,setImagery]=useState(false),[inward,setInward]=useState(false)
 const avoid=[...(body?['body-focus','muscle-effort']:[]),...(imagery?['imagery']:[]),...(inward?['inward-attention']:[])]
 const result=goal?choosePractice({courseId:'express-relax',locale:lang,mode:'self-guided',stage:'self-guided',goal,risk:'not-assessed',memory,avoid}):null
 return <section className={styles.comparison} id="find-practice" data-express-practice-recommendation aria-label={t.title}>
  <h2>{t.title}</h2><p>{t.note}</p>
  {!memory.complete?<p role="status">{t.partial}</p>:<>
   <label htmlFor="express-practice-goal">{t.goal}</label>
   <select id="express-practice-goal" value={goal} onChange={e=>setGoal(e.target.value)} style={{display:'block',width:'100%',maxWidth:'100%',minHeight:44,margin:'8px 0',fontSize:16}}>
    <option value="">{t.placeholder}</option>{PRACTICE_GOALS.map((g,i)=><option value={g} key={g}>{t.goals[i]}</option>)}
   </select>
   {[{text:t.body,checked:body,set:setBody},{text:t.imagery,checked:imagery,set:setImagery},{text:t.inward,checked:inward,set:setInward}].map(item=><label key={item.text} style={{display:'flex',alignItems:'center',gap:8,minHeight:44}}><input type="checkbox" checked={item.checked} onChange={e=>item.set(e.target.checked)}/>{item.text}</label>)}
   {result?.status==='ready'?<div aria-live="polite"><h3>{result.primary.title}</h3><p>{result.primary.description}</p><p>{result.primary.reason==='primary-goal'?t.reason:t.related}</p>
    <a className={styles.action} href={expressRelaxExercisesHref(lang,result.primary.coachId)}>{t.open} →</a>
    {result.alternatives.map(p=><p key={p.practiceId}>{t.alternative}: <a href={expressRelaxExercisesHref(lang,p.coachId)}>{p.title}</a></p>)}
   </div>:result?<p role="status">{t.none}</p>:null}
  </>}
 </section>
}

export default function ExpressRelaxDaybook({locale='en',accountId,entries,hasMore,busy,onMore,error,reportsOnly=false,practiceCoach=null,onSaved}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],progress=expressRelaxJournalProgress(entries,{complete:!hasMore&&!error}),comparison=expressRelaxJournalComparison(entries,{complete:!hasMore&&!error})
 useEffect(()=>{if(reportsOnly||practiceCoach!==null)return;const hash=window.location.hash;if(hash==='#find-practice'||/^#exercise-[a-z]+$/.test(hash))document.getElementById(hash.slice(1))?.scrollIntoView({block:'start'})},[reportsOnly,practiceCoach])
 if(practiceCoach!==null)return <ExpressSessionPractice key={accountId+':'+practiceCoach} accountId={accountId} locale={lang} coachId={practiceCoach} onSaved={onSaved}/>
 if(reportsOnly)return <ExpressDaybookReports locale={lang} accountId={accountId} entries={entries} hasMore={hasMore} busy={busy} onMore={onMore} error={error} onSaved={onSaved}/>
 return <section className={styles.root} data-express-relax-daybook>
 <Link className={styles.back} href={reportsOnly?'/'+lang+'/my-page#daybook':'/'+lang+'/my-coach/programs/express-relax'} prefetch={false}>← {reportsOnly?({en:'Daybook',ru:'Дневник',es:'Agenda'})[lang]:t.back}</Link>
 {reportsOnly&&<h1 data-express-reports-title>{({en:'My Reports',ru:'Мои отчёты',es:'Mis informes'})[lang]}</h1>}
 <header className={styles.hero}><h1>{t.title}</h1><p>{t.count}</p><strong aria-live="polite">{!progress.complete&&t.partial+' '}{progress.count} / 7</strong><progress value={progress.count} max={7} aria-label={t.count} className={styles.progress}/></header>
 <p className={styles.note}>{t.note}</p>
 <PersonalProgress locale={lang} entries={entries} complete={!hasMore&&!error} initialCourse="express-relax"/>
 <RelaxationComparison comparison={comparison} lang={lang} partial={t.partial}/>
 {!reportsOnly&&<ExpressPracticeRecommendation lang={lang} progress={progress}/>}
 <section className={styles.comparison} data-relax-passport-preferences>
  <h2>{lang==='ru'?'Мои комфортные практики':lang==='es'?'Mis prácticas cómodas':'My comfortable practices'}</h2>
  <p>{lang==='ru'?'Предложения основаны только на вашем последнем подтверждённом отклике по каждой практике; это не рейтинг эффективности.':lang==='es'?'Las sugerencias se basan solo en tu última opinión revisada de cada práctica, no en una clasificación de eficacia.':'Suggestions use only your latest reviewed feedback for each practice, not an effectiveness ranking.'}</p>
  {!progress.complete||!comparison.complete?<p>{t.more}</p>:relaxPassportPreferences(progress,comparison).length===0?<p>{lang==='ru'?'Пока нет отмеченных комфортных практик.':lang==='es'?'Todavía no has indicado prácticas cómodas.':'No practices marked comfortable yet.'}</p>:<ul>{relaxPassportPreferences(progress,comparison).map(({lesson,localDay})=><li key={lesson.id}><a href={expressRelaxExercisesHref(lang,lesson.coachId)}>{lesson.title[lang]}</a>{localDay&&<> · <time dateTime={localDay}>{localDay}</time></>}</li>)}</ul>}
 </section>
 {!reportsOnly&&<section aria-label={lang==='ru'?'Мои упражнения':lang==='es'?'Mis ejercicios':'My exercises'}><h2>{lang==='ru'?'Мои упражнения':lang==='es'?'Mis ejercicios':'My exercises'}</h2><p>{lang==='ru'?'Повторяйте в удобном темпе; остановитесь, если упражнение не подходит.':lang==='es'?'Repite a tu ritmo; detente si no te resulta cómodo.':'Repeat at your own pace; stop if the exercise is uncomfortable.'}</p>
 <ol className={styles.lessons}>{progress.lessons.map(({lesson},index)=><li id={'exercise-'+lesson.coachId} key={lesson.id} className={styles.diaryRow} style={{scrollMarginTop:'24px'}}><small>{localCoachText(getCoachPersona(lesson.coachId).name,lang)}</small><h3>{lesson.title[lang]}</h3><p>{lesson.description[lang]}</p><Link className={styles.action} data-express-practice-link={lesson.coachId} prefetch={false} href={expressRelaxExercisesHref(lang,lesson.coachId)}>{lang==='ru'?'Практика занятия '+(index+1):lang==='es'?'Práctica de sesión '+(index+1):'Session '+(index+1)+' practice'} →</Link></li>)}</ol></section>}
 <ol className={styles.lessons}>{progress.lessons.map(({lesson,notes,feedback})=><li key={lesson.id} className={styles.diaryRow} data-express-relax-reviewed={feedback?'true':'false'}>
 <small>{localCoachText(getCoachPersona(lesson.coachId).name,lang)}</small><h2>{lesson.title[lang]}</h2><p>{feedback?t[feedback]:t.empty}</p>
 <Link href={expressRelaxSessionHref(lang,lesson.coachId)} prefetch={false} className={styles.action}>{feedback?t.again:t.open} →</Link>
 {notes.length>0&&<details><summary>{t.notes} ({notes.length})</summary>{notes.map(row=>{const scores=readRelaxTensionNote(row);return <article key={row.id}><time dateTime={row.localDay}>{row.localDay}</time>{scores&&<>{scores.topic&&<strong>{tensionTopicLabel(scores.topic,lang)}</strong>}<AntiStressTensionSummary before={scores.before} after={scores.after} locale={lang} comparable={Boolean(scores.topic)}/></>}<p className={styles.savedNote}>{row.text}</p></article>})}</details>}
 </li>)}</ol>
 {hasMore&&<button type="button" className={styles.action} disabled={busy} onClick={onMore}>{t.more}</button>}{error&&<p role="alert">{t.error}</p>}
 </section>
}
