'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),
 fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const M=require('../pr-completion-mobile-model.js');
const API=require('../api/commander-pr-completion.js').__test;
const SHA='a'.repeat(40),MSHA='b'.repeat(40),ID='123e4567-e89b-42d3-a456-426614174000';
const item={requestId:ID,prNumber:4940,status:'WATCHING',
 headSha:SHA,reasonCode:'AWAIT_EXISTING_CORE_AND_AUTO_MERGE',
 firstAttemptAt:'2026-11-22T14:20:00Z',lastCheckedAt:'2026-11-22T14:25:00Z',
 createdAt:'2026-11-22T14:19:00Z',checkedCount:3,
 dispatchAccepted:false};
test('PR input strictly accepts digits and never infers a URL/command',()=>{
 assert.equal(M.prNumber('4940'),4940);
 assert.equal(M.prNumber('00004940'),null);
 assert.equal(M.prNumber(' 4940 '),4940);
 for(const v of ['#4940','PR 4940','0','999999999','',null,undefined,-1,5.5,'12;42'])
  assert.equal(M.prNumber(v),null,String(v));
 assert.equal(M.prNumber(99999999),99999999);
});
test('only authenticated owner queue schema supplies tracked rows, deduplicated by PR',()=>{
 const r=M.rowsFromStatus({schema:API.SCHEMA,ownerOnly:true,items:[item,item,
  {...item,prNumber:4963,status:'BLOCKED',headSha:'not-sha'},
  {...item,prNumber:0}, {prNumber:10,status:'INVALID'}]});
 assert.equal(r.length,2);
 assert.equal(r[0].prNumber,4940);
 assert.equal(r[1].prNumber,4963);
 assert.equal(r[1].headSha,null);
 assert.equal(M.rowsFromStatus({schema:API.SCHEMA,ownerOnly:false,items:[item]}),null);
 assert.equal(M.rowsFromStatus({schema:'UNKNOWN',ownerOnly:true,items:[item]}),null);
 assert.equal(M.rowsFromStatus({schema:API.SCHEMA,ownerOnly:true,items:'fake'}),null);
});
test('CI failure is exact HEAD only; old red attempts cannot poison current green HEAD',()=>{
 const prior={headSha:'c'.repeat(40),runId:123,conclusion:'failure',recordedAt:'2026-11-22T14:25:00Z'};
 const current={headSha:SHA,runId:456,conclusion:'failure',category:'TEST_FAILURE',
  recordedAt:'2026-11-22T14:22:00Z'};
 const result=M.present(item,[prior,current]);
 assert.equal(result.ciEvent.runId,456);
 assert.equal(result.stages[2].state,'error');
 const updated=M.present({...item,headSha:'d'.repeat(40)},[prior,current]);
 assert.equal(updated.ciEvent,null);
 assert.equal(updated.stages[2].state,'waiting');
});
test('Merge never marks LIVE green; Watchdog and AI have separate proofs',()=>{
 const row={...item,status:'MERGED',reasonCode:'GITHUB_MERGE_VERIFIED',
  mergeSha:MSHA,firstAttemptAt:null,checkedCount:0,dispatchAccepted:false};
 const v=M.present(row);
 assert.equal(v.stages[0].state,'done');
 assert.equal(v.stages[1].state,'waiting');
 assert.equal(v.stages[3].state,'done');
 assert.equal(v.stages[4].state,'waiting');
 assert.equal(v.hasLiveProof,false);
 assert.match(v.current,/LIVE проверяется отдельно/);
 assert.equal(M.needsAutoRefresh([row]),false);
 assert.equal(M.needsAutoRefresh([item]),true);
});
test('only allowlisted owner operations are accepted; no Worker/OIDC routes from UI',()=>{
 assert.deepEqual(API.parseBody({action:'status'}).body,{action:'status'});
 assert.deepEqual(API.parseBody({action:'history',prNumber:4940}).body,
  {action:'history',prNumber:4940,page:1});
 assert.deepEqual(API.parseBody({action:'submit',prNumber:4940,requestId:ID}).body,
  {action:'submit',prNumber:4940,requestId:ID});
 for(const action of ['next','finish','arm_dispatch','repair','dispatch','merge','live'])
  assert.equal(API.parseBody({action,prNumber:4940}).error,'ACTION_NOT_ALLOWED');
 assert.equal(API.parseBody({action:'submit',prNumber:4940,requestId:ID,token:'secret'}).error,'EXTRA_FIELDS_NOT_ALLOWED');
 assert.equal(API.parseBody({action:'submit',prNumber:4940,requestId:'invalid'}).error,'REQUEST_ID_INVALID');
 assert.equal(API.parseBody({action:'history',prNumber:4940,page:2000}).error,'PAGE_INVALID');
 assert.equal(API.parseBody({action:'status',prNumber:-1}).error,'PR_NUMBER_INVALID');
 assert.equal(API.parseBody('{oops').error,'INVALID_JSON');
});
function loadRoute(store,fetcher){
 const sandbox={module:{exports:{}},require:s=>{
   if(s!=='../lib/commander-private-store')throw Error('unexpected requirement '+s);
   return store;
 },process:{env:{HH_PM_SUPABASE_URL:'https://shervdixkaxurnaecioe.supabase.co',
  HH_PM_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_'+'x'.repeat(28)}},
 AbortController,fetch:fetcher,setTimeout,clearTimeout};
 vm.runInNewContext(read('api/commander-pr-completion.js'),sandbox,{filename:'api/commander-pr-completion.js'});
 return sandbox.module.exports;
}
function mockStore({owner=true,origin=true,token=true}={}){
 const calls=[];
 const store={isOriginAllowed:()=>origin,tokenFromRequest:()=>token?'signed.owner.session.jwt':null,
 sendJson:(res,status,data)=>{res.status=status;res.data=data;return res;},
 callStore:async(req,action,body,opt)=>{
   calls.push({action,opt});return owner?{status:200,data:{owner:true,privateStoreConfigured:true}}:
    {status:403,data:{owner:false}};
 }};
 return {store,calls};
}
const req=(body,method='POST')=>({method,headers:{origin:'https://holistic-house-agents-director.vercel.app',
 host:'holistic-house-agents-director.vercel.app','sec-fetch-site':'same-origin'},body});
test('browser cannot call private queue without verified owner and same-origin POST',async()=>{
 for(const opts of [{owner:false},{origin:false},{token:false}]){
  const {store,calls}=mockStore(opts);
  let remoteCalls=0;
  const handler=loadRoute(store,async()=>{remoteCalls++;throw Error('MUST NOT CALL PRIVATE EDGE')});
  const response={setHeader(){}};
  await handler(req({action:'submit',prNumber:4940,requestId:ID}),response);
  assert.equal(remoteCalls,0);
  assert.ok(response.status===401||response.status===403);
 }
});
test('validated owner submit forwards only approved fields to existing Supabase Edge',async()=>{
 const {store,calls}=mockStore(),remote=[];
 const handler=loadRoute(store,async(url,options)=>{
  remote.push({url,options});
  return {status:200,text:async()=>JSON.stringify({schema:API.SCHEMA,
    item:{...item,status:'QUEUED'}})};
 });
 const output={setHeader(){}};
 await handler(req({action:'submit',prNumber:4940,requestId:ID}),output);
 assert.equal(output.status,200);
 assert.equal(remote.length,1);
 assert.equal(remote[0].url,API.EDGE);
 assert.deepEqual(JSON.parse(remote[0].options.body),{action:'submit',prNumber:4940,requestId:ID});
 assert.ok(remote[0].options.headers.Authorization.startsWith('Bearer '));
 assert.ok(!JSON.stringify(output.data).includes('signed.owner.session.jwt'));
 assert.equal(calls.length,1);
});
test('mobile Tasks integrates one module above existing tasks and preserves navigation',()=>{
 const html=read('project-management-public.html');
 const key=html.indexOf('id="pm-pr-completion"');
 assert.ok(key>0&&key<html.indexOf('class="pm-overview"'));
 assert.ok(html.indexOf('pr-completion-mobile-model.js')<html.indexOf('pr-completion-mobile.js'));
 assert.match(html,/id="pm-pr-number"/);
 assert.match(html,/id="pm-pr-submit"/);
 assert.match(html,/id="pm-pr-completion-list"/);
 assert.match(html,/id="pm-root"/);
 assert.match(html,/project-management-nav\.js/);
 assert.match(html,/Остальные задачи/);
 const css=read('pr-completion-mobile.css');
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/\.pm-pr-progress/);
 assert.match(css,/\.pm-pr-live-form/);
});
test('sign-in retains Tasks return path without exposing Google or Supabase tokens',()=>{
 const auth=read('commander-auth.js');
 const owner=read('owner-google-signin.js');
 assert.match(auth,/hh\.commander\.monitor\.return\.v1/);
 assert.match(auth,/project-management-public\.html/);
 assert.match(owner,/project-management-public\.html/);
 const client=read('pr-completion-mobile.js');
 assert.match(client,/sessionStorage\.setItem\(REMEMBER,AUTH_NEXT\)/);
 assert.match(client,/crypto\?\.randomUUID/);
 assert.match(client,/state\.rows\.find\(row=>row\.prNumber===n\)/);
 assert.match(client,/without tokens|Source of truth/i);
 assert.doesNotMatch(client,/service_role|GITHUB_TOKEN|HH_AUTOMERGE_TOKEN|SUPABASE_ANON_KEY/);
});

test('only exact signed historical LIVE receipt can mark LIVE as historically verified',()=>{
 const row={...item,status:'MERGED',mergeSha:MSHA};
 const evidence={journey:{live_receipt_found:true,live_proof_status:'VERIFIED_HISTORICAL'},
  live_evidence:{merge_sha:MSHA,deployment_id:'dpl_12345678901234',
   receipt_url:'https://github.com/andylitvinov-design/books/pull/4940#issuecomment-123',
   live_at:'2026-11-22T14:26:00Z'}};
 const proof=M.safeHistoricalLiveProof(row,evidence);
 assert.equal(proof.status,'VERIFIED_HISTORICAL');
 assert.equal(M.present(row,[],evidence).stages[4].state,'done');
 for(const bad of [
  {...evidence,stale:true},
  {...evidence,journey:{...evidence.journey,live_receipt_found:false}},
  {...evidence,live_evidence:{...evidence.live_evidence,merge_sha:SHA}},
  {...evidence,live_evidence:{...evidence.live_evidence,receipt_url:'https://evil.example/forged'}},
  {...evidence,live_evidence:{...evidence.live_evidence,deployment_id:'not-a-deployment'}}
 ]){
  assert.equal(M.safeHistoricalLiveProof(row,bad),null);
  assert.equal(M.present(row,[],bad).stages[4].state,'waiting');
 }
 const client=read('pr-completion-mobile.js');
 assert.match(client,/\/api\/pr-attribution\?pr=/);
 assert.match(client,/if\(!item\|\|item\.status!=='MERGED'/);
});


test('Tasks uses existing auth and distinguishes missing session from denied or unavailable verification',async()=>{
 const {runInNewContext}=require('node:vm');
 const source=read('pr-completion-mobile.js');
 async function simulate(status,data,initial=[]){
  const nodes=new Map(),store=new Map(initial),redirects=[],calls=[];
  function node(){return {hidden:true,disabled:true,dataset:{},replaceChildren(){},append(){},setAttribute(){},addEventListener(){}}}
  const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node};
  const win={HHPRCompletionMobileModel:{rowsFromStatus:()=>[],time:()=>'',needsAutoRefresh:()=>false,safeCodexControl:()=>null,safeCodexDetails:()=>null},
   location:{replace:url=>redirects.push(url)},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
   addEventListener(){},setInterval(){return 1},
   fetch:async(url)=>{calls.push(url);return url==='/api/commander-session'?
     {status,ok:status===200,json:async()=>data}:
     {status:200,ok:true,json:async()=>({schema:'HH_COMMANDER_PR_COMPLETION_V1'})}}};
  runInNewContext(source,{window:win,document:doc,AbortController,setTimeout,clearTimeout});
  await new Promise(resolve=>setImmediate(resolve));
  return {nodes,store,redirects,calls};
 }
 const destination='https://holistichouse.vercel.app/commander-connect.html?next=%2Fproject-management-public.html';
 const known='hh.commander.tasks.owner-seen.v1',attempt='hh.commander.tasks.sso-attempt.v1';
 const owner=await simulate(200,{authenticated:true,owner:true});
 assert.equal(owner.nodes.get('pm-pr-completion-form').hidden,false);
 assert.equal(owner.nodes.get('pm-pr-completion-login').hidden,true);
 assert.deepEqual(owner.redirects,[]);
 assert.equal(owner.store.get(known),'1');
 const guest=await simulate(401,{authenticated:false,error:'OWNER_SESSION_REQUIRED'});
 assert.equal(guest.nodes.get('pm-pr-completion-signin').href,destination);
 assert.equal(guest.nodes.get('pm-pr-completion-form').hidden,true);
 assert.deepEqual(guest.redirects,[]);
 const returning=await simulate(401,{authenticated:false,error:'OWNER_SESSION_EXPIRED'},[[known,'1']]);
 assert.deepEqual(returning.redirects,[destination]);
 assert.equal(returning.store.get(attempt),'1');
 const loop=await simulate(401,{authenticated:false,error:'OWNER_SESSION_REQUIRED'},[[known,'1'],[attempt,'1']]);
 assert.deepEqual(loop.redirects,[]);
 for(const status of [403,503]){
  const bad=await simulate(status,{authenticated:false},[[known,'1']]);
  assert.equal(bad.nodes.get('pm-pr-completion-login').hidden,true);
  assert.equal(bad.nodes.get('pm-pr-completion-form').hidden,true);
  assert.deepEqual(bad.redirects,[]);
 }
 assert.match(read('project-management-public.html'),/Использовать текущую сессию/);
});

test('latest unrelated specialist success cannot hide an exact HEAD Core failure',()=>{
 const event=(name,conclusion,runId,minute)=>({headSha:SHA,workflowName:name,conclusion,runId,
  recordedAt:'2026-11-22T14:'+minute+':00Z'});
 const core=event('HH PR core release gate','failure',100,'20');
 const other=event('Specialist A','success',101,'21');
 assert.equal(M.present(item,[other,core]).ciEvent.runId,100);
 assert.equal(M.present(item,[other,core]).stages[2].state,'error');
 const repaired=event('HH PR core release gate','success',102,'22');
 assert.equal(M.present(item,[other,core,repaired]).stages[2].state,'done');
 const late=event('Specialist B','failure',103,'23');
 assert.equal(M.present(item,[repaired,late]).stages[2].state,'error');
 const fixed=event('Specialist B','success',104,'24');
 assert.equal(M.present(item,[repaired,late,fixed]).stages[2].state,'done');
 assert.equal(M.present(item,[other]).stages[2].state,'waiting');
});
test('dispatch, worker start, CI and base compatibility are distinct evidence',()=>{
 const watching=M.present({...item,dispatchAccepted:true,reasonCode:'BASE_ADVANCED'});
 assert.equal(watching.stages[2].state,'waiting');
 assert.match(watching.workerText,/запуск и коммит не подтверждены/);
 assert.match(watching.current,/проверка совместимости/);
 const started=M.present({...item,workerStarted:true});
 assert.match(started.workerText,/Codex и коммит не доказаны/);
 assert.equal(started.stages[2].state,'waiting');
 assert.equal(M.safeRow({...item,workerStarted:'true'}).workerStarted,false);
 assert.equal(M.safeRow(M.safeRow({...item,updatedAt:'2026-11-22T14:25:00Z'})).statusUpdatedAt,
  '2026-11-22T14:25:00Z');
});
test('compact merge row shows verified LIVE and uses same timer with merge-bound backoff',()=>{
 const source=read('pr-completion-mobile.js');
 assert.match(source,/view\.hasLiveProof\?'LIVE подтверждён':'LIVE ещё не доказан'/);
 assert.match(source,/prior\?\.mergeSha===item\.mergeSha/);
 assert.match(source,/state\.liveProofs\.get\(n\)!==pending/);
 assert.match(source,/if\(due\)void loadLiveProof\(due\.prNumber\)/);
 assert.equal((source.match(/win\.setInterval\(/g)||[]).length,1);
});

test('Codex switch requires a typed verified server revision and rejects phantom ON',()=>{
 const off={schema:'HH_CODEX_PR_CONTROL_V1',enabled:false,revision:0,updatedAt:null,canWrite:true};
 assert.equal(M.safeCodexControl(off).enabled,false);
 assert.equal(M.safeCodexControl({...off,enabled:true}),null);
 assert.equal(M.safeCodexControl({...off,enabled:'false'}),null);
 assert.equal(M.safeCodexControl({...off,revision:1,updatedAt:'2026-12-08T01:00:00Z',enabled:true}).enabled,true);
 assert.equal(M.safeCodexControl(null),null);
 assert.deepEqual(API.parseBody({action:'codex_set',enabled:true,expectedRevision:0}).body,{action:'codex_set',enabled:true,expectedRevision:0});
 assert.equal(API.parseBody({action:'codex_set',enabled:'true',expectedRevision:0}).error,'CODEX_CONTROL_VALUE_INVALID');
 assert.equal(API.parseBody({action:'codex_set',enabled:true,expectedRevision:0,ownerId:'forged'}).error,'EXTRA_FIELDS_NOT_ALLOWED');
 assert.deepEqual(API.parseBody({action:'codex_status',details:true}).body,{action:'codex_status',details:true});
 assert.equal(API.parseBody({action:'codex_status',details:'true'}).error,'CODEX_CONTROL_DETAILS_INVALID');
});
test('Codex details show actual merge duration only with independent merge proof',()=>{
 const row={prNumber:6415,stage:'MERGED',headSha:SHA,taskRefHash:'c'.repeat(64),startedAt:'2026-12-08T01:00:00Z',updatedAt:'2026-12-08T01:10:00Z',mergeSha:MSHA,mergedAt:'2026-12-08T01:10:00Z',mergeVerified:true,receiptUrl:'https://github.com/andylitvinov-design/books/issues/1419#issuecomment-123'};
 const payload=items=>({items,coverage:'LATEST_REGISTRY_PAGE_MAX_20',source:'DISPATCHER_RECEIPTS_AND_GITHUB_MERGE_READBACK'});
 assert.equal(M.safeCodexDetails(payload([row])).items[0].mergeMinutes,10);
 assert.equal(M.safeCodexDetails(payload([{...row,mergeVerified:false}])).items[0].mergeMinutes,null);
 assert.equal(M.safeCodexDetails(payload([{...row,receiptUrl:'https://evil.example'}])).items.length,0);
 assert.equal(M.safeCodexDetails(payload([{...row,startedAt:null}])).items.length,0);
 assert.equal(M.safeCodexDetails({items:[]}),null);
});
test('control is above manual PR input and no optimistic write or second timer is introduced',()=>{
 const html=read('project-management-public.html'),source=read('pr-completion-mobile.js');
 assert.ok(html.indexOf('id="pm-codex-switch"')<html.indexOf('id="pm-pr-number"'));
 assert.match(html,/id="pm-codex-switch"[^>]+disabled/);
 assert.match(source,/api\('codex_set',\{enabled:desired,expectedRevision:before.revision\},false\)/);
 assert.match(source,/api\('codex_status'\)/);
 assert.equal((source.match(/win\.setInterval\(/g)||[]).length,1);
});

test('Tasks has exactly one Codex switch and the retired route cannot write',async()=>{
 const nav=read('project-management-nav.js');
 const html=read('project-management-public.html');
 const legacySource=read('api/commander-codex.js');
 assert.equal((html.match(/role="switch"/g)||[]).length,1);
 assert.doesNotMatch(nav,/hh-codex-pr-control|commander-codex-pr-control\.js/);
 assert.match(nav,/paths\.tasks\+'#pm-codex-title'/);
 assert.doesNotMatch(legacySource,/codexPRControl|controlArgs/);
 const oldHandler={exports:{}};
 const mockRequire=()=>({callStore:async()=>({status:200,data:{owner:true,privateStoreConfigured:true}}),
  sendJson:(_res,status,body)=>({status,body}),isOriginAllowed:()=>true});
 new Function('require','module',legacySource)(mockRequire,oldHandler);
 for(const action of ['pr-control','pr-history']){
  const got=await oldHandler.exports({method:'POST',url:'/?action='+action,headers:{},body:{enabled:true}}, {setHeader(){}});
  assert.equal(got.status,410);
  assert.equal(got.body.error,'CODEX_PR_CONTROL_MOVED');
 }
});
