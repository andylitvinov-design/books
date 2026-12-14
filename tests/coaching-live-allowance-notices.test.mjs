import test from 'node:test'
import assert from 'node:assert/strict'
import {createCoachingAllowanceNotices,readCoachingAllowanceNotice} from '../lib/coaching/coaching-allowance-live.mjs'

test('the server issues one notice at each threshold of its daily cutoff',()=>{
 const deadline=1_000_000
 const packets=[]
 const report=createCoachingAllowanceNotices(deadline,{clock:()=>deadline,emit:packet=>packets.push(packet)})
 for(const left of [301000,300000,299000,60001,60000,59000,1,0,-1])report(deadline-left)
 assert.deepEqual(packets,[
  {type:'hh_coaching_allowance',level:'low'},
  {type:'hh_coaching_allowance',level:'critical'},
  {type:'hh_coaching_allowance',level:'empty'}
 ])
})

test('a logical or host deadline alone never claims daily exhaustion',()=>{
 const packets=[]
 createCoachingAllowanceNotices(null,{clock:()=>1_000_000,emit:packet=>packets.push(packet)})()
 assert.deepEqual(packets,[])
})

test('the browser accepts only a fixed notice level inside an active relay',()=>{
 const packet={type:'hh_coaching_allowance',level:'critical'}
 assert.deepEqual(readCoachingAllowanceNotice(packet,'active'),{kind:'allowance',level:'critical'})
 for(const phase of ['entry','selected','ready','consenting','time_limit','closed'])
  assert.equal(readCoachingAllowanceNotice(packet,phase),null)
 assert.equal(readCoachingAllowanceNotice({...packet,deadline:2},'active'),null)
 assert.equal(readCoachingAllowanceNotice({...packet,level:'paid'},'active'),null)
})

test('direct transports reuse live warnings and cancel them when the connection closes',async()=>{
 const {scheduleCoachingAllowanceNotices}=await import('../lib/coaching/coaching-allowance-live.mjs')
 let now=0,serial=0
 const timers=new Map(),levels=[]
 const cancel=scheduleCoachingAllowanceNotices(325000,{clock:()=>now,emit:packet=>levels.push(packet.level),
  schedule:(fn,delay)=>{timers.set(++serial,{fn,deadline:now+delay});return serial},cancel:key=>timers.delete(key)})
 function advance(to){now=to;for(const [key,timer] of [...timers])if(timer.deadline<=now){timers.delete(key);timer.fn()}}
 assert.deepEqual(levels,[])
 advance(25000)
 assert.deepEqual(levels,['low'])
 advance(270000)
 assert.deepEqual(levels,['low','critical'])
 cancel()
 advance(325000)
 assert.deepEqual(levels,['low','critical'])
 assert.equal(timers.size,0)
})
