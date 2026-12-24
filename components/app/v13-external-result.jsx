'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {V13_EXTERNAL,externalDraft,externalValues,externalRecords,displayedExternalValues} from '@/lib/app/v13-external-results.mjs'
import styles from './discovery-golden-frame.module.css'
import {EXTERNAL_IMPORT_COPY} from '@/lib/app/v13-external-import-copy.mjs'
const copy={
 ru:{note:'Заполните методику по первоисточнику. Введённые баллы — ваша личная запись, не подтверждённое прохождение теста Holistic House и не диагноз.',link:'Открыть первоисточник и ключ',target:'Выберите, о каких отношениях отвечаете',choose:'Выбрать',couple:'Заполняйте только о существующих романтических отношениях.',centered:'Введите 10 показателей, центрированных по инструкции автора: направление высоких значений должно означать большую относительную важность. Не вводите общий балл.',consent:'Я согласен сохранить эти данные в личном дневнике.',save:'Сохранить результат',saving:'Сохранение…',retry:'Сохранение не подтверждено. Повторите ту же операцию.',saved:'Сохранённые показатели',again:'Новое измерение',skip:'Пропустить'},
 en:{note:'Complete the source questionnaire. Entered scores are personal journal records, not verified Holistic House test completions or diagnoses.',link:'Open source and scoring key',target:'Choose the relationship you rated',choose:'Choose',couple:'Complete only for a current romantic relationship.',centered:'Enter 10 centered scores following the author’s coding instructions: higher values must mean greater relative importance. Do not enter a total.',consent:'I consent to saving these data in my private journal.',save:'Save result',saving:'Saving…',retry:'Save not confirmed. Retry the same operation.',saved:'Saved scores',again:'New measurement',skip:'Skip'},
 es:{note:'Completa el cuestionario de la fuente. Las puntuaciones son anotaciones personales, no pruebas verificadas de Holistic House ni diagnósticos.',link:'Abrir fuente y clave de puntuación',target:'Elige la relación evaluada',choose:'Elegir',couple:'Completa solo sobre una relación romántica actual.',centered:'Introduce 10 puntuaciones centradas según las instrucciones del autor: los valores altos deben indicar mayor importancia relativa. No introduzcas un total.',consent:'Acepto guardar estos datos en mi diario privado.',save:'Guardar resultado',saving:'Guardando…',retry:'No se confirmó el guardado. Reintenta la misma operación.',saved:'Puntuaciones guardadas',again:'Nueva medición',skip:'Omitir'}
}
export default function V13ExternalResult({slot,locale,owner,entries,onSaved,onSkip}){
 const t=copy[locale]||copy.en,key=slot.definitionKey,form=V13_EXTERNAL[key],prior=externalRecords(entries,key)
 const entry=EXTERNAL_IMPORT_COPY[locale]||EXTERNAL_IMPORT_COPY.en
 const [raw,setRaw]=useState({}),[target,setTarget]=useState(''),[consent,setConsent]=useState(false),[status,setStatus]=useState('idle'),[editing,setEditing]=useState(false)
 const attempt=useRef(null),live=useRef(false)
 useEffect(()=>{live.current=true;return()=>{live.current=false;attempt.current?.saver.discard();attempt.current=null}},[owner,key])
 const valid=Boolean(form&&externalValues(key,raw,form.targets?target:null))
 async function save(){
  if(!owner||!valid||!consent||attempt.current?.busy)return
  if(!attempt.current){const instant=new Date().toISOString(),timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';attempt.current={draft:externalDraft(key,raw,form.targets?target:null,locale,crypto.randomUUID(),instant,timezone),saver:createJournalSaver(appFetch,owner),busy:false}}
  const a=attempt.current;a.busy=true;setStatus('saving')
  try{const entry=await a.saver.save(a.draft);if(!live.current||attempt.current!==a)return;onSaved(entry);a.saver.discard();attempt.current=null;setStatus('idle');setRaw({});setTarget('');setConsent(false);setEditing(false)}
  catch{if(live.current&&attempt.current===a)setStatus('error')}
  finally{a.busy=false}
 }
 if(!owner||!form)return null
 // Preserve separate relationship targets. Display the latest saved result for each, never a pooled average.
 const latest=prior.filter((r,i)=>prior.findIndex(x=>x.target===r.target)===i)
 return <div data-v13-external-result={key} style={{display:'grid',gap:8}}>
 {(!prior.length&&!editing)&&<p>{entry.intro}</p>}
 {(prior.length>0||editing)&&<p>{t.note}</p>}
 {latest.map(record=><section key={record.id}><strong>{t.saved}{record.target?' · '+form.targets[record.target][locale]:''}</strong><small style={{display:'block'}}>{new Date(record.measuredAt).toLocaleDateString(locale)}</small>{displayedExternalValues(record).map(f=><p key={f.key}>{f.label[locale]}: <strong>{Number(f.value.toFixed(2))}</strong> ({f.min}–{f.max})</p>)}</section>)}
 {onSkip&&!editing&&<button className={styles.primary} type="button" onClick={onSkip}>{entry.next}</button>}
 {(!prior.length||editing)&&<a className={styles.secondary} href={form.url} target="_blank" rel="noopener noreferrer">{editing?t.link:entry.source} ↗</a>}
 {!editing&&<button className={styles.secondary} type="button" onClick={()=>setEditing(true)}>{prior.length?t.again:entry.enter}</button>}
 {editing&&<><small style={{display:'block'}}>{form.source}</small>{form.couplesOnly&&<p>{t.couple}</p>}{form.centered&&<p>{t.centered}</p>}{form.targets&&<label>{t.target}<select style={{display:'block',width:'100%',minHeight:44}} disabled={status!=='idle'} value={target} onChange={e=>setTarget(e.target.value)}><option value="">{t.choose}</option>{Object.entries(form.targets).map(([id,l])=><option key={id} value={id}>{l[locale]}</option>)}</select></label>}{form.fields.map(f=><label key={f.key} style={{display:'block',marginTop:8}}>{f.label[locale]} ({f.min}–{f.max})<input style={{display:'block',width:'100%',maxWidth:'100%',boxSizing:'border-box',minHeight:44}} type="number" inputMode={f.step===1?'numeric':'decimal'} min={f.min} max={f.max} step={f.step} value={raw[f.key]??''} disabled={status!=='idle'} onChange={e=>setRaw(old=>({...old,[f.key]:e.target.value}))}/></label>)}<label style={{display:'flex',alignItems:'flex-start',gap:8,fontWeight:500}}><input style={{flex:'none',width:20,height:20,marginTop:2}} type="checkbox" checked={consent} disabled={status!=='idle'} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</label><button className={styles.primary} type="button" disabled={!valid||!consent||status==='saving'} onClick={()=>void save()}>{status==='saving'?t.saving:t.save}</button>{status==='error'&&<p role="alert">{t.retry}</p>}{status==='idle'&&<button className={styles.secondary} type="button" onClick={()=>{setEditing(false);setRaw({});setTarget('');setConsent(false)}}>{entry.cancel}</button>}</>}
 {onSkip&&editing&&<button className={styles.secondary} type="button" disabled={status!=='idle'} onClick={onSkip}>{entry.next}</button>}</div>
}
