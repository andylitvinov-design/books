'use client'

import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {acquaintanceScenario} from '@/lib/coaching/coach-acquaintance.mjs'
import styles from './my-page-client-profile.module.css'

const words={
 en:{title:'Review your introduction',choose:'Choose the details to add to your coaching profile. You can correct them here.',approve:'Confirm selected details',discard:'Close without saving details',none:'There are no details to confirm.',saved:'Your confirmed details are in your coaching profile.',closed:'Your review is complete.',loading:'Loading the introduction…',failed:'Could not verify this introduction. Reload to try again.',retry:'Reload review'},
 ru:{title:'Итоги знакомства',choose:'Выберите, какие сведения добавить в профиль коучинга. Здесь их можно исправить.',approve:'Подтвердить выбранное',discard:'Закрыть без сохранения сведений',none:'Сведений для подтверждения нет.',saved:'Подтверждённые сведения появились в вашем профиле коучинга.',closed:'Сверка завершена.',loading:'Загружаем итоги знакомства…',failed:'Не удалось проверить итоги знакомства. Загрузите их заново.',retry:'Загрузить итоги'},
 es:{title:'Revisa tu presentación',choose:'Elige los datos que quieres añadir a tu perfil de coaching. Puedes corregirlos aquí.',approve:'Confirmar datos seleccionados',discard:'Cerrar sin guardar datos',none:'No hay datos para confirmar.',saved:'Los datos confirmados están en tu perfil de coaching.',closed:'La revisión ha terminado.',loading:'Cargando la presentación…',failed:'No pudimos verificar la presentación. Vuelve a cargarla.',retry:'Volver a cargar'},
}

export default function MyPageAcquaintanceReview({accountId,encounterId,locale,onReviewed}){
 const t=words[locale]||words.en
 const [data,setData]=useState(null),[checked,setChecked]=useState([]),[corrections,setCorrections]=useState({})
 const questions=new Map(acquaintanceScenario(locale,data?.encounter?.scenarioVersion).questions.map(question=>[question.field,question.label||question.question]))
 const [attempt,setAttempt]=useState(0),[error,setError]=useState(false),[busy,setBusy]=useState(false),[result,setResult]=useState('')
 const request=useRef(null),operation=useRef(null)
 useEffect(()=>{
  const controller=new AbortController();request.current=controller
  setError(false);setData(null);setChecked([]);setCorrections({});setResult('');operation.current=null
  appFetch('my-coach/acquaintance',undefined,'GET',{accountId,signal:controller.signal}).then(value=>{
   if(controller.signal.aborted)return
   if(value.encounter?.id!==encounterId||value.encounter.phase!=='ended')throw Error('ENCOUNTER_CHANGED')
   if(value.encounter.reviewed){setResult('closed');return}
   setData(value)
  }).catch(()=>{if(!controller.signal.aborted)setError(true)})
  return ()=>controller.abort()
 },[accountId,encounterId,attempt])
 async function submit(approvedFields){
  const signal=request.current?.signal
  if(!data||busy||!signal||signal.aborted)return
  setBusy(true);setError(false)
  const values=Object.fromEntries(approvedFields.filter(field=>corrections[field]!==undefined).map(field=>[field,corrections[field].trim()]))
  const payload={action:'review',encounterId,revision:data.encounter.revision,profileRevision:data.profileRevision,
   approvedFields,shareApproved:approvedFields.length>0,corrections:values}
  const key=JSON.stringify(payload)
  if(operation.current?.key!==key)operation.current={key,id:crypto.randomUUID()}
  try{
   const saved=await appFetch('my-coach/acquaintance',{...payload,operationId:operation.current.id},'POST',{accountId,signal})
   if(signal.aborted)return
   if(saved.encounter?.id!==encounterId||saved.reviewed!==true)throw Error('REVIEW_UNCONFIRMED')
   setData(null);setResult(saved.saved?'saved':'closed');onReviewed?.()
  }catch{if(!signal.aborted)setError(true)}
  finally{if(!signal.aborted)setBusy(false)}
 }
 return <section className={styles.editor} aria-label={t.title} data-coach-acquaintance-review>
  <h2>{t.title}</h2>
  {result&&<p role="status">{t[result]}</p>}
  {error&&<p role="alert">{t.failed} <button type="button" className={styles.secondary} disabled={busy} onClick={()=>setAttempt(value=>value+1)}>{t.retry}</button></p>}
  {!data&&!error&&!result&&<p role="status">{t.loading}</p>}
  {data&&<fieldset className={styles.group} disabled={busy}>
   <legend>{data.encounter.candidates.length?t.choose:t.none}</legend>
   {data.encounter.candidates.map(({field,value})=><div key={field} className={styles.field}>
    <label><input type="checkbox" checked={checked.includes(field)} onChange={event=>{
     const selected=event.target.checked
     setChecked(old=>selected?[...old,field]:old.filter(item=>item!==field))
    }}/> {questions.get(field)}</label>
    <textarea aria-label={questions.get(field)} rows={2} maxLength={field==='preferred_name'?60:400}
     readOnly={!checked.includes(field)} value={corrections[field]??value} onChange={event=>{
      const value=event.target.value;setCorrections(old=>({...old,[field]:value}))
     }}/>
   </div>)}
   {data.encounter.candidates.length>0&&<button type="button" className={styles.save}
    disabled={!checked.length||checked.some(field=>corrections[field]?.trim()==='')} onClick={()=>void submit(checked)}>{t.approve}</button>}
   <button type="button" className={styles.secondary} onClick={()=>void submit([])}>{t.discard}</button>
  </fieldset>}
 </section>
}
