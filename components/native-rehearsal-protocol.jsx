'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {nativeRehearsalJournalDraft} from '@/lib/coaching/native-rehearsal-protocol.mjs'
import styles from './native-rehearsal-protocol.module.css'

const copy={
 ru:{title:'Учебный протокол',empty:'Пока нет точно распознанных ответов на вопросы примера.',notice:'Проверьте вымышленные ответы. Уберите любые личные сведения. В Daybook сохраняются только выбранные поля, не звук и не весь диалог.',remove:'Убрать',skipped:'Пропущено',save:'Сохранить пример в Daybook',saving:'Сохраняем…',saved:'Учебный пример сохранён в Daybook.',error:'Сохранение не подтверждено. Повторите тот же запрос.',retry:'Повторить сохранение',pending:'Ожидает ответа',candidate:'Учебный ответ · не проверен',noFields:'Нет полей учебного протокола на этом этапе.'},
 en:{title:'Practice protocol',empty:'No precisely matched example answers yet.',notice:'Review these fictional answers and remove any personal details. Daybook keeps only the selected fields, not audio or the full dialogue.',remove:'Remove',skipped:'Skipped',save:'Save example to Daybook',saving:'Saving…',saved:'Practice example saved to Daybook.',error:'Save not confirmed. Retry the same request.',retry:'Retry save',pending:'Awaiting answer',candidate:'Example answer · unverified',noFields:'No example protocol fields in this stage.'}
}
export default function NativeRehearsalProtocol({spec,snapshot,accountId,running}){
 const mini=spec.mode==='relax-preferences',ru=spec.locale==='ru'
 const t=mini?{...copy[spec.locale],title:ru?'Протокол релакса':'Relax protocol',notice:ru?'Здесь только нейтральные варианты упражнения. Проверьте их перед сохранением в Daybook. Личные сведения и весь разговор не сохраняются.':'Only neutral exercise choices appear here. Review them before saving to Daybook. Personal information and the full conversation are not saved.',save:ru?'Сохранить в Daybook':'Save to Daybook',saved:ru?'Выбор практики сохранён в Daybook.':'Exercise choices saved to Daybook.',candidate:ru?'Ответ · ожидает проверки':'Answer · awaiting review',noFields:ru?'На этом этапе нет отдельных полей.':'No separate fields in this stage.'}:copy[spec.locale]
 const saver=useRef(null),request=useRef(null),mounted=useRef(false)
 const [excluded,setExcluded]=useState([]),[status,setStatus]=useState('idle')
 useEffect(()=>{
  mounted.current=true;saver.current=createJournalSaver(appFetch,accountId)
  return ()=>{mounted.current=false;saver.current?.discard()}
 },[accountId])
 const rows=(snapshot?.rows||[]).filter(row=>!excluded.includes(row.fieldId))
 const byField=new Map(rows.map(row=>[row.fieldId,row]))
 async function save(){
  if(running||!snapshot||!rows.length||status==='saving'||status==='saved'||!saver.current)return
  setStatus('saving')
  try{
   if(!request.current){
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone
    request.current=nativeRehearsalJournalDraft(snapshot,{timezone,localDay:localJournalDay(new Date().toISOString(),timezone),exclude:excluded})
   }
   await saver.current.save(request.current)
   if(mounted.current)setStatus('saved')
  }catch{if(mounted.current)setStatus('error')}
 }
 return <section className={styles.panel} data-native-rehearsal-protocol aria-label={t.title}>
  <p>{t.notice}</p>
  {spec.stages.map(stage=>{
   const fields=spec.fields.filter(field=>field.stage===stage.id)
   return <section key={stage.id} className={styles.stage} data-native-protocol-stage={stage.id}>
    <h3>{stage.label} <small>{fields.filter(field=>byField.get(field.id)?.status==='candidate').length}/{fields.length}</small></h3>
    {fields.length===0?<p>{t.noFields}</p>:<dl>{fields.map(field=>{
     const row=byField.get(field.id)
     return <div key={field.id} data-native-protocol-field={field.id} data-native-field-status={row?.status||'pending'}>
      <dt>{field.label}</dt>
      <dd><small>{row?.status==='candidate'?t.candidate:row?.status==='skipped'?t.skipped:t.pending}</small>{row?.status==='candidate'&&<p>{row.value}</p>}</dd>
      {row&&!running&&status==='idle'&&<button type="button" onClick={()=>setExcluded(previous=>[...previous,row.fieldId])} aria-label={t.remove+': '+row.label}>{t.remove}</button>}
     </div>
    })}</dl>}
   </section>
  })}
  {!running&&rows.length>0&&status!=='saved'&&<button className={styles.save} type="button" disabled={status==='saving'} onClick={()=>void save()}>{status==='saving'?t.saving:status==='error'?t.retry:t.save}</button>}
  {status==='saved'&&<p role="status">{t.saved}</p>}{status==='error'&&<p role="alert">{t.error}</p>}
 </section>
}
