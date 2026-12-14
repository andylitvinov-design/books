'use client'
import {useEffect,useRef,useState} from 'react'
const endpoint='/api/admin/caesar-static-video'
const archive='/api/admin/caesar-capture-archive?download=1'
const receiptKey='hh-caesar-static-ru-ticket-v1'
const primary={display:'block',width:'100%',minHeight:54,border:0,borderRadius:14,background:'#17634e',color:'white',font:'600 17px system-ui',padding:'12px 16px',cursor:'pointer',textAlign:'center',boxSizing:'border-box'}
function readReceipt(){try{return sessionStorage.getItem(receiptKey)}catch{return null}}
function storeReceipt(value){try{if(value)sessionStorage.setItem(receiptKey,value);else sessionStorage.removeItem(receiptKey)}catch{/* In-memory receipt remains available. */}}
export default function CaesarStaticVideoLab({simple=false}={}){
  const [approval,setApproval]=useState(null),[confirmed,setConfirmed]=useState(false),[state,setState]=useState('checking'),[result,setResult]=useState(null),[ticket,setTicket]=useState(null)
  const attempted=useRef(false),saving=useRef(false)
  useEffect(()=>{
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);let alive=true
    const recovery=readReceipt()
    if(recovery){attempted.current=true;if(recovery!=='pending'){setTicket(recovery);setState('save-failed')}else setState('locked')}
    fetch(endpoint,{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(d=>{
      if(!alive)return
      if(d?.present){storeReceipt(null);setTicket(null);setState('archived');return}
      const permit=d?.approval&&(!simple||d.approval.job==='greeting-ru')?d.approval:null
      setApproval(permit)
      if(!recovery)setState(permit?'ready':'blocked')
    }).catch(()=>{if(alive&&!recovery)setState('blocked')}).finally(()=>clearTimeout(timer))
    return()=>{alive=false;clearTimeout(timer);c.abort()}
  },[simple])
  async function save(value){
    if(!value||saving.current)return
    saving.current=true;setState('saving')
    try{
      const response=await fetch(endpoint,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save-static',ticket:value}),signal:AbortSignal.timeout(55000)})
      const data=await response.json();if(!response.ok||data.saved!==true||data.status!=='PRIVATE_QA_PENDING')throw Error('UNCONFIRMED')
      storeReceipt(null);setTicket(null);setState('archived')
    }catch{setState('save-failed')}finally{saving.current=false}
  }
  async function start(){
    if(!approval||(simple?approval.job!=='greeting-ru':!confirmed)||attempted.current||state!=='ready')return
    attempted.current=true;setState('recording');if(approval.job==='greeting-ru')storeReceipt('pending')
    try{
      const response=await fetch(endpoint,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({job:approval.job,freeOnly:true,editorialOnly:true}),signal:AbortSignal.timeout(55000)})
      const data=await response.json();if(!response.ok)throw Error('LOCKED')
      if(data.status==='ARCHIVE_EXISTS_QA_PENDING'){storeReceipt(null);setState('archived');return}
      if(data.status!=='PROVIDER_URL_RECEIVED_QA_PENDING')throw Error('LOCKED')
      setResult(data)
      if(approval.job==='greeting-ru'){
        if(typeof data.archiveTicket!=='string')throw Error('LOCKED')
        setTicket(data.archiveTicket);storeReceipt(data.archiveTicket);await save(data.archiveTicket)
      }else setState('review')
    }catch{setState('locked')}
  }
  return <section aria-label="Прямая запись Caesar" style={simple?{display:'grid',gap:12,maxWidth:440,margin:'0 auto',color:'#244139'}:undefined}>
    <div><h2 style={simple?{margin:'0 0 4px',fontSize:26}:undefined}>Caesar · {simple?'видео RU':'записать MP4'}</h2><p>Оригинальный аватар Simli. {simple?'Готовая озвучка Algenib. Серверная генерация без записи экрана.':'Готовое приветствие RU/EN или нейтральная пауза.'} Без данных клиента.</p></div>
    {state==='ready'&&approval&&<>{!simple&&<label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Подтверждаю редакционное видео без доплат.</label>}<button type="button" style={primary} disabled={!simple&&!confirmed} onClick={start}>{simple?'Записать Caesar RU':'Записать один MP4'}</button><small>Один бесплатный запуск. Не закрывайте страницу до подтверждения сохранения.</small></>}
    <p role="status" aria-live="polite">{state==='checking'?'Проверяем доступ к серверной генерации…':state==='blocked'?'Серверная генерация недоступна: требуется подтверждение бесплатного лимита, прав и закрытого архива.':state==='recording'?'Simli создаёт MP4. Не запускайте повторно.':state==='saving'?'Сохраняем готовый MP4 в закрытый архив…':state==='save-failed'?'Не удалось подтвердить сохранение. Повторите только получение готового файла, без новой генерации.':state==='locked'?'Результат генерации не подтверждён. Не запускайте повторно до проверки Simli и лимита.':state==='archived'?'MP4 находится в закрытом архиве. Требуется проверка качества.':state==='review'?'Получена приватная ссылка. Видео ещё не проверено.':'Готово к записи.'}</p>
    {state==='save-failed'&&ticket&&<button type="button" style={primary} onClick={()=>void save(ticket)}>Повторить сохранение MP4</button>}
    {result?.mp4Url&&state!=='archived'&&<a href={result.mp4Url} target="_blank" rel="noreferrer">Открыть MP4 для проверки</a>}
    {state==='archived'&&<a href={archive} style={primary}>Экспортировать MP4 из архива</a>}
  </section>
}
