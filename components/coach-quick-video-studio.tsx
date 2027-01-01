"use client";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import {runOwnerQuickVideoAction,readOwnerQuickVideoAction} from "@/app/admin/videos/coach-quick-video-actions";

type Locale="ru"|"en"|"es";
type Model="wan-animate"|"wan-motion"|"kling-turbo";
type Intent="MOTION_TRANSFER"|"CHARACTER_REPLACE"|"CINEMATIC_ACTION"|"CINEMATIC_REACTION"|"CAMERA_MOTION";
type Catalog={portraits:{id:string;path:string;identitySha256?:string|null}[];references:{id:string;path:string;duration:number}[]};
type Ready={wanConfigured:boolean;klingConfigured:boolean;wanEnabled:boolean;klingEnabled:boolean};
type Job={model:Model;requestId:string;id?:string;state:string};
const storageKey="hh-owner-quick-video-job-v1";
const labels={
 ru:{title:"My Coach · быстрое видео",coach:"Коуч",reference:"Ролик-референс",prompt:"Движение / сцена",mode:"Движок",animate:"Замена персонажа в сцене",motion:"Перенос движений на портрет",kling:"Фото → видео по описанию",estimate:"Ориентир за ролик",tariff:"Тариф в кабинете Kling",rights:"Разрешаю передачу утверждённых материалов коучей, без данных клиентов.",paid:"Подтверждаю одну платную генерацию по актуальному тарифу.",generate:"Создать ролик",check:"Проверить готовность",open:"Открыть MP4 и сохранить",unavailable:"Скачайте результат в кабинете провайдера. Ссылка не разрешена для прямого открытия.",save:"Ссылка временная. Сохраните MP4 для проверки, не публикуйте автоматически.",missing:"Ключ API не настроен.",disabled:"Платный запуск выключен на сервере.",ready:"Готов к подтверждению запуска.",new:"Новый ролик",pending:"Задача в работе. Проверяем ту же задачу, не отправляем повторно.",unknown:"Запрос не подтверждён. Проверьте кабинет провайдера; не повторяйте отправку.",limit:"До 3 попыток за 24 часа. Повторный ID запрещён.",manual:"Восстановить по ID задачи",ack:"Проверил кабинет провайдера и осознанно закрываю эту задачу.",status:"Статус",fallback:"Открыть кабинет провайдера",empty:"Нет проверенного исходника.",planning:"Сумма ориентировочная; итог зависит от фактической длительности и тарифа."},
 en:{title:"My Coach · Quick video",coach:"Coach",reference:"Reference clip",prompt:"Motion / scene",mode:"Engine",animate:"Replace character in scene",motion:"Transfer motion to portrait",kling:"Image to video from prompt",estimate:"Estimated clip cost",tariff:"Check Kling account pricing",rights:"I authorize approved coach media only; no client data.",paid:"I approve one paid render at current provider pricing.",generate:"Generate clip",check:"Check status",open:"Open and save MP4",unavailable:"Save the result from the provider dashboard. Direct output host is not approved.",save:"Temporary link. Save the MP4 for editorial review; no automatic publication.",missing:"API key not configured.",disabled:"Paid generation is disabled on the server.",ready:"Ready for render approval.",new:"New clip",pending:"Checking the same job; no resubmission.",unknown:"Request not confirmed. Reconcile in the provider dashboard; do not retry.",limit:"Up to 3 attempts per 24 hours. Duplicate IDs blocked.",manual:"Recover by task ID",ack:"I checked the provider dashboard and explicitly close this job.",status:"Status",fallback:"Open provider dashboard",empty:"No verified source.",planning:"Indicative estimate; actual duration and provider tariff determine the charge."},
 es:{title:"My Coach · Vídeo rápido",coach:"Coach",reference:"Vídeo de referencia",prompt:"Movimiento / escena",mode:"Motor",animate:"Sustituir personaje en escena",motion:"Transferir movimiento al retrato",kling:"Imagen a vídeo con descripción",estimate:"Coste estimado",tariff:"Consultar tarifa de Kling",rights:"Autorizo solo materiales aprobados, sin datos de clientes.",paid:"Autorizo una generación de pago según la tarifa actual.",generate:"Crear vídeo",check:"Consultar estado",open:"Abrir y guardar MP4",unavailable:"Guarde el resultado en el panel del proveedor. El dominio de salida no está autorizado.",save:"Enlace temporal. Guarde el MP4 para revisión, sin publicación automática.",missing:"Falta la clave API.",disabled:"Generación de pago desactivada en el servidor.",ready:"Listo para autorizar.",new:"Nuevo vídeo",pending:"Consultamos la misma tarea, sin reenviar.",unknown:"Solicitud sin confirmar. Verifique el panel; no reenvíe.",limit:"Hasta 3 intentos por 24 horas. ID duplicado bloqueado.",manual:"Recuperar por ID",ack:"He comprobado el panel y cierro esta tarea conscientemente.",status:"Estado",fallback:"Abrir panel del proveedor",empty:"Sin fuente verificada.",planning:"Estimación orientativa; el cargo depende de la duración y la tarifa reales."}
} as const;
const isPending=(state:string)=>["PENDING","RUNNING","submitted","processing"].includes(state);
const terminal=(state:string)=>["SUCCEEDED","succeeded","FAILED","failed","CANCELED","canceled","not_submitted"].includes(state);
function persist(job:Job|null){
 try{if(job)localStorage.setItem(storageKey,JSON.stringify(job));else localStorage.removeItem(storageKey);}catch{}
}
function restoredJob():Job|null{
 try{
  const j=JSON.parse(localStorage.getItem(storageKey)||"null");
  return j&&["wan-animate","wan-motion","kling-turbo"].includes(j.model)&&/^hh_kling_[a-f0-9]{32}$/.test(j.requestId)&&typeof j.state==="string"&&(!j.id||/^[a-zA-Z0-9_-]{8,128}$/.test(j.id))?j:null;
 }catch{return null;}
}
export function CoachQuickVideoStudio({locale,catalog,ready}:{locale:Locale;catalog:Catalog;ready:Ready}){
 const t=labels[locale];
 const [model,setModel]=useState<Model>("wan-motion");
 const [shotIntent,setShotIntent]=useState<Intent>("MOTION_TRANSFER");
 const [coach,setCoach]=useState(catalog.portraits.some(p=>p.id==="carmen")?"carmen":catalog.portraits[0]?.id||"");
 const [reference,setReference]=useState(catalog.references[0]?.id||"");
 const [prompt,setPrompt]=useState("The same adult coach, natural warm smile, subtle expression and gentle movement, stable portrait framing, no text.");
 const [rights,setRights]=useState(false),[paid,setPaid]=useState(false),[ack,setAck]=useState(false);
 const [job,setJob]=useState<Job|null>(null),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
 const [error,setError]=useState(""),[url,setUrl]=useState(""),[recoverId,setRecoverId]=useState("");
 const lock=useRef(false),polls=useRef(0);
 const [poll,setPoll]=useState(false);
 useEffect(()=>{const j=restoredJob();if(j){setJob(j);setModel(j.model);setShotIntent(j.model==='wan-motion'?'MOTION_TRANSFER':j.model==='wan-animate'?'CHARACTER_REPLACE':'CINEMATIC_ACTION')}setLoaded(true)},[]);
 const portrait=catalog.portraits.find(p=>p.id===coach),ref=catalog.references.find(p=>p.id===reference);
 const isKling=model==="kling-turbo";
 const available=isKling?ready.klingEnabled:ready.wanEnabled;
 const configured=isKling?ready.klingConfigured:ready.wanConfigured;
 const estimate=(!isKling&&ref)?Math.round(ref.duration*(model==="wan-motion"?12:18)):null;
 const identityReady=Boolean(portrait?.identitySha256);
 const valid=Boolean(identityReady&&portrait&&(isKling?/\.(png|jpe?g)$/.test(portrait.path)&&prompt.trim().length>=12:ref));
 function saveJob(j:Job){persist(j);setJob(j)}
 function changeModel(m:Model){setModel(m);setShotIntent(m==="wan-motion"?"MOTION_TRANSFER":m==="wan-animate"?"CHARACTER_REPLACE":"CINEMATIC_ACTION");setPaid(false);setRights(false);}
 async function start(){
  if(lock.current||job||!loaded||!available||!valid||!rights||!paid)return;
  lock.current=true;setBusy(true);setError("");setUrl("");setAck(false);
  const requestId="hh_kling_"+crypto.randomUUID().replaceAll("-","");
  const j:Job={model,requestId,state:"submitting"};
  // Preserve the request before crossing the network; reload never resubmits.
  saveJob(j);setPaid(false);
  try{
   const r=await runOwnerQuickVideoAction({model,shotIntent,coach,reference,prompt,requestId,rightsApproved:true,paidApproved:true,estimateCents:estimate});
   if(r.ok&&r.result){saveJob({...j,id:r.result.id,state:r.result.state});polls.current=0;setPoll(isPending(r.result.state));}
   else {setError(r.error||"provider_uncertain");saveJob({...j,state:r.mayHaveSubmitted?"unknown":"not_submitted"});}
  }catch{setError("provider_uncertain");saveJob({...j,state:"unknown"});}
  finally{lock.current=false;setBusy(false);}
 }
 async function check(){
  if(!job||lock.current)return;
  const id=recoverId.trim()||job.id||(job.model==="kling-turbo"?job.requestId:"");
  if(!/^[a-zA-Z0-9_-]{8,128}$/.test(id)){setError("provider_uncertain");return;}
  lock.current=true;setBusy(true);setError("");
  try{
   const r=await readOwnerQuickVideoAction({model:job.model,id,external:!recoverId.trim()&&!job.id&&job.model==="kling-turbo"});
   if(r.ok&&r.result){
    const result=r.result;
    saveJob({...job,id:result.state==="not_found"?job.id:result.id,state:result.state});
    setRecoverId("");
    setUrl(result.videoUrl||"");if(result.downloadUnavailable)setError("download_unavailable");
    if(!isPending(result.state))setPoll(false);
   }else{setError(r.error||"provider_unavailable");setPoll(false);}
  }catch{setError("provider_unavailable");setPoll(false);}
  finally{lock.current=false;setBusy(false);}
 }
 useEffect(()=>{
  if(!poll||busy||!job?.id||!isPending(job.state)||polls.current>=40)return;
  const timer=window.setTimeout(()=>{polls.current++;void check();},15000);
  return ()=>window.clearTimeout(timer);
 // Only readbacks while this explicit job is open; never a paid re-submit.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[poll,busy,job?.id,job?.state]);
 function reset(){if(busy||(!terminal(job?.state||"")&&!ack))return;persist(null);setJob(null);setUrl("");setError("");setRecoverId("");setPoll(false);setPaid(false);setRights(false);setAck(false);}
 const statusLabels={
  ru:{PENDING:"В очереди",RUNNING:"Генерируется",SUCCEEDED:"Готово",FAILED:"Ошибка",CANCELED:"Отменено",submitted:"В очереди",processing:"Генерируется",succeeded:"Готово",failed:"Ошибка",canceled:"Отменено",unknown:"Не подтверждено",UNKNOWN:"Неизвестно",not_found:"Не найдено",not_submitted:"Не отправлено",submitting:"Отправка"},
  en:{PENDING:"Queued",RUNNING:"Generating",SUCCEEDED:"Ready",FAILED:"Failed",CANCELED:"Canceled",submitted:"Queued",processing:"Generating",succeeded:"Ready",failed:"Failed",canceled:"Canceled",unknown:"Unconfirmed",UNKNOWN:"Unknown",not_found:"Not found",not_submitted:"Not submitted",submitting:"Submitting"},
  es:{PENDING:"En cola",RUNNING:"Generando",SUCCEEDED:"Listo",FAILED:"Error",CANCELED:"Cancelado",submitted:"En cola",processing:"Generando",succeeded:"Listo",failed:"Error",canceled:"Cancelado",unknown:"Sin confirmar",UNKNOWN:"Desconocido",not_found:"No encontrado",not_submitted:"No enviado",submitting:"Enviando"}
 }[locale] as Record<string,string>;
 const localErrors={
  ru:{validation:"Проверьте портрет, референс и описание.",source_unavailable:"Проверенный исходник пока недоступен в LIVE.",quote_changed:"Цена изменилась. Проверьте расчёт заново.",unauthorized:"Войдите как владелец.",approval:"Подтвердите права и стоимость."},
  en:{validation:"Check portrait, reference and prompt.",source_unavailable:"Verified source is not available in LIVE yet.",quote_changed:"Estimate changed. Review the price again.",unauthorized:"Sign in as owner.",approval:"Confirm rights and price."},
  es:{validation:"Revise el retrato, la referencia y la descripción.",source_unavailable:"La fuente verificada aún no está disponible en LIVE.",quote_changed:"Cambió la estimación. Revise el precio.",unauthorized:"Inicie sesión como propietario.",approval:"Confirme los derechos y el precio."}
 }[locale] as Record<string,string>;
 const providerUrl=(job?.model||model)==="kling-turbo"?"https://klingai.com/":"https://modelstudio.console.alibabacloud.com/";
 return <section id="coach-quick-video" className="site-video-review-entry" aria-label={t.title} style={{display:"grid",gap:12,overflowWrap:"anywhere"}}>
  <div><strong>{t.title}</strong><p>{t.limit}</p></div>
  <fieldset disabled={!loaded||busy||Boolean(job)} style={{display:"grid",gap:10,minWidth:0,border:0,padding:0}}>
   <label>{t.mode}<select value={model} onChange={e=>changeModel(e.target.value as Model)} style={{width:"100%"}}>
    <option value="wan-motion">Wan Motion — {t.motion}</option><option value="wan-animate">Wan 2.2 Animate — {t.animate}</option><option value="kling-turbo">Kling 2.5 Turbo — {t.kling}</option>
   </select></label>
   <label>{locale==="ru"?"Задача сцены":locale==="es"?"Intención de escena":"Scene intent"}<select value={shotIntent} onChange={e=>{setShotIntent(e.target.value as Intent);setPaid(false);setRights(false)}} style={{width:"100%"}}>
    {isKling?<><option value="CINEMATIC_ACTION">{locale==="ru"?"Действие":locale==="es"?"Acción":"Cinematic action"}</option><option value="CINEMATIC_REACTION">{locale==="ru"?"Реакция":locale==="es"?"Reacción":"Cinematic reaction"}</option><option value="CAMERA_MOTION">{locale==="ru"?"Движение камеры":locale==="es"?"Movimiento de cámara":"Camera motion"}</option></>:<option value={model==="wan-motion"?"MOTION_TRANSFER":"CHARACTER_REPLACE"}>{model==="wan-motion"?t.motion:t.animate}</option>}
   </select></label>
   <label>{t.coach}<select value={coach} onChange={e=>{setCoach(e.target.value);setPaid(false);setRights(false)}} style={{width:"100%"}}>{catalog.portraits.map(p=><option key={p.id} value={p.id}>{p.id}</option>)}</select></label>
   {portrait?<Image src={portrait.path} alt={coach} width={100} height={140} unoptimized style={{objectFit:"contain",maxWidth:"100%",height:"auto"}}/>:<p>{t.empty}</p>}
   {portrait&&!identityReady&&<p role="status">{locale==="ru"?"VID-001: исходный эталон лица не подтверждён; платный запуск заблокирован.":locale==="es"?"VID-001: identidad original sin verificar; generación bloqueada.":"VID-001: original identity not verified; paid render blocked."}</p>}
   {isKling?<label>{t.prompt}<textarea value={prompt} maxLength={2500} rows={3} onChange={e=>{setPrompt(e.target.value);setPaid(false)}} style={{width:"100%"}}/></label>:<label>{t.reference}<select value={reference} onChange={e=>{setReference(e.target.value);setPaid(false);setRights(false)}} style={{width:"100%"}}>{catalog.references.map(r=><option key={r.id} value={r.id}>{r.id} · {r.duration.toFixed(2)} s</option>)}</select></label>}
   <p><strong>{t.estimate}: {estimate===null?t.tariff:"~$"+(estimate/100).toFixed(2)+" USD"}</strong><br/>{t.planning}</p>
   <p role="status">{!configured?t.missing:available?t.ready:t.disabled}</p>
   <label><input type="checkbox" checked={rights} onChange={e=>setRights(e.target.checked)}/> {t.rights}</label>
   <label><input type="checkbox" checked={paid} onChange={e=>setPaid(e.target.checked)}/> {t.paid}</label>
   <button type="button" disabled={!available||!valid||!paid||!rights} onClick={()=>void start()}>{t.generate}</button>
  </fieldset>
  {job&&<div style={{display:"grid",gap:8}}>
   <strong role="status">{t.status}: {statusLabels[job.state]||statusLabels.UNKNOWN}</strong>
   <small>{job.id||job.requestId}</small>
   {isPending(job.state)&&<p>{t.pending}</p>}
   {!job.id&&job.state!=="not_submitted"&&<label>{t.manual}<input value={recoverId} maxLength={128} onChange={e=>setRecoverId(e.target.value)} style={{width:"100%"}}/></label>}
   {job.state!=="not_submitted"&&<button type="button" disabled={busy||(!job.id&&job.model!=="kling-turbo"&&!recoverId.trim())} onClick={()=>{polls.current=0;setPoll(true);void check()}}>{t.check}</button>}
   {url&&<><a href={url} target="_blank" rel="noopener noreferrer">{t.open}</a><p>{t.save}</p></>}
   {!terminal(job.state)&&<label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> {t.ack}</label>}
   <button type="button" disabled={busy||(!terminal(job.state)&&!ack)} onClick={reset}>{t.new}</button>
  </div>}
  {error&&<p role="alert">{error==="download_unavailable"?t.unavailable:error==="limit_or_duplicate"||error==="limit_unavailable"?t.limit:error==="provider_uncertain"||error==="provider_unavailable"?t.unknown:error==="disabled"?t.disabled:(localErrors[error]||t.unknown)}</p>}
  <a href={providerUrl} target="_blank" rel="noopener noreferrer">{t.fallback}</a>
 </section>;
}
