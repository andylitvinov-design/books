'use client'
import {useEffect,useState,useRef} from 'react'
import {defaultChatPreferences,normalizeChatAccountSettings} from '@/lib/coaching/coach-chat-personalization.mjs'
import styles from './my-coach-chat-personalization.module.css'

// Explicit, owner-bound account preferences; no browser persistence or saved provider grant.
const endpoint='/api/app/my-coach/protocol'
export function useCoachChatPreferences(owner,canShare,enabled){
 const [record,setRecord]=useState(null),[attempt,setAttempt]=useState(0),[saving,setSaving]=useState(false),[saveStatus,setSaveStatus]=useState('')
 const ownerRef=useRef(null),generationRef=useRef(0)
 ownerRef.current=enabled?owner:null
 useEffect(()=>{
  generationRef.current++
  if(!owner||!enabled){setRecord(null);setSaveStatus('');setSaving(false);return}
  const controller=new AbortController()
  setRecord({owner,loading:true});setSaveStatus('');setSaving(false)
  fetch(endpoint+'?view=chat-personalization',{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'X-HH-Account-ID':owner}})
   .then(async response=>{
    const data=await response.json()
    if(!response.ok||data.accountId!==owner||!(data.version===null||typeof data.version==='string'))throw Error('CHAT_PREFERENCES_UNAVAILABLE')
    const settings=normalizeChatAccountSettings(data.settings)
    if(!controller.signal.aborted&&ownerRef.current===owner)setRecord({owner,version:data.version,settings,values:{...defaultChatPreferences(),...settings}})
   }).catch(()=>{if(!controller.signal.aborted&&ownerRef.current===owner)setRecord({owner,error:true})})
  return ()=>controller.abort()
 },[owner,enabled,attempt])
 useEffect(()=>{
  if(!canShare)setRecord(old=>old?.values?.shareContext?{...old,values:{...old.values,shareContext:false}}:old)
 },[canShare])
 const ready=Boolean(enabled&&owner&&record?.owner===owner&&record.values)
 const values=ready?record.values:defaultChatPreferences()
 function change(patch){
  if(!ready||saving)return
  setSaveStatus('')
  setRecord(old=>{
   if(!old?.values||old.owner!==owner)return old
   const next={...old.values,...patch}
   if(['name','address','background'].some(k=>Object.hasOwn(patch,k))||!canShare)next.shareContext=false
   return {...old,values:next}
  })
 }
 async function save(){
  if(!ready||saving||ownerRef.current!==owner)return false
  const generation=generationRef.current
  const current=()=>ownerRef.current===owner&&generationRef.current===generation
  setSaving(true);setSaveStatus('')
  try{
   const settings=normalizeChatAccountSettings({tone:values.tone,length:values.length,address:values.address,background:values.background})
   const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-HH-Account-ID':owner},body:JSON.stringify({action:'set-chat-personalization',confirmed:true,expectedVersion:record.version,settings})})
   const data=await response.json()
   if(!current())return false
   if(response.status===409){setSaveStatus('conflict');return false}
   if(!response.ok||data.saved!==true||data.accountId!==owner||typeof data.version!=='string')throw Error('CHAT_PREFERENCES_UNAVAILABLE')
   const saved=normalizeChatAccountSettings(data.settings)
   setRecord(old=>old?.owner===owner?{...old,version:data.version,settings:saved,values:{...old.values,...saved}}:old)
   setSaveStatus('accountSaved');return true
  }catch{if(current())setSaveStatus('accountFailed');return false}
  finally{if(current())setSaving(false)}
 }
 return {ready,values,change,save,saving,saveStatus,loading:enabled&&Boolean(owner)&&(!record||record.owner!==owner||record.loading),error:record?.owner===owner&&record.error===true,reload:()=>setAttempt(n=>n+1)}
}
const labels={
 ru:{title:'Персонализация чата',device:'Сохранённые настройки общие для ваших письменных чатов на всех устройствах.',tone:'Стиль общения',length:'Длина ответа',address:'Форма обращения',name:'Как вас называть?',background:'О себе',backgroundHint:'Что важно учитывать в этом разговоре? Не указывайте секреты и контакты.',share:'Разрешаю передавать выбранные личные сведения Gemini Paid для этого чата. Ответы могут сохраняться в истории.',private:'Личные сведения используются только с разрешённым Gemini Paid и отдельным согласием. Gemini Free получает лишь стиль и длину.',local:'Текст «О себе» и форма обращения сохраняются только по кнопке. Имя можно сохранить отдельно. Согласие на передачу личных сведений не сохраняется.',useName:'Взять имя из профиля',saveName:'Сохранить имя в профиле',reset:'Сбросить настройки',preview:'Пример ответа · не генерация AI',extra:'Давайте начнём с самого важного.',longExtra:'Если хотите, можем рассмотреть это подробнее и найти подходящий следующий шаг.',tones:['Характер коуча','Бережный','Дружеский','Лёгкий юмор','Прямой','Рефлексивный'],lengths:['Коротко','Средне','Подробно'],addresses:['Не указывать','Мужская','Женская','Нейтральная'],examples:['Что для вас сейчас важнее всего?','Давайте разберём это в комфортном для вас темпе.','Расскажите, что хотелось бы изменить.','Начнём с малого — без олимпийских рекордов.','Определим главное: что именно вы хотите изменить?','Что в этой ситуации имеет для вас особое значение?'],saved:'Имя сохранено в профиле.',failed:'Не удалось сохранить имя. Проверьте профиль и повторите.'},
 en:{title:'Personalize your chat',device:'Saved preferences apply to your written chats on all devices.',tone:'Conversation style',length:'Reply length',address:'Form of address',name:'What should we call you?',background:'About you',backgroundHint:'What should the coach consider in this chat? Do not enter secrets or contact details.',share:'I allow the selected personal details to be sent to Gemini Paid for this chat. Replies may be saved in history.',private:'Personal details require approved Gemini Paid and separate consent. Gemini Free receives style and length only.',local:'About you and form of address are saved only when you press Save. Save your name separately. Permission to send personal details is not saved.',useName:'Use profile name',saveName:'Save name to profile',reset:'Reset preferences',preview:'Example reply · not AI generated',extra:'We can start with what matters most.',longExtra:'If you wish, we can explore it further and identify a suitable next step.',tones:['Coach character','Supportive','Friendly','Light humor','Direct','Reflective'],lengths:['Short','Medium','Detailed'],addresses:['Not specified','Masculine','Feminine','Neutral'],examples:['What matters most to you right now?','We can explore this at a pace that feels comfortable.','Tell me what you would like to change.','Let’s start small—no Olympic records needed.','Let’s identify the key point: what exactly do you want to change?','What feels especially meaningful in this situation?'],saved:'Name saved to your profile.',failed:'Could not save the name. Check your profile and try again.'},
 es:{title:'Personaliza tu chat',device:'Los ajustes guardados se aplican a tus chats escritos en todos tus dispositivos.',tone:'Estilo de conversación',length:'Longitud de respuesta',address:'Forma de tratamiento',name:'¿Cómo te llamamos?',background:'Sobre ti',backgroundHint:'¿Qué debería considerar el coach en este chat? No incluyas secretos ni datos de contacto.',share:'Autorizo enviar los datos personales seleccionados a Gemini de pago para este chat. Las respuestas pueden guardarse en el historial.',private:'Los datos personales requieren Gemini de pago autorizado y un consentimiento separado. Gemini gratuito recibe solo estilo y longitud.',local:'Sobre ti y la forma de tratamiento se guardan solo al pulsar Guardar. Guarda el nombre por separado. El permiso para enviar datos personales no se guarda.',useName:'Usar nombre del perfil',saveName:'Guardar nombre en el perfil',reset:'Restablecer ajustes',preview:'Ejemplo de respuesta · no generado por IA',extra:'Podemos empezar por lo más importante.',longExtra:'Si quieres, podemos explorarlo y encontrar un siguiente paso adecuado.',tones:['Carácter del coach','Comprensivo','Amistoso','Humor ligero','Directo','Reflexivo'],lengths:['Breve','Medio','Detallado'],addresses:['Sin especificar','Masculina','Femenina','Neutra'],examples:['¿Qué es lo más importante para ti ahora?','Podemos explorarlo a un ritmo cómodo para ti.','Cuéntame qué te gustaría cambiar.','Empecemos poco a poco, sin récords olímpicos.','Identifiquemos lo esencial: ¿qué quieres cambiar exactamente?','¿Qué tiene especial importancia para ti en esta situación?'],saved:'Nombre guardado en tu perfil.',failed:'No se pudo guardar el nombre. Revisa tu perfil e inténtalo otra vez.'}
}
const tones=['character','supportive','friendly','playful','direct','reflective'],lengths=['short','medium','long'],addresses=['default','masculine','feminine','neutral']
export default function MyCoachChatPersonalization({locale,preferences,canShare,disabled,profileName='',onSaveName,canSaveName=false}){
 const t=labels[locale]||labels.en,{values,change,ready,save,saving:accountSaving,saveStatus,loading,error,reload}=preferences
 const a=({ru:{save:'Сохранить настройки в профиле',accountSaved:'Настройки сохранены в защищённом профиле.',accountFailed:'Не удалось сохранить. Проверьте данные и повторите.',conflict:'Настройки изменились на другом устройстве. Загрузите свежую версию.',loading:'Загружаем настройки профиля…',error:'Не удалось загрузить настройки профиля.',reload:'Загрузить заново'},en:{save:'Save preferences to profile',accountSaved:'Preferences saved to your private profile.',accountFailed:'Could not save. Check the details and try again.',conflict:'Preferences changed on another device. Reload the latest version.',loading:'Loading profile preferences…',error:'Could not load profile preferences.',reload:'Reload'},es:{save:'Guardar ajustes en el perfil',accountSaved:'Ajustes guardados en tu perfil privado.',accountFailed:'No se pudo guardar. Revisa los datos e inténtalo de nuevo.',conflict:'Los ajustes cambiaron en otro dispositivo. Carga la última versión.',loading:'Cargando ajustes del perfil…',error:'No se pudieron cargar los ajustes.',reload:'Recargar'}})[locale]||{save:'Save preferences to profile',accountSaved:'Preferences saved.',accountFailed:'Could not save.',conflict:'Preferences changed. Reload.',loading:'Loading…',error:'Could not load preferences.',reload:'Reload'}
 const [saving,setSaving]=useState(false),[status,setStatus]=useState('')
 const locked=disabled||!ready||saving||accountSaving
 const choose=(key,options,display)=> <div className={styles.options}>{options.map((id,i)=><button key={id} type="button" disabled={locked} aria-pressed={values[key]===id} onClick={()=>change({[key]:id})}>{display[i]}</button>)}</div>
 const preview=(values.name.trim()?values.name.trim()+', ':'')+t.examples[Math.max(0,tones.indexOf(values.tone))]+(values.length!=='short'?' '+t.extra:'')+(values.length==='long'?' '+t.longExtra:'')
 return <details className={styles.panel} data-coach-chat-personalization><summary>{t.title}</summary>
  <div className={styles.content}><small>{t.device}</small>
   {loading&&<small role="status">{a.loading}</small>}{error&&<small role="alert">{a.error}</small>}
   <fieldset><legend>{t.tone}</legend>{choose('tone',tones,t.tones)}</fieldset>
   <fieldset><legend>{t.length}</legend>{choose('length',lengths,t.lengths)}</fieldset>
   <fieldset><legend>{t.address}</legend>{choose('address',addresses,t.addresses)}
    <label>{t.name}<input value={values.name} maxLength={50} disabled={locked} onChange={e=>{setStatus('');change({name:e.target.value})}}/></label>
    <div className={styles.options}>{profileName&&<button type="button" disabled={locked} onClick={()=>{setStatus('');change({name:profileName.slice(0,50)})}}>{t.useName}</button>}
     {canSaveName&&<button type="button" disabled={locked||!values.name.trim()} onClick={async()=>{setSaving(true);setStatus('');try{await onSaveName(values.name.trim());setStatus('saved')}catch{setStatus('failed')}finally{setSaving(false)}}}>{t.saveName}</button>}
    </div>{status&&<small role="status">{t[status]}</small>}
    <label>{t.background}<textarea rows={3} maxLength={300} value={values.background} placeholder={t.backgroundHint} disabled={locked} onChange={e=>change({background:e.target.value})}/></label>
    <small>{t.local}</small><small>{t.private}</small>
    <label className={styles.consent}><input type="checkbox" checked={canShare&&values.shareContext} disabled={locked||!canShare||!(values.name.trim()||values.background.trim()||values.address!=='default')} onChange={e=>change({shareContext:e.target.checked})}/>{t.share}</label>
   </fieldset>
   <div className={styles.preview}><small>{t.preview}</small><p>{preview}</p></div>
   <button className={styles.reset} type="button" disabled={locked} onClick={()=>void save()}>{a.save}</button>
   {saveStatus&&<small role="status">{a[saveStatus]}</small>}
   {(error||saveStatus==='conflict')&&<button className={styles.reset} type="button" disabled={disabled||accountSaving} onClick={reload}>{a.reload}</button>}
   <button className={styles.reset} type="button" disabled={locked} onClick={()=>{setStatus('');change(defaultChatPreferences())}}>{t.reset}</button>
  </div>
 </details>
}
