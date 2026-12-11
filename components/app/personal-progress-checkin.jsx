'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {PROGRESS_METRICS,PERSONAL_SKILLS,SKILL_LEVELS,CURRENT_EXPRESS_PRACTICES,progressJournalDraft} from '@/lib/app/personal-progress-events.mjs'
import {EXPRESS_INDEPENDENT_EDITION} from '@/lib/coaching/express-relax-independent-practices.mjs'
import styles from './personal-progress.module.css'
const text={
 en:{title:'Record my progress',type:'Record type',checkin:'State self-rating',skill:'Skill self-assessment',practice:'Independent practice completed',metric:'Indicator',value:'0 = none · 10 = maximum',goal:'Select goal',level:'Level by your own assessment',method:'Practice',minutes:'Minutes (optional)',usefulness:'Usefulness (0–10, optional)',save:'Confirm and save',saving:'Saving…',saved:'Saved',retry:'Retry the same record',error:'Save not confirmed. Retry this record before entering a new one.',private:'Only in your private journal. These are your own observations, not verified mastery or course completion.'},
 ru:{title:'Записать мой прогресс',type:'Тип записи',checkin:'Самооценка состояния',skill:'Самооценка навыка',practice:'Самостоятельная практика выполнена',metric:'Показатель',value:'0 — отсутствует · 10 — максимум',goal:'Выберите цель',level:'Уровень по вашей самооценке',method:'Практика',minutes:'Минуты (необязательно)',usefulness:'Полезность (0–10, необязательно)',save:'Подтвердить и сохранить',saving:'Сохранение…',saved:'Сохранено',retry:'Повторить ту же запись',error:'Сохранение не подтверждено. Повторите эту запись перед созданием новой.',private:'Только в личном дневнике. Это ваши наблюдения, а не подтверждённое освоение или прохождение курса.'},
 es:{title:'Registrar mi progreso',type:'Tipo de registro',checkin:'Autoevaluación del estado',skill:'Autoevaluación de habilidad',practice:'Práctica autónoma realizada',metric:'Indicador',value:'0 = ninguno · 10 = máximo',goal:'Selecciona la meta',level:'Nivel según tu autoevaluación',method:'Práctica',minutes:'Minutos (opcional)',usefulness:'Utilidad (0–10, opcional)',save:'Confirmar y guardar',saving:'Guardando…',saved:'Guardado',retry:'Reintentar el mismo registro',error:'Guardado sin confirmar. Reintenta este registro antes de crear otro.',private:'Solo en tu diario privado. Son tus observaciones, no una certificación ni una finalización del curso.'}
}
const numeric=(raw,min,max)=>raw!==''&&Number.isInteger(Number(raw))&&Number(raw)>=min&&Number(raw)<=max?Number(raw):null
export default function PersonalProgressCheckin({accountId,locale='en',goals=[],onSaved,onLockChange}){
 const lang=text[locale]?locale:'en',t=text[lang]
 const [type,setType]=useState('checkin'),[metric,setMetric]=useState('stress'),[value,setValue]=useState(''),[goalId,setGoalId]=useState('')
 const [skill,setSkill]=useState('grounding'),[level,setLevel]=useState(''),[coachId,setCoachId]=useState('mira'),[minutes,setMinutes]=useState(''),[usefulness,setUsefulness]=useState('')
 const [status,setStatus]=useState('idle'),session=useRef(null),pending=useRef(null),busy=useRef(false)
 useEffect(()=>{
  if(!accountId)return
  const c=new AbortController(),ctx={accountId,c,saver:createJournalSaver((path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:c.signal}),accountId)}
  session.current=ctx
  pending.current=null;busy.current=false;setStatus('idle')
  return()=>{c.abort();ctx.saver.discard();if(session.current===ctx)session.current=null}
 },[accountId])
 const valid=type==='checkin'?numeric(value,0,10)!==null&&(metric!=='goal-progress'||goals.some(g=>g.id===goalId)):type==='skill'?numeric(level,1,4)!==null:(minutes===''||numeric(minutes,1,240)!==null)&&(usefulness===''||numeric(usefulness,0,10)!==null)
 const locked=status==='saving'||status==='error'
 useEffect(()=>{onLockChange?.(locked);return()=>onLockChange?.(false)},[locked,onLockChange])
 async function save(){
  const ctx=session.current
  if(!ctx||ctx.accountId!==accountId||busy.current||!pending.current&&!valid)return
  busy.current=true;setStatus('saving')
  try{
   if(!pending.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    const input=type==='checkin'?{type,metric,value:Number(value)}:type==='skill'?{type,skill,level:Number(level)}:{type,coachId,practiceEdition:EXPRESS_INDEPENDENT_EDITION,minutes:numeric(minutes,1,240),usefulness:numeric(usefulness,0,10)}
    pending.current=progressJournalDraft(input,{id:crypto.randomUUID(),goalId:type==='checkin'&&metric==='goal-progress'?goalId:null,locale:lang,timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   const entry=await ctx.saver.save(pending.current)
   if(session.current!==ctx||ctx.c.signal.aborted)return
   pending.current=null;setStatus('saved');setValue('');setLevel('');setMinutes('');setUsefulness('');onSaved?.(entry)
  }catch{if(session.current===ctx&&!ctx.c.signal.aborted)setStatus('error')}
  finally{if(session.current===ctx)busy.current=false}
 }
 if(!accountId)return null
 return <details data-personal-progress-checkin><summary>{t.title}</summary><p className={styles.note}>{t.private}</p>
 <fieldset className={styles.form} disabled={locked}>
 <label>{t.type}<select value={type} onChange={e=>{setType(e.target.value);setStatus('idle')}}>{['checkin','skill','practice'].map(k=><option key={k} value={k}>{t[k]}</option>)}</select></label>
 {type==='checkin'&&<><label>{t.metric}<select value={metric} onChange={e=>{setMetric(e.target.value);setValue('')}}>{Object.entries(PROGRESS_METRICS).filter(([k])=>k!=='goal-progress'||goals.length>0).map(([k,l])=><option key={k} value={k}>{l[lang]}</option>)}</select></label>{metric==='goal-progress'&&<label>{t.goal}<select value={goalId} onChange={e=>setGoalId(e.target.value)}><option value="">{t.goal}</option>{goals.map(g=><option value={g.id} key={g.id}>{g.title}</option>)}</select></label>}<label>{t.value}<input type="number" min="0" max="10" step="1" value={value} onChange={e=>setValue(e.target.value)}/></label></>}
 {type==='skill'&&<><label>{t.skill}<select value={skill} onChange={e=>{setSkill(e.target.value);setLevel('')}}>{Object.entries(PERSONAL_SKILLS).map(([id,l])=><option key={id} value={id}>{l[lang]}</option>)}</select></label><label>{t.level}<select value={level} onChange={e=>setLevel(e.target.value)}><option value="">{t.level}</option>{SKILL_LEVELS.map((l,i)=><option key={i} value={i+1}>{l[lang]}</option>)}</select></label></>}
 {type==='practice'&&<><label>{t.method}<select value={coachId} onChange={e=>setCoachId(e.target.value)}>{Object.entries(CURRENT_EXPRESS_PRACTICES).map(([id,l])=><option key={id} value={id}>{l[lang]}</option>)}</select></label><label>{t.minutes}<input type="number" min="1" max="240" step="1" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label><label>{t.usefulness}<input type="number" min="0" max="10" step="1" value={usefulness} onChange={e=>setUsefulness(e.target.value)}/></label></>}
 </fieldset>
 <button type="button" className={styles.action} disabled={status==='saving'||!valid&&status!=='error'} onClick={()=>void save()}>{status==='saving'?t.saving:status==='error'?t.retry:t.save}</button>
 {status==='error'&&<p role="alert">{t.error}</p>}{status==='saved'&&<p role="status">{t.saved}</p>}
 </details>
}
