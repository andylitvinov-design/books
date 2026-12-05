// Run independently: node --test docs/assessments/source-candidates/score-pending.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { PENDING_NUMERIC_CONTRACTS, scorePendingFixture } from './score-pending.mjs'
const contextFor=c=>c.context==='portrait-form'?{portraitForm:'female-wording'}:c.context==='gse-candidate-edition'?{editionId:'gse-openscales-1.0-202606-en'}:c.context==='relationship-target'?{target:'mother',relationshipRef:'fixture-one'}:c.context==='current-partner'?{target:'current-partner',relationshipRef:'fixture-two'}:{}
const run=(key,a,context={})=>scorePendingFixture(key,a,{mode:'synthetic-fixture',context})
const vals=result=>result.scales.map(s=>s.value)
test('all twelve withheld methods have bounded exact numeric candidate contracts',()=>{
 assert.equal(PENDING_NUMERIC_CONTRACTS.length,12)
 for(const c of PENDING_NUMERIC_CONTRACTS){
  assert.equal(c.admitted,false)
  const min=Array(c.count).fill(c.min),max=min.map((_,i)=>c.itemMax?.[i+1]??c.max),context=contextFor(c)
  for(const a of [min,max,min.map((v,i)=>i%2?max[i]:v)])for(const s of run(c.key,a,context).scales)assert.ok(s.value>=s.min&&s.value<=s.max,c.key+'/'+s.key)
  for(const bad of [min.slice(1),[...min,c.min],min.map((v,i)=>i===0?null:v),min.map((v,i)=>i===0?max[0]+1:v)])assert.throws(()=>run(c.key,bad,context),/INVALID_EXACT_FIXTURE/)
  assert.throws(()=>scorePendingFixture(c.key,min,{context}),/CANDIDATE_NOT_RUNNABLE/)
 }
})
test('source-specific exact scoring and no invented global aggregates',()=>{
 assert.deepEqual(vals(run('who-5',[0,1,2,3,5])),[11,44])
 assert.deepEqual(vals(run('brs',[5,1,5,1,5,1])),[5])
 assert.deepEqual(vals(run('brs',[1,5,1,5,1,5])),[1])
 assert.deepEqual(vals(run('ders-16',Array(16).fill(5))),[10,15,15,25,15,80])
 assert.deepEqual(vals(run('three-item-loneliness',[1,2,3])),[6])
 assert.deepEqual(vals(run('ecr-rs',[1,1,1,1,7,7,1,1,1],{target:'friend',relationshipRef:'fixture-a'})),[7,1])
 assert.deepEqual(vals(run('csi-4',[6,5,5,5],{target:'current-partner',relationshipRef:'fixture-b'})),[21])
 assert.deepEqual(vals(run('saps',[7,1,7,1,7,1,7,1])),[28,4])
 assert.deepEqual(vals(run('mlq',[7,1,1,7,7,7,1,1,1,1])),[35,5])
 assert.deepEqual(vals(run('gse',Array(10).fill(4),{editionId:'gse-openscales-1.0-202606-ru'})),[40])
 assert.deepEqual(vals(run('flourishing-scale',Array(8).fill(7))),[56])
 assert.deepEqual(vals(run('swls',Array(5).fill(7))),[35])
})
test('PVQ scores use the person mean across 21 items and keep 10 separate values',()=>{
 const options={portraitForm:'male-wording'}
 const all=run('pvq-21',Array(21).fill(3),options)
 assert.equal(all.scales.length,20)
 assert.ok(all.scales.filter(s=>s.key.endsWith('.centered')).every(s=>s.value===0))
 const a=Array(21).fill(6);a[0]=1;a[10]=1
 const r=run('pvq-21',a,options)
 const self=r.scales.find(s=>s.key==='self-direction.centered')
 assert.ok(Math.abs(self.value-(6-31/21))<1e-7)
 assert.ok(Math.abs(r.scales.find(s=>s.key==='power.centered').value-(1-31/21))<1e-7)
 const c=PENDING_NUMERIC_CONTRACTS.find(x=>x.key==='pvq-21')
 assert.equal(new Set(c.scales.flatMap(s=>s.items)).size,21)
 assert.equal(c.scales.flatMap(s=>s.items).length,21)
})
test('no unbound relationship or language/portrait edition',()=>{
 for(const key of ['ecr-rs','csi-4','gse','pvq-21']){
  const c=PENDING_NUMERIC_CONTRACTS.find(x=>x.key===key)
  assert.throws(()=>run(key,Array(c.count).fill(c.min)))
 }
})
