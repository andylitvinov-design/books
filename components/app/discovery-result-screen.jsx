'use client'
import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,ArrowLeft,ChevronDown,ChevronRight,Flower2,Info,MessageCircle} from 'lucide-react'
import {ScoreGauge} from './assessment-gauge'
import {assessmentResultOverview} from '@/lib/assessments/result-overview'
import {assessmentEvidenceStatus} from '@/lib/assessments/assessment-evidence-status'
import {gaugeModel} from '@/lib/assessments/dashboard-gauges'
import {v14LocalizedEntries} from '@/lib/app/personality-v14-localized-entry.mjs'
import {v14Lesson as v13Lesson} from '@/lib/app/personality-v13-lesson-flow.mjs'
import {v13Progress} from '@/lib/app/personality-v13-progress.mjs'
import {v13SourceQuery,v13LibraryHref} from '@/lib/app/personality-v13-journey.mjs'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {appFetch} from '@/lib/app/client-fetch'
import {buildExplorerEntries} from '@/lib/assessments/test-explorer'
import styles from './discovery-result-screen.module.css'

const COPY={
 ru:{course:'Курс «Самопознание»',results:'Результаты диагностики',session:'Сессия',test:'Тест',of:'из',previous:'Предыдущий тест',next:'Следующий тест',details:'Узнать подробности',psychologist:'Обсудить с психологом',nextSession:'Следующая сессия',continueSession:'Продолжить сессию',back:'К сессии',all:'К курсу',scale:'Шкала',range:'Диапазон',questions:'вопросов',pending:'Проверяем связь с сессией…',notLinked:'Связь результата с сессией не подтверждена.',noDiagnosis:'Результат не является диагнозом.',descriptive:'Положение в диапазоне возможных баллов, а не сравнение с нормой.',translation:'Для этой версии не подтверждена независимая валидация перевода.',review:'Рекомендуется обсудить отмеченные симптомы со специалистом.',score:'Ваш результат',scaleCount:'Шкал'},
 en:{course:'Self-discovery course',results:'Assessment results',session:'Session',test:'Test',of:'of',previous:'Previous test',next:'Next test',details:'Learn more',psychologist:'Discuss with a psychologist',nextSession:'Next session',continueSession:'Continue session',back:'Back to session',all:'Back to course',scale:'Scale',range:'Range',questions:'questions',pending:'Checking session links…',notLinked:'The link to this session could not be verified.',noDiagnosis:'This result is not a diagnosis.',descriptive:'Position among possible scores, not a comparison with population norms.',translation:'Independent validation of this translation has not been confirmed.',review:'Discuss the reported symptoms with a qualified professional.',score:'Your result',scaleCount:'Scales'},
 es:{course:'Curso de autoconocimiento',results:'Resultados de evaluación',session:'Sesión',test:'Prueba',of:'de',previous:'Prueba anterior',next:'Prueba siguiente',details:'Más detalles',psychologist:'Hablar con un psicólogo',nextSession:'Siguiente sesión',continueSession:'Continuar sesión',back:'Volver a la sesión',all:'Volver al curso',scale:'Escala',range:'Intervalo',questions:'preguntas',pending:'Verificando la sesión…',notLinked:'No se pudo verificar el vínculo con la sesión.',noDiagnosis:'El resultado no es un diagnóstico.',descriptive:'Posición entre puntuaciones posibles, no una comparación con normas poblacionales.',translation:'No se ha confirmado la validación independiente de esta traducción.',review:'Consulta los síntomas con un profesional cualificado.',score:'Tu resultado',scaleCount:'Escalas'}
}
const courseHref=(locale,number)=>'/'+locale+'/app/daybook/self-discovery?version=13'+(number?'&lesson='+number:'')
const RESULT_ART=['reiki-week-sunrise-approved.webp','my-page-course-stones.webp','reiki-week-world-tree-approved.webp','my-page-mountain-sunrise.webp']
const latest=rows=>rows.slice().sort((a,b)=>Date.parse(b.measurementAt)-Date.parse(a.measurementAt))[0]||null

// Use only the owner-scoped, canonical course receipts; never infer completion
// or a test's session membership from a matching name or a query parameter.
export default function DiscoveryResultScreen({result,report,title,questionCount,date,locale,discovery,history,runs,localizedAssessmentIds,focusScaleKey,initiallyOpen=false,children}){
 const lang=discovery.locale||locale,t=COPY[lang]||COPY.en
 const row=useMemo(()=>v13Lesson(discovery.lesson),[discovery.lesson])
 const slots=useMemo(()=>row?.lesson.tests||[],[row])
 const owner=result.accountId
 const candidates=useMemo(()=>[result,...(history||[]).filter(r=>r.id!==result.id)]
  .filter(r=>owner&&r.accountId===owner&&r.runId&&slots.some(slot=>slot.pins.some(pin=>pin.id===r.definitionId))&&verifiedHistoryResult(r)),[result,history,slots,owner])
 const [journal,setJournal]=useState({phase:'loading',entries:[]})
 useEffect(()=>{
  let active=true
  if(!owner){setJournal({phase:'error',entries:[]});return}
  setJournal({phase:'loading',entries:[]})
  // Fetch only the measurement receipts for candidate runs of this lesson.
  // A missing receipt never turns an ordinary test history into course progress.
  async function readReceipts(){
   const ids=[...new Set(candidates.map(r=>r.runId))],entries=[]
   for(let i=0;i<ids.length;i+=6){
    if(!active)return
    const batch=await Promise.all(ids.slice(i,i+6).map(async id=>{
     try{return (await appFetch('daybook-journal?id='+encodeURIComponent(id),undefined,'GET',{accountId:owner})).entry}
     catch(e){if(e?.status===404)return null;throw e}
    }))
    entries.push(...batch.filter(Boolean))
   }
   if(active)setJournal({phase:'ready',entries})
  }
  readReceipts().catch(()=>{if(active)setJournal({phase:'error',entries:[]})})
  return()=>{active=false}
 },[owner,candidates])
 const progress=useMemo(()=>v13Progress(journal.entries,candidates,runs,owner,verifiedHistoryResult),[journal.entries,candidates,runs,owner])
 const measured=slots.map(slot=>progress.get(slot.slotId)?.measured||[])
 const index=journal.phase==='ready'?measured.findIndex(rows=>rows.some(r=>r.id===result.id)):-1
 const linked=index>=0
 const previous=linked?latest(measured.slice(0,index).reverse().find(rows=>rows.length)||[]):null
 const next=linked?latest(measured.slice(index+1).find(rows=>rows.length)||[]):null
 const eligible=useMemo(()=>{
  if(!row)return []
  const en=buildExplorerEntries({locale:'en',audience:'account'})
  const entries={en}
  if(lang!=='en')entries[lang]=v14LocalizedEntries(en,buildExplorerEntries({locale:lang,audience:'account'}),lang,localizedAssessmentIds,{selfDiscovery:true})
  return row.lesson.tests.map((slot,i)=>slot.tier==='A'&&slot.pins.some(pin=>v13LibraryHref(slot,pin,lang,entries[pin.locale]||[]))?i:-1).filter(i=>i>=0)
 },[row,lang,localizedAssessmentIds])
 const complete=linked&&!row.lesson.provisional&&eligible.length===row.lesson.basicTests.length&&eligible.length>0&&eligible.every(i=>measured[i]?.length>0)
 const nextRow=complete?v13Lesson(row.number+1):null
 const finish=complete&&!nextRow
 const continuation=nextRow?courseHref(lang,nextRow.number):finish?courseHref(lang):linked&&!complete?discovery.href:courseHref(lang,row?.number)
 const resultHref=r=>'/'+(r.instrumentLocale==='es'?'en':r.instrumentLocale)+'/app/results/'+encodeURIComponent(r.id)+'?'+v13SourceQuery(lang,row.number,discovery.audio)
 const sections=report.sections||[]
 const overview=assessmentResultOverview(report,result,locale)
 const chosen=sections.findIndex(s=>s.key===focusScaleKey)
 const section=sections[chosen>=0?chosen:overview.initialIndex??0]
 const evidence=assessmentEvidenceStatus({result,section,report,locale})
 const dimension=section?.bandBasis==='unavailable'?null:result.dimensions?.find(d=>d.key===section?.key)
 const model=gaugeModel(dimension,result,locale)
 const range=model?.rangeReading?.current
 const descriptive=section?.bandBasis==='descriptive'
 const band=range?.label||model?.scoreLevelGuide?.current?.label||(!descriptive?section?.band:null)
 const translation=section?.limitations?.some(note=>/unvalidated|not independently validated|without confirmed|без подтвержд[её]нной|валидация не подтверждена/i.test(note))||String(result.translationVersion||'').includes('unvalidated')
 const review=sections.some(s=>s.recommendedReview)
 const shortTitle=title.replace(/\s*[·•]\s*\d+\s+(?:вопрос\S*|questions?|items?|preguntas?)\s*$/i,'')
 const allowed=report.verified!==false&&evidence.kind!=='unverified'&&verifiedHistoryResult(result)
 return <article className={styles.screen} data-discovery-result-screen>
  <div className={styles.top}>
   <div><p className={styles.eyebrow}>{t.course}</p><h1>{t.results}</h1></div>
   {row&&<Link className={styles.session} href={courseHref(lang,row.number)} prefetch={false}>{t.session} {row.number} {t.of} 16 <ChevronRight size={15} aria-hidden="true"/></Link>}
  </div>
  {row&&<div className={styles.detailHero} aria-hidden="true" style={{backgroundImage:'linear-gradient(90deg,#163b2e55,#44321918),url(/images/holistic-house/'+RESULT_ART[row.moduleIndex]+')'}}/>}
  <div className={styles.testHead}>
   <div><h2>{shortTitle}</h2><p>{questionCount>0?questionCount+' '+t.questions+' · ':''}{date}</p></div>
   {linked&&<nav className={styles.pager} aria-label={t.test+' '+(index+1)+' '+t.of+' '+slots.length}>
    {previous?<Link aria-label={t.previous} href={resultHref(previous)} prefetch={false}><ArrowLeft size={17}/></Link>:<button disabled aria-label={t.previous}><ArrowLeft size={17}/></button>}
    <span>{t.test} {index+1} {t.of} {slots.length}</span>
    {next?<Link aria-label={t.next} href={resultHref(next)} prefetch={false}><ArrowRight size={17}/></Link>:<button disabled aria-label={t.next}><ArrowRight size={17}/></button>}
   </nav>}
  </div>
  {!linked&&<p className={styles.status} role="status">{journal.phase==='loading'?t.pending:t.notLinked}</p>}
  <section className={styles.scoreCard} aria-label={t.score}>
   {allowed&&model?<div className={styles.measure}>
    <ScoreGauge dimension={dimension} result={result} locale={locale} showLegend={false} showScaleNote={false} showAnswerAnchors={false}/>
    <div className={styles.reading}><h3>{band||section.construct||section.title}</h3><p>{band&&(section.construct||section.title)}</p></div>
   </div>:<div className={styles.reading}><h3>{evidence.label}</h3><p>{allowed?(section?.construct||section?.title):evidence.summary}</p></div>}
   {allowed&&<p className={styles.explanation}>{descriptive?t.descriptive:evidence.summary}</p>}
   {allowed&&translation&&<p className={styles.warning} role="note">{t.translation}</p>}
   {allowed&&!descriptive&&<p className={styles.note}>{t.noDiagnosis}</p>}
   {allowed&&review&&<p className={styles.warning} role="note">{overview.reviewNote||t.review}</p>}
  </section>
  {allowed&&<div className={styles.metrics}>
   <span>{t.scaleCount}: <b>{sections.length}</b></span>
   {range?.displayRange&&<span>{t.range}: <b>{range.displayRange}</b></span>}
   {!range?.displayRange&&dimension&&<span>{t.scale}: <b>{dimension.min}–{dimension.max}</b></span>}
  </div>}
  <details className={styles.details} data-discovery-result-details open={initiallyOpen||undefined}>
   <summary><Info size={19} aria-hidden="true"/>{t.details}<ChevronDown size={19} aria-hidden="true"/></summary>
   <div className={styles.expanded}>{children}</div>
  </details>
  <Link href={'/'+locale+'/services'} className={styles.psychologist} prefetch={false}><MessageCircle size={24} aria-hidden="true"/><strong>{t.psychologist}</strong><ArrowRight size={21} aria-hidden="true"/></Link>
  <Link href={continuation} className={styles.continuation} prefetch={false}><Flower2 size={27} aria-hidden="true"/><span><strong>{nextRow?t.nextSession:finish?t.all:linked?t.continueSession:t.back}</strong><small>{t.course}{nextRow?' · '+t.session+' '+nextRow.number+' '+t.of+' 16':''}</small></span><ArrowRight size={21} aria-hidden="true"/></Link>
 </article>
}
