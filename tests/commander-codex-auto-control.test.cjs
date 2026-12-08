'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../supabase/functions/agent-commander-pr-completion-v1/index.ts'),'utf8');
const A=new Function('Deno',src.replace(/^import postgres[^\n]+\n/,'')+'\nreturn {codexState,cleanCodexTrace,codexOwnerAction};')({serve(){}});
const at='2026-12-08T01:00:00.000Z',row={enabled:true,revision:'2',updated_at:at};
const t={schema:'HH_CODEX_PR_TRACE_V1',provider:'CODEX_CLOUD',repository:'andylitvinov-design/books',environment:'books',taskVerified:true,prNumber:6415,headSha:'a'.repeat(40),taskRefHash:'b'.repeat(64),stage:'STARTED',startedAt:at,updatedAt:at};
const c=(x,login='andylitvinov-design')=>({id:123,user:{login,type:'User'},body:'<!-- HH_CODEX_PR_TRACE_V1 -->\n'+JSON.stringify(x)});
test('control absent OFF; revision and type strict',()=>{assert.equal(A.codexState(null,true).enabled,false);assert.equal(A.codexState(null,true).revision,0);assert.equal(A.codexState(row,true).revision,2);assert.throws(()=>A.codexState({...row,enabled:'true'},true));assert.throws(()=>A.codexState({...row,revision:0},true));});
test('only verified Codex receipts; no phantom start or merge duration',()=>{assert.equal(A.cleanCodexTrace(c(t)).prNumber,6415);assert.equal(A.cleanCodexTrace(c(t)).mergeMinutes,null);assert.equal(A.cleanCodexTrace(c(t,'other')),null);assert.equal(A.cleanCodexTrace(c({...t,taskVerified:false})),null);assert.equal(A.cleanCodexTrace(c({...t,startedAt:null})),null);assert.equal(A.cleanCodexTrace(c({...t,provider:'OPENROUTER'})),null);});
test('owner write permission, input validation and CAS',async()=>{
 const calls=[],sql={unsafe:async(q,args)=>{calls.push({q,args});return [row]}};
 const set=(db,write,fields)=>A.codexOwnerAction(db,'00000000-0000-4000-8000-000000000000',write,{action:'codex_set',...fields},'codex_set','');
 assert.equal((await set(sql,true,{enabled:'true',expectedRevision:1})).status,400);
 assert.equal((await set(sql,false,{enabled:true,expectedRevision:1})).status,403);
 assert.equal((await set(sql,true,{enabled:true,expectedRevision:1,ownerId:'other'})).status,400);
 assert.equal(calls.length,0);
 const r=await set(sql,true,{enabled:true,expectedRevision:1});assert.equal(r.status,200);assert.equal((await r.json()).codexControl.revision,2);assert.match(calls[0].q,/c\.revision=\$3::bigint/);
 assert.match(calls[0].q,/a\.can_read and a\.can_write/);assert.equal((await set({unsafe:async()=>[]},true,{enabled:false,expectedRevision:1})).status,409);
});
