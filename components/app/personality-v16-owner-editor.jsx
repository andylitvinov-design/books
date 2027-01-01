'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
const api='/api/admin/self-discovery-v16'
export default function V16OwnerEditor(){
 const [snapshot,setSnapshot]=useState(null),[draft,setDraft]=useState([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[confirmed,setConfirmed]=useState(false)
 const writing=useRef(false)
 async function request(body){
  const response=await fetch(api,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  const data=await response.json()
  if(!response.ok||data.error)throw Error(data.error||'V16_UNAVAILABLE')
  return data
 }
 const accept=data=>{setSnapshot(data);setDraft(data.revision.placements.map(p=>({...p})));setConfirmed(false)}
 async function load(){setBusy(true);setMessage('');try{accept(await request())}catch{setMessage('Редактор недоступен: проверьте защищённый вход и схему курса.')}finally{setBusy(false)}}
 useEffect(()=>{void load()},[]) // eslint-disable-line react-hooks/exhaustive-deps
 const patch=(id,delta)=>{setConfirmed(false);setDraft(old=>old.map(p=>p.id===id?{...p,...delta}:p))}
 const original=new Map((snapshot?.revision.placements||[]).map(p=>[p.id,p]))
 const changes=draft.flatMap(p=>{const old=original.get(p.id),delta=Object.fromEntries(['enabled','lesson','order','tier'].filter(k=>p[k]!==old?.[k]).map(k=>[k,p[k]]));return Object.keys(delta).length?[{id:p.id,...delta}]:[]})
 const methods=new Map((snapshot?.methods||[]).map(m=>[m.key,m]))
 async function publish(){
  if(!snapshot||!confirmed||!changes.length||writing.current)return
  writing.current=true;setBusy(true);setMessage('')
  try{accept(await request({catalogRelease:snapshot.catalogRelease,expectedRevision:snapshot.revision.number,changes,confirm:true}));setMessage('Новая версия сохранена. Уже начатые курсы не изменены.')}
  catch(e){setMessage(e.message==='V16_STALE_REVISION'?'Версия уже изменилась. Загрузите актуальную перед повторной публикацией.':'Не удалось опубликовать: проверьте порядок, наличие русских редакций и обязательные методики.')}
  finally{writing.current=false;setBusy(false)}
 }
 return <main className="hh-app"><section className="hh-panel"><Link href="/admin">К кабинету владельца</Link><h1>Редактор «Самопознание» V16</h1><p>Опубликованные версии неизменяемы. Изменения действуют только для новых участников.</p><p>Текущая версия: {snapshot?.revision.number??'—'}. Изменено: {changes.length}.</p>{message&&<p role="status">{message}</p>}<button type="button" disabled={busy} onClick={()=>void load()}>Загрузить актуальную версию</button></section>{snapshot&&<><section className="hh-panel"><h2>Методики и порядок</h2>{draft.map(p=>{const m=methods.get(p.key);return <fieldset key={p.id} disabled={busy}><legend>{m?.title||p.key} · {m?.questionCount||0} вопросов</legend><label><input type="checkbox" checked={p.enabled} disabled={!p.enabled&&(!m?.hasRussianEdition||m.sourceReviewHold)} onChange={e=>patch(p.id,{enabled:e.target.checked})}/> Включена</label>{(!m?.hasRussianEdition||m.sourceReviewHold)&&<p>Русская редакция ещё не допущена.</p>}<label>Занятие <input type="number" min={1} max={16} value={p.lesson} onChange={e=>patch(p.id,{lesson:Number(e.target.value)})}/></label><label>Порядок <input type="number" min={1} max={1000} value={p.order} onChange={e=>patch(p.id,{order:Number(e.target.value)})}/></label><label>Тип <select value={p.tier} onChange={e=>patch(p.id,{tier:e.target.value})}><option value="A">Основная</option><option value="B">Дополнительная</option></select></label></fieldset>})}</section><section className="hh-panel"><label><input type="checkbox" checked={confirmed} disabled={busy||!changes.length} onChange={e=>setConfirmed(e.target.checked)}/> Подтверждаю публикацию новой версии курса</label><button className="hh-primary" type="button" disabled={busy||!confirmed||!changes.length} onClick={()=>void publish()}>Опубликовать новую версию</button></section></>}</main>
}
