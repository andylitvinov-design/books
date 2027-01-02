'use client';
import {useEffect,useRef,useState} from 'react';

const copy={
 ru:{title:'Предпросмотр поручения из Telegram',hint:'Вставьте номер из квитанции Telegram. Предпросмотр не отправляет письмо и не запускает работу.',label:'Номер поручения',show:'Показать текст',hide:'Скрыть текст',unavailable:'Поручение недоступно для предпросмотра.'},
 en:{title:'Preview a Telegram task',hint:'Enter the reference from your Telegram receipt. Previewing does not send email or start work.',label:'Task reference',show:'Show text',hide:'Hide text',unavailable:'This task cannot be previewed.'},
 es:{title:'Vista previa de una tarea de Telegram',hint:'Introduce la referencia del recibo de Telegram. La vista previa no envía correos ni inicia el trabajo.',label:'Referencia de la tarea',show:'Mostrar texto',hide:'Ocultar texto',unavailable:'No se puede previsualizar esta tarea.'}
};

export default function DotGmailReview({lang}){
 const t=copy[lang]||copy.ru;
 const [ref,setRef]=useState(''),[record,setRecord]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const request=useRef(null);
 const reference=ref.trim().toUpperCase();
 const clear=()=>{request.current?.abort();request.current=null;setRecord(null);setError(false);setBusy(false)};
 useEffect(()=>{
  const fromCache=e=>{if(e.persisted)clear()};
  window.addEventListener('pageshow',fromCache);
  return ()=>{request.current?.abort();window.removeEventListener('pageshow',fromCache);};
 },[]);
 useEffect(()=>{
  if(!record)return;
  const id=setTimeout(()=>setRecord(null),Math.max(0,Math.min(300000,record.expiresAt-Date.now())));
  return ()=>clearTimeout(id);
 },[record]);
 async function preview(e){
  e.preventDefault();
  if(request.current||!/^HH-DOT-[A-F0-9]{32}$/.test(reference))return;
  const op=new AbortController();request.current=op;setBusy(true);setRecord(null);setError(false);
  try{
   const response=await fetch('/api/admin/dots-gmail-review',{method:'POST',cache:'no-store',credentials:'same-origin',
    signal:op.signal,headers:{'content-type':'application/json'},body:JSON.stringify({reference})});
   const data=await response.json();
   if(request.current!==op||op.signal.aborted)return;
   if(!response.ok||data.status!=='REVIEW_READY'||typeof data.text!=='string'||data.text.length>2000||
      !Number.isSafeInteger(data.expiresAt)||data.expiresAt<=Date.now())throw Error('preview unavailable');
   setRecord({text:data.text,expiresAt:data.expiresAt});
  }catch{if(request.current===op&&!op.signal.aborted)setError(true)}
  finally{if(request.current===op){request.current=null;setBusy(false)}}
 }
 return <section aria-labelledby="tg-review-title" style={{marginTop:28,borderTop:'1px solid currentColor',paddingTop:20}}>
  <h2 id="tg-review-title">{t.title}</h2><p>{t.hint}</p>
  <form onSubmit={preview} aria-busy={busy}>
   <label htmlFor="tg-review-ref">{t.label}</label>
   <input id="tg-review-ref" value={ref} onChange={e=>{clear();setRef(e.target.value)}} autoComplete="off" spellCheck={false}
    maxLength={39} style={{display:'block',minHeight:44,width:'100%',margin:'8px 0'}}/>
   <button disabled={busy||!/^HH-DOT-[A-F0-9]{32}$/.test(reference)} style={{minHeight:44}}>{t.show}</button>
  </form>
  {error&&<p role="status">{t.unavailable}</p>}
  {record&&<div aria-live="polite">
   <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{record.text}</p>
   <button type="button" style={{minHeight:44}} onClick={clear}>{t.hide}</button>
  </div>}
 </section>
}
