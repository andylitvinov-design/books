'use strict';
// Reuse the existing HttpOnly owner session; never store credentials in JS.
function createOwnerSession(fetcher){
 let pending=null;
 async function refresh(){
  if(pending)return pending;
  pending=(async()=>{
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),20000);
   try{
    const r=await fetcher('/api/commander-session',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:ctrl.signal});
    const j=await r.json().catch(()=>({}));
    if(r.ok&&j.authenticated===true&&j.owner===true)return j;
    throw Object.assign(Error(j.error||'OWNER_CHECK_UNAVAILABLE'),{status:r.status});
   }finally{clearTimeout(timer)}
  })();
  try{return await pending}finally{pending=null}
 }
 async function read(send){
  const r=await send();
  if(r.status!==401)return r;
  await refresh();
  return send();
 }
 return {refresh,read};
}
if(typeof module==='object'&&module.exports)module.exports={createOwnerSession};
(function(){
 if(typeof document==='undefined')return;
 const root=document.getElementById('hh-codex-pr-control');
 if(!root||root.dataset.mounted)return;root.dataset.mounted='1';
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const btn=(label,cls)=>{const n=el('button',cls,label);n.type='button';return n};
 const row=el('div','hh-cpc-row'),label=el('div','hh-cpc-label');
 label.append(el('strong','','Доводить PR через Codex'),el('small','','GPT-6.2 Sol · Light'));
 const sw=btn('…','hh-cpc-switch');sw.setAttribute('role','switch');sw.setAttribute('aria-label','Доводить PR через Codex');sw.setAttribute('aria-checked','false');sw.disabled=true;
 const details=btn('Детали','hh-cpc-details');details.setAttribute('aria-expanded','false');details.setAttribute('aria-controls','hh-cpc-history');
 row.append(label,sw,details);const status=el('p','hh-cpc-status','Проверяем настройку…');status.setAttribute('aria-live','polite');
 const panel=el('section','hh-cpc-history');panel.id='hh-cpc-history';panel.hidden=true;
 const bar=el('div','hh-cpc-row');bar.append(el('strong','','PR в обработке Codex'));const reload=btn('Обновить','hh-cpc-details');bar.append(reload);
 const list=el('div','hh-cpc-list');panel.append(bar,list);root.replaceChildren(row,status,panel);
 let state=null,busy=false,seq=0;
 const ownerSession=window.HHCommanderOwnerSession||createOwnerSession(fetch.bind(window));
 async function request(action,body){
  async function send(){
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
   try{return await fetch('/api/commander-codex?action='+action,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:ctrl.signal,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})}
   finally{clearTimeout(timeout)}
  }
  // Renew before a write; never replay a mutation after an ambiguous response.
  if(body)await ownerSession.refresh();
  const r=body?await send():await ownerSession.read(send);
  const j=await r.json();
  if(!r.ok&&r.status!==409)throw Object.assign(Error(j.error||'UNAVAILABLE'),{status:r.status});
  if(j.schema!=='HH_CODEX_PR_CONTROL_V1'||typeof j.enabled!=='boolean'||!Number.isSafeInteger(j.revision))throw Error('INVALID_RESPONSE');return j;
 }
 function paint(j){
  state=j;sw.disabled=busy||j.canWrite!==true;sw.textContent=j.enabled?'ВКЛ':'ВЫКЛ';sw.setAttribute('aria-checked',String(j.enabled));
  status.textContent=j.conflict?'Настройка изменилась в другом окне. Проверьте актуальное состояние.':j.enabled?'Разрешено. Запуск и подключение Cloud подтверждаются отдельно.':'Обработка Codex запрещена; история сохраняется. Остановка запущенных задач проверяется отдельно.';
 }
 function fail(e){state=null;sw.disabled=true;sw.textContent='—';sw.setAttribute('aria-checked','false');if(e.status===401&&['OWNER_SESSION_REQUIRED','OWNER_SESSION_EXPIRED'].includes(e.message)){status.textContent='Сессия завершена. ';const link=el('a','','Восстановить существующий вход');link.href='/commander-auth.html?next='+encodeURIComponent(location.pathname);status.append(link)}else if(e.status===403){status.textContent='Права владельца не подтверждены.'}else{status.textContent='Не удалось проверить настройку. Повторите обновление.'}}
 const date=x=>{const t=Date.parse(x);return Number.isFinite(t)?t:null};
 const fmt=x=>new Date(x).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 const stage={STARTED:'Взят в работу',RUNNING:'Доработка',PATCH_PUBLISHED:'Патч опубликован',CI:'Проверки CI',MERGE_READY:'Готов к merge',MERGED:'Смержен',CANCEL_PENDING:'Остановка не подтверждена',CANCELLED:'Остановлен',FAILED:'Ошибка',BLOCKED:'Блокировка'};
 function renderHistory(j){
  list.replaceChildren();
  if(!Array.isArray(j.history))return list.append(el('p','','История недоступна.'));
  if(!j.history.length)return list.append(el('p','','Нет подтверждённых запусков Codex Cloud. Обычные merge и заявки без запуска не учитываются.'));
  const seen=new Set();
  for(const x of j.history){
   if(!Number.isSafeInteger(x.prNumber)||x.prNumber<1||seen.has(x.runId))continue;seen.add(x.runId);
   const start=date(x.startedAt),end=date(x.mergedAt),observed=date(j.observedAt);
   if(start===null)continue;
   const confirmed=x.stage==='MERGED'&&end!==null&&end>=start&&/^[0-9a-f]{40}$/.test(x.mergeSha||'');
   const item=el('article','hh-cpc-item'),top=el('div','hh-cpc-row'),a=el('a','','#'+x.prNumber);a.href='https://github.com/andylitvinov-design/books/pull/'+x.prNumber;a.target='_blank';a.rel='noopener noreferrer';
   const duration=confirmed?((end-start)/60000).toFixed(1)+' мин до merge':'—';
   top.append(a,el('strong','hh-cpc-duration',duration));
   const s=x.stage==='MERGED'&&!confirmed?'Merge не подтверждён':stage[x.stage]||'Стадия не подтверждена';
   item.append(top,el('p','',s),el('small','','Начало: '+fmt(start)+(confirmed?' · Merge: '+fmt(end):'')+' · Обновлено: '+(date(x.updatedAt)!==null?fmt(date(x.updatedAt)):'—')));
   if(!confirmed&&observed!==null&&observed>=start&&['STARTED','RUNNING','CI','PATCH_PUBLISHED','MERGE_READY','CANCEL_PENDING'].includes(x.stage))item.append(el('small','','С начала: '+Math.floor((observed-start)/60000)+' мин'));
   if(x.taskId)item.append(el('small','hh-cpc-task','Cloud task: '+String(x.taskId).slice(0,256)));
   list.append(item);
  }
  if(!list.children.length)list.append(el('p','','Нет валидных записей.'));
  if(j.history.length>=j.historyLimit)list.append(el('small','','Показаны последние '+j.historyLimit+' запусков.'));
 }
 async function refresh(history){
  if(busy)return;const id=++seq;
  if(history)list.textContent='Загрузка истории…';
  try{const j=await request(history?'pr-history':'pr-control');if(id!==seq)return;paint(j);if(history)renderHistory(j)}
  catch(e){if(id!==seq)return;fail(e);if(history)list.textContent='История не подтверждена. Нажмите «Обновить».'}
 }
 sw.addEventListener('click',async()=>{
  if(busy||!state||!state.canWrite)return;const before=state;busy=true;++seq;sw.disabled=true;status.textContent='Сохраняем…';
  try{const j=await request('pr-control',{enabled:!before.enabled,revision:before.revision});busy=false;paint(j)}
  catch(e){busy=false;fail(e)}
  if(!panel.hidden)refresh(true);else if(!state)refresh(false);
 });
 details.addEventListener('click',()=>{panel.hidden=!panel.hidden;details.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)refresh(true)});
 reload.addEventListener('click',()=>refresh(true));
 window.addEventListener('focus',()=>refresh(!panel.hidden));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(!panel.hidden)});
 refresh(false);
})();
