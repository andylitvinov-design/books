'use client'
import {useEffect,useState} from 'react'
import {ChevronRight,Fingerprint} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {LIFE_CONTEXT_SECTIONS,normalizeLifeContext} from '@/lib/profile/client-life-context.mjs'
import {clientProfileSuggestions} from '@/lib/profile/client-profile-suggestions.mjs'
import styles from './my-page-client-profile.module.css'
const COPY={
 en:{title:'My Client Profile',sub:'About me · Goals · Wishes · Values',loading:'Loading your private profile…',failed:'Could not load your profile.',retry:'Retry',save:'Save my profile',saving:'Saving…',saved:'Profile saved.',conflict:'Your profile was changed elsewhere. Your edits remain here. Reopen the profile after reviewing them.',error:'Could not save. Your edits remain here.',suggest:'From a reviewed coaching session',use:'Use in my profile',archiveError:'Session suggestions are unavailable.',privacy:'Only you can edit this private profile. Session suggestions are not saved until you approve them. Coach access follows separate memory permissions.',name:'Preferred name',saveName:'Save name',nameSaved:'Name saved.',nameError:'Name could not be saved. Review the name or reopen the profile.',nameUnavailable:'Name unavailable',close:'Close profile',discard:'Discard unsaved edits and close?',more:'Only recent reviewed sessions are shown.'},
 ru:{title:'Мой профиль',sub:'Обо мне · Цели · Желания · Ценности',loading:'Загружаем личный профиль…',failed:'Не удалось загрузить профиль.',retry:'Повторить',save:'Сохранить мой профиль',saving:'Сохраняем…',saved:'Профиль сохранён.',conflict:'Профиль изменился в другом окне. Ваши правки остались здесь. Проверьте их перед повторным открытием.',error:'Не удалось сохранить. Ваши правки остались здесь.',suggest:'Из просмотренной коучинг-сессии',use:'Внести в мой профиль',archiveError:'Предложения из сессий недоступны.',privacy:'Это ваш личный редактируемый профиль. Данные из сессий сохраняются после вашего подтверждения. Доступ коучей регулируется отдельным согласием на память.',name:'Предпочитаемое имя',saveName:'Сохранить имя',nameSaved:'Имя сохранено.',nameError:'Не удалось сохранить имя. Проверьте его или откройте профиль заново.',nameUnavailable:'Имя недоступно',close:'Закрыть профиль',discard:'Закрыть без сохранения изменений?',more:'Показаны только недавние просмотренные сессии.'},
 es:{title:'Mi perfil personal',sub:'Sobre mí · Metas · Deseos · Valores',loading:'Cargando tu perfil privado…',failed:'No se pudo cargar el perfil.',retry:'Reintentar',save:'Guardar mi perfil',saving:'Guardando…',saved:'Perfil guardado.',conflict:'El perfil cambió en otra pestaña. Tus cambios siguen aquí. Revísalos antes de volver a abrirlo.',error:'No se pudo guardar. Tus cambios siguen aquí.',suggest:'De una sesión de coaching revisada',use:'Añadir a mi perfil',archiveError:'Las sugerencias de sesiones no están disponibles.',privacy:'Este es tu perfil privado editable. Las sugerencias se guardan solo tras tu aprobación. El acceso de coaches requiere permisos separados.',name:'Nombre preferido',saveName:'Guardar nombre',nameSaved:'Nombre guardado.',nameError:'No se pudo guardar el nombre. Revísalo o vuelve a abrir el perfil.',nameUnavailable:'Nombre no disponible',close:'Cerrar perfil',discard:'¿Cerrar sin guardar los cambios?',more:'Solo se muestran sesiones recientes revisadas.'}
}
export default function MyPageClientProfile({locale='en',accountId}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [open,setOpen]=useState(false)
 if(!accountId)return null
 return <section className={styles.root} data-my-page-client-profile>
  <button className={styles.entry} type="button" aria-expanded={open} aria-controls="my-page-client-profile-content" onClick={()=>{if(!open)setOpen(true)}}><Fingerprint size={32} aria-hidden="true"/><span><strong>{t.title}</strong><small>{t.sub}</small></span><ChevronRight size={22} aria-hidden="true"/></button>
  {open&&<ProfileEditor key={accountId} accountId={accountId} lang={lang} onClose={()=>setOpen(false)}/>}
 </section>
}
function ProfileEditor({accountId,lang,onClose}){
 const t=COPY[lang]
 const [attempt,setAttempt]=useState(0),[record,setRecord]=useState(null),[answers,setAnswers]=useState({})
 const [suggestions,setSuggestions]=useState({}),[archiveError,setArchiveError]=useState(false),[more,setMore]=useState(false)
 const [failed,setFailed]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('')
 const [identity,setIdentity]=useState(null),[name,setName]=useState(''),[nameBusy,setNameBusy]=useState(false),[nameNotice,setNameNotice]=useState('')
 const dirty=record&&JSON.stringify(answers)!==JSON.stringify(normalizeLifeContext(record.goals.lifeContext)?.answers||{})
 const nameDirty=identity&&name.trim()!==identity.preferredName
 useEffect(()=>{
  const controller=new AbortController(),options={accountId,signal:controller.signal}
  setFailed(false)
  appFetch('development-goals',undefined,'GET',options).then(data=>{
   if(controller.signal.aborted)return
   if(!data?.goals||!Number.isSafeInteger(data.revision))throw Error('BAD_PROFILE')
   setRecord(data);setAnswers(normalizeLifeContext(data.goals.lifeContext)?.answers||{})
  }).catch(()=>{if(!controller.signal.aborted)setFailed(true)})
  appFetch('my-coach/protocol',undefined,'GET',options).then(data=>{
   if(!controller.signal.aborted){setSuggestions(clientProfileSuggestions(data.protocols));setMore(data.hasMore===true);setArchiveError(false)}
  }).catch(()=>{if(!controller.signal.aborted)setArchiveError(true)})
  appFetch('my-coach/protocol?view=greeting-identity',undefined,'GET',options).then(data=>{
   if(!controller.signal.aborted&&typeof data?.preferredName==='string'){setIdentity(data);setName(data.preferredName)}
  }).catch(()=>{})
  return ()=>controller.abort()
 },[accountId,attempt])
 const update=(id,value)=>{setAnswers(old=>({...old,[id]:value}));setNotice('');setError('')}
 const save=async()=>{
  if(!record||!dirty||busy)return
  const lifeContext=normalizeLifeContext({version:1,answers})
  if(!lifeContext){setError(t.error);return}
  setBusy(true);setError('');setNotice('')
  try{
   const result=await appFetch('development-goals',{...record.goals,lifeContext,revision:record.revision},'POST',{accountId})
   const accepted=normalizeLifeContext(result?.goals?.lifeContext)
   if(!result?.saved||!accepted||!Number.isSafeInteger(result.revision))throw Error('BAD_RESPONSE')
   setRecord(result);setAnswers(accepted.answers);setNotice(t.saved)
  }catch(e){setError(e?.code==='DEVELOPMENT_GOALS_CONFLICT'?t.conflict:t.error)}
  finally{setBusy(false)}
 }
 const saveName=async()=>{
  if(!identity||!nameDirty||!name.trim()||nameBusy)return
  setNameBusy(true);setNameNotice('')
  try{
   const result=await appFetch('my-coach/protocol',{action:'set-preferred-name',name:name.trim(),confirmed:true,expectedPreferenceVersion:identity.preferenceVersion??null},'POST',{accountId})
   if(!result?.saved||typeof result.preferredName!=='string')throw Error('BAD_RESPONSE')
   setIdentity(result);setName(result.preferredName);setNameNotice(t.nameSaved)
  }catch{setNameNotice(t.nameError)}finally{setNameBusy(false)}
 }
 return <div id="my-page-client-profile-content" className={styles.editor}>
  <button type="button" className={styles.secondary} disabled={busy||nameBusy} onClick={()=>{if(!(dirty||nameDirty)||window.confirm(t.discard))onClose()}}>{t.close}</button>
  <p>{t.privacy}</p>
  {identity?<div className={styles.field}><label htmlFor="client-profile-name">{t.name}</label><input id="client-profile-name" value={name} maxLength={60} disabled={nameBusy} onChange={e=>{setName(e.target.value);setNameNotice('')}}/><button type="button" className={styles.secondary} disabled={!nameDirty||!name.trim()||nameBusy} onClick={()=>void saveName()}>{nameBusy?t.saving:t.saveName}</button>{nameNotice&&<p role="status">{nameNotice}</p>}</div>:record&&<p>{t.nameUnavailable}</p>}
  {failed?<div role="alert"><p>{t.failed}</p><button type="button" className={styles.secondary} onClick={()=>setAttempt(x=>x+1)}>{t.retry}</button></div>:!record?<p role="status">{t.loading}</p>:<>
   {LIFE_CONTEXT_SECTIONS.map(section=><fieldset key={section.id} className={styles.group}><legend>{section.title[lang]}</legend>{section.questions.map(q=>{
    const suggestion=suggestions[q.id]
    return <div key={q.id} className={styles.field}><label htmlFor={'client-profile-'+q.id}>{q.prompt[lang]}</label><textarea id={'client-profile-'+q.id} rows={3} maxLength={500} disabled={busy} value={answers[q.id]||''} onChange={e=>update(q.id,e.target.value)}/>
     {suggestion&&suggestion.value!==(answers[q.id]||'')&&<div className={styles.suggestion}><small>{t.suggest} · {new Date(suggestion.date).toLocaleDateString(lang)}</small><p>{suggestion.value}</p><button type="button" disabled={busy} className={styles.secondary} onClick={()=>update(q.id,suggestion.value)}>{t.use}</button></div>}
    </div>
   })}</fieldset>)}
   {archiveError&&<p role="status">{t.archiveError}</p>}{more&&<p>{t.more}</p>}
   {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
   <button type="button" className={styles.save} disabled={!dirty||busy} onClick={()=>void save()}>{busy?t.saving:t.save}</button>
  </>}
 </div>
}
