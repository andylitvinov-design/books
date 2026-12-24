'use strict';
const {tokenFromRequest,isOriginAllowed,StoreError}=require('./commander-private-store');
async function codexPRControl(req,args){
 const token=tokenFromRequest(req);
 if(!token)throw new StoreError(401,'OWNER_SESSION_REQUIRED');
 if(req.method==='POST'&&!isOriginAllowed(req))throw new StoreError(403,'CROSS_ORIGIN_DENIED');
 if(String(req.headers?.host||'').toLowerCase()!=='holistic-house-agents-director.vercel.app')throw new StoreError(403,'ORIGIN_DENIED');
 const url=process.env.HH_PM_SUPABASE_URL,key=process.env.HH_PM_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='https://shervdixkaxurnaecioe.supabase.co'||!/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(key||''))throw new StoreError(503,'PRIVATE_STORE_NOT_CONFIGURED');
 const c=new AbortController(),t=setTimeout(()=>c.abort(),9500);
 try{
  const r=await fetch(url+'/rest/v1/rpc/commander_codex_pr_control_v1',{method:'POST',cache:'no-store',redirect:'error',signal:c.signal,headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(args)});
  if(!r.ok)throw new StoreError(r.status===401||r.status===403?r.status:503,'CODEX_CONTROL_UNAVAILABLE');
  const j=await r.json();
  if(j?.schema!=='HH_CODEX_PR_CONTROL_V1'||typeof j.enabled!=='boolean'||!Number.isSafeInteger(j.revision)||!Array.isArray(j.history))throw new StoreError(503,'CODEX_CONTROL_INVALID_RESPONSE');
  return j;
 }catch(e){if(e instanceof StoreError)throw e;throw new StoreError(503,'CODEX_CONTROL_UNAVAILABLE')}
 finally{clearTimeout(t)}
}
function controlArgs(method,action,body){
 if(method==='GET'&&(action==='pr-control'||action==='pr-history'))return {p_history:action==='pr-history'};
 if(method==='POST'&&action==='pr-control'){
  if(typeof body==='string'){try{body=JSON.parse(body)}catch{throw new StoreError(400,'INVALID_CONTROL_REQUEST')}}
  if(typeof body?.enabled!=='boolean'||!Number.isSafeInteger(body?.revision)||body.revision<0)throw new StoreError(400,'INVALID_CONTROL_REQUEST');
  return {p_enabled:body.enabled,p_revision:body.revision,p_history:false};
 }
 throw new StoreError(405,'METHOD_NOT_ALLOWED');
}
module.exports={codexPRControl,controlArgs};
