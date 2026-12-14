'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {importedWho} from '@/lib/app/wellbeing-golden.mjs'
import {latestWhoEntry,whoDraft,whoFormUrl} from '@/lib/app/v13-who-external.mjs'
import styles from './discovery-golden-frame.module.css'
import {ScoreGauge} from './assessment-gauge'
import {EXTERNAL_IMPORT_COPY} from '@/lib/app/v13-external-import-copy.mjs'
const copy={
 ru:{link:'Открыть официальный бланк ВОЗ',intro:'Заполните 5 вопросов официального бланка и введите сумму ответов от 0 до 25.',label:'Сумма (0–25)',consent:'Согласен сохранить этот результат в личном дневнике.',save:'Сохранить результат',saving:'Сохраняем…',retry:'Сохранение не подтверждено. Повторите сохранение.',saved:'Сохранённый результат',note:'Введённый вами результат, не подтверждённое прохождение теста. Выше — лучшее благополучие.',low:'Низкий результат: стоит обсудить самочувствие со специалистом. Это не диагноз.',again:'Внести новое измерение'},
 en:{link:'Open official WHO form',intro:'Complete the five questions on the official form and enter their total from 0 to 25.',label:'Total (0–25)',consent:'I agree to save this result in my private journal.',save:'Save result',saving:'Saving…',retry:'Save not confirmed. Please retry.',saved:'Saved result',note:'Self-entered result, not a verified test completion. Higher scores indicate better well-being.',low:'A low score suggests discussing your well-being with a professional. This is not a diagnosis.',again:'Add a new measurement'},
 es:{link:'Abrir formulario oficial de la OMS',intro:'Completa las cinco preguntas del formulario oficial e introduce la suma de 0 a 25.',label:'Total (0–25)',consent:'Acepto guardar este resultado en mi diario privado.',save:'Guardar resultado',saving:'Guardando…',retry:'No se confirmó el guardado. Reintenta.',saved:'Resultado guardado',note:'Resultado introducido por ti, no una prueba verificada. Una puntuación más alta indica mayor bienestar.',low:'Una puntuación baja sugiere consultar con un profesional. No es un diagnóstico.',again:'Añadir una nueva medición'}
}
export default function V13WhoResult({locale,owner,entries,onSaved}){
 const t=copy[locale]||copy.en,prior=latestWhoEntry(entries)
 const entry=EXTERNAL_IMPORT_COPY[locale]||EXTERNAL_IMPORT_COPY.en
 const [raw,setRaw]=useState(''),[consent,setConsent]=useState(false),[status,setStatus]=useState('idle'),[editing,setEditing]=useState(false)
 const attempt=useRef(null),live=useRef(false)
 useEffect(()=>{live.current=true;return()=>{live.current=false;attempt.current?.saver.discard();attempt.current=null}},[owner])
 const score=importedWho(raw)
 async function save(){
  if(!owner||score===null||!consent||attempt.current?.busy)return
  if(!attempt.current){const instant=new Date().toISOString(),timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';attempt.current={draft:whoDraft(raw,locale,crypto.randomUUID(),instant,timezone),saver:createJournalSaver(appFetch,owner),busy:false}}
  const a=attempt.current;a.busy=true;setStatus('saving')
  try{const entry=await a.saver.save(a.draft);if(!live.current||attempt.current!==a)return;onSaved(entry);a.saver.discard();attempt.current=null;setStatus('idle');setRaw('');setConsent(false);setEditing(false)}
  catch{if(live.current&&attempt.current===a)setStatus('error')}
  finally{a.busy=false}
 }
 if(!owner)return null
 return <div data-v13-who-external style={{display:'grid',gap:8}}>
 {!prior&&!editing&&<p>{entry.intro}</p>}
 {(prior||editing)&&<p>{t.note}</p>}
 {prior&&<><strong>{t.saved}: {prior.score}/100</strong><ScoreGauge dimension={{key:'who-5',value:prior.score,min:0,max:100,direction:'higher-reported-resource'}} locale={locale} compact showLegend={false} showAnswerAnchors={false}/>{prior.score<52&&<p>{t.low}</p>}<small>{new Date(prior.measuredAt).toLocaleDateString(locale)}</small></>}
 {(!prior||editing)&&<a className={styles.secondary} href={whoFormUrl(locale)} target="_blank" rel="noopener noreferrer">{t.link} ↗</a>}
 {!editing&&<button type="button" className={styles.secondary} onClick={()=>setEditing(true)}>{prior?t.again:entry.enter}</button>}
 {editing&&<><p>{t.intro}</p><label>{t.label}<input style={{display:'block',width:'100%',maxWidth:'100%',boxSizing:'border-box',minHeight:44}} type="number" inputMode="numeric" min="0" max="25" step="1" value={raw} disabled={status!=='idle'} onChange={e=>setRaw(e.target.value)}/></label>{score!==null&&<p>{score}/100</p>}<label style={{display:'flex',alignItems:'flex-start',gap:8,fontWeight:500}}><input style={{flex:'none',width:20,height:20,marginTop:2}} type="checkbox" checked={consent} disabled={status!=='idle'} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</label><button className={styles.primary} type="button" disabled={score===null||!consent||status==='saving'} onClick={()=>void save()}>{status==='saving'?t.saving:t.save}</button>{status==='error'&&<p role="alert">{t.retry}</p>}{status==='idle'&&<button className={styles.secondary} type="button" onClick={()=>{setEditing(false);setRaw('');setConsent(false)}}>{entry.cancel}</button>}</>}
 </div>
}
