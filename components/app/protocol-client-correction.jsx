'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {protocolCorrectionId} from '@/lib/app/protocol-correction-link.mjs'
import styles from './my-coaching-plan.module.css'
import DaybookCoachLink from './daybook-coach-link'
const words={
 en:{open:'View / edit my correction',label:'My correction or updated next step',save:'Save correction',saved:'Correction saved and verified',loading:'Loading correction…',error:'Could not verify correction. Retry or reopen this page.',retry:'Retry save',note:'Your private correction is linked to this protocol as a journal note. It never replaces the verified conversation or automatically shares it.'},
 ru:{open:'Просмотреть / исправить мой итог',label:'Моя корректировка или новый следующий шаг',save:'Сохранить корректировку',saved:'Корректировка сохранена и проверена',loading:'Загрузка корректировки…',error:'Не удалось подтвердить корректировку. Повторите сохранение или откройте страницу заново.',retry:'Повторить сохранение',note:'Личная корректировка связана с протоколом через запись дневника. Она не заменяет проверенный диалог и не передаётся автоматически.'},
 es:{open:'Ver / editar mi corrección',label:'Mi corrección o próximo paso actualizado',save:'Guardar corrección',saved:'Corrección guardada y verificada',loading:'Cargando corrección…',error:'No se pudo verificar la corrección. Reintenta o vuelve a abrir la página.',retry:'Reintentar guardado',note:'Tu corrección privada se vincula al protocolo mediante una nota del diario. No reemplaza la conversación verificada ni se comparte automáticamente.'}
}
const historyCopy={ru:{title:'История коррекций',revision:'Версия',earlier:'Более ранние версии не были сохранены до обновления системы.',limit:'Достигнут предел истории коррекций. Предыдущие версии сохранены; новая запись не сохранена.'},en:{title:'Correction history',revision:'Revision',earlier:'Earlier revisions were not retained before the system update.',limit:'Correction history limit reached. Earlier revisions are preserved; the new change was not saved.'},es:{title:'Historial de correcciones',revision:'Versión',earlier:'Las versiones anteriores no se conservaron antes de la actualización.',limit:'Se alcanzó el límite del historial. Las versiones anteriores se conservan; el cambio nuevo no se guardó.'}}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
function Editor({accountId,protocolId,locale}){
 const lang=Object.hasOwn(words,locale)?locale:'en',t=words[lang],h=historyCopy[lang],tag='pc:'+protocolId.toLowerCase()
 const [state,setState]=useState({phase:'loading',id:null,entry:null}),[text,setText]=useState(''),[status,setStatus]=useState('')
 const active=useRef(false),saver=useRef(null),pending=useRef(null),inFlight=useRef(false)
 useEffect(()=>{
  const controller=new AbortController(),instance=createJournalSaver(appFetch,accountId)
  active.current=true;saver.current=instance;pending.current=null
  ;(async()=>{
   try{
    const id=await protocolCorrectionId(protocolId)
    let entry=null
    try{const result=await appFetch('daybook-journal?id='+id,undefined,'GET',{accountId,signal:controller.signal});if(!result?.entry)throw Error('CORRECTION_READ');entry=result.entry}
    catch(error){if(error.status!==404||error.code!=='NOT_FOUND')throw error}
    if(entry&&(entry.id!==id||entry.kind!=='note'||!entry.tags?.includes(tag)||entry.goalId!==null))throw Error('CORRECTION_SCOPE')
    if(!controller.signal.aborted){setState({phase:'ready',id,entry});setText(entry?.text||'')}
   }catch{if(!controller.signal.aborted)setState({phase:'error',id:null,entry:null})}
  })()
  return()=>{active.current=false;controller.abort();instance.discard()}
 },[accountId,protocolId,tag])
 async function save(){
  if(inFlight.current||state.phase!=='ready'||!text.trim())return
  inFlight.current=true;setStatus('saving')
  try{
   if(!pending.current){
    const timezone=state.entry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
    pending.current={id:state.id,revision:state.entry?.revision||0,text:text.trim(),tags:[tag],kind:'note',locale:state.entry?.locale||lang,timezone,localDay:state.entry?.localDay||localJournalDay(new Date().toISOString(),timezone),goalId:null}
   }
   const entry=await saver.current.save(pending.current)
   if(active.current){pending.current=null;setState(s=>({...s,entry}));setText(entry.text);setStatus('saved')}
  }catch(error){if(active.current)setStatus(error?.code==='PROTOCOL_CORRECTION_HISTORY_LIMIT'?'limit':pending.current?'error':'')}
  finally{inFlight.current=false}
 }
 return <div className={styles.reportSection} data-protocol-correction-editor>
  <p>{t.note}</p>
  {state.phase==='loading'?<p role="status">{t.loading}</p>:state.phase==='error'?<p role="alert">{t.error}</p>:<>
   <label>{t.label}<textarea rows={4} maxLength={2000} value={text} disabled={status==='saving'||status==='error'||status==='limit'} onChange={e=>{setText(e.target.value);setStatus('')}}/></label>
   <button className={styles.primaryButton} type="button" disabled={status==='saving'||!text.trim()||status==='saved'||status==='limit'} onClick={()=>void save()}>{status==='error'?t.retry:t.save}</button>
   {status==='saved'&&<p role="status">{t.saved}</p>}{status==='error'&&<p role="alert">{t.error}</p>}{status==='limit'&&<p role="alert">{h.limit}</p>}
   {state.entry&&state.entry.text===text&&!['saving','error','limit'].includes(status)&&
    <DaybookCoachLink accountId={accountId} locale={lang} kind="journal" itemId={state.entry.id} revision={state.entry.revision}
     onSessionLost={()=>{saver.current?.discard();pending.current=null;setText('');setState({phase:'error',id:null,entry:null})}}/>}
   {state.entry?.revision>1&&<details data-protocol-correction-history><summary>{h.title}</summary>
    {(state.entry.correctionHistory?.[0]?.revision??state.entry.revision)>1&&<p>{h.earlier}</p>}
    {[...(state.entry.correctionHistory||[])].reverse().map(row=><article key={row.revision}><strong>{h.revision} {row.revision}</strong> · <time dateTime={row.updatedAt}>{new Date(row.updatedAt).toLocaleString(lang)}</time><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.text}</p></article>)}
   </details>}
  </>}
 </div>
}
export default function ProtocolClientCorrection({accountId,protocolId,locale='en',openFromLink=false}){
 const [open,setOpen]=useState(false),t=words[locale]||words.en,anchor=useRef(null)
 useEffect(()=>{
  if(!openFromLink||window.location.hash!=='#protocol-correction')return
  setOpen(true)
  const frame=requestAnimationFrame(()=>anchor.current?.scrollIntoView({block:'start'}))
  return()=>cancelAnimationFrame(frame)
 },[openFromLink,accountId,protocolId])
 if(!accountId||!uuid.test(protocolId||''))return null
 return <section ref={anchor} id={openFromLink?'protocol-correction':undefined}><button type="button" className={styles.primaryButton} data-protocol-correction-open aria-expanded={open} onClick={()=>setOpen(true)}>{t.open}</button>{open&&<Editor key={accountId+':'+protocolId} accountId={accountId} protocolId={protocolId} locale={locale}/>}</section>
}
