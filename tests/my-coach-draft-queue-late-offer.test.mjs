import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachDraftQueue} from '../lib/personal-coaching/protocol-draft-queue.mjs'

const snapshot = n => ({courseSessionId:'test',protocol:{id:'synthetic-session',turns:Array.from({length:n},()=>({role:'user',content:'synthetic'}))}})

test('checkpoint offered during saved notification is acknowledged before flush settles',async()=>{
 const sent=[]
 let queue
 queue=createCoachDraftQueue(async(revision,value)=>{
  sent.push([revision,value.protocol.turns.length])
  return {saved:true,revision,id:value.protocol.id}
 },(status,revision)=>{
  if(status==='saved'&&revision===1)queue.offer(snapshot(2))
 })
 queue.offer(snapshot(1))
 assert.equal(await queue.flush(),2)
 assert.deepEqual(sent,[[1,1],[2,2]])
})

test('failed checkpoint is retried explicitly with identical revision',async()=>{
 const sent=[]
 const queue=createCoachDraftQueue(async(revision,value)=>{
  sent.push(revision)
  if(sent.length===1)throw Error('synthetic network failure')
  return {saved:true,revision,id:value.protocol.id}
 })
 queue.offer(snapshot(1))
 assert.equal(await queue.flush(),null)
 assert.deepEqual(sent,[1])
 assert.equal(await queue.flush(),1)
 assert.deepEqual(sent,[1,1])
})
