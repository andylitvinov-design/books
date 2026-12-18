'use client';
import {useState} from 'react';
import Link from 'next/link';
const copy={
 ru:{back:'Command Center',title:'Подключение Gmail к Dots',description:'Разрешение на отправку рабочих поручений и подтверждение адреса. Чтение и удаление почты не запрашиваются.',consent:'Разрешаю отправку поручений Dots с моего Gmail и защищённое хранение разрешения.',connect:'Подключить Google',finish:'Завершить подключение',disconnect:'Отключить локальное разрешение',notReady:'OAuth ещё не настроен на сервере.',stored:'Разрешение сохранено. Реальная доставка ещё не подтверждена.',unknown:'Статус разрешения неизвестен.',missing:'Gmail не подключён.',failed:'Операция не подтверждена. Проверьте настройки и повторите только подключение.',done:'Локальное разрешение удалено. При необходимости отзовите доступ в Google.',revoke:'Управление доступом Google'},
 en:{back:'Command Center',title:'Connect Gmail to Dots',description:'Permission to send work instructions and verify your email address. No inbox reading or deletion.',consent:'Allow Dots task delivery from my Gmail and secure storage of this grant.',connect:'Connect Google',finish:'Finish connection',disconnect:'Remove local authorization',notReady:'Server OAuth is not configured yet.',stored:'Grant saved. Actual delivery is not verified yet.',unknown:'Authorization status unknown.',missing:'Gmail is not connected.',failed:'Action not confirmed. Check configuration and retry setup only.',done:'Local authorization removed. Revoke access in Google if needed.',revoke:'Manage Google access'},
 es:{back:'Command Center',title:'Conectar Gmail con Dots',description:'Permiso para enviar tareas y verificar tu correo. No se solicita leer ni eliminar correos.',consent:'Autorizo el envío de tareas de Dots desde mi Gmail y el almacenamiento seguro del permiso.',connect:'Conectar Google',finish:'Finalizar conexión',disconnect:'Eliminar permiso local',notReady:'OAuth aún no está configurado en el servidor.',stored:'Permiso guardado. Entrega real aún no verificada.',unknown:'Estado del permiso desconocido.',missing:'Gmail no está conectado.',failed:'Acción no confirmada. Revisa la configuración e intenta conectar de nuevo.',done:'Permiso local eliminado. Revoca el acceso en Google si es necesario.',revoke:'Administrar acceso de Google'}
};
export default function DotGmailSetup({lang,configured,stored,returning,children}){
 const t=copy[lang]||copy.ru;
 const [consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[connected,setConnected]=useState(stored),[pending,setPending]=useState(returning),[message,setMessage]=useState('');
 async function action(action){
  if(busy)return;
  setBusy(true);setMessage('');
  try{
   const res=await fetch('/api/admin/dots-gmail-oauth',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action,consent:action==='begin'&&consent})});
   const d=await res.json();
   if(res.ok&&d.status==='CONSENT_REQUIRED'&&action==='begin'){
    const u=new URL(d.authorizationUrl);
    if(u.origin!=='https://accounts.google.com'||u.pathname!=='/o/oauth2/v2/auth')throw Error('bad redirect');
    window.location.assign(u.toString());return;
   }
   if(res.ok&&d.status==='GMAIL_CONNECTED'){setConnected(true);setPending(false);setMessage(t.stored);}
   else if(res.ok&&['LOCAL_GRANT_REMOVED','NO_GRANT'].includes(d.status)){setConnected(false);setPending(false);setMessage(t.done);}
   else throw Error('not confirmed');
  }catch{setMessage(t.failed)}
  finally{setBusy(false)}
 }
 return <main style={{maxWidth:640,margin:'0 auto',padding:'24px 16px',lineHeight:1.5}}>
  <Link href="/admin/command-center">← {t.back}</Link><h1>{t.title}</h1><p>{t.description}</p>
  <p role="status">{connected===true?t.stored:connected===false?t.missing:t.unknown}</p>
  {!configured&&<p>{t.notReady}</p>}
  <label style={{display:'flex',gap:12,alignItems:'start',padding:'12px 0'}}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>{t.consent}</label>
  <button disabled={!configured||!consent||busy} onClick={()=>action('begin')} style={{minHeight:44,padding:'8px 14px'}}>{t.connect}</button>
  {pending&&<button disabled={!configured||busy} onClick={()=>action('finish')} style={{minHeight:44,marginLeft:8,padding:'8px 14px'}}>{t.finish}</button>}
  {connected===true&&<p><button disabled={busy} onClick={()=>action('disconnect')} style={{minHeight:44}}>{t.disconnect}</button></p>}
  <p aria-live="polite">{message}</p><a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">{t.revoke}</a>
  {children}
 </main>
}
