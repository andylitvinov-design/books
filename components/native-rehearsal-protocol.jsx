'use client'
import {useCallback,useEffect,useImperativeHandle,useId,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {createNativeJournalSaver} from '@/lib/coaching/native-journal-outbox.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {createNativeReviewedAutosave,nativeReviewedSaveSession,nativeProtocolReviewState} from '@/lib/coaching/native-rehearsal-reviewed-save.mjs'
import styles from './native-rehearsal-protocol.module.css'
import {expressRelaxCompletion} from '@/lib/coaching/express-relax-completion.mjs'
import {nativeEntryCheckLabel} from '@/lib/coaching/native-resume-voice-choice.mjs'
import {nativeVisibleProtocolFields,nativeProtocolSnapshotMatches} from '@/lib/coaching/native-rehearsal-protocol.mjs'
import {nativeCheckpointStage} from '@/lib/coaching/native-session-continuity.mjs'

const copy={
 ru:{title:'Учебный протокол',notice:'Проверяйте только нейтральные вымышленные примеры. Проверенные обычные ответы сохраняются после записи черновика, если автосохранение включено. Остальные ответы можно подтвердить вручную. Черновая расшифровка сохраняется отдельно; её наличие не подтверждает правильность ответа.',remove:'Пропустить ответ',skipped:'Пропущено',saving:'Сохраняем проверенные ответы…',saved:'Проверенные примеры сохранены в Daybook.',error:'Повторите отправку. Не очищайте данные сайта до подтверждения.',retry:'Повторить сохранение',pending:'Ожидает ответа',candidate:'Учебный ответ · не проверен',reviewed:'Разрешено сохранение',stored:'Сохранён в Daybook',verify:'Подтвердить ответ',changed:'Новый вариант · требует подтверждения',noFields:'Нет полей учебного протокола на этом этапе.',archive:'Открыть Daybook'},
 en:{title:'Practice protocol',notice:'Review only neutral fictional examples. Verified informational answers are saved after draft storage when automatic saving is enabled. Other answers can be confirmed manually. The draft transcript is stored separately; its existence does not verify an answer.',remove:'Skip answer',skipped:'Skipped',saving:'Saving reviewed answers…',saved:'Reviewed examples saved in Daybook.',error:'Retry and keep site data until confirmed.',retry:'Retry save',pending:'Awaiting answer',candidate:'Example answer · unverified',reviewed:'Approved for saving',stored:'Saved in Daybook',verify:'Confirm answer',changed:'New answer · needs confirmation',noFields:'No example protocol fields in this stage.',archive:'Open Daybook'}
}
const empty={state:'idle',revision:0,reviewed:[],saved:[],excluded:[]}
const draftCopy={
 ru:{title:'Черновой протокол · история ответов',notice:'Здесь исходные ответы из диалога, включая ответы, которые требуют уточнения. Проверенные ответы появляются в чистовом протоколе.',unassigned:'Тема требует уточнения',candidate:'Ответ ожидает проверки',suggested:'Предложенное соответствие · проверьте',unresolved:'Исходный ответ · требует проверки',recognition_uncertain:'Распознавание не подтверждено',provisional:'Распознанный фрагмент · ожидает завершения'},
 en:{title:'Draft protocol · answer history',notice:'Original replies from the dialogue remain here, including replies that need clarification. Reviewed replies appear in the final protocol.',unassigned:'Topic needs clarification',candidate:'Reply awaiting review',suggested:'Suggested field · verify',unresolved:'Original reply · needs review',recognition_uncertain:'Recognition not verified',provisional:'Recognized fragment · awaiting completion'},
 es:{title:'Protocolo borrador · historial de respuestas',notice:'Aquí se conservan las respuestas originales del diálogo, incluidas las que necesitan aclaración. Las respuestas revisadas aparecen en el protocolo final.',unassigned:'Tema por aclarar',candidate:'Respuesta pendiente de revisión',suggested:'Campo sugerido · revisar',unresolved:'Respuesta original · pendiente de revisión',recognition_uncertain:'Reconocimiento sin verificar',provisional:'Fragmento reconocido · pendiente de finalizar'}
}
// The stored labels are part of the canonical historical journal format.
// Present the current question's meaning consistently in both live tabs,
// without renaming saved fields or making old notes unreadable.
function currentProtocolLabel(spec,field){
 if(spec.compactExpress!==true||spec.protocolCourseId!=='express-relax')return field.label
 const labels=spec.locale==='ru'?{opening_preference:'Текущее состояние',neutral_anchor:'Фокус практики',practice_permission:'Согласие на практику'}:{opening_preference:'Current state',neutral_anchor:'Practice focus',practice_permission:'Practice permission'}
 return labels[field.id]||field.label
}
// A protocol edition owns its field order and stages. Never hide new
// checkpoints merely because a historical compact layout did not name them.
function compactProtocolGroups(spec){
 const ru=spec.locale==='ru',groups=[]
 const legacy=spec.fields.some(field=>field.id==='opening_preference')
 const old={
  start_permission:['contact-state',ru?'Контакт и состояние':'Contact and state'],
  coach_reflection:['contact-state',ru?'Контакт и состояние':'Contact and state'],
  opening_preference:['contact-state',ru?'Контакт и состояние':'Contact and state'],
  neutral_anchor:['preference',ru?'Потребность и опора':'Preferred support'],
  practice_permission:['practice',ru?'Практика':'Practice'],
  practice_feedback:['result',ru?'Результат':'Result'],
  practice_followup:['result',ru?'Результат':'Result']
 }
 for(const field of spec.fields){
  const stage=spec.stages.find(s=>s.id===field.stage)
  const [id,label]=legacy&&Object.hasOwn(old,field.id)?old[field.id]:[field.stage,stage?.label||field.label]
  let group=groups.at(-1)
  if(!group||group.stageId!==id){
   group={id:id+'-'+groups.length,stageId:id,label,fields:[]}
   groups.push(group)
  }
  group.fields.push(field.id)
 }
 return groups
}
export function NativeDraftProtocolHistory({spec,snapshot,locale=spec.locale,renderReview=null}){
 const attempts=snapshot?.draftAttempts
 if(!Array.isArray(attempts)||!attempts.length)return null
 const t=draftCopy[locale]||draftCopy.en,fields=new Map(spec.fields.map(field=>[field.id,currentProtocolLabel(spec,field)]))
 return <section className={styles.stage} data-native-draft-protocol aria-label={t.title}>
  <h3>{t.title} · {attempts.length}</h3>
  <p>{t.notice}</p>
  <ol>{attempts.map(attempt=><li key={attempt.sequence} data-native-draft-answer={attempt.sequence} data-native-draft-field={attempt.fieldId??'unassigned'} data-native-draft-state={attempt.state}>
   <strong>{fields.get(attempt.fieldId)||t.unassigned}</strong>
   <p><small>{attempt.binding==='review_suggestion'&&attempt.state==='candidate'?t.suggested:t[attempt.state]||t.unresolved}{attempt.settled===false&&attempt.state!=='recognition_uncertain'?' · '+t.provisional:''}</small></p>
   <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{attempt.text}</p>
   {renderReview?.(attempt)}
  </li>)}</ol>
 </section>
}
// The history and field checklist remain mounted under the same session controller.
const protocolTabsCopy={
 ru:{label:'Протокол сессии',final:'Чистовой',draft:'Черновой',previous:'Предыдущий',empty:'Исходные ответы появятся здесь по ходу разговора.',waiting:'Текущая сессия ещё не началась. Выберите продолжение или начало заново.',historyTitle:'История · предыдущий чистовой протокол',historyEmpty:'Нет загруженного предыдущего протокола.',historyNotice:'Снимок прежней записи до продолжения или начала заново. Текущие изменения не меняют этот снимок.',saved:'Сохранено: ',skipped:'Пропущено',missing:'Не было сохранено'},
 en:{label:'Session protocol',final:'Reviewed',draft:'Draft',previous:'Previous',empty:'Original replies will appear here during the conversation.',waiting:'The current session has not started. Choose whether to continue or start again.',historyTitle:'History · previous reviewed protocol',historyEmpty:'No previous protocol loaded.',historyNotice:'Snapshot of the previous record before continuing or starting again. Current changes do not alter this snapshot.',saved:'Saved: ',skipped:'Skipped',missing:'Not previously saved'},
 es:{label:'Protocolo de sesión',final:'Revisado',draft:'Borrador',previous:'Anterior',empty:'Las respuestas originales aparecerán aquí durante la conversación.',waiting:'La sesión actual aún no ha comenzado. Elige continuar o empezar de nuevo.',historyTitle:'Historial · protocolo revisado anterior',historyEmpty:'No se ha cargado un protocolo anterior.',historyNotice:'Copia del registro anterior antes de continuar o empezar de nuevo. Los cambios actuales no modifican esta copia.',saved:'Guardado: ',skipped:'Omitido',missing:'Sin guardar anteriormente'}
}
const protocolTabOrder=['draft','final','previous']
const protocolClock=seconds=>Math.floor(Math.max(0,seconds)/60)+':'+String(Math.floor(Math.max(0,seconds)%60)).padStart(2,'0')
function PreviousProtocol({spec,preview}){
 const t=protocolTabsCopy[spec.locale]||protocolTabsCopy.en
 if(!preview)return <p role="status">{t.historyEmpty}</p>
 return <section className={styles.stage} data-native-recovery-protocol-preview aria-label={t.historyTitle}>
  <h3>{t.historyTitle}</h3>
  <p role="status">{t.saved}{preview.rows.length}/{preview.fields.length}{Number.isFinite(preview.elapsed)?' · '+protocolClock(preview.elapsed):''}{Number.isFinite(preview.remaining)?' · '+(({ru:'Осталось',en:'Remaining',es:'Restante'})[spec.locale]||'Remaining')+': '+protocolClock(preview.remaining):''}</p>
  <p>{t.historyNotice}</p>
  <dl>{preview.fields.map(field=>{const row=preview.rows.find(item=>item.fieldId===field.id);return <div key={field.id} data-native-recovery-preview-field={field.id}><dt className={styles.fieldHeading}><span>{field.label}</span><ProtocolFieldChecks ru={spec.locale==='ru'} row={row} checked={Boolean(row)} persisted={Boolean(row)}/></dt><dd>{row?(row.status==='skipped'?t.skipped:row.value):t.missing}</dd></div>})}</dl>
 </section>
}
export function NativeProtocolTabs({spec,snapshot,previousProtocol=null,awaitingChoice=false,tabLocale=spec.locale,draftExtra=null,previousContent=null,history=null,saveFeedback=null,pendingCount=0,renderDraftReview=null,children}){
 const t=protocolTabsCopy[tabLocale]||protocolTabsCopy.en,id=useId()
 const [tab,setTab]=useState('draft')
 // Reset only for a different session, not every incoming answer.
 useEffect(()=>setTab('draft'),[snapshot?.id])
 function onKeyDown(event){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
  event.preventDefault()
  const next=event.key==='Home'?protocolTabOrder[0]:event.key==='End'?protocolTabOrder.at(-1):protocolTabOrder[(protocolTabOrder.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+protocolTabOrder.length)%protocolTabOrder.length]
  setTab(next)
  event.currentTarget.querySelector('[data-native-protocol-tab="'+next+'"]')?.focus()
 }
 return <>
  <div className={styles.protocolTabs} role="tablist" aria-label={t.label} onKeyDown={onKeyDown}>
   {protocolTabOrder.map(value=><button key={value} type="button" role="tab" id={id+'-'+value+'-tab'} aria-controls={id+'-'+value+'-panel'} aria-selected={tab===value} tabIndex={tab===value?0:-1} data-native-protocol-tab={value} onClick={()=>setTab(value)}>{value==='previous'&&history?({ru:'История',en:'History',es:'Historial'})[tabLocale]:t[value]}</button>)}
  </div>
  {!awaitingChoice&&saveFeedback}
  {!awaitingChoice&&tab==='draft'&&pendingCount>0&&<button type="button" className={styles.reviewLink} data-native-open-review onClick={()=>{
   setTab('final')
   document.getElementById(id+'-final-tab')?.focus()
  }}>{({ru:'Проверить и сохранить ответы',en:'Review and save answers',es:'Revisar y guardar respuestas'})[tabLocale]} ({pendingCount})</button>}
  <div className={styles.protocolTabPanel} role="tabpanel" id={id+'-draft-panel'} aria-labelledby={id+'-draft-tab'} tabIndex={0} hidden={tab!=='draft'} data-native-protocol-tab-panel="draft">
   {awaitingChoice?<p role="status">{t.waiting}</p>:snapshot?.draftAttempts?.length?<NativeDraftProtocolHistory spec={spec} snapshot={snapshot} locale={tabLocale} renderReview={renderDraftReview}/>:<p>{t.empty}</p>}
   {!awaitingChoice&&draftExtra}
  </div>
  <div className={styles.protocolTabPanel} role="tabpanel" id={id+'-final-panel'} aria-labelledby={id+'-final-tab'} tabIndex={0} hidden={tab!=='final'} data-native-protocol-tab-panel="final">
   {awaitingChoice?<p role="status">{t.waiting}</p>:children}
  </div>
  <div className={styles.protocolTabPanel} role="tabpanel" id={id+'-previous-panel'} aria-labelledby={id+'-previous-tab'} tabIndex={0} hidden={tab!=='previous'} data-native-protocol-tab-panel="previous">
   {previousContent??((previousProtocol||!history)&&<PreviousProtocol spec={spec} preview={previousProtocol}/>)}
   {tab==='previous'&&history}
  </div>
 </>
}
export function ProtocolFieldChecks({ru,row,checked,persisted,rawRecorded=false}){
 // The first indicator describes actual capture, not approval. A raw reply
 // can be present while the validated row is still empty.
 const recorded=Boolean(row||rawRecorded),verified=Boolean(row)&&checked
 const capturedLabel=ru?'Пункт записан':'Answer captured'
 const correctLabel=ru?'Данные корректны':'Answer verified'
 return <span className={styles.fieldChecks} data-native-field-checks>
  <span className={styles.checkItem} title={capturedLabel}><input type="checkbox" checked={recorded} readOnly disabled aria-label={capturedLabel} data-native-capture-check={recorded?'true':'false'}/><small>{ru?'Записан':'Captured'}</small></span>
  <span className={styles.checkItem} title={correctLabel}><input type="checkbox" checked={verified} readOnly disabled aria-label={correctLabel} data-native-review-check={verified?'true':'false'}/><small>{ru?'Корректен':'Verified'}</small></span>
  <span hidden data-native-save-check={persisted?'true':'false'}/>
 </span>
}
export default function NativeRehearsalProtocol({spec,snapshot:incomingSnapshot,accountId,running=false,reviewStateRef,reviewOnlyEntry=null,previousProtocol=null,awaitingChoice=false,tabLocale=spec.locale,draftExtra=null,previousContent=null,history=null,savedHref=null,onSaveError=null,onReviewChange=null}){
 const snapshot=!awaitingChoice&&nativeProtocolSnapshotMatches(spec,incomingSnapshot)?incomingSnapshot:null
 const mini=spec.mode==='relax-preferences',ru=spec.locale==='ru'
 const t=mini?{...copy[spec.locale],title:ru?'Протокол релакса':'Relax protocol',notice:ru?'Здесь только нейтральные варианты упражнения. Проверенные нейтральные варианты автоматически сохраняются после записи черновика, если автосохранение включено. Согласия подтверждаются отдельно. Самооценка напряжения сохраняется отдельно в этой же записи только после вашего подтверждения. Черновая расшифровка сохраняется отдельно и перепроверяется.':'Only neutral exercise choices appear here. Verified neutral choices are saved after draft storage when automatic saving is enabled. Consent is confirmed separately. Your optional tension rating is saved to the same entry only with your confirmation. The draft transcript is saved separately and rechecked.',candidate:ru?'Ответ · ожидает проверки':'Answer · awaiting review',saving:ru?'Сохраняем ответы…':'Saving answers…',saved:ru?'Ответы сохранены в Daybook.':'Exercise choices saved in Daybook.',noFields:ru?'На этом этапе нет отдельных полей.':'No separate fields in this stage.'}:copy[spec.locale],controller=useRef(null)
 const [scopedStatus,setScopedStatus]=useState(null),[reviewRejected,setReviewRejected]=useState(false)
 const controllerScope=useRef(null)
 const sessionId=snapshot?.id
 const status=scopedStatus?.sessionId===sessionId&&scopedStatus?.accountId===accountId&&scopedStatus?.spec===spec?scopedStatus.value:empty
 const excluded=status.excluded??[]
 useEffect(()=>{
  if(!sessionId||!accountId){setScopedStatus(null);return}
  const reviewOnly=Boolean(reviewOnlyEntry)
  const item=nativeReviewedSaveSession({sessionId,accountId,spec,...(reviewOnly?{reviewOnly:true,minimumRevision:reviewOnlyEntry.revision}:{}),create:()=>{
   const timezone=reviewOnlyEntry?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone
   const localDay=reviewOnlyEntry?.localDay||localJournalDay(new Date().toISOString(),timezone)
   const saver=createNativeJournalSaver(appFetch,accountId,spec)
   return createNativeReviewedAutosave({sessionId,accountId,spec,timezone,localDay,...(reviewOnly?{restored:reviewOnlyEntry,reviewOnly:true}:{}),stage:saver.stage,save:(draft,operation,context)=>saver.save(draft,operation,context)})
  }})
  controller.current=item;controllerScope.current={sessionId,accountId,spec}
  const unsubscribe=item.subscribe(value=>setScopedStatus({sessionId,accountId,spec,value}))
  const retry=()=>{if(item.status().state==='error')void item.flush()}
  window.addEventListener('online',retry)
  return ()=>{unsubscribe();window.removeEventListener('online',retry);if(controller.current===item){controller.current=null;controllerScope.current=null}}
 },[sessionId,accountId,spec,reviewOnlyEntry])
 useEffect(()=>{if(status.state==='error')onSaveError?.()},[status.state,onSaveError])
 const invalidated=new Set(snapshot?.invalidatedFieldIds||[])
 const rows=(snapshot?.rows||[]).filter(row=>!invalidated.has(row.fieldId)&&!excluded.some(x=>x.fieldId===row.fieldId&&x.status===row.status&&x.value===row.value))
 const byField=new Map(rows.map(row=>[row.fieldId,row]))
 const visibleFields=nativeVisibleProtocolFields(spec,[...rows,...status.reviewed])
 const reviewed=new Map(status.reviewed.map(row=>[row.fieldId,row]))
 const saved=new Map(status.saved.map(row=>[row.fieldId,row]))
 const same=(a,b)=>Boolean(a&&b&&a.status===b.status&&a.value===b.value)
 const currentController=useCallback(()=>controllerScope.current?.sessionId===sessionId&&controllerScope.current?.accountId===accountId&&controllerScope.current?.spec===spec?controller.current:null,[sessionId,accountId,spec])
 useImperativeHandle(reviewStateRef,()=>({getState:()=>({...nativeProtocolReviewState(snapshot,currentController()?.status()??empty,excluded),accountId})}),[snapshot,accountId,currentController,excluded])
 // The parent's deferred navigation reads getState after this committed update.
 useEffect(()=>{if(!running)onReviewChange?.()},[snapshot,status,running,onReviewChange])
 function confirm(row){
  const accepted=Boolean(snapshot&&row&&currentController()?.approve(snapshot,row.fieldId,row.value,row.status))
  setReviewRejected(!accepted)
 }
 function exclude(row){
  const accepted=Boolean(snapshot&&row&&currentController()?.exclude(snapshot,row.fieldId,row.value,row.status))
  setReviewRejected(!accepted)
 }
 function confirmMany(selection){
  const accepted=Boolean(snapshot&&currentController()?.approveMany(snapshot,selection))
  setReviewRejected(!accepted)
 }
 const lesson=spec.compactExpress?expressRelaxCompletion(spec.coachId,spec.locale,spec.releaseId)?.current:null
 const pendingRows=rows.filter(row=>!same(row,reviewed.get(row.fieldId)))
 const storedCount=visibleFields.filter(field=>!invalidated.has(field.id)&&same(byField.get(field.id)||reviewed.get(field.id),reviewed.get(field.id))&&same(reviewed.get(field.id),saved.get(field.id))).length
 const failed=({ru:'Сохранение чистового протокола не подтверждено',en:'Reviewed save not confirmed',es:'Guardado del protocolo revisado sin confirmar'})[tabLocale]
 const saveFeedback=<div data-native-reviewed-status={status.state}>
  {reviewRejected&&<p role="alert" data-native-review-rejected>{ru?'Ответ не принят для сохранения. Проверьте его и повторите подтверждение.':'The answer was not accepted for saving. Check it and confirm again.'}</p>}
  {status.state==='saving'&&<p role="status">{t.saving}</p>}
  {status.state==='saved'&&storedCount>0&&<p role="status">{t.saved} · <a href={savedHref||('/'+spec.locale+'/app/daybook'+(lesson?'?program=express-relax#express-protocol-'+spec.coachId:''))} target="_blank" rel="noopener noreferrer">{savedHref?({ru:'Открыть запись в новой вкладке',en:'Open record in a new tab',es:'Abrir registro en otra pestaña'})[tabLocale]:t.archive}</a></p>}
  {status.state==='error'&&<><p role="alert">{failed}. {t.error}</p><button className={styles.save} type="button" data-native-retry-reviewed onClick={()=>void currentController()?.flush()}>{t.retry}</button></>}
 </div>
 const transferCopy=({ru:{saved:'В чистовом · сохранено',reviewed:'В чистовом · сохраняется',pending:'Готов к переносу · подтвердите',original:'Исходный ответ',verify:'Подтвердить',skip:'Пропустить',canonical:'Запись в чистовом'},en:{saved:'Reviewed · saved',reviewed:'Reviewed · saving',pending:'Ready for review · confirm',original:'Original reply',verify:'Confirm',skip:'Skip',canonical:'Reviewed value'},es:{saved:'Revisado · guardado',reviewed:'Revisado · guardando',pending:'Listo para revisar · confirmar',original:'Respuesta original',verify:'Confirmar',skip:'Omitir',canonical:'Valor revisado'}})[tabLocale]||{saved:'Reviewed · saved',reviewed:'Reviewed · saving',pending:'Ready for review · confirm',original:'Original reply',verify:'Confirm',skip:'Skip',canonical:'Reviewed value'}
 // The raw sequence must match the independently validated current value.
 // A previous answer, invalidated field or speculative alternate cannot be
 // displayed as the source of another saved value.
 const rawAttempts=new Map((snapshot?.draftAttempts||[]).filter(a=>a.fieldId&&typeof a.text==='string'&&a.text.trim()).map(a=>[a.fieldId,a]))
 const capturedCount=visibleFields.filter(field=>byField.has(field.id)||reviewed.has(field.id)&&!invalidated.has(field.id)||rawAttempts.has(field.id)).length
 const clarificationCount=visibleFields.filter(field=>invalidated.has(field.id)||!byField.has(field.id)&&!reviewed.has(field.id)&&rawAttempts.has(field.id)).length
 const sourceRows=new Map((snapshot?.draftRowEvidence||[]).map(item=>[item.fieldId,item]))
 const sourceAttempts=new Map((snapshot?.draftAttempts||[]).filter(a=>a.state==='candidate'&&sourceRows.get(a.fieldId)?.sequence===a.sequence).map(a=>[a.fieldId,a]))
 function renderDraftReview(attempt){
  if(sourceAttempts.get(attempt.fieldId)!==attempt)return null
  const row=byField.get(attempt.fieldId)
  if(!same(row,sourceRows.get(attempt.fieldId)))return null
  const checked=same(row,reviewed.get(row.fieldId)),persisted=checked&&same(row,saved.get(row.fieldId))
  return <div className={styles.draftTransfer} data-native-draft-transfer={persisted?'saved':checked?(status.state==='error'?'error':'reviewed'):'pending'}>
   <small>{persisted?transferCopy.saved:checked?(status.state==='error'?failed:transferCopy.reviewed):transferCopy.pending}</small>
   {row.status==='candidate'&&row.value!==attempt.text&&<p>{transferCopy.canonical}: {row.value}</p>}
   {!checked&&<><button type="button" disabled={!sessionId||!accountId} onClick={()=>confirm(row)}>{transferCopy.verify}</button> <button type="button" onClick={()=>exclude(row)}>{transferCopy.skip}</button></>}
  </div>
 }
 function originalReply(row,checked){
  const attempt=row&&sourceAttempts.get(row.fieldId)
  return attempt?.settled===true&&same(row,sourceRows.get(row.fieldId))&&row.status==='candidate'&&attempt.text!==row.value?<p className={styles.draftOriginal}><small>{transferCopy.original}{!checked&&(ru?' · требует проверки':' · awaiting verification')}: </small>{attempt.text}</p>:null
 }
 function unresolvedReply(field,row){
  const attempt=!row?rawAttempts.get(field.id):null
  // A display-only reference to the literal draft: never a saved/approved value,
  // never an inferred binding for an unassigned reply, never a permission.
  return attempt?<p className={styles.draftOriginal} data-native-unverified-draft={attempt.sequence}><small>{ru?'Только в черновике · не подтверждено':'Draft only · not verified'}: </small>{attempt.text}</p>:null
 }
 const unassigned=(snapshot?.draftAttempts||[]).filter(item=>!item.fieldId&&item.settled===true&&item.state!=='recognition_uncertain'&&typeof item.text==='string'&&item.text.trim())
 const cleanAppendix=spec.compactExpress&&unassigned.length>0?<section className={styles.stage} data-native-clean-unassigned>
  <h3>{ru?'Реплики без привязки к этапу':'Replies not linked to a stage'}</h3>
  <p>{ru?'Сохранены в черновике. Они не подтверждают этап, согласие или оценку.':'These replies are in the draft. They do not confirm a stage, consent, or a rating.'}</p>
  <ul>{unassigned.map(item=><li key={item.sequence}>{item.text}</li>)}</ul>
 </section>:null
 function genericRecorded(row,checked){
  return checked&&row?.status==='candidate'&&['Ответ получен','Answer received'].includes(row.value)&&Boolean(originalReply(row,checked))
 }
 const entryCheck=status.savedEntryCheck
 const previousCursor=entryCheck?.previousCursor
 const previousStage=previousCursor?nativeCheckpointStage(spec,previousCursor):null
 const previousLabel=spec.stages.find(stage=>stage.id===previousStage)?.label??spec.fields.find(field=>field.id===previousCursor)?.label??(previousCursor==='intro'?(ru?'Введение':'Introduction'):previousCursor)
 const entrySection=entryCheck?<section className={styles.stage} data-native-protocol-stage="session-entry"><h3>{ru?'Фаза 0 · Проверка сессии':'Phase 0 · Session entry'}</h3><p>{nativeEntryCheckLabel(entryCheck,spec.locale)}</p>{entryCheck.previousCursor&&<p><small>{ru?'Сохранённая точка: ':'Saved checkpoint: '}{previousLabel}</small></p>}</section>:null
 const compactGroups=compactProtocolGroups(spec)
 if(status.deleted)return <section className={styles.panel} data-native-rehearsal-protocol data-native-protocol-deleted>
  <h3>{t.title}</h3>
  <p role="status">{ru?'Эта запись удалена из Daybook. Ответы текущего разговора больше не сохраняются в неё. Для нового протокола завершите разговор и начните новую сессию.':'This entry was deleted from Daybook. Answers from this conversation are no longer saved to it. End this conversation and start a new session for a new protocol.'}</p>
 </section>
 if(lesson)return <section className={styles.panel} data-native-rehearsal-protocol data-express-protocol-session={spec.protocolSessionId} data-express-protocol-version={spec.version} aria-label={t.title}>
  <h3 className={styles.compactTitle}>{lesson.title[spec.locale]} · {ru?'Протокол занятия':'Session protocol'}</h3>
  <p className={styles.compactSummary} role="status">{ru?'Зафиксировано: ':'Captured: '}{capturedCount}/{visibleFields.length} · {ru?'Сохранено: ':'Saved: '}{storedCount}{clarificationCount>0&&<> · {ru?'Требуют уточнения: ':'Need clarification: '}{clarificationCount}</>}</p>
  {!capturedCount&&<p>{running?(ru?'Ответы появятся в полях по ходу разговора.':'Answers will appear in these fields during the conversation.'):(ru?'Шаблон занятия загружен. Ответы появятся после начала диалога.':'Session template loaded. Answers will appear once the conversation begins.')}</p>}
  {entrySection||<p className={styles.compactSummary} data-native-entry-check-pending>{ru?'Фаза 0 · Проверка сессии: ожидает подтверждения сохранения.':'Phase 0 · Session entry: awaiting confirmed storage.'}</p>}
  <NativeProtocolTabs spec={spec} snapshot={snapshot} previousProtocol={previousProtocol} awaitingChoice={awaitingChoice} tabLocale={tabLocale} draftExtra={draftExtra} previousContent={previousContent} history={history} saveFeedback={saveFeedback} pendingCount={pendingRows.length} renderDraftReview={renderDraftReview}>
  {compactGroups.map(group=>{
   // Render the exact selected lesson template independently of speech capture.
   const fields=visibleFields.filter(field=>group.fields.includes(field.id))
   if(!fields.length)return null
   return <section key={group.id} className={styles.stage} data-native-protocol-stage={group.stageId}>
    {!(fields.length===1&&group.label===currentProtocolLabel(spec,fields[0]))&&<h3>{group.label}</h3>}
    <dl>{fields.map(field=>{
     const approved=reviewed.get(field.id),stored=saved.get(field.id),row=invalidated.has(field.id)?null:byField.get(field.id)||approved
     const checked=same(row,approved),persisted=checked&&same(row,stored)
     return <div key={field.id} data-native-protocol-field={field.id} data-native-field-status={persisted?'saved':checked?'reviewed':row?.status||'pending'}>
      <dt className={styles.fieldHeading}><span>{currentProtocolLabel(spec,field)}</span><ProtocolFieldChecks ru={ru} row={row} checked={checked} persisted={persisted} rawRecorded={rawAttempts.has(field.id)}/></dt>
      <dd><small>{(invalidated.has(field.id)||!row&&rawAttempts.has(field.id))?(ru?'Ответ требует уточнения':'Answer needs clarification'):persisted?t.stored:checked?(status.state==='error'?failed:t.reviewed):row?.status==='skipped'?t.skipped:row?.status==='candidate'?t.candidate:t.pending}</small>{row?.status==='candidate'&&!genericRecorded(row,checked)&&<p>{row.value}</p>}{originalReply(row,checked)}{unresolvedReply(field,row)}{row?.status==='skipped'&&persisted&&<p>{t.skipped}</p>}{stored&&!persisted&&<p>{ru?'Ранее сохранено':'Previously saved'}: {stored.status==='skipped'?t.skipped:stored.value}</p>}</dd>
      
      {row&&!checked&&<><button type="button" disabled={!sessionId||!accountId} onClick={()=>confirm(row)} aria-label={t.verify+': '+row.label}>{t.verify}</button> <button type="button" onClick={()=>exclude(row)} aria-label={t.remove+': '+row.label}>{t.remove}</button></>}
     </div>
    })}</dl>
   </section>
  })}
  {pendingRows.length>0&&<><p className={styles.compactSummary}>{ru?'Проверьте нейтральные ответы. Исходные слова остаются в отдельном черновике.':'Review these neutral answers. The original words remain in the separate draft.'}</p><button className={styles.save} type="button" data-native-confirm-all disabled={!sessionId||!accountId} onClick={()=>confirmMany(pendingRows)}>{ru?'Подтвердить и сохранить':'Confirm and save'} ({pendingRows.length})</button></>}
  {cleanAppendix}
  </NativeProtocolTabs>
 </section>
 return <section className={styles.panel} data-native-rehearsal-protocol data-express-protocol-session={spec.protocolSessionId} data-express-protocol-version={lesson?spec.version:undefined} aria-label={t.title}>
  {lesson&&<h3>{lesson.title[spec.locale]} · {ru?'Протокол занятия':'Session protocol'}</h3>}
  <p>{t.notice}</p>
  <p className={styles.compactSummary} role="status">{ru?'Зафиксировано: ':'Captured: '}{capturedCount}/{visibleFields.length} · {ru?'Сохранено: ':'Saved: '}{storedCount}{clarificationCount>0&&<> · {ru?'Требуют уточнения: ':'Need clarification: '}{clarificationCount}</>}</p>
  {entrySection||<p className={styles.compactSummary} data-native-entry-check-pending>{ru?'Фаза 0 · Проверка сессии: ожидает подтверждения сохранения.':'Phase 0 · Session entry: awaiting confirmed storage.'}</p>}
  <NativeProtocolTabs spec={spec} snapshot={snapshot} previousProtocol={previousProtocol} awaitingChoice={awaitingChoice} tabLocale={tabLocale} draftExtra={draftExtra} previousContent={previousContent} history={history} saveFeedback={saveFeedback} pendingCount={pendingRows.length} renderDraftReview={renderDraftReview}>
  {spec.stages.filter(stage=>!lesson||visibleFields.some(field=>field.stage===stage.id)).map(stage=>{
   const fields=visibleFields.filter(field=>field.stage===stage.id)
   return <section key={stage.id} className={styles.stage} data-native-protocol-stage={stage.id}>
    <h3>{stage.label} <small>{fields.filter(field=>!invalidated.has(field.id)&&same(byField.get(field.id)||reviewed.get(field.id),reviewed.get(field.id))).length}/{fields.length}</small></h3>
    {fields.length===0?<p>{t.noFields}</p>:<dl>{fields.map(field=>{
     const approved=reviewed.get(field.id),stored=saved.get(field.id),row=invalidated.has(field.id)?null:byField.get(field.id)||approved
     const checked=same(row,approved),persisted=checked&&same(row,stored)
     return <div key={field.id} data-native-protocol-field={field.id} data-native-field-status={persisted?'saved':checked?'reviewed':row?.status||'pending'}>
      <dt className={styles.fieldHeading}><span>{currentProtocolLabel(spec,field)}</span><ProtocolFieldChecks ru={ru} row={row} checked={checked} persisted={persisted} rawRecorded={rawAttempts.has(field.id)}/></dt>
      <dd><small>{(invalidated.has(field.id)||!row&&rawAttempts.has(field.id))?(ru?'Ответ требует уточнения':'Answer needs clarification'):persisted?t.stored:checked?(status.state==='error'?failed:t.reviewed):approved&&row?t.changed:row?.status==='candidate'?t.candidate:row?.status==='skipped'?t.skipped:t.pending}</small>{row?.status==='candidate'&&!genericRecorded(row,checked)&&<p>{row.value}</p>}{originalReply(row,checked)}{unresolvedReply(field,row)}{row?.status==='skipped'&&persisted&&<p>{t.skipped}</p>}{stored&&!persisted&&<p>{ru?'Ранее сохранено':'Previously saved'}: {stored.status==='skipped'?t.skipped:stored.value}</p>}</dd>
      
      {row&&!checked&&<><button type="button" disabled={!sessionId||!accountId} onClick={()=>confirm(row)} aria-label={t.verify+': '+row.label}>{t.verify}</button> <button type="button" onClick={()=>exclude(row)} aria-label={t.remove+': '+row.label}>{t.remove}</button></>}
     </div>
    })}</dl>}
   </section>
  })}
  {pendingRows.length>0&&<><p className={styles.compactSummary}>{ru?'Проверьте ответы перед сохранением.':'Review the answers before saving.'}</p><button className={styles.save} type="button" data-native-confirm-all disabled={!sessionId||!accountId} onClick={()=>confirmMany(pendingRows)}>{ru?'Подтвердить и сохранить':'Confirm and save'} ({pendingRows.length})</button></>}
  {cleanAppendix}
  </NativeProtocolTabs>

 </section>
}
