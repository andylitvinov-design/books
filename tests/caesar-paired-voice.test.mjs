import test from 'node:test'
import assert from 'node:assert/strict'
import {claimCaesarVoiceWindow} from '../lib/app/caesar-coaching-window.js'

const actor={id:'1c859925-3fc0-4f1d-ac4a-20708a65bc0a'}
const sessionId='74795bb5-0fb5-4995-bd90-3fd38b880d55'
const protocolId='0ce81f2d-55de-4af1-90e9-349930ee0276'
const at=1795100000000
function fixture(row={reserved_at_ms:at,expires_at_ms:at+80000}){
 const calls=[]
 const db={query:async (sql,args)=>{calls.push([sql,args]);return {rows:row?[row]:[]}}}
 return {db,calls}
}

test('paired voice uses the authenticated actor and exactly the database deadline',async()=>{
 const f=fixture()
 assert.deepEqual(await claimCaesarVoiceWindow(f.db,actor,{sessionId,protocolId}),{reservedAtMs:at,expiresAtMs:at+80000})
 assert.deepEqual(f.calls[0][1],[actor.id,sessionId,protocolId])
})

test('missing or invalid paired voice proof fails without silently allocating separate voice time',async()=>{
 for(const row of [null,{reserved_at_ms:at,expires_at_ms:at},{reserved_at_ms:at,expires_at_ms:at+1750001}]){
  const f=fixture(row)
  await assert.rejects(claimCaesarVoiceWindow(f.db,actor,{sessionId,protocolId}),{code:'CAESAR_VOICE_WINDOW_UNAVAILABLE'})
 }
 const f=fixture()
 await assert.rejects(claimCaesarVoiceWindow(f.db,actor,{sessionId:'invalid',protocolId}))
 assert.deepEqual(f.calls,[])
})
