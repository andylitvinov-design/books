'use client'
import {useEffect,useMemo,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {COACHING_EFFECT_LABELS,COACHING_EFFECT_EMPTY,validCoachingEffectScores,coachingEffectRows} from '@/lib/coaching/coaching-effect.mjs'
import {createCoachingEffectRecorder} from '@/lib/coaching/coaching-effect-recorder.mjs'

const copy={
 ru:{before:'До сессии',after:'После сессии',private:'Личная самооценка (необязательно). 0 — минимально, 10 — максимально. Оценки сохраняются в Daybook, не передаются голосовой модели.',empty:'Не оценено',save:'Сохранить оценку',saving:'Сохранение…',saved:'Оценка сохранена',error:'Сохранение или загрузка не подтверждены. Повторите попытку перед выходом.',retry:'Повторить',result:'До → после'},
 en:{before:'Before the session',after:'After the session',private:'Optional private self-rating. 0 = minimum, 10 = maximum. Saved in your Daybook, not sent to the voice model.',empty:'Not rated',save:'Save rating',saving:'Saving…',saved:'Rating saved',error:'Loading or saving was not confirmed. Retry before leaving.',retry:'Retry',result:'Before → after'},
 es:{before:'Antes de la sesión',after:'Después de la sesión',private:'Autoevaluación privada opcional. 0 = mínimo, 10 = máximo. Se guarda en Daybook y no se envía al modelo de voz.',empty:'Sin valoración',save:'Guardar valoración',saving:'Guardando…',saved:'Valoración guardada',error:'No se confirmó la carga o el guardado. Reintenta antes de salir.',retry:'Reintentar',result:'Antes → después'}
}
export function CoachingEffectInputs({kind,locale,phase='before',values=COACHING_EFFECT_EMPTY,onChange,disabled=false}){
 const lang=copy[locale]?locale:'en',t=copy[lang]
 return <fieldset data-coaching-effect-phase={phase} disabled={disabled} style={{display:'grid',gap:8,margin:'12px 0',padding:12,border:'1px solid #8b857a66',borderRadius:12,minWidth:0}}>
  <legend>{t[phase]}</legend><small>{t.private}</small>
  {COACHING_EFFECT_LABELS[kind].map((label,i)=><label key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,minHeight:44}}><span>{label[lang]}</span><select value={values[i]??''} onChange={e=>onChange(values.map((v,j)=>i===j?(e.target.value===''?null:Number(e.target.value)):v))} style={{minHeight:44,maxWidth:'48%'}}><option value="">{t.empty}</option>{Array.from({length:11},(_,n)=><option key={n} value={n}>{n}/10</option>)}</select></label>)}
 </fieldset>
}
export default function CoachingEffectAfter({recorder,accountId,sessionId,kind,scenarioVersion,locale,disabled=false}){
 const controller=useMemo(()=>recorder?.accountId===accountId&&recorder.sessionId===sessionId&&recorder.sessionKind===kind&&recorder.scenarioVersion===scenarioVersion?recorder:createCoachingEffectRecorder({fetcher:appFetch,accountId,sessionId,sessionKind:kind,scenarioVersion,locale}),[recorder,accountId,sessionId,kind,scenarioVersion,locale])
 const [view,setView]=useState(null),[values,setValues]=useState(COACHING_EFFECT_EMPTY)
 const lang=copy[locale]?locale:'en',t=copy[lang]
 useEffect(()=>{setValues(COACHING_EFFECT_EMPTY);setView(null);if(!controller)return;const unsubscribe=controller.subscribe(value=>setView({controller,value}));if(!controller.snapshot().pendingPhase)void controller.load();return unsubscribe},[controller])
 if(!controller||view?.controller!==controller)return null
 const s=view.value
 return <section data-coaching-effect-result style={{display:'grid',gap:8,margin:'12px 0'}}>
  {s.event&&<div style={{display:'grid',gap:4}}><strong>{t.result}</strong>{coachingEffectRows(s.event,lang).map((r,i)=><div key={i} style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><span>{r.label}</span><span>{r.before??'—'} → {r.after??'—'}{r.change!==null?' ('+(r.change>0?'+':'')+r.change+')':''}</span></div>)}</div>}
  {s.loaded&&!s.event?.after&&<><CoachingEffectInputs kind={kind} locale={locale} phase="after" values={values} onChange={setValues} disabled={disabled||s.state==='saving'||Boolean(s.pendingPhase)}/><button type="button" style={{minHeight:44}} disabled={disabled||s.state==='saving'||Boolean(s.pendingPhase)||!validCoachingEffectScores(values)} onClick={()=>controller.record('after',values)}>{t.save}</button></>}
  {s.state==='saving'&&<p role="status">{t.saving}</p>}
  {s.state==='saved'&&s.event?.after&&<p role="status">{t.saved}</p>}
  {s.state==='error'&&<><p role="alert">{t.error}</p><button type="button" disabled={disabled} onClick={()=>void controller.retry()}>{t.retry}</button></>}
 </section>
}
