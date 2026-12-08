import test from 'node:test'
import assert from 'node:assert/strict'
import {clarityNativeProtocolIds,clarityNativeProgress,clarityNativeReservationSeconds} from '../lib/coaching/clarity-native-progress.mjs'
import {isMyCoachProtocolId} from '../lib/personal-coaching/protocol-archive.mjs'
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002'
const ids=clarityNativeProtocolIds(owner)
const row=(i,seconds)=>({protocol_id:ids[i],seconds})
test('stable owner-specific UUIDs never depend on coach, locale or day',()=>{
 assert.deepEqual(clarityNativeProtocolIds(owner),ids)
 assert.equal(new Set(ids).size,3)
 assert.ok(ids.every(isMyCoachProtocolId))
 assert.ok(clarityNativeProtocolIds(other).every(id=>!ids.includes(id)))
})
test('three 20-minute sessions resume from verified seconds only',()=>{
 const empty=clarityNativeProgress(ids,[])
 assert.equal(empty.activeSessionId,'clarity_day_1')
 assert.equal(clarityNativeReservationSeconds(empty,'clarity_day_1',600),600)
 const partial=clarityNativeProgress(ids,[row(0,795)])
 assert.equal(partial.sessions[0].remainingSeconds,405)
 assert.equal(clarityNativeReservationSeconds(partial,'clarity_day_1',600),405)
 const second=clarityNativeProgress(ids,[row(0,1200),row(1,400)])
 assert.equal(second.activeSessionId,'clarity_day_2')
 const third=clarityNativeProgress(ids,[row(0,1200),row(1,1200),row(2,300)])
 assert.equal(third.activeSessionId,'clarity_day_3')
 assert.equal(third.sessions[2].remainingSeconds,900)
 const done=clarityNativeProgress(ids,ids.map((_,i)=>row(i,1200)))
 assert.equal(done.complete,true)
 assert.equal(done.activeSessionId,null)
 assert.equal(done.sessions.reduce((n,s)=>n+s.elapsedSeconds,0),3600)
})
test('fails closed on skipping a session, bad data, overrun or unapproved segment',()=>{
 assert.throws(()=>clarityNativeReservationSeconds(clarityNativeProgress(ids,[]),'clarity_day_2',600))
 assert.throws(()=>clarityNativeReservationSeconds(clarityNativeProgress(ids,[]),'clarity_day_1',601))
 assert.throws(()=>clarityNativeProgress(ids,[row(1,1)]))
 assert.throws(()=>clarityNativeProgress(ids,[row(0,1201)]))
 assert.throws(()=>clarityNativeProgress(ids,[row(0,1),row(0,2)]))
 assert.throws(()=>clarityNativeProgress(ids,[{protocol_id:'unexpected',seconds:0}]))
})
