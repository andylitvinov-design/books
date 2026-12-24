'use client'
import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {ArrowLeft,BarChart3,ChevronRight,Download,Leaf,Flower2} from 'lucide-react'
import {expressDaybookReport,expressDaybookReportPdf,reportChange,expressReportCopy} from '@/lib/app/express-daybook-report.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import {openCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import styles from './express-daybook-reports.module.css'
import ExpressReportTarget from './express-report-target'
import ExpressCourseProtocols from './express-course-protocols'
import {expressRelaxJournalProgress} from '@/lib/coaching/express-relax.mjs'
const AssignedPractice=dynamic(()=>import('./daybook-assigned-express-practice'))
const show=n=>Number.isInteger(n)?n+'/10':'—'
function Gauge({value,label,kind,missing}){
 return <div className={styles.gauge} data-report-gauge={kind}><svg aria-hidden="true" viewBox="0 0 110 68"><path d="M10 60 A45 45 0 0 1 100 60" className={styles.track}/>{Number.isInteger(value)&&value>0&&<path d="M10 60 A45 45 0 0 1 100 60" pathLength="100" strokeDasharray={value*10+' 100'} className={kind==='before'?styles.beforeArc:styles.nowArc}/>}</svg><strong data-report-value={kind}>{show(value)}</strong><b>{label}</b>{value===null&&<small>{missing}</small>}</div>
}
function Section({title,subtitle,art,children,marker,onToggle}){
 return <details className={styles.disclosure} data-report-section={marker} onToggle={onToggle}><summary><span className={styles[art]} aria-hidden="true"/><span><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={24} aria-hidden="true"/></summary><div className={styles.detail}>{children}</div></details>
}
function TensionHistory({rows,t}){
 if(!rows.length)return null
 const start=Date.parse(rows[0].day+'T00:00:00Z'),end=Date.parse(rows.at(-1).day+'T00:00:00Z')
 const x=day=>start===end?160:30+260*(Date.parse(day+'T00:00:00Z')-start)/(end-start),y=v=>110-v*9
 return <div data-report-history-chart><h3>{t.trend}</h3><svg className={styles.trend} role="img" aria-label={t.trend} viewBox="0 0 320 136">{[0,5,10].map(v=><g key={v}><line x1="25" x2="300" y1={y(v)} y2={y(v)} stroke="currentColor" opacity=".18"/><text x="3" y={y(v)+4} fontSize="11" fill="currentColor">{v}</text></g>)}{['before','after'].map((key,i)=><g key={key} stroke={i?'#26865b':'#bf8b34'} fill={i?'#26865b':'#bf8b34'}>{rows.map((r,j)=>{const p=rows[j-1];return p&&p[key]!==null&&r[key]!==null&&Date.parse(r.day)-Date.parse(p.day)===86400000?<line key={r.id} x1={x(p.day)} x2={x(r.day)} y1={y(p[key])} y2={y(r[key])} strokeWidth="2"/>:null})}{rows.map(r=>r[key]!==null?<circle key={r.id} cx={x(r.day)+(i?2:-2)} cy={y(r[key])} r="3.5"><title>{r.day+' · '+t[key]+': '+show(r[key])}</title></circle>:null)}</g>)}<text x="25" y="130" fontSize="10" fill="currentColor">{rows[0].day}</text>{rows.length>1&&<text x="300" y="130" textAnchor="end" fontSize="10" fill="currentColor">{rows.at(-1).day}</text>}</svg><p className={styles.note}><span className={styles.legendBefore}/> {t.before} <span className={styles.legendAfter}/> {t.after}</p></div>
}
export default function ExpressDaybookReports({locale='en',accountId,entries,hasMore,busy,onMore,error,onSaved}){
 const lang=['en','ru','es'].includes(locale)?locale:'en',t=expressReportCopy(lang)
 const [today,setToday]=useState(null),[pdfError,setPdfError]=useState(false),[recommendVisited,setRecommendVisited]=useState(false)
 useEffect(()=>{setToday(localJournalDay(new Date().toISOString(),Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'))},[])
 const r=useMemo(()=>expressDaybookReport(entries,{complete:!hasMore&&!error,today,locale:lang}),[entries,hasMore,error,today,lang])
 const latest=r.latest,topic=latest?.topic?tensionTopicLabel(latest.topic,lang):null
 const assignmentProgress=useMemo(()=>expressRelaxJournalProgress(entries,{complete:r.complete}),[entries,r.complete])
 const options=today?expressDaybookReportPdf(r,{locale:lang,today}):null
 const name=id=>r.methods.find(m=>m.lesson.coachId===id)?.lesson.title[lang]||id
 function exportReport(){if(!options)return;try{setPdfError(false);openCoachingSessionPdf(options)}catch{setPdfError(true)}}
 return <section className={styles.root} data-express-reports-screen>
  <header className={styles.header}><Link href={'/'+lang+'/my-page#daybook'} prefetch={false} aria-label={t.back}><ArrowLeft size={25}/></Link><div><strong>✦ Holistic House</strong><h1 data-express-reports-title>{t.title}</h1></div></header>
  <section className={styles.banner}><Flower2 size={35} aria-hidden="true"/><div><h2>{t.course}</h2><p>{t.sub}</p></div></section>
  {!today?<p role="status">{t.loading}</p>:<>
   {!r.complete&&<section className={styles.panel} role="status"><p>{error?t.error:t.partial}</p>{hasMore&&<button type="button" disabled={busy} className={styles.load} onClick={onMore}>{busy?t.loading:t.load}</button>}</section>}
   <section className={styles.panel} data-report-progress><h2><BarChart3 size={25}/>{t.progress}</h2><p className={styles.note}>{latest?t.latest+' · '+latest.day+(topic?' · '+topic:''):t.empty}</p><div className={styles.gauges}><Gauge value={latest?.before??null} label={t.was} kind="before" missing={t.missing}/><Gauge value={latest?.after??null} label={t.now} kind="now" missing={t.missing}/><Gauge value={r.target} label={t.plan} kind="plan" missing={t.notSet}/></div><p className={styles.insight}>{reportChange(r,t)}</p><p className={styles.note}>{t.notice}</p>{r.complete&&accountId&&latest?.topic&&latest.topic!=='other'&&<ExpressReportTarget key={accountId+':'+latest.topic+':'+(r.targetRecordId||'new')} accountId={accountId} locale={lang} topic={latest.topic} target={r.target} t={t} onSaved={onSaved}/>}</section>
   <section className={styles.panel} data-report-insights><h2><Leaf size={25}/>{t.insights}</h2><div className={styles.counts}>{[[r.reviewed,t.reviewed],[r.comfortable,t.comfortableCount],[r.independent,t.independent]].map(([v,label])=><div key={label}><strong>{r.complete?v:'—'}{r.complete?'/7':''}</strong><small>{label}</small></div>)}</div>
    <div className={styles.methods}>{r.methods.map((m,i)=><div key={m.lesson.id} className={styles.method} data-report-method={m.lesson.coachId}><span>{i+1}. {m.lesson.title[lang]}</span><div className={styles.bars} aria-hidden="true">{[m.before,m.after].map((v,j)=><span key={j}>{v!==null&&<i style={{width:v*10+'%'}}/>}</span>)}</div><b>{show(m.before)} → {show(m.after)}</b></div>)}</div><p className={styles.note}><span className={styles.legendBefore}/> {t.before} <span className={styles.legendAfter}/> {t.after}</p>
   </section>
   <Section title={t.passport} subtitle={t.passportSub} art="passportArt" marker="passport"><ul className={styles.items}>{r.methods.map(m=><li key={m.lesson.id}><strong>{m.lesson.title[lang]}</strong><p>{m.feedback?t[m.feedback]:t.missing}{m.localDay?' · '+m.localDay:''}{m.topic?' · '+tensionTopicLabel(m.topic,lang):''}</p></li>)}</ul></Section>
   <Section title={t.recommendations} subtitle={t.recommendationsSub} art="recommendArt" marker="recommendations" onToggle={e=>{if(e.currentTarget.open)setRecommendVisited(true)}}>{r.recommendations.length?<ul className={styles.items}>{r.recommendations.map(q=><li key={q.coachId}><strong>{name(q.coachId)}</strong><p>{t[q.kind]}</p></li>)}</ul>:<p>{r.complete?t.noAdvice:t.partial}</p>}{recommendVisited&&r.complete&&accountId&&<AssignedPractice accountId={accountId} locale={lang} progress={assignmentProgress} onSaved={onSaved}/>}<Link href={'/'+lang+'/app/daybook?program=express-relax#find-practice'} prefetch={false}>{t.find} ›</Link></Section>
   <Section title={t.sessions} subtitle={t.sessionsSub} art="sessionArt" marker="sessions"><TensionHistory rows={r.series} t={t}/><ul className={styles.items}>{r.methods.map((m,i)=><li key={m.lesson.id}><strong>{i+1}. {m.lesson.title[lang]}</strong><p>{m.attemptId?(m.closed?t.closed:t.unfinished):t.empty}</p>{m.attemptId&&<p>{t.before}: {show(m.before)} · {t.after}: {show(m.after)}{m.feedback?' · '+t[m.feedback]:''}</p>}</li>)}</ul>{r.attempts.length>0&&<><h3>{t.history}</h3><ul className={styles.items}>{r.attempts.slice().reverse().map(a=><li key={a.id}><strong>{a.day} · {name(a.coachId)}</strong><p>{a.topic?tensionTopicLabel(a.topic,lang)+' · ':''}{show(a.before)} → {show(a.after)} · {a.closed?t.closed:t.unfinished}</p></li>)}</ul></>}{r.assignedUnverified>0&&<p role="status">{t.assignedUnverified}</p>}{r.assigned.length>0&&<><h3>{t.assigned}</h3><ul className={styles.items}>{r.assigned.slice().reverse().map(a=><li key={a.id}><strong>{a.day} · {name(a.coachId)}</strong><p>{a.status==='completed'?t.completed:t.stopped} · {show(a.before)} → {show(a.after)}</p></li>)}</ul></>}</Section>
   <ExpressCourseProtocols lang={lang} progress={assignmentProgress}/>
   <button type="button" className={styles.pdf} data-report-download disabled={!options} onClick={exportReport}><Download size={25}/>{t.pdf}</button>{!options&&<p className={styles.note}>{t.pdfWait}</p>}{pdfError&&<p role="alert">{t.pdfError}</p>}
  </>}
 </section>
}
