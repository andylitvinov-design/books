import test from 'node:test'
import assert from 'node:assert/strict'
import * as core from '../lib/coaching/hh-coach-intelligence.mjs'
import {coachIntelligenceSeed} from '../lib/coaching/hh-coach-intelligence-seed.mjs'
function portableTests(c,seed,assert){
 const sc=c.rehearsalScope({personaId:'caesar',locale:'ru',courseSessionId:'anti_stress_mini'},'anti-stress'),ctx=c.buildContext(seed,sc)
 assert(c.kinds.every(k=>seed.fields.some(f=>f.stageId===k)),'all 9 libraries')
 assert(c.personas.length===8,'8 personas')
 assert(seed.fields.length===210,'210 entries')
 assert(seed.fields.filter(f=>f.intelligence.publicApproved).length===12,'12 reviewed public entries')
 assert(ctx.entries.every(e=>e.status==='approved'&&e.publicApproved),'only reviewed public material')
 const first=seed.fields.find(f=>f.id==='epictetus_enchiridion_1').intelligence
 seed=c.makeTemplate([first]);const single=c.buildContext(seed,sc)
 assert(c.declarations(ctx).some(d=>d.name==='find_quote'),'quote declaration')
 const handler=c.createToolHandler(single)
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
 assert(single.entries.length===1,'pinned context unaffected')
 let duplicate=false;try{call('a',{topics:['control']})}catch{duplicate=true}assert(duplicate,'duplicate call rejected')
}
test('nine libraries, source attribution, affinity, consent and deduplication',()=>portableTests(core,coachIntelligenceSeed(),(v,m)=>assert.ok(v,m)))

function expandedCatalogueTests(c,seed,assert){
 const approved=seed.fields.map(f=>f.intelligence).filter(e=>e.publicApproved)
 const scenarios=[['anti-stress','anti_stress_ground'],['anti-stress','anti_stress_calm'],['anti-stress','anti_stress_resource'],['anti-stress','anti_stress_mini'],['clarity','clarity_day_1'],['clarity','clarity_day_2'],['clarity','clarity_day_3'],['acquaintance','acquaintance_public']]
 for(const id of c.personas){
  assert(approved.some(e=>e.personas.includes(id)),'reviewed seed for '+id)
  for(const locale of c.locales){
   assert(scenarios.some(([program,courseSessionId])=>{
    const scope=c.rehearsalScope({personaId:id,locale,courseSessionId},program),context=c.buildContext(seed,scope)
    return context.entries.some(e=>e.personas.includes(id))
   }),'eligible scoped content for '+id+' '+locale)
  }
 }
 for(const [program,courseSessionId] of scenarios){
  const ctx=c.buildContext(seed,c.rehearsalScope({personaId:'mira',locale:'ru',courseSessionId},program))
  assert(ctx.entries.length>0,'starter material for '+courseSessionId)
  assert(ctx.entries.every(e=>e.publicApproved&&e.status==='approved'&&e.rights==='public_domain'),'no draft egress')
 }
 const original=approved.find(e=>e.id==='epictetus_enchiridion_1'),duplicate={...original,id:'epictetus_duplicate_fixture'}
 const testSeed=c.makeTemplate([original,duplicate]),context=c.buildContext(testSeed,c.rehearsalScope({personaId:'caesar',locale:'ru',courseSessionId:'anti_stress_mini'},'anti-stress'))
 const h=c.createToolHandler(context),call=id=>h.handle({functionCalls:[{id,name:'find_quote',args:{topics:['acceptance','control']}}]}).toolResponse.functionResponses[0].response
 assert(call('duplicate-1').available,'initial text allowed');h.turnComplete();assert(!call('duplicate-2').available,'identical quote with distinct id excluded')
 const mira=c.buildContext(seed,c.rehearsalScope({personaId:'mira',locale:'en',courseSessionId:'anti_stress_calm'},'anti-stress'))
 assert(c.select(mira,'find_quote',{topics:['rest']},new Set()).id==='marcus_meditations_5_1_rest','Mira preference')
 const merlin=c.buildContext(seed,c.rehearsalScope({personaId:'merlin',locale:'es',courseSessionId:'clarity_day_1'},'clarity'))
 assert(c.select(merlin,'find_knowledge',{kind:'metaphors',topics:['meaning','values']},new Set()).id==='laozi_dao_11_vessel','Merlin symbol')
 const genie=c.buildContext(seed,c.rehearsalScope({personaId:'genie',locale:'en',courseSessionId:'clarity_day_3'},'clarity'))
 assert(c.select(genie,'find_knowledge',{kind:'metaphors',topics:['goals','action']},new Set()).id==='laozi_dao_64_sprout','Genie imagination')
}
test('reviewed corpus covers each coach, all languages and native rehearsal topics; duplicate text is suppressed',()=>expandedCatalogueTests(core,coachIntelligenceSeed(),(v,m)=>assert.ok(v,m)))


test('public knowledge context pins exact native session scope and never retains caller metadata',()=>{
 const seed=coachIntelligenceSeed()
 const scope=core.rehearsalScope({personaId:'mira',locale:'ru',courseSessionId:'anti_stress_mini'},'anti-stress')
 assert.ok(scope)
 const input={...scope,profile:{private:'synthetic must not enter context'}}
 const context=core.buildContext(seed,input)
 assert.ok(context);assert.equal(context.scope.courseSessionId,'anti_stress_mini')
 assert.equal(Object.hasOwn(context.scope,'profile'),false)
 assert.doesNotMatch(JSON.stringify(context),/synthetic must not enter context/)
 assert.ok(Object.isFrozen(context)&&Object.isFrozen(context.scope)&&Object.isFrozen(context.scope.allowedTopics)&&Object.isFrozen(context.entries))
 assert.ok(context.entries.length>0&&Object.isFrozen(context.entries[0])&&Object.isFrozen(context.entries[0].text))
 const original=context.scope.allowedTopics[0];input.allowedTopics[0]='changed'
 assert.equal(context.scope.allowedTopics[0],original)
 assert.throws(()=>{context.scope.allowedTopics[0]='changed'},TypeError)
 assert.throws(()=>{context.entries[0].text.ru='changed'},TypeError)
 const exact=core.rehearsalScope({personaId:'mira',locale:'ru',courseSessionId:'anti_stress_mini'},'anti-stress')
 for(const bad of [{...exact,courseSessionId:'clarity_day_1'},{...exact,courseSessionId:undefined},{...exact,program:'goal'},{...exact,program:'personal'},{...exact,allowedTopics:['values']},{...exact,allowedTopics:['grounding','values']}])assert.equal(core.buildContext(seed,bad),null)
 const narrow=core.buildContext(seed,{...exact,allowedTopics:['grounding']});assert.ok(narrow);assert.deepEqual(narrow.scope.allowedTopics,['grounding'])
 const wire=core.declarations(narrow);for(const tool of wire)assert.deepEqual(tool.parameters.properties.topics.items.enum,['grounding'])
})
