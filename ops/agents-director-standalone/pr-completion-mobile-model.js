/* PR→LIVE compact task module. Pure owner-only presentation contract. */
(function(root,factory){
  const result=factory();
  if(typeof module==='object'&&module.exports)module.exports=result;
  if(root)root.HHPRCompletionMobileModel=result;
})(typeof window!=='undefined'?window:null,function(){
  'use strict';
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const SHA=/^[0-9a-f]{40}$/i;
  const PR=/^[1-9][0-9]{0,7}$/;
  const active=new Set(['QUEUED','LEASED','WATCHING']);
  const statuses={
    QUEUED:['В очереди','wait'],
    LEASED:['Watchdog проверяет','work'],
    WATCHING:['В работе','work'],
    BLOCKED:['Блокировано','bad'],
    MERGED:['MERGED','good'],
    CLOSED_UNMERGED:['Закрыт без Merge','bad']
  };
  const reasons={
    REQUEST_ACCEPTED_NOT_DISPATCHED:'Заявка ожидает первого захвата Watchdog',
    AWAIT_EXISTING_CORE_AND_AUTO_MERGE:'Ожидаем обязательный Core CI и защищённый Merge',
    MERGE_CONFLICT_REQUIRES_SEMANTIC_REPAIR:'Конфликт слияния: требуется безопасное разрешение',
    MERGE_CONFLICT_RESOLVED_WATCH_ONLY:'Конфликт устранён; наблюдаем без повторной записи кода',
    OWNER_DISPATCH_ACCEPTED_NOT_MODEL_OR_COMMIT:'Передача принята; запуск AI и коммит пока не подтверждены',
    OWNER_REPAIR_DIRECT_WORKER_BUSY:'Исполнитель занят, ожидаем доступное место',
    OWNER_REPAIR_DIRECT_CORE_PRIORITY_PENDING:'Ожидаем освобождения слота Core CI',
    EXISTING_HOLD_NO_OVERRIDE:'Ручная блокировка — её нельзя обходить',
    GITHUB_MERGE_VERIFIED:'GitHub Merge подтверждён; Production LIVE проверяется отдельно',
    GITHUB_CLOSED_NO_MERGE:'PR закрыт без слияния'
  };
  function prNumber(value){
    if(typeof value==='number')return Number.isSafeInteger(value)&&value>0&&value<=99999999?value:null;
    if(typeof value!=='string'||!PR.test(value.trim()))return null;
    const n=Number(value.trim());return Number.isSafeInteger(n)?n:null;
  }
  function safeRow(row){
    if(!row||typeof row!=='object'||Array.isArray(row)||prNumber(row.prNumber)===null||
      !Object.prototype.hasOwnProperty.call(statuses,row.status))return null;
    const sha=SHA.test(row.headSha||'')?row.headSha.toLowerCase():null;
    const mergeSha=SHA.test(row.mergeSha||'')?row.mergeSha.toLowerCase():null;
    const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?x:null;
    return {prNumber:prNumber(row.prNumber),status:row.status,
      reasonCode:typeof row.reasonCode==='string'&&/^[A-Z0-9_]{3,90}$/.test(row.reasonCode)?row.reasonCode:null,
      headSha:sha,mergeSha,statusUpdatedAt:date(row.updatedAt??row.statusUpdatedAt),createdAt:date(row.createdAt),
      firstAttemptAt:date(row.firstAttemptAt),lastCheckedAt:date(row.lastCheckedAt),
      checkedCount:Number.isSafeInteger(row.checkedCount)&&row.checkedCount>=0?row.checkedCount:0,
      dispatchAccepted:row.dispatchAccepted===true,workerStarted:row.workerStarted===true,requestId:UUID.test(row.requestId||'')?row.requestId:null};
  }
  function rowsFromStatus(payload){
    if(!payload||payload.schema!=='HH_COMMANDER_PR_COMPLETION_V1'||
      payload.ownerOnly!==true||!Array.isArray(payload.items))return null;
    const seen=new Set(),rows=[];
    for(const record of payload.items.slice(0,20)){
      const row=safeRow(record);
      if(row&&!seen.has(row.prNumber)){seen.add(row.prNumber);rows.push(row);}
    }
    return rows;
  }
  function matchingCI(events,head){
    if(!SHA.test(head||'')||!Array.isArray(events))return null;
    // This feed has terminal CI receipts, not proof of an active runner.
    // Choose the latest result per workflow; a newer unrelated PASS must not
    // hide a required Core failure or an unresolved specialist failure.
    const candidates=events.filter(e=>e&&e.headSha===head&&Number.isSafeInteger(e.runId)&&e.runId>0&&
       Number.isFinite(Date.parse(e.recordedAt||''))&&
       ['failure','success','timed_out','startup_failure'].includes(e.conclusion));
    candidates.sort((a,b)=>Date.parse(b.recordedAt)-Date.parse(a.recordedAt));
    const latest=new Map();
    for(const e of candidates){
      const key=typeof e.workflowName==='string'&&e.workflowName?e.workflowName:'run:'+e.runId;
      if(!latest.has(key))latest.set(key,e);
    }
    const core=latest.get('HH PR core release gate');
    const failed=[...latest.values()].find(e=>e.conclusion!=='success'&&
      (!core||core.conclusion!=='success'||Date.parse(e.recordedAt)>=Date.parse(core.recordedAt)));
    return failed||core||candidates[0]||null;
  }
  function safeHistoricalLiveProof(row,data){
    const item=safeRow(row),e=data?.live_evidence,j=data?.journey;
    if(!item||item.status!=='MERGED'||!item.mergeSha||
       data?.stale===true||j?.live_receipt_found!==true||
       j?.live_proof_status!=='VERIFIED_HISTORICAL'||!e||
       String(e.merge_sha||'').toLowerCase()!==item.mergeSha||
       !/^dpl_[A-Za-z0-9]{8,64}$/.test(e.deployment_id||'')||
       !/^https:\/\/github\.com\/andylitvinov-design\/books\/pull\/\d+#issuecomment-\d+$/.test(e.receipt_url||'')||
       !e.receipt_url.includes('/pull/'+item.prNumber+'#issuecomment-')||
       !Number.isFinite(Date.parse(e.live_at||'')))return null;
    return {status:'VERIFIED_HISTORICAL',at:e.live_at,receiptUrl:e.receipt_url,
      deploymentId:e.deployment_id};
  }
  function present(row,events=[],historicalLive=null){
    const item=safeRow(row);
    if(!item)return null;
    const label=statuses[item.status];
    const latestCI=matchingCI(events,item.headSha);
    const failedCI=!!latestCI&&latestCI.conclusion!=='success';
    const coreGreen=latestCI?.conclusion==='success'&&latestCI?.workflowName==='HH PR core release gate';
    const merged=item.status==='MERGED'&&!!item.mergeSha;
    const live=merged&&safeHistoricalLiveProof(item,historicalLive);
    const watchdog=!!item.firstAttemptAt||item.checkedCount>0;
    const ci=coreGreen?'done':failedCI?'error':'waiting';
    const workerText=item.workerStarted?
      'Сервер подтвердил запуск Worker для заявки; Codex и коммит не доказаны':
      item.dispatchAccepted?'Передача принята; запуск и коммит не подтверждены':
      'Запуск пока не подтверждён';
    const current=item.status==='MERGED'?
      (live?'LIVE подтверждён историческим GitHub-свидетельством':
        'GitHub Merge подтверждён. LIVE проверяется отдельно'):
      item.status==='CLOSED_UNMERGED'?'PR закрыт без Merge':
      item.status==='BLOCKED'?'Остановка: '+(reasons[item.reasonCode]||item.reasonCode||'причина не определена'):
      item.reasonCode==='OWNER_DISPATCH_ACCEPTED_NOT_MODEL_OR_COMMIT'?
        'Передача Repair Worker — подтверждения коммита пока нет':
      item.reasonCode==='MERGE_CONFLICT_RESOLVED_WATCH_ONLY'?
        'Конфликт устранён, идёт повторная проверка':
      failedCI?'Ошибка CI: '+(latestCI.category||latestCI.conclusion):
      coreGreen?'Core CI подтверждён; ожидаем защищённый Merge':
      item.reasonCode==='BASE_ADVANCED'||item.reasonCode==='CI_POLICY_FALSE_BASE_BLOCK'?
        'BASE изменился; нужна проверка совместимости, не автоматический sync':
      item.status==='LEASED'?'Watchdog получил задачу':
      item.status==='QUEUED'?'Ожидаем Watchdog':'Ожидаем подтверждения CI текущего HEAD';
    return {item,title:label[0],tone:label[1],current,
      detail:reasons[item.reasonCode]||item.reasonCode||'Нет зарегистрированной причины',
      ciEvent:latestCI,workerText,
      stages:[
        {id:'request',label:'Заявка',state:'done'},
        {id:'watchdog',label:'Watchdog',state:watchdog?'done':'waiting'},
        {id:'ci',label:'CI',state:ci},
        {id:'merge',label:'Merge',state:merged?'done':'waiting'},
        {id:'live',label:'LIVE',state:live?'done':'waiting'}
      ],
      hasLiveProof:!!live,liveProof:live, // Separate signed readback, never inferred from Merge.
      terminal:['MERGED','CLOSED_UNMERGED','BLOCKED'].includes(item.status)};
  }
  function shortSHA(s){return SHA.test(s||'')?s.slice(0,12):'не подтверждён';}
  function time(s){if(!s||!Number.isFinite(Date.parse(s)))return 'нет данных';
    return new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'America/Toronto'}).format(new Date(s));
  }
  function needsAutoRefresh(rows){return Array.isArray(rows)&&rows.some(r=>active.has(r.status));}

  function safeCodexControl(v){
    if(!v||v.schema!=='HH_CODEX_PR_CONTROL_V1'||typeof v.enabled!=='boolean'||
       typeof v.canWrite!=='boolean'||!Number.isSafeInteger(v.revision)||v.revision<0||
       v.revision===0&&(v.enabled||v.updatedAt!==null)||
       v.revision>0&&(typeof v.updatedAt!=='string'||!Number.isFinite(Date.parse(v.updatedAt))))return null;
    return {enabled:v.enabled,revision:v.revision,canWrite:v.canWrite,updatedAt:v.updatedAt};
  }
  const codexStages={ASSIGNED:'Назначен · запуск не подтверждён',STARTED:'Codex работает',PATCHED:'Изменения подготовлены',CI:'Проверки CI',MERGED:'Merge',BLOCKED:'Заблокирован',CANCELLED:'Остановлен'};
  function safeCodexDetails(v){
    if(!v||v.coverage!=='LATEST_REGISTRY_PAGE_MAX_20'||v.source!=='DISPATCHER_RECEIPTS_AND_GITHUB_MERGE_READBACK'||!Array.isArray(v.items))return null;
    const items=[],seen=new Set();
    for(const e of v.items.slice(0,10)){
      const n=prNumber(e?.prNumber);
      if(!n||seen.has(n)||!Object.prototype.hasOwnProperty.call(codexStages,e.stage)||
       !SHA.test(e.headSha||'')||!/^[a-f0-9]{64}$/.test(e.taskRefHash||'')||
       !Number.isFinite(Date.parse(e.updatedAt||''))||
       !/^https:\/\/github\.com\/andylitvinov-design\/books\/issues\/1419#issuecomment-[1-9]\d*$/.test(e.receiptUrl||''))continue;
      const started=typeof e.startedAt==='string'&&Number.isFinite(Date.parse(e.startedAt))?Date.parse(e.startedAt):null;
      const merged=typeof e.mergedAt==='string'&&Number.isFinite(Date.parse(e.mergedAt))?Date.parse(e.mergedAt):null;
      if(['STARTED','PATCHED','CI','MERGED'].includes(e.stage)&&started===null)continue;
      const verified=e.stage==='MERGED'&&e.mergeVerified===true&&SHA.test(e.mergeSha||'')&&started!==null&&merged!==null&&merged>=started;
      seen.add(n);items.push({prNumber:n,stage:e.stage,label:e.stage==='MERGED'&&!verified?'Merge ожидает подтверждения':codexStages[e.stage],
       startedAt:started===null?null:e.startedAt,updatedAt:e.updatedAt,mergeVerified:verified,
       mergeMinutes:verified?Math.round((merged-started)/6000)/10:null,receiptUrl:e.receiptUrl});
    }
    return {items,coverage:v.coverage};
  }
  return {prNumber,safeRow,rowsFromStatus,matchingCI,present,safeHistoricalLiveProof,safeCodexControl,safeCodexDetails,
    shortSHA,time,needsAutoRefresh,UUID,SHA};
});
