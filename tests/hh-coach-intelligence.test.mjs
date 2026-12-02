import test from 'node:test'
import assert from 'node:assert/strict'
import * as core from '../lib/coaching/hh-coach-intelligence.mjs'
import {coachIntelligenceSeed} from '../lib/coaching/hh-coach-intelligence-seed.mjs'
function portableTests(c,seed,assert){
 const sc=c.rehearsalScope({personaId:'caesar',locale:'ru',courseSessionId:'anti_stress_mini'},'anti-stress'),ctx=c.buildContext(seed,sc)
 assert(c.kinds.every(k=>seed.fields.some(f=>f.stageId===k)),'all 9 libraries')
 assert(c.personas.length===8,'8 personas')
 assert(seed.fields.length===199,'199 entries')
 assert(ctx.entries.length===1,'only public reviewed quote')
 assert(c.declarations(ctx).some(d=>d.name==='find_quote'),'quote declaration')
 const handler=c.createToolHandler(ctx)
 const call=(id,args,name='find_quote')=>handler.handle({functionCalls:[{id,name,args}]}).toolResponse.functionResponses[0].response
 const result=call('a',{topics:['acceptance','control'],tradition:'stoicism'})
 assert(result.available&&result.item.author==='Epictetus'&&result.item.attribution==='free_translation','source and translation')
 assert(result.item.text===seed.fields.find(f=>f.id==='epictetus_enchiridion_1').question.ru,'correct locale')
 assert(!call('b',{topics:['acceptance']}).available,'one per turn')
 handler.turnComplete();assert(!call('c',{topics:['acceptance']}).available,'no repeat across turns')
 assert(!call('d',{topics:['acceptance'],query:'private'}).available,'no arbitrary text')
 assert(!call('e',{topics:['business']}).available,'no out-of-topic query')
 assert(!call('f',{topics:['control'],kind:'methodology'},'find_knowledge').available,'no unauthorized methodology')
 for(const changes of [{fictional:false},{blocked:true},{consented:false},{stage:'action'}])assert(c.buildContext(seed,{...sc,...changes})===null,'untrusted context denied')
 assert(c.rehearsalScope({personaId:'caesar',locale:'ru',courseSessionId:'clarity_day_1'},'anti-stress')===null,'scope mismatch')
 const entry=seed.fields.find(f=>f.id==='epictetus_enchiridion_1').intelligence
 const variant={...entry,id:'hh_other_quote',personas:['mira'],traditions:['mindfulness'],author:'Holistic House',attribution:'hh_original',work:'',section:'',source:'https://example.invalid/fixture',rights:'owned'}
 const expanded=c.editCatalog(seed,variant),caesar=c.buildContext(expanded,sc),mira=c.buildContext(expanded,{...sc,personaId:'mira'})
 assert(c.select(caesar,'find_quote',{topics:['control']},new Set()).id===entry.id,'caesar affinity')
 assert(c.select(mira,'find_quote',{topics:['control']},new Set()).id===variant.id,'mira affinity')
 let rejected=false;try{c.editCatalog(seed,{...entry,source:''})}catch{rejected=true}assert(rejected,'unverified source blocked')
 const retired=c.editCatalog(seed,{...entry,status:'retired',publicApproved:false})
 assert(c.buildContext(retired,sc).entries.length===0,'retired unavailable')
 assert(ctx.entries.length===1,'pinned context unaffected')
 let duplicate=false;try{call('a',{topics:['control']})}catch{duplicate=true}assert(duplicate,'duplicate call rejected')
}
test('nine libraries, source attribution, affinity, consent and deduplication',()=>portableTests(core,coachIntelligenceSeed(),(v,m)=>assert.ok(v,m)))
