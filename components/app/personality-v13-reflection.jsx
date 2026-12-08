'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {V13_REFLECTION_COPY,v13Reflection,scoreV13Reflection,v13ReflectionDraft,readV13Reflection} from '@/lib/app/personality-v13-reflection.mjs'
import styles from './discovery-golden-frame.module.css'
const auth=e=>e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'
export function V13ReflectionSummary({result,locale}){
 const t=V13_REFLECTION_COPY[locale],form=v13Reflection(result?.id,locale)
 const score=scoreV13Reflection(result?.id,locale,result?.answers)
 if(!t||!form||!score)return null
 return <div data-v13-reflection-summary>
  <p><strong>{t.sum}: {score.sum}/16</strong> · {t.language}: {result.locale.toUpperCase()}</p>
  <ul>{form.items.map((item,i)=><li key={i}>{item} — {t.anchors[score.answers[i]]} ({score.answers[i]}/4)</li>)}</ul>
  {score.equal?<p>{t.equal}</p>:<><p><strong>{t.lowest}</strong></p><ul>{score.lowest.map(i=><li key={i}>{form.items[i]}</li>)}</ul></>}
  <p><strong>{t.step}:</strong> {form.step}</p><p><small>{t.note}</small></p>
 </div>
}
export default function PersonalityV13Reflection({lessonId,locale,accountId,record,onSaved,onSessionLost,disabled=false}){
 const t=V13_REFLECTION_COPY[locale],form=v13Reflection(lessonId,locale)
 const [mode,setMode]=useState(record?'saved':'intro'),[index,setIndex]=useState(0),[answers,setAnswers]=useState([]),[result,setResult]=useState(record||null),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false)
 const saver=useRef(null),draft=useRef(null),live=useRef(null),inFlight=useRef(false)
 useEffect(()=>{
  const token={};live.current=token
  const instance=createJournalSaver(appFetch,accountId);saver.current=instance
  return()=>{live.current=null;instance.discard();saver.current=null}
 },[accountId])
 if(!t||!form||!accountId)return null
 function start(){setAnswers([]);setIndex(0);setMode('questions');setResult(null);setFailed(false);draft.current=null}
 function choose(n){
  if(disabled||inFlight.current||mode!=='questions')return
  const next=answers.slice();next[index]=n;setAnswers(next)
  if(index===3){
   const score=scoreV13Reflection(lessonId,locale,next)
   if(score){setResult(score);setMode('result')}
  }else setIndex(index+1)
 }
 async function save(){
  const score=scoreV13Reflection(lessonId,locale,result?.answers)
  if(!score||disabled||inFlight.current||!saver.current||mode!=='result')return
  const token=live.current
  inFlight.current=true;setBusy(true);setFailed(false)
  try{
   if(!draft.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone
    draft.current=v13ReflectionDraft({id:lessonId,locale,answers:score.answers,entryId:crypto.randomUUID(),timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   const entry=await saver.current.save(draft.current)
   if(live.current!==token)return
   const saved=readV13Reflection(entry)
   if(!saved||saved.id!==lessonId||saved.locale!==locale||saved.answers.some((n,i)=>n!==score.answers[i]))throw Error('V13_REFLECTION_UNCONFIRMED')
   draft.current=null;setResult(saved);setMode('saved');onSaved?.(entry)
  }catch(e){if(live.current===token){if(auth(e))onSessionLost?.();else setFailed(true)}}
  finally{if(live.current===token){inFlight.current=false;setBusy(false)}}
 }
 return <section data-v13-key-questions className={styles.review}>
  <h2>{t.heading}</h2>
  {mode==='intro'?<><p>{t.intro}</p><p><small>{t.note}</small></p><button type="button" className={styles.secondary} disabled={disabled} onClick={start}>{t.start} · 4 →</button></>:mode==='questions'?<>
   <p className={styles.kicker}>{index+1}/4</p><p>{t.intro}</p><h2>{form.items[index]}</h2>
   <div className={styles.choices}>{t.anchors.map((label,n)=><button key={n} type="button" aria-pressed={answers[index]===n} disabled={disabled} onClick={()=>choose(n)}>{n} · {label}</button>)}</div>
   {index>0&&<button type="button" className={styles.secondary} disabled={disabled} onClick={()=>setIndex(i=>i-1)}>{t.back}</button>}
  </>:<>
   <h2>{t.result}</h2><V13ReflectionSummary result={result} locale={locale}/>
   {mode==='saved'?<><p role="status">{t.saved}</p><button type="button" className={styles.secondary} disabled={disabled} onClick={start}>{t.again}</button></>:<>
    <p><small>{t.disclosure}</small></p>
    <div className={styles.choices}><button type="button" className={styles.primary} disabled={disabled||busy} onClick={()=>void save()}>{busy?t.loading:failed?t.retry:t.save}</button>
     <button type="button" disabled={disabled||busy||failed} onClick={()=>{setIndex(0);setMode('questions')}}>{t.edit}</button></div>
    {failed&&<p role="alert">{t.error}</p>}
   </>}
  </>}
 </section>
}
