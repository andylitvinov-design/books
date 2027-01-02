'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {clientCoachVoiceOptions,CLIENT_COACH_TONES,CLIENT_COACH_PACES,validClientCoachPhoto,clientCoachPreviewMatchesDraft} from '@/lib/coaching/client-coach-draft.mjs'
import {COACH_MODULE_METHODS} from '@/lib/coaching/coach-modules/passport-contract.mjs'
import {COACH_SKILL_KEYS,COACH_SKILL_CATALOG} from '@/lib/coaching/coach-skill-catalog.mjs'
import {captureClientCoachEdit,sameOwnerClientCoachEdit,reconcileClientCoachSave,confirmedClientCoachDirectSave} from '@/lib/coaching/client-coach-resume.mjs'
import styles from './client-coach-workspace.module.css'

const endpoint='my-coach/client-coaches'
const blank=()=>({id:crypto.randomUUID(),revision:0,name:'',description:'',voices:{},tone:'warm',pace:'balanced',methods:['GROW'],skillScores:{}})
const editor=({kind,visibility,...value})=>value
async function localPortrait(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('PHOTO')
 const url=URL.createObjectURL(file)
 try{
  const img=new Image();img.src=url;await img.decode()
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>24000000)throw Error('PHOTO')
  const cv=document.createElement('canvas');cv.width=cv.height=256
  const ctx=cv.getContext('2d');if(!ctx)throw Error('PHOTO')
  const size=Math.min(img.naturalWidth,img.naturalHeight)
  ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256)
  ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,256,256)
  for(const quality of [.75,.55,.4,.25]){
   const jpeg=cv.toDataURL('image/jpeg',quality).split(',')[1]
   if(validClientCoachPhoto(jpeg))return jpeg
  }
  throw Error('PHOTO')
 }finally{URL.revokeObjectURL(url)}
}
export default function ClientCoachWorkspace({locale='en'}){
 const ru=locale==='ru',L=(a,b)=>ru?a:b
 const [owner,setOwner]=useState(null),[coaches,setCoaches]=useState([]),[draft,setDraft]=useState(null)
 const [busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[preview,setPreview]=useState(null)
 const [dirty,setDirty]=useState(false)
 const [voiceLocale,setVoiceLocale]=useState(locale),[group,setGroup]=useState('all')
 const guard=useRef({epoch:0,owner:null,controller:null,busy:false,suspended:null,pendingSave:null,editStamp:0})
 const editorState=useRef(null)
 editorState.current={draft,dirty,voiceLocale,group}
 function clear({preserve=false}={}){
  const g=guard.current;g.epoch++;g.controller?.abort();g.controller=null;g.owner=null;g.busy=false;g.pendingSave=null
  if(!preserve)g.suspended=null
  setOwner(null);setCoaches([]);setDraft(null);setDirty(false);setPreview(null);setNotice('');setError('');setBusy(true)
 }
 function suspend(){
  const g=guard.current;g.suspended=captureClientCoachEdit(g.suspended,g.owner,editorState.current,g.pendingSave)
  clear({preserve:true})
 }
 async function refresh(){
  const current=guard.current;current.suspended=captureClientCoachEdit(current.suspended,current.owner,editorState.current,current.pendingSave)
  clear({preserve:true});const g=guard.current,epoch=g.epoch,controller=new AbortController();g.controller=controller
  try{
   const scope=await appFetch(endpoint+'?view=scope',undefined,'GET',{signal:controller.signal})
   if(epoch!==g.epoch)return
   if(!scope?.accountId)throw Error('ACCOUNT_CHANGED')
   // Losing or changing identity permanently destroys the previous edit.
   const held=sameOwnerClientCoachEdit(g.suspended,scope.accountId);g.suspended=held
   const data=await appFetch(endpoint,undefined,'GET',{accountId:scope.accountId,signal:controller.signal})
   if(epoch!==g.epoch)return
   if(data?.accountId!==scope.accountId||!Array.isArray(data.coaches))throw Error('ACCOUNT_CHANGED')
   let restored=held,confirmed=false,confirmedListEntry=null
   if(held?.pendingSave){
    try{
     const receipt=await appFetch(endpoint,{action:'read',id:held.pendingSave.id},'POST',{accountId:scope.accountId,signal:controller.signal})
     if(epoch!==g.epoch)return
     if(receipt?.accountId!==scope.accountId)throw Error('ACCOUNT_CHANGED')
     const reconciled=reconcileClientCoachSave(held,receipt.coach)
     if(reconciled){
      // The list was fetched before this exact owner-bound receipt. It may
      // still omit a newly saved coach or contain the previous name/revision.
      const savedCoach=receipt.coach,listed=data.coaches.find(c=>c.id===savedCoach.id)
      if(!listed||listed.revision<=savedCoach.revision){
       restored=reconciled;confirmed=true
       confirmedListEntry={id:savedCoach.id,revision:savedCoach.revision,name:savedCoach.name,locales:Object.keys(savedCoach.voices)}
      }
     }
    }catch(e){if(epoch!==g.epoch)return;if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'||e.message==='ACCOUNT_CHANGED')throw e}
   }
   if(epoch!==g.epoch)return
   // An owner-scoped, complete list may no longer contain a previously saved
   // coach (another tab removed it, or a removal response was lost). Never
   // restore an obsolete editor or claim an exact removal receipt from absence.
   // A genuinely new draft, or an independently confirmed pending save, remains.
   const missingSavedCoach=Boolean(!confirmed&&restored?.draft?.revision>0&&
    !data.coaches.some(c=>c.id===restored.draft.id))
   if(missingSavedCoach)restored=null
   g.owner=scope.accountId;g.suspended=null;setOwner(g.owner)
   setCoaches(confirmedListEntry?[confirmedListEntry,...data.coaches.filter(c=>c.id!==confirmedListEntry.id)]:data.coaches)
   if(missingSavedCoach)setNotice(L('Этого коуча больше нет в вашем списке. Откройте другого или создайте нового.','This coach is no longer in your list. Open another coach or create a new one.'))
   if(restored){
    editorState.current={draft:restored.draft,dirty:restored.dirty,voiceLocale:restored.voiceLocale,group:restored.group}
    setDraft(restored.draft);setDirty(restored.dirty);setVoiceLocale(restored.voiceLocale);setGroup(restored.group)
    g.pendingSave=restored.pendingSave
    if(confirmed)setNotice(restored.dirty?L('Предыдущее сохранение подтверждено. Новые изменения остались несохранёнными.','Previous save confirmed. New edits remain unsaved.'):L('Сохранение подтверждено.','Save confirmed.'))
    else if(restored.pendingSave)setNotice(L('Сохранение не подтверждено. Повторите сохранение тех же изменений.','Save not confirmed. Retry saving the same changes.'))
   }
  }catch(e){if(epoch===g.epoch){
   if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'||e.message==='ACCOUNT_CHANGED')g.suspended=null
   setError(e.status===401?L('Войдите в Мой дом.','Sign in to My House.'):L('Не удалось загрузить. Повторите.','Unable to load. Try again.'))
  }}
  finally{if(epoch===g.epoch)setBusy(false)}
 }
 useEffect(()=>{
  const visibility=()=>document.visibilityState==='hidden'?suspend():void refresh()
  const hide=e=>{if(e.persisted)suspend();else clear()}
  const resume=e=>{if(e.persisted)void refresh()}
  void refresh();document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',hide);window.addEventListener('pageshow',resume)
  return ()=>{const g=guard.current;g.epoch++;g.controller?.abort();g.owner=null;g.suspended=null;g.pendingSave=null;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',resume)}
 },[locale])
 async function action(cmd){
  const g=guard.current;if(!viewIsCurrent()||g.busy)return
  const current=editorState.current?.draft
  if(cmd.action==='save'&&(cmd.draft!==g.pendingSave&&cmd.draft!==current))return
  if(['discard','preview'].includes(cmd.action)&&(cmd.id!==current?.id||cmd.revision!==current?.revision))return
  if(cmd.action==='preview'&&(editorState.current?.dirty||cmd.locale!==editorState.current?.voiceLocale||!current?.voices?.[cmd.locale]))return
  // Do not replace an unconfirmed save with a later edit. Only an explicit
  // retry may send the original in-memory snapshot until readback resolves it.
  if(g.pendingSave&&(cmd.action!=='save'||cmd.draft!==g.pendingSave))return
  const epoch=g.epoch,editStamp=g.editStamp,accountId=g.owner,controller=new AbortController()
  g.controller=controller;g.busy=true;setBusy(true);setError('');setNotice('');setPreview(null)
  if(cmd.action==='save')g.pendingSave=cmd.draft
  try{
   const result=await appFetch(endpoint,cmd,'POST',{accountId,signal:controller.signal})
   if(epoch!==g.epoch)return
   if(result.accountId!==accountId)throw Error('ACCOUNT_CHANGED')
   if(cmd.action==='read'||cmd.action==='save'){
    if(result.coach?.id!==(cmd.id??cmd.draft.id)||result.coach?.kind!=='client_coach_v1'||result.coach?.visibility!=='private'||!Number.isSafeInteger(result.coach?.revision)||(cmd.action==='save'&&!confirmedClientCoachDirectSave(cmd.draft,result.coach)))throw Error('BAD_RECEIPT')
    if(cmd.action==='save'){
     const held=captureClientCoachEdit(null,accountId,editorState.current,cmd.draft)
     const restored=reconcileClientCoachSave(held,result.coach,{direct:true})
     if(!restored)throw Error('BAD_RECEIPT')
     setDraft(restored.draft);setDirty(restored.dirty);g.pendingSave=null
     setCoaches(old=>[{id:result.coach.id,revision:result.coach.revision,name:result.coach.name,locales:Object.keys(result.coach.voices)},...old.filter(x=>x.id!==result.coach.id)])
     setNotice(restored.dirty?L('Предыдущее сохранение подтверждено. Новые изменения остались несохранёнными.','Previous save confirmed. New edits remain unsaved.'):L('Сохранено.','Saved.'))
    }else{setDraft(editor(result.coach));setDirty(false);g.pendingSave=null}
   }else if(cmd.action==='discard'){
    if(result.receipt?.id!==cmd.id||result.receipt?.revision!==cmd.revision+1||!result.receipt.discarded)throw Error('BAD_RECEIPT')
    setCoaches(old=>old.filter(x=>x.id!==cmd.id));setDraft(null);setDirty(false);g.pendingSave=null;setNotice(L('Удалено.','Removed.'))
   }else if(cmd.action==='preview'){
    // A retained field event can change the selected voice/style before
    // rendering the disabled controls. Never display the obsolete receipt.
    if(g.editStamp!==editStamp||editorState.current?.dirty||editorState.current?.voiceLocale!==cmd.locale)return
    const x=result.preview
    if(!clientCoachPreviewMatchesDraft(x,editorState.current?.draft,cmd.locale))throw Error('BAD_RECEIPT')
    setPreview(x)
   }
  }catch(e){if(epoch===g.epoch){if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'||e.message==='ACCOUNT_CHANGED'){clear();setBusy(false);setError(L('Сессия изменилась. Повторите вход.','Session changed. Sign in again.'))}else setError(L('Операция не подтверждена. Повторите или обновите список.','Operation not confirmed. Retry or refresh the list.'))}}
  finally{if(epoch===g.epoch){g.busy=false;setBusy(false)}}
 }
 function closePendingSave(){
  const g=guard.current;if(!viewIsCurrent()||g.busy||!g.pendingSave)return
  if(!window.confirm(L('Закрыть ожидание? Это не отменяет уже выполненное сохранение.','Close pending confirmation? This does not undo a completed save.')))return
  g.pendingSave=null;setNotice(L('Ожидание подтверждения закрыто.','Pending confirmation closed.'));setError('')
 }
 const pendingSave=guard.current.pendingSave,viewEpoch=guard.current.epoch
 const viewIsCurrent=()=>Boolean(owner&&guard.current.owner===owner&&guard.current.epoch===viewEpoch)
 const draftIsCurrent=()=>viewIsCurrent()&&Boolean(draft&&editorState.current?.draft?.id===draft.id&&editorState.current?.draft?.revision===draft.revision)
 const canReplace=()=>{
  const g=guard.current
  // Disabled UI is not a transaction guard: a retained event can run after
  // a save, a photo read or a new owner/epoch. Keep the exact retry intact.
  if(!viewIsCurrent()||g.busy||g.pendingSave)return false
  return !editorState.current?.dirty||window.confirm(L('Отменить несохранённые изменения?','Discard unsaved changes?'))
 }
 const change=(key,value)=>{if(!draftIsCurrent())return;guard.current.editStamp++;setDraft(old=>old&&old.id===draft.id&&old.revision===draft.revision?{...old,[key]:typeof value==='function'?value(old[key]):value}:old);setDirty(true);setPreview(null)}
 // Preserve independent nested edits when React batches updates. The voice
 // locale ref changes immediately so a retained selector cannot edit an
 // earlier locale after the user switches it, even before the next render.
 const changeVoiceLocale=event=>{
  const next=event.target.value
  if(!draftIsCurrent()||!['ru','en'].includes(next))return
  guard.current.editStamp++;editorState.current={...editorState.current,voiceLocale:next,group:'all'}
  setVoiceLocale(next);setGroup('all');setPreview(null)
 }
 const changeVoice=event=>{
  const selected=event.target.value,lang=voiceLocale
  if(!draftIsCurrent()||editorState.current?.voiceLocale!==lang||(selected&&!clientCoachVoiceOptions(lang).some(v=>v.name===selected)))return
  change('voices',old=>{const next={...old};if(selected)next[lang]=selected;else delete next[lang];return next})
 }
 const changeMethod=(method,event)=>{
  const checked=event.target.checked
  if(!draftIsCurrent()||!COACH_MODULE_METHODS.includes(method)||typeof checked!=='boolean')return
  change('methods',old=>checked?(old.includes(method)?old:[...old,method]):old.length>1?old.filter(x=>x!==method):old)
 }
 const changeSkill=(key,event)=>{
  const raw=event.target.value
  if(!draftIsCurrent()||!COACH_SKILL_KEYS.includes(key)||raw!==''&&!/^(?:[1-9]|10)$/.test(raw))return
  change('skillScores',old=>{const next={...old};if(raw)next[key]=Number(raw);else delete next[key];return next})
 }
 async function choosePhoto(event){
  const file=event.target.files?.[0];event.target.value=''
  const g=guard.current,epoch=g.epoch;if(!file||!draftIsCurrent()||g.busy)return
  g.busy=true;setBusy(true);setError('')
  try{const jpeg=await localPortrait(file);if(epoch===g.epoch)change('photoJpeg',jpeg)}
  catch{if(epoch===g.epoch)setError(L('Не удалось открыть фото. Используйте JPEG, PNG или WebP до 5 МБ.','Could not open photo. Use JPEG, PNG, or WebP up to 5 MB.'))}
  finally{if(epoch===g.epoch){g.busy=false;setBusy(false)}}
 }
 const voiceOptions=clientCoachVoiceOptions(voiceLocale,group)
 const selectedVoice=draft?.voices?.[voiceLocale]??''
 return <main className={styles.root} data-hh-design="holistic-light" lang={locale}>
  <Link href={'/'+locale+'/my-coach'}>{L('← Все коучи','← All coaches')}</Link>
  <h1>{L('Мой личный коуч','My personal coach')}</h1>
  <p>{L('Создайте личный AI-персонаж. Имя и описание остаются в вашем кабинете.','Create a private AI persona. Name and description remain in your account.')}</p>
  {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  {!owner?<><button disabled={busy} onClick={refresh}>{L('Обновить','Refresh')}</button><Link href={'/'+locale+'/app'}>{L('Мой дом','My House')}</Link></>:<>
   <section className={styles.panel}><h2>{L('Мои коучи','My coaches')}</h2>
    {coaches.map(c=><button key={c.id} disabled={busy||Boolean(pendingSave)} onClick={()=>{if(canReplace())action({action:'read',id:c.id})}}>{c.name}</button>)}
    <button disabled={busy||Boolean(pendingSave)} onClick={()=>{if(canReplace()){setDraft(blank());setDirty(true);setPreview(null)}}}>{L('Создать коуча','Create coach')}</button>
   </section>
   {draft&&<form className={styles.panel} onSubmit={e=>{e.preventDefault();action({action:'save',draft})}}>
    <label>{L('Имя','Name')}<input required maxLength={80} value={draft.name} disabled={busy} onChange={e=>change('name',e.target.value)}/></label>
    <label>{L('Стиль и характер (без личных данных)','Style and character (no personal data)')}<textarea maxLength={600} value={draft.description} disabled={busy} onChange={e=>change('description',e.target.value.replace(/[\r\n]/g,' '))}/></label>
    <label>{L('Фото (необязательно)','Photo (optional)')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={choosePhoto}/></label>
    {draft.photoJpeg&&<div><img width="128" height="128" className={styles.portrait} src={'data:image/jpeg;base64,'+draft.photoJpeg} alt={L('Портрет личного коуча','Personal coach portrait')}/><button type="button" disabled={busy} onClick={()=>change('photoJpeg',null)}>{L('Убрать фото','Remove photo')}</button></div>}
    <label>{L('Язык голоса','Voice language')}<select value={voiceLocale} onChange={changeVoiceLocale} disabled={busy}><option value="ru">Русский</option><option value="en">English</option></select></label>
    <label>{L('Тембр','Voice register')}<select value={group} onChange={e=>{if(draftIsCurrent())setGroup(e.target.value)}} disabled={busy}><option value="all">{L('Все','All')}</option><option value="feminine">{L('Женский','Feminine')}</option><option value="masculine">{L('Мужской','Masculine')}</option></select></label>
    <label>{L('Голос Gemini','Gemini voice')}<select value={selectedVoice} onChange={changeVoice} disabled={busy}><option value="">{L('Выберите голос','Choose a voice')}</option>{voiceOptions.map(v=><option key={v.name} value={v.name}>{v.name} · {v.register}</option>)}{selectedVoice&&!voiceOptions.some(v=>v.name===selectedVoice)&&<option value={selectedVoice}>{selectedVoice}</option>}</select></label>
    <label>{L('Тон','Tone')}<select value={draft.tone} onChange={e=>change('tone',e.target.value)} disabled={busy}>{CLIENT_COACH_TONES.map((x,i)=><option key={x} value={x}>{ru?['Тёплый','Спокойный','Прямой','Энергичный'][i]:x}</option>)}</select></label>
    <label>{L('Темп','Pace')}<select value={draft.pace} onChange={e=>change('pace',e.target.value)} disabled={busy}>{CLIENT_COACH_PACES.map((x,i)=><option key={x} value={x}>{ru?['Медленный','Средний','Быстрый'][i]:x}</option>)}</select></label>
    <details><summary>{L('Параметры и методики коуча','Coach methods and parameters')}</summary>
     <fieldset><legend>{L('Методики','Methods')}</legend>{COACH_MODULE_METHODS.map(method=><label className={styles.check} key={method}><input type="checkbox" checked={draft.methods.includes(method)} disabled={busy||draft.methods.length===1&&draft.methods.includes(method)} onChange={e=>changeMethod(method,e)}/>{method}</label>)}</fieldset>
     {COACH_SKILL_KEYS.map(key=><label key={key}>{COACH_SKILL_CATALOG[key].labels[locale]}<select disabled={busy} value={draft.skillScores[key]??''} onChange={e=>changeSkill(key,e)}>
      <option value="">{L('По умолчанию','Default')}</option>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}
     </select></label>)}
    </details>
    <button className={styles.primary} type="submit" disabled={busy||Boolean(pendingSave)||!draft.name.trim()}>{L('Сохранить','Save')}</button>
    {pendingSave&&<div role="group" aria-label={L('Подтверждение сохранения','Pending save confirmation')}>
     <button type="button" disabled={busy} onClick={()=>action({action:'save',draft:pendingSave})}>{L('Повторить предыдущее сохранение','Retry previous save')}</button>
     <button type="button" disabled={busy} onClick={refresh}>{L('Проверить сохранение','Check saved version')}</button>
     <button type="button" disabled={busy} onClick={closePendingSave}>{L('Закрыть ожидание подтверждения','Close pending confirmation')}</button>
    </div>}
    {draft.revision>0&&<><button type="button" disabled={busy||Boolean(pendingSave)||dirty||!selectedVoice} onClick={()=>action({action:'preview',id:draft.id,revision:draft.revision,locale:voiceLocale})}>{L('Проверить пробную фразу','Check sample phrase')}</button>
     <button type="button" disabled={busy||Boolean(pendingSave)} onClick={()=>{if(window.confirm(L('Удалить этого личного коуча?','Remove this personal coach?')))action({action:'discard',id:draft.id,revision:draft.revision,confirmed:true})}}>{L('Удалить','Remove')}</button></>}
    {dirty&&draft.revision>0&&<p>{L('Сохраните изменения перед голосовой пробой.','Save changes before testing the voice.')}</p>}
    {preview&&<p role="status">{preview.voiceName}: {preview.phrase}<br/>{L('Звуковая проба ещё не подключена.','Audio preview is not connected yet.')}</p>}
   </form>}
  </>}
 </main>
}
