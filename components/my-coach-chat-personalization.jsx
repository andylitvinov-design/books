'use client'
import {useEffect,useState} from 'react'
import {defaultChatPreferences,normalizeChatPersonalization} from '@/lib/coaching/coach-chat-personalization.mjs'
import styles from './my-coach-chat-personalization.module.css'

// Only nonpersonal enum preferences persist on this device, scoped to the
// verified owner. Never store name, address, background or consent here.
const storageKey=owner=>'hh:coach-chat-style:v1:'+owner
export function useCoachChatPreferences(owner,canShare){
 const [record,setRecord]=useState(null)
 useEffect(()=>{
  if(!owner){setRecord(null);return}
  let values=defaultChatPreferences()
  try{
   const raw=JSON.parse(window.localStorage.getItem(storageKey(owner))||'null')
   if(raw){const saved=normalizeChatPersonalization({tone:raw.tone,length:raw.length},{engine:'gemini_free'});values={...values,...saved}}
  }catch{}
  setRecord({owner,values})
 },[owner])
 useEffect(()=>{
  if(!canShare)setRecord(old=>old?.values?.shareContext?{...old,values:{...old.values,shareContext:false}}:old)
 },[canShare])
 const ready=Boolean(owner&&record?.owner===owner)
 const values=ready?record.values:defaultChatPreferences()
 function change(patch){
  if(!ready)return
  const next={...values,...patch}
  if(['name','address','background'].some(k=>Object.hasOwn(patch,k)))next.shareContext=false
  if(!canShare)next.shareContext=false
  setRecord({owner,values:next})
  if(Object.hasOwn(patch,'tone')||Object.hasOwn(patch,'length')){
   try{window.localStorage.setItem(storageKey(owner),JSON.stringify({tone:next.tone,length:next.length}))}catch{}
  }
 }
 return {ready,values,change}
}
const labels={
 ru:{title:'Персонализация чата',device:'Стиль и длина общие для чатов вашего аккаунта на этом устройстве.',tone:'Стиль общения',length:'Длина ответа',address:'Форма обращения',name:'Как вас называть?',background:'О себе',backgroundHint:'Что важно учитывать в этом разговоре? Не указывайте секреты и контакты.',share:'Разрешаю передавать выбранные личные сведения Gemini Paid для этого чата. Ответы могут сохраняться в истории.',private:'Личные сведения используются только с разрешённым Gemini Paid и отдельным согласием. Gemini Free получает лишь стиль и длину.',local:'Имя и сведения ниже относятся к текущему чату. Имя можно сохранить отдельно в профиле.',useName:'Взять имя из профиля',saveName:'Сохранить имя в профиле',reset:'Сбросить настройки',preview:'Пример ответа · не генерация AI',extra:'Давайте начнём с самого важного.',longExtra:'Если хотите, можем рассмотреть это подробнее и найти подходящий следующий шаг.',tones:['Характер коуча','Бережный','Дружеский','Лёгкий юмор','Прямой','Рефлексивный'],lengths:['Коротко','Средне','Подробно'],addresses:['Не указывать','Мужская','Женская','Нейтральная'],examples:['Что для вас сейчас важнее всего?','Давайте разберём это в комфортном для вас темпе.','Расскажите, что хотелось бы изменить.','Начнём с малого — без олимпийских рекордов.','Определим главное: что именно вы хотите изменить?','Что в этой ситуации имеет для вас особое значение?'],saved:'Имя сохранено в профиле.',failed:'Не удалось сохранить имя. Проверьте профиль и повторите.'},
 en:{title:'Personalize your chat',device:'Style and length apply to your account’s chats on this device.',tone:'Conversation style',length:'Reply length',address:'Form of address',name:'What should we call you?',background:'About you',backgroundHint:'What should the coach consider in this chat? Do not enter secrets or contact details.',share:'I allow the selected personal details to be sent to Gemini Paid for this chat. Replies may be saved in history.',private:'Personal details require approved Gemini Paid and separate consent. Gemini Free receives style and length only.',local:'The name and details below apply to this chat. You can save your preferred name separately.',useName:'Use profile name',saveName:'Save name to profile',reset:'Reset preferences',preview:'Example reply · not AI generated',extra:'We can start with what matters most.',longExtra:'If you wish, we can explore it further and identify a suitable next step.',tones:['Coach character','Supportive','Friendly','Light humor','Direct','Reflective'],lengths:['Short','Medium','Detailed'],addresses:['Not specified','Masculine','Feminine','Neutral'],examples:['What matters most to you right now?','We can explore this at a pace that feels comfortable.','Tell me what you would like to change.','Let’s start small—no Olympic records needed.','Let’s identify the key point: what exactly do you want to change?','What feels especially meaningful in this situation?'],saved:'Name saved to your profile.',failed:'Could not save the name. Check your profile and try again.'},
 es:{title:'Personaliza tu chat',device:'El estilo y la longitud se aplican a los chats de tu cuenta en este dispositivo.',tone:'Estilo de conversación',length:'Longitud de respuesta',address:'Forma de tratamiento',name:'¿Cómo te llamamos?',background:'Sobre ti',backgroundHint:'¿Qué debería considerar el coach en este chat? No incluyas secretos ni datos de contacto.',share:'Autorizo enviar los datos personales seleccionados a Gemini de pago para este chat. Las respuestas pueden guardarse en el historial.',private:'Los datos personales requieren Gemini de pago autorizado y un consentimiento separado. Gemini gratuito recibe solo estilo y longitud.',local:'El nombre y los datos siguientes se aplican a este chat. Puedes guardar el nombre preferido por separado.',useName:'Usar nombre del perfil',saveName:'Guardar nombre en el perfil',reset:'Restablecer ajustes',preview:'Ejemplo de respuesta · no generado por IA',extra:'Podemos empezar por lo más importante.',longExtra:'Si quieres, podemos explorarlo y encontrar un siguiente paso adecuado.',tones:['Carácter del coach','Comprensivo','Amistoso','Humor ligero','Directo','Reflexivo'],lengths:['Breve','Medio','Detallado'],addresses:['Sin especificar','Masculina','Femenina','Neutra'],examples:['¿Qué es lo más importante para ti ahora?','Podemos explorarlo a un ritmo cómodo para ti.','Cuéntame qué te gustaría cambiar.','Empecemos poco a poco, sin récords olímpicos.','Identifiquemos lo esencial: ¿qué quieres cambiar exactamente?','¿Qué tiene especial importancia para ti en esta situación?'],saved:'Nombre guardado en tu perfil.',failed:'No se pudo guardar el nombre. Revisa tu perfil e inténtalo otra vez.'}
}
const tones=['character','supportive','friendly','playful','direct','reflective'],lengths=['short','medium','long'],addresses=['default','masculine','feminine','neutral']
export default function MyCoachChatPersonalization({locale,preferences,canShare,disabled,profileName='',onSaveName,canSaveName=false}){
 const t=labels[locale]||labels.en,{values,change,ready}=preferences
 const [saving,setSaving]=useState(false),[status,setStatus]=useState('')
 const locked=disabled||!ready||saving
 const choose=(key,options,display)=> <div className={styles.options}>{options.map((id,i)=><button key={id} type="button" disabled={locked} aria-pressed={values[key]===id} onClick={()=>change({[key]:id})}>{display[i]}</button>)}</div>
 const preview=(values.name.trim()?values.name.trim()+', ':'')+t.examples[Math.max(0,tones.indexOf(values.tone))]+(values.length!=='short'?' '+t.extra:'')+(values.length==='long'?' '+t.longExtra:'')
 return <details className={styles.panel} data-coach-chat-personalization><summary>{t.title}</summary>
  <div className={styles.content}><small>{t.device}</small>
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
   <button className={styles.reset} type="button" disabled={locked} onClick={()=>{setStatus('');change(defaultChatPreferences())}}>{t.reset}</button>
  </div>
 </details>
}
