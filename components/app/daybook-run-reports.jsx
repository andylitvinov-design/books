'use client'
import {useEffect,useState,useRef} from 'react'
import Link from 'next/link'
import {ArrowLeft,BarChart3,ChevronRight,Download,Flower2,Leaf} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {collectDaybookRunReport,runReportCopy} from '@/lib/app/daybook-run-reports.mjs'
import {expressReportCopy} from '@/lib/app/express-daybook-report.mjs'
import {openCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import styles from './express-daybook-reports.module.css'
const show=n=>Number.isInteger(n)?n+'/10':'—'
function Gauge({value,label,kind,missing}){
 return <div className={styles.gauge} data-report-gauge={kind}><svg aria-hidden="true" viewBox="0 0 110 68"><path d="M10 60 A45 45 0 0 1 100 60" className={styles.track}/>{Number.isInteger(value)&&value>0&&<path d="M10 60 A45 45 0 0 1 100 60" pathLength="100" strokeDasharray={value*10+' 100'} className={kind==='before'?styles.beforeArc:styles.nowArc}/>}</svg><strong data-report-value={kind}>{show(value)}</strong><b>{label}</b>{value==null&&<small>{missing}</small>}</div>
}
function Section({title,subtitle,art,children,marker}){
 return <details className={styles.disclosure} data-report-section={marker}><summary><span className={styles[art]} aria-hidden="true"/><span><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={24} aria-hidden="true"/></summary><div className={styles.detail}>{children}</div></details>
}
export default function DaybookRunReports({accountId,locale='en',program,runId,invalid,onSessionLost}){
 const lang=['en','ru','es'].includes(locale)?locale:'en',t=expressReportCopy(lang),words=runReportCopy(lang)
 const [state,setState]=useState(null),[retry,setRetry]=useState(0),[pdfError,setPdfError]=useState(false)
 const lost=useRef(onSessionLost);lost.current=onSessionLost
 const scope=accountId+':'+program+':'+runId+':'+lang
 useEffect(()=>{
  if(!accountId||invalid||!runId)return
  const c=new AbortController()
  setState({scope,phase:'loading'});setPdfError(false)
  collectDaybookRunReport(appFetch,{accountId,program,runId,locale:lang,signal:c.signal}).then(report=>{if(!c.signal.aborted)setState({scope,phase:'ready',report})}).catch(e=>{
   if(c.signal.aborted)return
   if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'){lost.current?.();return}
   setState({scope,phase:'error'})
  })
  return()=>c.abort()
 },[accountId,program,runId,lang,scope,invalid,retry])
 const ready=state?.scope===scope&&state.phase==='ready',report=ready?state.report:null
 const fail=invalid||state?.scope===scope&&state.phase==='error'
 function pdf(){if(!report?.pdf)return;try{setPdfError(false);openCoachingSessionPdf({...report.pdf,sessionDate:Date.now()})}catch{setPdfError(true)}}
 const title=program==='clarity'?words.clarity:program==='anti-stress'?words.deep:t.title
 return <section className={styles.root} data-daybook-run-reports={program||'invalid'}>
 <header className={styles.header}><Link href={'/'+lang+'/my-page#daybook'} prefetch={false} aria-label={t.back}><ArrowLeft size={25}/></Link><div><strong>✦ Holistic House</strong><h1>{t.title}</h1></div></header>
 <section className={styles.banner}><Flower2 size={35} aria-hidden="true"/><div><h2>{title}</h2><p>{words.sub}</p></div></section>
 {!report?<section className={styles.panel}><p role={fail?'alert':'status'}>{fail?t.error:t.loading}</p>{fail&&!invalid&&<button type="button" className={styles.load} onClick={()=>setRetry(n=>n+1)}>{({en:'Retry',ru:'Повторить',es:'Reintentar'})[lang]}</button>}</section>:<>
 <section className={styles.panel} data-report-progress><h2><BarChart3 size={25}/>{t.progress}</h2><p className={styles.note}>{report.metric}</p><div className={styles.gauges}><Gauge value={report.latest?.before??null} label={t.was} kind="before" missing={t.missing}/><Gauge value={report.latest?.after??null} label={t.now} kind="now" missing={t.missing}/><Gauge value={null} label={t.plan} kind="plan" missing={words.notSet}/></div><p className={styles.note}>{words.notice}</p></section>
 <section className={styles.panel} data-report-insights><h2><Leaf size={25}/>{t.insights}</h2><p className={styles.insight}>{words.verified}: {report.reviewed}/{report.total}</p>{!report.complete&&<p className={styles.note}>{words.partial}</p>}{report.confidence!==null&&<p><strong>{words.confidence}: {show(report.confidence)}</strong></p>}<div className={styles.methods}>{report.records.filter(r=>r.before!==null||r.after!==null).map((r,i)=><div className={styles.method} key={r.id}><span>{report.sections.find(s=>s.id===r.id)?.title||words.session+' '+(i+1)}</span><div className={styles.bars} aria-hidden="true">{[r.before,r.after].map((v,j)=><span key={j}>{v!==null&&<i style={{width:v*10+'%'}}/>}</span>)}</div><b>{show(r.before)} → {show(r.after)}</b></div>)}</div></section>
 <Section title={report.passport} subtitle={t.passportSub} art="passportArt" marker="passport"><ul className={styles.items}>{report.sections.map(s=><li key={s.id}><strong>{s.title}</strong>{s.fields.length?s.fields.map(f=><p key={f.id}><b>{f.label}: </b>{f.value}</p>):s.text?<p style={{whiteSpace:'pre-wrap'}}>{s.text}</p>:<p>{words[s.status]||words.missing}</p>}</li>)}</ul></Section>
 <Section title={t.recommendations} subtitle={t.recommendationsSub} art="recommendArt" marker="recommendations">{report.recommendations.length?<ul className={styles.items}>{report.recommendations.map(f=><li key={f.id}><strong>{f.label}</strong><p>{f.value}</p></li>)}</ul>:<p>{words.noAdvice}</p>}</Section>
 <Section title={t.sessions} subtitle={words.sub} art="sessionArt" marker="sessions"><ul className={styles.items}>{report.sections.map(s=><li key={s.id}><strong>{s.title}</strong><p>{words[s.status]||words.missing}</p><Link href={s.href} prefetch={false}>{words.review} ›</Link></li>)}</ul></Section>
 <button type="button" className={styles.pdf} data-report-download disabled={!report.pdf} onClick={pdf}><Download size={25}/>{t.pdf}</button>{!report.pdf&&<p className={styles.note}>{t.pdfWait}</p>}{pdfError&&<p role="alert">{t.pdfError}</p>}
 </>}
 </section>
}
