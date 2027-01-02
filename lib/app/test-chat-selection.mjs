// Uses the account's existing saved test battery, not a new curriculum.
// No test starts or server writes until an explicit chat command.
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const DEFINITION=/^[\w.-]{1,150}$/u;
const VERSION=/^v[0-9][a-z0-9._-]{0,39}$/i;
const locales=['ru','en','es'];

export function verifiedTestChatSelection(snapshot,{accountId,locale,now=Date.now(),lookup}={}){
 if(!UUID.test(accountId||'')||!locales.includes(locale)||typeof lookup!=='function'||
    snapshot?.account?.id!==accountId||snapshot.account.onboardingState!=='active'||!Number.isSafeInteger(now))return null;
 const p=snapshot.activeTestPlan;
 if(!p||!UUID.test(p.id||'')||p.status!=='active'||!Number.isSafeInteger(p.revision)||p.revision<0||
    !Array.isArray(p.definitionIds)||p.definitionIds.length<1||p.definitionIds.length>100||
    !Number.isSafeInteger(p.currentIndex)||p.currentIndex<0||p.currentIndex>=p.definitionIds.length||
    (p.expiresAt!==null&&(!Number.isFinite(Date.parse(p.expiresAt))||Date.parse(p.expiresAt)<=now)))return null;
 const id=p.definitionIds[p.currentIndex];
 if(typeof id!=='string'||!UUID.test(id)||p.definitionIds.lastIndexOf(id)!==p.currentIndex||
    p.definitionIds.indexOf(id)!==p.currentIndex)return null;
 let item;
 try{item=lookup(id,locale);}catch{return null;}
 if(item?.id!==id||!DEFINITION.test(item.key||'')||typeof item.version!=='string'||!VERSION.test(item.version)||
    !locales.includes(item.instrumentLocale)||typeof item.title!=='string'||!item.title.trim()||
    item.title.length>200||item.selectable!==true)return null;
 return Object.freeze({accountId,locale,planId:p.id,revision:p.revision,index:p.currentIndex,
  definitionId:id,definitionKey:item.key,definitionVersion:item.version,instrumentLocale:item.instrumentLocale,title:item.title.trim()});
}

export function matchesVerifiedTestChatSelection(preview,current){
 const keys=['accountId','locale','planId','revision','index','definitionId','definitionKey','definitionVersion','instrumentLocale'];
 return Boolean(preview&&current&&keys.every(k=>preview[k]!==undefined&&preview[k]===current[k]));
}

// Selection and run creation share the account write lock. Recheck against
// the stored plan, not browser-provided display data or type-only validation.
export function currentStoredTestChatStep(row,expected,definitionId,now=Date.now()){
 const expiresAt=row?.expires_at instanceof Date?row.expires_at.getTime():Date.parse(row?.expires_at);
 return Boolean(row?.id===expected?.id&&row.status==='active'&&row.revision===expected.revision&&
  Number.isSafeInteger(expected.revision)&&expected.revision>=0&&
  Number.isSafeInteger(expected.index)&&expected.index>=0&&expected.index<100&&row.current_index===expected.index&&
  (row.expires_at===null||(Number.isFinite(expiresAt)&&expiresAt>now))&&
  typeof definitionId==='string'&&UUID.test(definitionId)&&
  Array.isArray(row.definition_ids)&&row.definition_ids.length<=100&&
  row.definition_ids[expected.index]===definitionId&&
  row.definition_ids.indexOf(definitionId)===expected.index&&row.definition_ids.lastIndexOf(definitionId)===expected.index);
}

export async function launchVerifiedTestChat({
 selection,accountId,locale,confirmed,signal,request,newOperationId
}){
 if(confirmed!==true||signal?.aborted||!selection||selection.accountId!==accountId||
    selection.locale!==locale||!locales.includes(locale)||!UUID.test(accountId||'')||
    !UUID.test(selection.planId||'')||!Number.isSafeInteger(selection.revision)||
    selection.revision<0||!Number.isSafeInteger(selection.index)||selection.index<0||selection.index>=100||!DEFINITION.test(selection.definitionKey||'')||
    typeof selection.definitionId!=='string'||!UUID.test(selection.definitionId)||
    typeof selection.definitionVersion!=='string'||!VERSION.test(selection.definitionVersion)||
    !locales.includes(selection.instrumentLocale)||typeof request!=='function'||typeof newOperationId!=='function')return null;
 const operationId=newOperationId();
 if(!UUID.test(operationId||'')||signal?.aborted)return null;
 const run=await request('runs',{
  definitionKey:selection.definitionKey,definitionVersion:selection.definitionVersion,instrumentLocale:selection.instrumentLocale,
  operationId,testChatPlan:{id:selection.planId,revision:selection.revision,index:selection.index}
 },'POST',{accountId,signal});
 if(signal?.aborted||run?.accountId!==accountId||run.definitionId!==selection.definitionId||
    run.definitionKey!==selection.definitionKey||run.definitionVersion!==selection.definitionVersion||
    run.instrumentLocale!==selection.instrumentLocale||!UUID.test(run.id||'')||!['draft','in_progress'].includes(run.status))return null;
 return '/'+locale+'/app/runs/'+encodeURIComponent(run.id)+'?mode=quick&plan='+encodeURIComponent(selection.planId);
}
