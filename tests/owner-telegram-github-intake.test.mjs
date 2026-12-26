import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {parseOwnerRouterUpdate} from '../lib/practitioners/owner-telegram-router.mjs';
import {OWNER_GITHUB_PROMPT,ownerGithubPreview,publicOwnerGithubSummary} from '../lib/practitioners/owner-telegram-github-intent.mjs';
import {confirmOwnerGithubDraft,ownerGithubQueueReady,armOwnerGithubPublication,settleOwnerGithubPublication} from '../lib/practitioners/owner-telegram-github-store.mjs';
import {queueOwnerDotTask} from '../lib/practitioners/owner-telegram-dots-store.mjs';
const id='12345678-1111-4111-8111-123456789abc', owner='12345678-1111-4111-8111-123456789abd', other='12345678-1111-4111-8111-123456789abe', tokenId='12345678-1111-4111-8111-123456789abf';
const summary='Исправить старт голосовой сессии из меню';
const now=1800000000000, from={id:9,username:'andytherapist'}, bot={id:30,username:'Andydotbot',is_bot:true};
const msg={message_id:2,date:now/1000,from,chat:{id:9,type:'private'}};
const parse=x=>parseOwnerRouterUpdate({update_id:3,...x},now);
test('public command and exact owner reply are segregated from private task',()=>{
 assert.equal(parse({message:{...msg,text:'/github'}}).action,'github_prompt');
 assert.equal(parse({message:{...msg,text:'/task '+summary}}).action,'intake');
 assert.deepEqual(parse({message:{...msg,text:'/github '+summary}}).payload,{purpose:'github_public_summary_v1',summary});
 const opts={...msg,text:summary,reply_to_message:{message_id:1,from:bot,date:msg.date,text:OWNER_GITHUB_PROMPT}};
 assert.equal(parse({message:opts}).action,'github_preview');
 assert.equal(parse({message:{...opts,chat:{id:9,type:'group'}}}),null);
 assert.equal(parse({message:{...opts,reply_to_message:{...opts.reply_to_message,text:'different'}}}),null);
});
test('separate confirmation token is accepted only in owner chat',()=>{
 const preview=ownerGithubPreview(id,summary);
 const data=preview.reply_markup.inline_keyboard[0][0].callback_data;
 assert.ok(Buffer.byteLength(data)<64);
 const q={id:'callback',from,message:{...msg,from:bot},data};
 assert.equal(parse({callback_query:q}).action,'github_confirm');
 assert.equal(parse({callback_query:{...q,from:{...from,id:10}}}),null);
 assert.equal(parse({callback_query:{...q,data:'hh-route:d:'+id}}).action,'route');
});
test('no links, contacts, keys, phone numbers or invisible controls appear in preview',()=>{
 for(const v of ['Отправь текст на test@example.test','Открой https://test.invalid/path','Секрет: demo12345','Звони +1 999 999 9999','Добавь ghp_secret_string','Включи режим\u202e на сайте','Добавь <iframe> в новую карточку']){
  assert.equal(publicOwnerGithubSummary(v),null,v);
 }
 assert.equal(publicOwnerGithubSummary(summary),summary);
});
test('schema stores exact approved text digest once; wrong owner, guest and private purpose cannot cross',async t=>{
 const require=createRequire(import.meta.url);
 let PGlite;
 try{({PGlite}=require(process.env.HH_PGLITE_MODULE??'@electric-sql/pglite'));}
 catch(error){if(error.code==='MODULE_NOT_FOUND'&&!process.env.HH_PGLITE_MODULE){t.skip('Requires isolated PGlite fixture');return;}throw error;}
 const db=new PGlite();
 try {
 await db.exec(`CREATE SCHEMA app_private;
 CREATE TABLE app_private.telegram_owner_router_drafts(id uuid PRIMARY KEY, practitioner_id uuid NOT NULL, kind text, status text, payload_ciphertext text,expires_at timestamptz NOT NULL,
  chosen_target text,task_id uuid,dot_reference text,claimed_update_id bigint,settled_at timestamptz);
 ALTER TABLE app_private.telegram_owner_router_drafts ENABLE ROW LEVEL SECURITY;
 ALTER TABLE app_private.telegram_owner_router_drafts FORCE ROW LEVEL SECURITY;
 CREATE ROLE fixture_owner; CREATE ROLE fixture_guest;
 GRANT USAGE ON SCHEMA app_private TO fixture_owner,fixture_guest;
 GRANT SELECT, UPDATE ON app_private.telegram_owner_router_drafts TO fixture_owner;
 CREATE POLICY fixture_guard ON app_private.telegram_owner_router_drafts TO fixture_owner USING (practitioner_id::text=current_setting('hh.fixture_owner',true));`);
 const query=(...args)=>db.query(...args);
 assert.equal(await ownerGithubQueueReady({HH_OWNER_TELEGRAM_GITHUB_INTAKE:'true'},query),false);
 await db.exec(readFileSync(new URL('../supabase/migrations/20261218174800_hh_owner_telegram_github_receipt.sql',import.meta.url),'utf8'));
 assert.equal(await ownerGithubQueueReady({HH_OWNER_TELEGRAM_GITHUB_INTAKE:'true'},query),true);
 await query("INSERT INTO app_private.telegram_owner_router_drafts (id,practitioner_id,kind,status,payload_ciphertext,expires_at) VALUES ($1,$2,'text','pending','encrypted-fixture',now()+interval '1 day')",[id,owner]);
 let writes=0;
 const fx={openPreview:()=>({purpose:'github_public_summary_v1',summary}),randomUUID:()=>tokenId,
  queueTask:(tx,input)=>queueOwnerDotTask(tx,input,{randomUUID:()=>tokenId,createTask:(_db,payload)=>{writes++;assert.equal(payload.autoAllowed,false);assert.equal(payload.description.includes(summary),false);return {status:'created',task:{id:tokenId}};}})};
 await db.exec('SET ROLE fixture_guest');
 await assert.rejects(query('SELECT github_approved_digest FROM app_private.telegram_owner_router_drafts'),/permission denied/);
 await db.exec('SET ROLE fixture_owner');
 await query("SELECT set_config('hh.fixture_owner',$1,false)",[other]);
 const input={draftId:id,updateId:3,practitionerId:owner};
 const run=opts=>db.transaction(tx=>confirmOwnerGithubDraft(tx,input,opts??fx));
 assert.equal((await run()).status,'missing');assert.equal(writes,0);
 await query("SELECT set_config('hh.fixture_owner',$1,false)",[owner]);
 assert.equal((await run({...fx,openPreview:()=>({purpose:'ordinary_task',summary})})).status,'missing');
 const receipt=await run();
 assert.equal(receipt.status,'pending');assert.equal(receipt.duplicate,false);
 assert.equal((await run()).duplicate,true);assert.equal(writes,1);
 const data=(await query('SELECT status, github_approved_digest,github_issue_number,payload_ciphertext FROM app_private.telegram_owner_router_drafts')).rows[0];
 assert.equal(data.status,'queued');assert.match(data.github_approved_digest,/^[a-f0-9]{64}$/);assert.equal(data.github_issue_number,null);
 assert.equal(data.payload_ciphertext,'encrypted-fixture');
 const arm=()=>db.transaction(tx=>armOwnerGithubPublication(tx,input,fx));
 const settle=(receipt)=>db.transaction(tx=>settleOwnerGithubPublication(tx,input,receipt,{...fx,actorId:17}));
 const armed=await arm();assert.equal(armed.status,'armed_once');
 assert.equal((await arm()).status,'posting','parallel or repeat writer cannot send');
 assert.equal((await settle(null)).status,'unknown');
 assert.equal((await arm()).status,'unknown','ambiguous network result cannot enqueue a duplicate');
 const issue={kind:'issue',state:'open',repository_full_name:armed.request.repository_full_name,user:{id:17},
  number:403,url:'https://github.com/'+armed.request.repository_full_name+'/issues/403',title:armed.request.title,body:armed.request.body};
 assert.equal((await settle({...issue,body:issue.body+' edited'})).status,'unknown');
 assert.equal((await settle(issue)).status,'readback_verified');
 assert.equal((await arm()).status,'verified');
 const snapshot=await query('SELECT github_issue_number::text AS number FROM app_private.telegram_owner_router_drafts');
 assert.equal(snapshot.rows[0].number,'403');
 } finally {await db.close();}
});

test('one approved public body maps to an exact GitHub receipt, never raw private input',async()=>{
 const {createHash}=await import('node:crypto');
 const {approvedGithubIssueRequest,verifiedGithubPublication}=await import('../lib/practitioners/owner-telegram-github-publication.mjs');
 const approval={state:'posting',summary,approvedDigest:createHash('sha256').update(summary).digest('hex'),reference:'HH-GH-'+'A'.repeat(32),privateText:'never publish this'};
 const issue=approvedGithubIssueRequest(approval);
 assert.ok(issue.body.includes(summary));assert.equal(issue.body.includes(approval.privateText),false);
 assert.equal(approvedGithubIssueRequest({...approval,state:'unknown'}),null);
 assert.equal(approvedGithubIssueRequest({...approval,summary:summary+' изменено'}),null);
 const record={kind:'issue',state:'open',repository_full_name:issue.repository_full_name,user:{id:17},number:403,
  url:'https://github.com/'+issue.repository_full_name+'/issues/403',body:issue.body,title:issue.title};
 assert.equal(verifiedGithubPublication(approval,record,{actorId:17})?.issue,403);
 for(const patch of [{kind:'pull'},{body:issue.body+'edited'},{user:{id:28}},{url:'https://example.com/issues/403'},{state:'closed'}]){
  assert.equal(verifiedGithubPublication(approval,{...record,...patch},{actorId:17}),null);
 }
});
