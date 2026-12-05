'use client'
// Display the exact owner-scoped result from the authenticated API.
// No client-generated rating, diagnosis, aggregate or default.
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {antiStressMiniJournalDraft} from '@/lib/app/anti-stress-mini-daybook.mjs'
import styles from './anti-stress-result.module.css'
import {ExpressRelaxNextLesson} from './express-relax-completion'
import {validTensionRating,tensionChange} from '@/lib/coaching/relax-tension-rating.mjs'
const copy={
 en:{stress:'Self-reported tension',before:'Before',after:'After',missing:'Not recorded',confidence:'Confidence using the skill',signal:'Signal or need',resource:'Chosen support',observation:'My observation',carryover:'My reminder',status:'Practice',partial:'Some answers were left open or skipped',states:{attempted:'Tried',adapted:'Adapted',stopped:'Stopped',declined:'Declined',not_attempted:'Not tried'}},
 ru:{stress:'Напряжение по самооценке',before:'До',after:'После',missing:'Не записано',confidence:'Уверенность в навыке',signal:'Сигнал или потребность',resource:'Моя опора',observation:'Мои наблюдения',carryover:'Моя подсказка',status:'Практика',partial:'Некоторые ответы пропущены или остались открытыми',states:{attempted:'Попробовали',adapted:'Адаптировали',stopped:'Остановили',declined:'Отказались',not_attempted:'Не пробовали'}},
 es:{stress:'Tensión autoinformada',before:'Antes',after:'Después',missing:'No registrado',confidence:'Confianza en la habilidad',signal:'Señal o necesidad',resource:'Apoyo elegido',observation:'Mi observación',carryover:'Mi recordatorio',status:'Práctica',partial:'Algunas respuestas quedaron abiertas u omitidas',states:{attempted:'Probada',adapted:'Adaptada',stopped:'Detenida',declined:'Rechazada',not_attempted:'No realizada'}}
}
function Rating({label,value,missing}){
 const known=Number.isInteger(value)&&value>=0&&value<=10
 return <div className={styles.rating}><span>{label}</span><strong>{known?value+'/10':missing}</strong>{known&&<meter min={0} max={10} value={value} aria-label={label}/>}</div>
}
export function AntiStressTensionSummary({before,after,locale='en',comparable=true}){
 const t=copy[locale]||copy.en,delta=comparable?tensionChange(before,after):null
 const changeLabel=({en:'Change',ru:'Изменение',es:'Cambio'})[locale]||'Change'
 return <div className={styles.tensionSummary} data-relax-tension-summary>
  <div><span>{t.before}</span><strong>{validTensionRating(before)?before+'/10':'—'}</strong></div><span aria-hidden="true">→</span><div><span>{t.after}</span><strong>{validTensionRating(after)?after+'/10':'—'}</strong></div>
  {delta!==null&&<p>{changeLabel}: {delta>0?'+':''}{delta}</p>}
 </div>
}
const daybookCopy={
 en:['Save in private Daybook','Saving…','Saved in Daybook','Could not verify the save. Try again.','Open Daybook'],
 ru:['Сохранить в личный Daybook','Сохраняем…','Сохранено в Daybook','Не удалось подтвердить сохранение. Повторите попытку.','Открыть Daybook'],
 es:['Guardar en mi Daybook privado','Guardando…','Guardado en Daybook','No se pudo verificar el guardado. Inténtalo de nuevo.','Abrir Daybook'],
}
function MiniResultSave({receipt,locale,accountId,onSessionLost,completionCoachId}){
 const words=daybookCopy[locale]
 const saver=useRef(null),pending=useRef(null),inFlight=useRef(false)
 const [status,setStatus]=useState('idle')
 const id=receipt.binding.protocolId
 useEffect(()=>{
  const current=createJournalSaver(appFetch,accountId,()=>id)
  saver.current=current
  return ()=>{current.discard();saver.current=null}
 },[accountId,id])
 const draft=antiStressMiniJournalDraft(receipt,locale,Intl.DateTimeFormat().resolvedOptions().timeZone)
 if(!draft)return completionCoachId?<ExpressRelaxNextLesson coachId={completionCoachId} locale={locale}/>:null
 async function save(){
  const current=saver.current
  if(!current||inFlight.current)return
  inFlight.current=true;setStatus('busy')
  try{
   pending.current??=draft
   await current.save(pending.current)
   if(saver.current===current)setStatus('saved')
  }catch(error){
   if(saver.current!==current)return
   if(error.status===401||error.status===403||error.code==='ACCOUNT_CHANGED'){
    current.discard();pending.current=null;setStatus('unavailable');onSessionLost?.()
   }else setStatus('error')
  }finally{inFlight.current=false}
 }
 if(status==='unavailable')return null
 return <div data-anti-stress-mini-daybook>
  {status==='saved'?<><p role="status">{words[2]}</p><a href={'/'+locale+'/app/daybook?tab=journal'}>{words[4]}</a></>:<button type="button" disabled={status==='busy'} onClick={()=>void save()}>{status==='busy'?words[1]:words[0]}</button>}
  {status==='error'&&<p role="alert">{words[3]}</p>}
  {completionCoachId&&<ExpressRelaxNextLesson coachId={completionCoachId} locale={locale} busy={status==='busy'||status==='error'}/>}
 </div>
}
export default function AntiStressResult({miniReceipt,result=miniReceipt?.result,locale='en',hideMeditation=false,accountId,onSessionLost,completionCoachId}){
 if(!result||result.programType!=='therapy')return null
 const t=copy[locale]||copy.en
 const rows=[[t.signal,result.signalOrNeed],[t.resource,result.chosenResource],[t.observation,result.observation],[t.carryover,result.carryover],[t.status,t.states[result.practiceStatus]]]
 const planLabels=({en:['My regulation sequence','Alternative or stop rule','Available resources','Daily practice cue','Smallest fallback','When to seek support'],ru:['Моя последовательность','Запасной вариант или остановка','Доступные ресурсы','Момент ежедневной практики','Минимальный запасной вариант','Когда обратиться за поддержкой'],es:['Mi secuencia','Alternativa o parada','Recursos disponibles','Momento de práctica diaria','Alternativa mínima','Cuándo buscar apoyo']}[locale]||['My regulation sequence','Alternative or stop rule','Available resources','Daily practice cue','Smallest fallback','When to seek support'])
 if(result.calmPlan)rows.push([planLabels[0],result.calmPlan.steps],[planLabels[1],result.calmPlan.fallback])
 if(result.resourcePlan)rows.push([planLabels[2],result.resourcePlan.availableResources],[planLabels[3],result.resourcePlan.dailyCue],[planLabels[4],result.resourcePlan.fallback],[planLabels[5],result.resourcePlan.supportThreshold])
 return <section className={styles.card} data-anti-stress-result lang={copy[locale]?locale:'en'}>
  <h3>{result.skill}</h3>
  <h4>{t.stress}</h4><Rating label={t.before} value={result.stress?.before} missing={t.missing}/><Rating label={t.after} value={result.stress?.after} missing={t.missing}/>
  <Rating label={t.confidence} value={result.confidence} missing={t.missing}/>
  <dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{typeof value==='string'&&value.trim()?value:t.missing}</dd></div>)}</dl>
  {!hideMeditation&&['draft','saved'].includes(result.meditation?.status)&&typeof result.meditation.body==='string'&&<div><h4>{result.meditation.title}</h4>{result.meditation.body.split('\n\n').map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>}
  {result.partial&&<p>{t.partial}</p>}
  {accountId&&miniReceipt?.binding?.protocolId&&miniReceipt.result===result&&daybookCopy[locale]&&
   <MiniResultSave key={accountId+':'+miniReceipt.binding.protocolId} receipt={miniReceipt} locale={locale} accountId={accountId} onSessionLost={onSessionLost} completionCoachId={completionCoachId}/>}
 </section>
}
