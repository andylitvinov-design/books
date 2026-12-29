import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {selectRecall} from '../lib/holistic-support/client-memory-core.mjs'
const src=readFileSync(new URL('../lib/app/client-memory-store.js',import.meta.url),'utf8')
const fn=src.slice(src.indexOf('export async function recallClientMemory(')).replace(/^export /,'')
const accountId='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',now=new Date('2026-12-29T08:00:00Z')
const item=(i,privacy='general')=>({id:String(i),account_id:accountId,privacy_class:privacy,category:'resource',status:'confirmed',confirmed_at:'2026-12-28T00:00:00Z',expires_at:'2027-12-28T00:00:00Z'})
function fixture(settings,rows,{disobeyFilter=false,throwSensitive=false}={}){
 const traces=[],opened=[]
 const db={query:async(sql,params)=>{traces.push({sql,params});assert.equal(params[0],accountId)
  const filtered=!disobeyFilter&&sql.includes("privacy_class='general'")&&params[1]!==true?rows.filter(r=>r.privacy_class==='general'):rows
  return {rows:filtered.slice(0,80)}}}
 const recall=new Function('transaction','liveSettings','itemsTable','rowView','selectRecall',fn+'\nreturn recallClientMemory')(
  (_c,_a,cb)=>cb(db),async()=>settings,'app_private.client_ai_memory_items',
  row=>{opened.push(row.privacy_class);if(throwSensitive&&row.privacy_class!=='general')throw Error('synthetic private ciphertext must not open')
   return {id:row.id,category:row.category,status:row.status,privacyClass:row.privacy_class,value:'synthetic example',confirmedAt:row.confirmed_at,expiresAt:row.expires_at}},selectRecall)
 return {call:()=>recall({}, {id:accountId},{now}),traces,opened}
}
test('disabled sensitive consent excludes ciphertext before LIMIT and decryption',async()=>{
 const f=fixture({memory_enabled:true,sensitive_enabled:false},[...Array.from({length:80},(_,i)=>item(i,'sensitive')),item(100)],{throwSensitive:true})
 const result=await f.call();assert.equal(result.sensitiveAllowed,false);assert.equal(result.items.length,1);assert.deepEqual(f.opened,['general'])
 assert.match(f.traces[0].sql,/privacy_class='general'/);assert.equal(f.traces[0].params[1],false)
})
test('defensive row filter never decrypts sensitive or unknown class on denied read',async()=>{
 const f=fixture({memory_enabled:true,sensitive_enabled:false},[item(1,'sensitive'),item(2,'unknown'),item(3)],{disobeyFilter:true,throwSensitive:true})
 assert.equal((await f.call()).items.length,1);assert.deepEqual(f.opened,['general'])
})
test('current true sensitive consent preserves approved recall with no fabricated data',async()=>{
 const f=fixture({memory_enabled:true,sensitive_enabled:true},[item(1,'sensitive'),item(2)])
 const result=await f.call();assert.equal(result.sensitiveAllowed,true);assert.equal(result.items.length,2);assert.deepEqual(f.opened,['sensitive','general']);assert.equal(f.traces[0].params[1],true)
})
test('revoked or missing memory consent returns without fetching ciphertext',async()=>{
 for(const settings of [null,{memory_enabled:false,sensitive_enabled:true},{memory_enabled:'true',sensitive_enabled:true}]){const f=fixture(settings,[item(1,'sensitive')],{throwSensitive:true});assert.equal(await f.call(),null);assert.deepEqual(f.traces,[]);assert.deepEqual(f.opened,[])}
})
