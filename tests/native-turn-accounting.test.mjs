import test from 'node:test'
import assert from 'node:assert/strict'
import {createNativeTurnTiming} from '../lib/coaching/native-turn-timing.mjs'
test('denominator contains every admitted onset, including ignored and interrupted turns',()=>{
 const t=createNativeTurnTiming({limit:1})
 t.begin(10);t.discard();t.discard()
 t.begin(20);t.finalAsr(25);t.providerAudio(30);t.playbackStart(35);t.discard()
 t.begin(50);t.finalAsr(60);t.providerAudio(70);t.playbackStart(80);t.providerComplete(90);t.playbackEnd(100);t.micEligible(110)
 t.begin(120)
 assert.deepEqual(t.accounting(),{attempted:4,finalAsr:2,providerAudio:2,playbackScheduled:2,providerCompleted:1,micReopened:1,retired:2,pending:1})
 assert.equal(t.snapshot().length,1)
})
test('repeat stage signals, invalid timestamps and superseding an unfinished turn do not inflate counts',()=>{
 const t=createNativeTurnTiming()
 assert.equal(t.begin(NaN),false);t.begin(100);t.finalAsr(90);t.finalAsr(110);t.finalAsr(111);t.providerAudio(120);t.providerAudio(121)
 t.playbackStart(130);t.playbackStart(140);t.providerComplete(150);t.providerComplete(151)
 t.begin(200)
 assert.deepEqual(t.accounting(),{attempted:2,finalAsr:1,providerAudio:1,playbackScheduled:1,providerCompleted:1,micReopened:0,retired:1,pending:1})
})
test('observer cannot block voice and receives only detached numeric aggregate counters',()=>{
 let emissions=0;const t=createNativeTurnTiming({onAccounting:row=>{emissions++;assert.ok(Object.values(row).every(Number.isSafeInteger));row.attempted=999;throw Error('UI unmounted')}})
 assert.equal(t.begin(100),true);t.finalAsr(120);t.providerAudio(140);t.playbackStart(160);t.providerComplete(180);t.playbackEnd(200);assert.ok(t.micEligible(220))
 assert.equal(t.accounting().attempted,1);assert.equal(t.accounting().micReopened,1);assert.ok(emissions>=6)
})
test('bounded timing rows never reduce the aggregate denominator',()=>{
 const t=createNativeTurnTiming({limit:1})
 for(let i=0;i<3;i++){let a=i*100;t.begin(a);t.providerAudio(a+10);t.playbackStart(a+20);t.providerComplete(a+30);t.playbackEnd(a+40);t.micEligible(a+50)}
 assert.equal(t.snapshot().length,1);assert.equal(t.accounting().attempted,3);assert.equal(t.accounting().micReopened,3)
})

import {readFileSync} from 'node:fs'
test('native UI observes numeric accounting only and keeps failures visible without timing rows',()=>{
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/createNativeTurnTiming\(\{onAccounting:counts=>\{r\.presentation\.turnAccounting=counts;r\.view\?\.setters\.turnAccounting\?\.\(counts\)\}\}\)/)
 assert.match(host,/setTurnTiming\(\[\]\);setTurnAccounting\(null\)/)
 assert.match(host,/\(turnTiming\.length>0\|\|turnAccounting\?\.attempted>0\)&&<details/)
 assert.match(host,/data-native-turn-accounting/)
 assert.match(host,/scheduling does not prove audible output/)
})
