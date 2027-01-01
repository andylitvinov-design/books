import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as policy from '../lib/app/messenger-notification-policy.js'
import {AppError} from '../lib/assessments/contracts.js'

const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const BOT='c'.repeat(64)
const actor={id:A}
const migrations=path=>readFileSync(new URL('../supabase/migrations/'+path,import.meta.url),'utf8')
const baseSql=migrations('20261020162323_hh_client_telegram_verified_notifications_20261020.sql')
const intentSql=migrations('20261125201500_hh_telegram_confirm_crm_intent.sql')
const source=readFileSync(new URL('../lib/app/messenger-notification-repository.js',import.meta.url),'utf8')
const code=source.slice(source.indexOf('// This repository ONLY')).replace('export function createMessengerNotificationRepository','function createMessengerNotificationRepository')

function harness({schema=true,upgraded=true,active=true,crmEnabled=true}={}){
 const challenges=new Map([[A,{token:'synthetic-A-token',expires:180,bot:BOT}],[B,{token:'synthetic-B-token',expires:180,bot:BOT}]])
 const links=new Map([[A,'chat-A'],[B,'chat-B']]), mappings=new Map([[A,'chat-A'],[B,'chat-B']])
 const writes=[]
 const db={async query(sql,args=[]){
  if(sql.startsWith('select status,onboarding_state'))return {rows:[{status:active?'active':'disabled',onboarding_state:'active'}]}
  if(sql.includes('to_regclass'))return {rows:[{table_ready:schema,function_ready:schema}]}
  if(sql.includes('to_regprocedure')&&sql.includes('notification_tg_consume_with_crm'))return {rows:[{ready:upgraded}]}
  if(sql.startsWith('update app_private.notification_telegram_challenges')){
   assert.ok(upgraded,'old schema has no crm_bot_hash')
   assert.match(sql,/set crm_bot_hash\s*=\s*null/i)
   assert.match(sql,/where account_id\s*=\s*\$1/i)
   assert.deepEqual(Array.from(args),[A])
   writes.push('revoke_intent');const row=challenges.get(args[0]);if(row)row.bot=null
   return {rows:[],rowCount:row?1:0}
  }
  if(sql.startsWith('delete from app_private.crm_google_telegram_links')){
   assert.ok(schema);assert.deepEqual(Array.from(args),[A]);writes.push('unlink_mapping');mappings.delete(args[0]);return {rowCount:1,rows:[]}
  }
  if(sql.startsWith('select channel,destination_ciphertext'))return {rows:[]}
  if(sql.startsWith('select verified_at,chat_hash'))return {rows:links.has(args[0])?[{verified_at:'synthetic',chat_hash:links.get(args[0]),reconnect_pending:challenges.has(args[0])}]:[]}
  if(sql.startsWith('select 1 from app_private.crm_google_telegram_links'))return {rows:[],rowCount:mappings.has(args[0])?1:0}
  throw Error('Unexpected SQL '+sql)
 }}
 const repo=runInNewContext(code+'\ncreateMessengerNotificationRepository({})',{
  ...policy,AppError,process:{env:{}},
  transaction:async(_config,owner,fn)=>{assert.equal(owner.id,A);return fn(db)},
  telegramPublicDiagnosticReady:()=>crmEnabled,channelTransportReady:()=>crmEnabled,
  telegramBotBusinessId:()=>crmEnabled?'synthetic-bot':null,businessHash:()=>BOT,
  telegramClientSendReady:()=>false,telegramClientLinkReady:()=>true,
 })
 // Model only the already-existing migration's intent decision, never call provider.
 const consume=()=>{const challenge=challenges.get(A);if(!challenge)return false
   challenges.delete(A);links.set(A,'chat-A')
   if(challenge.bot!==null)mappings.set(A,'chat-A')
   return true
 }
 return {repo,links,mappings,challenges,writes,consume}
}
const unlink={action:'unlink_crm',channel:'telegram'}
test('explicit unlink removes queued CRM consent before deleting mapping; later notification confirmation cannot relink',async()=>{
 const h=harness()
 const result=await h.repo.mutate(actor,unlink)
 assert.equal(result.crmLinked,false)
 assert.equal(result.channels.telegram.status,'connected')
 assert.deepEqual(h.writes,['revoke_intent','unlink_mapping'])
 assert.equal(h.challenges.get(A).token,'synthetic-A-token')
 assert.equal(h.challenges.get(A).bot,null)
 assert.equal(h.challenges.get(B).bot,BOT)
 assert.equal(h.consume(),true)
 assert.equal(h.mappings.has(A),false)
 assert.equal(h.links.get(A),'chat-A')
 assert.equal(h.mappings.get(B),'chat-B')
})
test('already-consumed challenge is still unlinked and ordinary alerts remain connected',async()=>{
 const h=harness()
 assert.equal(h.consume(),true)
 await h.repo.mutate(actor,unlink)
 assert.equal(h.mappings.has(A),false)
 assert.equal(h.links.get(A),'chat-A')
})
test('legacy schema and partial rollout do not touch missing optional column or mapping',async()=>{
 const legacy=harness({upgraded:false})
 await legacy.repo.mutate(actor,unlink)
 assert.deepEqual(legacy.writes,['unlink_mapping'])
 const absent=harness({schema:false,upgraded:false})
 await absent.repo.mutate(actor,unlink)
 assert.deepEqual(absent.writes,[])
})
test('revocation works even when provider transport is not enabled; invalid actor/request makes no writes',async()=>{
 const off=harness({crmEnabled:false})
 await off.repo.mutate(actor,unlink)
 assert.deepEqual(off.writes,['revoke_intent','unlink_mapping'])
 const inactive=harness({active:false})
 await assert.rejects(inactive.repo.mutate(actor,unlink),{code:'ACCOUNT_UNAVAILABLE'})
 assert.deepEqual(inactive.writes,[])
 const injected=harness()
 await assert.rejects(injected.repo.mutate(actor,{...unlink,accountId:B}),{code:'INVALID_MESSENGER_NOTIFICATION_REQUEST'})
 assert.deepEqual(injected.writes,[])
})
test('existing grant/RLS and consumer row lock support scoped intent clearing without new permissions',()=>{
 assert.match(baseSql,/GRANT SELECT,INSERT,UPDATE,DELETE ON app_private\.notification_telegram_challenges TO hh_app_backend/)
 assert.match(baseSql,/USING\(account_id=\(SELECT auth\.uid\(\)\) AND \(SELECT app_private\.account_active\(\)\)\)/)
 assert.match(baseSql,/CREATE POLICY hh_notification_tg_challenges_owner[\s\S]*?FOR ALL TO hh_app_backend[\s\S]*?WITH CHECK\(account_id=\(SELECT auth\.uid\(\)\) AND \(SELECT app_private\.account_active\(\)\)\)/)
 assert.match(baseSql,/CREATE TABLE app_private\.notification_telegram_challenges\(\s*account_id uuid PRIMARY KEY/)
 assert.match(intentSql,/select c\.crm_bot_hash into v_intent[\s\S]*?for update of c;/)
 assert.match(intentSql,/if v_intent is not null then[\s\S]*?insert into app_private\.crm_google_telegram_links/)
})
