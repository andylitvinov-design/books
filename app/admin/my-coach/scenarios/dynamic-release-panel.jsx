'use client'
import {useEffect,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import {studioScenarioHistory,reviewStudioDynamicScenario,registerStudioDynamicScenario,changeStudioDynamicScenario} from './release-actions'
import styles from '../coaches/studio.module.css'
export default function DynamicReleasePanel({sourceId,revision,slug}){
 const router=useRouter()
 const [status,setStatus]=useState(null),[proof,setProof]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const operation=useRef({reviewId:null,releaseId:null,registerIntent:null,pointer:null,epoch:0,historySequence:0,busy:false})
 async function load(){
  const g=operation.current,epoch=g.epoch,sequence=++g.historySequence
  const current=()=>epoch===g.epoch&&sequence===g.historySequence
  try{const result=await studioScenarioHistory({sourceId,revision});if(!current())return
   if(result?.error||result?.sourceId!==sourceId||result?.revision!==revision||result?.slug!==slug){setStatus(null);setMessage(result?.error??'Состояние не подтверждено.');return}
   setStatus(result)
   if(g.registerIntent&&result.activeReleaseId===g.registerIntent.releaseId&&result.activeRevision===g.registerIntent.expectedActiveRevision+1&&
     result.active?.sessionId===g.registerIntent.sessionId&&result.active?.templateVersion===g.registerIntent.templateVersion&&result.active?.admitted===false&&
     Array.isArray(result.releases)&&result.releases.some(r=>r.releaseId===g.registerIntent.releaseId&&r.revision===g.registerIntent.revision&&
       r.sessionId===g.registerIntent.sessionId&&r.templateVersion===g.registerIntent.templateVersion)){
    setProof(null);g.reviewId=null;g.releaseId=null;g.registerIntent=null
    setMessage('Версия зарегистрирована. Публичный запуск пока недоступен.');router.refresh()
   }
  }catch{if(current()){setStatus(null);setMessage('Состояние не подтверждено.')}}
 }
 useEffect(()=>{void load();return()=>{operation.current.epoch++}},[sourceId,revision,slug])
 async function act(kind,target=null){
  const g=operation.current,epoch=g.epoch,retryPointer=kind==='retry-pointer',retryRegister=kind==='register'&&Boolean(g.registerIntent)
  if(g.busy||(!status&&!retryPointer&&!retryRegister))return
  if(retryPointer?!g.pointer:Boolean(g.pointer))return
  // A missing registration receipt leaves its original CAS intent unresolved.
  // No new review, pointer write, or replacement registration can race it.
  if(g.registerIntent&&!retryRegister)return
  if(kind==='register'&&!proof&&!retryRegister)return
  if(kind==='rollback'||kind==='unpublish')if(!window.confirm(kind==='rollback'?'Переключить активную версию?':'Снять сценарий с внутренней регистрации?'))return
  g.historySequence++;g.busy=true;setBusy(true);setMessage('')
  try{
   let result
   if(kind==='review'){
    g.reviewId??=crypto.randomUUID()
    result=await reviewStudioDynamicScenario({sourceId,revision,reviewId:g.reviewId})
    if(epoch!==g.epoch)return
    if(!result?.error&&result?.sourceId===sourceId&&result?.revision===revision&&result?.reviewId===g.reviewId&&typeof result.sessionId==='string'&&Boolean(result.sessionId)&&typeof result.templateVersion==='string'&&Boolean(result.templateVersion)){
     setProof(result);setMessage('Ревизия проверена.');return
    }
   }else if(kind==='register'){
    g.releaseId??=crypto.randomUUID()
    g.registerIntent??={sourceId,revision,reviewId:proof.reviewId,releaseId:g.releaseId,expectedActiveReleaseId:status.activeReleaseId,expectedActiveRevision:status.activeRevision,sessionId:proof.sessionId,templateVersion:proof.templateVersion}
    const {sessionId,templateVersion,...request}=g.registerIntent
    result=await registerStudioDynamicScenario(request)
    if(epoch!==g.epoch)return
    if(!result?.error&&result?.releaseId===g.releaseId&&result?.sourceId===sourceId&&result?.revision===revision&&result?.activeRevision===g.registerIntent.expectedActiveRevision+1&&result?.sessionId===sessionId&&result?.templateVersion===templateVersion&&result?.admitted===false){
     setMessage('Версия зарегистрирована. Публичный запуск пока недоступен.');setProof(null);g.reviewId=null;g.releaseId=null;g.registerIntent=null;await load();router.refresh();return
    }
   }else{
    // Never infer a lost operation receipt from a matching active pointer. A retry
    // uses the original compare-and-swap expectation and operation identity.
    const intent=retryPointer?g.pointer.intent:{slug,action:kind,expectedActiveReleaseId:status.activeReleaseId,expectedActiveRevision:status.activeRevision,targetReleaseId:target}
    if(!retryPointer)g.pointer={intent,id:crypto.randomUUID()}
    const operationId=g.pointer.id
    result=await changeStudioDynamicScenario({...intent,operationId})
    if(epoch!==g.epoch)return
    if(!result?.error&&result?.operationId===operationId&&result?.slug===intent.slug&&result?.activeReleaseId===intent.targetReleaseId&&result?.activeRevision===intent.expectedActiveRevision+1&&result?.admitted===false){
     g.pointer=null;setMessage(intent.action==='rollback'?'Версия переключена.':'Сценарий снят с внутренней регистрации.');await load();router.refresh();return
    }
   }
   setMessage(result?.error??'Не удалось подтвердить операцию. Обновите состояние.')
  }catch{if(epoch===g.epoch)setMessage('Нет подтверждения. Проверьте состояние.')}
  finally{if(epoch===g.epoch){g.busy=false;setBusy(false)}}
 }
 function discardPointerConfirmation(){
  const g=operation.current;if(g.busy||!g.pointer)return
  if(!window.confirm('Закрыть ожидание подтверждения? Это не отменяет уже выполненную операцию.'))return
  g.pointer=null;setStatus(null);setMessage('Ожидание закрыто. Состояние проверяется.');void load()
 }
 function closeRegistrationConfirmation(){
  const g=operation.current;if(g.busy||!g.registerIntent)return
  if(!window.confirm('Закрыть ожидание регистрации? Это не отменяет уже выполненную регистрацию.'))return
  g.registerIntent=null;g.reviewId=null;g.releaseId=null;setProof(null);setStatus(null)
  setMessage('Ожидание закрыто. Состояние проверяется.');void load()
 }
 const pendingPointer=Boolean(operation.current.pointer),pendingRegister=Boolean(operation.current.registerIntent)
 return <section className={styles.panel} aria-label="Внутренний реестр сценариев">
  <h3>Регистрация и версии сценария</h3>
  <p>Зарегистрированная версия пока доступна только для внутренней проверки. Публичный живой голос требует отдельного допуска движка.</p>
  <p><button type="button" disabled={busy} onClick={load}>Обновить состояние</button></p>
  {pendingPointer&&<p><button type="button" disabled={busy} onClick={()=>act('retry-pointer')}>Повторить подтверждение операции</button>{' '}<button type="button" disabled={busy} onClick={discardPointerConfirmation}>Закрыть ожидание подтверждения</button></p>}
  {pendingRegister&&<p>{!status&&<button type="button" disabled={busy} onClick={()=>act('register')}>Повторить подтверждение регистрации</button>}{' '}<button type="button" disabled={busy} onClick={closeRegistrationConfirmation}>Закрыть ожидание регистрации</button></p>}
  {status&&<><p>Активная версия: {status.active?.sessionId??'нет'}</p>
   <button type="button" disabled={busy||pendingPointer||pendingRegister} onClick={()=>act('review')}>Подтвердить сохранённую ревизию</button>
   <button type="button" className={styles.primary} disabled={busy||pendingPointer||(!proof&&!pendingRegister)} onClick={()=>act('register')}>Зарегистрировать версию</button>
   {status.releases.map(r=><p key={r.releaseId}><code>{r.sessionId}</code> · ред. {r.revision} {r.releaseId===status.activeReleaseId?'(активна)':<button type="button" disabled={busy||pendingPointer||pendingRegister} onClick={()=>act('rollback',r.releaseId)}>Переключить</button>}</p>)}
   {status.activeReleaseId&&<button type="button" disabled={busy||pendingPointer||pendingRegister} onClick={()=>act('unpublish')}>Снять с регистрации</button>}
  </>}
  <button type="button" disabled>Опубликовать для посетителей</button>
  <p role="status">{busy?'Проверяем…':message}</p>
 </section>
}
