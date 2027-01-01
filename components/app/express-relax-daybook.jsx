'use client'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {expressRelaxJournalProgress,expressRelaxJournalComparison} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxSessionHref,expressRelaxExercisesHref,expressRelaxPracticeCourseHref} from '@/lib/coaching/express-relax-completion.mjs'
import {expressIndependentModule,expressPracticeItems} from '@/lib/coaching/express-relax-independent-practices.mjs'
import {readProgressEvent} from '@/lib/app/personal-progress-events.mjs'
import {BookOpen,BarChart3,Layers,MessageCircle,Headphones,Flower2,Play,ChevronRight,ArrowLeft,Check} from 'lucide-react'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from '../express-relax.module.css'
import pathStyles from './personality-v13-path.module.css'
import {tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import {relaxPassportPreferences} from '@/lib/coaching/personal-passport.mjs'
import {PRACTICE_GOALS,choosePractice,expressPracticeMemoryFromProgress} from '@/lib/coaching/practice-intelligence.mjs'
import PersonalProgress from './personal-progress'
import ExpressSessionPractice from './express-session-practice'
import ExpressDaybookReports from './express-daybook-reports'
import ExpressCourseProtocols from './express-course-protocols'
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

const COURSE={
 ru:{coach:'Коуч',coaches:'коучей',practice:'Практика',practices:'практик',done:'Сохранено практик',completed:'Коучей со всеми практиками',dialog:'Диалог',description:'Описание',feed:'Лента практик',results:'Результаты',start:'Пройти практику',again:'Повторить практику',current:'Выбрано',details:'Мои результаты и протоколы',text:'Текст · запись коуча готовится',listen:'Аудио при наличии записи',minute:'мин'},
 en:{coach:'Coach',coaches:'coaches',practice:'Practice',practices:'practices',done:'Practices saved',completed:'Coaches with all practices',dialog:'Dialogue',description:'About',feed:'Practice feed',results:'Results',start:'Start practice',again:'Repeat practice',current:'Selected',details:'My results and protocols',text:'Text · coach recording pending',listen:'Audio when available',minute:'min'},
 es:{coach:'Coach',coaches:'coaches',practice:'Práctica',practices:'prácticas',done:'Prácticas guardadas',completed:'Coaches con todas las prácticas',dialog:'Diálogo',description:'Descripción',feed:'Lista de prácticas',results:'Resultados',start:'Hacer práctica',again:'Repetir práctica',current:'Seleccionada',details:'Mis resultados y protocolos',text:'Texto · grabación pendiente',listen:'Audio cuando esté disponible',minute:'min'}
}
const PORTRAITS={mira:'mira-still.webp',max:'max-still.webp',harry:'harry-soft-still.webp',genie:'genie-calm-loop-poster.webp',alex:'alex-still.webp',sofia:'sofia-still.webp',merlin:'merlin-still.webp'}
function PracticeCatalogue({lang,progress,entries,selectedCoach}){
 const t=COURSE[lang],rows=progress.lessons.map(({lesson})=>({lesson,items:expressPracticeItems(lesson.coachId,lang)||[]}))
 const saved=new Set((Array.isArray(entries)?entries:[]).map(readProgressEvent).filter(e=>e?.type==='practice'&&e.practiceId).map(e=>e.practiceId))
 const total=rows.reduce((sum,row)=>sum+row.items.length,0),count=rows.reduce((sum,row)=>sum+row.items.filter(item=>saved.has(item.id)).length,0)
 const completed=rows.filter(row=>row.items.length>0&&row.items.every(item=>saved.has(item.id))).length
 const defaultRow=rows.find(row=>row.lesson.coachId===selectedCoach)||rows.find(row=>row.items.some(item=>!saved.has(item.id)))||rows[0]
 const [selection,setSelection]=useState(()=>({coachId:defaultRow?.lesson.coachId,number:Math.max(1,(defaultRow?.items.findIndex(item=>!saved.has(item.id))??-1)+1)}))
 useEffect(()=>{const hash=window.location.hash.match(/^#exercise-([a-z]+)$/),wanted=selectedCoach||hash?.[1];if(wanted&&rows.some(row=>row.lesson.coachId===wanted))setSelection({coachId:wanted,number:1})},[selectedCoach,lang])
 const active=rows.find(row=>row.lesson.coachId===selection.coachId)||defaultRow,item=active?.items[selection.number-1]||active?.items[0]
 if(!item)return null
 const href=expressRelaxPracticeCourseHref(lang,active.lesson.coachId,active.items.indexOf(item)+1)
 const select=(coachId,number)=>setSelection({coachId,number})
 const tabs=[[MessageCircle,t.dialog,expressRelaxSessionHref(lang,active.lesson.coachId)],[BookOpen,t.description,'/'+lang+'/my-coach/programs/express-relax'],[Layers,t.feed,null],[BarChart3,t.results,'/'+lang+'/app/daybook?program=express-relax&view=reports']]
 return <div className={styles.practiceCatalogue} data-express-practice-catalogue>
  <header className={pathStyles.hero} style={{backgroundImage:"linear-gradient(90deg,#172d1bea 0%,#263922ab 48%,#60472033 100%),url(/images/holistic-house/my-page-mountain-sunrise.webp)"}}>
   <div className={pathStyles.brand}><Link href={'/'+lang+'/my-coach/programs/express-relax'} prefetch={false} aria-label={copy[lang].back}><ArrowLeft size={23} aria-hidden="true"/></Link><Flower2 size={28} aria-hidden="true"/><span>Holistic House<small>MY COACH</small></span><button type="button" data-daybook-inline-help aria-label="iHelp" aria-haspopup="dialog" aria-controls="hh-ihelp-panel" onClick={()=>window.dispatchEvent(new Event('hh:open-ihelp'))}><MessageCircle size={17} aria-hidden="true"/> iHelp</button></div>
   <h1>Express Relax</h1><p>{rows.length} {t.coaches} · {total} {t.practices}</p>
  </header>
  <nav className={pathStyles.tabs} aria-label={t.feed}>{tabs.map(([Icon,label,url])=>url?<Link key={label} href={url} prefetch={false}><Icon size={23} aria-hidden="true"/><span>{label}</span></Link>:<span key={label} aria-current="page"><Icon size={23} aria-hidden="true"/><span>{label}</span></span>)}</nav>
  <section className={pathStyles.progress} data-express-practice-progress><div><strong>{t.completed}</strong><span>{!progress.complete?'≥ ':''}{completed} / {rows.length}</span></div><progress max={total} value={count} aria-label={t.done}/><b>{total?Math.round(count/total*100):0}%</b><p>{t.done}: {!progress.complete?'≥ ':''}{count} / {total}</p></section>
  <div className={pathStyles.timeline}>{rows.map(({lesson,items},i)=>{
   const selected=active.lesson.coachId===lesson.coachId,name=localCoachText(getCoachPersona(lesson.coachId)?.name,lang)||lesson.coachId,finished=items.length>0&&items.every(entry=>saved.has(entry.id))
   return <section id={'exercise-'+lesson.coachId} key={lesson.id} className={pathStyles.module} data-current={selected?'true':undefined} data-express-practice-coach={lesson.coachId}>
    <div className={pathStyles.marker} data-status={selected?'current':finished?'done':'available'} aria-hidden="true">{selected?<Play fill="currentColor"/>:finished?<Check/>:<span>{i+1}</span>}</div>
    <button type="button" className={pathStyles.moduleHead} onClick={()=>select(lesson.coachId,1)} aria-expanded={selected}><img className={pathStyles.art+' '+styles.pathPortrait} src={'/images/holistic-house/my-coach-motion/'+PORTRAITS[lesson.coachId]} alt="" width={90} height={90}/><span className={pathStyles.moduleText}><span className={pathStyles.moduleTop}><span>{t.coach} {i+1}</span><strong className={pathStyles.moduleBadge}>{selected?t.current:items.filter(entry=>saved.has(entry.id)).length+'/'+items.length}</strong></span><strong className={pathStyles.moduleTitle}>{name}</strong><span className={pathStyles.moduleSub}>{expressIndependentModule(lesson.coachId,lang)?.description||lesson.description[lang]}</span></span><ChevronRight className={pathStyles.arrow} size={22} aria-hidden="true"/></button>
    <div className={pathStyles.lessonRail}>{items.map((entry,n)=>{const chosen=selected&&item.id===entry.id,done=saved.has(entry.id);return <button type="button" key={entry.id} aria-pressed={chosen} aria-current={chosen?'step':undefined} data-lesson-status={chosen?'current':done?'done':'available'} data-express-practice-node={entry.id} onClick={()=>select(lesson.coachId,n+1)}><span className={pathStyles.node}>{chosen?<Play size={17} fill="currentColor" aria-hidden="true"/>:done?<Check size={18} aria-hidden="true"/>:i*4+n+1}</span><span className={pathStyles.lessonNo}>{t.practice} {i*4+n+1}</span><strong>{entry.title}</strong></button>})}</div>
    {selected&&<section className={pathStyles.detail}><div className={pathStyles.detailHead}><h3>{item.title}</h3><small>{Math.ceil(item.seconds/60)} {t.minute}</small></div><p className={styles.trackMeta}>{item.recorded?t.listen:t.text}</p><Link className={pathStyles.primary+' '+pathStyles.lessonAction} data-express-practice-link={lesson.coachId} data-express-practice-start href={href} prefetch={false}><Headphones size={20} aria-hidden="true"/>{saved.has(item.id)?t.again:t.start} {i*4+active.items.indexOf(item)+1} →</Link></section>}
   </section>
  })}</div>
 </div>
}

export default function ExpressRelaxDaybook({locale='en',accountId,entries,hasMore,busy,onMore,error,reportsOnly=false,practiceCoach=null,selectedCoach=null,practiceStart=null,onSaved}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],progress=expressRelaxJournalProgress(entries,{complete:!hasMore&&!error}),comparison=expressRelaxJournalComparison(entries,{complete:!hasMore&&!error})
 useEffect(()=>{if(reportsOnly||practiceCoach!==null)return;const hash=window.location.hash;if(hash==='#find-practice'||/^#(?:exercise|express-protocol)-[a-z]+$/.test(hash)){const target=document.getElementById(hash.slice(1));const details=target?.closest('details');if(details)details.open=true;target?.scrollIntoView({block:'start'})}},[reportsOnly,practiceCoach])
 const match=/^practice-([1-4])$/.exec(practiceStart||'')
 const number=match?Number(match[1]):null
 if(practiceCoach===null&&number!==null&&expressPracticeItems(selectedCoach,lang))return <ExpressSessionPractice key={accountId+':'+selectedCoach+':'+number} accountId={accountId} locale={lang} coachId={selectedCoach} practiceNumber={number} onSaved={onSaved}/>
 if(practiceCoach!==null)return <ExpressSessionPractice key={accountId+':'+practiceCoach} accountId={accountId} locale={lang} coachId={practiceCoach} onSaved={onSaved}/>
 if(reportsOnly)return <ExpressDaybookReports locale={lang} accountId={accountId} entries={entries} hasMore={hasMore} busy={busy} onMore={onMore} error={error} onSaved={onSaved}/>
 return <section className={pathStyles.page+' '+styles.expressPath} data-express-relax-daybook>
 <PracticeCatalogue key={selectedCoach||'all'} lang={lang} progress={progress} entries={entries} selectedCoach={selectedCoach}/>
 <details className={styles.courseReports}><summary>{COURSE[lang].details}</summary>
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
 <ExpressCourseProtocols lang={lang} progress={progress}/>
 {hasMore&&<button type="button" className={styles.action} disabled={busy} onClick={onMore}>{t.more}</button>}{error&&<p role="alert">{t.error}</p>}
 </details>
 </section>
}
