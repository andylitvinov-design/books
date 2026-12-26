import test from 'node:test'
import assert from 'node:assert/strict'
import {readClientCoachInTransaction,saveClientCoachInTransaction,listClientCoachesInTransaction,discardClientCoachInTransaction} from '../lib/app/client-coach-store-core.mjs'
import {clientCoachVoiceOptions} from '../lib/coaching/client-coach-draft.mjs'
import sharp from 'sharp'
import {cleanClientCoachPhoto} from '../lib/app/client-coach-photo.js'
import {seal,openSealed} from '../lib/app/crypto.js'
const id='12f2c794-98b4-4577-bc65-b4228ad21570'
const actor={id:'77c41d05-876e-4d19-98a1-000000000001'}
const other={id:'77c41d05-876e-4d19-98a1-000000000002'}
const config={encryptionKey:Buffer.alloc(32,13),encryptionKeyId:'test'}
const crypto={seal:(x,c)=>seal(x,c,config),open:(x,c)=>openSealed(x,c,config)}
const input=()=>({id,revision:0,name:'My Coach',description:'Private description',voices:{ru:clientCoachVoiceOptions('ru')[0].name},tone:'warm',pace:'balanced',methods:['GROW'],skillScores:{}})
function fake(){
 const rows=new Map();let writes=0
 return {rows,get writes(){return writes},async query(sql,args){
  if(sql.startsWith('select pg_advisory'))return {rows:[]}
  const [account_id,coach_id,revision,payload_ciphertext,prior]=args
  const key=account_id+':'+coach_id
  if(sql.startsWith('select count'))return {rows:[{total:[...rows.values()].filter(r=>r.account_id===account_id&&r.state==='active').length}]}
  if(sql.startsWith('select account_id')&&sql.includes('order by updated_at'))return {rows:[...rows.values()].filter(r=>r.account_id===account_id&&r.state==='active')}
  if(sql.startsWith('select account_id'))return {rows:rows.has(key)?[rows.get(key)]:[]}
  if(sql.includes("set state='discarded'")){
   const row=rows.get(key)
   if(!row||row.revision!==payload_ciphertext||row.state!=='active')return {rows:[]}
   Object.assign(row,{state:'discarded',revision,payload_ciphertext:null});writes++;return {rows:[{coach_id}]}
  }
  if(sql.startsWith('insert')){if(rows.has(key))return {rows:[]}}
  else if(sql.startsWith('update')){if(rows.get(key)?.revision!==prior||rows.get(key)?.state!=='active')return {rows:[]}}
  else throw Error('wrong query')
  rows.set(key,{account_id,coach_id,revision,payload_ciphertext,state:'active'});writes++
  return {rows:[{coach_id}]}
 }}
}
test('create and exact lost response replay, owner-specific read, separate same UUID for another owner',async()=>{
 const db=fake(),draft=input()
 const saved=await saveClientCoachInTransaction(db,actor,crypto,draft)
 assert.equal(saved.revision,1);assert.equal(db.writes,1)
 assert.deepEqual(await saveClientCoachInTransaction(db,actor,crypto,draft),saved)
 assert.equal(db.writes,1)
 assert.ok(!JSON.stringify([...db.rows]).includes(draft.description))
 assert.equal(await readClientCoachInTransaction(db,other,crypto,id),null)
 const second=await saveClientCoachInTransaction(db,other,crypto,{...draft,name:'Other'})
 assert.equal(second.content.name,'Other')
 assert.equal((await readClientCoachInTransaction(db,actor,crypto,id)).content.name,draft.name)
})
test('exact CAS, stale and altered retries reject; tombstone and forged owner reject',async()=>{
 const db=fake(),draft=input()
 await assert.rejects(saveClientCoachInTransaction(db,null,crypto,draft))
 await assert.rejects(saveClientCoachInTransaction(db,actor,crypto,{...draft,ownerId:other.id}))
 await saveClientCoachInTransaction(db,actor,crypto,draft)
 await assert.rejects(saveClientCoachInTransaction(db,actor,crypto,{...draft,name:'Changed'}))
 const changed={...draft,revision:1,name:'Updated'}
 const updated=await saveClientCoachInTransaction(db,actor,crypto,changed)
 assert.equal(updated.revision,2)
 await assert.rejects(saveClientCoachInTransaction(db,actor,crypto,draft))
 assert.deepEqual(await saveClientCoachInTransaction(db,actor,crypto,changed),updated)
 db.rows.get(actor.id+':'+id).state='discarded'
 assert.equal(await readClientCoachInTransaction(db,actor,crypto,id),null)
 await assert.rejects(saveClientCoachInTransaction(db,actor,crypto,{...changed,revision:2}))
})
test('encrypted envelope cannot be copied to another owner, mismatch on post-write readback refuses ACK',async()=>{
 const db=fake(),draft=input()
 await saveClientCoachInTransaction(db,actor,crypto,draft)
 db.rows.set(other.id+':'+id,{...db.rows.get(actor.id+':'+id),account_id:other.id})
 await assert.rejects(readClientCoachInTransaction(db,other,crypto,id))
 const bad=fake(),query=bad.query.bind(bad)
 bad.query=async(sql,args)=>{const result=await query(sql,args);return bad.writes&&sql.startsWith('select account_id')?{rows:[]}:result}
 await assert.rejects(saveClientCoachInTransaction(bad,actor,crypto,draft))
})
test('active coach count is owner-bound and rejects above cap',async()=>{
 const db=fake()
 for(let i=0;i<20;i++){
  const coachId='12f2c794-98b4-4577-bc65-'+i.toString(16).padStart(12,'0')
  await saveClientCoachInTransaction(db,actor,crypto,{...input(),id:coachId})
 }
 await assert.rejects(saveClientCoachInTransaction(db,actor,crypto,input()))
 await saveClientCoachInTransaction(db,other,crypto,input())
 assert.equal(db.writes,21)
})

test('owner list is minimal; discard is revision-bound, clears ciphertext and cannot resurrect',async()=>{
 const db=fake(),draft=input()
 await saveClientCoachInTransaction(db,actor,crypto,draft)
 assert.deepEqual(await listClientCoachesInTransaction(db,other,crypto),[])
 const summaries=await listClientCoachesInTransaction(db,actor,crypto)
 assert.deepEqual(summaries,[{id,revision:1,name:draft.name,locales:['ru']}])
 await assert.rejects(discardClientCoachInTransaction(db,other,id,1))
 await assert.rejects(discardClientCoachInTransaction(db,actor,id,2))
 const receipt=await discardClientCoachInTransaction(db,actor,id,1)
 assert.deepEqual(receipt,{id,revision:2,discarded:true})
 assert.equal(db.rows.get(actor.id+':'+id).payload_ciphertext,null)
 assert.deepEqual(await discardClientCoachInTransaction(db,actor,id,1),receipt)
 assert.equal(db.writes,2)
 assert.deepEqual(await listClientCoachesInTransaction(db,actor,crypto),[])
 assert.equal(await readClientCoachInTransaction(db,actor,crypto,id),null)
 await assert.rejects(saveClientCoachInTransaction(db,actor,crypto,draft))
})

test('photo upload is sanitized once, encrypted, exact retry and no list disclosure; explicit removal clears it',async()=>{
 const db=fake(),draft=input()
 const raw=(await sharp({create:{width:320,height:320,channels:3,background:'#cadabd'}}).jpeg().withMetadata({orientation:8}).toBuffer()).toString('base64')
 let cleans=0
 const withPhoto={...crypto,cleanPhoto:async value=>{cleans++;return cleanClientCoachPhoto(value)}}
 const saved=await saveClientCoachInTransaction(db,actor,withPhoto,{...draft,photoJpeg:raw})
 assert.ok(saved.content.photoJpeg);assert.notEqual(saved.content.photoJpeg,raw)
 assert.doesNotMatch(JSON.stringify([...db.rows]),/\/9j\//)
 assert.deepEqual(await saveClientCoachInTransaction(db,actor,withPhoto,{...draft,photoJpeg:raw}),saved)
 assert.equal(db.writes,1)
 assert.equal(cleans,2)
 const changed=await saveClientCoachInTransaction(db,actor,withPhoto,{...draft,revision:1,photoJpeg:saved.content.photoJpeg,name:'Updated'})
 assert.equal(cleans,2)
 assert.equal(changed.content.photoJpeg,saved.content.photoJpeg)
 assert.equal(Object.hasOwn((await listClientCoachesInTransaction(db,actor,withPhoto))[0],'photoJpeg'),false)
 const removed=await saveClientCoachInTransaction(db,actor,withPhoto,{...draft,revision:2,photoJpeg:null})
 assert.equal(removed.content.photoJpeg,null)
})
