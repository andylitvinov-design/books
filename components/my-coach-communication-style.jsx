'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {normalizeCoachCommunicationStyle} from '@/lib/personal-coaching/coach-communication-style.mjs'
const words={
 en:{title:'My saved conversation style',note:'Save only the four settings above in your private account. Apply them before starting a new conversation. No personal history is saved here.',load:'Use saved settings',save:'Save current settings',clear:'Delete saved settings',loading:'Working…',none:'No saved settings yet.',loaded:'Saved settings applied to this coach.',saved:'Saved privately.',cleared:'Saved settings deleted.',login:'Sign in to use account settings.',conflict:'Account or settings changed. Reload the page before trying again.',error:'Settings unavailable. Current session choices are unchanged.'},
 ru:{title:'Мой сохранённый стиль общения',note:'Сохраните только четыре настройки выше в личном аккаунте. Применяйте их перед началом нового разговора. Личная история здесь не сохраняется.',load:'Применить мои настройки',save:'Сохранить текущие настройки',clear:'Удалить сохранённые настройки',loading:'Выполняем…',none:'Сохранённых настроек пока нет.',loaded:'Мои настройки применены к этому коучу.',saved:'Сохранено приватно.',cleared:'Сохранённые настройки удалены.',login:'Войдите в аккаунт для сохранения настроек.',conflict:'Аккаунт или настройки изменились. Обновите страницу и повторите.',error:'Настройки недоступны. Текущий выбор не изменён.'},
 es:{title:'Mi estilo de conversación guardado',note:'Guarda solo los cuatro ajustes anteriores en tu cuenta privada. Aplícalos antes de iniciar una conversación nueva. Aquí no se guarda tu historial personal.',load:'Aplicar mis ajustes',save:'Guardar ajustes actuales',clear:'Eliminar ajustes guardados',loading:'Procesando…',none:'Aún no hay ajustes guardados.',loaded:'Ajustes aplicados a este coach.',saved:'Guardado de forma privada.',cleared:'Ajustes guardados eliminados.',login:'Inicia sesión para guardar ajustes.',conflict:'La cuenta o los ajustes cambiaron. Actualiza la página.',error:'Ajustes no disponibles. Tu elección actual no ha cambiado.'}
}
const endpoint='my-coach/communication-style'
export default function MyCoachCommunicationStyle({locale='en',settings,onApply}){
 const t=words[locale]||words.en
 const binding=useRef(null),request=useRef(null),mounted=useRef(true)
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current?.abort();request.current=null;binding.current=null}},[])
 async function run(action){
  if(request.current)return
  const controller=new AbortController();request.current=controller
  const valid=()=>mounted.current&&request.current===controller&&!controller.signal.aborted
  setBusy(true);setStatus('')
  try{
   // Re-read before applying saved values; writes use the previously observed
   // owner/version, so a stale tab cannot overwrite a newer preference.
   let current=binding.current
   if(action==='load'||!current){
    const value=await appFetch(endpoint,undefined,'GET',{accountId:current?.accountId,signal:controller.signal})
    if(!valid())return
    if(typeof value.accountId!=='string'||!value.accountId||(current&&current.accountId!==value.accountId))throw Error('ACCOUNT_CHANGED')
    current={accountId:value.accountId,version:value.version,settings:value.settings}
    binding.current=current
   }
   if(action==='load'){
    if(current.settings===null){setStatus('none');return}
    onApply(normalizeCoachCommunicationStyle(current.settings));setStatus('loaded');return
   }
   const chosen=action==='save'?normalizeCoachCommunicationStyle({warmth:settings.warmth,directness:settings.directness,pace:settings.pace,depth:settings.depth}):null
   const result=await appFetch(endpoint,{action,confirmed:true,expectedVersion:current.version,...(chosen?{settings:chosen}:{})},'POST',{accountId:current.accountId,signal:controller.signal})
   if(!valid())return
   if(result?.saved!==true||result.accountId!==current.accountId||typeof result.version!=='string')throw Error('MY_COACH_STYLE_UNAVAILABLE')
   binding.current={accountId:result.accountId,version:result.version,settings:result.settings}
   setStatus(action==='save'?'saved':'cleared')
  }catch(error){
   if(valid())setStatus(error.status===401?'login':error.status===409||error.message==='ACCOUNT_CHANGED'?'conflict':'error')
  }finally{if(valid()){request.current=null;setBusy(false)}}
 }
 return <details data-my-coach-communication-style>
   <summary>{t.title}</summary><p>{t.note}</p>
   <div>
    <button type="button" disabled={busy} onClick={()=>run('load')}>{t.load}</button>{' '}
    <button type="button" disabled={busy} onClick={()=>run('save')}>{t.save}</button>{' '}
    <button type="button" disabled={busy} onClick={()=>run('clear')}>{t.clear}</button>
   </div>
   <p role="status" aria-live="polite">{busy?t.loading:status?t[status]:''}</p>
 </details>
}
